// ── Featherport: Skylight's seaside bird village (where you start), and a real sky for every world ──
import * as THREE from 'three'

function rng(seed) { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const R = rng(31)
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
const sh = (o) => { o.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true } }); return o }

// a cozy cottage: stone base, timber walls, a glowing window, a chimney and a bird on the roof
export function makeCottage(roofColor) {
  const g = new THREE.Group()
  const stone = M(0x9a9488, { flatShading: true }), wall = M(0xf0e4c8), timber = M(0x6b4e32)
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.5, 12), stone), 0, 0.25, 0))
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 1.7, 12), wall), 0, 1.35, 0))
  for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 0.1), timber); const a = k * Math.PI / 3; b.position.set(Math.sin(a) * 1.29, 1.35, Math.cos(a) * 1.29); g.add(b) }
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 6, 24), timber), 0, 2.2, 0)).children
  g.children[g.children.length - 1].rotation.x = Math.PI / 2
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.55, flatShading: true })
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.1, 12), roofMat), 0, 2.75, 0))
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.9, 12), roofMat), 0, 3.45, 0))
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.08), M(0x5a3a22)); door.position.set(0, 1.0, 1.32); g.add(door)
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), M(0xffd27a, { metalness: 0.8 })), 0.18, 1.0, 1.38))
  for (const a of [0.9, -0.9]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb860, emissiveIntensity: 1.1 })); w.position.set(Math.sin(a) * 1.33, 1.55, Math.cos(a) * 1.33); w.rotation.y = a; g.add(w) }
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.3), stone); chim.position.set(0.7, 3.2, -0.4); g.add(chim)
  // a little wooden bird on top
  const bird = new THREE.Group(); bird.position.y = 3.95; g.add(bird)
  bird.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), M(0xfff4e0))); bird.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 5), M(0xffa83a)), 0, 0, 0.15)).children
  bird.children[1].rotation.x = Math.PI / 2
  sh(g); g.userData.roofMat = roofMat
  return g
}

let waterMat = null
export function decorateVillage(group, O, colliders) {
  // ── the sea all around, a sandy beach and rocky edges ──
  waterMat = new THREE.MeshStandardMaterial({ color: 0x3a9ac8, roughness: 0.12, metalness: 0.35, emissive: 0x0a3a5a, emissiveIntensity: 0.6 })
  const sea = new THREE.Mesh(new THREE.RingGeometry(36, 220, 64, 2), waterMat); sea.rotation.x = -Math.PI / 2; sea.position.set(O.x, 0.06, O.z); group.add(sea)
  const beach = new THREE.Mesh(new THREE.RingGeometry(30, 37, 64), M(0xe8d6a0)); beach.rotation.x = -Math.PI / 2; beach.position.set(O.x, 0.045, O.z); group.add(beach)
  const grass = new THREE.Mesh(new THREE.CircleGeometry(30.5, 64), M(0x6aa852)); grass.rotation.x = -Math.PI / 2; grass.position.set(O.x, 0.04, O.z); grass.receiveShadow = true; group.add(grass)
  const rockM = M(0x8a8478, { flatShading: true })
  for (let k = 0; k < 40; k++) { const a = R() * 6.28; if (Math.abs(a - Math.PI / 2) < 0.35) continue; const r = 33 + R() * 4, s = 0.8 + R() * 1.8; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); rk.position.set(O.x + Math.cos(a) * r, s * 0.25, O.z + Math.sin(a) * r); rk.rotation.set(R(), R() * 6, R()); rk.castShadow = true; group.add(rk) }
  // ── the plaza: round stone paving with a bird fountain in the middle ──
  const pave = new THREE.Mesh(new THREE.CircleGeometry(10.5, 48), M(0xc8bca0)); pave.rotation.x = -Math.PI / 2; pave.position.set(O.x, 0.05, O.z); pave.receiveShadow = true; group.add(pave)
  for (let r = 3; r <= 10; r += 3.5) { const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.08, r, 48), M(0xa89c80)); ring.rotation.x = -Math.PI / 2; ring.position.set(O.x, 0.055, O.z); group.add(ring) }
  const fount = new THREE.Group(); fount.position.set(O.x, 0, O.z); group.add(fount)
  fount.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.75, 0.6, 20), M(0xb8b0a0)), 0, 0.3, 0))
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.45, 20), waterMat); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.58; fount.add(pool)
  fount.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.5, 10), M(0xb8b0a0)), 0, 1.2, 0))
  fount.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 0.2, 16), M(0xb8b0a0)), 0, 1.95, 0))
  const statue = new THREE.Group(); statue.position.y = 2.3; fount.add(statue)
  const marble = M(0xf4f0e8, { roughness: 0.4 })
  statue.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), marble)); statue.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), marble), 0, 0.38, 0.12))
  for (const s of [-1, 1]) { const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.4), marble); wing.position.set(s * 0.5, 0.25, -0.05); wing.rotation.z = s * 0.6; statue.add(wing) }
  const jets = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3), 3)), new THREE.PointsMaterial({ color: 0xd8f4ff, size: 0.09, transparent: true, opacity: 0.9 })); fount.add(jets)
  sh(fount); colliders.push({ x: O.x, z: O.z, w: 3.4, d: 3.4, h: 0.6 })
  // ── a lighthouse on the point ──
  const lh = new THREE.Group(); lh.position.set(O.x + 26, 0, O.z + 20); group.add(lh)
  for (let k = 0; k < 6; k++) lh.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.5 - k * 0.12, 1.6 - k * 0.12, 1.6, 16), M(k % 2 ? 0xd8453a : 0xf8f4ec)), 0, 0.8 + k * 1.6, 0))
  lh.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 16), M(0x3a3a3a)), 0, 9.7, 0))
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0xfff4c0, emissive: 0xffd27a, emissiveIntensity: 2.2 })); lamp.position.y = 10.4; lh.add(lamp)
  lh.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.1, 16), M(0x3a3a4a)), 0, 11.5, 0))
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.rotation.z = Math.PI / 2; beam.position.set(13, 0, 0)
  const beamPivot = new THREE.Group(); beamPivot.position.y = 10.4; beamPivot.add(beam); lh.add(beamPivot)
  sh(lh); colliders.push({ x: O.x + 26, z: O.z + 20, w: 3.2, d: 3.2, h: 9.6 })
  // ── a wooden dock out into the sea, with boats ──
  const wood = M(0x8a6a48), dock = new THREE.Group(); dock.position.set(O.x, 0, O.z + 30); group.add(dock)
  for (let k = 0; k < 14; k++) dock.add(at(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.5), wood), 0, 0.5, k * 0.6))
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) dock.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 6), M(0x5a4430)), s * 1.25, 0.3, k * 2))
  sh(dock)
  const boats = []
  for (const [bx, bz, c] of [[O.x - 4, O.z + 37, 0xd8453a], [O.x + 4.5, O.z + 39, 0x3a8ad8], [O.x - 12, O.z + 42, 0xf2c23a]]) {
    const b = new THREE.Group(); b.position.set(bx, 0.15, bz); group.add(b)
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 0.6, 10, 1, false, 0, Math.PI), M(c)); hull.rotation.set(0, 0, Math.PI); hull.scale.set(1, 1, 2.2); hull.position.y = 0.3; b.add(hull)
    b.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), wood), 0, 1.4, 0))
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), M(0xfff8ec, { side: THREE.DoubleSide })); sail.position.set(0, 1.5, 0.5); sail.rotation.y = Math.PI / 2; b.add(sail)
    sh(b); boats.push({ b, p: R() * 6 })
  }
  // ── a windmill on the hill ──
  const wm = new THREE.Group(); wm.position.set(O.x - 22, 0, O.z - 14); group.add(wm)
  wm.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 6, 12), M(0xf0e4c8)), 0, 3, 0))
  wm.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.6, 12), M(0x8a4a3a)), 0, 6.8, 0))
  const blades = new THREE.Group(); blades.position.set(0, 5.6, 1.4); wm.add(blades)
  for (let k = 0; k < 4; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.6, 0.05), M(0xfff8ec)); bl.position.y = 1.9; const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; arm.add(bl); blades.add(arm) }
  sh(wm); colliders.push({ x: O.x - 22, z: O.z - 14, w: 3, d: 3, h: 6 })
  // ── trees, flower beds and bunting ──
  const leafM = M(0x5a9a4a, { flatShading: true }), trunkM = M(0x6b4e32)
  for (let k = 0; k < 22; k++) {
    const a = R() * 6.28, r = 14 + R() * 13, x = O.x + Math.cos(a) * r, z = O.z + Math.sin(a) * r
    if ((z - O.z > 2 && r < 26) || Math.hypot(x - (O.x + 26), z - (O.z + 20)) < 6 || Math.hypot(x - (O.x - 22), z - (O.z - 14)) < 5 || Math.abs(x - O.x) < 3) continue
    const t = new THREE.Group(); t.position.set(x, 0, z); group.add(t); const s = 0.8 + R() * 0.6
    t.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 2.4 * s, 6), trunkM), 0, 1.2 * s, 0))
    t.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(1.3 * s, 1), leafM), 0, 2.9 * s, 0)); t.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * s, 1), leafM), 0.4 * s, 3.7 * s, 0.2 * s)); sh(t)
  }
  const flowerCols = [0xff8fa3, 0xffe14a, 0xffffff, 0xc8a0ff, 0xff9a4a], fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), M(0xffffff, { emissive: 0x222222 }), 500), d = new THREE.Object3D()
  for (let k = 0; k < 500; k++) { const a = R() * 6.28, r = 11 + R() * 18; d.position.set(O.x + Math.cos(a) * r, 0.18, O.z + Math.sin(a) * r); d.updateMatrix(); fl.setMatrixAt(k, d.matrix); fl.setColorAt(k, new THREE.Color(flowerCols[k % 5])) }
  group.add(fl)
  const flags = []
  for (let k = 0; k < 6; k++) {
    const a1 = k * Math.PI / 3, a2 = (k + 1) * Math.PI / 3, r = 12.5
    const p1 = new THREE.Vector3(O.x + Math.cos(a1) * r, 3.4, O.z + Math.sin(a1) * r), p2 = new THREE.Vector3(O.x + Math.cos(a2) * r, 3.4, O.z + Math.sin(a2) * r)
    for (let j = 1; j < 8; j++) { const t = j / 8, p = p1.clone().lerp(p2, t); p.y -= Math.sin(t * Math.PI) * 0.6; const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 3), M([0xff8fa3, 0xffe14a, 0x5ad8ff, 0xc8a0ff][j % 4], { side: THREE.DoubleSide })); f.position.copy(p); f.rotation.x = Math.PI; group.add(f); flags.push(f) }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6), trunkM); pole.position.set(p1.x, 1.8, p1.z); pole.castShadow = true; group.add(pole)
  }
  // seagulls far out over the water
  const gulls = []
  for (let k = 0; k < 6; k++) { const gl = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.18), M(0xffffff)); w.position.x = s * 0.35; w.rotation.z = s * 0.3; gl.add(w) } group.add(gl); gulls.push({ gl, r: 40 + R() * 25, h: 8 + R() * 8, sp: 0.15 + R() * 0.1, p: R() * 6 }) }
  return {
    update(t) {
      waterMat.emissiveIntensity = 0.55 + Math.sin(t * 0.8) * 0.12
      beamPivot.rotation.y = t * 0.8; blades.rotation.z = t * 0.9
      for (const { b, p } of boats) { b.position.y = 0.15 + Math.sin(t * 1.2 + p) * 0.08; b.rotation.z = Math.sin(t * 0.9 + p) * 0.06 }
      for (const f of flags) f.rotation.z = Math.sin(t * 3 + f.position.x) * 0.25
      for (const s of gulls) { const a = t * s.sp + s.p; s.gl.position.set(O.x + Math.cos(a) * s.r, s.h + Math.sin(t + s.p) * 0.5, O.z + Math.sin(a) * s.r); s.gl.rotation.y = -a; s.gl.children.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(t * 6 + s.p) * 0.4))) }
      const A = jets.geometry.attributes.position
      for (let k = 0; k < A.count; k++) { const ph = ((t * 0.9 + k / A.count) % 1), a = k * 2.4; A.setXYZ(k, Math.cos(a) * ph * 1.2, 2.4 + ph * 1.2 - ph * ph * 2.6, Math.sin(a) * ph * 1.2) }
      A.needsUpdate = true
    },
  }
}

// ── a real sky dome: a gradient that follows you, a glowing sun, and stars at night ──
export const SKIES = {
  meadow: { top: 0x2a3a7a, mid: 0x9a7ac0, low: 0xf6c88e, sun: 0xffd8a0, stars: 0.15 },
  ruins: { top: 0x24193f, mid: 0x7a4a7a, low: 0xe8a070, sun: 0xffb07a, stars: 0.45 },
  village: { top: 0x3a6ab8, mid: 0xe8a0b8, low: 0xffd29a, sun: 0xffe0b0, stars: 0 },
  lagoon: { top: 0x2a7ad8, mid: 0x7ac8f0, low: 0xe8f8ff, sun: 0xffffff, stars: 0 },
  clouds: { top: 0x5a5ad0, mid: 0xf0a8c8, low: 0xffe4c4, sun: 0xfff0d0, stars: 0 },
  grove: { top: 0x04030c, mid: 0x140e30, low: 0x3a2a5a, sun: 0x4a5a8a, stars: 1 },
  sanctuary: { top: 0x06061e, mid: 0x2a1a6a, low: 0x8a5ac8, sun: 0xc8a8ff, stars: 1 },
  frost: { top: 0x4a6ab0, mid: 0xb0c4e8, low: 0xf4f8ff, sun: 0xffffff, stars: 0.25 },
}
export function makeSky(scene) {
  const u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(-0.55, 0.35, -0.6).normalize() }, stars: { value: 0 } }
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sunCol; uniform vec3 sunDir; uniform float stars; varying vec3 vDir;
      float hash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ float h = vDir.y; vec3 c = h > 0.15 ? mix(mid, top, smoothstep(0.15, 0.85, h)) : mix(low, mid, smoothstep(-0.05, 0.15, h));
        float s = max(dot(normalize(vDir), sunDir), 0.0); c += sunCol * (pow(s, 800.0) * 1.4 + pow(s, 40.0) * 0.18 + pow(s, 6.0) * 0.05);
        vec3 g = floor(vDir * 260.0); float st = step(0.996, hash(g)) * smoothstep(0.1, 0.5, h) * stars; c += vec3(st);
        gl_FragColor = vec4(c, 1.0); }`,
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), mat); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome)
  const target = SKIES.village
  for (const k of ['top', 'mid', 'low']) u[k].value.setHex(target[k]); u.sunCol.value.setHex(target.sun); u.stars.value = target.stars
  const tmp = new THREE.Color()
  return {
    dome,
    update(camPos, key) {
      dome.position.copy(camPos)
      const T = SKIES[key] || SKIES.meadow
      const f = key !== this.last ? 1 : 0.05; this.last = key
      for (const k of ['top', 'mid', 'low']) u[k].value.lerp(tmp.setHex(T[k]), f)
      u.sunCol.value.lerp(tmp.setHex(T.sun), f); u.stars.value += (T.stars - u.stars.value) * f
    },
  }
}
