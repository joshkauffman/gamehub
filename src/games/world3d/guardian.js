// ── The Starwarden: Skylight's guardian at the end of the journey (an original design) ──
// A towering being of light: a flowing robe that ends in glowing rings instead of feet,
// gold-trimmed armor, a smooth mask with one glowing visor, a crown of floating crystals,
// two pairs of crystal wings, a spinning halo with orbiting stars, drifting ribbons and a star staff.
import * as THREE from 'three'

const glow = (c, i = 1, o = {}) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.35, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }

export const STARWARDEN = { robe: 0x1e2260, robeE: 0x141a50, trim: 0xffd27a, a: 0x9ad8ff, b: 0xc8a8ff, c: 0xffd8a8, star: 0xfff4c0 }
export function makeStarwarden(T = STARWARDEN, small = false) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const robeM = new THREE.MeshStandardMaterial({ color: T.robe, emissive: T.robeE, emissiveIntensity: 0.35, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide })
  const gold = new THREE.MeshStandardMaterial({ color: T.trim, metalness: 0.85, roughness: 0.25, emissive: 0x5a3a00, emissiveIntensity: 0.5 })
  const pearl = new THREE.MeshStandardMaterial({ color: 0xc8c4e0, roughness: 0.3, metalness: 0.35, emissive: 0x1a1a3a, emissiveIntensity: 0.2 })
  // the robe: a tall flowing shape (lathe) with glowing hem rings floating below it
  const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector2(0.9 + Math.pow(1 - t, 1.6) * 2.6 + Math.sin(t * 9) * 0.06, t * 7)) }
  const robe = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), robeM); robe.position.y = 0; body.add(robe)
  const hems = []
  for (let k = 0; k < 3; k++) { const h = new THREE.Mesh(new THREE.TorusGeometry(3.2 - k * 0.5, 0.07, 8, 48), glow([T.a, T.b, T.c][k], 1.6)); h.rotation.x = Math.PI / 2; h.position.y = -0.6 - k * 0.7; body.add(h); hems.push(h) }
  // gold patterns down the robe
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6.6, 0.08), gold); s.position.set(Math.cos(a) * 2.05, 3.3, Math.sin(a) * 2.05); s.rotation.set(Math.sin(a) * 0.32, -a, Math.cos(a) * -0.32 * 0); s.lookAt(0, 3.3, 0); s.rotateX(-0.34); body.add(s) }
  // armored chest and shoulders
  const chest = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), pearl); chest.scale.set(1.15, 1.2, 0.85); chest.position.y = 7.2; body.add(chest)
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), glow(T.a, 2.2)); gem.position.set(0, 7.6, 1.2); gem.scale.set(1, 1.4, 0.5); body.add(gem)
  for (const s of [-1, 1]) {
    const pa = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), gold); pa.scale.set(1.2, 0.6, 1); pa.position.set(s * 1.75, 8.1, 0); body.add(pa)
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 6), gold); f.position.set(s * (1.9 + k * 0.35), 8.4 - k * 0.15, 0); f.rotation.z = -s * (0.8 + k * 0.3); body.add(f) }
  }
  // the head: a smooth mask with one glowing visor and a crown of floating crystals
  const head = new THREE.Group(); head.position.y = 9.3; body.add(head)
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 18), pearl); mask.scale.set(0.92, 1.12, 0.95); head.add(mask)
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 16, Math.PI * 0.15, Math.PI * 1.7, 0, Math.PI * 0.7), robeM); hood.rotation.y = Math.PI; hood.scale.set(1, 1.15, 1.05); head.add(hood)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.2), glow(T.a, 3)); visor.position.set(0, 0.12, 0.62); head.add(visor)
  const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glow(T.trim, 2.5)); mark.position.set(0, 0.55, 0.62); mark.scale.y = 1.6; head.add(mark)
  const crown = new THREE.Group(); crown.position.y = 1.05; head.add(crown)
  for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glow([T.a, T.b, T.c][k % 3], 1.8)); const a = (k - 3) * 0.32; c.position.set(Math.sin(a) * 0.75, Math.cos(a) * 0.5 - 0.3, Math.cos(a) * 0.1 - 0.15); c.scale.y = 2.2 - Math.abs(k - 3) * 0.35; crown.add(c) }
  // arms holding the star staff
  const armR = new THREE.Group(); armR.position.set(1.9, 7.9, 0); body.add(armR)
  armR.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 3, 12), robeM), 0.4, -1.4, 0.3))
  armR.children[0].rotation.z = 0.35
  const hand = at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), pearl), 0.9, -2.9, 0.6); armR.add(hand)
  const staff = new THREE.Group(); staff.position.set(0.95, -2.9, 0.7); armR.add(staff)
  staff.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 12, 8), gold), 0, 1.2, 0))
  const star = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), glow(T.star, 1.8)); star.position.y = 7.6; staff.add(star)
  const starRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 8, 32), glow(T.trim, 2)); starRing.position.y = 7.6; staff.add(starRing)
  const armL = new THREE.Group(); armL.position.set(-1.9, 7.9, 0); body.add(armL)
  armL.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 3, 12), robeM), -0.5, -1.3, 0.5)); armL.children[0].rotation.set(-0.5, 0, -0.35)
  armL.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), pearl), -0.8, -2.6, 1.3))
  // two pairs of crystal wings, made of long glowing shards
  const wings = []
  for (const s of [-1, 1]) for (let pair = 0; pair < 2; pair++) {
    const w = new THREE.Group(); w.position.set(s * 0.8, 8.2 - pair * 1.6, -0.9); body.add(w); wings.push({ w, s, pair })
    const n = pair ? 6 : 8
    for (let k = 0; k < n; k++) {
      const len = (pair ? 3.2 : 5) * (1 - k / (n * 1.6)), c = new THREE.Color(pair ? T.b : T.a).lerp(new THREE.Color(0xffffff), k / n * 0.6)
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, transparent: true, opacity: 0.8, roughness: 0.1 }))
      sh.scale.set(0.22, len / 2, 0.08); const a = (pair ? -0.2 : 0.35) + k * 0.2
      sh.position.set(s * Math.cos(a) * len * 0.55, Math.sin(a) * len * 0.55, 0); sh.rotation.z = s * (a - Math.PI / 2) * -1 + (s < 0 ? Math.PI : 0); sh.rotation.z = Math.atan2(Math.sin(a), s * Math.cos(a)) - Math.PI / 2
      w.add(sh)
    }
  }
  // the halo with orbiting stars
  const halo = new THREE.Group(); halo.position.set(0, 9.6, -1.4); body.add(halo)
  halo.add(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.09, 8, 64), glow(T.trim, 1.3)))
  halo.add(new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.035, 6, 64), glow(T.a, 2)))
  const motes = []
  for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), glow(0xffffff, 3)); halo.add(m); motes.push(m) }
  // ribbons that drift behind
  const ribbons = []
  for (let k = 0; k < 4; k++) {
    const curve = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map(i => new THREE.Vector3((k - 1.5) * 0.9 + Math.sin(i + k) * 0.6, 7.6 - i * 2, -1.2 - i * 1.1)))
    const r = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.09, 6), glow([T.trim, T.a, T.b, 0xffffff][k], 1.4)); body.add(r); ribbons.push(r)
  }
  // a column of light behind it
  const beam = small ? new THREE.Group() : new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.4, 60, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.04, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.set(0, 30, -3); g.add(beam)
  const light = new THREE.PointLight(T.a, small ? 0 : 6, 30, 1.6); light.position.set(0, 14, 6); g.add(light)
  g.traverse(o => { if (o.isMesh && o !== beam) o.castShadow = true })
  g.userData = { body, hems, wings, halo, motes, ribbons, armR, star, starRing, visor, crown, light, awake: 0, small }
  return g
}

// gentle floating, flapping and shining; when awake it raises its staff and glows brighter
export function animateStarwarden(g, t, dt) {
  const U = g.userData, aw = U.awake
  U.body.position.y = 1 + Math.sin(t * 0.8) * 0.4
  U.hems.forEach((h, i) => { h.position.y = -0.6 - i * 0.7 + Math.sin(t * 1.4 + i) * 0.12; h.rotation.z = t * (0.3 + i * 0.15) })
  U.wings.forEach(({ w, s, pair }) => { w.rotation.z = s * (Math.sin(t * 0.9 + pair) * 0.12 + aw * 0.3); w.rotation.y = s * (0.35 - aw * 0.25) })
  U.halo.rotation.z = t * 0.25
  U.motes.forEach((m, i) => { const a = t * 0.7 + i * (Math.PI * 2 / U.motes.length); m.position.set(Math.cos(a) * 2.85, Math.sin(a) * 2.85, Math.sin(t * 2 + i) * 0.2) })
  U.ribbons.forEach((r, i) => { r.rotation.x = Math.sin(t * 0.6 + i) * 0.08; r.rotation.y = Math.sin(t * 0.5 + i * 2) * 0.1 })
  U.armR.rotation.x = -aw * 0.9
  U.star.rotation.y = t * 1.2; U.starRing.rotation.x = t * 0.9; U.starRing.rotation.y = t * 0.6
  U.crown.children.forEach((c, i) => { c.position.y = Math.cos((i - 3) * 0.32) * 0.5 - 0.3 + Math.sin(t * 2 + i) * 0.06 })
  U.visor.material.emissiveIntensity = 2 + aw * 3 + Math.sin(t * 2) * 0.5
  if (!U.small) U.light.intensity = 6 + aw * 14
}
