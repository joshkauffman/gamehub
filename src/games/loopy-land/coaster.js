// ── Loopy Land: coaster meshes, the train, physics and ratings ──
import * as THREE from 'three'
import { STEP } from './pieces.js'

const G = 18 // game gravity: stronger than real life, so drops are FAST
const V3 = THREE.Vector3

// rails, crossties and supports, built from the track points
export function makeTrackMesh(track, colors = {}, boosts = []) {
  const boosted = new Set(boosts)
  const pts = track.pts, n = pts.length
  const railC = new THREE.Color(colors.rail || '#ff3a6a'), tieC = new THREE.Color(colors.tie || '#ffffff'), supC = new THREE.Color(colors.support || '#ffd84a')
  const group = new THREE.Group()
  // rails: two tubes, plus a spine under the middle
  const pos = [], nor = [], col = [], idx = []
  const tube = (offR, offU, rad, color) => {
    const base = pos.length / 3, SEG = 6
    for (let i = 0; i <= n; i++) {
      const a = pts[i % n]
      const c = a.p.clone().addScaledVector(a.right, offR).addScaledVector(a.up, offU)
      for (let k = 0; k < SEG; k++) { const ang = k / SEG * Math.PI * 2, d = a.right.clone().multiplyScalar(Math.cos(ang)).addScaledVector(a.up, Math.sin(ang)); pos.push(c.x + d.x * rad, c.y + d.y * rad, c.z + d.z * rad); nor.push(d.x, d.y, d.z); col.push(color.r, color.g, color.b) }
      // join to the point before (but not across a gap or a portal)
      const prev = i > 0 ? pts[(i - 1) % n] : null
      if (prev && !prev.flags.gap && !prev.flags.portalAt && !a.flags.gap) for (let k = 0; k < SEG; k++) { const a0 = base + (i - 1) * SEG + k, a1 = base + (i - 1) * SEG + (k + 1) % SEG, b0 = a0 + SEG, b1 = a1 + SEG; idx.push(a0, b0, a1, a1, b0, b1) }
    }
  }
  tube(0.55, 0, 0.11, railC); tube(-0.55, 0, 0.11, railC); tube(0, -0.35, 0.16, railC.clone().multiplyScalar(0.7))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
  const rails = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4 })); rails.castShadow = true; group.add(rails)
  // crossties
  const ties = pts.filter((p, i) => i % 2 === 0 && !p.flags.gap && !p.flags.portalAt)
  const tieM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: tieC, roughness: 0.5 }), ties.length)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), rot = new THREE.Matrix4()
  ties.forEach((p, i) => { rot.makeBasis(p.right, p.up, p.fwd); q.setFromRotationMatrix(rot); m4.compose(p.p.clone().addScaledVector(p.up, -0.12), q, new V3(1, 1, 1)); tieM.setMatrixAt(i, m4) })
  group.add(tieM)
  // chain lifts, boosters and brakes get a colored strip
  const special = pts.filter(p => p.flags.chain || p.flags.boost || p.flags.brake || boosted.has(p.flags.piece))
  if (special.length) {
    const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.08, 0.5), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.3 }), special.length)
    special.forEach((p, i) => { rot.makeBasis(p.right, p.up, p.fwd); q.setFromRotationMatrix(rot); m4.compose(p.p.clone().addScaledVector(p.up, 0.02), q, new V3(1, 1, 1)); sm.setMatrixAt(i, m4); sm.setColorAt(i, new THREE.Color(p.flags.chain ? '#3a3a4a' : p.flags.boost || boosted.has(p.flags.piece) ? '#3affea' : '#ff5a3a')) })
    group.add(sm)
  }
  // supports: posts down to the ground every few meters
  const sup = []
  for (let i = 0; i < n; i += 8) { const p = pts[i]; if (p.flags.gap || p.flags.station) continue; const under = p.p.clone().addScaledVector(p.up, -0.5); if (p.up.y < -0.2) under.copy(p.p).addScaledVector(p.up, 0.6); if (under.y > 0.6) sup.push(under) }
  if (sup.length) {
    const sg = new THREE.CylinderGeometry(0.14, 0.2, 1, 6); sg.translate(0, 0.5, 0)
    const sm = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: supC, roughness: 0.5, metalness: 0.3 }), sup.length)
    sup.forEach((u, i) => { m4.compose(new V3(u.x, 0, u.z), new THREE.Quaternion(), new V3(1, u.y, 1)); sm.setMatrixAt(i, m4) })
    sm.castShadow = true; group.add(sm)
  }
  // glowing portals
  pts.forEach((p, i) => {
    if (!p.flags.portalAt) return
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]
    for (const at of [a, b]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.25, 10, 32), new THREE.MeshStandardMaterial({ color: '#c87aff', emissive: '#a83aff', emissiveIntensity: 1.2 }))
      ring.position.copy(at.p).addScaledVector(at.up, 0.8); ring.lookAt(at.p.clone().addScaledVector(at.up, 0.8).add(at.fwd)); group.add(ring)
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 32), new THREE.MeshBasicMaterial({ color: '#e8a8ff', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }))
      disc.position.copy(ring.position); disc.quaternion.copy(ring.quaternion); disc.userData.spin = true; group.add(disc)
    }
  })
  return group
}

// the station platform with a roof
export function makeStation(track, colors = {}) {
  const g = new THREE.Group(), a = track.pts[0], b = track.pts[Math.floor(12 / STEP) - 1]
  const mid = a.p.clone().lerp(b.p, 0.5), len = a.p.distanceTo(b.p) + 1, side = a.right
  const plat = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, len), new THREE.MeshStandardMaterial({ color: '#d8d0c8' }))
  plat.position.copy(mid).addScaledVector(side, 2.1); plat.position.y = 0.5; plat.lookAt(plat.position.clone().add(a.fwd)); plat.receiveShadow = true; g.add(plat)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, len + 1), new THREE.MeshStandardMaterial({ color: colors.rail || '#ff3a6a' }))
  roof.position.copy(mid).addScaledVector(side, 1); roof.position.y = 4.6; roof.lookAt(roof.position.clone().add(a.fwd)); roof.castShadow = true; g.add(roof)
  for (const k of [-0.45, 0.45]) for (const s of [-0.5, 2.6]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.2), new THREE.MeshStandardMaterial({ color: '#ffffff' })); post.position.copy(mid).addScaledVector(a.fwd, k * len).addScaledVector(side, s + 0.9); post.position.y = 2.5; g.add(post) }
  return g
}

// a train: a few cars, each with 4 seats
export function makeTrain(cars = 3, color = '#3a8aff') {
  const list = []
  for (let c = 0; c < cars; c++) {
    const g = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 2), new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1 })); body.position.y = 0.45; body.castShadow = true; g.add(body)
    if (c === 0) { const nose = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), body.material); nose.rotation.x = Math.PI / 2; nose.scale.set(1, 1, 0.6); nose.position.set(0, 0.45, 1); g.add(nose) }
    for (const z of [-0.45, 0.45]) { const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 0.15), new THREE.MeshStandardMaterial({ color: '#2a2a3a' })); seat.position.set(0, 0.95, z - 0.35); g.add(seat) }
    const riders = []
    for (const z of [-0.45, 0.45]) for (const x of [-0.35, 0.35]) { const r = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.25, 4, 8), new THREE.MeshStandardMaterial({ color: '#ffffff' })); b.position.y = 0.95; r.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#f4c8a0' })); h.position.y = 1.35; r.add(h); for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.35, 3, 6), b.material); arm.position.set(s * 0.18, 1.45, 0); arm.rotation.z = s * -0.3; r.add(arm) } r.position.set(x, 0, z); r.visible = false; g.add(r); riders.push(r) }
    g.userData = { riders }
    list.push(g)
  }
  return list
}
const RIDER_COLORS = ['#ff5a5a', '#5ab8ff', '#5aff8a', '#ffd84a', '#c87aff', '#ff9a3a', '#ffffff', '#3a3a4a']

// the physics: gravity pulls, friction slows, chain lifts pull up, boosters launch, brakes slow, gaps fly!
export class Train {
  constructor(track, boosts = []) { this.boosts = new Set(boosts); this.track = track; this.s = 1; this.v = 0; this.state = 'run'; this.air = null; this.laps = 0; this.stats = null; this.last = 0 }
  frame(s) { const pts = this.track.pts, n = pts.length, f = s / STEP, i = Math.floor(f), a = pts[((i % n) + n) % n], b = pts[(((i + 1) % n) + n) % n], k = f - i; return { a, b, k, p: a.p.clone().lerp(b.p, k), fwd: a.fwd.clone().lerp(b.fwd, k).normalize(), up: a.up.clone().lerp(b.up, k).normalize(), flags: a.flags } }
  step(dt, out = {}) {
    const L = this.track.length
    if (this.state === 'air') return this.stepAir(dt, out)
    if (this.state === 'crash') { this.crashT -= dt; if (this.crashT <= 0) { this.state = 'run'; this.s = 1; this.v = 0 } return out }
    const F = this.frame(this.s), fl = F.flags
    let a = -G * F.fwd.y - 0.08 * Math.sign(this.v) - 0.0007 * this.v * Math.abs(this.v)
    this.v += a * dt
    if (fl.chain && this.v < 9) this.v = 9
    if (fl.boost && this.v < fl.boost) this.v = Math.min(fl.boost, this.v + 110 * dt)
    if (this.boosts.has(fl.piece) && this.v < 26) this.v = Math.min(26, this.v + 80 * dt) // booster wheels you added
    if (fl.brake && this.v > 8) this.v = Math.max(8, this.v - 30 * dt)
    if (fl.brake && this.v < 5) this.v = 5 // drive tires push the train home
    if (fl.station) { if (this.v > 6) this.v = Math.max(6, this.v - 20 * dt); if (this.v < 6) this.v = 6 }
    const before = this.s
    this.s += this.v * dt
    // jumping a gap: fly!
    const nf = this.frame(this.s)
    if (nf.flags.gap && !fl.gap) {
      out.jump = true
      if (this.v < 13) { this.state = 'air'; this.air = { p: F.p.clone(), v: F.fwd.clone().multiplyScalar(this.v), up: F.up.clone(), fwd: F.fwd.clone(), startS: before }; return out } // too slow: it falls!
      // fast enough: fly over the gap in a big arc (faster = higher!) and land on the other side
      const pts = this.track.pts, n = pts.length; let j = Math.floor(this.s / STEP); while (pts[j % n].flags.gap) j++
      const B = pts[j % n].p.clone(), A = F.p.clone(), dist = A.distanceTo(B)
      this.state = 'air'; this.air = { arc: true, A, B, u: 0, dur: dist / (this.v * 0.9), h: Math.min(14, 2 + (this.v - 13) * 0.5), landS: (j % n) * STEP, v0: this.v, p: A.clone(), fwd: F.fwd.clone(), up: F.up.clone() }
      return out
    }
    if (nf.flags.fireworks && !this.fw && nf.a.t > 0.45 && nf.a.t < 0.55) { this.fw = true; out.fireworks = nf.p.clone() }
    if (!nf.flags.fireworks) this.fw = false
    if (nf.flags.portalAt && !fl.portalAt) out.portal = true
    if (this.s >= L) { this.s -= L; this.laps++; out.lap = true }
    if (this.s < 0) { this.s = 0; this.v = 0 }
    // g-forces (how hard you get pushed into your seat, or lifted out of it)
    const ahead = this.frame(this.s + 1.5), behind = this.frame(this.s - 1.5)
    const curv = ahead.fwd.clone().sub(behind.fwd).multiplyScalar(1 / 3.0)
    if (!ahead.flags.portalAt && !behind.flags.portalAt && !ahead.flags.gap) {
      const felt = curv.multiplyScalar(this.v * this.v).add(new V3(0, G, 0))
      out.gv = felt.dot(F.up) / G; out.gl = Math.abs(felt.dot(new V3().crossVectors(F.fwd, F.up))) / G
    }
    return out
  }
  stepAir(dt, out) {
    const A = this.air
    if (A.arc) {
      A.u = Math.min(1, A.u + dt / A.dur)
      const p = A.A.clone().lerp(A.B, A.u); p.y += 4 * A.h * A.u * (1 - A.u)
      const ahead = A.A.clone().lerp(A.B, Math.min(1, A.u + 0.02)); ahead.y += 4 * A.h * Math.min(1, A.u + 0.02) * (1 - Math.min(1, A.u + 0.02))
      if (ahead.distanceTo(p) > 0.001) A.fwd.copy(ahead.sub(p).normalize())
      A.p.copy(p); out.gv = 0
      if (A.u >= 1) { this.state = 'run'; this.s = A.landS + 0.5; this.v = A.v0 * 0.95; out.landed = true }
      return out
    }
    A.v.y -= G * dt; A.p.addScaledVector(A.v, dt)
    A.fwd.lerp(A.v.clone().normalize(), Math.min(1, dt * 4)).normalize()
    // did we land on the track?
    const pts = this.track.pts, n = pts.length, i0 = Math.floor(A.startS / STEP)
    for (let k = 2; k < 90; k++) {
      const q = pts[(i0 + k) % n]; if (q.flags.gap) continue
      if (q.p.distanceTo(A.p) < 1.4 && A.v.y < 2) { this.state = 'run'; this.s = (i0 + k) * STEP % this.track.length; this.v = A.v.length() * 0.92; out.landed = true; return out }
    }
    if (A.p.y < 0.5 || A.p.y < -50) { this.state = 'crash'; this.crashT = 2.5; out.crash = A.p.clone(); return out }
    out.gv = 0
    return out
  }
  pose() {
    if (this.state === 'air') return { p: this.air.p, fwd: this.air.fwd, up: this.air.up }
    return this.frame(this.s)
  }
}

// put the train cars on the track
export function placeTrain(train, cars) {
  cars.forEach((car, c) => {
    let P
    if (train.state === 'air') { const A = train.air; P = { p: A.p.clone().addScaledVector(A.fwd, -c * 2.3), fwd: A.fwd, up: A.up } }
    else if (train.state === 'crash') { car.visible = false; return }
    else P = train.frame(train.s - c * 2.3)
    car.visible = true
    car.position.copy(P.p)
    const right = new V3().crossVectors(P.fwd, P.up).normalize(), up = new V3().crossVectors(right, P.fwd).normalize()
    car.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right.negate(), up, P.fwd))
  })
}
export function showRiders(cars, count) { let k = 0; for (const car of cars) for (const r of car.userData.riders) { r.visible = k < count; r.children[0].material.color.set(RIDER_COLORS[k % RIDER_COLORS.length]); k++ } }

// test run: send a train around and measure how exciting, scary and dizzy it is
export function rateCoaster(track, pieces, boosts = []) {
  const t = new Train(track, boosts)
  let far = 0, farT = 0, jumpS = null
  let time = 0, maxV = 0, maxG = 0, minG = 1, maxLat = 0, air = 0, done = false, stuck = false, crashed = false, jumps = 0, highest = 0
  const dt = 1 / 120
  while (time < 240) {
    const out = t.step(dt); time += dt
    if (out.crash) { crashed = true; break }
    if (out.jump) { jumps++; jumpS = t.air ? t.air.startS ?? null : null; if (jumpS === null) jumpS = t.s }
    maxV = Math.max(maxV, Math.abs(t.v))
    if (out.gv !== undefined && t.state === 'run' && time > 1) { maxG = Math.max(maxG, out.gv); minG = Math.min(minG, out.gv); maxLat = Math.max(maxLat, out.gl || 0); if (out.gv < 0.15) air += dt }
    if (t.state === 'air') air += dt
    highest = Math.max(highest, t.pose().p.y)
    if (out.lap) { done = true; break }
    // stuck = the train hasn't gotten any farther for 12 seconds (it might be rolling back and forth)
    if (t.state === 'run' && t.s > far + 0.5) { far = t.s; farT = time }
    if (time - farT > 12) { stuck = true; break }
  }
  if (!done && !crashed) stuck = true
  const at = (s) => Math.min(pieces.length - 1, track.pts[Math.min(track.pts.length - 1, Math.max(0, Math.floor(s / STEP)))].flags.piece)
  // where it got stuck: the highest point it couldn't get over, just past where it got to
  const problem = crashed ? at((jumpS ?? far) + 1) : stuck ? at(Math.min(track.length - 1, far + 1)) : null
  const inv = pieces.reduce((a, id) => a + (PIECE_INV[id] || 0), 0)
  const imp = pieces.filter(id => PIECE_IMP[id]).length
  // drops: how far the track falls
  let drops = 0, biggest = 0, top = track.pts[0].p.y, falling = false
  for (const p of track.pts) { if (p.p.y > top) { top = p.p.y; falling = false } else if (top - p.p.y > 3 && !falling) { drops++; falling = true } biggest = Math.max(biggest, top - p.p.y); if (falling && p.p.y > top - 1) top = p.p.y }
  const clamp = (v) => Math.max(0, Math.round(v * 10) / 10)
  const excitement = clamp(1 + maxV / 11 + inv * 0.9 + Math.min(4, air * 0.4) + drops * 0.35 + biggest / 15 + imp * 1.6 + track.length / 300)
  const intensity = clamp(0.5 + maxV / 14 + inv * 0.6 + Math.min(4, Math.max(0, maxG - 1) * 0.25) + Math.min(2, maxLat * 0.4) + imp * 0.8 + (minG < 0 ? 0.5 : 0))
  const nausea = clamp(inv * 0.6 + Math.min(3, maxLat * 0.5) + imp * 0.4 + Math.min(2, air * 0.15))
  const impossible = Math.min(5, imp + (maxV > 35 ? 1 : 0) + (highest > 45 ? 1 : 0))
  return { ok: done && !stuck && !crashed, stuck, crashed, problem, problemName: problem !== null ? PIECES[pieces[problem]].name : null, time: Math.round(time), maxV: Math.round(maxV * 3.6), maxG: Math.round(maxG * 10) / 10, minG: Math.round(minG * 10) / 10, air: Math.round(air * 10) / 10, inv, drops, biggest: Math.round(biggest), length: Math.round(track.length), excitement, intensity, nausea, impossible, highest: Math.round(highest) }
}
import { PIECES } from './pieces.js'
const PIECE_INV = Object.fromEntries(Object.entries(PIECES).map(([k, p]) => [k, p.flags?.invert || 0]))
const PIECE_IMP = Object.fromEntries(Object.entries(PIECES).map(([k, p]) => [k, p.flags?.impossible || 0]))
