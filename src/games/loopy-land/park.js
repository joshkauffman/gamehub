// ── Loopy Land: rides, stalls and decorations you can build ──
import * as THREE from 'three'

export const TILE = 2, GRID = 48 // the park is 48 x 48 tiles, each 2 meters
export const tileCenter = (i, j) => new THREE.Vector3(i * TILE + 1, 0, j * TILE + 1)

// size is in tiles; the entrance is in the middle of the front side
export const BUILDS = {
  carousel: { kind: 'ride', name: 'Carousel', size: [3, 3], cost: 800, exc: 3.2, int: 1, nau: 0.4, cap: 12, cycle: 14, price: 2, desc: 'Horses that go round and round. Calm and happy.' },
  ferris: { kind: 'ride', name: 'Ferris Wheel', size: [4, 4], cost: 1400, exc: 4.2, int: 1.2, nau: 0.3, cap: 16, cycle: 22, price: 3, desc: 'A giant wheel with a view of the whole park.' },
  droptower: { kind: 'ride', name: 'Drop Tower', size: [2, 2], cost: 2500, exc: 6.2, int: 7.5, nau: 1.5, cap: 8, cycle: 12, price: 4, desc: 'Up, up, up... and DOWN!' },
  burger: { kind: 'stall', name: 'Burger Stand', size: [1, 1], cost: 300, sells: 'food', price: 3, color: '#e85a3a', desc: 'Burgers for hungry guests.' },
  drinks: { kind: 'stall', name: 'Lemonade Stand', size: [1, 1], cost: 250, sells: 'drink', price: 2, color: '#ffd84a', desc: 'Cold lemonade for thirsty guests.' },
  icecream: { kind: 'stall', name: 'Ice Cream Cart', size: [1, 1], cost: 300, sells: 'food', price: 2, color: '#ff9ad8', desc: 'Yummy ice cream.' },
  restroom: { kind: 'stall', name: 'Restroom', size: [1, 1], cost: 400, sells: 'toilet', price: 0, color: '#5ab8ff', desc: 'Guests need to go somewhere!' },
  tree: { kind: 'decor', name: 'Tree', size: [1, 1], cost: 20 },
  pine: { kind: 'decor', name: 'Pine Tree', size: [1, 1], cost: 20 },
  flowers: { kind: 'decor', name: 'Flower Bed', size: [1, 1], cost: 10 },
  bench: { kind: 'decor', name: 'Bench', size: [1, 1], cost: 30, onPath: true },
  lamp: { kind: 'decor', name: 'Lamp Post', size: [1, 1], cost: 25, onPath: true },
  fountain: { kind: 'decor', name: 'Fountain', size: [2, 2], cost: 200 },
  balloons: { kind: 'decor', name: 'Balloon Arch', size: [1, 1], cost: 60 },
}
export const RIDE_LIST = ['carousel', 'ferris', 'droptower']
export const STALL_LIST = ['burger', 'drinks', 'icecream', 'restroom']
export const DECOR_LIST = ['tree', 'pine', 'flowers', 'bench', 'lamp', 'fountain', 'balloons']
export const footprint = (def, r) => (r % 2 ? [def.size[1], def.size[0]] : def.size)
// the tile a guest walks to, just outside the front of the building
export function entranceOf(def, i, j, r) {
  const [w, d] = footprint(def, r)
  if (r === 0) return [i + Math.floor(w / 2), j + d]
  if (r === 1) return [i + w, j + Math.floor(d / 2)]
  if (r === 2) return [i + Math.floor(w / 2), j - 1]
  return [i - 1, j + Math.floor(d / 2)]
}

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o })
const glow = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k })
function shadows(g) { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } }); return g }

// the 3D model for each thing. Rides have userData.spin / userData.anim for animating.
export function makeBuild(id) {
  if (PART2.has(id)) return makeBuild2(id)
  const g = new THREE.Group(), def = BUILDS[id], [w, d] = def.size, W = w * TILE, D = d * TILE
  const ud = g.userData
  if (id === 'carousel') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 24), M('#f4e0c0')); base.position.y = 0.2; g.add(base)
    const spin = new THREE.Group(); g.add(spin); ud.spin = spin
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.15, 24), M('#c83a5a')); floor.position.y = 0.5; spin.add(floor)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.2), M('#ffd84a', { metalness: 0.6, roughness: 0.2 })); pole.position.y = 2; spin.add(pole)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3, 1.6, 24), M('#ff5a8a')); roof.position.y = 4.3; spin.add(roof)
    for (let k = 0; k < 12; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(3.02, 1.62, 24, 1, true, k / 12 * Math.PI * 2, Math.PI / 12), M('#ffffff', { side: THREE.DoubleSide })); s.position.y = 4.3; spin.add(s) }
    const horses = []
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2, h = new THREE.Group(); h.position.set(Math.cos(a) * 1.8, 1.3, Math.sin(a) * 1.8); h.rotation.y = -a
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 8), M(['#ffffff', '#ffd84a', '#8ad8ff'][k % 3])); body.rotation.x = Math.PI / 2; h.add(body)
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.35, 0.3), body.material); head.position.set(0, 0.25, 0.4); h.add(head)
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3), M('#ffd84a', { metalness: 0.6 })); p.position.y = 0.8; h.add(p)
      spin.add(h); horses.push(h)
    }
    ud.horses = horses
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), glow('#fff4a0', 0.8)); b.position.set(Math.cos(a) * 2.9, 3.55, Math.sin(a) * 2.9); spin.add(b) }
    g.position.y = 0
  }
  if (id === 'ferris') {
    for (const s of [-1, 1]) for (const k of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 8.6), M('#e8e8f0', { metalness: 0.4 })); leg.position.set(k * 1.8, 4, s * 0.9); leg.rotation.x = -s * 0.1; leg.rotation.z = k * 0.22; g.add(leg) }
    const wheel = new THREE.Group(); wheel.position.y = 8; g.add(wheel); ud.wheel = wheel
    const rim = new THREE.Mesh(new THREE.TorusGeometry(6, 0.15, 8, 48), M('#ff5a8a', { metalness: 0.3 })); wheel.add(rim)
    const rim2 = rim.clone(); rim2.position.z = 0.6; wheel.add(rim2)
    for (let k = 0; k < 12; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 12, 0.08), M('#ffffff')); sp.rotation.z = k / 12 * Math.PI; sp.position.z = 0.3; wheel.add(sp) }
    const cars = []
    for (let k = 0; k < 10; k++) {
      const c = new THREE.Group(), a = k / 10 * Math.PI * 2; c.userData.a = a
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 0.8, 10), M(['#ff5a5a', '#ffd84a', '#5ab8ff', '#5aff8a', '#c87aff'][k % 5])); box.position.y = -0.7; c.add(box)
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.4, 10), M('#ffffff')); top.position.y = -0.1; c.add(top)
      c.position.set(Math.cos(a) * 6, Math.sin(a) * 6, 0.3); wheel.add(c); cars.push(c)
    }
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), glow('#fff4a0', 0.8)); b.position.set(Math.cos(a) * 6, Math.sin(a) * 6, -0.15); wheel.add(b) }
    ud.cars = cars
    const plat = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 3), M('#d8d0c8')); plat.position.y = 0.15; g.add(plat)
  }
  if (id === 'droptower') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.9, 24, 0.9), M('#e8e8f0', { metalness: 0.4 })); tower.position.y = 12; g.add(tower)
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 4), M('#ff3a5a')); top.position.y = 24.8; top.rotation.y = Math.PI / 4; g.add(top)
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), glow('#ff3a3a', 1.5)); light.position.y = 25.8; g.add(light)
    const ring = new THREE.Group(); ring.position.y = 2; g.add(ring); ud.gondola = ring
    const r0 = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.35, 8, 16), M('#ffd84a')); r0.rotation.x = Math.PI / 2; ring.add(r0)
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, s = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.3), M('#3a3a4a')); s.position.set(Math.cos(a) * 1.5, -0.4, Math.sin(a) * 1.5); s.rotation.y = -a; ring.add(s) }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2, 0.5, 16), M('#d8d0c8')); base.position.y = 0.25; g.add(base)
  }
  if (def.kind === 'stall') {
    if (id === 'restroom') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 1.7), M('#f4f4ff')); b.position.y = 1.1; g.add(b)
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 1.9), M(def.color)); roof.position.y = 2.3; g.add(roof)
      for (const s of [-0.4, 0.4]) { const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.05), M(s < 0 ? '#5ab8ff' : '#ff8ad0')); door.position.set(s, 0.7, 0.86); g.add(door) }
    } else if (id === 'icecream') {
      const cart = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.9), M('#ffffff')); cart.position.y = 0.75; g.add(cart)
      for (const s of [-0.5, 0.5]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 12), M('#3a3a4a')); wh.rotation.x = Math.PI / 2; wh.position.set(s, 0.25, 0.48); g.add(wh) }
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.5, 12), M(def.color)); umb.position.y = 2.3; g.add(umb)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2), M('#ffffff')); pole.position.y = 1.7; g.add(pole)
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 8), M('#e8b870')); cone.rotation.x = Math.PI; cone.position.set(0, 1.45, 0.3); g.add(cone)
      const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), M('#ff9ad8')); scoop.position.set(0, 1.7, 0.3); g.add(scoop)
    } else {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.4), M('#f4e0c0')); b.position.y = 0.6; g.add(b)
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.5), M('#8a5a32')); counter.position.set(0, 1.2, 0.6); g.add(counter)
      for (let k = 0; k < 5; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 1.7), M(k % 2 ? '#ffffff' : def.color)); st.position.set(-0.68 + k * 0.34, 2.15, 0.2); st.rotation.x = 0.3; g.add(st) }
      for (const s of [-0.75, 0.75]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1), M('#ffffff')); p.position.set(s, 1.7, 0.85); g.add(p) }
      const sign = id === 'burger' ? new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 14), M('#c8702a')) : new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.5, 12), M('#fff08a'))
      sign.position.y = 2.75; if (id === 'burger') sign.rotation.x = Math.PI / 2; g.add(sign)
    }
  }
  if (id === 'tree') { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 1.6), M('#8a5a32')); t.position.y = 0.8; g.add(t); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M('#4ac85a', { flatShading: true })); c.position.y = 2.1; g.add(c) }
  if (id === 'pine') { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1), M('#8a5a32')); t.position.y = 0.5; g.add(t); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9 - k * 0.22, 1.1, 8), M('#2a8a4a', { flatShading: true })); c.position.y = 1.3 + k * 0.6; g.add(c) } }
  if (id === 'flowers') { const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 1.8), M('#8a5a32')); bed.position.y = 0.12; g.add(bed); for (let k = 0; k < 14; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), M(['#ff5a8a', '#ffd84a', '#ffffff', '#c87aff'][k % 4])); f.position.set(((k * 37) % 16) / 10 - 0.8, 0.4, ((k * 53) % 16) / 10 - 0.8); g.add(f) } }
  if (id === 'bench') { const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.45), M('#a8703a')); s.position.set(0, 0.45, -0.7); g.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.08), M('#a8703a')); b.position.set(0, 0.75, -0.9); g.add(b); for (const x of [-0.6, 0.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.45), M('#3a3a4a')); l.position.set(x, 0.22, -0.7); g.add(l) } }
  if (id === 'lamp') { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3), M('#3a3a4a')); p.position.set(0.8, 1.5, 0.8); g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff4c0', emissive: '#ffd88a', emissiveIntensity: 0.1 })); b.position.set(0.8, 3.1, 0.8); g.add(b); ud.bulb = b }
  if (id === 'fountain') { const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, 0.5, 20), M('#c8c8d8')); base.position.y = 0.25; g.add(base); const w = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.1, 20), new THREE.MeshStandardMaterial({ color: '#5ac8ff', roughness: 0.05, emissive: '#1a6aa8', emissiveIntensity: 0.2 })); w.position.y = 0.5; g.add(w); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4), M('#c8c8d8')); col.position.y = 1; g.add(col); const spray = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); spray.position.y = 2.2; spray.rotation.x = Math.PI; g.add(spray); ud.spray = spray }
  if (id === 'balloons') { for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI, b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshPhysicalMaterial({ color: ['#ff5a5a', '#ffd84a', '#5ab8ff', '#5aff8a', '#c87aff'][k % 5], clearcoat: 1, roughness: 0.2 })); b.scale.y = 1.2; b.position.set(Math.cos(a) * 0.9, 0.3 + Math.sin(a) * 2.2, 0); g.add(b) } }
  // centre the model on its footprint
  const inner = new THREE.Group(); inner.add(g); g.position.x += 0; inner.userData = ud
  return { group: shadows(inner), W, D }
}

// animate rides while they run
export function animateBuild(b, dt, t) {
  if (PART2.has(b.id)) return animateBuild2(b, dt, t)
  const ud = b.mesh.userData, running = b.running
  b.spinV = (b.spinV || 0) + ((running ? 1 : 0) - (b.spinV || 0)) * Math.min(1, dt * 1.5)
  if (ud.spin) { ud.spin.rotation.y += dt * 1.2 * b.spinV; ud.horses.forEach((h, k) => { h.position.y = 1.3 + Math.sin(t * 3 + k) * 0.25 * b.spinV }) }
  if (ud.wheel) { ud.wheel.rotation.z += dt * 0.25 * b.spinV; ud.cars.forEach(c => { c.rotation.z = -ud.wheel.rotation.z }) }
  if (ud.gondola) { const k = b.running ? (b.t / b.def.cycle) : 0; const y = k < 0.55 ? 2 + (k / 0.55) * 19 : k < 0.7 ? 21 : k < 0.78 ? 21 - ((k - 0.7) / 0.08) ** 2 * 19 : 2; ud.gondola.position.y = y }
  if (ud.spray) ud.spray.scale.y = 1 + Math.sin(t * 6) * 0.1
}

// ════════ Part 2: more rides, umbrellas and trash cans, and themed decorations ════════
Object.assign(BUILDS, {
  logflume: { kind: 'ride', name: 'Log Flume', size: [4, 6], cost: 3000, exc: 5.5, int: 3.5, nau: 1, cap: 8, cycle: 24, price: 4, water: true, desc: 'Ride a log down a big splashy waterfall!' },
  bumpercars: { kind: 'ride', name: 'Bumper Cars', size: [4, 4], cost: 1600, exc: 4.5, int: 2.5, nau: 0.5, cap: 10, cycle: 18, price: 3, indoor: false, desc: 'Crash into each other. BONK!' },
  haunted: { kind: 'ride', name: 'Haunted House', size: [4, 4], cost: 2200, exc: 5, int: 4.5, nau: 0.3, cap: 10, cycle: 20, price: 3, indoor: true, desc: 'Spooky ghosts jump out at you! (Good when it rains.)' },
  gokarts: { kind: 'ride', name: 'Go-Karts', size: [6, 5], cost: 2800, exc: 6, int: 3.5, nau: 0.5, cap: 6, cycle: 22, price: 4, desc: 'Race little karts around a track!' },
  teacups: { kind: 'ride', name: 'Spinning Teacups', size: [3, 3], cost: 1000, exc: 3.5, int: 2, nau: 3.5, cap: 12, cycle: 14, price: 2, desc: 'Spin, spin, spin! Kind of dizzy.' },
  pirateship: { kind: 'ride', name: 'Pirate Ship', size: [3, 5], cost: 2000, exc: 5, int: 5, nau: 2.5, cap: 16, cycle: 18, price: 3, desc: 'A giant ship that swings way up high.' },
  umbrellas: { kind: 'stall', name: 'Umbrella Stand', size: [1, 1], cost: 300, sells: 'umbrella', price: 3, color: '#5a8aff', desc: 'Guests buy umbrellas when it rains.' },
  trashcan: { kind: 'decor', name: 'Trash Can', size: [1, 1], cost: 40, onPath: true, bin: true },
  // themed decorations (put 3 of the same theme near each other for a themed area!)
  palm: { kind: 'decor', name: 'Palm Tree', size: [1, 1], cost: 30, theme: 'pirate' },
  treasure: { kind: 'decor', name: 'Treasure Chest', size: [1, 1], cost: 60, theme: 'pirate' },
  cannon: { kind: 'decor', name: 'Cannon', size: [1, 1], cost: 50, theme: 'pirate' },
  pirateflag: { kind: 'decor', name: 'Pirate Flag', size: [1, 1], cost: 40, theme: 'pirate' },
  rocket: { kind: 'decor', name: 'Rocket Ship', size: [1, 1], cost: 90, theme: 'space' },
  planet: { kind: 'decor', name: 'Ringed Planet', size: [1, 1], cost: 70, theme: 'space' },
  alien: { kind: 'decor', name: 'Alien Statue', size: [1, 1], cost: 60, theme: 'space' },
  crystal: { kind: 'decor', name: 'Space Crystals', size: [1, 1], cost: 50, theme: 'space' },
  tiki: { kind: 'decor', name: 'Tiki Statue', size: [1, 1], cost: 60, theme: 'jungle' },
  bigflower: { kind: 'decor', name: 'Giant Flower', size: [1, 1], cost: 40, theme: 'jungle' },
  jungletree: { kind: 'decor', name: 'Jungle Tree', size: [1, 1], cost: 40, theme: 'jungle' },
  rock: { kind: 'decor', name: 'Mossy Rock', size: [1, 1], cost: 20, theme: 'jungle' },
  lollipop: { kind: 'decor', name: 'Giant Lollipop', size: [1, 1], cost: 40, theme: 'candy' },
  candycane: { kind: 'decor', name: 'Candy Cane', size: [1, 1], cost: 30, theme: 'candy' },
  cupcake: { kind: 'decor', name: 'Cupcake House', size: [1, 1], cost: 80, theme: 'candy' },
  gumdrops: { kind: 'decor', name: 'Gumdrops', size: [1, 1], cost: 25, theme: 'candy' },
  pumpkin: { kind: 'decor', name: 'Jack-o-Lantern', size: [1, 1], cost: 30, theme: 'spooky' },
  grave: { kind: 'decor', name: 'Gravestone', size: [1, 1], cost: 25, theme: 'spooky' },
  deadtree: { kind: 'decor', name: 'Spooky Tree', size: [1, 1], cost: 35, theme: 'spooky' },
  ghostdecor: { kind: 'decor', name: 'Friendly Ghost', size: [1, 1], cost: 50, theme: 'spooky' },
})
RIDE_LIST.push('teacups', 'bumpercars', 'pirateship', 'haunted', 'gokarts', 'logflume')
STALL_LIST.push('umbrellas')
DECOR_LIST.push('trashcan')
export const THEMES = { pirate: 'Pirate', space: 'Space', jungle: 'Jungle', candy: 'Candy', spooky: 'Spooky' }
export const THEME_LIST = { pirate: ['palm', 'treasure', 'cannon', 'pirateflag'], space: ['rocket', 'planet', 'alien', 'crystal'], jungle: ['tiki', 'bigflower', 'jungletree', 'rock'], candy: ['lollipop', 'candycane', 'cupcake', 'gumdrops'], spooky: ['pumpkin', 'grave', 'deadtree', 'ghostdecor'] }

const base = makeBuild
// models for the Part 2 things (the Part 1 ones are in makeBuild above)
export function makeBuild2(id) {
  const g = new THREE.Group(), ud = g.userData, def = BUILDS[id]
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m }
  if (id === 'logflume') {
    const W = 8, D = 12
    add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), M('#8a7a6a')), 0, 0.15, 0)
    // a channel around the outside and a tall hill with a drop
    const water = new THREE.MeshStandardMaterial({ color: '#3ab8ff', roughness: 0.05, emissive: '#1a6aa8', emissiveIntensity: 0.25 })
    for (const [x, z, w, d] of [[-3.2, 0, 1.2, D - 1], [3.2, 0, 1.2, D - 1], [0, -5.2, W - 1, 1.2], [0, 5.2, W - 1, 1.2]]) { add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.7, d + 0.4), M('#a8784a')), x, 0.5, z); add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), water), x, 0.82, z) }
    const hill = add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 8), M('#a8784a')), 3.2, 3.2, 0); hill.rotation.x = -0.6
    add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 8), water), 3.2, 3.42, 0).rotation.x = -0.6
    for (const z of [-2, 0, 2]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5), M('#6a4a2a')), 3.2, 2.5, z)
    const splash = add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })), 3.2, 0.9, 5.2); ud.splash = splash
    const logs = []
    for (let k = 0; k < 3; k++) { const log = new THREE.Group(); log.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.4, 4, 8), M('#8a5a32'))); log.children[0].rotation.x = Math.PI / 2; g.add(log); logs.push(log) }
    ud.logs = logs
    add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 3), M('#3a8a4a')), -1, 1.2, -1)
  }
  if (id === 'bumpercars') {
    add(new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.3, 7.6), M('#3a3a4a')), 0, 0.15, 0)
    for (const s of [-1, 1]) { add(new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.5, 0.3), M('#ffd84a')), 0, 0.4, s * 3.8); add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 7.8), M('#ffd84a')), s * 3.8, 0.4, 0) }
    for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4), M('#ffffff')), x, 2.2, z)
    add(new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 8), M('#ff5a8a')), 0, 4.2, 0)
    const cars = []
    for (let k = 0; k < 6; k++) { const c = new THREE.Group(); c.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.5, 14), M(['#ff5a5a', '#5ab8ff', '#5aff8a', '#ffd84a', '#c87aff', '#ff9a3a'][k]))); c.children[0].position.y = 0.55; const bump = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 6, 18), M('#2a2a2a')); bump.rotation.x = Math.PI / 2; bump.position.y = 0.4; c.add(bump); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4), M('#c8c8d8')); pole.position.y = 2.5; c.add(pole); g.add(c); cars.push(c) }
    ud.bumper = cars
  }
  if (id === 'haunted') {
    add(new THREE.Mesh(new THREE.BoxGeometry(7, 5, 6), M('#4a3a5a')), 0, 2.5, -0.5)
    const roof = add(new THREE.Mesh(new THREE.ConeGeometry(5.2, 3, 4), M('#2a1a3a', { flatShading: true })), 0, 6.5, -0.5); roof.rotation.y = Math.PI / 4
    add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 6, 1.6), M('#3a2a4a')), 2.8, 4, -2.6)
    add(new THREE.Mesh(new THREE.ConeGeometry(1.3, 2, 4), M('#2a1a3a')), 2.8, 8, -2.6)
    const glowW = new THREE.MeshStandardMaterial({ color: '#c8ff5a', emissive: '#8aff3a', emissiveIntensity: 0.8 })
    for (const [x, y] of [[-2.2, 3.4], [2, 3.4], [-2.2, 1.4], [0, 4.2]]) add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.1), glowW), x, y, 2.55)
    add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.1), M('#1a0a1a')), 0.2, 1.2, 2.56)
    const ghost = add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, emissive: '#c8d8ff', emissiveIntensity: 0.4 })), -3, 5.6, 2); ghost.scale.y = 1.3; ud.ghost = ghost
  }
  if (id === 'gokarts') {
    add(new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.2, 9.6), M('#5ac84a')), 0, 0.1, 0)
    const track = add(new THREE.Mesh(new THREE.TorusGeometry(3.4, 1.1, 4, 40), M('#3a3a4a')), 0, 0.15, 0); track.rotation.x = Math.PI / 2; track.scale.set(1.45, 1, 1)
    for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2, t = add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), M(k % 2 ? '#ff3a3a' : '#ffffff')), Math.cos(a) * 3.4 * 1.45 * 1.35, 0.3, Math.sin(a) * 3.4 * 1.35); void t }
    const karts = []
    for (let k = 0; k < 4; k++) { const c = new THREE.Group(); c.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 1.3), M(['#ff5a5a', '#5ab8ff', '#ffd84a', '#5aff8a'][k]))); c.children[0].position.y = 0.4; const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), M('#ffffff')); h.position.set(0, 0.85, -0.1); c.add(h); g.add(c); karts.push(c) }
    ud.karts = karts
  }
  if (id === 'teacups') {
    add(new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.9, 0.3, 28), M('#ffd8f0')), 0, 0.15, 0)
    const spin = new THREE.Group(); g.add(spin); ud.cups = spin
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, cup = new THREE.Group(); cup.position.set(Math.cos(a) * 1.7, 0.3, Math.sin(a) * 1.7); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.45, 0.7, 16, 1, true), M(['#ff5a8a', '#5ab8ff', '#ffd84a', '#5aff8a', '#c87aff'][k], { side: THREE.DoubleSide })); c.position.y = 0.4; cup.add(c); const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12), c.material); h.position.set(0.72, 0.45, 0); h.rotation.y = Math.PI / 2; cup.add(h); spin.add(cup) }
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3), M('#ffffff')), 0, 1.5, 0)
    add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#ff9ad8')), 0, 3, 0)
  }
  if (id === 'pirateship') {
    for (const s of [-1, 1]) { const leg = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 0.3), M('#8a5a32')), s * 1.6, 3.6, 0); leg.rotation.x = 0 ; for (const z of [-1.4, 1.4]) { const l = add(new THREE.Mesh(new THREE.BoxGeometry(0.25, 7.6, 0.25), M('#8a5a32')), s * 1.6, 3.6, z); l.rotation.x = z > 0 ? -0.2 : 0.2 } }
    add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 0.3), M('#8a5a32')), 0, 7.3, 0)
    const swing = new THREE.Group(); swing.position.y = 7.3; g.add(swing); ud.swing = swing
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 8, 16, 1, false, Math.PI / 2, Math.PI), M('#a8683a')); hull.rotation.x = Math.PI / 2; hull.rotation.z = Math.PI / 2; hull.position.y = -5.5; hull.scale.set(1, 1, 0.9); swing.add(hull)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 7.6), M('#d8b070')); deck.position.y = -5.5; swing.add(deck)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3), M('#6a4a2a')); mast.position.y = -4; swing.add(mast)
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), M('#ffffff', { side: THREE.DoubleSide })); sail.position.set(0, -3.6, 0.05); sail.rotation.y = Math.PI / 2; swing.add(sail)
    for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 5.4, 0.15), M('#c8c8d8')); arm.position.set(s * 1, -2.8, 0); swing.add(arm) }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), M('#1a1a2a', { side: THREE.DoubleSide })); flag.position.set(0, -2.3, 0.4); flag.rotation.y = Math.PI / 2; swing.add(flag)
  }
  if (id === 'umbrellas') {
    add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1.2), M('#ffffff')), 0, 0.5, 0)
    for (let k = 0; k < 3; k++) { const u = add(new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 10), M(['#5a8aff', '#ff5a8a', '#ffd84a'][k])), -0.4 + k * 0.4, 1.5 + (k % 2) * 0.15, 0.2); void u; add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6), M('#3a3a4a')), -0.4 + k * 0.4, 1.2, 0.2) }
    add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 1.3), M(def.color)), 0, 2.1, 0)
  }
  if (id === 'trashcan') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.8, 12), M('#3a8a4a')), 0.75, 0.4, 0.75); add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12), M('#2a6a3a')), 0.75, 0.82, 0.75) }
  // ── themed decorations ──
  if (id === 'palm') { for (let k = 0; k < 5; k++) add(new THREE.Mesh(new THREE.CylinderGeometry(0.16 - k * 0.015, 0.18 - k * 0.015, 0.7), M('#a8784a')), k * 0.08, 0.35 + k * 0.68, 0); for (let k = 0; k < 6; k++) { const f = add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 4), M('#3ac85a', { flatShading: true })), 0.4, 3.5, 0); f.rotation.set(0, k, 1.9); f.translateY(0.8) } }
  if (id === 'treasure') { add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.7), M('#8a5a32')), 0, 0.3, 0); const lid = add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 10, 1, false, 0, Math.PI), M('#8a5a32')), 0, 0.6, -0.1); lid.rotation.z = Math.PI / 2; lid.rotation.x = -0.6; for (let k = 0; k < 8; k++) add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 8), glow('#ffd84a', 0.4)), -0.3 + (k % 4) * 0.2, 0.65 + Math.floor(k / 4) * 0.06, 0.05) }
  if (id === 'cannon') { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 12), M('#2a2a3a', { metalness: 0.7 })), 0, 0.7, 0.2); b.rotation.x = 1.1; for (const s of [-1, 1]) { const w = add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 12), M('#6a4a2a')), s * 0.35, 0.35, 0); w.rotation.z = Math.PI / 2 } for (let k = 0; k < 3; k++) add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), M('#2a2a3a')), -0.5 + k * 0.2, 0.15, -0.6) }
  if (id === 'pirateflag') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4), M('#6a4a2a')), 0, 2, 0); const f = add(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), M('#1a1a2a', { side: THREE.DoubleSide })), 0.7, 3.5, 0); ud.flag = f; add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), M('#ffffff')), 0.7, 3.55, 0.02) }
  if (id === 'rocket') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.6, 14), M('#e8e8f0', { metalness: 0.3 })), 0, 1.7, 0); add(new THREE.Mesh(new THREE.ConeGeometry(0.45, 1, 14), M('#ff3a3a')), 0, 3.5, 0); for (let k = 0; k < 3; k++) { const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.5), M('#ff3a3a')), Math.cos(k * 2.1) * 0.45, 0.7, Math.sin(k * 2.1) * 0.45); fin.rotation.y = -k * 2.1 } add(new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), glow('#5ad8ff', 0.8)), 0, 2.2, 0.46) }
  if (id === 'planet') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5), M('#c8c8d8')), 0, 0.75, 0); add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), M('#ff9a3a')), 0, 2.1, 0); const ring = add(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 6, 28), M('#ffd8a0')), 0, 2.1, 0); ring.rotation.x = 1.2; ud.spinY = ring }
  if (id === 'alien') { add(new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.8, 4, 10), M('#7aff6a')), 0, 0.9, 0); add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), M('#7aff6a')), 0, 2, 0); for (const s of [-1, 1]) { add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), M('#1a1a2a')), s * 0.2, 2.05, 0.4); add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5), M('#7aff6a')), s * 0.25, 2.6, 0); add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), glow('#ffd84a', 0.8)), s * 0.25, 2.85, 0) } }
  if (id === 'crystal') { for (let k = 0; k < 5; k++) { const c = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), glow(['#c87aff', '#5ad8ff', '#ff7ad8'][k % 3], 0.6)), (k % 3 - 1) * 0.4, 0.5 + (k % 2) * 0.3, (Math.floor(k / 3) - 0.5) * 0.5); c.scale.set(0.7, 1.8, 0.7); c.rotation.z = (k - 2) * 0.2 } }
  if (id === 'tiki') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 2.6, 10), M('#8a5a32')), 0, 1.3, 0); for (const y of [0.8, 1.8]) { for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.1), M('#ffd84a')), s * 0.18, y + 0.2, 0.45); add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.1), M('#e85a3a')), 0, y - 0.15, 0.46) } add(new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.6, 10), M('#3ac85a')), 0, 2.9, 0) }
  if (id === 'bigflower') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.8), M('#3a8a3a')), 0, 0.9, 0); for (let k = 0; k < 6; k++) { const p = add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), M('#ff5a8a')), Math.cos(k) * 0.4, 1.9, Math.sin(k) * 0.4); p.scale.y = 0.4 } add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), M('#ffd84a')), 0, 1.95, 0) }
  if (id === 'jungletree') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.6), M('#6a4a2a')), 0, 1.3, 0); for (let k = 0; k < 4; k++) add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), M(['#2a8a3a', '#3ab84a'][k % 2], { flatShading: true })), Math.cos(k * 1.6) * 0.6, 2.8 + (k % 2) * 0.3, Math.sin(k * 1.6) * 0.6); for (let k = 0; k < 3; k++) add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6), M('#3a8a3a')), Math.cos(k * 2) * 0.9, 2, Math.sin(k * 2) * 0.9) }
  if (id === 'rock') { const r = add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), M('#8a8a98', { flatShading: true })), 0, 0.45, 0); r.scale.y = 0.7; add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), M('#4aa84a')), 0.1, 0.8, 0).scale.y = 0.3 }
  if (id === 'lollipop') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2), M('#ffffff')), 0, 1.1, 0); const c = add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 24), M('#ff5aa8')), 0, 2.6, 0); c.rotation.x = Math.PI / 2; const sw = add(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 20), M('#ffffff')), 0, 2.6, 0.11); void sw }
  if (id === 'candycane') { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(0, 2.2, 0), new THREE.Vector3(0.35, 2.5, 0), new THREE.Vector3(0.7, 2.2, 0)]); add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.14, 8), M('#ffffff'))); for (let k = 0; k < 6; k++) add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 4, 10), M('#ff3a3a')), 0, 0.25 + k * 0.33, 0).rotation.x = Math.PI / 2 + 0.3 }
  if (id === 'cupcake') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.6, 1, 16), M('#ffb8d8')), 0, 0.5, 0); add(new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#fff4fc')), 0, 1, 0); add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), M('#ff3a3a')), 0, 1.9, 0); add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 0.05), M('#8a5a32')), 0, 0.3, 0.72) }
  if (id === 'gumdrops') { for (let k = 0; k < 5; k++) add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: ['#ff5a5a', '#5aff8a', '#ffd84a', '#c87aff', '#5ab8ff'][k], clearcoat: 1, roughness: 0.3 })), (k % 3 - 1) * 0.5, 0, (Math.floor(k / 3) - 0.3) * 0.6) }
  if (id === 'pumpkin') { add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), M('#ff8a1a')), 0, 0.5, 0).scale.y = 0.8; add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.25), M('#3a6a2a')), 0, 1, 0); for (const [x, y] of [[-0.2, 0.6], [0.2, 0.6]]) add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.15, 3), glow('#ffd84a', 1.2)), x, y, 0.5); add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.05), glow('#ffd84a', 1.2)), 0, 0.38, 0.5) }
  if (id === 'grave') { add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.2), M('#8a8a98')), 0, 0.5, 0); add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 14, 1, false, 0, Math.PI), M('#8a8a98')), 0, 1, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2); add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 1.2), M('#4a3a2a')), 0, 0.05, 0.6) }
  if (id === 'deadtree') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.4), M('#3a2a2a')), 0, 1.2, 0); for (let k = 0; k < 4; k++) { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 1.1), M('#3a2a2a')), Math.cos(k * 1.7) * 0.3, 1.8 + k * 0.2, Math.sin(k * 1.7) * 0.3); b.rotation.set(Math.sin(k * 1.7) * 0.9, 0, -Math.cos(k * 1.7) * 0.9) } }
  if (id === 'ghostdecor') { const gh = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, emissive: '#c8d8ff', emissiveIntensity: 0.3 })), 0, 1.5, 0); gh.scale.y = 1.4; ud.float = gh; for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), M('#1a1a2a')); eye.position.set(s * 0.16, 0.08, 0.46); gh.add(eye) } }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  const inner = new THREE.Group(); inner.add(g); inner.userData = ud
  return { group: inner }
}
export function animateBuild2(b, dt, t) {
  const ud = b.mesh.userData, k = b.running ? b.t / b.def.cycle : 0
  if (ud.logs) ud.logs.forEach((log, i) => { const u = ((b.running ? k : 0) + i / 3) % 1; let x, z, y = 0.9; if (u < 0.25) { x = -3.2; z = -5 + u / 0.25 * 10 } else if (u < 0.5) { x = -3.2 + (u - 0.25) / 0.25 * 6.4; z = 5.2 } else if (u < 0.8) { x = 3.2; z = 5 - (u - 0.5) / 0.3 * 10; y = 0.9 + (1 - Math.abs((u - 0.65) / 0.15)) * 0 } else { x = 3.2 - (u - 0.8) / 0.2 * 6.4; z = -5.2 } if (u > 0.5 && u < 0.8) { const h = (u - 0.5) / 0.3; y = 0.9 + Math.min(1, h * 2) * 5.5 - Math.max(0, (h - 0.7) / 0.3) * 5.5 } log.position.set(x, y, z); log.rotation.y = u < 0.25 || (u > 0.5 && u < 0.8) ? 0 : Math.PI / 2; if (ud.splash && u > 0.79 && u < 0.83 && b.running) ud.splash.material.opacity = 0.7 })
  if (ud.splash) ud.splash.material.opacity = Math.max(0, ud.splash.material.opacity - dt * 1.5)
  if (ud.bumper) ud.bumper.forEach((c, i) => { const a = t * (b.running ? 1.3 : 0.1) + i * 1.05; c.position.set(Math.sin(a * (1 + i * 0.13)) * 2.6, 0, Math.cos(a * (0.8 + i * 0.11)) * 2.6); c.rotation.y = a * 2 })
  if (ud.ghost) ud.ghost.position.y = 5.6 + Math.sin(t * 2) * 0.4
  if (ud.karts) ud.karts.forEach((c, i) => { const a = t * (b.running ? 1.1 + i * 0.07 : 0.05) + i * 1.5; c.position.set(Math.cos(a) * 4.9 * 1.45 * 0.93, 0, Math.sin(a) * 4.6 * 0.93); c.rotation.y = -a })
  if (ud.cups) { ud.cups.rotation.y += dt * (b.running ? 1.2 : 0.05); ud.cups.children.forEach((c, i) => { c.rotation.y += dt * (b.running ? 3 + i : 0) }) }
  if (ud.swing) { b.swingA = (b.swingA || 0) + dt; ud.swing.rotation.z = b.running ? Math.sin(b.swingA * 1.5) * Math.min(1.1, k * 4) * (1 - Math.max(0, (k - 0.85) / 0.15)) : ud.swing.rotation.z * 0.95 }
  if (ud.flag) ud.flag.rotation.y = Math.sin(t * 3) * 0.2
  if (ud.spinY) ud.spinY.rotation.z += dt * 0.5
  if (ud.float) ud.float.position.y = 1.5 + Math.sin(t * 2 + b.i) * 0.2
}
void base

const PART2 = new Set(['logflume', 'bumpercars', 'haunted', 'gokarts', 'teacups', 'pirateship', 'umbrellas', 'trashcan', ...Object.values(THEME_LIST).flat()])
