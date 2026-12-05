// ── 5 Nights at Noah's — game rules (pure: no THREE, no DOM) ───────────
// A night is a maze on a grid (true = wall). The player walks it in
// first person, collecting every book; then the exit opens. Noah walks
// the same grid: he wanders, follows noises, and chases on sight. If
// your flashlight is on him he freezes (animatronics hate being
// watched), but holding him burns battery fast.

import {
  CELL, PLAYER_R, WALK, SPRINT, STAMINA_MAX, BATTERY_MAX, BATTERY_DRAIN, BATTERY_FREEZE_DRAIN,
  BATTERY_RECHARGE, CATCH_DIST, FREEZE_RANGE, SIGHT_RANGE, ALL_NIGHTS,
} from './constants.js'

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── Maze ──────────────────────────────────────────────────────────────
// Recursive-backtracker maze on odd cells, then extra openings so it has
// loops (you can circle around Noah instead of being cornered in every
// dead end), plus a few open "clearings".
export function makeMaze(size, rand) {
  const g = Array.from({ length: size }, () => new Array(size).fill(true))
  const stack = [[1, 1]]
  g[1][1] = false
  while (stack.length) {
    const [x, y] = stack[stack.length - 1]
    const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy
      return nx > 0 && ny > 0 && nx < size - 1 && ny < size - 1 && g[ny][nx]
    })
    if (!dirs.length) { stack.pop(); continue }
    const [dx, dy] = dirs[Math.floor(rand() * dirs.length)]
    g[y + dy / 2][x + dx / 2] = false
    g[y + dy][x + dx] = false
    stack.push([x + dx, y + dy])
  }
  // knock out extra walls for loops
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    if (!g[y][x]) continue
    const horiz = !g[y][x - 1] && !g[y][x + 1] && g[y - 1][x] && g[y + 1][x]
    const vert = !g[y - 1][x] && !g[y + 1][x] && g[y][x - 1] && g[y][x + 1]
    if ((horiz || vert) && rand() < 0.14) g[y][x] = false
  }
  // a few clearings
  for (let k = 0; k < Math.floor(size / 6); k++) {
    const cx = 2 + Math.floor(rand() * (size - 5)), cy = 2 + Math.floor(rand() * (size - 5))
    for (let y = cy; y < cy + 2; y++) for (let x = cx; x < cx + 2; x++) g[y][x] = false
  }
  return g
}

function bfs(g, sx, sy) {
  const size = g.length
  const dist = Array.from({ length: size }, () => new Array(size).fill(-1))
  const q = [[sx, sy]]; dist[sy][sx] = 0
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy
      if (g[ny] && g[ny][nx] === false && dist[ny][nx] < 0) { dist[ny][nx] = dist[y][x] + 1; q.push([nx, ny]) }
    }
  }
  return dist
}

// Shortest path from (sx,sy) to (tx,ty) as a list of cells (excluding start).
export function findPath(g, sx, sy, tx, ty) {
  const size = g.length
  const prev = new Map()
  const key = (x, y) => y * size + x
  const q = [[sx, sy]]; prev.set(key(sx, sy), null)
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i]
    if (x === tx && y === ty) break
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy
      if (g[ny] && g[ny][nx] === false && !prev.has(key(nx, ny))) { prev.set(key(nx, ny), [x, y]); q.push([nx, ny]) }
    }
  }
  if (!prev.has(key(tx, ty))) return []
  const path = []
  let cur = [tx, ty]
  while (cur && !(cur[0] === sx && cur[1] === sy)) { path.push(cur); cur = prev.get(key(cur[0], cur[1])) }
  return path.reverse()
}

export const toWorld = (c) => c * CELL + CELL / 2
export const toCell = (w) => Math.floor(w / CELL)

export function isWall(g, wx, wz) {
  const cx = toCell(wx), cy = toCell(wz)
  return !g[cy] || g[cy][cx] !== false
}

// Line of sight across the grid (samples every quarter cell).
export function lineOfSight(g, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az)
  const n = Math.ceil(d / (CELL / 4))
  for (let i = 1; i < n; i++) {
    const t = i / n
    if (isWall(g, ax + (bx - ax) * t, az + (bz - az) * t)) return false
  }
  return true
}

// ── A night ───────────────────────────────────────────────────────────
export function makePlayer(id, name, start, idx = 0) {
  return {
    id, name, x: toWorld(start[0]) + (idx % 2) * 0.6 - 0.3, z: toWorld(start[1]) + (idx > 1 ? 0.6 : 0) - 0.3, yaw: Math.PI * 0.25 + Math.PI, pitch: 0,
    stamina: STAMINA_MAX, staminaMax: STAMINA_MAX, battery: BATTERY_MAX, batteryMax: BATTERY_MAX, rechargeMul: 1, wide: false, turbo: false,
    light: true, bob: 0, moving: false, sprinting: false, down: 0, graceT: 0, speedT: 0, lives: 0,
  }
}

// Shop upgrades (perks = { bigBattery, fastCharge, wideBeam, turbo, sneakers, lives })
export function applyPerks(p, perks = {}) {
  if (perks.bigBattery) { p.batteryMax = BATTERY_MAX * 1.5; p.battery = p.batteryMax }
  if (perks.fastCharge) p.rechargeMul = 2
  if (perks.wideBeam) p.wide = true
  if (perks.turbo) p.turbo = true
  if (perks.sneakers) { p.staminaMax = STAMINA_MAX * 1.6; p.stamina = p.staminaMax }
  p.lives = perks.lives || 0
}

// Power-ups (bought in the lobby). Returns true if it was used.
export function useItem(s, p, kind) {
  if (s.status !== 'playing' || p.down > 0) return false
  if (kind === 'speed') { p.speedT = 6; s.events.push({ type: 'item', kind }); return true }
  if (kind === 'battery') { if (p.battery >= p.batteryMax - 1) return false; p.battery = p.batteryMax; s.events.push({ type: 'item', kind }); return true }
  if (kind === 'decoy') { dropDecoy(s, p.x, p.z); s.events.push({ type: 'item', kind }); return true }
  return false
}
export function dropDecoy(s, x, z) { s.decoy = { x, z, t: 9 } }

// players: [{ id, name }] (solo: omitted). The first one is "you" on this computer
// unless the caller swaps s.player afterwards.
export function createNight(nightIndex, seed = Date.now(), players = null) {
  const night = ALL_NIGHTS[nightIndex]
  const rand = rng(seed + nightIndex * 977)
  const size = night.size
  const grid = makeMaze(size, rand)
  const start = [1, 1]
  const dist = bfs(grid, 1, 1)
  // the exit goes at the farthest open cell from the start
  let exit = start, far = -1
  const open = []
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (dist[y][x] < 0) continue
    open.push([x, y])
    if (dist[y][x] > far) { far = dist[y][x]; exit = [x, y] }
  }
  // books: spread out, not right next to the start, preferring dead ends
  const deadEnd = ([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => grid[y + dy][x + dx] === false).length === 1
  const candidates = open.filter(([x, y]) => dist[y][x] > 4 && !(x === exit[0] && y === exit[1]))
  candidates.sort((a, b) => (deadEnd(b) ? 1 : 0) - (deadEnd(a) ? 1 : 0) + (rand() - 0.5) * 0.8)
  const books = []
  for (const c of candidates) {
    if (books.length >= night.books) break
    if (books.every(b => Math.abs(b.cx - c[0]) + Math.abs(b.cy - c[1]) >= Math.max(4, size / 4))) books.push({ cx: c[0], cy: c[1], x: toWorld(c[0]), z: toWorld(c[1]), taken: false, bob: rand() * 6 })
  }
  for (const c of candidates) { // if spacing was too strict, fill the rest anywhere
    if (books.length >= night.books) break
    if (!books.some(b => b.cx === c[0] && b.cy === c[1])) books.push({ cx: c[0], cy: c[1], x: toWorld(c[0]), z: toWorld(c[1]), taken: false, bob: rand() * 6 })
  }
  // Noah starts in the farthest-ish area from the player, but not ON the exit
  const noahCells = open.filter(([x, y]) => dist[y][x] > far * 0.6 && !(x === exit[0] && y === exit[1]))
  const nc = noahCells[Math.floor(rand() * noahCells.length)] || exit
  // decorations: some open cells get props (rendered per theme)
  const props = open.filter(([x, y]) => dist[y][x] > 1 && rand() < 0.12 && !books.some(b => b.cx === x && b.cy === y)).map(([x, y]) => ({ x: toWorld(x) + (rand() - 0.5) * 1.2, z: toWorld(y) + (rand() - 0.5) * 1.2, kind: Math.floor(rand() * 3), rot: rand() * 6.28 }))

  const st = {
    nightIndex, night, size, grid, seed,
    status: 'intro', // intro | playing | caught | escaped
    t: 0, introT: 3.2,
    start,
    noah: {
      x: toWorld(nc[0]), z: toWorld(nc[1]), yaw: 0, mode: 'wander', path: [], repath: 0, frozen: false, lastSeen: null,
      stepT: 0, alertT: 0, graceT: 6, walkPhase: 0, steps: 0, spots: 0, retreats: 0, catches: 0,
    },
    books, exit: { cx: exit[0], cy: exit[1], x: toWorld(exit[0]), z: toWorld(exit[1]) }, exitOpen: false, props,
    events: [], rand,
    multi: !!players,
  }
  const list = (players || [{ id: 'me', name: 'You' }]).map((pl, i) => makePlayer(pl.id, pl.name, start, i))
  st.players = list
  st.player = list[0]
  return st
}

export function booksLeft(s) { return s.books.filter(b => !b.taken).length }

function moveCircle(g, ent, dx, dz, r) {
  // axis-separated slide against wall cells
  const tryAxis = (nx, nz) => !isWall(g, nx - r, nz - r) && !isWall(g, nx + r, nz - r) && !isWall(g, nx - r, nz + r) && !isWall(g, nx + r, nz + r)
  if (tryAxis(ent.x + dx, ent.z)) ent.x += dx
  if (tryAxis(ent.x, ent.z + dz)) ent.z += dz
}

// Is this player's flashlight pointed at Noah (in range, in view, nothing in between)?
export function lightOnNoah(s, p) {
  const n = s.noah
  if (!p.light || p.down > 0 || n.mode === 'retreat') return false
  const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz)
  if (d > FREEZE_RANGE || d < 0.01) return false
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  return (fx * dx + fz * dz) / d > (p.wide ? 0.6 : 0.75) && lineOfSight(s.grid, p.x, p.z, n.x, n.z)
}

// One player's own movement, stamina and flashlight. In multiplayer each
// computer runs this only for its own player.
// input: { forward, back, left, right, sprint, turn, pitch, toggleLight }
export function stepPlayer(s, p, input, dt) {
  if (p.down > 0) return
  if (p.graceT > 0) p.graceT -= dt
  p.yaw += input.turn || 0
  p.pitch = Math.max(-1.2, Math.min(1.2, p.pitch + (input.pitch || 0)))
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw)
  let mx = 0, mz = 0
  if (input.forward) { mx += fx; mz += fz }
  if (input.back) { mx -= fx; mz -= fz }
  if (input.left) { mx -= rx; mz -= rz }
  if (input.right) { mx += rx; mz += rz }
  const ml = Math.hypot(mx, mz)
  p.moving = ml > 0
  if (p.speedT > 0) p.speedT -= dt
  p.sprinting = !!input.sprint && p.moving && p.stamina > 0
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt)
  else p.stamina = Math.min(p.staminaMax || STAMINA_MAX, p.stamina + dt * 0.6)
  if (ml > 0) {
    const sp = (p.sprinting ? SPRINT : WALK) * (p.speedT > 0 ? 1.7 : 1) * dt / ml
    moveCircle(s.grid, p, mx * sp, mz * sp, PLAYER_R)
    p.bob += dt * (p.sprinting ? 13 : 9)
  }
  if (input.toggleLight) { p.light = !p.light && p.battery > 1; s.events.push({ type: 'click' }) }
  if (p.light) {
    p.battery -= (BATTERY_DRAIN + (s.noah.frozen && lightOnNoah(s, p) ? BATTERY_FREEZE_DRAIN : 0)) * dt
    if (p.battery <= 0) { p.battery = 0; p.light = false; s.events.push({ type: 'batteryDead' }) }
  } else p.battery = Math.min(p.batteryMax || BATTERY_MAX, p.battery + BATTERY_RECHARGE * (p.rechargeMul || 1) * dt)
}

const alive = (p) => p.down <= 0

// Books, the exit, and Noah. Solo runs this every frame; in multiplayer
// only the host does, and sends the results to everyone.
export function stepWorld(s, dt) {
  const n = s.noah, night = s.night
  const players = s.players

  // knocked-out players come back at the start after a while
  for (const p of players) {
    if (p.down > 0) {
      p.down -= dt
      if (p.down <= 0) { p.down = 0; p.x = toWorld(s.start[0]); p.z = toWorld(s.start[1]); p.graceT = 4; p.battery = p.batteryMax || BATTERY_MAX; s.events.push({ type: 'revived', id: p.id }) }
    }
  }

  // ── books (anyone can grab them)
  for (const b of s.books) {
    if (b.taken) continue
    const p = players.find(pl => alive(pl) && Math.hypot(b.x - pl.x, b.z - pl.z) < 1.1)
    if (p) {
      b.taken = true
      s.events.push({ type: 'book', left: booksLeft(s), by: p.id })
      // grabbing a book makes noise: Noah hears where you are
      n.lastSeen = { x: p.x, z: p.z }
      if (n.mode === 'wander') { n.mode = 'hunt'; n.repath = 0 }
      if (booksLeft(s) === 0) { s.exitOpen = true; s.events.push({ type: 'exitOpen' }) }
    }
  }
  if (s.exitOpen && players.some(p => alive(p) && Math.hypot(s.exit.x - p.x, s.exit.z - p.z) < 1.2)) { s.status = 'escaped'; s.events.push({ type: 'escaped' }); return }

  // ── Noah
  if (n.graceT > 0) n.graceT -= dt
  const sightRange = SIGHT_RANGE * (0.6 + s.nightIndex * 0.1)
  // who can he see? he goes for the closest one
  let target = null, tDist = Infinity
  for (const p of players) {
    if (!alive(p) || p.graceT > 0) continue
    const d = Math.hypot(p.x - n.x, p.z - n.z)
    if (d < sightRange && d < tDist && lineOfSight(s.grid, n.x, n.z, p.x, p.z)) { target = p; tDist = d }
  }
  // anyone shining a light on him freezes him
  const holders = players.filter(p => lightOnNoah(s, p))
  n.frozen = holders.length > 0
  if (n.frozen) {
    n.freezeT = (n.freezeT || 0) + dt * (1 + (holders.length - 1) * 0.5) * (holders.some(h => h.turbo) ? 1.6 : 1)
    // held in the light long enough: he powers down and stomps off somewhere far away
    if (n.freezeT > 1.2) {
      n.freezeT = 0; n.frozen = false
      sendAway(s, holders[0])
      n.retreats++
      s.events.push({ type: 'noahRetreat' })
    }
  } else if (n.freezeT > 0) n.freezeT = Math.max(0, n.freezeT - dt * 0.5)
  if (n.mode === 'retreat') { n.retreatT -= dt; if (n.retreatT <= 0) { n.mode = 'wander'; n.path = [] } }

  // a decoy book pulls him away unless someone is right in front of him
  if (s.decoy) {
    s.decoy.t -= dt
    if (s.decoy.t <= 0 || Math.hypot(s.decoy.x - n.x, s.decoy.z - n.z) < 1) { s.decoy = null; s.events.push({ type: 'decoyGone' }) }
    else if (n.mode !== 'retreat' && !(target && tDist < 3.5)) {
      if (n.mode !== 'decoy') { n.path = []; n.repath = 0 }
      n.mode = 'decoy'; n.lastSeen = { x: s.decoy.x, z: s.decoy.z }; target = null
    }
  } else if (n.mode === 'decoy') { n.mode = 'wander'; n.path = [] }
  if (target && n.graceT <= 0 && n.mode !== 'retreat') {
    if (n.mode !== 'chase') { s.events.push({ type: 'spotted', id: target.id }); n.spots++; n.alertT = 1.2 }
    n.mode = 'chase'; n.lastSeen = { x: target.x, z: target.z }
  } else if (n.mode === 'chase') {
    n.mode = 'hunt'; n.repath = 0
  }
  // noise: sprinting nearby gives you away
  for (const p of players) if (alive(p) && p.sprinting && n.mode === 'wander' && Math.hypot(p.x - n.x, p.z - n.z) < 7) { n.mode = 'hunt'; n.lastSeen = { x: p.x, z: p.z }; n.repath = 0 }
  if (n.alertT > 0) n.alertT -= dt

  if (!n.frozen) {
    const speed = n.mode === 'chase' ? night.noahChase : n.mode === 'retreat' ? night.noahSpeed * 1.4 : night.noahSpeed
    let tx, tz
    if (n.mode === 'chase' && target && tDist < CELL * 1.2) { tx = target.x; tz = target.z }
    else {
      n.repath -= dt
      if (n.mode !== 'retreat' && (n.repath <= 0 || !n.path.length)) {
        n.repath = n.mode === 'chase' ? 0.35 : 1.5
        let goal
        if ((n.mode === 'chase' || n.mode === 'hunt' || n.mode === 'decoy') && n.lastSeen) goal = [toCell(n.lastSeen.x), toCell(n.lastSeen.z)]
        else if (!n.path.length) {
          for (let k = 0; k < 20; k++) {
            const gx = 1 + Math.floor(s.rand() * (s.size - 2)), gy = 1 + Math.floor(s.rand() * (s.size - 2))
            if (s.grid[gy][gx] === false) { goal = [gx, gy]; break }
          }
        }
        if (goal) n.path = findPath(s.grid, toCell(n.x), toCell(n.z), goal[0], goal[1])
      }
      if (n.path.length) {
        const [cx, cy] = n.path[0]
        tx = toWorld(cx); tz = toWorld(cy)
        if (Math.hypot(tx - n.x, tz - n.z) < 0.25) {
          n.path.shift()
          if (!n.path.length && n.mode === 'hunt') { n.mode = 'wander'; n.lastSeen = null }
        }
      }
    }
    if (tx != null) {
      const ddx = tx - n.x, ddz = tz - n.z, dl = Math.hypot(ddx, ddz)
      if (dl > 0.01) {
        const stepLen = Math.min(dl, speed * dt)
        moveCircle(s.grid, n, ddx / dl * stepLen, ddz / dl * stepLen, 0.3)
        const want = Math.atan2(-ddx, -ddz)
        let d = want - n.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
        n.yaw += d * Math.min(1, dt * 8)
        n.walkPhase += dt * speed * 2.2
        // heavy animatronic footsteps (each computer plays them by its own distance)
        n.stepT -= dt * speed
        if (n.stepT <= 0) { n.stepT = 1.15; n.steps++; s.events.push({ type: 'noahStep' }) }
      }
    }
  }

  // ── catching
  if (n.graceT <= 0 && n.mode !== 'retreat') {
    for (const p of players) {
      if (!alive(p) || p.graceT > 0) continue
      if (Math.hypot(p.x - n.x, p.z - n.z) >= CATCH_DIST) continue
      n.catches++
      if (p.lives > 0) {
        // an Extra Life: you slip away back to the start
        p.lives--
        p.x = toWorld(s.start[0]); p.z = toWorld(s.start[1]); p.graceT = 4
        sendAway(s, p)
        s.events.push({ type: 'lifeUsed', id: p.id })
        break
      }
      s.events.push({ type: 'caught', id: p.id })
      if (!s.multi) { s.status = 'caught'; return }
      // multiplayer: that player is knocked out for a bit; Noah stomps off
      p.down = 10
      p.light = false
      sendAway(s, p)
      n.retreatT = 4
      if (players.every(pl => !alive(pl))) { s.status = 'caught'; return }
      break
    }
  }
}

function sendAway(s, from) {
  const n = s.noah
  n.mode = 'retreat'; n.retreatT = 7 - s.nightIndex * 0.6
  const far = []
  for (let y = 1; y < s.size - 1; y++) for (let x = 1; x < s.size - 1; x++) if (s.grid[y][x] === false && Math.abs(x - toCell(from.x)) + Math.abs(y - toCell(from.z)) > s.size * 0.7) far.push([x, y])
  const g = far[Math.floor(s.rand() * far.length)]
  n.path = g ? findPath(s.grid, toCell(n.x), toCell(n.z), g[0], g[1]) : []
}

// The intro countdown + game clock. Everyone runs this.
export function stepClock(s, dt) {
  s.t += dt
  if (s.status === 'intro') { s.introT -= dt; if (s.introT <= 0) s.status = 'playing' }
}

// Solo: everything, every frame.
export function step(s, input, dt) {
  if (dt <= 0) return
  dt = Math.min(dt, 0.05)
  stepClock(s, dt)
  if (s.status !== 'playing') return
  stepPlayer(s, s.player, input, dt)
  stepWorld(s, dt)
}

// Helper for the HUD: direction (radians, relative to where you're
// looking) and distance to the nearest book, or to the exit once open.
export function nearestTarget(s) {
  const p = s.player
  let best = null
  if (s.exitOpen) best = { x: s.exit.x, z: s.exit.z, exit: true }
  else for (const b of s.books) {
    if (b.taken) continue
    const d = Math.hypot(b.x - p.x, b.z - p.z)
    if (!best || d < best.d) best = { x: b.x, z: b.z, d }
  }
  if (!best) return null
  const ang = Math.atan2(-(best.x - p.x), -(best.z - p.z)) - p.yaw
  return { angle: ang, dist: Math.hypot(best.x - p.x, best.z - p.z), exit: !!best.exit }
}
