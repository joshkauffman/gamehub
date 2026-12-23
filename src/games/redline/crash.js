// ── Big crashes: a little rigid-body tumble (flips, rolls, bounces) ──
// Used for the player and for AI cars that get wrecked.
import * as THREE from 'three'
import { project, roadY, T } from './track.js'

const G = 9.81
const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _n = new THREE.Vector3(0, 1, 0), _w = new THREE.Vector3(), _t = new THREE.Vector3()

// Box corners of a car (half sizes), local frame: +z forward, +x left
function corners(half) {
  const out = []
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) out.push(new THREE.Vector3(x * half.x, y * half.y + half.y, z * half.z))
  return out
}

// Start a tumble. vel = world velocity, kick = extra impulse direction (world).
export function startCrash(obj, { x, y, z, heading, pitch = 0, roll = 0 }, vel, kick, strength, half = { x: 0.95, y: 0.6, z: 2.2 }) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, heading, roll, 'YXZ'))
  const v = new THREE.Vector3(vel.x, vel.y, vel.z)
  const k = Math.min(1.6, strength / 20)
  // launch up and away from the hit, plus a random spin
  v.addScaledVector(new THREE.Vector3(kick.x, 0, kick.z), -4 * k)
  v.y += 3 + 5 * k
  const w = new THREE.Vector3((Math.random() - 0.5) * 6 * k, (Math.random() - 0.5) * 4 * k, (Math.random() - 0.5) * 9 * k + (Math.random() < 0.5 ? -4 : 4) * k)
  obj.crash = { t: 0, pos: new THREE.Vector3(x, y + 0.1, z), vel: v, q, w, half, pts: corners(half), idx: obj.idx ?? 0, still: 0 }
  return obj.crash
}

// Advance a tumble; returns true when the car has come to rest (or time ran out).
export function stepCrash(cr, dt, W = null) {
  cr.t += dt
  const steps = 4, h = dt / steps
  const m = 1, Iinv = 1 / 1.6
  for (let s = 0; s < steps; s++) {
    cr.vel.y -= G * h
    cr.pos.addScaledVector(cr.vel, h)
    // integrate orientation
    const wq = new THREE.Quaternion(cr.w.x * h * 0.5, cr.w.y * h * 0.5, cr.w.z * h * 0.5, 0).multiply(cr.q)
    cr.q.x += wq.x; cr.q.y += wq.y; cr.q.z += wq.z; cr.q.w += wq.w; cr.q.normalize()
    let p = null, ground
    if (W) ground = W.ground(cr.pos.x, cr.pos.z, cr.pos.y + 1).h
    else { p = project(cr.pos.x, cr.pos.z, cr.idx); cr.idx = p.i; ground = roadY(p.i, p.d, p.along) }
    // corners against the ground
    let touching = false
    for (const c of cr.pts) {
      _r.copy(c).applyQuaternion(cr.q)
      const py = cr.pos.y + _r.y
      if (py >= ground) continue
      const pen = ground - py
      touching = true
      cr.pos.y += pen * 0.6
      // velocity of this corner
      _w.copy(cr.w).cross(_r); _v.copy(cr.vel).add(_w)
      const vn = _v.dot(_n)
      if (vn < 0) {
        const rxn = _t.copy(_r).cross(_n)
        const denom = 1 / m + rxn.lengthSq() * Iinv
        const j = -(1 + 0.32) * vn / denom
        cr.vel.addScaledVector(_n, j / m)
        cr.w.addScaledVector(rxn, j * Iinv)
        // friction
        const vt = _v.clone().addScaledVector(_n, -vn)
        const vtl = vt.length()
        if (vtl > 1e-3) {
          const jt = Math.min(vtl / denom, 0.55 * j)
          vt.multiplyScalar(1 / vtl)
          cr.vel.addScaledVector(vt, -jt / m)
          cr.w.addScaledVector(_t.copy(_r).cross(vt), -jt * Iinv)
        }
      }
    }
    if (touching) { const k = 1 - h * 1.8; cr.vel.x *= k; cr.vel.z *= k; cr.w.multiplyScalar(1 - h * 0.9) }
    // walls
    if (W) {
      const b = W.block(cr.pos.x, cr.pos.z, cr.pos.y, 1.1, 1.2)
      if (b) { cr.pos.x -= b.nx * (b.pen > 0 ? Math.min(b.pen, 1) : 0.05); cr.pos.z -= b.nz * (b.pen > 0 ? Math.min(b.pen, 1) : 0.05); const vn = cr.vel.x * b.nx + cr.vel.z * b.nz; if (vn > 0) { cr.vel.x -= b.nx * vn * 1.4; cr.vel.z -= b.nz * vn * 1.4 } }
    }
    const lim = W ? 1e9 : T.WD - 1
    if (!W && Math.abs(p.d) > lim) {
      const side = Math.sign(p.d), nx = T.LX[p.i] * side, nz = T.LZ[p.i] * side
      cr.pos.x -= nx * (Math.abs(p.d) - lim); cr.pos.z -= nz * (Math.abs(p.d) - lim)
      const vn = cr.vel.x * nx + cr.vel.z * nz
      if (vn > 0) { cr.vel.x -= nx * vn * 1.4; cr.vel.z -= nz * vn * 1.4; cr.w.y += (Math.random() - 0.5) * 3 }
    }
    cr.w.multiplyScalar(1 - h * 0.4)
  }
  if (cr.vel.length() < 1.2 && cr.w.length() < 1.2) cr.still += dt; else cr.still = 0
  return cr.t > 4.5 || (cr.t > 1.4 && cr.still > 0.5)
}
