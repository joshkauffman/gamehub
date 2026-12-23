// ── Boss cars and the Sun God's summons ──
import { createAI, gapS } from './ai.js'
import { T } from './track.js'
import { clamp } from './noise.js'

export const BOSSES = {
  truck: { name: 'CRUSHER', title: 'the monster truck', blurb: 'Rams you off the road. Stay out of its way!', mass: 4.5, halfW: 1.9, len: 2.1, skill: 0.95, hp: 3, color: 0x5a0d0d },
  tank: { name: 'IRONCLAD', title: 'the armoured tank-car', blurb: 'Drops oil and spikes and fires shells at you.', mass: 3.5, halfW: 1.5, len: 2.0, skill: 0.97, hp: 4, color: 0x4b5320 },
  rival: { name: 'PHANTOM', title: 'the legendary rival', blurb: 'Super fast, glows in the dark, uses nitro on every straight.', mass: 1.3, halfW: 1.05, len: 1.3, skill: 1.04, hp: 3, color: 0x00e5ff },
  spider: { name: 'ARACHNEX', title: 'the spider crawler', blurb: 'Climbs the walls and spits webs that slow you down.', mass: 2.5, halfW: 1.6, len: 1.8, skill: 0.99, hp: 3, color: 0xff0033 },
  dragon: { name: 'IGNIS', title: 'the dragon car', blurb: 'A dragon with wheels AND wings. Flies over the track and breathes fire on the road ahead of you.', mass: 3, halfW: 1.6, len: 2.2, skill: 0.98, hp: 3, color: 0xc81e1e },
  robot: { name: 'MEGA-BOLT', title: 'the giant robot', blurb: 'A gigantic robot that runs down the track and STOMPS. Watch for its shadow!', mass: 6, halfW: 2.2, len: 2.2, skill: 0.93, hp: 4, color: 0x8a96a8 },
  ghostbus: { name: 'THE PHANTOM BUS', title: 'the ghost bus', blurb: 'A haunted school bus. Turns invisible, drives through cars and calls ghost cars.', mass: 3.5, halfW: 1.6, len: 3.2, skill: 0.96, hp: 3, color: 0x9affd8 },
}
const DIFF = { easy: 0.82, medium: 0.9, hard: 0.97 }

export function createBoss(type, slot, difficulty) {
  const B = BOSSES[type]
  const a = createAI(slot, difficulty, {
    boss: type, name: B.name, color: B.color, model: null, mass: B.mass, halfW: B.halfW, len: B.len,
    skill: B.skill * (DIFF[difficulty] ?? 0.93), hp: B.hp, maxHp: B.hp, timer: 3, launchDelay: 0.1,
  })
  return a
}

// Called every frame for each boss. hz = hazards api, say = announce text.
export function bossThink(b, player, hz, dt, say, sfx) {
  if (b.crash) return
  b.timer -= dt
  const gap = gapS(b.s, player.s) // >0: player ahead of the boss
  // rubber band so the fight stays close
  b.boost = gap > 110 ? 1.1 : gap < -220 ? 0.92 : 1
  b.override = null; b.rammer = false; b.yOff = 0; b.rollOff = 0
  if (b.boss === 'truck') {
    if (gap > -8 && gap < 45 && !player.crash) { b.rammer = true; b.override = clamp(player.d, -T.RH + 1.5, T.RH - 1.5); if (gap < 30) b.boost = Math.max(b.boost, 1.1) }
    if (b.timer < 0 && Math.abs(gap) < 60) { b.timer = 7; say(`${b.name}: "OUT OF MY WAY!"`, 2); sfx('horn') }
  }
  if (b.boss === 'tank' && b.timer < 0) {
    if (gap < -12 && gap > -140) {
      // player behind: drop a trap
      if (Math.random() < 0.6) { hz.add('oil', { s: b.s - 6, d: b.d, r: 2.4, ttl: 25 }); say(`${b.name} dumps oil!`, 1.6) }
      else { hz.add('spikes', { s: b.s - 6, d: b.d, ttl: 25 }); say(`${b.name} drops spikes!`, 1.6) }
      b.timer = 4.5 + Math.random() * 3
    } else if (gap > 25 && gap < 170) {
      // player ahead: lob a shell at where they'll be
      const lead = player.s + Math.max(0, player.vx) * 1.4
      hz.add('shell', { s: lead, d: clamp(player.d, -T.RH, T.RH), from: hz.worldAt(b.s, b.d, 2.2), flight: 1.8 })
      say(`${b.name} fires!`, 1.4); sfx('cannon')
      b.timer = 6 + Math.random() * 3
    } else b.timer = 1
  }
  if (b.boss === 'rival') {
    const straight = Math.abs(T.curv[T.wrap(b.idx + 40)]) < 1 / 400 && Math.abs(T.curv[b.idx]) < 1 / 400
    if (b.timer < 0 && straight) { b.timer = 6 + Math.random() * 4; b.nitroT = 2.2; if (Math.abs(gap) < 120) say(`${b.name} hits the nitro!`, 1.4) }
    if (b.nitroT > 0) { b.nitroT -= dt; b.boost = Math.max(b.boost, 1.22) }
  }
  if (b.boss === 'dragon') {
    // it flies! bobbing above the road, breathing fire ahead of you
    b.yOff = 4.5 + Math.sin(performance.now() / 500) * 0.8
    if (b.timer < 0) {
      if (gap > -30 && gap < 160) { const at = player.s + Math.max(30, player.vx * 2.2); hz.add('lava', { s: at, d: clamp(player.d + (Math.random() - 0.5) * 4, -T.RH * 0.5, T.RH * 0.5), w: T.RH * 0.9, ttl: 7 }); say(`${b.name} breathes FIRE on the road!`, 1.6); sfx('cannon') }
      b.timer = 6 + Math.random() * 3
    }
  }
  if (b.boss === 'robot') {
    if (b.timer < 0) {
      if (Math.abs(gap) < 120) { const at = player.s + Math.max(10, player.vx * 1.6); hz.add('stomp', { s: at, d: clamp(player.d, -T.RH + 2, T.RH - 2), ttl: 2.2 }); say(`${b.name}: STOMP INCOMING!`, 1.5); sfx('horn') }
      b.timer = 5 + Math.random() * 3
    }
  }
  if (b.boss === 'ghostbus') {
    b.invisT = Math.max(0, (b.invisT || 0) - dt)
    if (b.timer < 0) {
      if (Math.random() < 0.5) { b.invisT = 3.5; b.ghostT = 3.5; say(`${b.name} vanishes…`, 1.5) }
      else if (gap > 10 && gap < 200) { b.wantMinions = 2; say(`${b.name} calls its GHOST CARS!`, 1.6) }
      b.timer = 8 + Math.random() * 3
    }
  }
  if (b.boss === 'spider') {
    // wall climb when stuck behind someone or every so often
    if (b.climbT > 0) { b.climbT -= dt; const side = b.climbSide; b.override = side * (T.WD - 1.4); b.yOff = Math.min(2.6, (3 - b.climbT) * 3); b.rollOff = -side * 0.9 * Math.min(1, b.yOff / 2) }
    else if (b.timer < 0) {
      if (gap > 15 && gap < 130) {
        const lead = player.s + Math.max(0, player.vx) * 1.1
        hz.add('shell', { s: lead, d: clamp(player.d, -T.RH, T.RH), from: hz.worldAt(b.s, b.d, 2.0), flight: 1.1, web: true })
        say(`${b.name} spits a web!`, 1.4); sfx('web')
        b.timer = 5 + Math.random() * 2
      } else if (Math.random() < 0.5) { b.climbT = 3; b.climbSide = b.d >= 0 ? 1 : -1; b.timer = 6; if (Math.abs(gap) < 80) say(`${b.name} climbs the wall!`, 1.4) }
      else b.timer = 2
    }
  }
}

// ── The Sun God ──
const EVENTS = ['pillars', 'boulders', 'lava', 'minions', 'lightning', 'sandstorm', 'quake', 'blessing']
export function createGod() { return { timer: 9, active: null, activeT: 0, glow: 0, last: null } }

// returns an event name when one starts
export function godThink(god, dt, player, hz, api) {
  god.timer -= dt
  god.glow = Math.max(0, god.glow - dt * 0.6)
  if (god.active) { god.activeT -= dt; if (god.activeT <= 0) { api.end(god.active); god.active = null } }
  if (god.timer > 0 || player.crash) return null
  let ev = EVENTS[Math.floor(Math.random() * EVENTS.length)]
  if (ev === god.last) ev = EVENTS[(EVENTS.indexOf(ev) + 3) % EVENTS.length]
  god.last = ev; god.timer = 18 + Math.random() * 10; god.glow = 1
  const ahead = (m) => player.s + m
  if (ev === 'pillars') for (let k = 0; k < 4; k++) hz.add('pillar', { s: ahead(150 + k * 45 + Math.random() * 20), d: (Math.random() * 2 - 1) * (T.RH - 2), ttl: 14 })
  if (ev === 'boulders') for (let k = 0; k < 3; k++) hz.add('boulder', { s: ahead(170 + k * 70), dir: k % 2 ? 1 : -1, ttl: 12 })
  if (ev === 'lava') for (let k = 0; k < 3; k++) { const left = Math.random() < 0.5; hz.add('lava', { s: ahead(160 + k * 80), d: (left ? 1 : -1) * T.RH * 0.45, w: T.RH * 1.05, ttl: 16 }) }
  if (ev === 'lightning') { god.active = ev; god.activeT = 7; god.strikeT = 0.3 }
  if (ev === 'sandstorm') { god.active = ev; god.activeT = 12 }
  if (ev === 'quake') { god.active = ev; god.activeT = 6 }
  if (ev === 'minions') api.minions(2)
  if (ev === 'blessing') for (let k = 0; k < 3; k++) hz.add('gate', { s: ahead(140 + k * 90), d: (Math.random() * 2 - 1) * (T.RH * 0.25), gift: k === 1 ? 'shield' : 'nitro', ttl: 25 })
  api.start(ev)
  return ev
}
export function godTick(god, dt, player, hz) {
  if (god.active === 'lightning') {
    god.strikeT -= dt
    if (god.strikeT <= 0) { god.strikeT = 0.9 + Math.random() * 0.6; hz.add('lightning', { s: player.s + Math.max(0, player.vx) * 1.1 + (Math.random() - 0.3) * 20, d: player.d + (Math.random() - 0.5) * 8 }) }
  }
}
export const GOD_LINES = {
  pillars: 'The Sun God raises STONE PILLARS!', boulders: 'The Sun God hurls BOULDERS!', lava: 'The Sun God cracks the road: LAVA!',
  minions: 'The Sun God summons STONE CARS!', lightning: 'The Sun God calls down LIGHTNING!', sandstorm: 'The Sun God sends a SANDSTORM!',
  quake: 'The Sun God shakes the EARTH!', blessing: 'The Sun God smiles on you: fly through the golden gates!',
}
