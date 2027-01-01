// ── Kaiju Smash: the city (buildings that crumble floor by floor, roads, cars, people, debris) ──
import * as THREE from 'three'
import { makeCar, makeFoodTruck, makeTree, makePeople, makePine, makePalm, makeSpire, makeGiantFood, makeVolcano } from './models.js'

export const FLOOR_H = 2.5
const BLOCKS = 10, BLOCK = 52, ROAD = 16, PITCH = BLOCK + ROAD
export const HALF = BLOCKS * PITCH / 2
const R = (() => { let s = 12345; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } })()
function windowsTex(base) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d')
  g.fillStyle = base; g.fillRect(0, 0, 64, 64)
  for (let k = 0; k < 4; k++) { const lit = Math.random() < 0.35; g.fillStyle = lit ? '#fff4b0' : '#3a4a6a'; g.fillRect(4 + k * 15, 18, 10, 30); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(4 + k * 15, 18, 10, 4) }
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, 0, 64, 4)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t
}

export function buildCity(scene, C) {
  const group = new THREE.Group(); scene.add(group)
  // ground, roads and sidewalks
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 400, HALF * 2 + 400), new THREE.MeshStandardMaterial({ color: C.road, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground)
  const st = C.style || 'city'
  const outside = new THREE.Mesh(new THREE.RingGeometry(HALF + 30, HALF + 900, 48), new THREE.MeshStandardMaterial({ color: st === 'tropic' ? '#3ab8e8' : C.ground, roughness: st === 'tropic' ? 0.1 : 1, metalness: st === 'space' ? 0.3 : 0 })); outside.rotation.x = -Math.PI / 2; outside.position.y = 0.02; group.add(outside)
  if (st === 'tropic') { const beach = new THREE.Mesh(new THREE.RingGeometry(HALF + 8, HALF + 60, 48), new THREE.MeshStandardMaterial({ color: C.ground })); beach.rotation.x = -Math.PI / 2; beach.position.y = 0.04; group.add(beach); const v = makeVolcano(); v.position.set(HALF + 240, 0, -HALF * 0.3); group.add(v) }
  const makeTreeFor = () => st === 'snow' ? makePine() : st === 'tropic' ? makePalm() : st === 'space' ? makeSpire() : makeTree()
  const lineM = new THREE.MeshBasicMaterial({ color: '#f4e070' })
  for (let k = 0; k <= BLOCKS; k++) { const p = -HALF + k * PITCH - ROAD / 2; for (const vert of [0, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(vert ? 0.6 : HALF * 2, vert ? HALF * 2 : 0.6), lineM); l.rotation.x = -Math.PI / 2; l.position.set(vert ? p : 0, 0.03, vert ? 0 : p); group.add(l) } }
  const buildings = [], texCache = {}, props = [], foods = [], trees = []
  const walkM = new THREE.MeshStandardMaterial({ color: '#b8b0a8', roughness: 0.9 })
  function building(x, z, w, d, floors, color, special) {
    if (!texCache[color]) texCache[color] = [0, 1, 2].map(() => windowsTex(color))
    const map = texCache[color][Math.floor(R() * 3)].clone(); map.needsUpdate = true; map.repeat.set(Math.max(1, Math.round(w / 6)), floors)
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.7, ...(st === 'space' ? { emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.35, metalness: 0.3 } : {}) })
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), mat); m.receiveShadow = true // (buildings don't cast shadows, so the city draws fast)
    const b = { x, z, w, d, floors, maxFloors: floors, dmg: 0, floorHp: w * d * 0.06, mesh: m, mat, alive: true, shake: 0, special, color }
    // snowy roofs, or space domes
    if (st === 'snow') { b.cap = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 1.2, d + 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 })); group.add(b.cap) }
    if (st === 'space' && R() < 0.5) { b.cap = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) / 2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8ad8ff', transparent: true, opacity: 0.6, emissive: '#3a8aff', emissiveIntensity: 0.4 })); b.capDome = true; group.add(b.cap) }
    setHeight(b); group.add(m); buildings.push(b); return b
  }
  function setHeight(b) { const h = Math.max(0.01, b.floors * FLOOR_H); b.mesh.scale.y = h; b.mesh.position.set(b.x, h / 2, b.z); b.mat.map.repeat.y = Math.max(1, b.floors); b.h = h; if (b.cap) { b.cap.position.set(b.x, h + (b.capDome ? 0 : 0.6), b.z); b.cap.visible = b.floors > 0 } }
  for (let bx = 0; bx < BLOCKS; bx++) for (let bz = 0; bz < BLOCKS; bz++) {
    const cx = -HALF + bx * PITCH + BLOCK / 2, cz = -HALF + bz * PITCH + BLOCK / 2
    const sw = new THREE.Mesh(new THREE.BoxGeometry(BLOCK + 4, 0.3, BLOCK + 4), walkM); sw.position.set(cx, 0.15, cz); sw.receiveShadow = true; group.add(sw)
    const center = Math.abs(bx - 4.5) + Math.abs(bz - 4.5), r = R()
    if (bx === 2 && bz === 7) { // the giant food shop (a donut, hot cocoa, a pineapple or a space cake)
      building(cx, cz, 30, 30, 3, '#ff9ad8', 'donut')
      const dn = makeGiantFood(C.food || 'donut'); dn.position.set(cx, 3 * FLOOR_H + 4, cz); group.add(dn); foods.push({ m: dn, x: cx, z: cz, y: 3 * FLOOR_H + 4, kind: 'donut', food: C.food || 'donut', grow: 0.35, heal: 60 })
      continue
    }
    if (bx === 5 && bz === 5) { // the TV tower
      const t = building(cx, cz, 10, 10, 34, '#d8d8e8', 'tower'); void t
      continue
    }
    if (r < 0.12 && center > 2) { // a park
      const grass = new THREE.Mesh(new THREE.BoxGeometry(BLOCK, 0.4, BLOCK), new THREE.MeshStandardMaterial({ color: st === 'snow' ? '#f4f8ff' : st === 'space' ? '#3a2a5a' : st === 'tropic' ? '#f4dc9a' : '#5aa84a' })); grass.position.set(cx, 0.2, cz); group.add(grass)
      for (let k = 0; k < 8; k++) { const t = makeTreeFor(); const x = cx + (R() - 0.5) * 44, z = cz + (R() - 0.5) * 44; t.position.set(x, 0.3, z); t.scale.setScalar(0.8 + R() * 0.6); group.add(t); trees.push({ m: t, x, z, alive: true }) }
      continue
    }
    // 1 to 4 buildings per block; taller near the middle of the city
    const tall = 1 + Math.max(0, 7 - center) * 0.22
    const lots = r < 0.35 ? [[0, 0, 1, 1]] : r < 0.7 ? [[-0.25, 0, 0.5, 1], [0.25, 0, 0.5, 1]] : [[-0.25, -0.25, 0.5, 0.5], [0.25, -0.25, 0.5, 0.5], [-0.25, 0.25, 0.5, 0.5], [0.25, 0.25, 0.5, 0.5]]
    for (const [ox, oz, fw, fd] of lots) {
      const w = (BLOCK - 6) * fw - 3 - R() * 4, d = (BLOCK - 6) * fd - 3 - R() * 4, floors = Math.round((2 + R() * 5) * tall)
      building(cx + ox * (BLOCK - 6), cz + oz * (BLOCK - 6), w, d, floors, C.palette[Math.floor(R() * C.palette.length)])
    }
  }
  // cars driving, and food trucks parked around town
  const cars = []
  for (let k = 0; k < 70; k++) {
    const vert = R() < 0.5, lane = Math.floor(R() * (BLOCKS + 1)), p = -HALF + lane * PITCH - ROAD / 2 + (R() < 0.5 ? -3.5 : 3.5), along = (R() - 0.5) * HALF * 2
    const truck = k % 9 === 0, m = truck ? makeFoodTruck(k) : makeCar(k)
    const car = { m, vert, p, along, dir: p > -HALF + lane * PITCH - ROAD / 2 ? 1 : -1, speed: truck ? 0 : 8 + R() * 6, alive: true, truck, food: truck }
    group.add(m); cars.push(car)
    if (truck) foods.push({ car, kind: 'truck', grow: 0.09, heal: 20 })
  }
  // people on the sidewalks
  const NP = 350, people = makePeople(NP), pdata = []
  for (let k = 0; k < NP; k++) { const bx = Math.floor(R() * BLOCKS), bz = Math.floor(R() * BLOCKS), side = Math.floor(R() * 4), t = (R() - 0.5) * BLOCK, cx = -HALF + bx * PITCH + BLOCK / 2, cz = -HALF + bz * PITCH + BLOCK / 2, o = BLOCK / 2 + 1; const x = cx + (side === 0 ? o : side === 1 ? -o : t), z = cz + (side === 2 ? o : side === 3 ? -o : t); pdata.push({ x, z, vx: 0, vz: 0, panic: 0, bob: R() * 6 }); people.setColorAt(k, new THREE.Color(['#ff5a5a', '#5ab8ff', '#ffd84a', '#5aff8a', '#ffffff', '#c87aff'][k % 6])) }
  group.add(people)

  // ── debris: chunks that fly off buildings ──
  const DN = 900, debris = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), DN); debris.count = DN; debris.castShadow = true; group.add(debris)
  const dd = []; const hid = new THREE.Matrix4().makeScale(0, 0, 0)
  for (let k = 0; k < DN; k++) { dd.push({ life: 0 }); debris.setMatrixAt(k, hid) }
  let dk = 0
  const dustG = new THREE.SphereGeometry(1, 8, 6), dust = []
  function chunk(x, y, z, color, n, power = 1) {
    for (let k = 0; k < n; k++) { const d = dd[dk]; dk = (dk + 1) % DN; const a = R() * Math.PI * 2, s = (4 + R() * 10) * power; Object.assign(d, { x: x + (R() - 0.5) * 6, y, z: z + (R() - 0.5) * 6, vx: Math.cos(a) * s, vy: 4 + R() * 12 * power, vz: Math.sin(a) * s, rx: R() * 6, ry: R() * 6, vr: (R() - 0.5) * 10, size: 0.8 + R() * 2.2, life: 3 + R() * 2 }); debris.setColorAt(dk, new THREE.Color(color).multiplyScalar(0.7 + R() * 0.4)) }
    if (debris.instanceColor) debris.instanceColor.needsUpdate = true
  }
  function puff(x, y, z, size = 8) { if (dust.length > 40) { const o = dust.shift(); group.remove(o.m) } const m = new THREE.Mesh(dustG, new THREE.MeshStandardMaterial({ color: '#c8c0b8', transparent: true, opacity: 0.6, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(size * 0.4); group.add(m); dust.push({ m, t: 1.6, size }) }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pv = new THREE.Vector3()
  function stepDebris(dt) {
    for (let k = 0; k < DN; k++) { const d = dd[k]; if (d.life <= 0) continue; d.life -= dt; d.vy -= 30 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < d.size / 2) { d.y = d.size / 2; d.vy *= -0.3; d.vx *= 0.6; d.vz *= 0.6 } d.rx += d.vr * dt; const s = d.life < 0.6 ? d.size * d.life / 0.6 : d.size; m4.compose(pv.set(d.x, d.y, d.z), q.setFromEuler(e.set(d.rx, d.ry, 0)), sc.set(s, s, s)); debris.setMatrixAt(k, d.life > 0 ? m4 : hid) }
    debris.instanceMatrix.needsUpdate = true
    for (const p of [...dust]) { p.t -= dt; p.m.scale.setScalar(p.size * (1.2 - p.t * 0.5)); p.m.material.opacity = Math.max(0, p.t * 0.4); p.m.position.y += dt * 3; if (p.t <= 0) { group.remove(p.m); dust.splice(dust.indexOf(p), 1) } }
  }
  // ── hitting a building: knock floors off the top ──
  function damage(b, amount, fromX, fromZ) {
    if (!b.alive) return 0
    b.dmg += amount; b.shake = 0.3; let lost = 0
    while (b.dmg >= b.floorHp && b.floors > 0) { b.dmg -= b.floorHp; b.floors--; lost++; chunk(b.x, b.floors * FLOOR_H + 2, b.z, b.color, 6, 1); if (R() < 0.5) puff(b.x + (R() - 0.5) * b.w, b.floors * FLOOR_H + 2, b.z + (R() - 0.5) * b.d, Math.max(b.w, b.d) * 0.6) }
    if (lost) setHeight(b)
    if (b.floors <= 0) { b.alive = false; b.mesh.visible = false; if (b.cap) b.cap.visible = false; const rub = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.9, 2.5, b.d * 0.9), new THREE.MeshStandardMaterial({ color: new THREE.Color(b.color).multiplyScalar(0.55), roughness: 1, flatShading: true })); rub.position.set(b.x, 1.25, b.z); rub.rotation.y = R() * 0.4; group.add(rub); for (let k = 0; k < 4; k++) puff(b.x + (R() - 0.5) * b.w, 3, b.z + (R() - 0.5) * b.d, Math.max(b.w, b.d)); chunk(b.x, 4, b.z, b.color, 16, 0.7) }
    void fromX; void fromZ
    return lost
  }
  function stepCity(dt, monsters) {
    stepDebris(dt)
    for (const b of buildings) if (b.shake > 0) { b.shake -= dt; b.mesh.position.x = b.x + Math.sin(b.shake * 80) * 0.3 * b.shake / 0.3 } else if (b.alive) b.mesh.position.x = b.x
    for (const c of cars) { if (!c.alive || c.held) continue
      if (c.flying) { c.vy -= 30 * dt; c.fx += c.vx * dt; c.fy += c.vy * dt; c.fz += c.vz * dt; c.m.position.set(c.fx, c.fy, c.fz); c.m.rotation.x += dt * 5; if (c.fy < 1) { c.flying = false; c.alive = false; c.m.visible = false; chunk(c.fx, 1, c.fz, '#e83a3a', 8, 0.6); puff(c.fx, 1, c.fz, 6); c.landed = { x: c.fx, z: c.fz } } continue }
      const scared = monsters.some(m => Math.hypot(m.x - (c.vert ? c.p : c.along), m.z - (c.vert ? c.along : c.p)) < 60 * m.size)
      c.along += c.dir * c.speed * (scared ? 2.2 : 1) * dt; if (c.along > HALF) c.along = -HALF; if (c.along < -HALF) c.along = HALF
      const x = c.vert ? c.p : c.along, z = c.vert ? c.along : c.p; c.m.position.set(x, 0, z); c.m.rotation.y = c.vert ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2); c.x = x; c.z = z }
    // people run away from monsters (they're fine, just scared!)
    for (let k = 0; k < NP; k++) { const p = pdata[k]; let fx = 0, fz = 0; for (const m of monsters) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); if (d < 90 * m.size) { fx += dx / d; fz += dz / d; p.panic = 2 } } p.panic = Math.max(0, p.panic - dt); const sp = p.panic > 0 ? 9 : 1.2; if (!p.panic && Math.random() < dt * 0.3) { p.vx = (Math.random() - 0.5) * 2; p.vz = (Math.random() - 0.5) * 2 } if (p.panic) { p.vx = fx * sp; p.vz = fz * sp } p.x = Math.max(-HALF, Math.min(HALF, p.x + p.vx * dt)); p.z = Math.max(-HALF, Math.min(HALF, p.z + p.vz * dt)); p.bob += dt * (p.panic ? 16 : 4); m4.makeTranslation(p.x, Math.abs(Math.sin(p.bob)) * (p.panic ? 0.5 : 0.1), p.z); people.setMatrixAt(k, m4) }
    people.instanceMatrix.needsUpdate = true
  }
  return { group, buildings, cars, foods, trees, damage, chunk, puff, stepCity, total: buildings.reduce((a, b) => a + b.maxFloors, 0) }
}
