// ── Dungeon Crawler Max: Free Roam — the look ─────────────────────────
// Sky, fog, light, a flagstone floor, themed scenery (instanced so it's
// cheap), brick mini-dungeons, timber village houses, a stone staircase,
// and proper 3D treasure chests with painted emblems. Rendering only:
// nothing in here touches game rules or collision.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { WORLD_HALF, MINI_DUNGEON_WALL_HEIGHT } from './constants.js'

// ── colour helpers ──
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
export const mixHex = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const jitterHex = (hex, amt) => { const k = 1 + (Math.random() * 2 - 1) * amt; return '#' + rgb(hex).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('') }
const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const srgbTex = (cv, repeat) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]) } return t }
const rand = (a, b) => a + Math.random() * (b - a)

// ── renderer + lights ──
export function setupRenderer(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
}
export function setupLights(scene, sun) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.9)
  scene.add(hemi)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  const sc = sun.shadow.camera; sc.left = -48; sc.right = 48; sc.top = 48; sc.bottom = -48; sc.near = 5; sc.far = 400
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03
  scene.add(sun.target)
  // a warm torch glow that follows the player around
  const torch = new THREE.PointLight(0xffc27a, 28, 24, 1.6)
  scene.add(torch)
  return { hemi, torch }
}
export function followLights(lights, sun, x, z, t) {
  sun.position.set(x + 70, 130, z + 45); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld()
  lights.torch.position.set(x, 3.2, z)
  lights.torch.intensity = 28 + Math.sin(t * 9) * 2 + Math.sin(t * 23) * 1.5
}
export function themeLighting(theme, scene, ambient, sun, lights) {
  const horizon = mixHex(mixHex(theme.wallColor, '#000000', 0.35), theme.accent, 0.12)
  ambient.intensity = 0.22
  lights.hemi.color.set(mixHex(theme.accent, '#ffffff', 0.72)); lights.hemi.groundColor.set(mixHex(theme.floorColor, '#000000', 0.3)); lights.hemi.intensity = 0.85
  sun.color.set(mixHex(theme.accent, '#ffffff', 0.7)); sun.intensity = 1.35
  scene.background = new THREE.Color(horizon)
  scene.fog = new THREE.FogExp2(new THREE.Color(horizon), 0.0085)
}

// ── sky dome: a gradient that follows the camera ──
export function makeSky(theme) {
  const horizon = new THREE.Color(mixHex(mixHex(theme.wallColor, '#000000', 0.35), theme.accent, 0.12))
  const top = new THREE.Color(mixHex(theme.wallColor, '#000000', 0.88))
  const glow = new THREE.Color(mixHex(theme.accent, '#000000', 0.4))
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { horizon: { value: horizon }, top: { value: top }, glow: { value: glow } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 horizon; uniform vec3 top; uniform vec3 glow; varying vec3 vP;
      void main(){ vec3 d = normalize(vP); float h = d.y;
        vec3 c = mix(horizon, top, smoothstep(0.0, 0.55, h));
        c += glow * 0.35 * exp(-abs(h) * 9.0);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), mat)
  sky.renderOrder = -10; sky.frustumCulled = false
  return sky
}

// ── floating motes / embers that drift around the camera ──
let softDot = null
function getSoftDot() {
  if (softDot) return softDot
  const c = canvas(64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); softDot = new THREE.CanvasTexture(c); return softDot
}
export function makeMotes(theme) {
  const N = 420, BOX = 90, HGT = 22
  const base = new Float32Array(N * 3), vel = new Float32Array(N * 3), pos = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) { base[i * 3] = Math.random() * BOX; base[i * 3 + 1] = Math.random() * HGT; base[i * 3 + 2] = Math.random() * BOX; vel[i * 3] = rand(-0.3, 0.3); vel[i * 3 + 1] = rand(0.15, 0.6); vel[i * 3 + 2] = rand(-0.3, 0.3) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.PointsMaterial({ map: getSoftDot(), color: mixHex(theme.accent, '#ffffff', 0.3), size: 0.32, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false
  const wrap = (v, m) => ((v % m) + m) % m
  pts.userData.update = (cx, cz, t) => {
    for (let i = 0; i < N; i++) {
      const k = i * 3
      pos[k] = cx - BOX / 2 + wrap(base[k] + vel[k] * t + Math.sin(t * 0.7 + i) * 0.8 - cx, BOX)
      pos[k + 1] = wrap(base[k + 1] + vel[k + 1] * t, HGT)
      pos[k + 2] = cz - BOX / 2 + wrap(base[k + 2] + vel[k + 2] * t + Math.cos(t * 0.6 + i) * 0.8 - cz, BOX)
    }
    geo.attributes.position.needsUpdate = true
  }
  return pts
}

// ── textures ──
const texCache = new Map()
function cached(key, make) { let t = texCache.get(key); if (!t) { t = make(); texCache.set(key, t) } return t }
export function flagstoneTexture(floorHex, accent) {
  return cached('flag' + floorHex + accent, () => {
    const S = 512, c = canvas(S), g = c.getContext('2d')
    g.fillStyle = mixHex(floorHex, '#000000', 0.55); g.fillRect(0, 0, S, S)
    const rowH = 64
    for (let y = 0; y < S; y += rowH) {
      const off = Math.random() * 128
      let x = 0
      while (x < S) {
        let w = 64 + Math.floor(Math.random() * 3) * 32; if (S - x - w < 48) w = S - x
        for (const dx of [0, -S, S]) {
          const sx = x + off + dx
          if (sx > S || sx + w < 0) continue
          const col = jitterHex(mixHex(floorHex, '#8a8378', 0.18), 0.16)
          g.fillStyle = col
          g.beginPath(); g.roundRect(sx + 3, y + 3, w - 6, rowH - 6, 6); g.fill()
          // light on the top-left, shade on the bottom-right
          g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + 6, y + rowH - 6); g.lineTo(sx + 6, y + 6); g.lineTo(sx + w - 6, y + 6); g.stroke()
          g.strokeStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(sx + w - 5, y + 6); g.lineTo(sx + w - 5, y + rowH - 5); g.lineTo(sx + 6, y + rowH - 5); g.stroke()
          for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.07})`; g.fillRect(sx + 4 + Math.random() * (w - 8), y + 4 + Math.random() * (rowH - 8), 2 + Math.random() * 5, 2 + Math.random() * 4) }
          if (Math.random() < 0.25) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.3; g.beginPath(); let cx = sx + 10 + Math.random() * (w - 20), cy = y + 8; g.moveTo(cx, cy); for (let s = 0; s < 4; s++) { cx += (Math.random() - 0.5) * 18; cy += 8 + Math.random() * 6; g.lineTo(cx, cy) } g.stroke() }
        }
        x += w
      }
    }
    // moss / slime creeping in the cracks
    for (let k = 0; k < 70; k++) { g.fillStyle = rgba(mixHex(accent, floorHex, 0.5), 0.08 + Math.random() * 0.1); g.beginPath(); g.ellipse(Math.random() * S, Math.random() * S, 4 + Math.random() * 16, 3 + Math.random() * 8, Math.random() * 3, 0, 7); g.fill() }
    return srgbTex(c, [WORLD_HALF * 2 / 8, WORLD_HALF * 2 / 8])
  })
}
function brickCanvas(hex) {
  const W = 256, c = canvas(W), g = c.getContext('2d')
  g.fillStyle = mixHex(hex, '#000000', 0.6); g.fillRect(0, 0, W, W)
  const bh = 32
  for (let r = 0; r < W / bh; r++) {
    const off = r % 2 ? 32 : 0
    for (let x = -64; x < W + 64; x += 64) {
      const bx = x + off
      g.fillStyle = jitterHex(hex, 0.18); g.fillRect(bx + 2, r * bh + 2, 60, bh - 4)
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(bx + 2, r * bh + 2, 60, 3)
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(bx + 2, r * bh + bh - 5, 60, 3)
      for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(bx + 4 + Math.random() * 54, r * bh + 4 + Math.random() * 22, 3 + Math.random() * 6, 2 + Math.random() * 3) }
    }
  }
  return c
}
export function brickTexture(hex, rx, ry) { const cv = cached('brickcv' + hex, () => brickCanvas(hex)); return srgbTex(cv, [rx, ry]) }
function woodCanvas(hex) {
  const W = 128, c = canvas(W), g = c.getContext('2d')
  for (let i = 0; i < 4; i++) { g.fillStyle = jitterHex(hex, 0.12); g.fillRect(0, i * 32, W, 32); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, i * 32 + 30, W, 2) }
  for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.12})`; g.lineWidth = 1; const y = Math.random() * W; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + rand(-3, 3), 90, y + rand(-3, 3), W, y + rand(-2, 2)); g.stroke() }
  return c
}
const woodTex = (hex) => cached('wood' + hex, () => srgbTex(woodCanvas(hex)))
function plasterCanvas(wallHex) {
  const W = 256, c = canvas(W), g = c.getContext('2d')
  g.fillStyle = wallHex; g.fillRect(0, 0, W, W)
  for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`; g.fillRect(Math.random() * W, Math.random() * W, 3 + Math.random() * 8, 3 + Math.random() * 8) }
  g.fillStyle = '#4a2e1c'
  g.fillRect(0, 0, W, 14); g.fillRect(0, W - 14, W, 14); g.fillRect(0, 0, 14, W); g.fillRect(W - 14, 0, 14, W); g.fillRect(W / 2 - 6, 0, 12, W)
  g.save(); g.translate(W / 4, W / 2); g.rotate(0.7); g.fillRect(-90, -6, 180, 12); g.restore()
  g.save(); g.translate(3 * W / 4, W / 2); g.rotate(-0.7); g.fillRect(-90, -6, 180, 12); g.restore()
  return c
}
const plasterTex = (hex) => cached('plaster' + hex, () => srgbTex(plasterCanvas(hex)))

// glows and flames (additive sprites)
const glowCache = new Map()
export function glowMaterial(hex, opacity = 0.8) {
  const key = hex + opacity
  let m = glowCache.get(key); if (m) return m
  const c = canvas(64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, rgba(mixHex(hex, '#ffffff', 0.6), 1)); gr.addColorStop(0.35, rgba(hex, 0.55)); gr.addColorStop(1, rgba(hex, 0))
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })
  glowCache.set(key, m); return m
}
let flameMat = null
function getFlameMaterial() {
  if (flameMat) return flameMat
  const c = canvas(64, 128), g = c.getContext('2d')
  const gr = g.createRadialGradient(32, 92, 2, 32, 80, 50)
  gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,210,90,0.95)'); gr.addColorStop(0.6, 'rgba(255,110,30,0.55)'); gr.addColorStop(1, 'rgba(255,60,10,0)')
  g.fillStyle = gr; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(60, 50, 58, 120, 32, 124); g.bezierCurveTo(6, 120, 4, 50, 32, 4); g.fill()
  flameMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  return flameMat
}
function addFlame(parent, x, y, z, s, flames) {
  const f = new THREE.Sprite(getFlameMaterial()); f.position.set(x, y + 0.45 * s, z); f.scale.set(0.55 * s, 1.0 * s, 1); parent.add(f)
  const gl = new THREE.Sprite(glowMaterial('#ff9a3a', 0.55)); gl.position.set(x, y + 0.4 * s, z); gl.scale.set(3.2 * s, 3.2 * s, 1); parent.add(gl)
  flames.push({ f, gl, s, ph: Math.random() * 10 })
}
export function animateFlames(flames, t) {
  for (const q of flames) { const k = 1 + Math.sin(t * 11 + q.ph) * 0.08 + Math.sin(t * 27 + q.ph * 2) * 0.05; q.f.scale.set(0.55 * q.s * (2 - k), 1.0 * q.s * k, 1); q.gl.material.opacity = 0.5 }
}

// ── the floor: flagstones plus big soft patches so it isn't one flat colour ──
export function makeGround(theme) {
  const grp = new THREE.Group()
  const ground = new THREE.Mesh(new THREE.BoxGeometry(WORLD_HALF * 2, 1, WORLD_HALF * 2), new THREE.MeshStandardMaterial({ map: flagstoneTexture(theme.floorColor, theme.accent), roughness: 0.92, metalness: 0 }))
  ground.position.y = -0.5; ground.receiveShadow = true; grp.add(ground)
  const patchGeo = new THREE.CircleGeometry(1, 28); patchGeo.rotateX(-Math.PI / 2)
  const dark = new THREE.MeshBasicMaterial({ map: getSoftDot(), color: '#000000', transparent: true, opacity: 0.45, depthWrite: false })
  const tint = new THREE.MeshBasicMaterial({ map: getSoftDot(), color: mixHex(theme.accent, theme.floorColor, 0.6), transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending })
  for (let i = 0; i < 140; i++) {
    const m = new THREE.Mesh(patchGeo, i % 3 ? dark : tint), r = rand(5, 22)
    m.scale.set(r, 1, r * rand(0.6, 1.2)); m.rotation.y = Math.random() * 6
    m.position.set(rand(-1, 1) * (WORLD_HALF - 10), 0.015 + i * 0.0002, rand(-1, 1) * (WORLD_HALF - 10)); m.renderOrder = 1
    grp.add(m)
  }
  return grp
}

// ── themed scenery, scattered in clusters (instanced, so there can be lots) ──
const SCENE_FLAVOR = (name) => {
  const n = name.toLowerCase()
  return {
    crystals: /crystal|glass|mirror|ember|watcher|serpent/.test(n) ? 1 : 0.15,
    mushrooms: /slime|sunken|beast|goblin|bat/.test(n) ? 1 : 0.15,
    bones: /bone|crypt|ogre|beast|arena|haunted|serpent/.test(n) ? 1 : 0.3,
    trees: /haunted|stampede|beast|goblin|slime|bat/.test(n) ? 1 : 0.25,
    pillars: /vault|champion|crypt|mirror|battlement|watcher|spire|bone|ogre/.test(n) ? 1 : 0.4,
  }
}
export function makeScenery(theme, avoid) {
  const grp = new THREE.Group(), flames = []
  const F = SCENE_FLAVOR(theme.name)
  const stoneHex = mixHex(theme.wallColor, '#8a867e', 0.45)
  const items = { rock: [], pillar: [], cap: [], crystal: [], stem: [], cap2: [], skull: [], bone: [] }
  const clear = (x, z, r = 0) => Math.hypot(x, z) > 18 && avoid.every(a => Math.hypot(x - a.x, z - a.z) > a.r + r)
  const trees = [], braziers = []
  for (let n = 0; n < 1100; n++) {
    const cx = rand(-1, 1) * (WORLD_HALF - 20), cz = rand(-1, 1) * (WORLD_HALF - 20)
    if (!clear(cx, cz, 6)) continue
    const roll = Math.random()
    const scatter = (count, fn) => { for (let i = 0; i < count; i++) { const a = Math.random() * 6.28, d = Math.random() * 6; fn(cx + Math.cos(a) * d, cz + Math.sin(a) * d) } }
    // every cluster gets a few rocks
    scatter(2 + Math.floor(Math.random() * 4), (x, z) => { const s = rand(0.3, 1.4); items.rock.push({ x, y: s * 0.35, z, sx: s * rand(0.8, 1.4), sy: s * rand(0.5, 1), sz: s * rand(0.8, 1.3), ry: Math.random() * 6, rx: Math.random(), c: jitterHex(stoneHex, 0.15) }) })
    if (roll < 0.22 * F.pillars) { const h = rand(1.2, 5.5); items.pillar.push({ x: cx, y: h / 2, z: cz, sx: 1, sy: h, sz: 1, ry: Math.random(), c: jitterHex(stoneHex, 0.08) }); if (h > 4) items.cap.push({ x: cx, y: h + 0.17, z: cz, sx: 1, sy: 1, sz: 1, ry: Math.random(), c: stoneHex }); else scatter(2, (x, z) => items.rock.push({ x, y: 0.25, z, sx: 0.5, sy: 0.4, sz: 0.6, ry: Math.random() * 6, rx: 0, c: stoneHex })) }
    if (Math.random() < 0.35 * F.crystals) scatter(3 + Math.floor(Math.random() * 4), (x, z) => { const s = rand(0.5, 1.6); items.crystal.push({ x, y: s * 0.7, z, sx: s * 0.5, sy: s * 1.6, sz: s * 0.5, ry: Math.random() * 6, rx: rand(-0.35, 0.35), c: jitterHex(theme.accent, 0.12) }) })
    if (Math.random() < 0.35 * F.mushrooms) scatter(3 + Math.floor(Math.random() * 5), (x, z) => { const h = rand(0.3, 1.6), r = h * rand(0.45, 0.8); items.stem.push({ x, y: h / 2, z, sx: h * 0.6, sy: h, sz: h * 0.6, ry: 0, c: '#d8d0bc' }); items.cap2.push({ x, y: h, z, sx: r, sy: r * 0.7, sz: r, ry: 0, c: jitterHex(mixHex(theme.accent, '#ffffff', 0.15), 0.1) }) })
    if (Math.random() < 0.3 * F.bones) scatter(2 + Math.floor(Math.random() * 3), (x, z) => { if (Math.random() < 0.4) items.skull.push({ x, y: 0.2, z, sx: 1, sy: 0.9, sz: 1.1, ry: Math.random() * 6, c: '#e8e0c8' }); else items.bone.push({ x, y: 0.06, z, sx: 1, sy: rand(0.6, 1.3), sz: 1, ry: Math.random() * 6, rz: Math.PI / 2, c: '#ddd4ba' }) })
    if (Math.random() < 0.2 * F.trees && trees.length < 90) trees.push({ x: cx + rand(-3, 3), z: cz + rand(-3, 3), s: rand(0.8, 1.6) })
    if (Math.random() < 0.1 && braziers.length < 60) braziers.push({ x: cx + rand(-2, 2), z: cz + rand(-2, 2) })
  }
  // pebbles and little stones everywhere, so no patch of floor is bare
  for (let i = 0; i < 5000; i++) { const x = rand(-1, 1) * (WORLD_HALF - 5), z = rand(-1, 1) * (WORLD_HALF - 5), s = rand(0.07, 0.28); if (Math.hypot(x, z) < 6 || avoid.some(q => q.r >= 30 && Math.hypot(x - q.x, z - q.z) < q.r)) continue; items.rock.push({ x, y: s * 0.3, z, sx: s * rand(0.8, 1.5), sy: s * 0.6, sz: s, ry: Math.random() * 6, rx: 0, c: jitterHex(stoneHex, 0.2) }) }
  for (let i = 0; i < 600; i++) { const x = rand(-1, 1) * (WORLD_HALF - 5), z = rand(-1, 1) * (WORLD_HALF - 5); if (!clear(x, z)) continue; const s = rand(0.35, 0.9); items.rock.push({ x, y: s * 0.3, z, sx: s * rand(0.9, 1.5), sy: s * rand(0.5, 0.9), sz: s, ry: Math.random() * 6, rx: Math.random(), c: jitterHex(stoneHex, 0.15) }) }
  const dummy = new THREE.Object3D(), col = new THREE.Color()
  const inst = (geo, mat, list) => {
    if (!list.length) return
    const m = new THREE.InstancedMesh(geo, mat, list.length)
    list.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0); dummy.scale.set(it.sx, it.sy, it.sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col.set(it.c)) })
    m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); grp.add(m)
  }
  const stone = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true })
  inst(new THREE.DodecahedronGeometry(1, 0), stone, items.rock)
  inst(new THREE.CylinderGeometry(0.55, 0.65, 1, 10), new THREE.MeshStandardMaterial({ roughness: 0.9, map: brickTexture(stoneHex, 1, 2) }), items.pillar)
  inst(new THREE.BoxGeometry(1.6, 0.35, 1.6), stone, items.cap)
  inst(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.1, flatShading: true, emissive: theme.accent, emissiveIntensity: 0.55, transparent: true, opacity: 0.92 }), items.crystal)
  inst(new THREE.CylinderGeometry(0.1, 0.16, 1, 7), new THREE.MeshStandardMaterial({ roughness: 0.8 }), items.stem)
  inst(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: theme.accent, emissiveIntensity: 0.35 }), items.cap2)
  inst(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.7 }), items.skull)
  inst(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 6), new THREE.MeshStandardMaterial({ roughness: 0.7 }), items.bone)
  // glow over the crystal and mushroom patches
  for (const it of items.crystal) if (Math.random() < 0.3) { const s = new THREE.Sprite(glowMaterial(theme.accent, 0.35)); s.position.set(it.x, it.y + 0.4, it.z); s.scale.set(4, 4, 1); grp.add(s) }
  for (const it of items.cap2) if (Math.random() < 0.2) { const s = new THREE.Sprite(glowMaterial(theme.accent, 0.3)); s.position.set(it.x, it.y, it.z); s.scale.set(2.6, 2.6, 1); grp.add(s) }
  // gnarled dead trees
  const bark = new THREE.MeshStandardMaterial({ color: mixHex('#3a2a20', theme.wallColor, 0.3), roughness: 1, flatShading: true })
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.32, 1, 6), branchGeo = new THREE.CylinderGeometry(0.04, 0.12, 1, 5)
  for (const tr of trees) {
    const g = new THREE.Group(), h = 3.6 * tr.s
    const trunk = new THREE.Mesh(trunkGeo, bark); trunk.scale.set(tr.s, h, tr.s); trunk.position.y = h / 2; trunk.rotation.z = rand(-0.12, 0.12); g.add(trunk)
    for (let b = 0; b < 4; b++) { const br = new THREE.Mesh(branchGeo, bark), len = rand(1, 2) * tr.s; br.scale.set(tr.s, len, tr.s); const a = Math.random() * 6.28, y = h * rand(0.5, 0.95), tilt = rand(0.6, 1.1); br.position.set(Math.cos(a) * Math.sin(tilt) * len / 2, y + Math.cos(tilt) * len / 2, Math.sin(a) * Math.sin(tilt) * len / 2); br.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt); g.add(br) }
    // bake the trunk + branches into one mesh (one draw call per tree)
    g.updateMatrixWorld(true)
    const parts = g.children.map(m => m.geometry.clone().applyMatrix4(m.matrix))
    const tree = new THREE.Mesh(mergeGeometries(parts), bark); tree.castShadow = true
    tree.position.set(tr.x, 0, tr.z); tree.rotation.y = Math.random() * 6; grp.add(tree)
  }
  // braziers: iron bowls with a fire in them
  const iron = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6, metalness: 0.5 })
  const postGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.4, 6), bowlGeo = new THREE.CylinderGeometry(0.45, 0.22, 0.35, 10, 1, true)
  for (const b of braziers) {
    const post = new THREE.Mesh(postGeo, iron); post.position.set(b.x, 0.7, b.z); post.castShadow = true; grp.add(post)
    const bowl = new THREE.Mesh(bowlGeo, iron); bowl.position.set(b.x, 1.5, b.z); bowl.material.side = THREE.DoubleSide; grp.add(bowl)
    addFlame(grp, b.x, 1.5, b.z, 1, flames)
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4, 20), new THREE.MeshBasicMaterial({ map: getSoftDot(), color: '#ff8a30', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.set(b.x, 0.03, b.z); grp.add(pool)
  }
  return { group: grp, flames }
}

// ── a mini dungeon: brick walls with battlements and torches on top ──
export function buildMiniDungeon3D(dungeon, theme, flames) {
  const grp = new THREE.Group(), H = MINI_DUNGEON_WALL_HEIGHT
  const brickHex = mixHex(theme.wallColor, '#7a7064', 0.35)
  const cren = []
  for (const r of dungeon.walls) {
    const len = Math.max(r.w, r.d)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(r.w, H, r.d), new THREE.MeshStandardMaterial({ map: brickTexture(brickHex, len / 3, H / 3), roughness: 0.9 }))
    wall.position.set(r.x, H / 2, r.z); wall.castShadow = wall.receiveShadow = true; grp.add(wall)
    const along = r.w > r.d, n = Math.floor(len / 1.6)
    for (let i = 0; i < n; i++) { const o = -len / 2 + 0.8 + i * (len / n); cren.push(along ? [r.x + o, r.z] : [r.x, r.z + o]) }
    for (const end of [-1, 1]) { const ex = along ? r.x + end * (r.w / 2 - 0.4) : r.x, ez = along ? r.z : r.z + end * (r.d / 2 - 0.4); addFlame(grp, ex, H + 0.1, ez, 0.8, flames) }
  }
  const t = Math.min(...dungeon.walls.map(r => Math.min(r.w, r.d)))
  const cm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: brickHex, roughness: 0.9 }), cren.length)
  const dummy = new THREE.Object3D()
  cren.forEach(([x, z], i) => { dummy.position.set(x, H + 0.3, z); dummy.scale.set(t / 0.8 * 0.9, 1, t / 0.8 * 0.9); dummy.updateMatrix(); cm.setMatrixAt(i, dummy.matrix) })
  cm.castShadow = true; cm.computeBoundingSphere(); grp.add(cm)
  // the inside floor is darker, older stone
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: getSoftDot(), color: '#000000', transparent: true, opacity: 0.5, depthWrite: false }))
  inner.rotation.x = -Math.PI / 2; inner.scale.set(26, 26, 1); inner.position.set(dungeon.x, 0.04, dungeon.z); grp.add(inner)
  const torch = new THREE.PointLight(theme.accent, 30, 24, 1.5); torch.position.set(dungeon.x, H * 0.85, dungeon.z); grp.add(torch)
  return grp
}

// ── the village: timber-framed houses with glowing windows, gable roofs, lanterns ──
export function buildVillage3D(village, theme, flames) {
  const grp = new THREE.Group()
  const layout = [
    { dx: -8, dz: -6, w: 4.5, d: 4.5, h: 3.2 },
    { dx: 7, dz: -4, w: 4, d: 4, h: 2.8 },
    { dx: -2, dz: 8, w: 5, d: 4, h: 3.4 },
    { dx: 8, dz: 6, w: 3.6, d: 3.6, h: 2.6 },
  ]
  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex('#d8c49a'), roughness: 0.9 })
  const roofMat = new THREE.MeshStandardMaterial({ map: woodTex(mixHex(theme.accent, '#5a2a1a', 0.55)), roughness: 0.8 })
  const doorMat = new THREE.MeshStandardMaterial({ map: woodTex('#5a3a22'), roughness: 0.8 })
  const winMat = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: 1.4 })
  const stone = new THREE.MeshStandardMaterial({ color: '#6a6460', roughness: 1, flatShading: true })
  for (const h of layout) {
    const hx = village.x + h.dx, hz = village.z + h.dz, house = new THREE.Group()
    const face = Math.atan2(-h.dx, -h.dz) // the door faces the village square
    const body = new THREE.Mesh(new THREE.BoxGeometry(h.w, h.h, h.d), wallMat); body.position.y = h.h / 2; house.add(body)
    const base = new THREE.Mesh(new THREE.BoxGeometry(h.w + 0.3, 0.5, h.d + 0.3), stone); base.position.y = 0.25; house.add(base)
    const tri = new THREE.Shape(); tri.moveTo(-h.w / 2 - 0.5, 0); tri.lineTo(h.w / 2 + 0.5, 0); tri.lineTo(0, 2); tri.closePath()
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: h.d + 0.8, bevelEnabled: false }), roofMat); roof.position.set(0, h.h, -(h.d + 0.8) / 2); house.add(roof)
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.6, 0.6), stone); chim.position.set(h.w * 0.25, h.h + 1.4, -h.d * 0.2); house.add(chim)
    const door = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 0.12), doorMat); door.position.set(0, 0.9 + 0.25, h.d / 2 + 0.05); house.add(door)
    for (const wx of [-h.w * 0.3, h.w * 0.3]) { const win = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.08), winMat); win.position.set(wx, h.h * 0.62, h.d / 2 + 0.04); house.add(win) }
    const glow = new THREE.Sprite(glowMaterial('#ffb347', 0.35)); glow.position.set(0, h.h * 0.6, h.d / 2 + 0.6); glow.scale.set(5, 3, 1); house.add(glow)
    house.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
    house.position.set(hx, 0, hz); house.rotation.y = face; grp.add(house)
  }
  // lantern posts around the square
  const post = new THREE.MeshStandardMaterial({ map: woodTex('#4a3020') })
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, x = village.x + Math.cos(a) * 5, z = village.z + Math.sin(a) * 5
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 2.6, 6), post); p.position.set(x, 1.3, z); p.castShadow = true; grp.add(p)
    addFlame(grp, x, 2.6, z, 0.6, flames)
  }
  const lantern = new THREE.PointLight('#ffd68a', 45, 34, 1.4); lantern.position.set(village.x, 5, village.z); grp.add(lantern)
  return grp
}

// ── the staircase down: stone steps, side walls and an archway ──
export function buildStaircase3D(pos, theme, flames) {
  const grp = new THREE.Group()
  const stoneHex = mixHex(theme.wallColor, '#8a867e', 0.4)
  const stepMat = new THREE.MeshStandardMaterial({ map: brickTexture(stoneHex, 1, 0.5), roughness: 0.9 })
  const stepCount = 8
  for (let i = 0; i < stepCount; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 1.7), stepMat); s.position.set(0, -i * 0.45, -i * 1.5); s.receiveShadow = true; grp.add(s) }
  const pit = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), new THREE.MeshBasicMaterial({ color: 0x050505 })); pit.rotation.x = -Math.PI / 2; pit.position.set(0, 0.03, -(stepCount - 1) * 1.5); grp.add(pit)
  const wallMat = new THREE.MeshStandardMaterial({ map: brickTexture(stoneHex, 4, 0.6), roughness: 0.9 })
  for (const sx of [-2.1, 2.1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.3, 12.5), wallMat); w.position.set(sx, 0.4, -5.2); w.castShadow = w.receiveShadow = true; grp.add(w) }
  const pillarMat = new THREE.MeshStandardMaterial({ map: brickTexture(stoneHex, 1, 3), roughness: 0.9 })
  for (const sx of [-2.2, 2.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 5, 1), pillarMat); p.position.set(sx, 2.5, 0.6); p.castShadow = true; grp.add(p); addFlame(grp, sx, 5.05, 0.6, 0.9, flames) }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 1.2), pillarMat); lintel.position.set(0, 5.2, 0.6); lintel.castShadow = true; grp.add(lintel)
  const torch = new THREE.PointLight(theme.accent, 60, 40, 1.4); torch.position.set(0, 2.2, -2); grp.add(torch)
  const beacon = new THREE.Sprite(glowMaterial(theme.accent, 0.85)); beacon.scale.set(3.5, 18, 1); beacon.position.set(0, 9, -2); grp.add(beacon)
  grp.position.set(pos.x, 0, pos.z)
  return grp
}

// ── treasure chests: real 3D boxes, with a painted emblem for what's inside ──
const TIER_WOOD = { bronze: '#7a4a28', silver: '#4e4a52', gold: '#7a2a1e', legendary: '#3a2418', platinum: '#d8dde6', mythic: '#3a1650' }
function drawEmblem(g, theme, S) {
  const c = S / 2
  g.lineJoin = 'round'; g.lineCap = 'round'
  const ink = (w = S * 0.05) => { g.strokeStyle = '#1a1008'; g.lineWidth = w; g.stroke() }
  if (theme === 'weapon') { // a sword
    g.save(); g.translate(c, c); g.rotate(-Math.PI / 4)
    g.beginPath(); g.moveTo(0, -S * 0.36); g.lineTo(S * 0.06, -S * 0.26); g.lineTo(S * 0.06, S * 0.1); g.lineTo(-S * 0.06, S * 0.1); g.lineTo(-S * 0.06, -S * 0.26); g.closePath(); g.fillStyle = '#e8eef5'; g.fill(); ink()
    g.beginPath(); g.roundRect(-S * 0.18, S * 0.1, S * 0.36, S * 0.07, 4); g.fillStyle = '#ffd34d'; g.fill(); ink()
    g.beginPath(); g.roundRect(-S * 0.035, S * 0.17, S * 0.07, S * 0.15, 3); g.fillStyle = '#7a4a28'; g.fill(); ink()
    g.beginPath(); g.arc(0, S * 0.35, S * 0.05, 0, 7); g.fillStyle = '#ffd34d'; g.fill(); ink(); g.restore()
  } else if (theme === 'armor') { // a shield
    g.beginPath(); g.moveTo(c, S * 0.14); g.lineTo(S * 0.8, S * 0.24); g.quadraticCurveTo(S * 0.8, S * 0.68, c, S * 0.88); g.quadraticCurveTo(S * 0.2, S * 0.68, S * 0.2, S * 0.24); g.closePath(); g.fillStyle = '#4a7ad8'; g.fill(); ink()
    g.beginPath(); g.moveTo(c, S * 0.2); g.lineTo(c, S * 0.8); g.moveTo(S * 0.27, S * 0.42); g.lineTo(S * 0.73, S * 0.42); g.strokeStyle = '#ffd34d'; g.lineWidth = S * 0.07; g.stroke()
  } else if (theme === 'magic') { // a rolled scroll with a star
    g.beginPath(); g.roundRect(S * 0.24, S * 0.22, S * 0.52, S * 0.56, 6); g.fillStyle = '#f2e2b8'; g.fill(); ink()
    for (const y of [0.22, 0.78]) { g.beginPath(); g.roundRect(S * 0.18, S * (y - 0.05), S * 0.64, S * 0.1, S * 0.05); g.fillStyle = '#d8c08a'; g.fill(); ink() }
    g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? S * 0.06 : S * 0.15, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) } g.closePath(); g.fillStyle = '#b06bff'; g.fill(); ink(S * 0.035)
  } else if (theme === 'ranged') { // a bow and arrow
    g.beginPath(); g.moveTo(S * 0.3, S * 0.14); g.quadraticCurveTo(S * 0.86, c, S * 0.3, S * 0.86); g.strokeStyle = '#1a1008'; g.lineWidth = S * 0.11; g.stroke(); g.strokeStyle = '#a0682e'; g.lineWidth = S * 0.06; g.stroke()
    g.beginPath(); g.moveTo(S * 0.3, S * 0.14); g.lineTo(S * 0.3, S * 0.86); g.strokeStyle = '#f2ece0'; g.lineWidth = S * 0.02; g.stroke()
    g.beginPath(); g.moveTo(S * 0.18, c); g.lineTo(S * 0.78, c); g.strokeStyle = '#1a1008'; g.lineWidth = S * 0.06; g.stroke(); g.strokeStyle = '#e8e0d0'; g.lineWidth = S * 0.03; g.stroke()
    g.beginPath(); g.moveTo(S * 0.86, c); g.lineTo(S * 0.74, c - S * 0.07); g.lineTo(S * 0.74, c + S * 0.07); g.closePath(); g.fillStyle = '#c8d0dc'; g.fill(); ink(S * 0.03)
  } else if (theme === 'boss') { // a crown
    g.beginPath(); g.moveTo(S * 0.18, S * 0.72); g.lineTo(S * 0.18, S * 0.32); g.lineTo(S * 0.34, S * 0.5); g.lineTo(c, S * 0.22); g.lineTo(S * 0.66, S * 0.5); g.lineTo(S * 0.82, S * 0.32); g.lineTo(S * 0.82, S * 0.72); g.closePath(); g.fillStyle = '#ffd34d'; g.fill(); ink()
    for (const [x, col] of [[0.34, '#ff4466'], [0.5, '#44aaff'], [0.66, '#44dd88']]) { g.beginPath(); g.arc(S * x, S * 0.62, S * 0.05, 0, 7); g.fillStyle = col; g.fill(); ink(S * 0.02) }
  } else { // treasure: a heap of coins and a gem
    for (const [x, y] of [[0.36, 0.66], [0.6, 0.68], [0.48, 0.56], [0.3, 0.5], [0.66, 0.52]]) { g.beginPath(); g.ellipse(S * x, S * y, S * 0.13, S * 0.08, 0, 0, 7); g.fillStyle = '#ffd34d'; g.fill(); ink(S * 0.03) }
    g.beginPath(); g.moveTo(c, S * 0.16); g.lineTo(S * 0.66, S * 0.32); g.lineTo(c, S * 0.48); g.lineTo(S * 0.34, S * 0.32); g.closePath(); g.fillStyle = '#5cd6ff'; g.fill(); ink(S * 0.035)
  }
}
function emblemTexture(themeId, tierColor) {
  return cached('emb' + themeId + tierColor, () => {
    const S = 128, cv = canvas(S), g = cv.getContext('2d')
    g.beginPath(); g.arc(S / 2, S / 2, S * 0.47, 0, 7); g.fillStyle = '#1c120a'; g.fill()
    g.lineWidth = S * 0.06; g.strokeStyle = tierColor; g.stroke()
    drawEmblem(g, themeId, S)
    return srgbTex(cv)
  })
}
export function buildChest3D(c, themeId, tier, tierIdx) {
  const grp = new THREE.Group(), box = new THREE.Group()
  const W = 1.25, D = 0.85, H = 0.6, R = D / 2
  const wood = new THREE.MeshStandardMaterial({ map: woodTex(TIER_WOOD[tier.id] || '#7a4a28'), roughness: 0.8 })
  const metal = new THREE.MeshStandardMaterial({ color: tier.color, roughness: 0.32, metalness: 0.55, emissive: tier.color, emissiveIntensity: tierIdx >= 3 ? 0.35 : 0.12 })
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wood); body.position.y = H / 2; box.add(body)
  const lidGeo = new THREE.CylinderGeometry(R, R, W, 18, 1, false, 0, Math.PI); lidGeo.rotateZ(Math.PI / 2)
  const lid = new THREE.Mesh(lidGeo, wood); lid.position.y = H; box.add(lid)
  const bandGeo = new THREE.CylinderGeometry(R + 0.025, R + 0.025, 0.11, 18, 1, false, 0, Math.PI); bandGeo.rotateZ(Math.PI / 2)
  for (const bx of [-W * 0.33, W * 0.33]) {
    const vb = new THREE.Mesh(new THREE.BoxGeometry(0.11, H + 0.02, D + 0.05), metal); vb.position.set(bx, H / 2, 0); box.add(vb)
    const lb = new THREE.Mesh(bandGeo, metal); lb.position.set(bx, H, 0); box.add(lb)
  }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 0.08, D + 0.05), metal); rim.position.y = H; box.add(rim)
  const foot = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.08, D + 0.06), metal); foot.position.y = 0.04; box.add(foot)
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.08), metal); lock.position.set(0, H - 0.02, D / 2 + 0.05); box.add(lock)
  const hole = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.02), new THREE.MeshBasicMaterial({ color: 0x000000 })); hole.position.set(0, H - 0.04, D / 2 + 0.095); box.add(hole)
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: emblemTexture(themeId, tier.color), transparent: true })); emb.position.set(0, H * 0.42, D / 2 + 0.006); box.add(emb)
  box.traverse(o => { if (o.isMesh && o !== emb && o !== hole) { o.castShadow = true; o.receiveShadow = true } })
  box.rotation.y = rand(-0.6, 0.6)
  grp.add(box)
  // the emblem again, floating above the chest, so you can tell what it is from far away
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: emblemTexture(themeId, tier.color), transparent: true, depthWrite: false })); sign.scale.set(0.7, 0.7, 1); sign.position.y = 1.75; grp.add(sign)
  let glow = null
  if (tierIdx >= 1 || themeId === 'boss') { glow = new THREE.Sprite(glowMaterial(tier.color, 0.7).clone()); glow.scale.set(3 + tierIdx * 0.4, 3 + tierIdx * 0.4, 1); glow.position.y = 0.6; grp.add(glow) }
  if (themeId === 'boss') grp.scale.setScalar(1.4)
  grp.userData.glow = glow; grp.userData.sign = sign; grp.userData.phase = Math.random() * 6
  grp.position.set(c.x, 0, c.z)
  return grp
}
export function animateChest(grp, t) {
  const ph = grp.userData.phase
  grp.userData.sign.position.y = 1.75 + Math.sin(t * 2 + ph) * 0.12
  if (grp.userData.glow) grp.userData.glow.material.opacity = 0.45 + Math.sin(t * 3 + ph) * 0.2
}
