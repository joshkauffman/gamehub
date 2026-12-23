// ── Car physics: bicycle model with Pacejka-style tyres, jumps and nitro ──
// Pure math (no THREE/DOM). Local frame: x forward, y left, yaw rate r > 0 = turning left.
import { project, roadY, surfaceAt, T, loopPose } from './track.js'
import { clamp } from './noise.js'
import { specFor } from './cars.js'

const G = 9.81
const TQ = [[800, 300], [2000, 400], [3500, 460], [5000, 490], [6500, 470], [7400, 435], [8000, 400]]
export function torqueAt(rpm, S) {
  if (S.curve === 'ev') {
    // electric: flat torque, then constant power
    const w = Math.max(rpm, 1) * 2 * Math.PI / 60
    return Math.min(950, 720000 / w) * S.torqueMul
  }
  const r = rpm * 7800 / S.redline
  let t = TQ[TQ.length - 1][1]
  if (r <= TQ[0][0]) t = TQ[0][1]
  else for (let i = 1; i < TQ.length; i++) if (r <= TQ[i][0]) { const [r0, t0] = TQ[i - 1], [r1, t1] = TQ[i]; t = t0 + (t1 - t0) * (r - r0) / (r1 - r0); break }
  return t * S.torqueMul
}
const pacejka = (alpha, s) => Math.sin(s.C * Math.atan(s.B * alpha - s.E * (s.B * alpha - Math.atan(s.B * alpha))))

export function createCar(pose, carId = 'gt') {
  const spec = specFor(carId)
  return {
    spec, carId,
    x: pose.x, z: pose.z, y: pose.y ?? roadY(pose.i, pose.d), heading: pose.heading,
    vx: 0, vy: 0, r: 0, ax: 0, ay: 0, vy3: 0, air: false, airT: 0, roadPrev: null,
    steer: 0, gear: 1, rpm: spec.idle, shiftT: 0, limiterT: 0,
    idx: pose.i, d: pose.d, s: pose.s, surface: 'asphalt', surfL: 'asphalt', surfR: 'asphalt',
    slipF: 0, slipR: 0, beta: 0, wheelspin: 0, lockup: 0, wheelRot: 0, pitch: 0, roll: 0, bump: 0,
    hit: 0, brakeLight: 0, reverseHold: 0, tcCut: 0, nitro: 0.5, boosting: false,
    fxGrip: 1, fxDrag: 0, fxCap: 999, events: [], speed: 0,
  }
}

// input: { throttle, brake, steer (-1..1, left +), handbrake, shiftUp, shiftDown, nitro }
// opts: { auto, tc, abs, assist: 'grip'|'drift'|'off', gripMul }
export function stepCar(c, input, opts, dt) {
  const S = c.spec, L = S.a + S.b, W = opts.world
  if (c.loop) return c.loop.W ? stepLoopW(c, input, dt) : stepLoop(c, input, dt)
  const speed = Math.hypot(c.vx, c.vy)

  // ── Gearbox ──
  c.shiftT = Math.max(0, c.shiftT - dt)
  const nG = S.gears.length
  const ratio = g => (g > 0 ? S.gears[g - 1] : g < 0 ? -S.reverse : 0) * S.final
  const rpmFor = g => Math.abs(c.vx) / S.wheelR * Math.abs(ratio(g)) * 60 / (2 * Math.PI)
  if (opts.auto || nG === 1) {
    if (c.gear > 0 && c.shiftT <= 0) {
      if (c.rpm > S.redline - 250 && c.gear < nG && input.throttle > 0.2) shift(c, c.gear + 1)
      else if (c.gear > 1 && rpmFor(c.gear - 1) < (input.brake > 0.2 ? S.redline - 1500 : S.redline * 0.58 + input.throttle * S.redline * 0.25)) shift(c, c.gear - 1)
    }
    if (speed < 0.6 && input.brake > 0.5 && input.throttle < 0.1) { c.reverseHold += dt; if (c.reverseHold > 0.45 && c.gear !== -1) shift(c, -1) }
    else c.reverseHold = 0
    if (c.gear === -1 && input.throttle > 0.1 && c.vx > -0.5) shift(c, 1)
  } else {
    if (input.shiftUp && c.gear < nG) shift(c, c.gear === -1 ? 0 : c.gear + 1)
    if (input.shiftDown && c.gear > -1) {
      const g = c.gear - 1
      if (g <= 0 || rpmFor(g) < S.limiter + 300 || speed < 2) shift(c, g)
    }
  }
  let throttle = input.throttle, brake = input.brake
  if ((opts.auto || nG === 1) && c.gear === -1) { throttle = input.brake; brake = input.throttle }

  // ── Engine ──
  const gr = ratio(c.gear)
  let engineRpm = Math.abs(c.vx) / S.wheelR * 60 / (2 * Math.PI) * Math.abs(gr)
  const freeRev = S.idle + throttle * (S.redline - 2200)
  if (S.curve !== 'ev') {
    const launch = c.gear === 0 ? 1 : clamp(1 - (engineRpm - S.idle) / 1800, 0, 1)
    engineRpm = Math.max(engineRpm, engineRpm * (1 - launch) + Math.max(S.idle, freeRev * 0.7) * launch)
    if (c.gear === 0) engineRpm = freeRev
  }
  c.rpm += (engineRpm - c.rpm) * Math.min(1, dt * (c.gear === 0 ? 6 : 25))
  let thr = throttle
  if (c.shiftT > 0) thr = 0
  if (c.rpm >= S.limiter) c.limiterT = 0.07
  if (c.limiterT > 0) { c.limiterT -= dt; thr = 0 }
  thr = Math.max(0, thr - c.tcCut)
  let driveF = c.gear === 0 ? 0 : torqueAt(c.rpm, S) * thr * gr * S.eff / S.wheelR
  if (c.gear !== 0 && thr < 0.05 && Math.abs(c.vx) > 1) driveF -= Math.sign(c.vx) * (c.rpm / S.redline) * 0.12 * Math.abs(gr) * 60 / S.wheelR * (1 - throttle)
  // nitro: a rocket shove on top of the engine
  c.boosting = !!(input.nitro && c.nitro > 0.01 && c.gear > 0 && !c.air)
  let nitroF = 0
  if (c.boosting) { nitroF = S.mass * S.nitro; c.nitro = Math.max(0, c.nitro - dt / (S.nitroTime || 3.5)) }

  // ── Surface ──
  let p = null, sL, sR
  if (W) {
    const lx = Math.cos(c.heading) * S.track * 0.45, lz = -Math.sin(c.heading) * S.track * 0.45
    const a = W.ground(c.x + lx, c.z + lz, c.y, opts.hover); sL = { mu: a.mu, drag: a.drag, bump: a.bump, type: a.type }
    const b = W.ground(c.x - lx, c.z - lz, c.y, opts.hover); sR = { mu: b.mu, drag: b.drag, bump: b.bump, type: b.type }
  } else {
    p = project(c.x, c.z, c.idx)
    c.idx = p.i; c.d = p.d; c.s = p.s
    const latL = p.d + S.track / 2 * 0.9, latR = p.d - S.track / 2 * 0.9
    sL = surfaceAt(p.i, latL); sR = surfaceAt(p.i, latR)
  }
  const off = S.offroad
  const smu = x => x + (1 - x) * off * 0.75
  let mu = (smu(sL.mu) + smu(sR.mu)) / 2
  const sdrag = (sL.drag + sR.drag) / 2 * (1 - off)
  c.surfL = sL.type; c.surfR = sR.type
  c.surface = Math.min(sL.mu, sR.mu) < 0.8 ? (sL.mu < sR.mu ? sL.type : sR.type) : (sL.type === 'curb' || sR.type === 'curb' ? 'curb' : 'asphalt')
  c.bump = Math.max(sL.bump, sR.bump) * (1 - off * 0.6)
  mu *= (W ? 1 : T.mu) * (opts.gripMul ?? 1) * c.fxGrip

  // ── Loads ──
  const v2 = c.vx * c.vx
  const down = 0.5 * 1.225 * S.clA * v2
  const ax = clamp(c.ax, -14, 12)
  let Fzf = S.mass * G * S.b / L - S.mass * ax * S.h / L + down * 0.45
  let Fzr = S.mass * G * S.a / L + S.mass * ax * S.h / L + down * 0.55
  Fzf = Math.max(Fzf, 800); Fzr = Math.max(Fzr, 800)

  // ── Steering ──
  const maxLock = S.lock / (1 + speed / S.lockV)
  let steerIn = input.steer
  const beta = Math.atan2(c.vy, Math.max(Math.abs(c.vx), 1))
  c.beta = beta
  if (opts.assist === 'drift' && speed > 6) {
    // automatic counter-steer: points the wheels into the slide
    steerIn = clamp(steerIn + clamp(beta / maxLock, -1, 1) * 0.55 * Math.min(1, Math.max(0, Math.abs(beta) - 0.04) * 8), -1, 1)
  }
  c.steer = steerIn * maxLock

  // ── Tyres ──
  const vxa = Math.max(Math.abs(c.vx), 2.5)
  const dir = c.vx < -0.1 ? -1 : 1
  const alphaF = Math.atan2(c.vy + S.a * c.r, vxa) - c.steer * dir
  const alphaR = Math.atan2(c.vy - S.b * c.r, vxa)
  const tyreF = { B: S.B * 0.88, C: S.C, E: S.E }, tyreR = { B: S.B * 1.12, C: S.C, E: S.E }
  const sens = w => Math.max(0.6, 1 - 0.2 * (w / (S.mass * 2.5) - 1))
  const latT = S.mass * Math.min(Math.abs(c.ay), 16) * S.h / S.track
  const axleCap = (Fz, dF) => { const w1 = Math.max(0, Fz / 2 + dF), w2 = Math.max(0, Fz / 2 - dF); return w1 * sens(w1) + w2 * sens(w2) }
  const airK = c.air ? 0 : 1
  const capF = S.mu * mu * axleCap(Fzf, latT * 0.66) * airK + 1e-3
  const capR = S.mu * S.rearGrip * mu * axleCap(Fzr, latT * 0.34) * (1 - 0.55 * input.handbrake) * airK + 1e-3
  let FyF = -capF * pacejka(alphaF, tyreF)
  let FyR = -capR * pacejka(alphaR, tyreR)
  const spare = (cap, fy, floor) => Math.max(cap * floor, Math.sqrt(Math.max(0, (cap * 0.97) ** 2 - fy * fy)))

  // ── Longitudinal ──
  const sv = Math.sign(c.vx || 1)
  let bF = brake * S.brakeForce * S.brakeBias * sv
  let bR = brake * S.brakeForce * (1 - S.brakeBias) * sv + input.handbrake * S.mass * 4 * sv
  if (Math.abs(c.vx) < 0.3 && brake + input.handbrake > 0 && !c.air) { bF = bR = 0; c.vx *= Math.max(0, 1 - dt * 8); c.vy *= Math.max(0, 1 - dt * 8) }
  c.lockup = 0
  if (opts.abs) {
    const mF = spare(capF, FyF, 0.45), mR = spare(capR, FyR, 0.3)
    bF = clamp(bF, -mF, mF); bR = clamp(bR, -mR, mR)
  } else {
    if (Math.abs(bF) > capF) { c.lockup = 1; bF = sv * capF * 0.82 }
    if (Math.abs(bR) > capR) { c.lockup = 1; bR = sv * capR * 0.82 }
  }
  // split drive between axles (awd = share sent to the front)
  const dF = driveF * S.awd, dR = driveF * (1 - S.awd)
  let FxR = dR - bR, FxF = dF - bF
  c.wheelspin = 0
  const drifting = opts.assist === 'drift' && Math.abs(beta) > 0.12
  const tcOn = opts.tc && !drifting
  const capRx = tcOn ? spare(capR, FyR, 0.35) : capR * 0.98
  if (Math.abs(FxR) > capRx && thr > 0 && dR !== 0) {
    if (tcOn) { c.tcCut = Math.min(0.9, c.tcCut + dt * 4); FxR = Math.sign(FxR) * capRx }
    else { c.wheelspin = clamp((Math.abs(FxR) - capR) / capR + 0.3, 0, 1.5); FxR = Math.sign(FxR) * capR * 0.85 }
  } else c.tcCut = Math.max(0, c.tcCut - dt * 3)
  const capFx = opts.tc ? spare(capF, FyF, 0.35) : capF * 0.98
  if (Math.abs(FxF) > capFx && dF !== 0) FxF = Math.sign(FxF) * capFx

  const remF = Math.sqrt(Math.max(0.15, 1 - (FxF / capF) ** 2)), remR = Math.sqrt(Math.max(0.15, 1 - (FxR / capR) ** 2))
  FyF *= remF; FyR *= remR * (c.wheelspin > 0 ? 0.75 : 1) * (c.lockup ? 0.6 : 1)
  c.slipF = Math.abs(alphaF); c.slipR = Math.abs(alphaR)

  // ── Resistances ──
  const drag = 0.5 * 1.225 * S.cda * c.vx * Math.abs(c.vx)
  const roll = c.air ? 0 : (12 + sdrag * 16) * c.vx * (1 + sdrag * 3) + sdrag * S.mass * G * 0.35 * Math.sign(c.vx) * Math.min(1, Math.abs(c.vx)) + c.fxDrag * c.vx * S.mass
  const gradeF = c.air ? 0 : W ? S.mass * G * (c.gradeW || 0) : S.mass * G * (T.grade[p.i] * Math.cos(c.heading - T.head[p.i]))

  const cs = Math.cos(c.steer), sn = Math.sin(c.steer)
  const Fx = FxR + FxF * cs - FyF * sn - drag - roll - gradeF + nitroF
  const Fy = FyR + FyF * cs + FxF * sn
  const ax2 = Fx / S.mass, ay2 = Fy / S.mass
  const rdot = (S.a * (FyF * cs + FxF * sn) - S.b * FyR) / S.Iz
  c.vx += (ax2 + c.vy * c.r) * dt
  c.vy += (ay2 - c.vx * c.r) * dt
  c.r += rdot * dt
  if (c.air) c.r *= 1 - Math.min(1, dt * 0.8)
  if (Math.abs(c.vx) > c.fxCap) c.vx -= Math.sign(c.vx) * Math.min(Math.abs(c.vx) - c.fxCap, 14 * dt)
  if (speed < 4 && !c.air) {
    const k = 1 - speed / 4
    const rKin = c.vx * Math.tan(c.steer) / L
    c.r += (rKin - c.r) * Math.min(1, dt * 12 * k)
    c.vy *= 1 - Math.min(1, dt * 6 * k)
  }
  // assists
  if (!c.air && speed > 6) {
    if (opts.assist === 'grip' && Math.abs(beta) > 0.1) {
      const k = Math.min(1, (Math.abs(beta) - 0.1) * 5)
      c.r += beta * 3.0 * dt * k
      if (c.r * beta < 0) c.r *= 1 - Math.min(1, dt * 2 * k)
      c.tcCut = Math.max(c.tcCut, Math.min(0.6, (Math.abs(beta) - 0.1) * 3))
    } else if (opts.assist === 'drift') {
      // hold slides between ~15° and ~45°, never let it spin round
      const ab = Math.abs(beta)
      if (ab > 0.5) { const k = Math.min(1, (ab - 0.5) * 6); c.r += beta * 5 * dt * k; if (c.r * beta < 0) c.r *= 1 - Math.min(1, dt * 4 * k) }
      if (ab > 0.15) c.vy *= 1 - Math.min(1, dt * 0.25)
    }
  }
  c.ax += (ax2 - c.ax) * Math.min(1, dt * 10)
  c.ay += (c.vx * c.r - c.ay) * Math.min(1, dt * 10)
  c.heading += c.r * dt
  const sh = Math.sin(c.heading), ch = Math.cos(c.heading)
  c.x += (c.vx * sh + c.vy * ch) * dt
  c.z += (c.vx * ch - c.vy * sh) * dt
  c.wheelRot += c.vx / S.wheelR * dt * (c.wheelspin > 0 ? 1.6 : 1) * (c.lockup && brake > 0.5 ? 0 : 1)
  c.brakeLight = brake > 0.05 ? 1 : 0

  // ── Barriers ──
  c.hit = Math.max(0, c.hit - dt * 3)
  if (W) worldWalls(c, W, opts, dt, sh, ch)
  const p2 = W ? null : project(c.x, c.z, c.idx)
  const lim = W ? 0 : T.WD - S.halfW
  if (!W && Math.abs(p2.d) > lim) {
    const side = Math.sign(p2.d), i = p2.i
    const push = Math.abs(p2.d) - lim
    c.x -= T.LX[i] * side * push; c.z -= T.LZ[i] * side * push
    const wvx = c.vx * sh + c.vy * ch, wvz = c.vx * ch - c.vy * sh
    const nx = T.LX[i] * side, nz = T.LZ[i] * side
    const vn = wvx * nx + wvz * nz
    if (vn > 0) {
      const tvx = wvx - vn * nx, tvz = wvz - vn * nz
      const scrape = Math.max(0.6, 1 - vn * 0.04)
      const nwx = tvx * scrape - vn * nx * 0.25, nwz = tvz * scrape - vn * nz * 0.25
      c.vx = nwx * sh + nwz * ch; c.vy = nwx * ch - nwz * sh
      c.r *= 0.4
      c.r += -side * vn * 0.06 * Math.sign(c.vx)
      c.hit = Math.min(1, Math.max(c.hit, vn / 15))
      if (vn > S.crashV && !T.def.softWalls) c.events.push({ type: 'crash', cause: 'wall', strength: vn, nx, nz })
      else if (T.def.softWalls && vn > 6) { c.vx += (-vn * nx * 0.5) * sh + (-vn * nz * 0.5) * ch; c.events.push({ type: 'boing', strength: vn }) }
      else if (vn > 4) c.events.push({ type: 'scrape', strength: vn })
    }
  }

  // ── Ride height, jumps, pitch & roll ──
  const grav = W ? (c.underwater ? 3.2 : G) : T.gravity
  if (!W) c.idx = project(c.x, c.z, c.idx).i
  const fx = sh, fz = ch, lx = ch, lz = -sh
  const hAt = W ? (ox, oz) => W.ground(c.x + ox, c.z + oz, c.y + 0.2, opts.hover).h : (ox, oz) => { const q = project(c.x + ox, c.z + oz, c.idx); return roadY(q.i, q.d, q.along) }
  const hf = hAt(fx * 1.3, fz * 1.3), hb = hAt(-fx * 1.3, -fz * 1.3)
  const hl = hAt(lx * 0.8, lz * 0.8), hr = hAt(-lx * 0.8, -lz * 0.8)
  const road = (hf + hb + hl + hr) / 4
  const roadPitch = Math.atan2(hf - hb, 2.6), roadRoll = Math.atan2(hl - hr, 1.6)
  if (c.roadPrev == null) c.roadPrev = road
  if (W) c.gradeW = clamp((hf - hb) / 2.6, -0.8, 0.8)
  if (c.air) {
    c.vy3 -= grav * dt; c.y += c.vy3 * dt; c.airT += dt
    if (opts.airControl) {
      // stunt mode: spin with steering, flip with gas/brake
      c.r += input.steer * 3.2 * dt; c.airSpin = (c.airSpin || 0) + c.r * dt
      c.airFlip = (c.airFlip || 0) + (input.brake - input.throttle) * 4.2 * dt
    }
    c.pitch += (Math.atan2(c.vy3, Math.max(8, Math.abs(c.vx))) * 0.6 + (c.airFlip || 0) - c.pitch) * Math.min(1, dt * (opts.airControl ? 8 : 1.5))
    c.roll *= 1 - Math.min(1, dt * 2)
    if (c.y <= road) {
      const v = -c.vy3, flip = c.airFlip || 0, rem = ((flip % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI
      const bad = opts.airControl ? Math.abs(rem) : Math.abs(c.pitch - roadPitch)
      c.events.push({ type: 'land', strength: v, airT: c.airT, flips: Math.round(Math.abs(flip) / (Math.PI * 2)), spins: Math.round(Math.abs(c.airSpin || 0) / (Math.PI * 2)), clean: bad < 0.9 })
      if (v > 18 + (S.crashV - 21) * 0.5 || (bad > 0.9 && v > 6)) c.events.push({ type: 'crash', cause: 'landing', strength: Math.max(v, 18), nx: 0, nz: 0 })
      c.airFlip = 0; c.airSpin = 0
      c.y = road; c.air = false; c.vy3 = 0; c.airT = 0
      c.hit = Math.min(1, Math.max(c.hit, v / 14))
    }
  } else {
    const vyRoad = (road - c.roadPrev) / dt
    if (W ? (vyRoad < c.vy3 - 2.5 && speed > 6) || road < c.y - 0.8 : vyRoad < c.vy3 - T.gravity * dt * 1.6 && speed > 10 && T.jump[c.idx] + T.jump[T.wrap(c.idx - 3)] > 0) {
      c.air = true; c.airT = 0
      c.vy3 = W ? Math.min(c.vy3, speed * 0.9) : Math.max(c.vy3, 0.5)
      c.y += c.vy3 * dt
    } else {
      c.vy3 = W ? c.vy3 + (clamp(vyRoad, -30, 30) - c.vy3) * Math.min(1, dt * 25) : clamp(vyRoad, -30, 30); c.y = road
      c.pitch = roadPitch + clamp(c.ax, -12, 12) * 0.0045
      c.roll = roadRoll + clamp(c.ay, -15, 15) * 0.004
    }
  }
  c.roadPrev = road
  c.speed = Math.hypot(c.vx, c.vy)
  // loop-the-loops: hit one fast enough and you go all the way round
  if (W && !c.air) for (const Lp of W.loops) {
    const dx = c.x - Lp.x, dz = c.z - Lp.z
    if (dx * dx + dz * dz < 16 && c.vx > 14 && Math.cos(c.heading - Lp.heading) > 0.8 && c.loopCool !== Lp) { c.loop = { W: true, L: Lp, th: 0, v: c.vx }; c.loopCool = Lp; c.events.push({ type: 'loopStart' }); break }
    if (c.loopCool === Lp && dx * dx + dz * dz > 900) c.loopCool = null
  }
  if (!W && !c.air) for (const Lp of T.loops) {
    const di = c.idx - Lp.i0
    if (di >= -1 && di <= 1 && c.vx > 15 && Math.abs(c.d) < T.RH - 1 && Math.cos(c.heading - T.head[Lp.i0]) > 0.7 && c.loopCool !== Lp) {
      c.loop = { L: Lp, th: 0, v: c.vx, d0: c.d }; c.loopCool = Lp; c.events.push({ type: 'loopStart' }); break
    }
    if (c.loopCool === Lp && Math.abs(di) > 30) c.loopCool = null
  }
  return c
}

function stepLoop(c, input, dt) {
  const Lp = c.loop, S = c.spec
  // a bit slower at the top, faster at the bottom; nitro still works
  const h = Lp.L.r * (1 - Math.cos(Lp.th))
  const v = Math.max(9, Math.sqrt(Math.max(0, Lp.v * Lp.v - 2 * 9.81 * h * 0.35))) + (input.nitro && c.nitro > 0 ? 6 : 0)
  if (input.nitro && c.nitro > 0) c.nitro = Math.max(0, c.nitro - dt / (S.nitroTime || 3.5))
  Lp.th += v / Lp.L.r * dt
  const done = Lp.th >= Math.PI * 2
  const p = loopPose(Lp.L, Lp.d0, Math.min(Lp.th, Math.PI * 2))
  c.x = p.x; c.y = p.y; c.z = p.z; c.heading = p.heading; c.pitch = done ? 0 : Math.min(Lp.th, Math.PI * 2); c.roll = 0
  c.vy = 0; c.r = 0; c.vx = Lp.v; c.wheelRot += v / S.wheelR * dt; c.speed = v; c.air = false
  if (done) { c.loop = null; c.roadPrev = null; c.vy3 = 0; const q = project(c.x, c.z, c.idx); c.idx = q.i; c.d = q.d; c.s = q.s; c.y = roadY(q.i, q.d); c.events.push({ type: 'loop' }) }
  return c
}

// walls, buildings, trees and cliffs in the open world
function worldWalls(c, W, opts, dt, sh, ch) {
  const S = c.spec, r = S.halfW + 0.1, len = (S.a + S.b) / 2 + 0.5
  for (const k of [1, -1, 0]) {
    const b = W.block(c.x + sh * len * k, c.z + ch * len * k, c.y, r, 1.3)
    if (!b) continue
    const nx = b.nx, nz = b.nz
    const wvx = c.vx * sh + c.vy * ch, wvz = c.vx * ch - c.vy * sh
    const vn = wvx * nx + wvz * nz
    const push = b.pen > 0 ? Math.min(b.pen, 1.5) : Math.max(0, vn * dt) + 0.03
    c.x -= nx * push; c.z -= nz * push
    if (vn > 0) {
      const tvx = wvx - vn * nx, tvz = wvz - vn * nz
      const scrape = Math.max(0.6, 1 - vn * 0.04)
      const nwx = tvx * scrape - vn * nx * 0.25, nwz = tvz * scrape - vn * nz * 0.25
      c.vx = nwx * sh + nwz * ch; c.vy = nwx * ch - nwz * sh
      c.r *= 0.4
      c.hit = Math.min(1, Math.max(c.hit, vn / 15))
      if (vn > S.crashV * (opts.crashMul || 1)) c.events.push({ type: 'crash', cause: 'wall', strength: vn, nx, nz, solid: b.solid })
      else if (vn > 4) c.events.push({ type: 'scrape', strength: vn, solid: b.solid })
    }
  }
}

function stepLoopW(c, input, dt) {
  const Lp = c.loop, L = Lp.L, S = c.spec
  const h = L.r * (1 - Math.cos(Lp.th))
  const v = Math.max(9, Math.sqrt(Math.max(0, Lp.v * Lp.v - 2 * 9.81 * h * 0.35))) + (input.nitro && c.nitro > 0 ? 6 : 0)
  if (input.nitro && c.nitro > 0) c.nitro = Math.max(0, c.nitro - dt / (S.nitroTime || 3.5))
  Lp.th += v / L.r * dt
  const th = Math.min(Lp.th, Math.PI * 2), done = Lp.th >= Math.PI * 2
  const fx = Math.sin(L.heading), fz = Math.cos(L.heading), lx = Math.cos(L.heading), lz = -Math.sin(L.heading)
  const f = L.r * Math.sin(th), side = L.shift * th / (Math.PI * 2)
  c.x = L.x + fx * f + lx * side; c.z = L.z + fz * f + lz * side; c.y = L.y + L.r * (1 - Math.cos(th))
  c.heading = L.heading; c.pitch = done ? 0 : th; c.roll = 0
  c.vy = 0; c.r = 0; c.vx = Lp.v; c.wheelRot += v / S.wheelR * dt; c.speed = v; c.air = false
  if (done) { c.loop = null; c.roadPrev = null; c.vy3 = 0; c.y = L.y; c.events.push({ type: 'loop' }) }
  return c
}

function shift(c, g) {
  if (g === c.gear) return
  c.gear = g
  c.shiftT = c.spec.curve === 'ev' ? 0 : g > 0 ? 0.08 : 0.25
}

export function resetCar(c) {
  const i = c.idx, d = clamp(c.d, -T.RH + 2, T.RH - 2)
  c.x = T.X[i] + T.LX[i] * d; c.z = T.Z[i] + T.LZ[i] * d
  c.heading = T.head[i]; c.vx = c.vy = c.r = 0; c.ax = c.ay = 0; c.gear = 1; c.tcCut = 0
  c.air = false; c.vy3 = 0; c.roadPrev = null; c.y = roadY(i, d); c.pitch = c.roll = 0
}

export const kph = c => Math.abs(c.vx) * 3.6
