// ── Dream Machine: running a machine ──
import * as CANNON from 'cannon-es'
import { makePhysics, MAT, PARTS } from './parts.js'

export const ROOM = { x0: -9, x1: 9, z0: -3.5, z1: 3.5, h: 7 }

export function createSim(parts, level = null) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -12, 0) })
  world.broadphase = new CANNON.SAPBroadphase(world)
  world.allowSleep = true
  world.solver.iterations = 14
  world.defaultContactMaterial.friction = 0.35
  world.defaultContactMaterial.restitution = 0.15
  world.addContactMaterial(new CANNON.ContactMaterial(MAT.normal, MAT.slick, { friction: 0.08, restitution: 0.1 }))
  world.addContactMaterial(new CANNON.ContactMaterial(MAT.bouncy, MAT.normal, { friction: 0.3, restitution: 0.6 }))
  world.addContactMaterial(new CANNON.ContactMaterial(MAT.bouncy, MAT.slick, { friction: 0.1, restitution: 0.6 }))
  world.addContactMaterial(new CANNON.ContactMaterial(MAT.grippy, MAT.normal, { friction: 0.9, restitution: 0.05 }))
  world.addContactMaterial(new CANNON.ContactMaterial(MAT.grippy, MAT.grippy, { friction: 0.02, restitution: 0.0 }))
  // floor and room walls
  const floor = new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), material: MAT.normal })
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(floor)
  for (const [x, z, w, d] of [[ROOM.x0 - 0.5, 0, 1, 20], [ROOM.x1 + 0.5, 0, 1, 20], [0, ROOM.z0 - 0.5, 30, 1], [0, ROOM.z1 + 0.5, 30, 1]]) {
    world.addBody(new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, 10, d / 2)), position: new CANNON.Vec3(x, 10, z) }))
  }
  const s = { world, t: 0, events: [], parts: [], timers: [], level, won: false, gravT: 0, spawned: [], toRemove: [] }
  const ctx = {
    world, level, parts: s.parts,
    emit: (type, d) => s.events.push({ ...d, type }),
    later: (t, fn) => s.timers.push({ t, fn }),
    spawn: (p) => { const h = makePhysics(p, ctx); h.spawned = true; s.parts.push(h); s.spawned.push(h); s.events.push({ type: 'spawn', part: h }); return h.bodies[0] },
    remove: (b) => { b.removed = true; s.toRemove.push(b) },
    ignite: (h) => { if (h.ignited) return; h.ignited = true; s.timers.push({ t: 0, fn: () => h.ignite?.() }) },
    explode: (h, pos, r, power) => {
      const at = pos.clone()
      s.events.push({ type: 'boom', x: at.x, y: at.y, z: at.z })
      for (const b of h.bodies) ctx.remove(b)
      h.gone = true
      for (const o of world.bodies) {
        if (o.mass === 0) continue
        const d = o.position.distanceTo(at)
        if (d > r) continue
        const k = power * (1 - d / r) / Math.max(0.4, d)
        const dir = o.position.vsub(at)
        dir.normalize()
        o.applyImpulse(new CANNON.Vec3(dir.x * k, (dir.y + 0.6) * k, dir.z * k), o.position)
        o.wakeUp()
      }
      for (const o of s.parts) if (o !== h && o.ignite && !o.gone && o.bodies[0] && o.bodies[0].position.distanceTo(at) < r) ctx.later(0.15, () => ctx.ignite(o))
      for (const o of s.parts) if (o.pop && o.bodies[0] && o.bodies[0].position.distanceTo(at) < r) o.pop()
    },
    flipGravity: () => { if (s.gravT > 0) return; s.gravT = 2.2; world.gravity.set(0, 9, 0); for (const b of world.bodies) b.wakeUp(); s.events.push({ type: 'gravity' }) },
  }
  s.ctx = ctx
  for (const p of parts) { if (!PARTS[p.type]) continue; s.parts.push(makePhysics(p, ctx)) }
  return s
}

const PORTAL_R = 0.6
export function step(s, dt) {
  if (!(dt > 0)) return
  s.t += dt
  for (let i = s.timers.length - 1; i >= 0; i--) { const tm = s.timers[i]; tm.t -= dt; if (tm.t <= 0) { s.timers.splice(i, 1); tm.fn() } }
  if (s.gravT > 0) { s.gravT -= dt; if (s.gravT <= 0) { s.world.gravity.set(0, -12, 0); for (const b of s.world.bodies) b.wakeUp() } }
  // portals
  const A = s.parts.find(h => h.portal === 'A'), B = s.parts.find(h => h.portal === 'B')
  if (A && B) {
    for (const o of s.world.bodies) {
      if (o.mass === 0 || (o.portalT || 0) > s.t) continue
      for (const [from, to] of [[A, B], [B, A]]) {
        if (o.position.distanceTo(from.center) > PORTAL_R) continue
        const sp = Math.max(2.5, Math.hypot(o.velocity.x, o.velocity.z))
        o.position.set(to.center.x + to.fwd.x * 0.55, to.center.y, to.center.z + to.fwd.z * 0.55)
        o.velocity.set(to.fwd.x * sp, Math.max(o.velocity.y, 0.5), to.fwd.z * sp)
        o.portalT = s.t + 0.7
        s.events.push({ type: 'portal', x: to.center.x, y: to.center.y, z: to.center.z })
        break
      }
    }
  }
  // step the physics in small fixed steps, letting fans/magnets/rockets push before each one
  const n = Math.max(1, Math.min(8, Math.round(dt * 120)))
  for (let i = 0; i < n; i++) {
    for (const h of s.parts) if (h.step && !h.gone) h.step(1 / 120)
    s.world.step(1 / 120)
  }
  for (const b of s.toRemove) if (s.world.bodies.includes(b)) s.world.removeBody(b)
  s.toRemove.length = 0
  // things that fell out of the room
  for (const b of s.world.bodies) if (b.position.y < -5) { b.position.y = -5; b.velocity.set(0, 0, 0); b.sleep() }
  // the goal
  if (!s.won && s.level?.goal) {
    const gs = s.parts.filter(h => h.goal === s.level.goal)
    if (gs.length && gs.every(h => h.check())) { s.holdT = (s.holdT || 0) + dt; if (s.holdT > (s.level.goal === 'plate' ? 0.4 : 0.02)) { s.won = true; s.events.push({ type: 'win' }) } }
    else s.holdT = 0
  }
}
export const takeEvents = (s) => { const e = s.events; s.events = []; return e }

// Share codes: a machine squeezed into text
export function encodeMachine(parts) {
  const rows = parts.map(p => [p.type, Math.round(p.x * 4), Math.round(p.y * 4), Math.round(p.z * 4), p.rot || 0, p.tilt ?? -1].join(','))
  return 'DM1.' + btoa(unescape(encodeURIComponent(rows.join(';'))))
}
export function decodeMachine(code) {
  try {
    const raw = decodeURIComponent(escape(atob(code.trim().replace(/^DM1\./, ''))))
    return raw.split(';').filter(Boolean).map(r => { const [type, x, y, z, rot, tilt] = r.split(','); const p = { type, x: +x / 4, y: +y / 4, z: +z / 4, rot: +rot }; if (+tilt >= 0) p.tilt = +tilt; return p }).filter(p => PARTS[p.type] && PARTS[p.type].cat !== 'spawn')
  } catch { return null }
}
