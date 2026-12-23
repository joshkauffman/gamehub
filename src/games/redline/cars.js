// ── The garage: every car you can drive ──
// Physics numbers feed car.js; `model` picks the body in models.js.
const base = {
  mass: 1380, a: 1.22, b: 1.40, h: 0.48, wheelR: 0.335, track: 1.62, halfW: 1.0, ride: 0,
  gears: [3.15, 2.18, 1.65, 1.31, 1.08, 0.89], reverse: 3.0, final: 3.7, eff: 0.9,
  idle: 950, redline: 7800, limiter: 8000, curve: 'v8', torqueMul: 1,
  cda: 0.64, clA: 1.1, brakeForce: 24000, brakeBias: 0.66,
  mu: 1.42, B: 9.5, C: 1.85, E: 0.95, rearGrip: 1.08, lock: 0.62, lockV: 45,
  awd: 0, offroad: 0, nitro: 8.5, crashV: 17, smash: 1, cyl: 8, pitch: 1,
}

export const CARS = [
  { id: 'gt', name: 'Redline GT', blurb: 'Balanced front-engine GT. Fast, grippy and easy to drift.', hp: 640, model: 'gt', color: 0xb3110e,
    spec: { torqueMul: 1.45 } },
  { id: 'super', name: 'Vortex S', blurb: 'Mid-engine supercar. Huge downforce, brutal speed.', hp: 780, model: 'super', color: 0xe8661a,
    spec: { mass: 1300, torqueMul: 1.75, mu: 1.52, clA: 1.7, cda: 0.6, final: 3.45, a: 1.38, b: 1.24, rearGrip: 1.14, redline: 8600, limiter: 8800, pitch: 1.15 } },
  { id: 'rally', name: 'Dirtfox R', blurb: 'All-wheel-drive rally car. Loves dirt, snow and jumps.', hp: 520, model: 'rally', color: 0x1d5fd1,
    spec: { mass: 1250, torqueMul: 1.15, awd: 0.45, mu: 1.36, offroad: 0.8, final: 4.2, gears: [3.3, 2.3, 1.75, 1.38, 1.12, 0.94], lock: 0.68, crashV: 20, cyl: 4, pitch: 1.6, ride: 0.06 } },
  { id: 'muscle', name: 'Stallion V8', blurb: 'Old-school muscle. Massive power, tail-happy, born to drift.', hp: 880, model: 'muscle', color: 0x12301f,
    spec: { mass: 1650, torqueMul: 2.0, mu: 1.3, rearGrip: 0.98, final: 3.3, clA: 0.5, cda: 0.75, redline: 6800, limiter: 7000, lock: 0.66, pitch: 0.8 } },
  { id: 'truck', name: 'Crushzilla', blurb: 'A monster truck. Drives over anything and flattens cars.', hp: 1100, model: 'truck', color: 0x7b2cbf,
    spec: { mass: 3200, torqueMul: 3.6, wheelR: 0.85, ride: 0.75, h: 1.3, track: 2.3, halfW: 1.45, a: 1.5, b: 1.5, awd: 0.5, mu: 1.2, offroad: 1,
      final: 4.6, gears: [3.0, 2.0, 1.5, 1.15, 0.95], cda: 1.6, clA: 0, brakeForce: 52000, crashV: 32, smash: 3.5, lock: 0.6, lockV: 40, pitch: 0.6, nitro: 7 } },
  { id: 'hyper', name: 'Ion Hyper', blurb: 'Electric hypercar. Silent, instant torque, absurd launch.', hp: 1300, model: 'hyper', color: 0xd8d8d2,
    spec: { mass: 1750, curve: 'ev', torqueMul: 1, gears: [6.2], final: 1, redline: 16000, limiter: 16500, idle: 0, mu: 1.58, clA: 1.5, cda: 0.55, awd: 0.4, cyl: 0, a: 1.3, b: 1.3 } },
  { id: 'hatch', name: 'Pocket Rocket', blurb: 'A tiny front-drive hatchback. Slow-ish but nimble and fun.', hp: 330, model: 'hatch', color: 0xf2c230,
    spec: { mass: 980, torqueMul: 0.75, awd: 1, mu: 1.38, rearGrip: 1.0, a: 1.05, b: 1.45, final: 4.1, lock: 0.72, track: 1.5, halfW: 0.9, redline: 7200, limiter: 7400, cyl: 4, pitch: 1.4, clA: 0.4, cda: 0.62 } },
]

export function specFor(id) {
  const c = CARS.find(k => k.id === id) || CARS[0]
  const s = { ...base, ...c.spec }
  s.Iz = s.mass * (s.a + s.b) ** 2 * 0.3
  return s
}
export const carById = id => CARS.find(k => k.id === id) || CARS[0]
