// ── Rain, snow, sandstorms and the night sky ──
import * as THREE from 'three'
import { glowTexture } from './textures.js'

// Particles live in a box around the camera and wrap around it.
export function createWeather(scene, kind) {
  const out = { kind, update() {}, setDensity() {}, dispose() {} }
  if (kind !== 'rain' && kind !== 'snow' && kind !== 'sand') return out
  const N = kind === 'rain' ? 9000 : kind === 'snow' ? 7000 : 6000
  const box = kind === 'rain' ? 60 : 50
  const pos = new Float32Array(N * (kind === 'rain' ? 6 : 3))
  const seeds = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) { seeds[i * 3] = Math.random() * box * 2 - box; seeds[i * 3 + 1] = Math.random() * 30; seeds[i * 3 + 2] = Math.random() * box * 2 - box }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  let obj
  if (kind === 'rain') {
    obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0.45, depthWrite: false }))
  } else {
    const tex = glowTexture(kind === 'snow' ? '255,255,255' : '210,170,120', kind === 'snow' ? 0.5 : 0.3)
    obj = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size: kind === 'snow' ? 0.22 : 0.5, transparent: true, depthWrite: false, opacity: kind === 'snow' ? 0.95 : 0.55, color: kind === 'snow' ? 0xffffff : 0xd8b890 }))
  }
  obj.frustumCulled = false
  scene.add(obj)
  let t = 0, density = 1
  out.setDensity = v => { density = v; obj.material.opacity = (kind === 'rain' ? 0.45 : kind === 'snow' ? 0.95 : 0.55) * v; obj.visible = v > 0.01 }
  out.update = (dt, cam, vel) => {
    t += dt
    const fall = kind === 'rain' ? 22 : kind === 'snow' ? 1.6 : 0.6
    const wind = kind === 'sand' ? 18 : kind === 'snow' ? 1.2 : 2
    for (let i = 0; i < N; i++) {
      let x = seeds[i * 3] + wind * t - vel.x * 0.04, y = seeds[i * 3 + 1] - fall * t, z = seeds[i * 3 + 2] + (kind === 'snow' ? Math.sin(t + i) * 0.6 : 0)
      x = ((x - cam.x) % (box * 2) + box * 3) % (box * 2) - box + cam.x
      z = ((z - cam.z) % (box * 2) + box * 3) % (box * 2) - box + cam.z
      y = ((y % 30) + 30) % 30 + cam.y - 8
      if (kind === 'rain') {
        const o = i * 6
        pos[o] = x; pos[o + 1] = y; pos[o + 2] = z
        pos[o + 3] = x - vel.x * 0.02; pos[o + 4] = y - 0.7; pos[o + 5] = z - vel.z * 0.02
      } else { const o = i * 3; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z }
    }
    if (kind === 'rain') geo.setDrawRange(0, Math.floor(N * 2 * density))
    else geo.setDrawRange(0, Math.floor(N * density))
    geo.attributes.position.needsUpdate = true
  }
  out.dispose = () => { scene.remove(obj); geo.dispose(); obj.material.dispose() }
  return out
}

// Stars + moon for night races
export function buildNightSky(scene) {
  const g = new THREE.Group()
  const N = 2500, pos = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    const u = Math.random(), v = Math.random() * 0.48 + 0.02
    const th = u * Math.PI * 2, ph = Math.acos(1 - v * 2) // upper hemisphere bias
    pos[i * 3] = Math.sin(ph) * Math.cos(th) * 9000; pos[i * 3 + 1] = Math.cos(ph) * 9000; pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 9000
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false }))
  g.add(stars)
  // sky dome gradient
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x02040c) }, horizon: { value: new THREE.Color(0x101a30) } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top, horizon; varying vec3 vp; void main(){ float h = clamp(vp.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.5)), 1.0); }',
  }))
  dome.renderOrder = -20
  g.add(dome)
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('230,236,255', 0.2), fog: false, depthWrite: false, transparent: true }))
  moon.scale.setScalar(700); g.add(moon)
  g.userData = { moon, dome }
  scene.add(g)
  return g
}
