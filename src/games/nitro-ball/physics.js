// ── Nitro Ball: the physics (no drawing here) ──
// The arena is a big rounded box (so the walls curve up from the floor and
// you can drive up them) with a goal sunk into each end. Its shape is a
// "distance field": for any point, how far it is from the nearest wall, and
// which way is "inside". Cars stick to whatever surface they're driving on;
// the ball bounces off everything.
import * as THREE from 'three'

export const ARENA = { hx: 40, hy: 11, hz: 60, r: 8 }
export const GOAL = { hx: 9, hy: 4, depth: 9 } // goal mouth half-width, half-height
export const BALL_R = 2.2
export const CAR = { hx: 1.0, hy: 0.62, hz: 2.15, ride: 0.62 }
const G = -26, BALL_G = -19
// which car sport we're playing changes the arena a little
export let MODE = 'soccer'
export function setMode(m) { MODE = m }
const hasGoals = () => MODE === 'soccer' || MODE === 'puck'
// basketball hoops near each end wall, high up
export const HOOP = { z: 50, y: 7.5, R: 6, tube: 0.35 }
// the ring race course (in order)
export const RINGS = [[0, 3.6, 20], [0, 5.6, -10], [0, 3.6, -40], [-28, 3.6, -46], [-34, 5.5, -10], [-30, 3.6, 30], [0, 3.6, 50], [30, 3.6, 30], [34, 5.5, 0], [30, 3.6, -30]]
export const RING_R = 5

// distance from p to the inside wall of a rounded box (positive = inside)
function inBox(px, py, pz, cx, cy, cz, hx, hy, hz, r) {
  const qx = Math.abs(px - cx) - (hx - r), qy = Math.abs(py - cy) - (hy - r), qz = Math.abs(pz - cz) - (hz - r)
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)), ins = Math.min(Math.max(qx, qy, qz), 0)
  return -(out + ins - r)
}
export function arenaDist(x, y, z) {
  const a = inBox(x, y, z, 0, ARENA.hy, 0, ARENA.hx, ARENA.hy, ARENA.hz, ARENA.r)
  // the goal is a tunnel cut right through the curved bottom of the end wall
  const z0 = ARENA.hz - ARENA.r - 1, z1 = ARENA.hz + GOAL.depth, gz = (z0 + z1) / 2, ghz = (z1 - z0) / 2
  const g1 = inBox(x, y, z, 0, GOAL.hy, gz, GOAL.hx, GOAL.hy, ghz, 1.2)
  const g2 = inBox(x, y, z, 0, GOAL.hy, -gz, GOAL.hx, GOAL.hy, ghz, 1.2)
  return hasGoals() ? Math.max(a, g1, g2) : a
}
// which way is "away from the wall" (into the arena)
const _n = new THREE.Vector3()
export function arenaNormal(x, y, z, out = _n) {
  const e = 0.05
  out.set(arenaDist(x + e, y, z) - arenaDist(x - e, y, z), arenaDist(x, y + e, z) - arenaDist(x, y - e, z), arenaDist(x, y, z + e) - arenaDist(x, y, z - e))
  if (out.lengthSq() < 1e-10) out.set(0, 1, 0)
  return out.normalize()
}

export function makeCar(team, slot) {
  return { team, slot, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), grounded: false, boost: 33, jumpT: 9, flips: 0, flipT: 0, flipAxis: new THREE.Vector3(), demo: 0, onWall: false, input: blankInput(), hits: 0, goals: 0, saves: 0, lastHitT: 0, supersonic: false }
}
export const blankInput = () => ({ throttle: 0, steer: 0, pitch: 0, yaw: 0, roll: 0, jump: false, boost: false, drift: false })
export function makeBall() { return { p: new THREE.Vector3(0, BALL_R + 2, 0), v: new THREE.Vector3(), spin: new THREE.Vector3(), lastTouch: null } }

const V = () => new THREE.Vector3()
const fwd = V(), up = V(), right = V(), n = V(), tmp = V(), tmp2 = V(), qa = new THREE.Quaternion()
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }

export function carAxes(c) { fwd.set(0, 0, 1).applyQuaternion(c.q); up.set(0, 1, 0).applyQuaternion(c.q); right.set(1, 0, 0).applyQuaternion(c.q); return { fwd, up, right } }

// one car, one small step
export function stepCar(c, dt, opts = {}) {
  const I = c.input
  if (c.demo > 0) { c.demo -= dt; return }
  c.jumpT += dt
  const d = arenaDist(c.p.x, c.p.y, c.p.z)
  arenaNormal(c.p.x, c.p.y, c.p.z, n)
  carAxes(c)
  const wasGrounded = c.grounded
  // touching a surface with your wheels?
  c.grounded = d < CAR.ride + 0.25 && c.v.dot(n) < 4 && up.dot(n) > 0.55 && c.jumpT > 0.12
  const maxDrive = 23 * (opts.speed || 1), maxBoost = 34 * (opts.speed || 1)
  const boosting = I.boost && c.boost > 0
  if (boosting) c.boost = Math.max(0, c.boost - dt * 33)
  if (c.grounded) {
    if (!wasGrounded) c.flips = 0
    c.onWall = n.y < 0.7; c.onCeiling = n.y < -0.6
    // turn so the wheels sit flat on the surface
    tmp.copy(up).lerp(n, Math.min(1, dt * 14)).normalize()
    qa.setFromUnitVectors(up, tmp); c.q.premultiply(qa)
    carAxes(c)
    // forward along the surface
    fwd.addScaledVector(n, -fwd.dot(n)).normalize()
    right.crossVectors(n, fwd).normalize()
    // stick to the surface
    const vn = c.v.dot(n); if (vn < 0 || d < CAR.ride) c.v.addScaledVector(n, -vn)
    c.p.addScaledVector(n, CAR.ride - d)
    const s = c.v.dot(fwd)
    let acc = 0
    if (I.throttle) acc = I.throttle * s < -0.5 ? I.throttle * 40 : I.throttle * 24 * Math.max(0, 1 - Math.abs(s) / maxDrive)
    else c.v.addScaledVector(fwd, -s * Math.min(1, dt * 1.4))
    if (boosting) acc += s < maxBoost ? 30 : 0
    c.v.addScaledVector(fwd, acc * dt)
    // tyres grip sideways (less when power-sliding)
    const lat = c.v.dot(right)
    c.v.addScaledVector(right, -lat * Math.min(1, dt * (I.drift ? 1.6 : 11)))
    // steering: tighter when slow
    const sp = Math.abs(s), rate = (sp < 1 ? sp * 2 : 2.7 - Math.min(1.2, sp / 30)) * (I.drift ? 1.5 : 1)
    if (I.steer) { qa.setFromAxisAngle(n, I.steer * rate * dt * (s < -0.5 ? -1 : 1)); c.q.premultiply(qa); c.v.applyQuaternion(qa) }
    // gravity pulls along walls; slow cars fall off them
    c.v.y += G * dt; const vn2 = c.v.dot(n); if (vn2 < 0) c.v.addScaledVector(n, -vn2)
    if (n.y < 0.25 && c.v.length() < 9) { c.grounded = false; c.v.addScaledVector(n, 3) }
    c.w.set(0, 0, 0)
    // jump
    if (I.jump && !c.jumpHeld) { c.v.addScaledVector(n, 10.5); c.grounded = false; c.jumpT = 0; c.flips = 1; c.p.addScaledVector(n, 0.2) }
  } else {
    c.onWall = false; c.onCeiling = false
    c.v.y += G * dt
    if (boosting) c.v.addScaledVector(fwd, 30 * dt)
    // second jump: flip in the direction you're pressing, or a double jump
    if (I.jump && !c.jumpHeld && c.flips === 1 && c.jumpT < 1.4) {
      const dir = tmp.set(0, 0, 0)
      tmp2.copy(fwd).setY(0).normalize(); dir.addScaledVector(tmp2, I.throttle)
      tmp2.copy(right).setY(0).normalize(); dir.addScaledVector(tmp2, I.steer) // the car's +x side is its left
      if (dir.lengthSq() > 0.1) {
        dir.normalize(); c.v.addScaledVector(dir, 9.5); c.v.y = Math.max(c.v.y, 2)
        c.flipT = 0.6; c.flipAxis.set(I.throttle, 0, -I.steer).normalize().multiplyScalar(11)
      } else c.v.addScaledVector(up, 8)
      c.flips = 2
    }
    // air control
    // spin while flipping (front flip = nose down around the car's side axis, side flip = roll)
    if (c.flipT > 0) { c.flipT -= dt; c.w.copy(c.flipAxis) }
    else c.w.lerp(tmp.set(I.pitch * 5.2, I.yaw * 4.6, I.roll * 5.2), Math.min(1, dt * 7))
    qa.setFromAxisAngle(AX.x, c.w.x * dt); c.q.multiply(qa)
    qa.setFromAxisAngle(AX.y, c.w.y * dt); c.q.multiply(qa)
    qa.setFromAxisAngle(AX.z, c.w.z * dt); c.q.multiply(qa)
    c.q.normalize()
    // hitting a wall in the air
    if (d < CAR.hy + 0.1) { const vn = c.v.dot(n); if (vn < 0) c.v.addScaledVector(n, -vn * 1.2); c.p.addScaledVector(n, CAR.hy + 0.1 - d) }
  }
  c.jumpHeld = I.jump
  const sp = c.v.length(); if (sp > 38) c.v.multiplyScalar(38 / sp)
  c.supersonic = sp > 30
  c.p.addScaledVector(c.v, dt)
  // never leave the arena
  if (arenaDist(c.p.x, c.p.y, c.p.z) < 0.2) { arenaNormal(c.p.x, c.p.y, c.p.z, n); c.p.addScaledVector(n, 0.4) }
}

export function stepBall(b, dt) {
  if (MODE === 'puck') { b.v.y += -60 * dt; b.v.x *= 1 - 0.08 * dt; b.v.z *= 1 - 0.08 * dt }
  else b.v.y += BALL_G * dt
  b.v.multiplyScalar(1 - 0.03 * dt)
  const sp = b.v.length(); if (sp > 60) b.v.multiplyScalar(60 / sp)
  b.p.addScaledVector(b.v, dt)
  const d = arenaDist(b.p.x, b.p.y, b.p.z)
  if (d < BALL_R) {
    arenaNormal(b.p.x, b.p.y, b.p.z, n)
    b.p.addScaledVector(n, BALL_R - d)
    const vn = b.v.dot(n)
    if (vn < 0) {
      b.v.addScaledVector(n, -vn * (MODE === 'puck' ? (n.y > 0.7 ? 1 : 1.85) : 1.6)) // bounce, losing a little (the puck doesn't bounce off the ice)
      tmp.copy(b.v).addScaledVector(n, -b.v.dot(n)); b.v.addScaledVector(tmp, -0.04) // a bit of rolling friction
      return -vn
    }
  }
  if (MODE === 'hoops') for (const s of [1, -1]) {
    // the rim is a ring the ball can bounce off
    const dx = b.p.x, dz = b.p.z - s * HOOP.z, rh = Math.hypot(dx, dz) || 1e-4
    tmp.set(dx / rh * HOOP.R, HOOP.y, s * HOOP.z + dz / rh * HOOP.R)
    tmp2.copy(b.p).sub(tmp); const d2 = tmp2.length()
    if (d2 < BALL_R + HOOP.tube) { tmp2.divideScalar(d2 || 1); b.p.copy(tmp).addScaledVector(tmp2, BALL_R + HOOP.tube); const vn2 = b.v.dot(tmp2); if (vn2 < 0) b.v.addScaledVector(tmp2, -vn2 * 1.5); return -vn2 }
  }
  return 0
}
// did the ball drop down through a hoop? (+1 = the hoop at +z)
export function throughHoop(b, prevY) {
  if (!(prevY > HOOP.y && b.p.y <= HOOP.y && b.v.y < 0)) return 0
  for (const s of [1, -1]) if (Math.hypot(b.p.x, b.p.z - s * HOOP.z) < HOOP.R - 0.9) return s
  return 0
}
// a car touching the ball: the ball flies off the car's body
export function hitBall(c, b) {
  if (c.demo > 0) return 0
  carAxes(c)
  // the ball, in the car's own space
  tmp.copy(b.p).sub(c.p)
  const lx = tmp.dot(right), ly = tmp.dot(up), lz = tmp.dot(fwd)
  const cx = Math.max(-CAR.hx, Math.min(CAR.hx, lx)), cy = Math.max(-CAR.hy, Math.min(CAR.hy, ly)), cz = Math.max(-CAR.hz, Math.min(CAR.hz, lz))
  tmp2.copy(c.p).addScaledVector(right, cx).addScaledVector(up, cy).addScaledVector(fwd, cz) // closest point on the car
  tmp.copy(b.p).sub(tmp2); const dist = tmp.length()
  if (dist >= BALL_R || dist < 1e-4) return 0
  n.copy(tmp).divideScalar(dist)
  b.p.addScaledVector(n, BALL_R - dist + 0.01)
  const rel = tmp.copy(b.v).sub(c.v).dot(n)
  if (rel >= 0) return 0
  const power = -rel
  b.v.addScaledVector(n, power * 1.35 + 2)
  // a boost from the car's speed in the direction it's facing (a good hit flies)
  const s = Math.max(0, c.v.dot(fwd))
  b.v.addScaledVector(fwd, s * 0.18)
  b.v.addScaledVector(n, Math.min(9, power * 0.12))
  c.v.addScaledVector(n, -power * 0.12)
  if (MODE === 'puck') b.v.y = Math.min(b.v.y, 2)
  if (MODE === 'hoops') b.v.y += 4 + power * 0.22 // hoops: hits pop the ball up
  b.lastTouch = c
  return power
}
// two cars bumping. A supersonic car demolishes the other team's car.
export function bumpCars(a, b2, onDemo) {
  if (a.demo > 0 || b2.demo > 0) return
  tmp.copy(b2.p).sub(a.p); const d = tmp.length()
  if (d > 2.6 || d < 1e-4) return
  n.copy(tmp).divideScalar(d)
  if (a.team !== b2.team) {
    const fast = MODE === 'demo' ? (c) => c.v.length() > 19 : (c) => c.supersonic, push2 = MODE === 'demo' ? 9 : 18
    if (fast(a) && a.v.dot(n) > push2) { onDemo?.(b2, a); return }
    if (fast(b2) && -b2.v.dot(n) > push2) { onDemo?.(a, b2); return }
  }
  const push = (2.6 - d) / 2
  a.p.addScaledVector(n, -push); b2.p.addScaledVector(n, push)
  const rel = tmp.copy(b2.v).sub(a.v).dot(n)
  if (rel < 0) { a.v.addScaledVector(n, rel * 0.6); b2.v.addScaledVector(n, -rel * 0.6); a.v.y += 1.5; b2.v.y += 1.5 }
}
export function isGoal(b) {
  if (Math.abs(b.p.x) > GOAL.hx || b.p.y > GOAL.hy * 2) return 0
  if (b.p.z > ARENA.hz + BALL_R * 0.9) return 1 // into the +z goal
  if (b.p.z < -ARENA.hz - BALL_R * 0.9) return -1
  return 0
}
// boost pads: 6 big ones (refill all the way) and lots of small ones
export const PADS = [
  ...[[-34, 0], [34, 0], [-30, -50], [30, -50], [-30, 50], [30, 50]].map(([x, z]) => ({ x, z, big: true })),
  ...[[0, -45], [0, 45], [-14, -24], [14, -24], [-14, 24], [14, 24], [0, -14], [0, 14], [-24, -8], [24, -8], [-24, 8], [24, 8], [-8, -36], [8, -36], [-8, 36], [8, 36], [-22, -40], [22, -40], [-22, 40], [22, 40]].map(([x, z]) => ({ x, z, big: false })),
]
