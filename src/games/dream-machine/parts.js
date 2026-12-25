// ── Dream Machine: the parts (physics + behaviour) ───────────────────────
// No THREE in here (so machines can be tested in Node). Each part type
// knows its size (for building) and how to make its physics bodies.
// Coordinates: metres, y up. A part has { type, x, y, z, rot (0-7 → 45°
// steps around y), tilt (0-3 for ramps/planks) }. (x, y, z) is the point
// on the surface the part sits on (its bottom centre).
import * as CANNON from 'cannon-es'

export const CATS = [
  { id: 'classic', name: 'Classic', emoji: '🧱' },
  { id: 'silly', name: 'Silly', emoji: '🦆' },
  { id: 'boom', name: 'Explosive', emoji: '💥' },
  { id: 'magic', name: 'Magic & Sci-fi', emoji: '🌀' },
]
export const TILTS = [0, 15, 25, 35]

// w (along local x), h, d; dyn = moves; tilt = can be tilted
export const PARTS = {
  domino: { name: 'Domino', emoji: '🁢', cat: 'classic', w: 0.12, h: 0.7, d: 0.36, dyn: true, tip: 'Line them up and knock them down!' },
  ball: { name: 'Ball', emoji: '⚪', cat: 'classic', w: 0.5, h: 0.5, d: 0.5, dyn: true, tip: 'Rolls down ramps' },
  ramp: { name: 'Ramp', emoji: '📐', cat: 'classic', w: 2.2, h: 0.12, d: 0.9, tilt: true, defTilt: 2, tip: 'T to change the slope' },
  plank: { name: 'Shelf', emoji: '➖', cat: 'classic', w: 2, h: 0.12, d: 0.9, tilt: true, defTilt: 0, tip: 'Q/E to move it up and down' },
  block: { name: 'Crate', emoji: '📦', cat: 'classic', w: 0.6, h: 0.6, d: 0.6, dyn: true, tip: 'A heavy-ish box' },
  seesaw: { name: 'Seesaw', emoji: '⚖️', cat: 'classic', w: 2.6, h: 0.6, d: 0.6, tip: 'Drop something on one end to fling the other!' },
  spring: { name: 'Spring Pad', emoji: '🌀', cat: 'classic', w: 0.8, h: 0.16, d: 0.8, tip: 'BOING! Bounces things up high' },
  fan: { name: 'Fan', emoji: '🪭', cat: 'classic', w: 0.5, h: 0.8, d: 0.8, tip: 'Blows things forward' },
  conveyor: { name: 'Conveyor', emoji: '➡️', cat: 'classic', w: 2.4, h: 0.25, d: 0.9, tip: 'Carries things along' },
  wall: { name: 'Wall', emoji: '🧱', cat: 'classic', w: 0.2, h: 1.2, d: 1.2, tip: 'Stops things' },
  duck: { name: 'Rubber Duck', emoji: '🦆', cat: 'silly', w: 0.4, h: 0.4, d: 0.4, dyn: true, tip: 'Squeak!' },
  bowling: { name: 'Bowling Ball', emoji: '🎳', cat: 'silly', w: 0.6, h: 0.6, d: 0.6, dyn: true, tip: 'SUPER heavy' },
  cat: { name: 'Sneezing Cat', emoji: '🐱', cat: 'silly', w: 0.7, h: 0.7, d: 0.6, tip: 'Bonk it and it sneezes everything in front of it away!' },
  toaster: { name: 'Toaster', emoji: '🍞', cat: 'silly', w: 0.6, h: 0.45, d: 0.4, tip: 'Bonk it and it launches toast!' },
  tnt: { name: 'TNT', emoji: '🧨', cat: 'boom', w: 0.5, h: 0.5, d: 0.5, dyn: true, tip: 'KABOOM when something hits it hard' },
  rocket: { name: 'Rocket', emoji: '🚀', cat: 'boom', w: 0.3, h: 0.9, d: 0.3, dyn: true, tip: 'Bonk it, blast it or zap it and it BLASTS OFF' },
  cannon: { name: 'Cannon', emoji: '💣', cat: 'boom', w: 0.9, h: 0.6, d: 0.6, tip: 'Bonk it and it fires a cannonball' },
  firework: { name: 'Firework', emoji: '🎆', cat: 'boom', w: 0.4, h: 0.5, d: 0.4, tip: 'Pops things up into the air, lights TNT and rockets' },
  portalA: { name: 'Blue Portal', emoji: '🔵', cat: 'magic', w: 0.25, h: 1.32, d: 1.2, tip: 'Things go in here…' },
  portalB: { name: 'Orange Portal', emoji: '🟠', cat: 'magic', w: 0.25, h: 1.32, d: 1.2, tip: '…and come out here!' },
  magnet: { name: 'Magnet', emoji: '🧲', cat: 'magic', w: 0.6, h: 0.6, d: 0.4, tip: 'Pulls things close' },
  laser: { name: 'Laser', emoji: '🔦', cat: 'magic', w: 0.5, h: 0.35, d: 0.35, tip: 'Zaps balloons, lights TNT and rockets' },
  gravity: { name: 'Gravity Switch', emoji: '🔃', cat: 'magic', w: 0.6, h: 0.15, d: 0.6, tip: 'Press it and gravity flips for 2 seconds!' },
  // goal things (put there by levels)
  cup: { name: 'Cup', emoji: '🥤', cat: 'goal', w: 0.9, h: 0.4, d: 0.9, goal: 'cup' },
  balloon: { name: 'Balloon', emoji: '🎈', cat: 'goal', w: 0.8, h: 1.4, d: 0.8, goal: 'pop' },
  bell: { name: 'Bell', emoji: '🔔', cat: 'goal', w: 0.7, h: 1.05, d: 0.7, goal: 'ring' },
  button: { name: 'Big Button', emoji: '🔴', cat: 'goal', w: 0.8, h: 0.25, d: 0.8, goal: 'button' },
  plate: { name: 'Plate', emoji: '🍽️', cat: 'goal', w: 1.0, h: 0.08, d: 1.0, goal: 'plate' },
  bowl: { name: 'Dog Bowl', emoji: '🥣', cat: 'goal', w: 0.9, h: 0.3, d: 0.9, goal: 'bowl' },
  dino: { name: 'Dino', emoji: '🦖', cat: 'goal', w: 1.6, h: 2.4, d: 1.2, goal: 'mouth' },
  dog: { name: 'Doggo', emoji: '🐶', cat: 'deco', w: 0.8, h: 0.8, d: 0.6 },
  grandpa: { name: 'Grandpa', emoji: '👴', cat: 'deco', w: 2.2, h: 0.9, d: 1.2 },
  bone: { name: 'Bone', emoji: '🦴', cat: 'goal', w: 0.5, h: 0.15, d: 0.15, dyn: true },
  brush: { name: 'Toothbrush', emoji: '🪥', cat: 'goal', w: 0.6, h: 0.12, d: 0.12, dyn: true },
  toast: { name: 'Toast', emoji: '🍞', cat: 'spawn', w: 0.36, h: 0.06, d: 0.3, dyn: true },
  cannonball: { name: 'Cannonball', emoji: '⚫', cat: 'spawn', w: 0.36, h: 0.36, d: 0.36, dyn: true },
}
export const PALETTE_ORDER = ['domino', 'ball', 'ramp', 'plank', 'block', 'seesaw', 'spring', 'fan', 'conveyor', 'wall', 'duck', 'bowling', 'cat', 'toaster', 'tnt', 'rocket', 'cannon', 'firework', 'portalA', 'portalB', 'magnet', 'laser', 'gravity']

const V = (x, y, z) => new CANNON.Vec3(x, y, z)
export const yawOf = (p) => (p.rot || 0) * Math.PI / 4
export const tiltOf = (p) => TILTS[p.tilt ?? PARTS[p.type].defTilt ?? 0] * Math.PI / 180
export function quatOf(p) {
  const q = new CANNON.Quaternion()
  q.setFromEuler(0, yawOf(p), 0, 'YXZ')
  if (PARTS[p.type].tilt) { const t = new CANNON.Quaternion(); t.setFromAxisAngle(V(0, 0, 1), tiltOf(p)); return q.mult(t) }
  return q
}
// how far the (tilted) part sticks up above its base point
export function partHeight(p) {
  const D = PARTS[p.type]
  if (D.tilt) { const a = tiltOf(p); return Math.sin(a) * D.w / 2 * 2 + Math.cos(a) * D.h }
  return D.h
}
// world-space direction a part "faces" (its local +x)
export const forwardOf = (p) => V(Math.cos(yawOf(p)), 0, -Math.sin(yawOf(p)))

export const MAT = { normal: new CANNON.Material('normal'), bouncy: new CANNON.Material('bouncy'), slick: new CANNON.Material('slick'), grippy: new CANNON.Material('grippy') }

// Make the physics for a part. ctx gives access to the sim (events, spawn…)
export function makePhysics(p, ctx) {
  const D = PARTS[p.type]
  const q = quatOf(p)
  const h = partHeight(p)
  const center = V(p.x, p.y + h / 2, p.z)
  const H = { p, bodies: [], kind: p.type }
  const add = (b) => { b.userData = { part: H }; ctx.world.addBody(b); H.bodies.push(b); return b }
  const box = (w, hh, d, mass, pos = center, quat = q, mat = MAT.normal) => add(new CANNON.Body({ mass, shape: new CANNON.Box(V(w / 2, hh / 2, d / 2)), position: pos.clone(), quaternion: quat.clone(), material: mat, allowSleep: true, sleepSpeedLimit: 0.05, sleepTimeLimit: 2 }))
  const sphere = (r, mass, mat = MAT.normal) => add(new CANNON.Body({ mass, shape: new CANNON.Sphere(r), position: V(p.x, p.y + r, p.z), material: mat, linearDamping: 0.05, angularDamping: 0.1, allowSleep: true, sleepSpeedLimit: 0.05 }))
  const onHit = (body, fn, minV = 0.6) => body.addEventListener('collide', (e) => {
    const other = e.body
    if (!other || other.mass === 0 && other.type !== CANNON.Body.KINEMATIC) return
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal())
    if (v >= minV) fn(other, v)
  })
  const fwd = forwardOf(p)
  switch (p.type) {
    case 'domino': {
      const b = box(D.w, D.h, D.d, 0.35, center, q, MAT.grippy)
      // once a domino starts leaning it keeps falling (physics engines lose too much energy otherwise)
      H.step = () => {
        const u = b.quaternion.vmult(V(0, 1, 0))
        const lean = Math.acos(Math.max(-1, Math.min(1, u.y)))
        if (lean < 0.09 || lean > 1.35) return
        const l = Math.hypot(u.x, u.z) || 1
        b.torque.x += (u.z / l) * 1.6
        b.torque.z += (-u.x / l) * 1.6
        b.wakeUp()
      }
    } break
    case 'ball': sphere(0.25, 1); break
    case 'duck': { const b = sphere(0.2, 0.25, MAT.bouncy); onHit(b, () => ctx.emit('squeak', { x: b.position.x, y: b.position.y, z: b.position.z }), 1) } break
    case 'bowling': sphere(0.3, 7); break
    case 'block': box(D.w, D.h, D.d, 1.5); break
    case 'bone': box(D.w, D.h, D.d, 0.3); H.item = 'bone'; break
    case 'brush': box(D.w, D.h, D.d, 0.2); H.item = 'brush'; break
    case 'ramp': case 'plank': box(D.w, D.h, D.d, 0, center, q, MAT.slick); break
    case 'wall': box(D.w, D.h, D.d, 0); break
    case 'seesaw': {
      const base = box(0.4, 0.45, 0.5, 0, V(p.x, p.y + 0.225, p.z))
      const plank = add(new CANNON.Body({ mass: 1.2, position: V(p.x, p.y + 0.55, p.z), quaternion: q.clone() }))
      plank.addShape(new CANNON.Box(V(1.3, 0.06, 0.3)))
      // little stoppers on the ends so things don't roll off
      plank.addShape(new CANNON.Box(V(0.04, 0.1, 0.3)), V(1.26, 0.14, 0))
      plank.addShape(new CANNON.Box(V(0.04, 0.1, 0.3)), V(-1.26, 0.14, 0))
      ctx.world.addConstraint(new CANNON.HingeConstraint(base, plank, { pivotA: V(0, 0.33, 0), axisA: V(0, 0, 1), pivotB: V(0, 0, 0), axisB: V(0, 0, 1), collideConnected: false }))
      H.plank = plank
      // catapult! something heavy landing on one end launches whatever is on the other end
      let cd = 0
      plank.addEventListener('collide', (e) => {
        const o = e.body
        if (cd > 0 || !o || o.mass < 2) return
        const v = Math.abs(e.contact.getImpactVelocityAlongNormal())
        if (v < 2.5) return
        cd = 1
        const ax = q.vmult(V(1, 0, 0))
        const side = Math.sign((o.position.x - p.x) * ax.x + (o.position.z - p.z) * ax.z) || 1
        const targets = ctx.world.bodies.filter(b => {
          if (b === o || b.mass === 0 || b === plank) return false
          const along = (b.position.x - p.x) * ax.x + (b.position.z - p.z) * ax.z
          return along * side < -0.3 && Math.abs(along) < 1.6 && b.position.y < p.y + 1.6
        })
        ctx.later(0.14, () => {
          for (const b of targets) {
            const out = -side
            b.position.y += 0.25
            b.velocity.set(out * ax.x * 3.2, 9.5, out * ax.z * 3.2)
            plank.angularVelocity.set(0, 0, 0)
            b.wakeUp()
          }
          ctx.emit('fling', { x: p.x, y: p.y + 0.6, z: p.z })
        })
      })
      H.step = (dt) => { cd = Math.max(0, cd - dt) }
    } break
    case 'spring': { const b = box(D.w, D.h, D.d, 0); onHit(b, (o) => { o.velocity.y = Math.max(o.velocity.y, 9.5); ctx.emit('boing', { x: p.x, y: p.y, z: p.z }) }, 0.3) } break
    case 'fan': { box(D.w, D.h, D.d, 0); H.step = (dt) => { for (const b of ctx.world.bodies) { if (b.mass === 0) continue; const dx = b.position.x - p.x, dy = b.position.y - (p.y + 0.4), dz = b.position.z - p.z; const along = dx * fwd.x + dz * fwd.z; if (along < 0.2 || along > 5) continue; const side = Math.hypot(dx - fwd.x * along, dz - fwd.z * along); if (side > 0.7 || Math.abs(dy) > 0.8) continue; const f = 7 * Math.min(b.mass, 3) * (1 - along / 5.5); b.applyForce(V(fwd.x * f, 0.5, fwd.z * f), b.position); b.wakeUp() } } } break
    case 'conveyor': { const b = box(D.w, D.h, D.d, 0); H.step = () => { for (const o of ctx.world.bodies) { if (o.mass === 0) continue; const dx = o.position.x - p.x, dz = o.position.z - p.z; const along = dx * fwd.x + dz * fwd.z, side = -dx * fwd.z + dz * fwd.x; const top = p.y + D.h; if (Math.abs(along) > D.w / 2 + 0.1 || Math.abs(side) > D.d / 2 || o.position.y < top - 0.05 || o.position.y > top + 0.8) continue; const sp = 2.6; o.velocity.x += (fwd.x * sp - o.velocity.x) * 0.15; o.velocity.z += (fwd.z * sp - o.velocity.z) * 0.15; o.wakeUp() } }; void b } break
    case 'cat': { const b = box(D.w, D.h, D.d, 0); let cd = 0; onHit(b, () => { if (cd > 0) return; cd = 2; ctx.emit('sneeze', { x: p.x, y: p.y + 0.5, z: p.z }); ctx.later(0.35, () => { for (const o of ctx.world.bodies) { if (o.mass === 0) continue; const dx = o.position.x - p.x, dz = o.position.z - p.z; const along = dx * fwd.x + dz * fwd.z; if (along < 0 || along > 4) continue; if (Math.abs(-dx * fwd.z + dz * fwd.x) > 1.2) continue; o.velocity.x += fwd.x * 9; o.velocity.z += fwd.z * 9; o.velocity.y += 2.5; o.wakeUp() } }) }); H.step = (dt) => { cd = Math.max(0, cd - dt) } } break
    case 'toaster': { const b = box(D.w, D.h, D.d, 0); let cd = 0; onHit(b, () => { if (cd > 0) return; cd = 3; ctx.emit('ding', { x: p.x, y: p.y, z: p.z }); ctx.later(0.4, () => { const t = ctx.spawn({ type: 'toast', x: p.x, y: p.y + D.h + 0.05, z: p.z, rot: p.rot }); t.velocity.set(fwd.x * 0.9, 7.5, fwd.z * 0.9); t.angularVelocity.set(0, 0, -4); ctx.emit('pop', { x: p.x, y: p.y + 0.5, z: p.z }) }) }); H.step = (dt) => { cd = Math.max(0, cd - dt) } } break
    case 'toast': { box(0.36, 0.06, 0.3, 0.2, V(p.x, p.y, p.z), q, MAT.grippy); H.item = 'toast' } break
    case 'cannonball': { const b = add(new CANNON.Body({ mass: 1.5, shape: new CANNON.Sphere(0.18), position: V(p.x, p.y, p.z), material: MAT.normal })); void b } break
    case 'tnt': { const b = box(D.w, D.h, D.d, 1); onHit(b, (o, v) => { if (v > 2.4) ctx.ignite(H) }, 2.4); H.ignite = () => ctx.explode(H, b.position, 3.6, 13) } break
    case 'rocket': {
      const b = add(new CANNON.Body({ mass: 0.6, shape: new CANNON.Cylinder(0.14, 0.14, 0.9, 10), position: V(p.x, p.y + 0.45, p.z), quaternion: q.clone(), angularDamping: 0.95 }))
      let fuel = 0
      onHit(b, (o, v) => { if (v > 1.2 && fuel === 0) H.ignite() }, 1.2)
      H.ignite = () => { if (fuel === 0) { fuel = 2.6; ctx.emit('launch', { x: b.position.x, y: b.position.y, z: b.position.z }) } }
      H.step = (dt) => { if (fuel > 0) { fuel -= dt; const up = q.vmult(V(0, 1, 0)); b.quaternion.copy(q); b.angularVelocity.set(0, 0, 0); b.velocity.set(up.x * 7, up.y * 7, up.z * 7); b.wakeUp(); H.burning = fuel > 0; if (fuel <= 0) fuel = -1 } }
    } break
    case 'cannon': { const b = box(D.w, D.h, D.d, 0); let cd = 0; onHit(b, () => { if (cd > 0) return; cd = 2; ctx.later(0.2, () => { const spawnAt = { type: 'cannonball', x: p.x + fwd.x * 0.75, y: p.y + 0.55, z: p.z + fwd.z * 0.75 }; const cb = ctx.spawn(spawnAt); cb.velocity.set(fwd.x * 6, 5.5, fwd.z * 6); ctx.emit('bang', { x: spawnAt.x, y: spawnAt.y, z: spawnAt.z }) }) }, 0.5); H.step = (dt) => { cd = Math.max(0, cd - dt) } } break
    case 'firework': { const b = box(D.w, D.h, D.d, 0); let used = false; H.ignite = () => { if (used) return; used = true; ctx.emit('firework', { x: p.x, y: p.y + 1, z: p.z }); for (const o of ctx.world.bodies) { const d = o.position.distanceTo(V(p.x, p.y + 0.5, p.z)); if (d < 2.2 && o.mass > 0) { o.velocity.y += 7; o.wakeUp() } } for (const h2 of ctx.parts) if (h2 !== H && h2.ignite && h2.bodies[0] && h2.bodies[0].position.distanceTo(V(p.x, p.y, p.z)) < 2.4) ctx.later(0.3, () => ctx.ignite(h2)) }; onHit(b, () => H.ignite(), 0.6) } break
    case 'portalA': case 'portalB': {
      // a standing frame you roll through: two posts and a top bar
      const c = Math.cos(yawOf(p)), sn = Math.sin(yawOf(p))
      for (const lz of [-0.52, 0.52]) box(0.2, 1.2, 0.12, 0, V(p.x + lz * sn, p.y + 0.6, p.z + lz * c), q)
      box(0.2, 0.12, 1.16, 0, V(p.x, p.y + 1.26, p.z), q)
      H.portal = p.type === 'portalA' ? 'A' : 'B'
      H.center = V(p.x, p.y + 0.6, p.z)
      H.fwd = fwd
    } break
    case 'magnet': { box(D.w, D.h, D.d, 0); H.step = () => { for (const o of ctx.world.bodies) { if (o.mass === 0) continue; const d = o.position.distanceTo(V(p.x, p.y + 0.3, p.z)); if (d > 3.6 || d < 0.3) continue; const f = 18 * Math.min(o.mass, 3) / (d + 0.4); o.applyForce(V((p.x - o.position.x) / d * f, (p.y + 0.3 - o.position.y) / d * f, (p.z - o.position.z) / d * f), o.position); o.wakeUp() } } } break
    case 'laser': {
      box(D.w, D.h, D.d, 0)
      const from = V(p.x + fwd.x * 0.3, p.y + 0.2, p.z + fwd.z * 0.3), to = V(p.x + fwd.x * 12, p.y + 0.2, p.z + fwd.z * 12)
      const res = new CANNON.RaycastResult()
      H.beam = { from, to: to.clone() }
      H.step = () => { res.reset(); ctx.world.raycastClosest(from, to, { skipBackfaces: true }, res); H.beam.to = res.hasHit ? res.hitPointWorld.clone() : to.clone(); if (res.hasHit) { const hp = res.body.userData?.part; if (hp && hp !== H) { if (hp.pop) hp.pop(); if (hp.ignite) ctx.ignite(hp) } } }
    } break
    case 'gravity': { const b = box(D.w, D.h, D.d, 0); onHit(b, () => ctx.flipGravity(), 0.3) } break
    // goals
    case 'cup': {
      box(0.9, 0.02, 0.9, 0, V(p.x, p.y + 0.01, p.z))
      const c = Math.cos(yawOf(p)), sn = Math.sin(yawOf(p))
      // a low lip at the front (so rolling balls hop in) and tall walls on the other sides
      for (const [lx, lz, w, d, hh] of [[0.41, 0, 0.08, 0.9, 0.45], [-0.41, 0, 0.08, 0.9, 0.03], [0, 0.41, 0.9, 0.08, 0.45], [0, -0.41, 0.9, 0.08, 0.45]]) box(w, hh, d, 0, V(p.x + lx * c + lz * sn, p.y + hh / 2, p.z - lx * sn + lz * c), q)
      H.goal = 'cup'
      const inside = (o) => { const dx = o.position.x - p.x, dz = o.position.z - p.z; const lx = dx * c - dz * sn, lz = dx * sn + dz * c; return Math.abs(lx) < 0.42 && Math.abs(lz) < 0.42 && o.position.y > p.y && o.position.y < p.y + 0.5 }
      H.check = () => ctx.world.bodies.some(o => o.mass > 0 && inside(o) && (!ctx.level?.item || o.userData?.part?.item === ctx.level.item || (ctx.level.item === 'ball' && ['ball', 'bowling', 'cannonball', 'duck'].includes(o.userData?.part?.kind))))
    } break
    case 'balloon': {
      const b = add(new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(0.4), position: V(p.x, p.y + 1.0, p.z) }))
      b.collisionResponse = true
      H.goal = 'pop'
      H.pop = () => { if (H.done) return; H.done = true; ctx.emit('popBalloon', { x: p.x, y: p.y + 1, z: p.z }); ctx.remove(b) }
      b.addEventListener('collide', () => ctx.later(0, () => H.pop()))
      H.check = () => H.done
    } break
    case 'bell': { const b = box(0.6, 0.6, 0.6, 0, V(p.x, p.y + 0.75, p.z)); box(0.12, 0.45, 0.12, 0, V(p.x, p.y + 0.22, p.z)); H.goal = 'ring'; onHit(b, () => { if (!H.done) { H.done = true; ctx.emit('ring', { x: p.x, y: p.y + 1.2, z: p.z }) } }, 0.4); H.check = () => H.done } break
    case 'button': { const b = box(D.w, D.h, D.d, 0); H.goal = 'button'; onHit(b, () => { if (!H.done) { H.done = true; ctx.emit('click', { x: p.x, y: p.y, z: p.z }) } }, 0.2); H.check = () => H.done } break
    case 'plate': { box(1.0, 0.06, 1.0, 0, V(p.x, p.y + 0.03, p.z)); H.goal = 'plate'; H.check = () => ctx.world.bodies.some(o => o.userData?.part?.item === 'toast' && Math.abs(o.position.x - p.x) < 0.55 && Math.abs(o.position.z - p.z) < 0.55 && o.position.y < p.y + 0.35 && o.velocity.length() < 1.5) } break
    case 'bowl': {
      box(0.9, 0.06, 0.9, 0, V(p.x, p.y + 0.03, p.z))
      for (const [lx, lz, w, d, hh] of [[0.42, 0, 0.06, 0.9, 0.3], [-0.42, 0, 0.06, 0.9, 0.03], [0, 0.42, 0.9, 0.06, 0.3], [0, -0.42, 0.9, 0.06, 0.3]]) {
        const c = Math.cos(yawOf(p)), sn = Math.sin(yawOf(p))
        box(w, hh, d, 0, V(p.x + lx * c + lz * sn, p.y + hh / 2, p.z - lx * sn + lz * c), q)
      }
      H.goal = 'bowl'
      H.check = () => ctx.world.bodies.some(o => o.userData?.part?.item === 'bone' && Math.abs(o.position.x - p.x) < 0.45 && Math.abs(o.position.z - p.z) < 0.45 && o.position.y < p.y + 0.5)
    } break
    case 'dino': {
      box(1.2, 1.6, 1.0, 0, V(p.x, p.y + 0.8, p.z), new CANNON.Quaternion())
      H.goal = 'mouth'
      const mouth = { x: p.x - 0.75, y: p.y + 1.9, z: p.z }
      H.check = () => ctx.world.bodies.some(o => o.userData?.part?.item === 'brush' && Math.hypot(o.position.x - mouth.x, o.position.y - mouth.y, o.position.z - mouth.z) < 0.7)
    } break
    case 'dog': box(0.8, 0.8, 0.6, 0); break
    case 'grandpa': box(2.2, 0.6, 1.2, 0, V(p.x, p.y + 0.3, p.z)); break
    default: box(D?.w || 0.5, D?.h || 0.5, D?.d || 0.5, 0)
  }
  return H
}
