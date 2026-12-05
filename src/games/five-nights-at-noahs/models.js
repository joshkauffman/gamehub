// ── 5 Nights at Noah's — 3D worlds and animatronics ────────────────────
// Everything is built from simple shapes at runtime (no model files).
// Each night has its own world look, and Noah is an animatronic in a
// costume from that book: a dragon-rider knight, a dragon, a clan cat, a
// wizard, and a Dungeon Master with a giant die for a head. All of them
// share the same creepy robot parts: metal joints, a hinged jaw, and
// glowing eyes.

import * as THREE from 'three'
import { toonMat, addInkOutline } from '../shared/charKit.js'
import { CELL, WALL_H } from './constants.js'
import { toWorld } from './engine.js'

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
const sph = (r, mat, ws = 16, hs = 12) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat)
const cyl = (rt, rb, h, mat, s = 12) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), mat)
const cone = (r, h, mat, s = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), mat)
const glow = (color) => new THREE.MeshBasicMaterial({ color })

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function noiseTex(base, spots, size = 64, opts = {}) {
  const t = canvasTex(size, size, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < size * 6; i++) {
      ctx.fillStyle = spots[i % spots.length]
      const s = 1 + Math.random() * (opts.big || 3)
      ctx.fillRect(Math.random() * w, Math.random() * h, s, s)
    }
    if (opts.bricks) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2
      for (let y = 0; y < h; y += h / 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); for (let x = ((y / (h / 4)) % 2) * (w / 4); x < w; x += w / 2) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h / 4); ctx.stroke() } }
    }
    if (opts.planks) {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2
      for (let y = 0; y < h; y += h / 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
    }
    if (opts.tiles) {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2
      for (let k = 0; k <= w; k += w / 2) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, h); ctx.moveTo(0, k); ctx.lineTo(w, k); ctx.stroke() }
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.NearestFilter
  return t
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0')

// ── Books ─────────────────────────────────────────────────────────────
// A glowing book with the series name on the cover.
export function makeBook(night) {
  const g = new THREE.Group()
  const cover = canvasTex(128, 160, (ctx, w, h) => {
    ctx.fillStyle = hex(night.bookColor); ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ffd86a'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#fff6d8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const words = night.book.toUpperCase().split(' ')
    const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words.length === 2 && night.book.length > 9 ? words : [night.book.toUpperCase()]
    ctx.font = `900 ${lines.length > 1 ? 20 : 22}px "Arial Black", sans-serif`
    lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 - (lines.length - 1) * 13 + i * 26))
    ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.arc(w / 2, h - 30, 8, 0, Math.PI * 2); ctx.fill()
  })
  const coverMat = new THREE.MeshBasicMaterial({ map: cover })
  const side = new THREE.MeshBasicMaterial({ color: night.bookColor })
  const pages = new THREE.MeshBasicMaterial({ color: 0xf8f0d8 })
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.6, 0.12), [pages, side, side, side, coverMat, coverMat])
  g.add(book)
  // soft halo
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.18, depthWrite: false }))
  g.add(halo)
  g.userData.book = book; g.userData.halo = halo
  return g
}

// ── The exit ──────────────────────────────────────────────────────────
export function makeExit(night) {
  const g = new THREE.Group()
  const frameMat = toonMat(night.wall)
  const l = box(0.3, 2.6, 0.3, frameMat), r = l.clone(), top = box(2.0, 0.3, 0.3, frameMat)
  l.position.set(-0.85, 1.3, 0); r.position.set(0.85, 1.3, 0); top.position.set(0, 2.6, 0)
  g.add(l, r, top)
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: 0x3a3a44, side: THREE.DoubleSide }))
  portal.position.y = 1.25
  g.add(portal)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.36), new THREE.MeshBasicMaterial({ map: canvasTex(128, 40, (ctx, w, h) => { ctx.fillStyle = '#0a2a0a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#5aff7a'; ctx.font = '900 26px "Arial Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EXIT', w / 2, h / 2) }), side: THREE.DoubleSide }))
  sign.position.y = 3.0
  g.add(sign)
  g.userData.portal = portal
  return g
}

// ── World ─────────────────────────────────────────────────────────────
// Walls are instanced (one draw call); the look changes per night:
// snowy rock pillars, red cliffs, tree trunks with canopies, castle
// stone, dungeon blocks.
export function buildWorld(scene, s) {
  const night = s.night
  const size = s.size
  const group = new THREE.Group()
  scene.add(group)
  const span = size * CELL

  // floor
  const floorTex = {
    peaks: () => noiseTex(hex(night.ground), ['#c8d4e4', '#f4f8ff', '#a8b4c8'], 64),
    kingdom: () => noiseTex(hex(night.ground), ['#7a4a2a', '#4a2412', '#ff6a1a'], 64),
    forest: () => noiseTex(hex(night.ground), ['#4a7a32', '#2a3a1a', '#6a4a2a', '#8a6a2a'], 64, { big: 4 }),
    castle: () => noiseTex(hex(night.ground), ['#6a4a32', '#4a3222'], 64, { planks: true }),
    dungeon: () => noiseTex(hex(night.ground), ['#4a4644', '#2a2624'], 64, { tiles: true }),
    greek: () => noiseTex(hex(night.ground), ['#e8dcb8', '#b8ac88', '#c8d8a0'], 64, { tiles: true }),
    school: () => noiseTex(hex(night.ground), ['#d8d4c8', '#a8a498', '#8ab8d8'], 64, { tiles: true }),
    gameshow: () => noiseTex(hex(night.ground), ['#3a2a4a', '#ff4ad8', '#5affe8'], 64, { tiles: true }),
  }[night.decor]()
  floorTex.repeat.set(size, size)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshLambertMaterial({ map: floorTex, color: 0xffffff }))
  floor.rotation.x = -Math.PI / 2; floor.position.set(span / 2, 0, span / 2)
  group.add(floor)

  // walls
  const wallCells = []
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (s.grid[y][x]) wallCells.push([x, y])
  const dummy = new THREE.Object3D()
  const instanced = (geo, mat, place) => {
    const m = new THREE.InstancedMesh(geo, mat, wallCells.length)
    wallCells.forEach(([x, y], i) => { place(dummy, x, y, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix) })
    m.instanceMatrix.needsUpdate = true
    group.add(m)
    return m
  }
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0
  if (night.decor === 'forest') {
    // trunks + leafy canopies + bushes between trees fill each wall cell
    instanced(new THREE.CylinderGeometry(0.55, 0.75, WALL_H + 2, 8), new THREE.MeshLambertMaterial({ map: noiseTex('#5a3a22', ['#3a2414', '#6a4a2a'], 32) }), (d, x, y) => { d.position.set(toWorld(x), (WALL_H + 2) / 2, toWorld(y)); d.rotation.set(0, hash(x, y) % 6, 0); d.scale.set(1, 1, 1) })
    instanced(new THREE.IcosahedronGeometry(1.9, 0), new THREE.MeshLambertMaterial({ color: night.wallTop, flatShading: true }), (d, x, y) => { d.position.set(toWorld(x), WALL_H + 1.4 + (hash(x, y) % 3) * 0.3, toWorld(y)); d.rotation.set(hash(x, y) % 3, hash(y, x) % 5, 0); d.scale.setScalar(1 + (hash(x, y) % 4) * 0.08) })
    instanced(new THREE.IcosahedronGeometry(1.25, 0), new THREE.MeshLambertMaterial({ color: 0x24602a, flatShading: true }), (d, x, y) => { d.position.set(toWorld(x), 0.9, toWorld(y)); d.rotation.set(0, hash(x, y), 0); d.scale.set(1.3, 0.9, 1.3) })
  } else if (night.decor === 'peaks') {
    instanced(new THREE.DodecahedronGeometry(1.75, 0), new THREE.MeshLambertMaterial({ color: night.wall, flatShading: true }), (d, x, y) => { d.position.set(toWorld(x), 1.5, toWorld(y)); d.rotation.set(hash(x, y) % 3, hash(y, x) % 6, 0); d.scale.set(1.05, 1.35 + (hash(x, y) % 4) * 0.12, 1.05) })
    instanced(new THREE.DodecahedronGeometry(1.25, 0), new THREE.MeshLambertMaterial({ color: night.wallTop, flatShading: true }), (d, x, y) => { d.position.set(toWorld(x), 3.4 + (hash(x, y) % 3) * 0.2, toWorld(y)); d.rotation.set(hash(y, x) % 3, hash(x, y) % 6, 0); d.scale.set(1.05, 0.7, 1.05) })
  } else if (night.decor === 'kingdom') {
    instanced(new THREE.BoxGeometry(CELL, WALL_H + 1.5, CELL), new THREE.MeshLambertMaterial({ map: noiseTex(hex(night.wall), ['#a84a1a', '#d8783a', '#7a3412'], 64, { big: 6 }) }), (d, x, y) => { d.position.set(toWorld(x), (WALL_H + 1.5) / 2 - (hash(x, y) % 3) * 0.3, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
    instanced(new THREE.ConeGeometry(1.0, 1.6, 5), new THREE.MeshLambertMaterial({ color: night.wallTop, flatShading: true }), (d, x, y) => { d.position.set(toWorld(x) + ((hash(x, y) % 3) - 1) * 0.5, WALL_H + 1.4, toWorld(y)); d.rotation.set(0, hash(x, y), 0); d.scale.setScalar(0.7 + (hash(y, x) % 4) * 0.15) })
  } else if (night.decor === 'greek') {
    // white marble columns with gold caps, hedges between them
    instanced(new THREE.CylinderGeometry(0.6, 0.7, WALL_H + 0.6, 12), new THREE.MeshLambertMaterial({ map: noiseTex('#ece8dc', ['#d8d4c8', '#f8f4ec'], 32) }), (d, x, y) => { d.position.set(toWorld(x), (WALL_H + 0.6) / 2, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
    instanced(new THREE.BoxGeometry(CELL, 0.4, CELL), new THREE.MeshLambertMaterial({ color: night.wallTop }), (d, x, y) => { d.position.set(toWorld(x), WALL_H + 0.8, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
    instanced(new THREE.BoxGeometry(CELL * 0.95, 1.6, CELL * 0.95), new THREE.MeshLambertMaterial({ color: 0x3a7a3a, flatShading: true }), (d, x, y) => { d.position.set(toWorld(x), 0.8, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
  } else if (night.decor === 'school') {
    // rows of blue lockers
    const lockerTex = canvasTex(64, 128, (ctx, w, h) => {
      ctx.fillStyle = hex(night.wall); ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3
      for (let x = 0; x <= w; x += w / 2) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      for (let x = 6; x < w; x += w / 2) for (let k = 0; k < 4; k++) ctx.fillRect(x, 10 + k * 5, 18, 2)
      ctx.fillStyle = '#d8d8e0'; for (let x = w / 2 - 6; x < w; x += w / 2) ctx.fillRect(x, h / 2, 3, 12)
    })
    lockerTex.wrapS = lockerTex.wrapT = THREE.RepeatWrapping; lockerTex.magFilter = THREE.NearestFilter
    instanced(new THREE.BoxGeometry(CELL, WALL_H, CELL), new THREE.MeshLambertMaterial({ map: lockerTex }), (d, x, y) => { d.position.set(toWorld(x), WALL_H / 2, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
  } else if (night.decor === 'gameshow') {
    // dark stage blocks with glowing neon trim
    const tex = noiseTex(hex(night.wall), ['#2a2238', '#4a3a5a'], 64, { bricks: true })
    instanced(new THREE.BoxGeometry(CELL, WALL_H, CELL), new THREE.MeshLambertMaterial({ map: tex }), (d, x, y) => { d.position.set(toWorld(x), WALL_H / 2, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
    instanced(new THREE.BoxGeometry(CELL * 1.01, 0.12, CELL * 1.01), new THREE.MeshBasicMaterial({ color: night.wallTop }), (d, x, y) => { d.position.set(toWorld(x), 2.2, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
    instanced(new THREE.BoxGeometry(CELL * 1.01, 0.08, CELL * 1.01), new THREE.MeshBasicMaterial({ color: night.accent }), (d, x, y) => { d.position.set(toWorld(x), 0.35, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
  } else {
    // castle / dungeon: brick blocks with a slightly lighter cap
    const tex = noiseTex(hex(night.wall), night.decor === 'castle' ? ['#5a5a68', '#7a7a88'] : ['#3a3430', '#5a524c'], 64, { bricks: true })
    tex.repeat.set(1, 1.4)
    instanced(new THREE.BoxGeometry(CELL, WALL_H, CELL), new THREE.MeshLambertMaterial({ map: tex }), (d, x, y) => { d.position.set(toWorld(x), WALL_H / 2, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
    if (night.decor === 'castle') instanced(new THREE.BoxGeometry(CELL * 0.4, 0.5, CELL * 0.4), new THREE.MeshLambertMaterial({ color: night.wallTop }), (d, x, y) => { d.position.set(toWorld(x) + ((hash(x, y) % 2) ? 0.7 : -0.7), WALL_H + 0.25, toWorld(y)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) })
  }

  // ceiling for indoor worlds
  if (['castle', 'dungeon', 'school', 'gameshow'].includes(night.decor)) {
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshLambertMaterial({ color: { castle: 0x1a1424, dungeon: 0x0e0a08, school: 0xc8c8c0, gameshow: 0x0a0612 }[night.decor] }))
    ceil.rotation.x = Math.PI / 2; ceil.position.set(span / 2, WALL_H, span / 2)
    group.add(ceil)
  }

  // sky extras
  if (['peaks', 'forest', 'kingdom', 'greek'].includes(night.decor)) {
    const starGeo = new THREE.BufferGeometry()
    const pts = []
    for (let i = 0; i < 500; i++) { const a = Math.random() * Math.PI * 2, e = 0.15 + Math.random() * 1.2; pts.push(Math.cos(a) * Math.cos(e) * 140 + span / 2, Math.sin(e) * 140, Math.sin(a) * Math.cos(e) * 140 + span / 2) }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    const starsMesh = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, fog: false }))
    group.add(starsMesh)
    const moon = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), new THREE.MeshBasicMaterial({ color: night.decor === 'kingdom' ? 0xff9a5a : night.decor === 'greek' ? 0x9ae8ff : 0xf4f0d8, fog: false }))
    moon.position.set(span / 2 + 60, 70, span / 2 - 90)
    group.add(moon)
    if (night.decor === 'peaks') {
      // big distant mountains all around
      for (let k = 0; k < 18; k++) {
        const a = k / 18 * Math.PI * 2
        const m = new THREE.Mesh(new THREE.ConeGeometry(18 + (k % 3) * 6, 40 + (k % 4) * 10, 5), new THREE.MeshBasicMaterial({ color: 0x2a3450, fog: false }))
        m.position.set(span / 2 + Math.cos(a) * 110, 12, span / 2 + Math.sin(a) * 110)
        group.add(m)
        const cap = new THREE.Mesh(new THREE.ConeGeometry(7 + (k % 3) * 2, 14, 5), new THREE.MeshBasicMaterial({ color: 0xdce4f4, fog: false }))
        cap.position.set(m.position.x, 12 + (40 + (k % 4) * 10) / 2 - 6, m.position.z)
        group.add(cap)
      }
    }
  }

  // lights: torches / lanterns / lava glow / fireflies, placed on a few open cells
  const lights = []
  const openCells = []
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) if (!s.grid[y][x]) openCells.push([x, y])
  const nLights = 7
  const lightCol = { forest: 0x9aff6a, castle: 0xffd08a, greek: 0x8ae8ff, school: 0xe8f4ff, gameshow: 0xff4ad8 }[night.decor] || 0xff8a3a
  const flameMat = glow(night.decor === 'forest' ? 0xb8ff6a : night.decor === 'castle' ? 0xffe0a0 : night.decor === 'school' ? 0xffffff : night.decor === 'greek' ? 0xb8f4ff : night.decor === 'gameshow' ? 0xff8ae8 : 0xffa040)
  for (let k = 0; k < nLights; k++) {
    const [x, y] = openCells[Math.floor((k + 0.5) / nLights * openCells.length)]
    const light = new THREE.PointLight(lightCol, 6, 9, 1.8)
    light.position.set(toWorld(x), ['castle', 'school', 'gameshow'].includes(night.decor) ? 3.0 : 1.8, toWorld(y))
    group.add(light)
    const flame = sph(0.12, flameMat, 8, 6)
    flame.position.copy(light.position)
    group.add(flame)
    if (!['forest', 'school', 'gameshow'].includes(night.decor)) {
      const post = cyl(0.05, 0.07, light.position.y, toonMat(0x3a2a1a))
      post.position.set(light.position.x, light.position.y / 2, light.position.z)
      group.add(post)
    }
    lights.push({ light, flame, base: light.intensity, phase: k * 1.7 })
  }

  // props per theme (rocks, crystals, mushrooms, bookshelves, chests…)
  for (const pr of s.props) {
    let m
    if (night.decor === 'peaks') { m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 6), toonMat(pr.kind === 0 ? 0x2a5a3a : 0xa8b8d0)); m.position.y = 0.7 }
    else if (night.decor === 'kingdom') { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshBasicMaterial({ color: [0xff5a1a, 0xffd23a, 0xff8a2a][pr.kind] })); m.position.y = 0.4; m.scale.y = 1.8 }
    else if (night.decor === 'forest') { m = new THREE.Group(); const st = cyl(0.08, 0.1, 0.4, toonMat(0xf0e8d0)); st.position.y = 0.2; const cap = sph(0.28, toonMat([0xd83a3a, 0xd8a83a, 0x9a6ad8][pr.kind])); cap.scale.y = 0.6; cap.position.y = 0.42; m.add(st, cap) }
    else if (night.decor === 'castle') { m = box(1.0, 1.8, 0.45, toonMat(0x5a3a22)); m.position.y = 0.9; for (let r = 0; r < 3; r++) { const shelf = box(0.9, 0.3, 0.35, toonMat([0x8a1a2a, 0x2a4a8a, 0x2a6a3a][(r + pr.kind) % 3])); shelf.position.set(0, -0.5 + r * 0.55, 0.06); m.add(shelf) } }
    else if (night.decor === 'greek') { m = new THREE.Group(); const urn = sph(0.35, toonMat(0xc86a3a)); urn.scale.y = 1.3; urn.position.y = 0.45; const neck = cyl(0.14, 0.2, 0.3, toonMat(0xc86a3a)); neck.position.y = 0.95; m.add(urn, neck); const band = cyl(0.36, 0.36, 0.08, toonMat(0x1a1a1a)); band.position.y = 0.5; m.add(band) }
    else if (night.decor === 'school') { m = new THREE.Group(); const top = box(1.2, 0.08, 0.7, toonMat(0xc8a878)); top.position.y = 0.75; m.add(top); for (const [dx, dz] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) { const leg = cyl(0.03, 0.03, 0.75, toonMat(0x6a6a72)); leg.position.set(dx, 0.37, dz); m.add(leg) } const tray = box(0.4, 0.04, 0.3, toonMat([0xff8a3a, 0x3a8aff, 0x6ad86a][pr.kind])); tray.position.set(0.2, 0.81, 0); m.add(tray) }
    else if (night.decor === 'gameshow') { m = box(0.8, 0.8, 0.8, new THREE.MeshBasicMaterial({ color: [0xff4ad8, 0x5affe8, 0xffd23a][pr.kind] })); m.position.y = 0.4; const q = box(0.82, 0.15, 0.82, toonMat(0x1a1424)); q.position.y = 0.0; m.add(q) }
    else { m = box(0.9, 0.6, 0.6, toonMat(0x7a4a22)); m.position.y = 0.3; const lid = box(0.92, 0.2, 0.62, toonMat(0xd8a83a)); lid.position.y = 0.38; m.add(lid) }
    m.position.x = pr.x; m.position.z = pr.z; m.rotation.y = pr.rot
    group.add(m)
  }

  // fireflies / embers / dust floating in the air
  const motes = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 240 * 3 }, (_, i) => (i % 3 === 1 ? 0.5 + Math.random() * 2.6 : Math.random() * span)), 3)),
    new THREE.PointsMaterial({ color: night.decor === 'forest' ? 0xc8ff6a : night.decor === 'kingdom' || night.decor === 'dungeon' ? 0xff8a3a : 0xffffff, size: 0.08, transparent: true, opacity: 0.8 }),
  )
  group.add(motes)

  return { group, lights, motes }
}

// ── Noah the animatronic ──────────────────────────────────────────────
// A shared endoskeleton (legs, torso, arms, metal joints) wearing a
// costume for each night. Returns parts the game animates: legs, arms,
// jaw, eyes.
export function makeNoah(kind) {
  const root = new THREE.Group()
  const body = new THREE.Group(); root.add(body)
  const metal = toonMat(0x8a8e9a), dark = toonMat(0x2a2a32)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a })
  const C = {
    rider: { skin: 0x5a6a8a, suit: 0x2a3a6a, trim: 0xc8c8d8, eye: 0x6ab8ff },
    dragon: { skin: 0xc8442a, suit: 0xa8341a, trim: 0xffb84a, eye: 0xffd23a },
    cat: { skin: 0x6a6a72, suit: 0x4a4a52, trim: 0xe8e0d0, eye: 0x9aff4a },
    wizard: { skin: 0xc8a888, suit: 0x2a1a3a, trim: 0xffc84a, eye: 0xff4a2a },
    dm: { skin: 0x6a2a2a, suit: 0x3a1a1a, trim: 0xd8a83a, eye: 0xff2a2a },
    minotaur: { skin: 0x7a4a2a, suit: 0x8a3a1a, trim: 0xffd86a, eye: 0xff6a1a },
    monitor: { skin: 0xd8b890, suit: 0x4a5a7a, trim: 0xffd23a, eye: 0xff3a3a },
    host: { skin: 0xc8a8a8, suit: 0x2a0a3a, trim: 0xff4ad8, eye: 0x5affe8 },
  }[kind]
  eyeMat.color.setHex(C.eye)
  const skin = toonMat(C.skin), suit = toonMat(C.suit), trim = toonMat(C.trim)

  // legs (with exposed knee joints)
  const legs = []
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.22, 1.05, 0)
    const thigh = cyl(0.13, 0.11, 0.55, suit); thigh.position.y = -0.27
    const knee = sph(0.1, metal); knee.position.y = -0.56
    const shin = cyl(0.07, 0.07, 0.45, metal); shin.position.y = -0.8
    const foot = box(0.22, 0.12, 0.36, dark); foot.position.set(0, -1.0, 0.06)
    hip.add(thigh, knee, shin, foot)
    body.add(hip); legs.push(hip)
  }
  // torso
  const torso = box(0.72, 0.8, 0.42, suit); torso.position.y = 1.45; body.add(torso)
  // a speaker grille on the chest, like an old animatronic
  const grille = box(0.34, 0.3, 0.04, dark); grille.position.set(0, 1.5, 0.22); body.add(grille)
  for (let k = 0; k < 4; k++) { const slot = box(0.28, 0.025, 0.02, metal); slot.position.set(0, 1.39 + k * 0.07, 0.245); slot.userData.noOutline = true; body.add(slot) }
  const belt = box(0.74, 0.08, 0.44, trim); belt.position.set(0, 1.12, 0); body.add(belt)
  // arms
  const arms = []
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.46, 1.75, 0)
    const ball = sph(0.12, metal); sh.add(ball)
    const upper = cyl(0.09, 0.08, 0.5, suit); upper.position.y = -0.28; sh.add(upper)
    const elbow = sph(0.08, metal); elbow.position.y = -0.55; sh.add(elbow)
    const fore = cyl(0.06, 0.06, 0.45, metal); fore.position.y = -0.8; sh.add(fore)
    const hand = sph(0.11, dark); hand.position.y = -1.05; hand.scale.set(1, 1.2, 0.8); sh.add(hand)
    body.add(sh); arms.push(sh)
  }
  // neck + head pivot
  const neck = cyl(0.07, 0.07, 0.2, metal); neck.position.y = 1.95; body.add(neck)
  const head = new THREE.Group(); head.position.y = 2.15; body.add(head)
  const jaw = new THREE.Group(); head.add(jaw)
  const eyes = []
  const addEyes = (y, z, spread, r = 0.07) => {
    for (const s of [-1, 1]) {
      const sock = sph(r * 1.7, dark); sock.position.set(s * spread, y, z - 0.02); sock.scale.z = 0.5; head.add(sock)
      const e = sph(r, eyeMat, 10, 8); e.position.set(s * spread, y, z + 0.02); e.userData.noOutline = true; head.add(e); eyes.push(e)
    }
  }
  const teeth = (w, y, z, n = 6) => { for (let i = 0; i < n; i++) { const t = cone(0.03, 0.08, trim, 4); t.rotation.x = Math.PI; t.position.set(-w / 2 + (i + 0.5) * (w / n), y, z); t.userData.noOutline = true; head.add(t) } }

  if (kind === 'rider') {
    // a knight's helmet with a visor slit, a cape, a sword, little robo dragon wings
    const helm = box(0.5, 0.5, 0.5, skin); helm.position.y = 0.05; head.add(helm)
    const crest = box(0.06, 0.25, 0.5, trim); crest.position.y = 0.38; head.add(crest)
    const visor = box(0.42, 0.08, 0.04, dark); visor.position.set(0, 0.08, 0.26); head.add(visor)
    addEyes(0.08, 0.27, 0.11, 0.045)
    const chin = box(0.44, 0.14, 0.44, skin); chin.position.set(0, -0.2, 0.02); jaw.add(chin)
    const cape = box(0.8, 1.3, 0.05, toonMat(0x1a4ab8)); cape.position.set(0, 1.35, -0.26); cape.rotation.x = 0.12; body.add(cape)
    const sword = box(0.06, 1.0, 0.03, trim); sword.position.y = -1.5; arms[1].add(sword)
    for (const s of [-1, 1]) { const w = box(0.04, 0.6, 0.7, toonMat(0x4a8aff)); w.position.set(s * 0.3, 1.8, -0.4); w.rotation.set(0.3, s * 0.6, s * 0.5); body.add(w) }
  } else if (kind === 'dragon') {
    // dragon head with snout, horns and a frill; big wings; a tail
    const skull = box(0.48, 0.42, 0.48, skin); head.add(skull)
    const snout = box(0.32, 0.2, 0.42, skin); snout.position.set(0, -0.02, 0.4); head.add(snout)
    addEyes(0.1, 0.25, 0.16)
    for (const s of [-1, 1]) { const h = cone(0.06, 0.4, trim, 6); h.position.set(s * 0.16, 0.32, -0.1); h.rotation.x = -0.6; head.add(h) }
    const jawM = box(0.3, 0.1, 0.4, skin); jawM.position.set(0, -0.16, 0.36); jaw.add(jawM)
    teeth(0.28, -0.08, 0.6, 5)
    // folded bat-like wings: a bone spar with a thin triangular sail, swept back
    for (const s of [-1, 1]) {
      const wing = new THREE.Group(); wing.position.set(s * 0.3, 1.8, -0.24)
      const bone = cyl(0.04, 0.03, 1.1, metal); bone.rotation.z = s * -1.0; bone.position.set(s * 0.45, 0.28, 0); wing.add(bone)
      const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(s * 0.95, 0.6); shape.lineTo(s * 0.75, -0.55); shape.lineTo(s * 0.35, -0.35); shape.lineTo(0, -0.6); shape.lineTo(0, 0)
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(shape), toonMat(0xff7a3a, { side: THREE.DoubleSide }))
      sail.rotation.y = s * 0.5
      wing.add(sail)
      wing.rotation.y = s * 0.35
      body.add(wing); arms.push(wing)
    }
    const tail = cone(0.16, 1.4, skin, 8); tail.rotation.x = -1.9; tail.position.set(0, 0.8, -0.7); body.add(tail)
  } else if (kind === 'cat') {
    // round cat head with pointy ears, whiskers, stripes, a long tail
    const skull = sph(0.3, skin); skull.scale.set(1.1, 0.95, 1); head.add(skull)
    for (const s of [-1, 1]) { const ear = cone(0.12, 0.26, skin, 4); ear.position.set(s * 0.18, 0.3, 0); head.add(ear); const inner = cone(0.06, 0.14, trim, 4); inner.position.set(s * 0.18, 0.29, 0.05); head.add(inner) }
    const muzzle = sph(0.14, trim); muzzle.position.set(0, -0.08, 0.24); muzzle.scale.set(1.2, 0.8, 0.8); head.add(muzzle)
    addEyes(0.06, 0.25, 0.12, 0.06)
    for (const s of [-1, 1]) for (const k of [-1, 1]) { const w = box(0.3, 0.012, 0.012, trim); w.position.set(s * 0.26, -0.06 + k * 0.03, 0.26); w.rotation.z = k * 0.15 * s; head.add(w) }
    const jawM = box(0.18, 0.06, 0.12, skin); jawM.position.set(0, -0.2, 0.22); jaw.add(jawM)
    teeth(0.16, -0.15, 0.28, 4)
    for (let k = 0; k < 3; k++) { const st = box(0.74, 0.06, 0.44, dark); st.position.set(0, 1.25 + k * 0.2, 0); body.add(st) }
    const tail = new THREE.Group(); tail.position.set(0, 1.1, -0.22)
    const t1 = cyl(0.06, 0.08, 0.9, skin); t1.rotation.x = -0.9; t1.position.set(0, 0.25, -0.35); tail.add(t1)
    body.add(tail); arms.push(tail)
  } else if (kind === 'wizard') {
    // tall pointy hat, round glasses-free goggle eyes, long robe, wand with a glowing tip, beard
    const skull = sph(0.26, skin); head.add(skull)
    const brim = cyl(0.42, 0.42, 0.04, suit, 20); brim.position.y = 0.18; head.add(brim)
    const hat = cone(0.28, 0.75, suit, 16); hat.position.set(0, 0.55, -0.04); hat.rotation.x = -0.15; head.add(hat)
    const band = cyl(0.28, 0.29, 0.07, trim, 16); band.position.y = 0.23; head.add(band)
    addEyes(0.04, 0.23, 0.1, 0.065)
    const beard = cone(0.22, 0.5, toonMat(0xd8d8e0), 10); beard.rotation.x = Math.PI; beard.position.set(0, -0.32, 0.12); jaw.add(beard)
    const robe = cone(0.62, 1.3, suit, 16); robe.position.y = 0.75; body.add(robe)
    for (const s of [-1, 1]) { const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), glow(0xffd84a)); star.position.set(s * 0.26, 1.0 + s * 0.2, 0.32); body.add(star) }
    const wand = cyl(0.02, 0.025, 0.55, toonMat(0x5a3a22)); wand.position.set(0, -1.25, 0.1); wand.rotation.x = 0.4; arms[1].add(wand)
    const tip = sph(0.06, glow(0xfff0a0), 8, 6); tip.position.set(0, -1.5, 0.22); tip.userData.noOutline = true; arms[1].add(tip)
  } else if (kind === 'dm') {
    // the Dungeon Master: a giant red twenty-sided die for a head, a crown, a cape, a dice bag
    const die = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), toonMat(0xb81a1a, { flatShading: true })); head.add(die)
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.16), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(64, 48, (ctx, w, h) => { ctx.fillStyle = '#ffd86a'; ctx.font = '900 34px "Arial Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('20', w / 2, h / 2) }) }))
    num.position.set(0, 0.18, 0.28); num.rotation.x = -0.4; head.add(num)
    addEyes(-0.02, 0.3, 0.1, 0.06)
    const jawM = box(0.3, 0.08, 0.2, dark); jawM.position.set(0, -0.26, 0.16); jaw.add(jawM)
    teeth(0.28, -0.2, 0.25, 6)
    for (let k = 0; k < 5; k++) { const sp = cone(0.05, 0.16, trim, 4); const a = k / 5 * Math.PI * 2; sp.position.set(Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2); head.add(sp) }
    const ring = cyl(0.24, 0.24, 0.06, trim, 12); ring.position.y = 0.35; head.add(ring)
    const cape = box(0.85, 1.6, 0.05, toonMat(0x5a0a1a)); cape.position.set(0, 1.2, -0.26); body.add(cape)
    const bag = sph(0.15, toonMat(0x6a4a2a)); bag.position.set(0, -1.15, 0.05); arms[0].add(bag)
  }
  else if (kind === 'minotaur') {
    // a bull head with big curved horns and a nose ring, bronze armor
    const skull = box(0.5, 0.48, 0.5, skin); head.add(skull)
    const snout = box(0.38, 0.26, 0.24, toonMat(0x9a6a4a)); snout.position.set(0, -0.1, 0.32); head.add(snout)
    for (const s of [-1, 1]) { const nostril = sph(0.035, dark); nostril.position.set(s * 0.08, -0.06, 0.45); head.add(nostril) }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 14), trim); ring.position.set(0, -0.2, 0.46); head.add(ring)
    addEyes(0.08, 0.26, 0.15)
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 6, 10, Math.PI * 0.6), toonMat(0xf4ead0))
      horn.position.set(s * 0.28, 0.25, 0); horn.rotation.set(0, s > 0 ? 0 : Math.PI, 0.3)
      head.add(horn)
      const ear = box(0.14, 0.06, 0.1, skin); ear.position.set(s * 0.3, 0.12, 0); head.add(ear)
    }
    const jawM = box(0.34, 0.1, 0.22, skin); jawM.position.set(0, -0.26, 0.26); jaw.add(jawM)
    teeth(0.3, -0.21, 0.37, 5)
    const chest = box(0.76, 0.5, 0.46, toonMat(0xc8883a)); chest.position.y = 1.55; body.add(chest)
    const axe = box(0.06, 1.2, 0.06, toonMat(0x5a3a22)); axe.position.y = -1.4; arms[1].add(axe)
    const blade = cyl(0.3, 0.3, 0.04, metal, 3); blade.rotation.x = Math.PI / 2; blade.position.set(0.15, -1.9, 0); arms[1].add(blade)
  } else if (kind === 'monitor') {
    // a strict hall monitor: cap, glasses, orange sash, whistle, clipboard
    const skull = sph(0.27, skin); head.add(skull)
    const cap = cyl(0.27, 0.28, 0.12, toonMat(0x2a3a6a), 16); cap.position.y = 0.18; head.add(cap)
    const brim = box(0.3, 0.03, 0.2, toonMat(0x2a3a6a)); brim.position.set(0, 0.13, 0.25); head.add(brim)
    addEyes(0.02, 0.24, 0.1, 0.06)
    for (const s of [-1, 1]) { const lens = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 14), dark); lens.position.set(s * 0.1, 0.02, 0.27); head.add(lens) }
    const jawM = box(0.22, 0.06, 0.12, skin); jawM.position.set(0, -0.2, 0.2); jaw.add(jawM)
    teeth(0.2, -0.15, 0.26, 5)
    const sash = box(0.12, 0.95, 0.46, toonMat(0xff8a1a)); sash.position.set(0, 1.45, 0); sash.rotation.z = 0.7; body.add(sash)
    const whistle = cyl(0.04, 0.04, 0.1, trim); whistle.rotation.x = Math.PI / 2; whistle.position.set(0.1, 1.75, 0.24); body.add(whistle)
    const board = box(0.35, 0.45, 0.03, toonMat(0xa87a4a)); board.position.set(0, -1.15, 0.12); arms[0].add(board)
    const paper = box(0.3, 0.38, 0.01, toonMat(0xf8f8f0)); paper.position.set(0, -1.15, 0.14); arms[0].add(paper)
  } else if (kind === 'host') {
    // a game-show host: shiny top hat, huge grin, bow tie, sparkly jacket, microphone
    const skull = sph(0.27, skin); head.add(skull)
    const brim = cyl(0.36, 0.36, 0.04, toonMat(0x1a0a2a), 20); brim.position.y = 0.2; head.add(brim)
    const hat = cyl(0.22, 0.22, 0.4, toonMat(0x1a0a2a), 20); hat.position.y = 0.42; head.add(hat)
    const band = cyl(0.225, 0.225, 0.07, trim, 20); band.position.y = 0.28; head.add(band)
    addEyes(0.05, 0.24, 0.1, 0.065)
    const grin = box(0.3, 0.07, 0.05, toonMat(0xf8f8f0)); grin.position.set(0, -0.12, 0.25); head.add(grin)
    const jawM = box(0.26, 0.06, 0.14, skin); jawM.position.set(0, -0.2, 0.2); jaw.add(jawM)
    for (const s of [-1, 1]) { const bow = cone(0.08, 0.14, trim, 4); bow.rotation.z = s * Math.PI / 2; bow.position.set(s * 0.08, 1.88, 0.23); body.add(bow) }
    for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), glow(k % 2 ? 0xff4ad8 : 0x5affe8)); sp.position.set(((k * 37) % 60) / 100 - 0.3, 1.2 + ((k * 23) % 50) / 100, 0.22); sp.userData.noOutline = true; body.add(sp) }
    const mic = cyl(0.025, 0.02, 0.3, metal); mic.position.set(0, -1.2, 0.08); arms[1].add(mic)
    const micHead = sph(0.06, dark); micHead.position.set(0, -1.38, 0.08); arms[1].add(micHead)
  }
  addInkOutline(root, { width: 0.008 })
  root.userData = { body, legs, arms, head, jaw, eyes, eyeMat, kind }
  return root
}

// Pose Noah for this frame.
export function animateNoah(model, n, t) {
  const { body, legs, arms, head, jaw, eyeMat } = model.userData
  const walking = !n.frozen
  const ph = n.walkPhase
  legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(ph + i * Math.PI) * 0.55 : 0 })
  arms.forEach((a, i) => {
    if (i >= 2) { a.rotation.z = Math.sin(t * 4 + i) * 0.15; return }
    // arms reach forward when chasing — creepy
    a.rotation.x = n.mode === 'chase' ? -1.3 + Math.sin(ph + i) * 0.1 : walking ? Math.sin(ph + i * Math.PI + Math.PI) * 0.4 : 0
  })
  body.position.y = walking ? Math.abs(Math.sin(ph)) * 0.06 : 0
  // jerky animatronic head twitch, jaw opens wide while chasing
  head.rotation.y = n.frozen ? Math.sin(t * 40) * 0.03 : Math.round(Math.sin(t * 0.9) * 3) * 0.12
  head.rotation.z = n.frozen ? 0.15 : 0
  jaw.rotation.x = n.mode === 'chase' ? 0.35 + Math.sin(t * 18) * 0.08 : 0.05
  eyeMat.color.setScalar(1)
  const base = { rider: 0x6ab8ff, dragon: 0xffd23a, cat: 0x9aff4a, wizard: 0xff4a2a, dm: 0xff2a2a, minotaur: 0xff6a1a, monitor: 0xff3a3a, host: 0x5affe8 }[model.userData.kind]
  eyeMat.color.setHex(n.mode === 'chase' ? 0xff1a0a : base)
  if (n.frozen && Math.floor(t * 10) % 2) eyeMat.color.setHex(0x222222) // flickering when held in the light
}

// ── Hats (shop) ───────────────────────────────────────────────────────
export function makeHat(id) {
  const g = new THREE.Group()
  if (!id) return g
  const kind = id.replace('hat:', '')
  if (kind === 'cap') {
    const dome = sph(0.25, toonMat(0xd83a3a), 16, 8); dome.scale.y = 0.6; g.add(dome)
    const bill = box(0.26, 0.03, 0.22, toonMat(0xd83a3a)); bill.position.set(0, -0.02, -0.25); g.add(bill)
  } else if (kind === 'crown') {
    const band = cyl(0.22, 0.22, 0.14, toonMat(0xffd23a), 12); band.position.y = 0.04; g.add(band)
    for (let k = 0; k < 6; k++) { const pt = cone(0.05, 0.14, toonMat(0xffd23a), 4); const a = k / 6 * Math.PI * 2; pt.position.set(Math.cos(a) * 0.2, 0.17, Math.sin(a) * 0.2); g.add(pt) }
    const gem = sph(0.04, glow(0xff3a6a), 8, 6); gem.position.set(0, 0.05, -0.22); g.add(gem)
  } else if (kind === 'wizard') {
    const brim = cyl(0.34, 0.34, 0.03, toonMat(0x3a2a8a), 16); g.add(brim)
    const tall = cone(0.22, 0.6, toonMat(0x3a2a8a), 14); tall.position.y = 0.3; tall.rotation.x = 0.2; g.add(tall)
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), glow(0xffd84a)); star.position.set(0, 0.25, -0.16); g.add(star)
  } else if (kind === 'viking') {
    const dome = sph(0.25, toonMat(0xa8b0c0), 16, 8); dome.scale.y = 0.7; g.add(dome)
    for (const sd of [-1, 1]) { const horn = cone(0.06, 0.3, toonMat(0xf4ead0), 8); horn.position.set(sd * 0.27, 0.12, 0); horn.rotation.z = -sd * 0.9; g.add(horn) }
  } else if (kind === 'bunny') {
    for (const sd of [-1, 1]) { const ear = sph(0.08, toonMat(0xffffff), 10, 8); ear.scale.set(0.7, 2.6, 0.5); ear.position.set(sd * 0.1, 0.25, 0); g.add(ear); const inner = sph(0.05, toonMat(0xffa8c8), 8, 6); inner.scale.set(0.6, 2.2, 0.3); inner.position.set(sd * 0.1, 0.25, -0.03); g.add(inner) }
  } else if (kind === 'tophat') {
    const brim = cyl(0.3, 0.3, 0.03, toonMat(0x1a1a22), 16); g.add(brim)
    const tall = cyl(0.19, 0.19, 0.34, toonMat(0x1a1a22), 16); tall.position.y = 0.18; g.add(tall)
    const band = cyl(0.195, 0.195, 0.06, toonMat(0xd83a3a), 16); band.position.y = 0.05; g.add(band)
  } else if (kind === 'dragon') {
    const hood = sph(0.27, toonMat(0x3aa85a), 16, 10); hood.scale.set(1, 0.8, 1.05); g.add(hood)
    for (let k = 0; k < 4; k++) { const sp = cone(0.05, 0.13, toonMat(0xffd23a), 4); sp.position.set(0, 0.2 - k * 0.02, 0.05 + k * 0.08); sp.rotation.x = 0.5; g.add(sp) }
    for (const sd of [-1, 1]) { const e = sph(0.05, toonMat(0xffffff), 8, 6); e.position.set(sd * 0.12, 0.12, -0.2); g.add(e) }
  }
  return g
}
const outfitColor = (look, fallback) => {
  const map = { 'outfit:pajamas': '#6a8aff', 'outfit:knight': '#b8c0d0', 'outfit:astro': '#f4f4f8', 'outfit:ninja': '#2a2a34', 'outfit:camo': '#5a7a3a' }
  return (look && map[look.outfit]) || fallback
}

// A kid character (used for friends and the lobby mirror). Faces -z.
export function makeKid(color, look) {
  const g = new THREE.Group()
  const hoodie = toonMat(new THREE.Color(outfitColor(look, color)).getHex())
  const body = cyl(0.26, 0.3, 0.75, hoodie, 14); body.position.y = 0.95; g.add(body)
  for (const sd of [-1, 1]) { const leg = cyl(0.09, 0.09, 0.6, toonMat(look?.outfit === 'outfit:knight' ? 0x8a92a4 : 0x2a3a5a)); leg.position.set(sd * 0.12, 0.3, 0); g.add(leg) }
  if (look?.outfit === 'outfit:knight') { const plate = box(0.4, 0.4, 0.08, toonMat(0xd8dce8)); plate.position.set(0, 1.0, -0.26); g.add(plate) }
  if (look?.outfit === 'outfit:astro') { const pack = box(0.36, 0.5, 0.2, toonMat(0xc8c8d0)); pack.position.set(0, 1.0, 0.3); g.add(pack) }
  if (look?.outfit === 'outfit:pajamas') for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), glow(0xffd84a)); st.position.set(Math.sin(k * 2) * 0.2, 0.7 + k * 0.15, -0.27); st.userData.noOutline = true; g.add(st) }
  const head = sph(0.22, toonMat(0xf4c89a)); head.position.y = 1.52; g.add(head)
  if (look?.outfit === 'outfit:ninja') { const mask = sph(0.225, toonMat(0x2a2a34)); mask.position.y = 1.52; mask.scale.set(1, 0.6, 1); mask.position.y = 1.46; g.add(mask) }
  if (look?.outfit === 'outfit:astro') { const visor = sph(0.3, new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.3 })); visor.position.y = 1.52; visor.userData.noOutline = true; g.add(visor) }
  for (const sd of [-1, 1]) { const e = sph(0.035, new THREE.MeshBasicMaterial({ color: 0x1a1220 }), 8, 6); e.position.set(sd * 0.08, 1.54, -0.2); e.userData.noOutline = true; g.add(e) }
  const hat = makeHat(look?.hat); hat.position.y = 1.7; g.add(hat)
  const arm = cyl(0.07, 0.07, 0.5, hoodie); arm.rotation.x = Math.PI / 2; arm.position.set(0.28, 1.1, -0.22); g.add(arm)
  const torch = cyl(0.05, 0.05, 0.22, toonMat(0x3a3a44)); torch.rotation.x = Math.PI / 2; torch.position.set(0.28, 1.1, -0.5); g.add(torch)
  g.userData = { body, hat }
  return g
}

// ── Friends (other players) ───────────────────────────────────────────
// A kid in their outfit (or a hoodie of their color) holding a flashlight
// that casts a visible beam, with a name tag floating above.
export function makeFriend(name, color, look) {
  const g = makeKid(color, look)
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }))
  beam.rotation.x = -Math.PI / 2; beam.position.set(0.28, 1.1, -4.1); beam.userData.noOutline = true
  g.add(beam)
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(10,6,16,0.7)'; ctx.beginPath(); ctx.roundRect(4, 8, w - 8, h - 16, 20); ctx.fill()
    ctx.fillStyle = color; ctx.font = '900 30px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name.slice(0, 12), w / 2, h / 2)
  }), depthTest: false }))
  tag.scale.set(1.2, 0.3, 1); tag.position.y = 2.2
  g.add(tag)
  addInkOutline(g, { width: 0.006 })
  g.userData.beam = beam
  return g
}
