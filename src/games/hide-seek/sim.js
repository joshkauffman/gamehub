// ── Hide & Seek Monsters: the rules (pure, no THREE) ─────────────────────
// x/z in metres on the map floor; yaw 0 looks toward -z.
import { buildMap, isWall, lineOfSight, pathTo, roomIndex, T } from './maps.js'

export const HIDE_TIME = 30, SEEK_TIME = 150, CHAOS_TIME = 30

export const MONSTERS = [
  { id: 'slimo', name: 'Slimo', emoji: '🟢', color: 0x5ae84a, desc: 'Slime. Power: ZOOM! super slide.', power: 'zoom', cost: 0 },
  { id: 'fuzz', name: 'Fuzz', emoji: '🟣', color: 0xb07aff, desc: 'Fuzzball. Power: double jump.', power: 'jump', cost: 0 },
  { id: 'blinky', name: 'Blinky', emoji: '👁️', color: 0x4ab8ff, desc: 'One-eyed blob. Power: X-ray eye sees the seeker through walls.', power: 'xray', cost: 0 },
  { id: 'boo', name: 'Boo', emoji: '👻', color: 0xeef0ff, desc: 'Tiny ghost. Power: silent float, hides you from the radar.', power: 'quiet', cost: 40 },
  { id: 'shroomy', name: 'Shroomy', emoji: '🍄', color: 0xff5a5a, desc: 'Mushroom. Power: spore puff makes the seeker sneeze and freeze!', power: 'spores', cost: 60 },
  { id: 'chompy', name: 'Chompy', emoji: '📦', color: 0xffb84a, desc: 'Box mimic. Moves while disguised without wobbling. Power: CHOMP scares the seeker away.', power: 'chomp', cost: 80 },
]
export const SEEKERS = [
  { id: 'grumble', name: 'Grumble', emoji: '👹', color: 0x6a8aff, desc: 'The big friendly seeker. Power: super sniff shows which room the nearest monster is in.', speed: 4.7, power: 'sniff', cd: 18 },
  { id: 'ghost', name: 'Giant Ghost', emoji: '👻', color: 0xd8e8ff, desc: 'BOSS. Floats through walls and sees invisible monsters. Power: BOO! scares disguises off.', speed: 4.0, power: 'boo', cd: 22, boss: true },
  { id: 'minotaur', name: 'The Minotaur', emoji: '🐂', color: 0x8a5a3a, desc: 'BOSS. Power: CHARGE! smashes through furniture.', speed: 4.3, power: 'charge', cd: 10, boss: true },
  { id: 'janitor', name: 'Robot Janitor', emoji: '🤖', color: 0x9aa8b8, desc: 'BOSS. Hold power to VACUUM up anything that moves.', speed: 4.1, power: 'vacuum', cd: 0, boss: true },
  { id: 'general', name: 'Toy Soldier General', emoji: '💂', color: 0xd83a3a, desc: 'BOSS. Commands toy soldiers that shout when they spot a monster. Power: call them to you.', speed: 4.5, power: 'soldiers', cd: 14, boss: true },
  { id: 'shadow', name: 'The Shadow', emoji: '🌑', color: 0x2a2a3a, desc: 'BOSS. The lights go dark. Power: teleport through the shadows.', speed: 4.7, power: 'teleport', cd: 14, boss: true },
]
export const HATS = [
  { id: 'none', name: 'No hat', emoji: '🚫', cost: 0 },
  { id: 'party', name: 'Party hat', emoji: '🥳', cost: 15 },
  { id: 'crown', name: 'Crown', emoji: '👑', cost: 30 },
  { id: 'bow', name: 'Big bow', emoji: '🎀', cost: 15 },
  { id: 'pirate', name: 'Pirate hat', emoji: '🏴‍☠️', cost: 25 },
  { id: 'wizard', name: 'Wizard hat', emoji: '🧙', cost: 25 },
]
export const monsterDef = (id) => MONSTERS.find(m => m.id === id) || MONSTERS[0]
export const seekerDef = (id) => SEEKERS.find(m => m.id === id) || SEEKERS[0]

let NID = 1
const nid = () => NID++
const rnd = (a, b) => a + Math.random() * (b - a)
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a }
export const fwd = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)]
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz)
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function ev(s, type, d) { s.events.push({ ...d, type }) }
export const blankInput = () => ({ mx: 0, mz: 0, yaw: null, turn: 0, pitch: 0, jump: false, use: false, bonk: false, power: false, powerHeld: false, invis: false, decoy: false, taunt: false })

// setup: { map, seed, players: [{ id, name, role, monster|seeker, human, hat }], diff }
export function createGame(setup) {
  const m = buildMap(setup.map, setup.seed || 1)
  const s = {
    t: 0, phase: 'hide', phaseT: setup.hideTime ?? HIDE_TIME, seekTime: setup.seekTime ?? SEEK_TIME, map: m, mapId: setup.map, seed: setup.seed || 1,
    players: [], decoys: [], soldiers: [], pet: null, events: [], winner: null, chaos: false, diff: setup.diff ?? 0.6,
    props: m.props.map(p => ({ ...p, broken: false, jx: 0, jz: 0 })), spots: m.spots.map(p => ({ ...p, who: null })),
    pings: [],
  }
  let hi = 0
  for (const p of setup.players) {
    const start = p.role === 'seeker' ? m.seekerStart : m.hiderStarts[hi++ % m.hiderStarts.length]
    s.players.push({
      id: p.id || 'p' + nid(), name: p.name, role: p.role, kind: p.role === 'seeker' ? (p.seeker || 'grumble') : (p.monster || 'slimo'), human: !!p.human, hat: p.hat || 'none',
      x: start.x + rnd(-0.5, 0.5), z: start.z + rnd(-0.5, 0.5), y: 0, vy: 0, yaw: rnd(-3, 3), pitch: 0, ground: true, jumps: 0,
      disguise: null, spot: null, invisT: 0, invisCd: 0, powerCd: 0, powerT: 0, decoyCd: 0, tauntCd: 0, bonkCd: 0,
      jailed: false, freeT: 0, stunT: 0, moving: 0, points: 0, found: 0, rescues: 0, taunts: 0, input: blankInput(), ai: null,
    })
  }
  s.seeker = s.players.find(p => p.role === 'seeker')
  // the seeker's pet helper
  s.pet = { x: m.seekerStart.x + 1, z: m.seekerStart.z, y: 1.2, target: null, t: 0, bark: 0 }
  return s
}

// ── collisions ──
const R_HIDER = 0.33, R_SEEKER = 0.45
function solidsNear(s, x, z) {
  const out = []
  for (const p of s.props) if (!p.broken && Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3) out.push(p)
  for (const p of s.spots) if (Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3) out.push(p)
  return out
}
function collide(s, e, r, ghost) {
  const m = s.map
  if (!ghost) {
    const tx0 = Math.floor((e.x - r) / T), tx1 = Math.floor((e.x + r) / T), tz0 = Math.floor((e.z - r) / T), tz1 = Math.floor((e.z + r) / T)
    for (let tz = tz0; tz <= tz1; tz++) for (let tx = tx0; tx <= tx1; tx++) {
      if (m.g[tz]?.[tx] !== '#') continue
      const nx = Math.max(tx * T, Math.min((tx + 1) * T, e.x)), nz = Math.max(tz * T, Math.min((tz + 1) * T, e.z))
      const dx = e.x - nx, dz = e.z - nz, d = Math.hypot(dx, dz)
      if (d < r && d > 1e-5) { e.x += dx / d * (r - d); e.z += dz / d * (r - d) }
      else if (d <= 1e-5) { e.x = (tx + 0.5) * T + (e.x > (tx + 0.5) * T ? 1 : -1) * (T / 2 + r) }
    }
    if (e.y < 0.6) for (const p of solidsNear(s, e.x, e.z)) {
      if (p.who === e.id) continue
      const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz), mm = p.r * 0.85 + r
      if (d < mm && d > 1e-5) { e.x = p.x + dx / d * mm; e.z = p.z + dz / d * mm }
    }
  }
  e.x = Math.max(T + r, Math.min((m.W - 1) * T - r, e.x))
  e.z = Math.max(T + r, Math.min((m.H - 1) * T - r, e.z))
}

// ── what the seeker can see ──
function visibleTo(s, seeker, h, range = 13) {
  if (h.jailed || h.spot) return false
  const d = dist(seeker, h)
  if (d > range) return false
  if (!lineOfSight(s.map, seeker.x, seeker.z, h.x, h.z)) return seeker.kind === 'ghost' && d < 6
  const ang = Math.abs(wrapA(yawTo(h.x - seeker.x, h.z - seeker.z) - seeker.yaw))
  if (ang > 1.2) return false
  if (h.invisT > 0) return seeker.kind === 'ghost' || (inBeam(seeker, h) && d < 9)
  return true
}
export function inBeam(seeker, h) {
  const ang = Math.abs(wrapA(yawTo(h.x - seeker.x, h.z - seeker.z) - seeker.yaw))
  return ang < 0.42 && dist(seeker, h) < 11
}

// ── catching ──
function jail(s, h, by) {
  if (h.jailed || h.freeT > 0) return
  if (h.spot) { const sp = s.spots.find(q => q.id === h.spot); if (sp) sp.who = null; h.spot = null }
  h.jailed = true
  h.disguise = null
  h.invisT = 0
  const j = s.map.jail
  const n = s.players.filter(p => p.jailed).length
  h.x = j.x + Math.cos(n * 2.1) * 0.7; h.z = j.z + Math.sin(n * 2.1) * 0.7
  if (by) { by.found++; by.points += 15 }
  ev(s, 'found', { id: h.id, name: h.name, by: by?.name, x: h.x, z: h.z })
  if (s.players.filter(p => p.role === 'hider').every(p => p.jailed)) endGame(s, 'seeker')
}
function freeAll(s, rescuer) {
  const jailed = s.players.filter(p => p.jailed)
  if (!jailed.length) return false
  for (const h of jailed) { h.jailed = false; h.freeT = 3; h.x = s.map.lever.x + rnd(-1, 1); h.z = s.map.lever.z + 1.2 + rnd(0, 1) }
  rescuer.rescues++
  rescuer.points += 10
  ev(s, 'freed', { name: rescuer.name, n: jailed.length })
  return true
}

// Bonk! (the seeker's hammer)
function bonk(s, sk) {
  sk.bonkCd = 0.45
  const [fx, fz] = fwd(sk.yaw)
  const reach = sk.kind === 'minotaur' ? 2.6 : 2.3
  ev(s, 'bonk', { x: sk.x + fx * 1.2, z: sk.z + fz * 1.2 })
  const inFront = (o, r = 0) => { const dx = o.x - sk.x, dz = o.z - sk.z, d = Math.hypot(dx, dz); return d < reach + r && (dx * fx + dz * fz) / (d || 1) > 0.55 }
  // a monster right there?
  let best = null, bd = 1e9
  for (const h of s.players) {
    if (h.role !== 'hider' || h.jailed || h.spot) continue
    if (h.invisT > 0 && !inBeam(sk, h) && sk.kind !== 'ghost') continue
    if (inFront(h, h.disguise ? h.disguise.r : 0.3)) { const d = dist(sk, h); if (d < bd) { bd = d; best = h } }
  }
  if (best) { jail(s, best, sk); return }
  for (let i = 0; i < s.decoys.length; i++) if (inFront(s.decoys[i], 0.3)) { const d = s.decoys.splice(i, 1)[0]; ev(s, 'decoyPop', { x: d.x, z: d.z, owner: d.owner }); return }
  for (const sp of s.spots) {
    if (!inFront(sp, sp.r)) continue
    ev(s, 'openSpot', { id: sp.id, x: sp.x, z: sp.z })
    if (sp.who) { const h = s.players.find(p => p.id === sp.who); if (h) jail(s, h, sk) }
    else { sk.bonkCd = 0.8; ev(s, 'empty', { x: sp.x, z: sp.z, kind: sp.kind }) }
    return
  }
  for (const p of s.props) if (!p.broken && inFront(p, p.r)) { sk.bonkCd = 0.9; ev(s, 'boing', { x: p.x, z: p.z, kind: p.kind }); return }
}

// ── hider actions ──
function lookTarget(s, p, list, maxD = 2.6) {
  const [fx, fz] = fwd(p.yaw)
  let best = null, bs = 1e9
  for (const o of list) {
    if (o.broken) continue
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz)
    if (d > maxD + o.r) continue
    const dot = (dx * fx + dz * fz) / (d || 1)
    // right next to it counts even if you're not facing it (top-down)
    if (dot < 0.5 && d > o.r + 0.9) continue
    const sc = d - dot
    if (sc < bs) { bs = sc; best = o }
  }
  return best
}
export function hiderUse(s, p) {
  if (p.jailed) return
  if (p.spot) { const sp = s.spots.find(q => q.id === p.spot); if (sp) { sp.who = null; const [fx, fz] = fwd(p.yaw); p.x = sp.x + fx * (sp.r + 0.5); p.z = sp.z + fz * (sp.r + 0.5) } p.spot = null; ev(s, 'unhide', { id: p.id }); return }
  if (dist(p, s.map.lever) < 1.6 && s.players.some(q => q.jailed)) { freeAll(s, p); return }
  const sp = lookTarget(s, p, s.spots.filter(q => !q.who), 1.8)
  if (sp && !p.disguise) { p.spot = sp.id; sp.who = p.id; p.x = sp.x; p.z = sp.z; ev(s, 'hide', { id: p.id, kind: sp.kind }); return }
  const pr = lookTarget(s, p, s.props, 3)
  if (pr) { p.disguise = { kind: pr.kind, r: pr.r, h: pr.h, yaw: pr.yaw }; ev(s, 'disguise', { id: p.id, kind: pr.kind }); return }
  if (p.disguise) { p.disguise = null; ev(s, 'undisguise', { id: p.id }) }
}
export const hiderPrompt = (s, p) => {
  if (p.jailed) return s.players.some(q => q.role === 'hider' && !q.jailed) ? 'In monster jail! Wait for a friend to pull the lever…' : 'In monster jail!'
  if (p.spot) return 'E: come out'
  if (dist(p, s.map.lever) < 1.6 && s.players.some(q => q.jailed)) return 'E: PULL THE LEVER to free everyone!'
  const sp = lookTarget(s, p, s.spots.filter(q => !q.who), 1.8)
  if (sp && !p.disguise) return `E: hide in the ${sp.kind}`
  const pr = lookTarget(s, p, s.props, 3)
  if (pr) return `E: turn into a ${pr.kind}`
  if (p.disguise) return 'E: turn back into a monster'
  return ''
}

function usePower(s, p) {
  if (p.powerCd > 0 || p.jailed) return
  if (p.role === 'hider') {
    const pw = monsterDef(p.kind).power
    if (pw === 'zoom') { p.powerT = 3.5; p.powerCd = 12 }
    else if (pw === 'jump') { if (p.ground) { p.vy = 9; p.ground = false }; p.powerCd = 2.5 }
    else if (pw === 'xray') { p.powerT = 6; p.powerCd = 16 }
    else if (pw === 'quiet') { p.powerT = 7; p.powerCd = 18 }
    else if (pw === 'spores') { p.powerCd = 20; ev(s, 'spores', { x: p.x, z: p.z }); const sk = s.seeker; if (sk && dist(sk, p) < 4.5) { sk.stunT = 2.8; ev(s, 'stunned', { name: sk.name, why: 'ACHOO!' }) } }
    else if (pw === 'chomp') { p.powerCd = 20; ev(s, 'chomp', { x: p.x, z: p.z }); const sk = s.seeker; if (sk && dist(sk, p) < 3.5) { const d = dist(sk, p) || 1; sk.x += (sk.x - p.x) / d * 3; sk.z += (sk.z - p.z) / d * 3; collide(s, sk, R_SEEKER, sk.kind === 'ghost'); sk.stunT = 1.5; ev(s, 'stunned', { name: sk.name, why: 'CHOMP!' }) } }
    ev(s, 'power', { id: p.id, power: pw })
    return
  }
  const D = seekerDef(p.kind)
  if (D.power === 'vacuum') return // held, see stepSeeker
  p.powerCd = D.cd
  if (D.power === 'sniff') {
    const h = nearestHider(s, p)
    if (h) { const ri = roomIndex(s.map, h.x, h.z); ev(s, 'sniff', { room: s.map.rooms[ri]?.name, x: h.x, z: h.z, id: p.id }); s.pings.push({ x: h.x, z: h.z, t: 3.5, kind: 'sniff' }) }
  } else if (D.power === 'boo') {
    ev(s, 'boo', { x: p.x, z: p.z })
    for (const h of s.players) if (h.role === 'hider' && !h.jailed && dist(h, p) < 9) { if (h.disguise) { h.disguise = null; h.revealT = 3 } h.invisT = 0 }
  } else if (D.power === 'charge') { p.powerT = 2.2; ev(s, 'charge', {}) }
  else if (D.power === 'soldiers') { for (const so of s.soldiers) so.goto = { x: p.x + rnd(-2, 2), z: p.z + rnd(-2, 2) }; ev(s, 'soldiersCome', {}) }
  else if (D.power === 'teleport') {
    const rooms = s.map.rooms
    const r = rooms[Math.floor(Math.random() * rooms.length)]
    p.x = ((r.x0 + r.x1) / 2 + 0.5) * T; p.z = ((r.y0 + r.y1) / 2 + 0.5) * T
    ev(s, 'teleport', { x: p.x, z: p.z })
  }
}
function nearestHider(s, from) {
  let best = null, bd = 1e9
  for (const h of s.players) { if (h.role !== 'hider' || h.jailed) continue; const d = dist(h, from); if (d < bd) { bd = d; best = h } }
  return best
}

// ── moving any player ──
function stepPlayer(s, p, dt) {
  const inp = p.input
  for (const k of ['invisT', 'invisCd', 'powerCd', 'powerT', 'decoyCd', 'tauntCd', 'bonkCd', 'stunT', 'freeT', 'revealT']) p[k] = Math.max(0, (p[k] || 0) - dt)
  if (inp.yaw != null) p.yaw = inp.yaw
  else p.yaw = wrapA(p.yaw - inp.turn * 2.6 * dt)
  p.pitch = inp.pitch || 0
  const seeker = p.role === 'seeker'
  if (p.jailed) {
    // wander inside the cage
    const j = s.map.jail
    const d = Math.hypot(p.x - j.x, p.z - j.z)
    if (d > j.r - 0.35) { p.x = j.x + (p.x - j.x) / d * (j.r - 0.35); p.z = j.z + (p.z - j.z) / d * (j.r - 0.35) }
  }
  const frozen = (seeker && s.phase === 'hide') || p.stunT > 0 || p.spot
  let speed = seeker ? seekerDef(p.kind).speed : 4.3
  if (!seeker && p.disguise) speed *= p.kind === 'chompy' ? 0.85 : 0.6
  if (!seeker && p.powerT > 0 && monsterDef(p.kind).power === 'zoom') speed *= 1.9
  if (seeker && s.chaos) speed *= 1.12
  if (seeker && p.kind === 'minotaur' && p.powerT > 0) speed = 10
  if (s.phase === 'hide' && !seeker) speed *= 1.15
  const [fx, fz] = fwd(p.yaw)
  let mx = inp.mx, mz = inp.mz
  if (seeker && p.kind === 'minotaur' && p.powerT > 0) { mx = 0; mz = 1 }
  const len = Math.hypot(mx, mz) || 1
  const k = frozen ? 0 : Math.min(1, Math.hypot(mx, mz))
  const vx = (fx * mz - fz * mx) / len * speed * k, vz = (fz * mz + fx * mx) / len * speed * k
  const ox = p.x, oz = p.z
  p.x += vx * dt; p.z += vz * dt
  // jumping (and Fuzz's double jump)
  if (inp.jump && !frozen) {
    if (p.ground) { p.vy = seeker ? 5.5 : 6.5; p.ground = false; p.jumps = 1 }
    else if (!seeker && monsterDef(p.kind).power === 'jump' && p.jumps === 1 && p.vy < 3) { p.vy = 7; p.jumps = 2 }
  }
  p.vy -= 20 * dt
  p.y += p.vy * dt
  if (p.y <= 0) { p.y = 0; p.vy = 0; p.ground = true; p.jumps = 0 }
  if (!p.jailed) collide(s, p, seeker ? R_SEEKER : (p.disguise ? Math.max(R_HIDER, p.disguise.r * 0.8) : R_HIDER), seeker && p.kind === 'ghost')
  const moved = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-4)
  p.moving = moved > 0.6 ? Math.min(1, p.moving + dt * 4) : Math.max(0, p.moving - dt * 3)
  // minotaur smashes furniture as he charges
  if (seeker && p.kind === 'minotaur' && p.powerT > 0) {
    for (const pr of s.props) if (!pr.broken && dist(pr, p) < pr.r + 0.9) { pr.broken = true; ev(s, 'smash', { x: pr.x, z: pr.z, kind: pr.kind }) }
    for (const h of s.players) if (h.role === 'hider' && !h.jailed && !h.spot && dist(h, p) < 1.3) jail(s, h, p)
    if (isWall(s.map, p.x + fx * 0.7, p.z + fz * 0.7)) { p.powerT = 0; p.stunT = 0.8; ev(s, 'bump', {}) }
  }
  // actions
  if (s.phase === 'over') return
  if (seeker) {
    if (s.phase === 'seek' && p.stunT <= 0) {
      if (inp.bonk && p.bonkCd <= 0) bonk(s, p)
      if (inp.power) usePower(s, p)
      // robot janitor: hold to vacuum
      p.vacuum = p.kind === 'janitor' && inp.powerHeld && p.stunT <= 0
      if (p.vacuum) {
        for (const h of s.players) {
          if (h.role !== 'hider' || h.jailed || h.spot || h.freeT > 0) continue
          const d = dist(h, p)
          if (d > 7 || Math.abs(wrapA(yawTo(h.x - p.x, h.z - p.z) - p.yaw)) > 0.5 || !lineOfSight(s.map, p.x, p.z, h.x, h.z)) continue
          if (h.moving < 0.3 && h.disguise) continue
          h.x += (p.x - h.x) / (d || 1) * 5 * dt; h.z += (p.z - h.z) / (d || 1) * 5 * dt
          collide(s, h, R_HIDER, false)
          if (d < 1.4) jail(s, h, p)
        }
      }
    }
  } else {
    if (inp.use) hiderUse(s, p)
    if (p.jailed) return
    if (inp.power) usePower(s, p)
    if (inp.invis && p.invisCd <= 0 && !p.spot) { p.invisT = 5; p.invisCd = 22; ev(s, 'invis', { id: p.id }) }
    if (inp.decoy && p.decoyCd <= 0 && !p.spot) {
      p.decoyCd = 14
      if (s.decoys.filter(d => d.owner === p.id).length >= 2) s.decoys.splice(s.decoys.findIndex(d => d.owner === p.id), 1)
      s.decoys.push({ id: 'd' + nid(), owner: p.id, kind: p.kind, disguise: p.disguise ? { ...p.disguise } : null, x: p.x + fx * 1.2, z: p.z + fz * 1.2, yaw: p.yaw, hat: p.hat })
      ev(s, 'decoy', { id: p.id })
    }
    if (inp.taunt && p.tauntCd <= 0) {
      p.tauntCd = 9
      p.points += 5
      p.taunts++
      ev(s, 'taunt', { id: p.id, x: p.x, z: p.z, kind: p.kind })
      s.pings.push({ x: p.x + rnd(-2, 2), z: p.z + rnd(-2, 2), t: 3, kind: 'taunt' })
    }
  }
}

// ── the pet helper and toy soldiers ──
function stepPet(s, dt) {
  const pet = s.pet, sk = s.seeker
  if (!pet || !sk) return
  pet.t -= dt
  pet.bark = Math.max(0, pet.bark - dt)
  if (s.phase !== 'seek') { pet.x += (sk.x + 1 - pet.x) * dt * 3; pet.z += (sk.z - pet.z) * dt * 3; return }
  if (pet.t <= 0) {
    pet.t = 16
    // sniff out a hiding monster (not always the nearest)
    const hs = s.players.filter(h => h.role === 'hider' && !h.jailed)
    pet.target = hs.length ? hs[Math.floor(Math.random() * hs.length)].id : null
  }
  const tgt = s.players.find(h => h.id === pet.target)
  let gx = sk.x + 1.2, gz = sk.z + 1.2
  if (tgt && !tgt.jailed) { gx = tgt.x + Math.cos(s.t) * 3; gz = tgt.z + Math.sin(s.t) * 3 }
  const d = Math.hypot(gx - pet.x, gz - pet.z)
  if (d > 0.3) { const sp = Math.min(3.2, d * 2); pet.x += (gx - pet.x) / d * sp * dt; pet.z += (gz - pet.z) / d * sp * dt }
  pet.y = 1.4 + Math.sin(s.t * 4) * 0.2
  if (tgt && !tgt.jailed && Math.hypot(tgt.x - pet.x, tgt.z - pet.z) < 4 && pet.bark <= 0) {
    pet.bark = 4
    ev(s, 'squeak', { x: pet.x, z: pet.z })
    s.pings.push({ x: pet.x, z: pet.z, t: 2.5, kind: 'pet' })
  }
}
function stepSoldiers(s, dt) {
  if (!s.seeker || s.seeker.kind !== 'general' || s.phase !== 'seek') return
  if (!s.soldiers.length) {
    for (let i = 0; i < 3; i++) s.soldiers.push({ x: s.seeker.x + i - 1, z: s.seeker.z + 1, yaw: 0, path: null, goto: null, cd: 0 })
    ev(s, 'soldiers', {})
  }
  for (const so of s.soldiers) {
    so.cd -= dt
    if (!so.path || !so.path.length) {
      const r = s.map.rooms[Math.floor(Math.random() * s.map.rooms.length)]
      const g = so.goto || { x: ((r.x0 + r.x1) / 2 + 0.5) * T, z: ((r.y0 + r.y1) / 2 + 0.5) * T }
      so.goto = null
      so.path = pathTo(s.map, so.x, so.z, g.x, g.z) || []
    }
    const wp = so.path[0]
    if (wp) {
      const dx = wp.x - so.x, dz = wp.z - so.z, d = Math.hypot(dx, dz)
      if (d < 0.3) so.path.shift()
      else { so.x += dx / d * 2.6 * dt; so.z += dz / d * 2.6 * dt; so.yaw = yawTo(dx, dz) }
    }
    if (so.cd <= 0) for (const h of s.players) {
      if (h.role !== 'hider' || h.jailed || h.spot || h.invisT > 0) continue
      if (h.disguise && h.moving < 0.3) continue
      if (dist(h, so) < 7 && lineOfSight(s.map, so.x, so.z, h.x, h.z)) { so.cd = 6; s.pings.push({ x: h.x, z: h.z, t: 3, kind: 'soldier' }); ev(s, 'soldierShout', { x: so.x, z: so.z }); break }
    }
  }
}

// ── computer players ──
function walkTo(s, p, gx, gz, inp) {
  const a = p.ai
  // stuck behind something? notice it, and let the caller give up
  a.chk = a.chk || { x: p.x, z: p.z, t: 0 }
  a.chk.t += 1 / 30
  if (a.chk.t > 1.4) { a.stuck = Math.hypot(p.x - a.chk.x, p.z - a.chk.z) < 0.4; a.chk = { x: p.x, z: p.z, t: 0 }; if (a.stuck) { a.path = null; a.repath = 0 } }
  if (!a.path || !a.goal || Math.hypot(a.goal.x - gx, a.goal.z - gz) > 1.5 || a.repath <= 0) { a.goal = { x: gx, z: gz }; a.path = pathTo(s.map, p.x, p.z, gx, gz) || []; a.repath = 2.5 }
  const wp = a.path[0]
  if (!wp) return true
  const dx = wp.x - p.x, dz = wp.z - p.z, d = Math.hypot(dx, dz)
  if (d < 0.35) { a.path.shift(); return !a.path.length }
  inp.yaw = yawTo(dx, dz)
  inp.mz = 1
  return false
}
function aiSeeker(s, p, dt) {
  const inp = p.input = blankInput()
  const a = p.ai || (p.ai = { state: 'search', room: -1, visited: new Set(), checks: [], t: 0, repath: 0, path: null, goal: null, lookT: 0 })
  a.repath -= dt
  a.t -= dt
  inp.yaw = p.yaw
  if (s.phase !== 'seek' || p.stunT > 0) return
  const diff = s.diff
  // spotted someone?
  let chase = null, cd = 1e9
  for (const h of s.players) {
    if (h.role !== 'hider' || h.jailed || h.freeT > 0) continue
    const seen = visibleTo(s, p, h) && (!h.disguise || (h.moving > 0.4 && h.kind !== 'chompy' && dist(p, h) < 9) || h.revealT > 0)
    if (seen && dist(p, h) < cd) { cd = dist(p, h); chase = h }
  }
  if (chase) {
    a.state = 'chase'
    a.lastSeen = { x: chase.x, z: chase.z }
    if (lineOfSight(s.map, p.x, p.z, chase.x, chase.z) || p.kind === 'ghost') { inp.yaw = yawTo(chase.x - p.x, chase.z - p.z); inp.mz = 1 } else walkTo(s, p, chase.x, chase.z, inp)
    if (cd < 2.1 && p.bonkCd <= 0) inp.bonk = true
    if (p.kind === 'janitor' && cd < 7) inp.powerHeld = true
    if (p.kind === 'minotaur' && cd < 7 && cd > 2.5 && p.powerCd <= 0) inp.power = true
    return
  }
  // something to investigate? (taunts, pet squeaks, soldier shouts, sniff)
  const ping = [...s.pings].sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z))[0]
  if (ping && a.state !== 'inspect') { a.target = { x: ping.x, z: ping.z }; a.state = 'go' }
  if (p.powerCd <= 0 && ['sniff', 'boo', 'teleport', 'soldiers'].includes(seekerDef(p.kind).power) && Math.random() < dt * 0.25) inp.power = true
  // guard the jail if someone's heading for the lever
  const jailedN = s.players.filter(h => h.jailed).length
  if (jailedN && s.players.some(h => h.role === 'hider' && !h.jailed && dist(h, s.map.lever) < 7) && dist(p, s.map.lever) < 20) { a.state = 'go'; a.target = { ...s.map.lever } }
  if (a.state === 'search' || !a.target) {
    // go to a room we haven't checked yet
    const rooms = s.map.rooms.map((r, i) => ({ i, x: ((r.x0 + r.x1) / 2 + 0.5) * T, z: ((r.y0 + r.y1) / 2 + 0.5) * T })).filter(r => !a.visited.has(r.i))
    if (!rooms.length) { a.visited.clear(); return }
    rooms.sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z))
    const pick = rooms[Math.floor(Math.random() * Math.min(2, rooms.length))]
    a.target = { x: pick.x, z: pick.z, room: pick.i }
    a.state = 'go'
  }
  if (a.stuck && (a.state === 'go' || a.state === 'inspect')) {
    a.stuck = false
    if (a.state === 'inspect') a.checks.shift()
    else { a.visited.add(roomIndex(s.map, a.target.x, a.target.z)); a.state = 'search'; a.target = null }
    inp.yaw = p.yaw + Math.PI * 0.5; inp.mz = 1
    return
  }
  if (a.state === 'go') {
    const there = walkTo(s, p, a.target.x, a.target.z, inp)
    if (there || dist(p, a.target) < 1.2) {
      const ri = roomIndex(s.map, p.x, p.z)
      a.visited.add(ri)
      s.pings = s.pings.filter(q => Math.hypot(q.x - p.x, q.z - p.z) > 4)
      // pick things in this room to check: hiders' disguises & spots are more likely to get picked on harder levels
      const here = [...s.props.filter(q => q.room === ri && !q.broken).sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(diff * 3)), ...s.spots.filter(q => q.room === ri && Math.random() < 0.45 + diff * 0.3)]
      for (const h of s.players) if (h.role === 'hider' && !h.jailed && roomIndex(s.map, h.x, h.z) === ri && (h.disguise || h.spot) && Math.random() < 0.15 + diff * 0.45) here.push(h.spot ? s.spots.find(q => q.id === h.spot) : { x: h.x, z: h.z, r: h.disguise.r })
      for (const d of s.decoys) if (roomIndex(s.map, d.x, d.z) === ri) here.push(d)
      a.checks = here.filter(Boolean).sort(() => Math.random() - 0.5)
      a.state = 'inspect'
      if (p.kind === 'ghost' && p.powerCd <= 0) inp.power = true
    }
  }
  if (a.state === 'inspect') {
    const c = a.checks[0]
    if (!c) { a.state = 'search'; a.target = null; return }
    const d = Math.hypot(c.x - p.x, c.z - p.z)
    if (d > (c.r || 0.4) + 1.3) { walkTo(s, p, c.x, c.z, inp); a.lookT = 0 }
    else {
      inp.yaw = yawTo(c.x - p.x, c.z - p.z)
      a.lookT += dt
      if (a.lookT > 0.5 - diff * 0.25 && p.bonkCd <= 0) { inp.bonk = true; a.checks.shift(); a.lookT = 0 }
    }
  }
}
function aiHider(s, p, dt) {
  const inp = p.input = blankInput()
  const a = p.ai || (p.ai = { plan: null, t: 0, repath: 0, path: null, goal: null, target: null, done: false })
  a.repath -= dt
  a.t -= dt
  inp.yaw = p.yaw
  if (p.jailed) return
  const sk = s.seeker
  // pick a hiding plan
  if (!a.plan) {
    const r = Math.random()
    if (r < 0.45) {
      const prs = s.props.filter(q => !q.broken)
      const pr = prs[Math.floor(Math.random() * prs.length)]
      a.plan = 'disguise'; a.target = pr
    } else if (r < 0.8) {
      const sps = s.spots.filter(q => !q.who)
      a.plan = 'spot'; a.target = sps[Math.floor(Math.random() * sps.length)]
    } else {
      const rm = s.map.rooms[Math.floor(Math.random() * s.map.rooms.length)]
      a.plan = 'corner'; a.target = { x: (rm.x0 + 0.8) * T, z: (rm.y0 + 0.8) * T, r: 0.2 }
    }
  }
  const danger = sk && s.phase === 'seek' && dist(sk, p) < 9 && lineOfSight(s.map, sk.x, sk.z, p.x, p.z)
  // rescue friends in jail when the seeker is far away
  const jailed = s.players.some(q => q.jailed)
  if (jailed && s.phase === 'seek' && sk && dist(sk, s.map.lever) > 14 && !p.spot && (a.rescuer || Math.random() < dt * 0.15)) {
    a.rescuer = true
    if (p.disguise) { inp.use = true; return }
    if (walkTo(s, p, s.map.lever.x, s.map.lever.z, inp) || dist(p, s.map.lever) < 1.4) { inp.yaw = yawTo(s.map.lever.x - p.x, s.map.lever.z - p.z); inp.use = true; a.rescuer = false; a.plan = null; a.done = false }
    return
  }
  // spotted & undisguised → run!
  if (danger && !p.spot && (!p.disguise || (dist(sk, p) < 3 && Math.random() < dt * 0.6))) {
    if (p.disguise) { inp.use = true; return }
    if (p.invisCd <= 0) inp.invis = true
    if (p.powerCd <= 0 && Math.random() < 0.5) inp.power = true
    if (p.decoyCd <= 0 && Math.random() < 0.3) inp.decoy = true
    const away = yawTo(p.x - sk.x, p.z - sk.z)
    inp.yaw = away + Math.sin(s.t * 2 + p.x) * 0.5
    inp.mz = 1
    a.plan = null; a.done = false
    return
  }
  if (a.done) {
    // stay still… but taunt sometimes when it's safe
    if (sk && dist(sk, p) > 18 && p.tauntCd <= 0 && Math.random() < dt * 0.05) inp.taunt = true
    if (p.kind === 'shroomy' && sk && dist(sk, p) < 4 && p.powerCd <= 0) inp.power = true
    return
  }
  const t = a.target
  if (!t) { a.plan = null; return }
  if (a.stuck) { a.stuck = false; a.plan = null; inp.yaw = p.yaw + 1.6; inp.mz = 1; return }
  if (a.plan === 'spot' && t.who && t.who !== p.id) { a.plan = null; return }
  const reach = a.plan === 'spot' ? t.r + 0.9 : a.plan === 'disguise' ? t.r + 1.4 : 0.6
  if (dist(p, t) > reach) { walkTo(s, p, t.x, t.z, inp); return }
  inp.yaw = yawTo(t.x - p.x, t.z - p.z)
  if (a.plan === 'spot') { if (!p.spot) inp.use = true; else a.done = true }
  else if (a.plan === 'disguise') {
    if (!p.disguise) inp.use = true
    else {
      // step away from the real one so we look like a second copy
      if (!a.step) a.step = { yaw: inp.yaw + Math.PI + rnd(-0.8, 0.8), t: 0.5 }
      a.step.t -= dt
      if (a.step.t > 0) { inp.yaw = a.step.yaw; inp.mz = 1 } else { a.done = true; a.step = null }
    }
  } else a.done = true
}

// ── phases ──
function endGame(s, winner) {
  if (s.phase === 'over') return
  s.phase = 'over'
  s.winner = winner
  for (const p of s.players) if (p.role === 'hider' && !p.jailed) p.points += 20
  if (winner === 'seeker' && s.seeker) s.seeker.points += 20
  ev(s, 'over', { winner })
}
export function step(s, dt) {
  if (!(dt > 0)) return
  dt = Math.min(dt, 0.05)
  s.t += dt
  if (s.phase === 'over') { s.overT = (s.overT || 0) + dt; return }
  s.phaseT -= dt
  if (s.phase === 'hide' && s.phaseT <= 0) { s.phase = 'seek'; s.phaseT = s.seekTime; ev(s, 'seek', {}) }
  else if (s.phase === 'seek') {
    if (!s.chaos && s.phaseT <= CHAOS_TIME) { s.chaos = true; ev(s, 'chaos', {}) }
    if (s.chaos) for (const pr of s.props) { if (Math.random() < dt * 0.3) { pr.jx = rnd(-0.25, 0.25); pr.jz = rnd(-0.25, 0.25) } }
    if (s.phaseT <= 0) endGame(s, 'hiders')
    // hiders earn points for staying free
    for (const p of s.players) if (p.role === 'hider' && !p.jailed) p.points += dt / 5
  }
  for (const p of s.players) if (!p.human) (p.role === 'seeker' ? aiSeeker : aiHider)(s, p, dt)
  for (const p of s.players) stepPlayer(s, p, dt)
  stepPet(s, dt)
  stepSoldiers(s, dt)
  for (const q of s.pings) q.t -= dt
  s.pings = s.pings.filter(q => q.t > 0)
}
export const takeEvents = (s) => { const e = s.events; s.events = []; return e }

// radar: 0 (far) … 1 (right next to you)
export function radar(s, sk) {
  let bd = 1e9
  for (const h of s.players) { if (h.role !== 'hider' || h.jailed) continue; if (h.powerT > 0 && monsterDef(h.kind).power === 'quiet') continue; bd = Math.min(bd, dist(h, sk)) }
  return bd > 30 ? 0 : 1 - bd / 30
}

// ── online snapshot ──
const r2 = (v) => Math.round(v * 100) / 100
export function snapshot(s) {
  return {
    t: r2(s.t), phase: s.phase, phaseT: r2(s.phaseT), winner: s.winner, chaos: s.chaos,
    players: s.players.map(p => [p.id, p.name, p.role, p.kind, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), p.disguise ? [p.disguise.kind, p.disguise.r, p.disguise.h, p.disguise.yaw] : 0, p.spot, r2(p.invisT), p.jailed ? 1 : 0, r2(p.moving), p.hat, r2(p.stunT), p.vacuum ? 1 : 0, Math.round(p.points), p.found, r2(p.powerT), r2(p.powerCd), r2(p.invisCd), r2(p.decoyCd), r2(p.tauntCd), p.rescues, p.taunts, r2(p.revealT || 0)]),
    decoys: s.decoys.map(d => [d.id, d.owner, d.kind, r2(d.x), r2(d.z), r2(d.yaw), d.disguise ? [d.disguise.kind, d.disguise.r, d.disguise.h, d.disguise.yaw] : 0, d.hat]),
    soldiers: s.soldiers.map(o => [r2(o.x), r2(o.z), r2(o.yaw)]),
    pet: s.pet && [r2(s.pet.x), r2(s.pet.y), r2(s.pet.z)],
    spots: s.spots.map(q => q.who),
    broken: s.props.map(q => (q.broken ? 1 : 0)),
    jit: s.chaos ? s.props.map(q => [r2(q.jx), r2(q.jz)]) : 0,
    pings: s.pings.map(q => [r2(q.x), r2(q.z), q.kind]),
  }
}
export function mirror(setup) { return createGame({ ...setup, players: [] }) }
export function applySnapshot(m, o) {
  Object.assign(m, { t: o.t, phase: o.phase, phaseT: o.phaseT, winner: o.winner, chaos: o.chaos })
  const old = new Map(m.players.map(p => [p.id, p]))
  m.players = o.players.map(a => {
    const p = old.get(a[0]) || { id: a[0], input: blankInput() }
    Object.assign(p, { name: a[1], role: a[2], kind: a[3], x: a[4], y: a[5], z: a[6], yaw: a[7], disguise: a[8] ? { kind: a[8][0], r: a[8][1], h: a[8][2], yaw: a[8][3] } : null, spot: a[9], invisT: a[10], jailed: !!a[11], moving: a[12], hat: a[13], stunT: a[14], vacuum: !!a[15], points: a[16], found: a[17], powerT: a[18], powerCd: a[19], invisCd: a[20], decoyCd: a[21], tauntCd: a[22], rescues: a[23], taunts: a[24], revealT: a[25] })
    return p
  })
  m.seeker = m.players.find(p => p.role === 'seeker')
  m.decoys = o.decoys.map(a => ({ id: a[0], owner: a[1], kind: a[2], x: a[3], z: a[4], yaw: a[5], disguise: a[6] ? { kind: a[6][0], r: a[6][1], h: a[6][2], yaw: a[6][3] } : null, hat: a[7] }))
  m.soldiers = o.soldiers.map(a => ({ x: a[0], z: a[1], yaw: a[2] }))
  if (o.pet) m.pet = { x: o.pet[0], y: o.pet[1], z: o.pet[2] }
  o.spots.forEach((w, i) => { if (m.spots[i]) m.spots[i].who = w })
  o.broken.forEach((b, i) => { if (m.props[i]) m.props[i].broken = !!b })
  if (o.jit) o.jit.forEach((j, i) => { if (m.props[i]) { m.props[i].jx = j[0]; m.props[i].jz = j[1] } })
  m.pings = o.pings.map(a => ({ x: a[0], z: a[1], kind: a[2], t: 1 }))
}
