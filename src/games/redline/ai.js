// ── AI drivers: follow the racing line at a skill-scaled speed profile ──
// Kinematic along the track (s, d) so they are smooth, but they brake, line
// up overtakes, dodge hazards, fly off jumps and can be wrecked.
import { T, roadY, gridSlot, loopPose, LOOP_ADVANCE, LOOP_SHIFT } from './track.js'
import { clamp } from './noise.js'

export const DRIVERS = [
  { name: 'M. Okafor', color: 0x1b3f8f, skill: 0.985, model: 'gt' },
  { name: 'L. Brandt', color: 0xd8d8d2, skill: 0.975, model: 'super' },
  { name: 'S. Ivanova', color: 0x0d6b3a, skill: 0.965, model: 'rally' },
  { name: 'R. Tanaka', color: 0xe0a314, skill: 0.955, model: 'hatch' },
  { name: 'J. Moreau', color: 0x111111, skill: 0.945, model: 'muscle' },
]
const DIFF = { easy: 0.8, medium: 0.885, hard: 0.96 }

export function createAI(k, difficulty, extra = {}) {
  const g = gridSlot(k)
  const base = DRIVERS[k % DRIVERS.length]
  return {
    ai: true, name: base.name, color: base.color, model: base.model, skill: base.skill * (DIFF[difficulty] ?? 0.92), mass: 1, halfW: 1,
    s: g.s, d: g.d, v: 0, idx: g.i, lapCount: -1, half: false, laps: [], lapStart: 0, finished: false, finishTime: 0,
    x: g.x, z: g.z, y: roadY(g.i, g.d), heading: g.heading, pitch: 0, roll: 0, wheelRot: 0, steer: 0, brakeLight: 0,
    targetD: g.d, launchDelay: 0.15 + Math.random() * 0.35, mistakeT: 0, air: false, vy3: 0, roadPrev: null,
    crash: null, ghostT: 0, boost: 1, slowT: 0, prevS: g.s,
    ...extra,
  }
}

const sIdx = s => Math.floor((((s % T.length) + T.length) % T.length) / T.ds) % T.N
export const gapS = (a, b) => { let g = b - a; if (g > T.length / 2) g -= T.length; if (g < -T.length / 2) g += T.length; return g }

// world: { cars: all cars incl. player, hazards: [{s, d, r, solid}] }
export function stepAI(a, world, dt, goT) {
  a.ghostT = Math.max(0, a.ghostT - dt)
  if (a.crash) return
  if (a.loop) { stepAILoop(a, dt); return }
  if (goT < a.launchDelay) { a.brakeLight = 1; poseAI(a, dt, 0); return }
  const i = sIdx(a.s)
  a.idx = i
  let want = Infinity
  for (let k = 0; k <= 40; k += 4) {
    const j = T.wrap(i + k), dist = k * T.ds
    const vj = T.vmax[j] * a.skill
    want = Math.min(want, Math.sqrt(vj * vj + 2 * 10.5 * T.mu * dist))
  }
  a.mistakeT -= dt
  if (a.mistakeT < -8 - Math.random() * 30) a.mistakeT = 0.6 + Math.random() * 0.8
  if (a.mistakeT > 0) want *= 0.9
  want *= a.boost
  if (a.slowT > 0) { a.slowT -= dt; want *= 0.55 }

  let lineD = T.off[T.wrap(i + 6)] * (a.lineMul ?? 1)
  let blockedV = Infinity
  for (const o of world.cars) {
    if (o === a || o.crash || o.ghostT > 0) continue
    const g = gapS(a.s, o.s)
    const od = o.d
    if (g > 0 && g < 22 && Math.abs(od - a.d) < 2.6) {
      const ov = o.ai ? o.v : (o.vx ?? 0)
      if (a.v > ov + 0.5) lineD = clamp(od + (od > 0 ? -1 : 1) * 3.4, -T.RH + 1.2, T.RH - 1.2)
      if (g < 12 && !a.rammer) blockedV = Math.min(blockedV, ov + (g - 7) * 0.6)
    }
    if (Math.abs(g) < 6 && Math.abs(od - a.d) < 2.2 && !a.rammer) lineD = clamp(a.d + (a.d > od ? 1.5 : -1.5), -T.RH + 1.1, T.RH - 1.1)
  }
  // dodge solid hazards ahead
  for (const h of world.hazards || []) {
    if (!h.solid) continue
    const g = gapS(a.s, h.s)
    if (g > 0 && g < 70 && Math.abs(h.d - lineD) < h.r + 1.8) {
      const left = h.d + h.r + 2, right = h.d - h.r - 2
      lineD = clamp(Math.abs(left - a.d) < Math.abs(right - a.d) && left < T.RH - 1 ? left : right > -T.RH + 1 ? right : left, -T.RH + 1, T.RH - 1)
    }
  }
  if (a.override != null) lineD = a.override
  want = Math.min(want, blockedV)
  a.targetD = lineD
  const accelMax = 8.5 * Math.max(0.15, 1 - a.v / 95) * (a.boost > 1 ? 1.6 : 1)
  if (a.v < want) { a.v = Math.min(want, a.v + accelMax * dt); a.brakeLight = 0 }
  else { a.v = Math.max(want, a.v - 12 * dt); a.brakeLight = a.v - want > 0.3 ? 1 : 0 }
  a.v = Math.max(0, a.v)
  const dRate = 2.2 + a.v * 0.03
  const prevD = a.d
  a.d += clamp(a.targetD - a.d, -dRate * dt, dRate * dt)
  const sBefore = a.s
  a.s = (a.s + a.v * dt) % T.length
  if (a.s < 0) a.s += T.length
  // warp portals (0 Dimension)
  for (const pt of T.portals) { const ps = pt.i0 * T.ds; if (sBefore < ps && a.s >= ps) { a.s = pt.i1 * T.ds; a.roadPrev = null; a.warped = true } }
  poseAI(a, dt, (a.d - prevD) / Math.max(1e-3, a.v * dt))
  if (!a.air && a.v > 15) for (const Lp of T.loops) if (a.idx === Lp.i0 && a.loopCool !== Lp) { a.loop = { L: Lp, th: 0, d0: a.d }; a.loopCool = Lp }
  if (a.loopCool && T.loops.every(Lp => Math.abs(a.idx - Lp.i0) > 30)) a.loopCool = null
}
function stepAILoop(a, dt) {
  const Lp = a.loop
  Lp.th += Math.max(10, a.v) / Lp.L.r * dt
  const th = Math.min(Lp.th, Math.PI * 2), p = loopPose(Lp.L, Lp.d0, th)
  a.x = p.x; a.y = p.y; a.z = p.z; a.heading = p.heading; a.pitch = th; a.roll = 0; a.wheelRot += a.v / 0.335 * dt
  if (Lp.th >= Math.PI * 2) { a.loop = null; a.s = (Lp.L.i0 * T.ds + LOOP_ADVANCE) % T.length; a.d = Lp.d0 + LOOP_SHIFT / 2; a.roadPrev = null; a.pitch = 0 }
}

export function poseAI(a, dt, slope) {
  const i = sIdx(a.s), j = T.wrap(i + 1), f = (a.s - i * T.ds) / T.ds
  const x = T.X[i] + (T.X[j] - T.X[i]) * f, z = T.Z[i] + (T.Z[j] - T.Z[i]) * f
  a.idx = i
  a.x = x + T.LX[i] * a.d; a.z = z + T.LZ[i] * a.d
  const road = roadY(i, a.d, f * T.ds) + (a.yOff || 0)
  if (a.roadPrev == null) a.roadPrev = road
  // jumps: leave the road when it falls away faster than gravity
  if (a.air) {
    a.vy3 -= T.gravity * dt; a.y += a.vy3 * dt
    if (a.y <= road) { a.y = road; a.air = false; a.vy3 = 0 }
  } else {
    const vyRoad = (road - a.roadPrev) / Math.max(dt, 1e-4)
    if (dt > 0 && vyRoad < a.vy3 - T.gravity * dt * 1.6 && a.v > 10 && T.jump[i] + T.jump[T.wrap(i - 3)] > 0) { a.air = true; a.vy3 = Math.max(0.5, a.vy3); a.y += a.vy3 * dt }
    else { a.vy3 = dt > 0 ? clamp(vyRoad, -30, 30) : 0; a.y = road }
  }
  a.roadPrev = road
  const yaw = T.head[i] + Math.atan(clamp(slope, -0.3, 0.3))
  a.steer += ((T.curv[i] * 2.6 + (yaw - T.head[i]) * 2) - a.steer) * Math.min(1, dt * 6)
  a.heading = yaw
  const accel = (a.v - (a.prevV ?? a.v)) / Math.max(dt, 1e-3); a.prevV = a.v
  a.pitch = a.air ? Math.atan2(a.vy3, Math.max(8, a.v)) * 0.6 : Math.atan(T.grade[i]) + clamp(accel, -12, 10) * 0.004
  a.roll = T.bank[i] + clamp(a.v * a.v * T.curv[i], -15, 15) * 0.004 + (a.rollOff || 0)
  a.wheelRot += a.v / 0.335 * dt
}

// Car-to-car contact with masses, for any mix of humans (dynamic) and AI /
// online cars (kinematic). Results land on the cars themselves:
//   human.hitRel (biggest bump this frame), human.crashFrom (got wrecked by something heavy),
//   ai.crashReq (a heavy human wrecked it), boss.bossHit, and car.dmg (for demolition derby).
export function collide(cars) {
  const kin = c => c.ai || c.kin
  const pts = (c) => { const sx = Math.sin(c.heading), cz = Math.cos(c.heading), L = kin(c) ? (c.len || 1.25) : (c.spec?.halfW > 1.2 ? 1.6 : 1.25); return [[c.x + sx * L, c.z + cz * L], [c.x - sx * L, c.z - cz * L]] }
  const rad = c => (kin(c) ? (c.halfW || 1) : (c.spec?.halfW || 1)) * 1.05
  const mass = c => (kin(c) ? (c.mass || 1) : (c.spec?.smash || 1))
  const all = cars.filter(c => !c.crash && !(c.ghostT > 0) && !c.out && !c.loop)
  for (const c of all) { c.hitRel = 0 }
  for (let m = 0; m < all.length; m++) for (let n = m + 1; n < all.length; n++) {
    const A = all[m], B = all[n]
    if (Math.abs((A.y || 0) - (B.y || 0)) > 2.2) continue
    if ((A.x - B.x) ** 2 + (A.z - B.z) ** 2 > 64) continue
    let touched = false
    for (const pa of pts(A)) for (const pb of pts(B)) {
      if (touched) break
      const dx = pb[0] - pa[0], dz = pb[1] - pa[1], d = Math.hypot(dx, dz), R = rad(A) + rad(B)
      if (d >= R || d < 1e-4) continue
      touched = true
      const nx = dx / d, nz = dz / d, pen = R - d
      const mA = mass(A), mB = mass(B), wA = mB / (mA + mB), wB = mA / (mA + mB)
      push(A, -nx * pen * wA, -nz * pen * wA)
      push(B, nx * pen * wB, nz * pen * wB)
      const va = vel(A), vb = vel(B)
      const vn = (vb[0] - va[0]) * nx + (vb[1] - va[1]) * nz
      if (vn < 0) {
        const j = -vn * 1.2, rel = -vn
        kick(A, -nx * j * wA, -nz * j * wA); kick(B, nx * j * wB, nz * j * wB)
        A.dmg = (A.dmg || 0) + rel * wA * 2.2; B.dmg = (B.dmg || 0) + rel * wB * 2.2
        A.lastHitBy = B; B.lastHitBy = A
        for (const [me, other, sx, sz] of [[A, B, nx, nz], [B, A, -nx, -nz]]) {
          if (kin(me)) {
            if (!kin(other) && mass(other) >= mass(me) * 1.8 && rel > 6) me.crashReq = { rel, nx: -sx, nz: -sz, by: other }
            if (me.boss && !kin(other) && rel > 9 && (other.boosting || mass(other) > 2)) me.bossHit = (me.bossHit || 0) + 1
          } else {
            me.hitRel = Math.max(me.hitRel || 0, rel)
            if (mass(other) >= mass(me) * 1.8 && rel > 8) me.crashFrom = { other, rel, nx: sx, nz: sz }
          }
        }
      }
    }
  }
}
function vel(c) {
  if (c.ai || c.kin) return [Math.sin(c.heading) * c.v, Math.cos(c.heading) * c.v]
  const sh = Math.sin(c.heading), ch = Math.cos(c.heading)
  return [c.vx * sh + c.vy * ch, c.vx * ch - c.vy * sh]
}
function push(c, dx, dz) {
  if (c.ai || c.kin) { const i = c.idx; c.d = clamp(c.d + dx * T.LX[i] + dz * T.LZ[i], -T.WD + 1, T.WD - 1); const ds = dx * Math.sin(T.head[i]) + dz * Math.cos(T.head[i]); c.s = (c.s + ds + T.length) % T.length; c.x += dx; c.z += dz }
  else { c.x += dx; c.z += dz }
}
function kick(c, dvx, dvz) {
  if (c.ai || c.kin) { const i = c.idx; c.v = Math.max(0, c.v + dvx * Math.sin(T.head[i]) + dvz * Math.cos(T.head[i])); c.d += (dvx * T.LX[i] + dvz * T.LZ[i]) * 0.15 }
  else { const sh = Math.sin(c.heading), ch = Math.cos(c.heading); c.vx += dvx * sh + dvz * ch; c.vy += dvx * ch - dvz * sh; c.r += (Math.random() - 0.5) * 0.3 }
}
