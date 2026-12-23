// ── Things on the track that wreck, slow or help you ──
// oil, spikes, web, shell (with target marker), pillar, boulder, lava, lightning, gate
import * as THREE from 'three'
import { T, roadY } from './track.js'
import { gapS } from './ai.js'
import * as TX from './textures.js'

function qTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = 'bold 54px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 32, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
function padTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgba(20,120,255,0.55)'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#bff3ff'; for (const y of [10, 70]) { g.beginPath(); g.moveTo(8, y + 40); g.lineTo(32, y); g.lineTo(56, y + 40); g.lineTo(56, y + 52); g.lineTo(32, y + 16); g.lineTo(8, y + 52); g.fill() } const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t }
const sIdx = s => Math.floor((((s % T.length) + T.length) % T.length) / T.ds) % T.N
const worldAt = (s, d, y = 0) => { const i = sIdx(s); return new THREE.Vector3(T.X[i] + T.LX[i] * d, roadY(i, d) + y, T.Z[i] + T.LZ[i] * d) }

export function createHazards(scene, fx) {
  const list = []
  const tex = { web: TX.webTexture(), ring: TX.ringTexture(), lava: TX.lavaTexture(), glow: TX.glowTexture('255,210,120', 0.4) }
  const M = {
    oil: new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }),
    spike: new THREE.MeshStandardMaterial({ color: 0xd0d0d0, metalness: 1, roughness: 0.25 }),
    web: new THREE.MeshBasicMaterial({ map: tex.web, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }),
    ring: new THREE.MeshBasicMaterial({ map: tex.ring, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }),
    shell: new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xff4400, emissiveIntensity: 1.5 }),
    pillar: new THREE.MeshStandardMaterial({ color: 0xa8977a, roughness: 0.95 }),
    boulder: new THREE.MeshStandardMaterial({ color: 0x8a7d68, roughness: 1, flatShading: true }),
    lava: new THREE.MeshStandardMaterial({ map: tex.lava, emissive: 0xff5a10, emissiveMap: tex.lava, emissiveIntensity: 2.2, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }),
    bolt: new THREE.MeshBasicMaterial({ color: 0xcfe8ff, toneMapped: false }),
    gateN: new THREE.MeshBasicMaterial({ color: 0x29c4ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false }),
    gateS: new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false }),
    stomp: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }),
    item: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x6a3aff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85, roughness: 0.2 }),
    mine: new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.3 }),
    mineLight: new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false }),
    pad: new THREE.MeshBasicMaterial({ color: 0x29c4ff, transparent: true, opacity: 0.85, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }),
    can: new THREE.MeshStandardMaterial({ color: 0x29c4ff, emissive: 0x1677ff, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3 }),
  }
  const boulderGeo = new THREE.IcosahedronGeometry(2.2, 1)
  const flat = (w, l, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; return m }
  const place = (h) => {
    const i = sIdx(h.s); const p = worldAt(h.s, h.d, h.y || 0.02)
    h.mesh.position.copy(p)
    if (h.flat) { h.mesh.rotation.y = T.head[i] }
    else h.mesh.rotation.y = T.head[i]
  }

  function add(type, o) {
    const h = { type, s: ((o.s % T.length) + T.length) % T.length, d: o.d ?? 0, r: o.r ?? 2, t: 0, ttl: o.ttl ?? 30, solid: false, ...o }
    if (type === 'oil') { h.mesh = flat(h.r * 2, h.r * 2.4, M.oil); h.flat = true }
    if (type === 'web') { h.mesh = flat(h.r * 2, h.r * 2, M.web); h.flat = true }
    if (type === 'lava') { h.mesh = flat(h.w ?? 8, 3.2, M.lava); h.flat = true; h.r = (h.w ?? 8) / 2 }
    if (type === 'spikes') {
      h.mesh = new THREE.Group(); h.r = 2.6
      const cone = new THREE.ConeGeometry(0.09, 0.28, 6)
      for (let k = 0; k < 18; k++) { const c = new THREE.Mesh(cone, M.spike); c.position.set((k - 8.5) * 0.3, 0.14, (k % 2) * 0.25); h.mesh.add(c) }
    }
    if (type === 'shell') {
      h.mesh = new THREE.Mesh(new THREE.SphereGeometry(h.web ? 0.6 : 0.35, 12, 8), h.web ? M.web : M.shell)
      h.marker = flat(9, 9, M.ring); scene.add(h.marker)
      h.marker.position.copy(worldAt(h.s, h.d, 0.05)); h.marker.rotation.y = T.head[sIdx(h.s)]
      h.from = o.from.clone(); h.ttl = h.flight
    }
    if (type === 'pillar') {
      h.mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 9, 10), M.pillar); h.r = 1.5; h.y = -9; h.solid = true; h.mesh.castShadow = true
    }
    if (type === 'boulder') { h.mesh = new THREE.Mesh(boulderGeo, M.boulder); h.r = 2.2; h.y = 2.0; h.solid = true; h.mesh.castShadow = true; h.d = (h.dir > 0 ? -1 : 1) * (T.WD + 3); h.ttl = 9 }
    if (type === 'lightning') {
      h.marker = flat(10, 10, M.ring); scene.add(h.marker)
      h.marker.position.copy(worldAt(h.s, h.d, 0.05)); h.ttl = 1.6
      h.mesh = new THREE.Group()
    }
    if (type === 'stomp') { h.mesh = flat(9, 9, M.stomp); h.flat = true; h.r = 4.5; h.mesh.material = M.stomp.clone() }
    if (type === 'item') {
      h.mesh = new THREE.Group(); h.r = 1.6; h.y = 1.1
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), M.item); h.mesh.add(b); h.box = b
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: tex.q || (tex.q = qTex()), transparent: true, toneMapped: false, side: THREE.DoubleSide })); b.add(q); q.position.z = 0.66
      const q2 = q.clone(); q2.position.z = -0.66; b.add(q2)
    }
    if (type === 'mine') { h.mesh = new THREE.Group(); h.r = 1.2; h.mesh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.25, 14), M.mine)); const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), M.mineLight); l.position.y = 0.18; h.mesh.add(l); h.light = l }
    if (type === 'pad') { h.mesh = flat(T.RH * 0.9, 5, M.pad); h.flat = true; h.r = T.RH * 0.45; h.mesh.material = new THREE.MeshBasicMaterial({ map: tex.pad || (tex.pad = padTex()), transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }) }
    if (type === 'can') { h.mesh = new THREE.Group(); h.r = 1.4; h.y = 0.9; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 14), M.can); h.mesh.add(c) }
    if (type === 'gate') {
      h.mesh = new THREE.Mesh(new THREE.TorusGeometry(T.RH * 0.7, 0.35, 10, 40), h.gift === 'shield' ? M.gateS : M.gateN)
      h.y = T.RH * 0.7 - 0.5; h.r = T.RH * 0.7
    }
    place(h)
    scene.add(h.mesh)
    list.push(h)
    return h
  }

  function remove(h) {
    scene.remove(h.mesh); if (h.marker) scene.remove(h.marker)
    h.dead = true
  }

  // apply effects to the player (car.js object) and AIs
  function update(dt, cars, onHit) {
    for (const h of list) {
      if (h.dead) continue
      h.t += dt
      if (h.t > h.ttl && h.type !== 'shell' && h.type !== 'lightning') { remove(h); continue }
      // animations
      if (h.type === 'pillar') { h.y = Math.min(0, -9 + h.t * 8); if (h.t > h.ttl - 1.2) h.y = -9 + (h.ttl - h.t) * 7.5; place(h); h.mesh.position.y += 4.5 }
      if (h.type === 'boulder') {
        h.d += (h.dir || 1) * dt * 7.5
        const i = sIdx(h.s); h.mesh.position.copy(worldAt(h.s, h.d, 2.0)); h.mesh.rotation.x += dt * 3.4 * (h.dir || 1)
        h.mesh.rotation.y = T.head[i]
        if (Math.abs(h.d) > T.WD + 4) { remove(h); continue }
      }
      if (h.type === 'gate') { h.mesh.rotation.z += dt * 1.5; h.mesh.material.opacity = 0.6 + Math.sin(h.t * 6) * 0.25 }
      if (h.type === 'item' || h.type === 'can') { h.cool = Math.max(0, (h.cool || 0) - dt); h.mesh.visible = h.cool <= 0; h.mesh.rotation.y += dt * 2; h.mesh.position.y = worldAt(h.s, h.d).y + 1.1 + Math.sin(h.t * 3) * 0.2; if (h.cool > 0) continue }
      if (h.type === 'mine') h.light.visible = Math.floor(h.t * 3) % 2 === 0
      if (h.type === 'pad') { const m = h.mesh.material; if (m.map) m.map.offset.y = -h.t * 1.5 }
      if (h.type === 'stomp') {
        const f = Math.min(1, h.t / 1.3); h.mesh.scale.setScalar(0.3 + f * 0.7); h.mesh.material.opacity = 0.25 + f * 0.5
        if (h.t > 1.3 && !h.struck) { h.struck = true; const p = worldAt(h.s, h.d); fx.explode(p, 0.6); hitArea(h, 4.8, cars, onHit, 'stomp') }
        if (h.t > h.ttl) remove(h)
        continue
      }
      if (h.type === 'lava') M.lava.emissiveIntensity = 1.8 + Math.sin(h.t * 5) * 0.6
      if (h.type === 'shell') {
        const f = Math.min(1, h.t / h.flight), target = worldAt(h.s, h.d, 0.2)
        h.mesh.position.lerpVectors(h.from, target, f); h.mesh.position.y += Math.sin(f * Math.PI) * 18
        h.marker.material.opacity = 0.5 + Math.sin(h.t * 20) * 0.5
        if (f >= 1) {
          if (h.web) { add('web', { s: h.s, d: h.d, r: 3.2, ttl: 18 }); fx.splat?.(target); hitArea(h, 4, cars, onHit, 'web') }
          else { fx.explode(target, 1); hitArea(h, 5.5, cars, onHit, 'shell') }
          remove(h)
        }
        continue
      }
      if (h.type === 'lightning') {
        h.marker.material.opacity = 0.4 + Math.sin(h.t * 25) * 0.4
        if (h.t > 1.1 && !h.struck) { h.struck = true; const p = worldAt(h.s, h.d); fx.bolt(p); hitArea(h, 5, cars, onHit, 'lightning') }
        if (h.t > h.ttl) remove(h)
        continue
      }
      // contact checks
      for (const c of cars) {
        if (c.crash || c.ghostT > 0 || c.out) continue
        const g = gapS(c.s, h.s), dd = (c.d ?? 0) - h.d
        const round = h.type === 'pillar' || h.type === 'boulder' || h.type === 'oil' || h.type === 'web' || h.type === 'item' || h.type === 'mine' || h.type === 'can'
        const along = h.type === 'lava' ? 1.8 : h.type === 'spikes' ? 0.9 : 2.5
        const hitNow = round ? Math.hypot(g, dd) < h.r + 1.0 : Math.abs(g) < along && Math.abs(dd) < h.r + 0.9
        if (!hitNow) continue
        if (h.type === 'pillar' && h.y < -3) continue
        if (c.y > roadY(c.idx, c.d) + 1.4 && h.type !== 'gate' && h.type !== 'pillar') continue // flew over it
        onHit(c, h)
        if (h.type === 'gate' && c.human) remove(h)
        if (h.type === 'item' || h.type === 'can') { h.cool = h.type === 'can' ? 12 : 5 }
        if (h.type === 'mine') remove(h)
        if (h.type === 'spikes' && c.human) h.ttl = Math.min(h.ttl, h.t + 0.5)
      }
    }
    for (let k = list.length - 1; k >= 0; k--) if (list[k].dead) list.splice(k, 1)
  }
  function hitArea(h, rad, cars, onHit, type) {
    const p = worldAt(h.s, h.d)
    for (const c of cars) {
      if (c.crash || c.ghostT > 0 || c.out) continue
      if (Math.hypot(c.x - p.x, c.z - p.z) < rad) onHit(c, { ...h, type })
    }
  }
  function clear() { for (const h of list) remove(h); list.length = 0 }
  return { list, add, update, clear, worldAt }
}
