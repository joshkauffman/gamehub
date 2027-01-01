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
  const ud = b.mesh.userData, running = b.running
  b.spinV = (b.spinV || 0) + ((running ? 1 : 0) - (b.spinV || 0)) * Math.min(1, dt * 1.5)
  if (ud.spin) { ud.spin.rotation.y += dt * 1.2 * b.spinV; ud.horses.forEach((h, k) => { h.position.y = 1.3 + Math.sin(t * 3 + k) * 0.25 * b.spinV }) }
  if (ud.wheel) { ud.wheel.rotation.z += dt * 0.25 * b.spinV; ud.cars.forEach(c => { c.rotation.z = -ud.wheel.rotation.z }) }
  if (ud.gondola) { const k = b.running ? (b.t / b.def.cycle) : 0; const y = k < 0.55 ? 2 + (k / 0.55) * 19 : k < 0.7 ? 21 : k < 0.78 ? 21 - ((k - 0.7) / 0.08) ** 2 * 19 : 2; ud.gondola.position.y = y }
  if (ud.spray) ud.spray.scale.y = 1 + Math.sin(t * 6) * 0.1
}
