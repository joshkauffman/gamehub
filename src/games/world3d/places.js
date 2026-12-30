// ── Skylight: four more places to explore, each with its own thing to do ──
//   🌊 Crystal Lagoon — fly through the glowing rings as fast as you can
//   ☁️ Cloud Kingdom  — ride the wind up to the Sky Castle
//   🍄 Glow Grove     — bounce on giant mushrooms and light every lantern
//   ❄️ Frost Peak     — find the 6 hiding snow bunnies
import * as THREE from 'three'
import { makeStarwarden, animateStarwarden } from './guardian.js'

function rng(seed) { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const R = rng(99)
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }

export const PLACES = {
  lagoon: { name: 'Crystal Lagoon', e: '🌊', x: -140, z: 40, r: 52, fog: 0x8ad8e0, near: 30, far: 150, spawn: { x: -140, y: 0, z: 78, yaw: 0 }, portal: { x: -2.6, y: 1.9, z: -196, from: 'ruins' }, color: 0x5ad8ff },
  clouds: { name: 'Cloud Kingdom', e: '☁️', x: 140, z: -120, r: 52, fog: 0xf0d8e8, near: 40, far: 170, spawn: { x: 140, y: 40, z: -86, yaw: 0 }, portal: { x: -140, y: 1.9, z: -2, from: 'lagoon' }, color: 0xffffff, sky: true },
  grove: { name: 'Glow Grove', e: '🍄', x: -130, z: -130, r: 50, fog: 0x1a1236, near: 8, far: 70, spawn: { x: -130, y: 0, z: -92, yaw: 0 }, portal: { x: 140, y: 77.9, z: -146.5, from: 'clouds' }, color: 0xc85aff, night: true },
  sanctuary: { name: "Starwarden's Sanctuary", e: '🌟', x: -150, z: 160, r: 46, fog: 0x2a1a5a, near: 40, far: 170, spawn: { x: -150, y: 30, z: 192, yaw: 0 }, portal: { x: 130, y: 19.9, z: 126, from: 'frost' }, color: 0xffd27a, sky: true },
  frost: { name: 'Frost Peak', e: '❄️', x: 130, z: 140, r: 50, fog: 0xd8e8f8, near: 25, far: 130, spawn: { x: 130, y: 0, z: 180, yaw: 0 }, portal: { x: -130, y: 1.9, z: -170, from: 'grove' }, color: 0xbfe8ff },
}
// walkable boxes (collision), per place
const P = (x, y, z, w, h, d, extra = {}) => ({ x, y, z, w, h, d, ...extra })
export const PLACE_PLATFORMS = {
  lagoon: [
    P(-140, 7, 10, 9, 14, 9, { kind: 'cliff' }),
    P(-155, 0.4, 35, 7, 0.8, 6, { kind: 'island' }), P(-124, 0.4, 30, 6, 0.8, 7, { kind: 'island' }), P(-148, 0.4, 55, 5, 0.8, 5, { kind: 'island' }), P(-128, 0.4, 58, 6, 0.8, 5, { kind: 'island' }),
    P(-131, 2, 20, 3, 4, 3, { kind: 'crystal' }), P(-150, 3.5, 20, 3, 7, 3, { kind: 'crystal' }),
  ],
  clouds: [
    P(140, 38.5, -86, 10, 3, 10, { kind: 'cloud' }),
    P(131, 43, -97, 6, 2, 6, { kind: 'cloud' }), P(150, 47, -102, 6, 2, 6, { kind: 'cloud' }), P(141, 51, -112, 5, 2, 5, { kind: 'cloud' }),
    P(127, 56, -116, 6, 2, 6, { kind: 'cloud' }), P(154, 60, -122, 5, 2, 5, { kind: 'cloud' }), P(136, 66, -128, 6, 2, 6, { kind: 'cloud' }),
    P(140, 62, -142, 14, 28, 14, { kind: 'castle', bottom: 48 }),
  ],
  grove: [
    P(-138, 2.5, -108, 5, 1, 5, { kind: 'shroom', bounce: 15, color: 0xff5ab8 }), P(-120, 4, -112, 6, 1, 6, { kind: 'shroom', bounce: 16, color: 0x5ad8ff }),
    P(-142, 6, -126, 5, 1, 5, { kind: 'shroom', bounce: 17, color: 0xffd23a }), P(-118, 7, -134, 5, 1, 5, { kind: 'shroom', bounce: 18, color: 0x8aff5a }),
    P(-130, 16, -150, 9, 1.4, 9, { kind: 'shroom', color: 0xc85aff, big: true }),
  ],
  frost: [
    P(130, 9, 130, 7, 18, 7, { kind: 'spire' }), P(124, 2, 137, 4, 4, 4, { kind: 'ice' }), P(137, 5, 136, 4, 10, 4, { kind: 'ice' }), P(126, 8, 124, 4, 16, 4, { kind: 'ice' }),
    P(150, 1.2, 155, 5, 2.4, 5, { kind: 'snowrock' }), P(108, 1.5, 150, 6, 3, 5, { kind: 'snowrock' }),
  ],
}
PLACE_PLATFORMS.sanctuary = [
  P(-150, 28.5, 192, 9, 3, 9, { kind: 'star', bottom: 27 }),
  ...Array.from({ length: 20 }, (_, k) => P(-150 + Math.sin(k * 0.62) * 4.5, 30 + (k + 1) * 1.3 - 0.3, 185.5 - k * 1.5, 2.8, 0.6, 2.2, { kind: 'step', bottom: 30 + (k + 1) * 1.3 - 0.6 })),
  P(-150, 55, 148, 13, 2, 13, { kind: 'dais', bottom: 54 }),
]
export const PLACE_ORBS = [
  { x: -150, y: 1.5, z: 35 }, { x: -124, y: 1.5, z: 30 }, { x: -148, y: 1.5, z: 55 }, { x: -128, y: 1.5, z: 58 }, { x: -131, y: 4.7, z: 20 }, { x: -150, y: 7.7, z: 20 }, { x: -140, y: 14.7, z: 7 }, { x: -160, y: 6, z: 45 },
  { x: 131, y: 44.7, z: -97 }, { x: 150, y: 48.7, z: -102 }, { x: 141, y: 52.7, z: -112 }, { x: 127, y: 57.7, z: -116 }, { x: 154, y: 61.7, z: -122 }, { x: 136, y: 67.7, z: -128 },
  { x: -138, y: 3.7, z: -108 }, { x: -120, y: 5.2, z: -112 }, { x: -142, y: 7.2, z: -126 }, { x: -118, y: 8.2, z: -134 }, { x: -130, y: 22, z: -140 }, { x: -110, y: 0.7, z: -125 },
  { x: -150, y: 37, z: 180 }, { x: -146, y: 45, z: 170 }, { x: -154, y: 52, z: 160 }, { x: -156, y: 57.5, z: 151 },
  { x: 124, y: 4.7, z: 137 }, { x: 137, y: 10.7, z: 136 }, { x: 126, y: 16.7, z: 124 }, { x: 150, y: 3.1, z: 155 }, { x: 108, y: 3.7, z: 150 }, { x: 130, y: 0.7, z: 160 },
]
export const PLACE_SPIRITS = [
  { id: 'lagoon', name: 'Lagoon Spirit', color: 0x5ad8ff, x: -140, y: 14.6, z: 10, needs: 'rings', unlockMessage: 'The Lagoon Spirit is free 🌊✨ A portal to the ☁️ Cloud Kingdom opened behind the waterfall cliff!' },
  { id: 'clouds', name: 'Cloud Spirit', color: 0xffffff, x: 140, y: 76.6, z: -142, unlockMessage: 'The Cloud Spirit is free ☁️✨ A portal to the 🍄 Glow Grove opened on the castle roof!' },
  { id: 'grove', name: 'Grove Spirit', color: 0xc85aff, x: -130, y: 17.3, z: -150, needs: 'lanterns', unlockMessage: 'The Grove Spirit is free 🍄✨ A portal to ❄️ Frost Peak opened behind the giant mushroom!' },
  { id: 'frost', name: 'Frost Spirit', color: 0xbfe8ff, x: 130, y: 18.6, z: 130, needs: 'bunnies', unlockMessage: "The Frost Spirit is free ❄️✨ You've freed every spirit of Skylight!" },
]
const RINGS = [[-140, 4, 66], [-152, 6, 50], [-162, 9, 34], [-158, 12, 16], [-146, 15, -2], [-128, 13, -4], [-118, 10, 12], [-116, 7, 32], [-126, 9, 46], [-140, 12, 40]]
const LANTERNS = [[-140, -100], [-120, -100], [-150, -118], [-110, -120], [-148, -140], [-112, -146], [-138, -160], [-122, -162]]
const BUNNIES = [[148, 158, 'behind the big snowy rock'], [108, 150, 'on top of a snowy rock', 3.1], [118, 120, 'behind the trees'], [152, 118, 'by the frozen pond'], [137, 136, 'up on the ice pillar', 10.1], [100, 170, 'next to the igloo']]
const UPDRAFTS = [[140, -92, 38, 47], [146, -108, 47, 56], [131, -122, 55, 66], [140, -132, 64, 80]]

function sprite(e, size) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.font = '76px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, 54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(size); return s }
export const labelSprite = sprite
function inst(group, geo, mat, list, shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D()
  list.forEach((t, i) => { d.position.set(t.x, t.y, t.z); d.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0); d.scale.set(t.sx || t.s || 1, t.sy || t.s || 1, t.sz || t.s || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (t.c !== undefined) m.setColorAt(i, new THREE.Color(t.c)) })
  m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m
}
const around = (Pl, minR, maxR) => { const a = R() * 6.28, r = minR + R() * (maxR - minR); return [Pl.x + Math.cos(a) * r, Pl.z + Math.sin(a) * r] }
const clearOf = (x, z, list, pad) => !list.some(p => Math.abs(x - p.x) < p.w / 2 + pad && Math.abs(z - p.z) < p.d / 2 + pad)
function cloudPuff(w, h, d, color = 0xffffff) {
  const g = new THREE.Group(), mat = M(color, { roughness: 1, emissive: 0x2a2a3a })
  const n = Math.round(w * d / 6) + 4
  for (let k = 0; k < n; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat); const r = 0.8 + R() * 1.2; s.scale.set(r * 1.2, r * 0.7, r * 1.2); s.position.set((R() - 0.5) * (w - 1.5), (R() - 0.6) * h * 0.6, (R() - 0.5) * (d - 1.5)); g.add(s) }
  const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.95, 0.3, d * 0.95), mat); top.position.y = h / 2 - 0.15; g.add(top)
  return g
}

export function buildPlaces(scene) {
  const groups = {}, state = { rings: { next: 0, t0: 0, running: false, best: Number(localStorage.getItem('skylight-ring-best')) || 0, done: false }, lanterns: [], bunnies: [], fx: {} }
  for (const [k, Pl] of Object.entries(PLACES)) { groups[k] = new THREE.Group(); groups[k].visible = false; scene.add(groups[k]) }

  // ── 🌊 Crystal Lagoon ──
  {
    const g = groups.lagoon, Pl = PLACES.lagoon
    const water = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshStandardMaterial({ color: 0x3ab8d0, roughness: 0.1, metalness: 0.2, emissive: 0x0a3a4a, transparent: true, opacity: 0.92 })); water.rotation.x = -Math.PI / 2; water.position.set(Pl.x, 0.05, Pl.z); g.add(water); state.fx.water = water
    const sandM = M(0xe8d8a0)
    for (const p of PLACE_PLATFORMS.lagoon) {
      if (p.kind === 'island') { const m = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(p.w, p.d) * 0.5, Math.max(p.w, p.d) * 0.62, p.h, 14), sandM); m.position.set(p.x, p.y, p.z); m.receiveShadow = true; g.add(m)
        // a palm tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 4, 6), M(0x8a6a42)); trunk.position.set(p.x + 1, p.y + 2.2, p.z - 1); trunk.rotation.z = 0.2; trunk.castShadow = true; g.add(trunk)
        for (let k = 0; k < 6; k++) { const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.6), M(0x3a9a4a)); leaf.position.set(p.x + 1.4 + Math.cos(k * 1.05) * 1, p.y + 4.2, p.z - 1 + Math.sin(k * 1.05) * 1); leaf.rotation.set(0, -k * 1.05, -0.4); g.add(leaf) } }
      else if (p.kind === 'cliff') { const m = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d, 2, 6, 2), M(0x8a8a9a, { flatShading: true })); m.position.set(p.x, p.y, p.z); m.castShadow = m.receiveShadow = true; g.add(m); const top = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.4, 0.4, p.d + 0.4), M(0x5aaa5a)); top.position.set(p.x, p.y + p.h / 2 - 0.15, p.z); g.add(top)
        // the waterfall
        const fall = new THREE.Mesh(new THREE.PlaneGeometry(3.4, p.h), new THREE.MeshStandardMaterial({ color: 0xbff0ff, emissive: 0x5ad8ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.75, side: THREE.DoubleSide })); fall.position.set(p.x, p.y, p.z + p.d / 2 + 0.05); g.add(fall); state.fx.fall = fall
        const foam = new THREE.Mesh(new THREE.CircleGeometry(2.4, 16), M(0xffffff, { emissive: 0x8ad8ff, emissiveIntensity: 0.5 })); foam.rotation.x = -Math.PI / 2; foam.position.set(p.x, 0.08, p.z + p.d / 2 + 1.2); g.add(foam) }
      else { const m = new THREE.Mesh(new THREE.CylinderGeometry(p.w * 0.35, p.w * 0.5, p.h, 6), new THREE.MeshStandardMaterial({ color: 0xb8f0ff, emissive: 0x5ad8ff, emissiveIntensity: 0.6, roughness: 0.15, flatShading: true })); m.position.set(p.x, p.y, p.z); m.castShadow = true; g.add(m) }
    }
    const crystals = []; for (let k = 0; k < 40; k++) { const [x, z] = around(Pl, 10, 48); crystals.push({ x, y: 0.6, z, sx: 0.4, sy: 1 + R() * 2.5, sz: 0.4, ry: R() * 6, rz: (R() - 0.5) * 0.5, c: [0xb8f0ff, 0xd8b8ff, 0xb8ffd8][k % 3] }) }
    inst(g, new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3a8aa8, emissiveIntensity: 0.6, roughness: 0.2, flatShading: true }), crystals)
    // the rings
    state.ringMeshes = RINGS.map(([x, y, z], i) => {
      const next = RINGS[(i + 1) % RINGS.length], m = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.18, 10, 32), new THREE.MeshStandardMaterial({ color: 0x5ad8ff, emissive: 0x5ad8ff, emissiveIntensity: 0.5 }))
      m.position.set(x, y, z); m.lookAt(next[0], next[1], next[2]); g.add(m); return m
    })
    const start = sprite('🏁', 2); start.position.set(RINGS[0][0], RINGS[0][1] + 3.3, RINGS[0][2]); g.add(start)
  }
  // ── ☁️ Cloud Kingdom ──
  {
    const g = groups.clouds, Pl = PLACES.clouds
    const sea = new THREE.Mesh(new THREE.CircleGeometry(160, 40), new THREE.MeshStandardMaterial({ color: 0xffeef8, emissive: 0x8a7a9a, emissiveIntensity: 0.4, roughness: 1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(Pl.x, 28, Pl.z); g.add(sea)
    for (let k = 0; k < 30; k++) { const [x, z] = around(Pl, 20, 110); const c = cloudPuff(8 + R() * 10, 4, 8 + R() * 10); c.position.set(x, 29 + R() * 2, z); g.add(c) }
    for (const p of PLACE_PLATFORMS.clouds) {
      if (p.kind === 'cloud') { const c = cloudPuff(p.w, p.h, p.d); c.position.set(p.x, p.y, p.z); g.add(c) }
      else {
        // the Sky Castle: a white tower on a cloud, with turrets and a golden roof
        const cast = new THREE.Group(); cast.position.set(p.x, p.y, p.z); g.add(cast)
        const wall = M(0xf4f0ff), gold = M(0xffd27a, { metalness: 0.6, roughness: 0.3, emissive: 0x3a2a00 })
        const bodyH = p.y + p.h / 2 - (p.bottom || 0)
        cast.add(at(new THREE.Mesh(new THREE.BoxGeometry(p.w, bodyH, p.d), wall), 0, p.h / 2 - bodyH / 2, 0))
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cast.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, bodyH + 6, 12), wall), x * p.w / 2, p.h / 2 - bodyH / 2 + 3, z * p.d / 2)); const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 12), gold); roof.position.set(x * p.w / 2, p.h / 2 + 8, z * p.d / 2); cast.add(roof) }
        for (let k = 0; k < 8; k++) cast.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.2), wall), -p.w / 2 + 1 + k * (p.w - 2) / 7, p.h / 2 + 0.5, p.d / 2 - 0.6))
        const door = new THREE.Mesh(new THREE.PlaneGeometry(3, 4.5), M(0x8a6ad8, { emissive: 0x5a3aa8, emissiveIntensity: 0.6 })); door.position.set(0, p.h / 2 - bodyH + 2.3, p.d / 2 + 0.02); cast.add(door)
        const base = cloudPuff(p.w + 8, 4, p.d + 8); base.position.set(0, p.h / 2 - bodyH, 0); cast.add(base)
        cast.traverse(o => { if (o.isMesh) o.castShadow = true })
      }
    }
    // updrafts: swirling wind columns
    const n = 400, pos = new Float32Array(n * 3)
    for (let k = 0; k < n; k++) { const [x, z, y0, y1] = UPDRAFTS[k % 4]; pos.set([x + (R() - 0.5) * 3, y0 + R() * (y1 - y0), z + (R() - 0.5) * 3], k * 3) }
    state.fx.wind = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: 0xbfe8ff, size: 0.25, transparent: true, opacity: 0.8 })); g.add(state.fx.wind)
    for (const [x, z, y0, y1] of UPDRAFTS) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, y1 - y0, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false })); c.position.set(x, (y0 + y1) / 2, z); g.add(c) }
  }
  // ── 🍄 Glow Grove ──
  {
    const g = groups.grove, Pl = PLACES.grove
    const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 40), M(0x1e1a3a)); floor.rotation.x = -Math.PI / 2; floor.position.set(Pl.x, 0.04, Pl.z); floor.receiveShadow = true; g.add(floor)
    for (const p of PLACE_PLATFORMS.grove) {
      const stemH = p.y - p.h / 2
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(p.big ? 1.4 : 0.6, p.big ? 1.9 : 0.9, stemH, 12), M(0xe8e0d0, { emissive: 0x2a2a3a })); stem.position.set(p.x, stemH / 2, p.z); stem.castShadow = true; g.add(stem)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(Math.max(p.w, p.d) * 0.62, 20, 10, 0, 6.3, 0, 1.4), new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.55, roughness: 0.4 })); cap.scale.y = 0.6; cap.position.set(p.x, p.y - p.h / 2, p.z); cap.castShadow = true; g.add(cap)
      for (let k = 0; k < 6; k++) { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 })); const a = k * 1.05; dot.position.set(p.x + Math.cos(a) * p.w * 0.35, p.y - p.h / 2 + Math.max(p.w, p.d) * 0.3, p.z + Math.sin(a) * p.d * 0.35); g.add(dot) }
      if (p.bounce) { const s = sprite('⬆️', 1); s.position.set(p.x, p.y + 1.3, p.z); g.add(s) }
    }
    const small = []; for (let k = 0; k < 140; k++) { const [x, z] = around(Pl, 4, 48); if (!clearOf(x, z, PLACE_PLATFORMS.grove, 1)) continue; small.push({ x, y: 0.25, z, s: 0.3 + R() * 0.7, c: [0xff5ab8, 0x5ad8ff, 0xffd23a, 0x8aff5a, 0xc85aff][k % 5] }) }
    inst(g, new THREE.SphereGeometry(0.6, 10, 6, 0, 6.3, 0, 1.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.45 }), small)
    const trees = []; for (let k = 0; k < 50; k++) { const [x, z] = around(Pl, 30, 55); trees.push({ x, y: 4, z, sx: 0.5, sy: 8, sz: 0.5, ry: R() * 6, rz: (R() - 0.5) * 0.2 }) }
    inst(g, new THREE.CylinderGeometry(0.5, 0.8, 1, 6), M(0x2a2040), trees)
    state.lanterns = LANTERNS.map(([x, z]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), M(0x4a3a2a)); post.position.set(x, 1.1, z); g.add(post)
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshStandardMaterial({ color: 0x5a4a6a, emissive: 0x000000 })); lamp.position.set(x, 2.4, z); g.add(lamp)
      return { x, z, lamp, lit: false }
    })
    const ff = new Float32Array(250 * 3); for (let k = 0; k < 250; k++) { const [x, z] = around(Pl, 0, 50); ff.set([x, 0.5 + R() * 8, z], k * 3) }
    state.fx.fireflies = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(ff, 3)), new THREE.PointsMaterial({ color: 0xd8ff8a, size: 0.22, transparent: true })); g.add(state.fx.fireflies)
  }
  // ── ❄️ Frost Peak ──
  {
    const g = groups.frost, Pl = PLACES.frost
    const snow = new THREE.Mesh(new THREE.CircleGeometry(70, 40), M(0xf4f8ff, { roughness: 1 })); snow.rotation.x = -Math.PI / 2; snow.position.set(Pl.x, 0.04, Pl.z); snow.receiveShadow = true; g.add(snow)
    const pond = new THREE.Mesh(new THREE.CircleGeometry(6, 24), M(0xa8d8f8, { roughness: 0.05, metalness: 0.3 })); pond.rotation.x = -Math.PI / 2; pond.position.set(155, 0.06, 115); g.add(pond)
    for (const p of PLACE_PLATFORMS.frost) {
      const col = p.kind === 'spire' ? 0x9aa8c8 : p.kind === 'ice' ? 0xbfe8ff : 0x8a8a9a
      const m = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d, 2, 4, 2), new THREE.MeshStandardMaterial({ color: col, flatShading: true, roughness: p.kind === 'ice' ? 0.15 : 0.9, emissive: p.kind === 'ice' ? 0x2a4a6a : 0 })); m.position.set(p.x, p.y, p.z); m.castShadow = m.receiveShadow = true; g.add(m)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.3, 0.35, p.d + 0.3), M(0xffffff)); cap.position.set(p.x, p.y + p.h / 2, p.z); g.add(cap)
    }
    const pines = [], snowcaps = []; for (let k = 0; k < 70; k++) { const [x, z] = around(Pl, 12, 52); if (!clearOf(x, z, PLACE_PLATFORMS.frost, 2) || Math.hypot(x - 130, z - 178) < 8) continue; const s = 0.8 + R() * 0.8; pines.push({ x, y: 2.5 * s, z, s, ry: R() * 6 }); snowcaps.push({ x, y: 4 * s, z, s: s * 0.55, ry: R() * 6 }) }
    inst(g, new THREE.ConeGeometry(1.6, 5, 7), M(0x2a5a4a, { flatShading: true }), pines, true)
    inst(g, new THREE.ConeGeometry(1.6, 2, 7), M(0xffffff, { flatShading: true }), snowcaps)
    // an igloo and a snowman
    const ig = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 10, 0, 6.3, 0, 1.57), M(0xf0f8ff)); ig.position.set(102, 0, 172); g.add(ig)
    const sm = new THREE.Group(); sm.position.set(140, 0, 168); g.add(sm)
    sm.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), M(0xffffff)), 0, 0.85, 0)); sm.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), M(0xffffff)), 0, 2.1, 0)); sm.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), M(0xffffff)), 0, 3.0, 0))
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 6), M(0xff8a2a)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3, 0.55); sm.add(nose)
    state.bunnies = BUNNIES.map(([x, z, hint, y = 0]) => { const b = bunny(); b.position.set(x, y, z); b.rotation.y = R() * 6; g.add(b); return { x, z, y, hint, m: b, found: false } })
    state.burrow = { x: 124, z: 172 }
    const sn = new Float32Array(700 * 3); for (let k = 0; k < 700; k++) sn.set([(R() - 0.5) * 70, R() * 25, (R() - 0.5) * 70], k * 3)
    state.fx.snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sn, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.15 })); state.fx.snow.position.set(Pl.x, 0, Pl.z); g.add(state.fx.snow)
  }
  // ── 🌟 Starwarden's Sanctuary ──
  {
    const g = groups.sanctuary, Pl = PLACES.sanctuary
    const stone = new THREE.MeshStandardMaterial({ color: 0xd8d0f0, roughness: 0.4, emissive: 0x3a2a7a, emissiveIntensity: 0.35, flatShading: true })
    const edge = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb83a, emissiveIntensity: 1.2 })
    for (const p of PLACE_PLATFORMS.sanctuary) {
      const m = new THREE.Mesh(p.kind === 'step' ? new THREE.BoxGeometry(p.w, p.h, p.d) : new THREE.CylinderGeometry(p.w / 2, p.w / 2.6, p.h + (p.kind === 'dais' ? 3 : 2), 8), stone)
      m.position.set(p.x, p.kind === 'step' ? p.y : p.y + p.h / 2 - (p.h + (p.kind === 'dais' ? 3 : 2)) / 2, p.z); m.castShadow = m.receiveShadow = true; g.add(m)
      const rim = p.kind === 'step' ? new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.1, 0.06, p.d + 0.1), edge) : new THREE.Mesh(new THREE.TorusGeometry(p.w / 2, 0.08, 6, 32), edge)
      if (p.kind !== 'step') rim.rotation.x = Math.PI / 2
      rim.position.set(p.x, p.y + p.h / 2 + 0.02, p.z); g.add(rim)
    }
    // glowing crystal pillars around the dais and floating islands far away
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3, c = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xc8b8ff, emissive: 0x8a6aff, emissiveIntensity: 1.2, transparent: true, opacity: 0.9 })); c.scale.set(0.6, 3, 0.6); c.position.set(-150 + Math.cos(a) * 6.2, 59, 148 + Math.sin(a) * 6.2); g.add(c) }
    const isle = []; for (let k = 0; k < 18; k++) { const a = R() * 6.28, r = 55 + R() * 60; isle.push({ x: Pl.x + Math.cos(a) * r, y: 15 + R() * 50, z: Pl.z + Math.sin(a) * r, sx: 3 + R() * 6, sy: 2 + R() * 4, sz: 3 + R() * 6, ry: R() * 6 }) }
    inst(g, new THREE.ConeGeometry(1, 1, 7), stone, isle)
    const sv = new Float32Array(600 * 3); for (let k = 0; k < 600; k++) { const a = R() * 6.28, r = 10 + R() * 60; sv.set([Pl.x + Math.cos(a) * r, 10 + R() * 70, Pl.z + Math.sin(a) * r], k * 3) }
    state.fx.sparkles = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sv, 3)), new THREE.PointsMaterial({ color: 0xfff4c0, size: 0.3, transparent: true, opacity: 0.9 })); g.add(state.fx.sparkles)
    const sw = makeStarwarden(); sw.position.set(-150, 56, 143); g.add(sw); state.guardian = sw
    if (localStorage.getItem('skylight-guardian') === 'awake') sw.userData.awake = 1
  }
  return { groups, state }
}
function bunny() {
  const g = new THREE.Group(), fur = M(0xffffff, { roughness: 1 }), pink = M(0xffb8c8)
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), fur), 0, 0.3, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), fur), 0, 0.6, 0.18))
  for (const x of [-0.08, 0.08]) { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.25, 4, 6), fur); e.position.set(x, 0.88, 0.14); g.add(e); const ei = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.2, 4, 6), pink); ei.position.set(x, 0.88, 0.17); g.add(ei); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), M(0x101010)), x * 0.9, 0.65, 0.36)) }
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), fur), 0, 0.3, -0.3))
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return g
}

// what's happening in a place each frame; returns text for the screen
export function updatePlaces(P2, t, dt, ctx) {
  const { state, groups } = P2, { player, velocity } = ctx
  let activity = null, prompt = null
  const here = ctx.zone
  // 🌊 rings
  if (here === 'lagoon') {
    const S = state.rings
    state.ringMeshes.forEach((m, i) => { const isNext = i === S.next; m.material.color.setHex(isNext ? 0xffd27a : 0x5ad8ff); m.material.emissive.setHex(isNext ? 0xffb83a : 0x2a6a8a); m.material.emissiveIntensity = isNext ? 1.2 + Math.sin(t * 6) * 0.3 : 0.4; m.rotation.z += dt * (isNext ? 1.5 : 0.3) })
    const [rx, ry, rz] = RINGS[S.next]
    if (Math.hypot(player.x - rx, player.y + 1 - ry, player.z - rz) < 2.6) {
      ctx.chime(); ctx.addEnergy(30)
      if (S.next === 0) { S.running = true; S.t0 = t; ctx.banner('🏁 GO! Fly through all 10 rings!') }
      S.next++
      if (S.next >= RINGS.length) {
        const time = t - S.t0, best = !S.best || time < S.best
        if (best) { S.best = time; localStorage.setItem('skylight-ring-best', time.toFixed(2)) }
        ctx.banner(`🏁 Finished in ${time.toFixed(1)} seconds!${best ? ' 🏆 NEW BEST!' : ` (Best: ${S.best.toFixed(1)}s)`}${!S.done ? ' The Lagoon Spirit appeared on the cliff!' : ''}`)
        S.done = true; ctx.reveal('rings'); S.next = 0; S.running = false
      }
    }
    activity = S.running ? `🏁 Ring ${S.next + 1}/10 · ${(t - S.t0).toFixed(1)}s` : `🏁 Fly through the gold ring to start the race${S.best ? ` · Best ${S.best.toFixed(1)}s` : ''}`
    if (state.fx.fall) state.fx.fall.material.opacity = 0.65 + Math.sin(t * 8) * 0.1
  }
  // ☁️ updrafts
  if (here === 'clouds') {
    for (const [x, z, y0, y1] of UPDRAFTS) if (Math.hypot(player.x - x, player.z - z) < 1.9 && player.y > y0 - 2 && player.y < y1) { velocity.y = Math.max(velocity.y, 10); activity = '💨 Whoosh! Riding the wind up!' }
    const A = state.fx.wind.geometry.attributes.position
    for (let k = 0; k < A.count; k++) { const [, , y0, y1] = UPDRAFTS[k % 4]; let y = A.getY(k) + dt * 8; if (y > y1) y = y0; A.setY(k, y) } A.needsUpdate = true
    if (player.y < 26) { ctx.teleport(PLACES.clouds.spawn); ctx.banner('☁️ Whoa! The wind carried you back up to the first cloud.') }
    activity ||= '☁️ Climb the clouds to the Sky Castle. Stand in the glowing wind to float up!'
  }
  // 🍄 bouncy caps and lanterns
  if (here === 'grove') {
    for (const p of PLACE_PLATFORMS.grove) if (p.bounce && ctx.onGround() && Math.abs(player.y - (p.y + p.h / 2)) < 0.05 && Math.abs(player.x - p.x) < p.w / 2 + 0.4 && Math.abs(player.z - p.z) < p.d / 2 + 0.4) { velocity.y = p.bounce; ctx.boing() }
    const lit = state.lanterns.filter(l => l.lit).length
    for (const l of state.lanterns) { if (l.lit) l.lamp.scale.setScalar(1 + Math.sin(t * 3 + l.x) * 0.06); else if (Math.hypot(player.x - l.x, player.z - l.z) < 2.6) prompt = 'Press E to light the lantern 🏮' }
    activity = lit < 8 ? `🏮 Lanterns lit: ${lit}/8 · Bounce on the glowing mushrooms!` : '🏮 All lanterns lit! The Grove Spirit waits on the giant mushroom.'
    state.fx.fireflies.material.opacity = 0.6 + Math.sin(t * 2) * 0.35
  }
  // 🌟 the Starwarden
  if (here === 'sanctuary' && state.guardian) {
    const G = state.guardian, U = G.userData
    if (state.waking) { U.awake = Math.min(1, U.awake + dt * 0.5) }
    animateStarwarden(G, t, dt)
    state.fx.sparkles.rotation.y = t * 0.02
    if (player.y < 20) { ctx.teleport(PLACES.sanctuary.spawn); ctx.banner('🌟 The stars caught you and carried you back.') }
    const nearG = Math.hypot(player.x - G.position.x, player.z - (G.position.z + 5)) < 6 && player.y > 54
    if (nearG) prompt = U.awake >= 1 ? 'The Starwarden watches over Skylight 🌟' : 'Press E to speak to the Starwarden'
    activity = U.awake >= 1 ? '🌟 The Starwarden is awake. Skylight shines again!' : `🌟 Climb the floating stairs to the Starwarden · Spirits freed: ${ctx.freedCount()}/6`
  }
  // ❄️ bunnies
  if (here === 'frost') {
    const found = state.bunnies.filter(b => b.found).length
    state.bunnies.forEach((b, i) => {
      if (!b.found) { b.m.position.y = b.y + Math.abs(Math.sin(t * 3 + i)) * 0.15; if (Math.hypot(player.x - b.x, player.z - b.z) < 2.4 && Math.abs(player.y - b.y) < 2.5) prompt = 'Press E to catch the snow bunny 🐰' }
      else { const a = t * 0.8 + i * 1.05; b.m.position.set(state.burrow.x + Math.cos(a) * 2, Math.abs(Math.sin(t * 5 + i)) * 0.3, state.burrow.z + Math.sin(a) * 2); b.m.rotation.y = -a }
    })
    activity = found < 6 ? `🐰 Snow bunnies found: ${found}/6 · Hint: one is ${state.bunnies.find(b => !b.found).hint}` : '🐰 All bunnies found! The Frost Spirit is on top of the tall spire.'
    const A = state.fx.snow.geometry.attributes.position; for (let k = 0; k < A.count; k++) { let y = A.getY(k) - dt * 2; if (y < 0) y = 25; A.setY(k, y) } A.needsUpdate = true
  }
  return { activity, prompt }
}
export function interactPlaces(P2, ctx) {
  const { state } = P2, { player } = ctx
  if (ctx.zone === 'sanctuary' && state.guardian) {
    const G = state.guardian
    if (Math.hypot(player.x - G.position.x, player.z - (G.position.z + 5)) < 6 && player.y > 54) {
      if (G.userData.awake >= 1) { ctx.banner('🌟 "Thank you, little light. Fly wherever you wish. The sky is yours."'); return true }
      const n = ctx.freedCount()
      if (n < 6) { ctx.banner(`🌟 The Starwarden is sleeping… Free all 6 spirits to wake it. (${n}/6)`); return true }
      state.waking = true; localStorage.setItem('skylight-guardian', 'awake'); ctx.ending(); return true
    }
  }
  if (ctx.zone === 'grove') for (const l of state.lanterns) if (!l.lit && Math.hypot(player.x - l.x, player.z - l.z) < 2.6) {
    l.lit = true; l.lamp.material.color.setHex(0xffd27a); l.lamp.material.emissive.setHex(0xffb83a); l.lamp.material.emissiveIntensity = 2; ctx.chime()
    const n = state.lanterns.filter(q => q.lit).length
    ctx.banner(n < 8 ? `🏮 Lantern lit! (${n}/8)` : '🏮 All 8 lanterns are glowing! The Grove Spirit appeared on top of the giant purple mushroom!')
    if (n === 8) ctx.reveal('lanterns'); return true
  }
  if (ctx.zone === 'frost') for (const b of state.bunnies) if (!b.found && Math.hypot(player.x - b.x, player.z - b.z) < 2.4 && Math.abs(player.y - b.y) < 2.5) {
    b.found = true; ctx.chime(); const n = state.bunnies.filter(q => q.found).length
    ctx.banner(n < 6 ? `🐰 You caught a snow bunny! It hopped home to the burrow. (${n}/6)` : '🐰 All 6 bunnies are home! The Frost Spirit appeared on top of the tall spire!')
    if (n === 6) ctx.reveal('bunnies'); return true
  }
  return false
}
export function zoneOf(x, z) { for (const [k, Pl] of Object.entries(PLACES)) if (Math.hypot(x - Pl.x, z - Pl.z) < Pl.r + 15) return k; return null }
