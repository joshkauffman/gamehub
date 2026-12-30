// ── Talon Clash, Dragon Lands Part 2: caves, your den, animals to hunt, fish, lessons and friends ──
import * as THREE from 'three'
import { TRIBES } from './constants.js'

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }

// secret caves, one hidden in each region; each has a treasure for your den
export const CAVES = [
  { id: 'ice', name: 'the Frozen Cave', x: -150, z: -290, deco: 'icecrystal', col: 0x9ad8ff },
  { id: 'sky', name: 'the Ember Cave', x: 70, z: -60, deco: 'goldpile', col: 0xff8a3a },
  { id: 'sand', name: 'the Scorpion Cave', x: -380, z: 160, deco: 'skull', col: 0xe0c375 },
  { id: 'mud', name: 'the Muddy Hollow', x: 240, z: 10, deco: 'egg', col: 0x8a6a42 },
  { id: 'rain', name: 'the Glowworm Cave', x: 330, z: 340, deco: 'flowers', col: 0x8aff5a },
  { id: 'night', name: 'the Lava Tube', x: -505, z: 330, deco: 'obsidian', col: 0xff5a1a },
  { id: 'pantala', name: 'the Silk Cave', x: -1150, z: 70, deco: 'silk', col: 0xff8af0 },
  { id: 'isles', name: 'the Prison Tunnels', x: 205, z: 760, deco: 'chains', col: 0x8a5ac8 },
]
// things you can put in your den
export const DECOS = {
  goldpile: { e: '🪙', name: 'Pile of gold' }, icecrystal: { e: '🧊', name: 'Ice crystal' }, skull: { e: '💀', name: 'Old dragon skull' },
  egg: { e: '🥚', name: 'Shiny dragon egg' }, flowers: { e: '🌺', name: 'Glowing flowers' }, obsidian: { e: '🖤', name: 'Obsidian statue' },
  silk: { e: '🎀', name: 'Silk banner' }, chains: { e: '⛓️', name: 'Broken chains' }, trophy: { e: '🏆', name: 'Arena trophy' },
  scroll: { e: '📜', name: 'Jade Mountain diploma' }, scale: { e: '🐍', name: 'Sea Serpent scale' }, lavaheart: { e: '❤️‍🔥', name: 'Heart of the Lava Beast' }, shadowcrown: { e: '🌑', name: 'Crown of the Shadow Dragon' }, warbanner: { e: '🚩', name: 'Victory banner' }, herocrown: { e: '👑', name: 'Hero Crown' }, fish: { e: '🐟', name: 'Fish tank' }, treasure: { e: '💎', name: 'Treasure chest' },
}
export const DEN = { x: 60, z: 135, name: 'Your Den' }

function rockWall(H, col) {
  const g = new THREE.Group(), rock = M(col, { flatShading: true, side: THREE.BackSide })
  const box = new THREE.Mesh(new THREE.BoxGeometry(80, 34, 130, 6, 4, 10), rock), p = box.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.85 + Math.random() * 0.2), p.getY(i) * (0.85 + Math.random() * 0.2), p.getZ(i))
  box.geometry.computeVertexNormals(); box.position.y = 16; g.add(box)
  return g
}
export function buildCaveInterior(scene, cave, H) {
  const g = new THREE.Group(); g.position.set(H.x, 0, H.z); scene.add(g)
  g.add(rockWall(H, 0x3a3434))
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 130), M(0x2a2624)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor)
  const glow = new THREE.MeshStandardMaterial({ color: cave.col, emissive: cave.col, emissiveIntensity: 1.2, roughness: 0.2 })
  for (let k = 0; k < 40; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.8 + Math.random() * 1.6, 0), glow); c.scale.y = 2 + Math.random() * 2; c.position.set((Math.random() - 0.5) * 66, Math.random() < 0.5 ? 1 : 28, (Math.random() - 0.5) * 115); if (c.position.y > 20) c.rotation.x = Math.PI; g.add(c) }
  for (let k = 0; k < 30; k++) { const st = new THREE.Mesh(new THREE.ConeGeometry(1 + Math.random(), 5 + Math.random() * 7, 6), M(0x4a4440, { flatShading: true })); st.rotation.x = Math.PI; st.position.set((Math.random() - 0.5) * 66, 30, (Math.random() - 0.5) * 115); g.add(st) }
  const chest = new THREE.Group(); chest.position.set(0, 0, -40); g.add(chest)
  chest.add(at(new THREE.Mesh(new THREE.BoxGeometry(6, 4, 4), M(0x7a4a2a)), 0, 2, 0)); const lid = at(new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.4, 4.2), M(0x8a5a32)), 0, 4.6, 0); chest.add(lid)
  for (const x of [-2.4, 2.4]) chest.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.4, 4.3), M(0xffc83a, { metalness: 0.8, roughness: 0.3 })), x, 2.7, 0))
  const door = new THREE.Mesh(new THREE.TorusGeometry(7, 0.6, 8, 28), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x8ad8ff, emissiveIntensity: 1.2 })); door.position.set(0, 8, 62); g.add(door)
  return { g, x: H.x, z: H.z, chest, lid, cave, kind: 'cave' }
}
// slots in your den where decorations can go
export const DEN_SLOTS = [[-22, -45], [0, -50], [22, -45], [-28, -20], [28, -20], [-28, 5], [28, 5], [0, -25]]
export function decoModel(id) {
  const g = new THREE.Group()
  if (id === 'goldpile') { for (let k = 0; k < 40; k++) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 10), M(0xffc83a, { metalness: 0.8, roughness: 0.25 })), (Math.random() - 0.5) * 4 * (1 - k / 60), k * 0.06, (Math.random() - 0.5) * 4 * (1 - k / 60))) }
  else if (id === 'icecrystal') g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(2, 0), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x5ab8ff, emissiveIntensity: 0.7, roughness: 0.1 })), 0, 3, 0)).children[0].scale.set(1, 2, 1)
  else if (id === 'skull') { g.add(at(new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 10), M(0xe8dcc0)), 0, 1.6, 0)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 2.4), M(0xe8dcc0)), 0, 1.1, 1.8)); for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.25, 2, 6), M(0xd8ccb0)), s * 0.9, 3.2, -0.4)) }
  else if (id === 'egg') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.8, 16), M(0x6a4a2a)), 0, 0.4, 0)); const e = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, metalness: 0.5, roughness: 0.2, emissive: 0x1a3a5a })); e.scale.y = 1.35; e.position.y = 2; g.add(e) }
  else if (id === 'flowers') for (let k = 0; k < 9; k++) { const a = k * 0.7, f = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshStandardMaterial({ color: [0xff8af0, 0x8aff5a, 0xffd23a][k % 3], emissive: [0xff8af0, 0x8aff5a, 0xffd23a][k % 3], emissiveIntensity: 0.6 })); f.position.set(Math.cos(a) * 1.4, 1 + (k % 3) * 0.5, Math.sin(a) * 1.4); g.add(f) }
  else if (id === 'obsidian') { g.add(at(new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), M(0x1a1a22, { metalness: 0.6, roughness: 0.2 })), 0, 0.5, 0)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(1, 5, 5), M(0x1a1a22, { metalness: 0.7, roughness: 0.15 })), 0, 3.5, 0)) }
  else if (id === 'silk') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 6), M(0x6a4a2a)), 0, 3.5, 0)); g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(3, 4), M(0xff8af0, { side: THREE.DoubleSide, emissive: 0x5a1a4a })), 1.6, 5, 0)) }
  else if (id === 'chains') for (let k = 0; k < 6; k++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.15, 6, 12), M(0x8a8a90, { metalness: 0.8 })), k * 0.7 - 1.8, 0.3, (k % 2) * 0.3)).children[k].rotation.y = k % 2 ? Math.PI / 2 : 0
  else if (id === 'trophy') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 1, 10), M(0x6a4a2a)), 0, 0.5, 0)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.4, 2, 12, 1, true), M(0xffc83a, { metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide })), 0, 2.2, 0)) }
  else if (id === 'scroll') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 3, 10), M(0xf4e8c8)), 0, 1.5, 0)).children[0].rotation.z = Math.PI / 2; g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 12), M(0x3a8a5a)), 0, 1.5, 0)) }
  else if (id === 'fish') { g.add(at(new THREE.Mesh(new THREE.BoxGeometry(4, 3, 2.4), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.45, roughness: 0.05 })), 0, 2, 0)); for (let k = 0; k < 3; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), M(0xff8a3a)), k - 1, 1.6 + k * 0.4, 0)) }
  else if (id === 'scale') { const sc = new THREE.Mesh(new THREE.CircleGeometry(1.8, 6), new THREE.MeshStandardMaterial({ color: 0x1a8a9a, metalness: 0.7, roughness: 0.2, side: THREE.DoubleSide, emissive: 0x0a3a4a })); sc.position.y = 2.2; g.add(sc) }
  else if (id === 'lavaheart') { const h2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), new THREE.MeshStandardMaterial({ color: 0xff5a1a, emissive: 0xff3a00, emissiveIntensity: 1.5 })); h2.position.y = 2; g.add(h2) }
  else if (id === 'shadowcrown' || id === 'herocrown') { const col = id === 'herocrown' ? 0xffd23a : 0x5a2a8a; for (let k = 0; k < 7; k++) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.4, 4), new THREE.MeshStandardMaterial({ color: col, metalness: 0.8, roughness: 0.2, emissive: col, emissiveIntensity: 0.3 })), Math.cos(k * 0.9) * 1.2, 1.6, Math.sin(k * 0.9) * 1.2)); g.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.2, 8, 24), new THREE.MeshStandardMaterial({ color: col, metalness: 0.8, roughness: 0.2 })), 0, 1, 0)).children[7].rotation.x = Math.PI / 2 }
  else if (id === 'warbanner') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 6), M(0x5a4030)), 0, 3.5, 0)); g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(3, 2), M(0xffd27a, { side: THREE.DoubleSide })), 1.6, 5.8, 0)) }
  else if (id === 'treasure') { g.add(at(new THREE.Mesh(new THREE.BoxGeometry(3, 2, 2), M(0x7a4a2a)), 0, 1, 0)); for (let k = 0; k < 8; k++) g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({ color: [0xff3a5a, 0x3aff8a, 0x5a8aff, 0xffd23a][k % 4], emissive: [0xff3a5a, 0x3aff8a, 0x5a8aff, 0xffd23a][k % 4], emissiveIntensity: 0.5 })), (k % 4 - 1.5) * 0.6, 2.2 + Math.floor(k / 4) * 0.3, 0)) }
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return g
}
export function buildDenInterior(scene, H) {
  const g = new THREE.Group(); g.position.set(H.x, 0, H.z); scene.add(g)
  g.add(rockWall(H, 0x6a5040))
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 130), M(0x5a4030)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor)
  const rug = new THREE.Mesh(new THREE.CircleGeometry(14, 32), M(0xaa2a3a)); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.05, -15); g.add(rug)
  const bed = new THREE.Mesh(new THREE.TorusGeometry(7, 2.2, 10, 24), M(0xd8b878)); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 1.2, -15); g.add(bed)
  for (const [x, z] of [[-34, -50], [34, -50], [-34, 20], [34, 20]]) { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 6, 8), M(0x4a3020)), x, 3, z)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xff9a3a, emissiveIntensity: 2 })), x, 6.6, z)) }
  const slots = DEN_SLOTS.map(([x, z]) => { const p = at(new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 0.6, 16), M(0x8a7a68)), x, 0.3, z); g.add(p); const hold = new THREE.Group(); hold.position.set(x, 0.6, z); g.add(hold); return { x: H.x + x, z: H.z + z, hold, p } })
  const door = new THREE.Mesh(new THREE.TorusGeometry(7, 0.6, 8, 28), new THREE.MeshStandardMaterial({ color: 0xffd8a0, emissive: 0xffb860, emissiveIntensity: 1.2 })); door.position.set(0, 8, 62); g.add(door)
  return { g, x: H.x, z: H.z, slots, kind: 'den' }
}

// animals to hunt
export function makeAnimal(kind) {
  const g = new THREE.Group()
  const C = { sheep: [0xf4f0e8, 0x2a2a2a], goat: [0x9a9088, 0x5a4a3a], deer: [0x9a6a3a, 0x5a3a1a], camel: [0xd8b878, 0x8a6a3a] }[kind]
  const body = new THREE.Mesh(kind === 'sheep' ? new THREE.IcosahedronGeometry(1, 1) : new THREE.CapsuleGeometry(0.7, 1.2, 4, 8), M(C[0], { flatShading: kind === 'sheep' })); if (kind !== 'sheep') body.rotation.z = Math.PI / 2; body.scale.set(kind === 'sheep' ? 1.3 : 1, 1, 1); body.position.y = 1.6; g.add(body)
  if (kind === 'camel') g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), M(C[0])), 0, 2.4, 0))
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), M(C[1])); head.position.set(1.4, 2.1, 0); head.scale.set(1.3, 0.9, 0.9); g.add(head)
  if (kind === 'deer') for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 1, 4), M(0x6a4a2a)), 1.4, 2.9, s * 0.25))
  if (kind === 'goat') for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 10, Math.PI), M(0x3a3a3a)), 1.3, 2.5, s * 0.25))
  for (const [x, z] of [[0.6, 0.4], [0.6, -0.4], [-0.6, 0.4], [-0.6, -0.4]]) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 5), M(C[1])), x, 0.6, z))
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  g.scale.setScalar(kind === 'camel' ? 1.4 : 1)
  return g
}
export function makeFish() {
  const g = new THREE.Group(), c = [0xff8a3a, 0x5ad8ff, 0xffd23a][Math.floor(Math.random() * 3)]
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), M(c, { roughness: 0.3, metalness: 0.3 })); b.scale.set(1.8, 0.8, 0.5); g.add(b)
  const t = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 4), M(c)); t.rotation.z = Math.PI / 2; t.position.x = -1.3; g.add(t)
  return g
}
// Jade Mountain lessons: questions about the tribes
export function quizQuestion() {
  const pool = TRIBES.filter(t => !t.mine && t.breath)
  const T = pool[Math.floor(Math.random() * pool.length)]
  const wrong = pool.filter(x => x.key !== T.key).sort(() => Math.random() - 0.5).slice(0, 2)
  const kinds = [
    { q: `Which tribe uses "${T.breath.name}"?`, a: T.name, opts: [T, ...wrong].map(x => x.name) },
    { q: `What is the ${T.name}'s special attack?`, a: T.breath.name, opts: [T, ...wrong].map(x => x.breath.name) },
  ]
  const k = kinds[Math.floor(Math.random() * kinds.length)]
  return { q: k.q, a: k.a, opts: k.opts.sort(() => Math.random() - 0.5) }
}
export const CLASSMATES = [['skywing', -24, -20], ['seawing', 24, -20], ['rainwing', -24, 10], ['nightwing', 24, 10], ['sandwing', -24, 30], ['icewing', 24, 30]]
export const FRIEND_LINES = ['Race you to the mountains!', "I'm getting hungry… let's hunt!", 'Look, a treasure! Over there!', "This is the best day ever!", 'Watch this loop-de-loop!', "Let's explore a cave!", 'Do you think Pantala is real?']
