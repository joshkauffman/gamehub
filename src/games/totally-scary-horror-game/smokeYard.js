import * as THREE from 'three'

// ── Behind the hotel: Mr. Smokestack's yard ─────────────────────────────
// The Moonlight Fair is on the hotel's back lawn (z < 7); the hotel itself
// is a 60-wide block at z 7.5–10.5. A hedge runs off its east end with one
// narrow gap in it; squeeze through and you're in a dark yard on the far
// side of the hotel, where a huge brick chimney comes down to the ground
// and a man made of its smoke is waiting to ask you about pizza.
//
// This file builds the scenery and runs the fight; Fairground.jsx owns the
// player, the talking and the HUD.

export const YARD = { minX: -28.5, maxX: 39.4, minZ: 11.2, maxZ: 30.6 }
const SIDE = { minX: 30.9, maxX: 39.4, minZ: 6.0, maxZ: 11.6 } // the strip between the hotel's end and the fence
const HEDGE = { z: 8, half: 0.45, x0: 30.2, x1: 40.6, gap0: 35.9, gap1: 37.7 }
export const GAP_EXIT = { x: 36.8, z: 4.6 } // where you land back at the fair
export const HOME = { x: 8, z: 16.2 } // where he hovers, in front of the chimney
const CHIMNEY = { x: 8, z: 11.9, w: 3.2, h: 34 }

// fight tuning
const BOSS_HP = 5
const PLAYER_HEARTS = 3
const KEEP_AWAY = 7 // how far he likes to float from you while throwing
const FLOAT_SPEED = 3.2
const WINDUP = 0.6 // fist glows before each throw
const BETWEEN = 0.45
const BALL_SPEED = 6.5
const MIN_THROW_DIST = 5 // he backs off before throwing, so you always have room to dodge
const BALL_R = 0.32
const HIT_R = 0.62 // ball centre to your chest
const TIRED = 4.5 // seconds he's out of breath after a volley
const BONK_RANGE = 2.8
const INVULN = 1.3

export function inYard(x, z) { return z > 10.9 }

// Is (x, z) somewhere the player may stand? `fair` is the fair's own test.
export function yardAllows(x, z, r, fighting) {
  if (x >= YARD.minX + r && x <= YARD.maxX - r && z >= YARD.minZ + r && z <= YARD.maxZ - r) {
    // the chimney sticks out of the back wall
    if (Math.abs(x - CHIMNEY.x) < CHIMNEY.w / 2 + r && z < CHIMNEY.z + CHIMNEY.w / 2 + r) return false
    return true
  }
  if (fighting) return false // a wall of smoke closes the gap until it's over
  if (x >= SIDE.minX + r && x <= SIDE.maxX - r && z >= SIDE.minZ && z <= SIDE.maxZ) {
    const inHedge = Math.abs(z - HEDGE.z) < HEDGE.half + r
    const inGap = x > HEDGE.gap0 + r && x < HEDGE.gap1 - r
    return !inHedge || inGap
  }
  return false
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function buildSmokeYard({ scene, own, toon, glow }) {
  const at = (o, x, y, z) => { o.position.set(x, y, z); scene.add(o); return o }

  // ── the hedge, with its one gap, and soot footprints leading to it ──
  const hedgeMat = own(toon(0x1f4a24))
  const leafMat = own(toon(0x2a5e2e))
  for (const [a, b] of [[HEDGE.x0, HEDGE.gap0], [HEDGE.gap1, HEDGE.x1]]) {
    const len = b - a
    at(new THREE.Mesh(own(new THREE.BoxGeometry(len, 2.6, HEDGE.half * 2)), hedgeMat), (a + b) / 2, 1.3, HEDGE.z)
    for (let k = 0; k < len * 2; k++) {
      const s = at(new THREE.Mesh(own(new THREE.SphereGeometry(0.4 + Math.random() * 0.25, 8, 6)), leafMat), a + Math.random() * len, 1 + Math.random() * 1.8, HEDGE.z + (Math.random() < 0.5 ? -1 : 1) * 0.35)
      s.scale.z = 0.6
    }
  }
  const sootMat = own(new THREE.MeshBasicMaterial({ color: 0x141218, transparent: true, opacity: 0.75, depthWrite: false }))
  const footGeo = own(new THREE.CircleGeometry(0.13, 10))
  for (let k = 0; k < 34; k++) {
    const u = k / 33
    const x = 4 + u * (GAP_EXIT.x - 4) + (k % 2 ? 0.18 : -0.18)
    const z = 4.4 + u * 2.6 + Math.sin(u * 5) * 0.4
    const f = at(new THREE.Mesh(footGeo, sootMat), x, 0.02, z)
    f.rotation.x = -Math.PI / 2; f.scale.set(0.7, 1.4, 1)
    f.rotation.z = Math.atan2(GAP_EXIT.x - 4, 2.6)
  }

  // ── the yard: fence, a few dark pines, bins, a lamp ──
  const ironMat = own(toon(0x15141a))
  const fence = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.5)
    const ang = Math.atan2(x1 - x0, z1 - z0)
    for (const y of [0.4, 1.7]) {
      const rail = at(new THREE.Mesh(own(new THREE.BoxGeometry(0.06, 0.06, len)), ironMat), (x0 + x1) / 2, y, (z0 + z1) / 2)
      rail.rotation.y = ang
    }
    const barGeo = own(new THREE.CylinderGeometry(0.025, 0.025, 2, 4))
    const tipGeo = own(new THREE.ConeGeometry(0.06, 0.2, 4))
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n
      at(new THREE.Mesh(barGeo, ironMat), x, 1, z)
      at(new THREE.Mesh(tipGeo, ironMat), x, 2.08, z)
    }
  }
  fence(YARD.minX - 0.3, 10.6, YARD.minX - 0.3, YARD.maxZ + 0.3)
  fence(YARD.minX - 0.3, YARD.maxZ + 0.3, YARD.maxX + 0.4, YARD.maxZ + 0.3)
  fence(YARD.maxX + 0.4, HEDGE.z, YARD.maxX + 0.4, YARD.maxZ + 0.3)
  const pineMat = own(toon(0x0f2418)), trunkMat = own(toon(0x2a1c12))
  for (let k = 0; k < 26; k++) {
    const side = k % 3
    const x = side === 0 ? YARD.minX - 3 - Math.random() * 6 : side === 1 ? YARD.maxX + 3 + Math.random() * 5 : YARD.minX + Math.random() * (YARD.maxX - YARD.minX)
    const z = side === 2 ? YARD.maxZ + 2.5 + Math.random() * 6 : 12 + Math.random() * 22
    const h = 6 + Math.random() * 5
    at(new THREE.Mesh(own(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 6)), trunkMat), x, 0.8, z)
    at(new THREE.Mesh(own(new THREE.ConeGeometry(h * 0.3, h, 7)), pineMat), x, 1.4 + h / 2, z)
  }
  const binMat = own(toon(0x2a4a3a)), lidMat = own(toon(0x1e3a2c))
  for (const [x, z] of [[-6, 11.9], [-8.2, 11.9]]) {
    at(new THREE.Mesh(own(new THREE.BoxGeometry(1.8, 1.4, 1.2)), binMat), x, 0.7, z)
    at(new THREE.Mesh(own(new THREE.BoxGeometry(1.9, 0.12, 1.3)), lidMat), x, 1.46, z)
  }
  circlesExtra.length = 0
  circlesExtra.push({ x: -7.1, z: 11.9, r: 2 })

  // ── the chimney: right down to the ground, glowing hearth at the bottom ──
  const brickTex = own(canvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5a2a22'; ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) {
      ctx.fillStyle = `rgb(${110 + Math.random() * 40},${48 + Math.random() * 20},${36 + Math.random() * 14})`
      ctx.fillRect(x + 1, y + 1, 30, 14)
    }
  }, true))
  brickTex.repeat.set(1.5, 14)
  const chimney = at(new THREE.Mesh(own(new THREE.BoxGeometry(CHIMNEY.w, CHIMNEY.h, CHIMNEY.w)), own(toon(0xffffff, { map: brickTex }))), CHIMNEY.x, CHIMNEY.h / 2, CHIMNEY.z)
  void chimney
  at(new THREE.Mesh(own(new THREE.BoxGeometry(CHIMNEY.w + 0.4, 0.5, CHIMNEY.w + 0.4)), own(toon(0x3a1a16))), CHIMNEY.x, CHIMNEY.h, CHIMNEY.z)
  const hearthZ = CHIMNEY.z + CHIMNEY.w / 2 + 0.01
  const hearth = at(new THREE.Mesh(own(new THREE.PlaneGeometry(1.7, 1.5)), own(glow(0xff7a2a))), CHIMNEY.x, 0.85, hearthZ)
  void hearth
  const arch = at(new THREE.Mesh(own(new THREE.TorusGeometry(0.9, 0.14, 6, 16, Math.PI)), own(toon(0x2a1210))), CHIMNEY.x, 1.55, hearthZ + 0.02)
  void arch
  const hearthLight = new THREE.PointLight(0xff7a2a, 22, 16, 1.5)
  at(hearthLight, CHIMNEY.x, 1.2, hearthZ + 1)
  // a soot note, for after you've made friends
  const noteTex = own(canvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#1a1418'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center'
    ctx.fillText('Out working', w / 2, 46); ctx.fillText('with my best friend.', w / 2, 82); ctx.fillText('Pineapple forever!', w / 2, 118)
    ctx.font = 'italic 22px Georgia, serif'; ctx.fillText('— Mr. S. 🎩', w / 2, 148)
  }))
  const note = at(new THREE.Mesh(own(new THREE.PlaneGeometry(1.1, 0.7)), own(new THREE.MeshBasicMaterial({ map: noteTex }))), CHIMNEY.x + 0.8, 2.6, hearthZ + 0.02)
  note.rotation.z = 0.05
  note.visible = false

  // ── smoke: a column out of the chimney top (you can see it from the fair),
  // and wisps leaking out of the gap in the hedge ──
  const puffMat = own(new THREE.MeshBasicMaterial({ color: 0x4a4652, transparent: true, opacity: 0.5, depthWrite: false }))
  const puffGeo = own(new THREE.SphereGeometry(1, 10, 8))
  const column = Array.from({ length: 16 }, (_, k) => {
    const m = new THREE.Mesh(puffGeo, puffMat.clone()); own(m.material); scene.add(m)
    return { m, u: k / 16, sx: (Math.random() - 0.5) * 2, sz: (Math.random() - 0.5) * 2 }
  })
  const wisps = Array.from({ length: 6 }, (_, k) => {
    const m = new THREE.Mesh(puffGeo, puffMat.clone()); own(m.material); scene.add(m)
    return { m, u: k / 6, x: HEDGE.gap0 + Math.random() * (HEDGE.gap1 - HEDGE.gap0) }
  })

  // ── the smoke balls he throws ──
  const ballOuter = own(new THREE.MeshBasicMaterial({ color: 0x3a3640, transparent: true, opacity: 0.85 }))
  const ballCore = own(new THREE.MeshBasicMaterial({ color: 0xffa040 }))
  const ballGeo = own(new THREE.SphereGeometry(BALL_R, 12, 10)), coreGeo = own(new THREE.SphereGeometry(BALL_R * 0.45, 8, 6))
  const balls = Array.from({ length: 12 }, () => {
    const g = new THREE.Group()
    g.add(new THREE.Mesh(ballGeo, ballOuter))
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(ballGeo, ballOuter); s.scale.setScalar(0.6); s.position.set(Math.cos(k * 2.1) * 0.2, Math.sin(k * 2.1) * 0.2, 0.1); g.add(s) }
    g.add(new THREE.Mesh(coreGeo, ballCore))
    g.visible = false
    scene.add(g)
    return { g, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0 }
  })

  function update(dt, t) {
    for (const c of column) {
      c.u = (c.u + dt * 0.07) % 1
      const s = 0.8 + c.u * 3.5
      c.m.position.set(CHIMNEY.x + c.sx * c.u * 3 + Math.sin(t * 0.4 + c.u * 6) * c.u * 2, CHIMNEY.h + 0.5 + c.u * 22, CHIMNEY.z + c.sz * c.u * 3)
      c.m.scale.setScalar(s)
      c.m.material.opacity = 0.55 * (1 - c.u)
    }
    for (const w of wisps) {
      w.u = (w.u + dt * 0.18) % 1
      w.m.position.set(w.x + Math.sin(t + w.u * 9) * 0.25, 0.4 + w.u * 3.2, HEDGE.z - 0.2 - w.u * 0.8)
      w.m.scale.setScalar(0.15 + w.u * 0.5)
      w.m.material.opacity = 0.45 * (1 - w.u)
    }
    for (const b of balls) {
      if (!b.on) continue
      b.g.position.set(b.x, b.y, b.z)
      b.g.rotation.set(t * 5, t * 3, 0)
    }
  }

  return { update, balls, note, circles: circlesExtra }
}
const circlesExtra = []

// ── The fight ───────────────────────────────────────────────────────────
// Real-time, first-person: he floats about KEEP_AWAY from you and throws a
// volley of smoke balls (his fist glows first — step sideways!). After each
// volley he's out of breath for a few seconds and sinks down: run up and
// press E to bonk him. Five bonks wins; three smoke balls loses.
export function createFight({ balls, onEvent }) {
  const f = {
    on: false, phase: 'idle', t: 0, hp: BOSS_HP, hearts: PLAYER_HEARTS,
    x: HOME.x, z: HOME.z, yaw: 0, orbit: 1, left: 0, windup: 0, strike: 0, inv: 0,
  }
  function clearBalls() { for (const b of balls) { b.on = false; b.g.visible = false } }
  function start(p) {
    Object.assign(f, { on: true, phase: 'intro', t: 1.6, hp: BOSS_HP, hearts: PLAYER_HEARTS, windup: 0, strike: 0, inv: 0, orbit: Math.random() < 0.5 ? 1 : -1 })
    f.yaw = Math.atan2(p.x - f.x, p.z - f.z)
    clearBalls()
  }
  function stop() { f.on = false; f.phase = 'idle'; f.windup = 0; clearBalls() }
  function volleySize() { return 3 + (BOSS_HP - f.hp) } // 3, then 4, 5, 6, 7 as he gets angrier
  function throwBall(p) {
    const b = balls.find(bb => !bb.on)
    if (!b) return
    // from his raised fist toward where your chest is right now (no leading: sidestepping always works)
    const sx = f.x - Math.sin(f.yaw - Math.PI / 2) * 0.5, sz = f.z - Math.cos(f.yaw - Math.PI / 2) * 0.5, sy = 2.6
    const tx = p.x, tz = p.z, ty = 1.3
    const dx = tx - sx, dy = ty - sy, dz = tz - sz, d = Math.hypot(dx, dy, dz) || 1
    const sp = BALL_SPEED + (BOSS_HP - f.hp) * 0.3
    Object.assign(b, { on: true, x: sx, y: sy, z: sz, vx: dx / d * sp, vy: dy / d * sp, vz: dz / d * sp, t: 0 })
    b.g.visible = true
    onEvent('throw')
  }
  function bonk(p) {
    if (!f.on) return false
    const d = Math.hypot(p.x - f.x, p.z - f.z)
    if (f.phase !== 'tired') { onEvent(d < BONK_RANGE ? 'tooFresh' : 'whiff'); return true }
    if (d > BONK_RANGE) { onEvent('whiff'); return true }
    f.hp -= 1
    f.strike = 0.35
    // knocked back, away from you
    const ux = (f.x - p.x) / (d || 1), uz = (f.z - p.z) / (d || 1)
    f.x = clampX(f.x + ux * 4); f.z = clampZ(f.z + uz * 4)
    if (f.hp <= 0) { f.phase = 'over'; clearBalls(); onEvent('won'); return true }
    f.phase = 'throw'; f.t = 2; f.left = volleySize(); f.windup = 0
    onEvent('bonk')
    return true
  }
  const clampX = (x) => Math.max(YARD.minX + 1.5, Math.min(YARD.maxX - 1.5, x))
  const clampZ = (z) => Math.max(YARD.minZ + 2.4, Math.min(YARD.maxZ - 1.5, z))

  function step(dt, p) {
    f.strike = Math.max(0, f.strike - dt)
    f.inv = Math.max(0, f.inv - dt)
    // the balls fly whatever he's doing
    for (const b of balls) {
      if (!b.on) continue
      b.t += dt
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
      if (b.vy < 0 && b.y < 1.1) { b.vy = 0; b.y = 1.1 } // they level off at chest height and keep coming
      if (f.on && f.inv <= 0 && Math.hypot(b.x - p.x, b.y - 1.3, b.z - p.z) < HIT_R) {
        b.on = false; b.g.visible = false
        f.hearts -= 1
        f.inv = INVULN
        if (f.hearts <= 0) { f.phase = 'over'; clearBalls(); onEvent('lost'); return }
        onEvent('hit')
        continue
      }
      if (b.t > 3.5 || b.x < YARD.minX - 2 || b.x > YARD.maxX + 2 || b.z > YARD.maxZ + 2 || b.z < 9) { b.on = false; b.g.visible = false }
    }
    if (!f.on || f.phase === 'over') return
    f.t -= dt
    const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || 1
    const wantYaw = Math.atan2(dx, dz)
    let dy = wantYaw - f.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy))
    f.yaw += dy * Math.min(1, dt * 5)
    f.moving = false
    if (f.phase === 'intro') { if (f.t <= 0) { f.phase = 'throw'; f.t = 0.3; f.left = volleySize() } return }
    if (f.phase === 'tired') {
      if (f.t <= 0) { f.phase = 'throw'; f.t = 0.6; f.left = volleySize(); onEvent('recovered') }
      return
    }
    // throwing: drift to KEEP_AWAY from you, slowly circling
    const tx = p.x - dx / d * KEEP_AWAY + (-dz / d) * f.orbit * 2, tz = p.z - dz / d * KEEP_AWAY + (dx / d) * f.orbit * 2
    const mx = clampX(tx) - f.x, mz = clampZ(tz) - f.z, md = Math.hypot(mx, mz)
    if (md > 0.2) { const s = Math.min(md, FLOAT_SPEED * dt); f.x += mx / md * s; f.z += mz / md * s; f.moving = true }
    if (f.left > 0) {
      if (f.windup > 0) {
        f.windup += dt / WINDUP
        if (f.windup >= 1) { f.windup = 0; throwBall(p); f.left -= 1; f.t = BETWEEN; if (Math.random() < 0.3) f.orbit *= -1 }
      } else if (f.t <= 0 && d >= MIN_THROW_DIST) f.windup = 0.01
    } else if (f.t <= 0 && !balls.some(b => b.on)) {
      f.phase = 'tired'; f.t = TIRED
      onEvent('tired')
    }
  }
  return { f, start, stop, step, bonk, BOSS_HP, PLAYER_HEARTS }
}
