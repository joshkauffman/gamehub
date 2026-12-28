// ── Nitro Ball: computer drivers ──
// Each team decides who goes for the ball (the closest car), who hangs back in
// goal, and who waits in the middle. Attackers line up behind the ball so they
// hit it toward the other goal.
import * as THREE from 'three'
import { ARENA, BALL_R, carAxes, MODE, HOOP } from './physics.js'

export const LEVELS = {
  rookie: { name: 'Rookie', speed: 0.84, boost: 0.4, think: 0.3, flips: false, aim: 0.7 },
  pro: { name: 'Pro', speed: 0.95, boost: 0.8, think: 0.15, flips: true, aim: 1 },
  allstar: { name: 'All-Star', speed: 1.02, boost: 1, think: 0.06, flips: true, aim: 1.2 },
}
const yawOf = (x, z) => Math.atan2(x, z)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const v = new THREE.Vector3(), aim = new THREE.Vector3(), bp = new THREE.Vector3()

// who does what on each team (call a few times a second)
export function assignRoles(cars, ball) {
  for (const team of [0, 1]) {
    const mine = cars.filter(c => c.team === team && c.demo <= 0)
    const ownZ = team === 0 ? ARENA.hz : -ARENA.hz
    const score = (c) => c.p.distanceTo(ball.p) + (Math.sign(ball.p.z - c.p.z) === Math.sign(ownZ) ? 14 : 0) // being on the wrong side of the ball costs time
    mine.sort((a, b) => score(a) - score(b))
    mine.forEach((c, k) => { c.role = k === 0 ? 'attack' : k === 1 && mine.length === 2 ? 'defend' : k === 1 ? 'support' : 'defend' })
  }
}

export function think(c, ball, dt, L) {
  const I = c.input
  c.ai ||= { t: 0, stuck: 0, jumpT: -1, aim: new THREE.Vector3() }
  const A = c.ai
  const { fwd, up, right } = carAxes(c)
  const goalZ = (c.team === 0 ? -1 : 1) * (MODE === 'hoops' ? HOOP.z + 6 : ARENA.hz + 4), ownZ = -goalZ
  // land on your wheels after a jump
  if (!c.grounded) {
    I.throttle = 0; I.steer = 0; I.boost = false; I.drift = false
    I.pitch = Math.max(-1, Math.min(1, fwd.y * 3))
    I.roll = Math.max(-1, Math.min(1, -right.y * 3))
    I.yaw = 0
    // the second half of a jump at the ball: flip into it
    if (A.jumpT >= 0) { A.jumpT += dt; if (L.flips && A.jumpT > 0.12 && A.jumpT < 0.5 && c.p.distanceTo(ball.p) < BALL_R + 3.2) { I.jump = true; I.throttle = 1; A.jumpT = -1 } else I.jump = false; if (A.jumpT > 0.6) A.jumpT = -1 }
    else I.jump = false
    return
  }
  A.t -= dt
  if (A.t <= 0) {
    A.t = L.think
    // where will the ball be when I get there?
    const dist = c.p.distanceTo(ball.p), t = Math.min(1.3, dist / (c.v.length() + 12))
    bp.copy(ball.p).addScaledVector(ball.v, t); bp.y = Math.max(BALL_R, bp.y)
    bp.x = Math.max(-ARENA.hx + 3, Math.min(ARENA.hx - 3, bp.x)); bp.z = Math.max(-ARENA.hz + 2, Math.min(ARENA.hz - 2, bp.z))
    if (c.role === 'attack' || (c.role !== 'attack' && Math.abs(ball.p.z - ownZ) < 28 && dist < 22)) {
      // get behind the ball, facing the goal you're shooting at
      v.set(0 - bp.x * 0.15, 0, goalZ - bp.z).normalize()
      aim.copy(bp).addScaledVector(v, -(BALL_R + 1.6) * L.aim)
      // on the wrong side? go round it
      const ahead = (c.p.x - bp.x) * v.x + (c.p.z - bp.z) * v.z
      if (ahead > 1) { const side = Math.sign((c.p.x - bp.x) * v.z - (c.p.z - bp.z) * v.x) || 1; aim.copy(bp).addScaledVector(v, -7).add(v.set(v.z * side * 6, 0, -v.x * side * 6)) }
      A.mode = 'attack'
    } else if (c.role === 'support') {
      aim.copy(ball.p).lerp(v.set(0, 0, ownZ), 0.55); A.mode = 'support'
    } else {
      aim.set(Math.max(-8, Math.min(8, ball.p.x * 0.3)), 0, ownZ * 0.9); A.mode = 'defend'
    }
    A.aim.copy(aim)
  }
  aim.copy(A.aim)
  // steer toward the aim point
  const dx = aim.x - c.p.x, dz = aim.z - c.p.z, dist = Math.hypot(dx, dz)
  const ang = wrap(yawOf(dx, dz) - yawOf(fwd.x, fwd.z))
  const speed = c.v.length()
  I.steer = Math.max(-1, Math.min(1, ang * 2.4))
  I.drift = Math.abs(ang) > 1.25 && speed > 9
  I.pitch = 0; I.roll = 0; I.yaw = 0
  if (A.mode === 'defend' && dist < 4) { // wait in goal, facing the ball
    const a2 = wrap(yawOf(ball.p.x - c.p.x, ball.p.z - c.p.z) - yawOf(fwd.x, fwd.z))
    I.steer = Math.max(-1, Math.min(1, a2 * 2)); I.throttle = Math.abs(a2) > 0.4 ? 0.4 : 0
  } else I.throttle = 1
  I.boost = c.boost > 0 && Math.abs(ang) < 0.3 && dist > 8 && Math.random() < L.boost && !c.onWall
  // jump at a high ball right in front
  const toBall = c.p.distanceTo(ball.p), ballAhead = (ball.p.x - c.p.x) * fwd.x + (ball.p.z - c.p.z) * fwd.z
  I.jump = false
  if (A.mode === 'attack' && ball.p.y > 3.4 && ball.p.y < 9 && toBall < 7.5 && ballAhead > 1 && Math.abs(ang) < 0.5 && c.jumpT > 0.8) { I.jump = true; A.jumpT = 0 }
  else if (L.flips && A.mode === 'attack' && ball.p.y < 3.2 && toBall < 6 && ballAhead > 2 && Math.abs(ang) < 0.2 && speed > 14 && c.jumpT > 1.2) { I.jump = true; A.jumpT = 0 } // jump and flip into the ball
  // stuck against something? back up and turn
  if (I.throttle > 0 && speed < 1.5) A.stuck += dt; else A.stuck = Math.max(0, A.stuck - dt)
  if (A.stuck > 1) { I.throttle = -1; I.steer = -I.steer || 1; if (A.stuck > 2.2) A.stuck = 0 }
}

// Demolition: chase the nearest car on the other team and smash it
export function thinkDemo(c, cars, dt, L) {
  const I = c.input
  const { fwd, right } = carAxes(c)
  if (!c.grounded) { I.throttle = 0; I.steer = 0; I.boost = false; I.jump = false; I.pitch = Math.max(-1, Math.min(1, fwd.y * 3)); I.roll = Math.max(-1, Math.min(1, -right.y * 3)); I.yaw = 0; return }
  let best = null, bd = 1e9
  for (const o of cars) if (o.team !== c.team && o.demo <= 0) { const d = o.p.distanceTo(c.p); if (d < bd) { bd = d; best = o } }
  I.pitch = 0; I.roll = 0; I.yaw = 0; I.jump = false
  if (!best) { I.throttle = 0; I.steer = 0; I.boost = false; return }
  aim.copy(best.p).addScaledVector(best.v, Math.min(0.8, bd / 40))
  const ang = wrap(yawOf(aim.x - c.p.x, aim.z - c.p.z) - yawOf(fwd.x, fwd.z))
  I.steer = Math.max(-1, Math.min(1, ang * 2.4)); I.throttle = 1
  I.drift = Math.abs(ang) > 1.3 && c.v.length() > 9
  I.boost = c.boost > 0 && Math.abs(ang) < 0.35 && Math.random() < L.boost
  c.ai ||= { stuck: 0 }
  if (c.v.length() < 1.5) c.ai.stuck = (c.ai.stuck || 0) + dt; else c.ai.stuck = 0
  if (c.ai.stuck > 1) { I.throttle = -1; I.steer = 1 }
}
// Ring Race: head for the next ring, jump at high ones
export function thinkRace(c, ring, dt, L) {
  const I = c.input
  const { fwd, right } = carAxes(c)
  I.pitch = 0; I.roll = 0; I.yaw = 0
  if (!c.grounded) { I.throttle = 0; I.steer = 0; I.jump = false; I.boost = ring.y > 4.5 && c.p.distanceTo(ring) < 10 && c.boost > 0; I.pitch = Math.max(-1, Math.min(1, fwd.y * 3)); I.roll = Math.max(-1, Math.min(1, -right.y * 3)); return }
  const dx = ring.x - c.p.x, dz = ring.z - c.p.z, d = Math.hypot(dx, dz)
  const ang = wrap(yawOf(dx, dz) - yawOf(fwd.x, fwd.z))
  I.steer = Math.max(-1, Math.min(1, ang * 2.6)); I.throttle = 1
  I.drift = Math.abs(ang) > 1.2 && c.v.length() > 10
  I.boost = c.boost > 0 && Math.abs(ang) < 0.3 && Math.random() < L.boost
  I.jump = ring.y > 4.5 && d < 9 && Math.abs(ring.x) < 20 && Math.abs(ang) < 0.3 && c.jumpT > 1
  c.ai ||= { stuck: 0 }
  if (c.v.length() < 1.5) c.ai.stuck = (c.ai.stuck || 0) + dt; else c.ai.stuck = 0
  if (c.ai.stuck > 1) { I.throttle = -1; I.steer = 1 }
}
