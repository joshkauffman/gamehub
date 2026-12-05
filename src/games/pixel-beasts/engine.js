// ── Pixel Beasts — race engine (pure: no THREE, no DOM) ────────────────
// Racers live in track coordinates (see track.js): `p` is total distance
// raced (lap = floor(p / length)), `lat` is the sideways offset, `h` the
// height above the road. stepRacer() moves one racer from its input;
// stepWorld() runs everything else (computer drivers, item boxes, items,
// hits, glitches, ranking). In online races only the host runs
// stepWorld; everyone runs stepRacer for their own monster.

import { MODE_STATS, GRAVITY, LAPS, HEADS, POWERS, POINTS } from './constants.js'
import { buildTrack, wrapS, sDelta } from './track.js'

export const RACER_R = 1.1

function rngFrom(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// entrants: [{ id, name, look: {head, body, legs, extra, color}, ai: bool }]
export function createRace(trackDef, entrants, { seed = 1, difficulty = 0, boss = false } = {}) {
  const track = buildTrack(trackDef)
  const rand = rngFrom(seed)
  const racers = entrants.map((e, i) => {
    const row = Math.floor(i / 2), col = i % 2
    return {
      id: e.id, name: e.name, look: e.look, ai: !!e.ai, boss: !!e.boss,
      power: HEADS[e.look.head]?.power || 'dash',
      p: -6 - row * 6, lat: (col ? 1 : -1) * track.width * 0.18, h: 0, vh: 0, speed: 0, heading: 0,
      item: null, powerCd: 4, stunT: 0, frozenT: 0, spinT: 0, shieldT: 0, turboT: 0, slowT: 0, invulnT: 0,
      fallT: 0, onGround: true, prevJump: false, prevItem: false, prevPower: false,
      lastBoost: -99, lastLap: 0, finished: false, finishTime: 0, place: i + 1,
      aiLane: (rand() - 0.5) * track.width * 0.5, aiLaneT: 0, aiItemT: 2 + rand() * 4, aiSkill: 0.86 + difficulty * 0.03 + rand() * 0.05,
      aiPowerT: 6 + rand() * 6,
    }
  })
  if (boss) {
    racers.push({
      id: 'boss', name: 'THE GLITCH', look: { head: 'pixel', body: 'cube', legs: 'wheels', extra: 'crown', color: '#ff00a8' }, ai: true, boss: true,
      power: 'blink', p: -2, lat: 0, h: 0, vh: 0, speed: 0, heading: 0, item: null, powerCd: 8, stunT: 0, frozenT: 0, spinT: 0, shieldT: 0, turboT: 0, slowT: 0,
      invulnT: 0, fallT: 0, onGround: true, lastBoost: -99, lastLap: 0, finished: false, finishTime: 0, place: racers.length + 1,
      aiLane: 0, aiLaneT: 0, aiItemT: 3, aiSkill: 1.02, aiPowerT: 8, dropT: 3,
    })
  }
  return {
    track, racers, rand, difficulty,
    status: 'countdown', countdown: 3.5, t: 0,
    boxes: track.itemRows.flatMap((row, ri) => row.boxes.map((b, bi) => ({ id: `${ri}-${bi}`, s: row.s, lat: b.lat, h: b.h, down: 0 }))),
    projectiles: [], hazards: [], gaps: track.gaps.map(g => ({ ...g })),
    glitch: null, glitchT: 14 + rand() * 8,
    events: [], eggTaken: false,
  }
}

const statsOf = (race) => MODE_STATS[race.track.mode]
export const lapOf = (race, r) => Math.max(1, Math.min(LAPS, Math.floor(r.p / race.track.length) + 1))

function emit(race, ev) { race.events.push(ev) }

function onGap(race, s) {
  return race.gaps.some(g => { const d = sDelta(race.track, g.s, s); return d >= 0 && d <= g.len })
}

export function applyHit(race, r, kind, from) { return hit(race, r, kind, from) }
function hit(race, r, kind, from) {
  if (r.finished || r.fallT > 0) return false
  if (r.shieldT > 0 || r.invulnT > 0) { if (r.shieldT > 0 && kind !== 'roar') { r.shieldT = 0; emit(race, { type: 'blocked', id: r.id }) } return false }
  if (r.boss && (kind === 'slime' || kind === 'glitch')) return false
  if (kind === 'ice' || kind === 'freeze') { r.frozenT = 1.4; r.speed *= 0.3 }
  else if (kind === 'roar') { r.stunT = 1.0; r.speed *= 0.5 }
  else if (kind === 'glitch') { r.slowT = 1.8; r.spinT = 0.6 }
  else { r.spinT = 1.0; r.speed *= 0.35 } // slime, fireball, breath, boss block
  r.invulnT = 1.6
  emit(race, { type: 'hit', id: r.id, kind, from })
  return true
}

// ── one racer's movement ──────────────────────────────────────────────
// input: { up, down, left, right, jump, item, power }
export function stepRacer(race, r, input, dt) {
  if (race.status === 'countdown') return
  const T = race.track, st = statsOf(race), L = T.length
  for (const k of ['stunT', 'frozenT', 'spinT', 'shieldT', 'turboT', 'slowT', 'invulnT']) if (r[k] > 0) r[k] = Math.max(0, r[k] - dt)
  if (r.powerCd > 0) r.powerCd -= dt

  if (r.fallT > 0) {
    r.fallT -= dt
    r.h -= 18 * dt
    if (r.fallT <= 0) { r.h = 0; r.vh = 0; r.lat = 0; r.speed = 8; r.heading = 0; r.invulnT = 1.5; r.onGround = true; emit(race, { type: 'respawn', id: r.id }) }
    return
  }
  if (r.finished) { r.speed *= 0.97; r.p += r.speed * dt; return }

  const locked = r.stunT > 0 || r.frozenT > 0
  const glitchMul = race.glitch?.kind === 'surge' ? 1.3 : 1
  let top = st.top * (r.ai ? r.aiSkill : 1) * (r.turboT > 0 ? 1.55 : 1) * (r.slowT > 0 ? 0.55 : 1) * glitchMul
  if (r.boss) top *= 1.0
  const fly = T.mode === 'fly'
  const throttle = fly ? !input.down : input.up
  if (!locked && throttle) r.speed += st.accel * dt * (r.speed < top ? 1 : -0.6)
  else if (!locked && input.down && !fly) r.speed -= st.accel * 1.6 * dt
  else r.speed -= r.speed * 0.6 * dt
  r.speed = Math.max(fly ? 6 : -8, Math.min(top * (r.turboT > 0 ? 1 : 1.02), r.speed))
  if (r.turboT > 0) r.speed = Math.max(r.speed, top * 0.95)

  // steering: the road bends under you, so you have to steer through turns
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0)
  if (!locked && r.spinT <= 0) r.heading += steer * st.turn * dt * (0.6 + 0.4 * Math.min(1, Math.abs(r.speed) / 20))
  if (r.spinT > 0) r.heading = Math.sin(r.spinT * 20) * 0.6
  const f = T.samples[Math.floor(wrapS(T, r.p) / T.step) % T.count]
  const ds = r.speed * Math.cos(r.heading) * dt
  r.heading -= f.curve * ds * 0.55
  r.heading = Math.max(-1.1, Math.min(1.1, r.heading))
  if (!steer && r.spinT <= 0) r.heading *= 1 - Math.min(1, dt * 0.8) // drifts straight when you let go
  const prevP = r.p
  r.p += ds
  r.lat += r.speed * Math.sin(r.heading) * dt
  const half = T.width / 2 - RACER_R
  if (Math.abs(r.lat) > half) { r.lat = Math.sign(r.lat) * half; r.speed *= 0.97; r.heading *= 0.4 }

  // up and down
  const lowGrav = race.glitch?.kind === 'lowgrav' ? 0.35 : 1
  if (fly) {
    const climb = (input.up ? 1 : 0) - (input.down ? 1 : 0)
    if (!locked) r.h += climb * 11 * dt
    r.h = Math.max(-6, Math.min(10, r.h))
  } else {
    const jumpPressed = input.jump && !r.prevJump
    if (jumpPressed && r.onGround && !locked) { r.vh = st.jump * (lowGrav < 1 ? 1.3 : 1); r.onGround = false; emit(race, { type: 'jump', id: r.id }) }
    // kart ramps launch you
    if (T.mode === 'kart' && r.onGround) for (const rp of T.ramps) { const d = sDelta(T, rp.s, wrapS(T, r.p)); if (d >= rp.len - 1 && d < rp.len + 0.5 && r.speed > 15) { r.vh = 11; r.onGround = false; emit(race, { type: 'ramp', id: r.id }) } }
    if (!r.onGround) {
      r.vh -= GRAVITY * lowGrav * dt
      r.h += r.vh * dt
      if (r.h <= 0) {
        if (onGap(race, wrapS(T, r.p))) { /* keep falling into the gap */ } else { r.h = 0; r.vh = 0; r.onGround = true; emit(race, { type: 'land', id: r.id }) }
      }
    }
    if (r.onGround && onGap(race, wrapS(T, r.p))) { r.onGround = false; r.vh = 0 }
    if (r.h < -2.5) { r.fallT = 1.1; r.speed = 0; emit(race, { type: 'fall', id: r.id }); const g = race.gaps.find(g => { const d = sDelta(T, g.s, wrapS(T, r.p)); return d >= -3 && d <= g.len + 3 }); if (g) r.p -= sDelta(T, g.s, wrapS(T, r.p)) + 3 }
  }
  r.prevJump = input.jump

  // boost pads / rings
  const sNow = wrapS(T, r.p)
  for (let i = 0; i < T.boosts.length; i++) {
    const b = T.boosts[i]
    if (Math.abs(sDelta(T, b.s, sNow)) < 2.2 && Math.abs(b.lat - r.lat) < (fly ? 3.2 : 2.4) && Math.abs(b.h - r.h) < (fly ? 3.2 : 1.5) && r.lastBoost !== i) {
      r.lastBoost = i; r.turboT = Math.max(r.turboT, 1.1); emit(race, { type: 'boost', id: r.id })
    }
  }
  // secret portals
  for (const pt of T.portals) {
    if (Math.abs(sDelta(T, pt.s, sNow)) < 1.8 && Math.abs(pt.lat - r.lat) < 2.2 && Math.abs(pt.h - r.h) < (fly ? 3 : 2.2)) {
      r.p += sDelta(T, sNow, pt.to); r.turboT = Math.max(r.turboT, 0.8); emit(race, { type: 'portal', id: r.id })
      break
    }
  }
  // golden egg (only humans can grab it)
  if (!r.ai && !race.eggTaken) {
    const e = T.egg
    if (Math.abs(sDelta(T, e.s, sNow)) < 2 && Math.abs(e.lat - r.lat) < 2.2 && Math.abs(e.h - r.h) < 2.4) { race.eggTaken = true; emit(race, { type: 'egg', id: r.id }) }
  }

  // item + power buttons
  if (input.item && !r.prevItem && r.item && !locked) useItem(race, r)
  r.prevItem = input.item
  if (input.power && !r.prevPower && r.powerCd <= 0 && !locked) usePower(race, r)
  r.prevPower = input.power

  // laps
  const lap = Math.floor(r.p / L)
  if (lap > r.lastLap && prevP < r.p) {
    r.lastLap = lap
    if (lap >= LAPS) { r.finished = true; r.finishTime = race.t; emit(race, { type: 'finish', id: r.id }) }
    else emit(race, { type: 'lap', id: r.id, lap: lap + 1 })
  }
}

// ── items and powers ───────────────────────────────────────────────────
function racerAhead(race, r) {
  let best = null
  for (const o of race.racers) if (o !== r && !o.finished && o.p > r.p && (!best || o.p < best.p)) best = o
  return best
}

export function rollItem(race, place) {
  const n = race.racers.length
  const k = (place - 1) / Math.max(1, n - 1) // 0 = leading, 1 = last
  const table = k < 0.25 ? ['slime', 'slime', 'shield', 'ice', 'glitch'] : k < 0.6 ? ['slime', 'ice', 'fireball', 'turbo', 'shield', 'glitch'] : ['fireball', 'turbo', 'turbo', 'glitch', 'ice', 'fireball']
  return table[Math.floor(race.rand() * table.length)]
}

export function useItem(race, r) {
  const it = r.item
  r.item = null
  emit(race, { type: 'itemUsed', id: r.id, item: it })
  if (it === 'turbo') { r.turboT = 2.2; return }
  if (it === 'shield') { r.shieldT = 6; return }
  if (it === 'slime') { race.hazards.push({ kind: 'slime', p: r.p - 3, lat: r.lat, life: 22, owner: r.id }); return }
  if (it === 'glitch') {
    // everybody in front of you glitches out
    for (const o of race.racers) if (o !== r && o.p > r.p) hit(race, o, 'glitch', r.id)
    return
  }
  if (it === 'fireball') { const tgt = racerAhead(race, r); race.projectiles.push({ kind: 'fireball', p: r.p + 3, lat: r.lat, h: r.h + 1, speed: 62, target: tgt?.id, owner: r.id, life: 6 }); return }
  if (it === 'ice') { race.projectiles.push({ kind: 'ice', p: r.p + 3, lat: r.lat, h: r.h + 1, speed: 70, target: null, owner: r.id, life: 3.5 }); return }
}

export function usePower(race, r) {
  r.powerCd = POWERS[r.power].cooldown
  emit(race, { type: 'power', id: r.id, power: r.power })
  const near = (range, onlyAhead) => race.racers.filter(o => o !== r && !o.finished && Math.abs(o.p - r.p) < range && (!onlyAhead || o.p > r.p) && Math.abs(o.lat - r.lat) < range)
  switch (r.power) {
    case 'roar': for (const o of near(14)) hit(race, o, 'roar', r.id); break
    case 'freeze': for (const o of near(16, true)) if (Math.abs(o.lat - r.lat) < 6) hit(race, o, 'freeze', r.id); break
    case 'dash': r.turboT = 2.0; break
    case 'slime': for (let k = 1; k <= 3; k++) race.hazards.push({ kind: 'slime', p: r.p - k * 4, lat: r.lat + (k - 2) * 2, life: 18, owner: r.id }); break
    case 'breath': for (const o of near(18, true)) if (Math.abs(o.lat - r.lat) < 5) hit(race, o, 'breath', r.id); break
    case 'blink': r.p += 26; r.invulnT = 0.6; break
    case 'jump': if (race.track.mode !== 'fly') { r.vh = 20; r.onGround = false } else r.h = Math.min(10, r.h + 6); r.turboT = Math.max(r.turboT, 0.8); break
    case 'shield': r.shieldT = 4; break
  }
}

// ── computer drivers ───────────────────────────────────────────────────
export function aiInput(race, r, dt) {
  const T = race.track
  const input = { up: true, down: false, left: false, right: false, jump: false, item: false, power: false }
  r.aiLaneT -= dt
  if (r.aiLaneT <= 0) { r.aiLaneT = 2 + race.rand() * 3; r.aiLane = (race.rand() - 0.5) * T.width * 0.55 }
  // aim for item boxes when empty-handed, boosts otherwise
  const sNow = wrapS(T, r.p)
  let targetLat = r.aiLane, targetH = 0
  if (!r.item) {
    const box = race.boxes.find(b => b.down <= 0 && sDelta(T, sNow, b.s) > 4 && sDelta(T, sNow, b.s) < 30)
    if (box) { targetLat = box.lat; targetH = box.h }
  }
  if (T.mode === 'fly') {
    const ring = T.boosts.find(b => sDelta(T, sNow, b.s) > 4 && sDelta(T, sNow, b.s) < 30)
    if (ring && race.rand() < 0.97) { if (r.item) targetLat = ring.lat; targetH = ring.h }
    input.up = r.h < targetH - 0.6; input.down = r.h > targetH + 0.6
  }
  const look = 10
  const want = Math.atan2(targetLat - r.lat, look)
  const curveLead = -T.samples[Math.floor(sNow / T.step) % T.count].curve * 10
  const err = want - r.heading + curveLead
  if (err > 0.06) input.right = true
  else if (err < -0.06) input.left = true
  // jumps for gaps
  if (T.mode === 'run') for (const g of race.gaps) { const d = sDelta(T, sNow, g.s); if (d > 0 && d < 4 + r.speed * 0.08) input.jump = true }
  // rubber band: a little help if far behind the leading human, a little brake if far ahead
  const human = race.racers.find(x => !x.ai)
  if (human && !r.boss) {
    const gap = r.p - human.p
    r.aiSkill = Math.max(0.8, Math.min(1.08, r.aiSkill + (gap < -T.length * 0.15 ? 0.002 : gap > T.length * 0.12 ? -0.002 : 0)))
  }
  // items + powers
  if (r.item) { r.aiItemT -= dt; if (r.aiItemT <= 0) { input.item = true; r.aiItemT = 1.5 + race.rand() * 4 } }
  r.aiPowerT -= dt
  if (r.aiPowerT <= 0 && r.powerCd <= 0) { input.power = true; r.aiPowerT = 6 + race.rand() * 10 }
  return input
}

// ── everything else ─────────────────────────────────────────────────────
// inputs: { [racerId]: input } for humans this computer controls
export function stepWorld(race, dt, inputs = {}, { skipIds = [] } = {}) {
  if (dt <= 0) return
  dt = Math.min(dt, 0.05)
  race.t += dt
  if (race.status === 'countdown') {
    race.countdown -= dt
    if (race.countdown <= 0) { race.status = 'racing'; race.t = 0; emit(race, { type: 'go' }) }
    return
  }
  const T = race.track
  for (const r of race.racers) {
    if (skipIds.includes(r.id)) continue
    const input = r.ai ? aiInput(race, r, dt) : (inputs[r.id] || {})
    stepRacer(race, r, input, dt)
    if (r.boss && race.status === 'racing') {
      r.dropT -= dt
      if (r.dropT <= 0) { r.dropT = 2.4 + race.rand() * 1.5; race.hazards.push({ kind: 'block', p: r.p - 4, lat: (race.rand() - 0.5) * T.width * 0.7, life: 14, owner: r.id }); emit(race, { type: 'bossDrop' }) }
    }
  }

  // item boxes
  for (const b of race.boxes) {
    if (b.down > 0) { b.down -= dt; continue }
    for (const r of race.racers) {
      if (r.item || r.finished || r.fallT > 0) continue
      if (Math.abs(sDelta(T, b.s, wrapS(T, r.p))) < 1.8 && Math.abs(b.lat - r.lat) < 1.9 && Math.abs(b.h - r.h) < 2.6) {
        b.down = 3
        r.item = rollItem(race, r.place)
        emit(race, { type: 'item', id: r.id, item: r.item })
        break
      }
    }
  }
  // hazards (slime puddles, boss blocks)
  for (const hz of race.hazards) {
    hz.life -= dt
    for (const r of race.racers) {
      if (r.id === hz.owner && hz.life > (hz.kind === 'block' ? 13 : 20)) continue
      if (Math.abs(sDelta(T, wrapS(T, hz.p), wrapS(T, r.p))) < 1.6 && Math.abs(hz.lat - r.lat) < 1.8 && r.h < 1.5 && (T.mode !== 'fly' || Math.abs(r.h) < 2)) {
        if (hit(race, r, hz.kind === 'block' ? 'block' : 'slime', hz.owner)) hz.life = 0
      }
    }
  }
  race.hazards = race.hazards.filter(h => h.life > 0)
  // projectiles
  for (const pr of race.projectiles) {
    pr.life -= dt
    pr.p += pr.speed * dt
    const tgt = pr.target && race.racers.find(r => r.id === pr.target)
    if (tgt) { pr.lat += (tgt.lat - pr.lat) * Math.min(1, dt * 4); pr.h += (tgt.h + 1 - pr.h) * Math.min(1, dt * 4) }
    if (Math.abs(pr.lat) > T.width / 2) pr.life = 0
    for (const r of race.racers) {
      if (r.id === pr.owner) continue
      if (Math.abs(sDelta(T, wrapS(T, pr.p), wrapS(T, r.p))) < 2 && Math.abs(pr.lat - r.lat) < 2 && Math.abs(pr.h - (r.h + 1)) < 2.2) {
        hit(race, r, pr.kind, pr.owner); pr.life = 0; break
      }
    }
  }
  race.projectiles = race.projectiles.filter(p => p.life > 0)

  // glitches!
  if (race.glitch) { race.glitch.t -= dt; if (race.glitch.t <= 0) { race.gaps = T.gaps.map(g => ({ ...g })); race.glitch = null } }
  else {
    race.glitchT -= dt
    if (race.glitchT <= 0 && race.racers.some(r => !r.finished)) {
      race.glitchT = 16 + race.rand() * 12
      const kinds = T.mode === 'fly' ? ['lowgrav', 'pixel', 'teleport', 'surge', 'bighead'] : ['lowgrav', 'pixel', 'teleport', 'surge', 'bighead', 'missing']
      const kind = kinds[Math.floor(race.rand() * kinds.length)]
      race.glitch = { kind, t: kind === 'teleport' ? 1.2 : 7 }
      if (kind === 'teleport') for (const r of race.racers) if (!r.finished && r.fallT <= 0) r.p += -8 + race.rand() * 22
      if (kind === 'missing') {
        // a piece of track blinks out just ahead of the leader — jump it!
        const lead = race.racers.reduce((a, b) => (b.p > a.p && !b.finished ? b : a), race.racers[0])
        race.gaps.push({ s: wrapS(T, lead.p + 55), len: 6, glitch: true })
      }
      emit(race, { type: 'glitch', kind })
    }
  }

  // ranking
  const order = race.racers.slice().sort((a, b) => (a.finished && b.finished ? a.finishTime - b.finishTime : a.finished ? -1 : b.finished ? 1 : b.p - a.p))
  order.forEach((r, i) => { r.place = i + 1 })
  // the race ends once every human is home (computer racers get placed by distance)
  const humans = race.racers.filter(r => !r.ai)
  if (race.status === 'racing' && humans.length && humans.every(r => r.finished)) { race.status = 'done'; emit(race, { type: 'raceOver' }) }
}

export function results(race) {
  return race.racers.slice().sort((a, b) => a.place - b.place).map(r => ({ id: r.id, name: r.name, place: r.place, ai: r.ai, boss: r.boss, points: r.boss ? 0 : POINTS[r.place - 1] || 0 }))
}
