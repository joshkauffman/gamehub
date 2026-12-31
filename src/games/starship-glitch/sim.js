// ── Starship Glitch: the rules ──
// The crew fix the ship. The Glitch robots secretly INFECT crewmates, and every robot they infect joins the Glitch.
// Crew win: finish every task, or vote out every Glitch. Glitch wins: as many Glitch as crew, or the reactor alarm runs out.
// The host (or the solo game) runs this; everyone else just sees a "view" of it.
import { walkable, roomAt, VENTS, BUTTON, LIGHTS_PANEL, REACTOR_PANEL, TASKS, NAV, NAV_LINKS, COLORS } from './ship.js'

export const SPEED = 210, VISION = 300, VISION_DARK = 120, VISION_GLITCH = 360
export const INFECT_RANGE = 70, INFECT_CD = 38, NEW_GLITCH_CD = 45, USE_RANGE = 60, REPORT_RANGE = 90
export const SAB_CD = 35, DISGUISE_CD = 40, DISGUISE_TIME = 12, ALARM_TIME = 40, MEETING_TIME = 45, VOTE_AFTER = 8
const R = Math.random
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const pick = (arr) => arr[Math.floor(R() * arr.length)]
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
export const BOT_NAMES = ['Bolt', 'Sprocket', 'Widget', 'Gizmo', 'Zappy', 'Cog', 'Pixel', 'Beep', 'Rusty', 'Chip', 'Nova', 'Tinker']

// ── a new game ──
export function newGame(lobby) {
  const n = lobby.length, glitchN = n >= 8 ? 2 : 1
  const glitch = new Set(shuffle(lobby.map(p => p.id)).slice(0, glitchN))
  const players = lobby.map((p, k) => {
    const a = (k / n) * Math.PI * 2
    return {
      id: p.id, name: p.name, color: p.color, face: p.face || 0, bot: !!p.bot,
      x: BUTTON.x + Math.cos(a) * 120, y: BUTTON.y + Math.sin(a) * 90, face2: 1,
      role: glitch.has(p.id) ? 'glitch' : 'crew', startRole: glitch.has(p.id) ? 'glitch' : 'crew',
      ghost: false, tasks: shuffle(TASKS).slice(0, 5).map(T => ({ id: T.id, done: false })),
      infectCd: 20, disCd: 10, seen: {}, disguise: null, disT: 0, vent: null, usedButton: false, moving: false,
      sus: {}, plan: null, path: [], busy: 0, think: R() * 2, chatted: false,
    }
  })
  return { players, sparks: [], sab: { lights: false, alarm: 0, cd: 15 }, phase: 'play', meeting: null, eject: null, winner: null, time: 0, log: [], events: [], seq: 0 }
}

const living = (G) => G.players.filter(p => !p.ghost)
const crewAlive = (G) => living(G).filter(p => p.role === 'crew')
const glitchAlive = (G) => living(G).filter(p => p.role === 'glitch')
export const byId = (G, id) => G.players.find(p => p.id === id)
export const shownColor = (p) => p.disguise || p.color
function say(G, text, kind = 'info') { G.events.push({ kind, text, seq: ++G.seq }) }

// the task bar: tasks of everyone who is still on the crew (alive or a ghost)
export function taskBar(G) {
  let all = 0, done = 0
  for (const p of G.players) if (p.role === 'crew') for (const t of p.tasks) { all++; if (t.done) done++ }
  return all ? done / all : 0
}
function checkWin(G) {
  if (G.phase === 'over') return
  const c = crewAlive(G).length, g = glitchAlive(G).length
  if (g === 0) return end(G, 'crew', 'Every Glitch robot was found! The ship is saved!')
  if (g >= c) return end(G, 'glitch', 'The Glitch took over the ship!')
  if (taskBar(G) >= 1) return end(G, 'crew', 'The crew fixed the whole ship!')
}
function end(G, winner, why) { G.phase = 'over'; G.winner = winner; G.why = why; say(G, why, 'end') }

// ── actions (from players or bots) ──
export function act(G, id, a, arg) {
  const p = byId(G, id); if (!p) return
  if (G.phase === 'meeting') {
    if (a === 'vote' && !p.ghost && G.meeting.t <= MEETING_TIME - VOTE_AFTER && !(p.id in G.meeting.votes)) { G.meeting.votes[p.id] = arg; say(G, `${p.name} voted.`, 'vote'); if (living(G).every(q => q.id in G.meeting.votes)) G.meeting.t = Math.min(G.meeting.t, 1.5) }
    if (a === 'chat' && !p.ghost && typeof arg === 'string') { G.meeting.chat.push({ from: p.id, text: arg.slice(0, 90) }); if (G.meeting.chat.length > 40) G.meeting.chat.shift() }
    return
  }
  if (G.phase !== 'play') return
  if (a === 'infect' && p.role === 'glitch' && !p.ghost && p.infectCd <= 0 && !p.vent) {
    const target = living(G).filter(q => q.role === 'crew' && dist(p, q) < INFECT_RANGE).sort((x, y) => dist(p, x) - dist(p, y))[0]
    if (!target) return
    target.role = 'glitch'; target.infectCd = NEW_GLITCH_CD; target.justInfected = 3; target.dazed = 3; target.vent = null; target.path = []
    p.infectCd = INFECT_CD
    G.sparks.push({ x: target.x, y: target.y, t: 0, victim: target.id, by: p.id })
    // anyone who could see it remembers who was there (bots get fooled by a disguise!)
    for (const w of living(G)) if (w.id !== p.id && w.id !== target.id && w.role === 'crew' && dist(w, p) < VISION) { const blame = p.disguise ? colorOwner(G, p.disguise) || p.id : p.id; w.sus[blame] = (w.sus[blame] || 0) + 8; w.saw = { who: blame, what: 'infect' } }
    say(G, '', 'infect:' + target.id)
    checkWin(G)
  }
  if (a === 'vent' && p.role === 'glitch' && !p.ghost) {
    if (p.vent) { const V = VENTS.find(v => v.id === p.vent); if (arg && V.to.includes(arg)) { const N = VENTS.find(v => v.id === arg); p.vent = N.id; p.x = N.x; p.y = N.y } else if (!arg) { p.vent = null; for (const w of living(G)) if (w.role === 'crew' && dist(w, p) < VISION * 0.8) { w.sus[p.id] = (w.sus[p.id] || 0) + 12; w.saw = { who: p.id, what: 'vent' } } } }
    else { const V = VENTS.find(v => dist(v, p) < USE_RANGE); if (V) { p.vent = V.id; p.x = V.x; p.y = V.y; for (const w of living(G)) if (w.role === 'crew' && dist(w, p) < VISION * 0.8) { w.sus[p.id] = (w.sus[p.id] || 0) + 12; w.saw = { who: p.id, what: 'vent' } } } }
  }
  if (a === 'disguise' && p.role === 'glitch' && !p.ghost && p.disCd <= 0) { const other = pick(living(G).filter(q => q.id !== p.id)); if (other) { p.disguise = other.color; p.disT = DISGUISE_TIME; p.disCd = DISGUISE_CD } }
  if (a === 'sabotage' && p.role === 'glitch' && G.sab.cd <= 0 && !G.sab.lights && !G.sab.alarm) {
    if (arg === 'lights') { G.sab.lights = true; say(G, 'The lights went out! Fix them in Electrical.', 'sab') }
    if (arg === 'alarm') { G.sab.alarm = ALARM_TIME; say(G, 'REACTOR ALARM! Fix it in the Reactor before time runs out!', 'sab') }
    G.sab.cd = SAB_CD
  }
  if (a === 'report' && !p.ghost && !p.vent) { const S = G.sparks.find(s => dist(s, p) < REPORT_RANGE); if (S) startMeeting(G, p, 'spark', S) }
  if (a === 'button' && !p.ghost && !p.vent && !p.usedButton && dist(BUTTON, p) < USE_RANGE + 20 && !G.sab.alarm) { p.usedButton = true; startMeeting(G, p, 'button') }
  if (a === 'task' && p.role === 'crew') { const t = p.tasks.find(t2 => t2.id === arg); if (t && !t.done) { t.done = true; checkWin(G) } }
  if (a === 'fix') { if (G.sab.lights && dist(LIGHTS_PANEL, p) < USE_RANGE + 10 && !p.ghost) { G.sab.lights = false; say(G, `${p.name} fixed the lights!`, 'fix') } if (G.sab.alarm && dist(REACTOR_PANEL, p) < USE_RANGE + 10 && !p.ghost) { G.sab.alarm = 0; say(G, `${p.name} stopped the reactor alarm!`, 'fix') } }
}
const colorOwner = (G, color) => G.players.find(q => q.color === color)?.id

function startMeeting(G, caller, reason, spark) {
  G.phase = 'meeting'
  G.meeting = { caller: caller.id, reason, t: MEETING_TIME, votes: {}, chat: [], victim: spark?.victim || null, room: spark ? roomAt(spark.x, spark.y)?.name : null }
  // everyone who remembers seeing someone in that room lately gets suspicious of them
  if (spark) { const room = roomAt(spark.x, spark.y)?.id || 'hall'; for (const w of G.players) if (w.bot && w.role === 'crew' && !w.ghost) for (const [id, s] of Object.entries(w.seen || {})) if (s.room === room && G.time - s.t < 25 && id !== w.id) w.sus[id] = (w.sus[id] || 0) + 4 }
  G.sparks = []; G.sab.lights = false; G.sab.alarm = 0
  for (const p of G.players) { p.vent = null; p.disguise = null; p.disT = 0; p.path = []; p.plan = null; p.busy = 0; p.chatted = false; p.chatT = 1.5 + R() * 6 }
  living(G).forEach((p, k, arr) => { const a = (k / arr.length) * Math.PI * 2; p.x = BUTTON.x + Math.cos(a) * 130; p.y = BUTTON.y + Math.sin(a) * 90 })
  say(G, reason === 'button' ? `${caller.name} called an EMERGENCY MEETING!` : `${caller.name} found a Glitch spark${G.meeting.room ? ' in ' + G.meeting.room : ''}!`, 'meeting')
}
function endMeeting(G) {
  const tally = {}
  for (const v of Object.values(G.meeting.votes)) tally[v] = (tally[v] || 0) + 1
  let top = null, best = 0, tie = false
  for (const [k, n] of Object.entries(tally)) { if (n > best) { best = n; top = k; tie = false } else if (n === best) tie = true }
  const out = !tie && top && top !== 'skip' ? byId(G, top) : null
  G.eject = { id: out?.id || null, was: out ? out.role === 'glitch' : false, t: 4, tally }
  if (out) { out.ghost = true; out.vent = null }
  G.phase = 'eject'; G.meeting = null
  for (const p of G.players) { p.infectCd = Math.max(p.infectCd, 12); p.saw = null }
}

// ── one step of the game ──
export function step(G, dt, inputs) {
  G.time += dt
  if (G.phase === 'over') return
  if (G.phase === 'meeting') { G.meeting.t -= dt; for (const p of G.players) if (p.bot) botMeeting(G, p, dt); if (G.meeting.t <= 0) endMeeting(G); return }
  if (G.phase === 'eject') { G.eject.t -= dt; if (G.eject.t <= 0) { G.phase = 'play'; G.eject = null; checkWin(G) } return }
  // play
  if (G.sab.cd > 0) G.sab.cd -= dt
  if (G.sab.alarm > 0) { G.sab.alarm -= dt; if (G.sab.alarm <= 0) { G.sab.alarm = 0; return end(G, 'glitch', 'The reactor alarm ran out! The Glitch wins!') } }
  for (const S of G.sparks) S.t += dt
  G.sparks = G.sparks.filter(S => S.t < 45)
  for (const p of G.players) {
    if (p.infectCd > 0) p.infectCd -= dt; if (p.disCd > 0) p.disCd -= dt
    if (p.disT > 0) { p.disT -= dt; if (p.disT <= 0) p.disguise = null }
    if (p.justInfected > 0) p.justInfected -= dt
    if (p.dazed > 0) { p.dazed -= dt; for (const w of living(G)) if (w.role === 'crew' && w.id !== p.id && dist(w, p) < VISION) { w.sus[p.id] = (w.sus[p.id] || 0) + dt * 4; if (!w.saw) w.saw = { who: p.id, what: 'daze' } } p.moving = false; continue }
    // crew bots remember who they saw, and where
    if (p.bot && p.role === 'crew' && !p.ghost && Math.floor(G.time) !== Math.floor(G.time - dt)) for (const q of living(G)) if (q.id !== p.id && !q.vent && dist(q, p) < VISION) p.seen[q.id] = { room: roomAt(q.x, q.y)?.id || 'hall', t: G.time }
    let dx = 0, dy = 0
    if (p.bot) { const m = bot(G, p, dt); dx = m[0]; dy = m[1] } else { const I = inputs[p.id]; if (I) { dx = I.dx || 0; dy = I.dy || 0 } }
    if (p.vent) { p.moving = false; continue }
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l }
    p.moving = l > 0.05
    if (dx) p.face2 = Math.sign(dx)
    const sp = SPEED * (p.ghost ? 1.25 : 1) * dt
    const nx = p.x + dx * sp, ny = p.y + dy * sp
    if (p.ghost) { p.x = Math.max(20, Math.min(2580, nx)); p.y = Math.max(20, Math.min(1740, ny)) }
    else { if (walkable(nx, p.y)) p.x = nx; if (walkable(p.x, ny)) p.y = ny }
  }
  checkWin(G)
}

// ── bots ──
const navIds = Object.keys(NAV)
const links = {}; for (const [a, b] of NAV_LINKS) { (links[a] ||= []).push(b); (links[b] ||= []).push(a) }
function clearLine(ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20); for (let k = 0; k <= n; k++) if (!walkable(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, 14)) return false; return true }
function nearestNav(x, y) { let best = null, bd = 1e9; for (const id of navIds) { const [nx, ny] = NAV[id], d = Math.hypot(nx - x, ny - y); if (d < bd && clearLine(x, y, nx, ny)) { bd = d; best = id } } if (best) return best; for (const id of navIds) { const d = Math.hypot(NAV[id][0] - x, NAV[id][1] - y); if (d < bd) { bd = d; best = id } } return best }
function route(fx, fy, tx, ty) {
  if (clearLine(fx, fy, tx, ty)) return [[tx, ty]]
  const a = nearestNav(fx, fy), b = nearestNav(tx, ty), prev = { [a]: null }, q = [a]
  while (q.length) { const c = q.shift(); if (c === b) break; for (const n of links[c] || []) if (!(n in prev)) { prev[n] = c; q.push(n) } }
  const path = []; for (let c = b; c; c = prev[c]) path.unshift(NAV[c])
  path.push([tx, ty]); return path
}
function goTo(p, x, y) { p.path = route(p.x, p.y, x, y); p.goal = [x, y] }
function follow(p) {
  if (!p.path.length) return [0, 0]
  const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy)
  if (d < 10) { p.path.shift(); return [0, 0] }
  return [dx / d, dy / d]
}
function bot(G, p, dt) {
  p.think -= dt
  if (p.ghost) { // ghosts on the crew keep doing their tasks
    if (p.role !== 'crew') return [0, 0]
    if (p.busy > 0) { p.busy -= dt; if (p.busy <= 0 && p.plan) act(G, p.id, 'task', p.plan) ; return [0, 0] }
    const t = p.tasks.find(t2 => !t2.done); if (!t) return [0, 0]
    const T = TASKS.find(T2 => T2.id === t.id); const dx = T.x - p.x, dy = T.y - p.y, d = Math.hypot(dx, dy)
    if (d < 14) { p.busy = 3 + R() * 2; p.plan = t.id; return [0, 0] } return [dx / d, dy / d]
  }
  if (p.vent) { if (p.think <= 0) { const V = VENTS.find(v => v.id === p.vent); if (R() < 0.5) act(G, p.id, 'vent', pick(V.to)); else act(G, p.id, 'vent'); p.think = 1 + R() * 2 } return [0, 0] }
  // everyone: report a spark you can see
  const spark = G.sparks.find(S => dist(S, p) < VISION * 0.8)
  if (spark && p.role === 'crew') { if (dist(spark, p) < REPORT_RANGE - 10) { act(G, p.id, 'report'); return [0, 0] } if (!p.goal || p.goal[0] !== spark.x) goTo(p, spark.x, spark.y); return follow(p) }
  // crew who saw something really bad run to the button
  if (p.role === 'crew' && p.saw?.what === 'vent' && !p.usedButton && !G.sab.alarm) { if (dist(BUTTON, p) < USE_RANGE) { act(G, p.id, 'button'); return [0, 0] } if (!p.goal || p.goal[0] !== BUTTON.x) goTo(p, BUTTON.x, BUTTON.y); return follow(p) }
  // fix sabotage (the closest crew bot goes)
  if (p.role === 'crew' && (G.sab.lights || G.sab.alarm)) {
    const panel = G.sab.alarm ? REACTOR_PANEL : LIGHTS_PANEL
    const fixers = crewAlive(G).filter(q => q.bot).sort((a, b) => dist(a, panel) - dist(b, panel))
    if (fixers[0] === p || (G.sab.alarm && fixers[1] === p)) { if (dist(panel, p) < USE_RANGE) { act(G, p.id, 'fix'); return [0, 0] } if (!p.goal || p.goal[0] !== panel.x) goTo(p, panel.x, panel.y); return follow(p) }
  }
  if (p.role === 'glitch') return glitchBot(G, p, dt)
  // crew: walk to the next task and do it
  if (p.busy > 0) { p.busy -= dt; if (p.busy <= 0 && p.plan) { act(G, p.id, 'task', p.plan); p.plan = null; p.goal = null } return [0, 0] }
  const t = p.tasks.find(t2 => !t2.done)
  if (!t) { if (!p.path.length) { const [x, y] = NAV[pick(navIds)]; goTo(p, x, y) } return follow(p) }
  const T = TASKS.find(T2 => T2.id === t.id)
  if (dist(T, p) < 14) { p.busy = 2.5 + R() * 3; p.plan = t.id; p.path = []; return [0, 0] }
  if (!p.goal || p.goal[0] !== T.x || p.goal[1] !== T.y || !p.path.length) goTo(p, T.x, T.y)
  return follow(p)
}
function glitchBot(G, p, dt) {
  const crew = crewAlive(G)
  // infect someone if nobody else can see
  if (p.infectCd <= 0) {
    const target = crew.filter(q => dist(q, p) < INFECT_RANGE)[0]
    if (target) { const witnesses = living(G).filter(w => w.id !== p.id && w.id !== target.id && w.role === 'crew' && dist(w, p) < VISION * 0.9); if (witnesses.length === 0 && R() < dt * 1.5) { act(G, p.id, 'infect'); p.hunt = null; return [0, 0] } }
    // chase a crewmate who is alone
    if (!p.hunt || !crew.includes(p.hunt) || p.think <= 0) { const alone = crew.filter(q => living(G).filter(w => w.id !== q.id && w.id !== p.id && dist(w, q) < VISION).length === 0); p.hunt = alone.length ? alone.sort((a, b) => dist(a, p) - dist(b, p))[0] : null; p.think = 2 + R() * 2 }
    if (p.hunt) { const d = dist(p.hunt, p); if (d > 40) { if (!p.goal || Math.hypot(p.goal[0] - p.hunt.x, p.goal[1] - p.hunt.y) > 60 || !p.path.length) goTo(p, p.hunt.x, p.hunt.y); return follow(p) } }
  }
  // sometimes sabotage, sometimes put on a disguise, sometimes hop into a vent
  if (G.sab.cd <= 0 && R() < dt * 0.04) act(G, p.id, 'sabotage', R() < 0.7 ? 'lights' : 'alarm')
  if (p.disCd <= 0 && R() < dt * 0.03) act(G, p.id, 'disguise')
  const V = VENTS.find(v => dist(v, p) < USE_RANGE)
  if (V && R() < dt * 0.3 && living(G).filter(w => w.id !== p.id && w.role === 'crew' && dist(w, p) < VISION).length === 0) { act(G, p.id, 'vent'); p.think = 1 + R() * 2; return [0, 0] }
  // otherwise pretend to do tasks
  if (p.busy > 0) { p.busy -= dt; return [0, 0] }
  if (!p.path.length) { if (p.goal && dist({ x: p.goal[0], y: p.goal[1] }, p) < 20) { p.busy = 2 + R() * 3; p.goal = null; return [0, 0] } const T = pick(TASKS); goTo(p, T.x, T.y) }
  return follow(p)
}
// bots talk and vote in meetings
function botMeeting(G, p, dt) {
  if (p.ghost) return
  const M = G.meeting
  p.chatT -= dt
  const others = living(G).filter(q => q.id !== p.id)
  if (!p.chatted && p.chatT <= 0) {
    p.chatted = true
    let text
    if (p.role === 'crew') {
      const top = Object.entries(p.sus).filter(([id]) => others.some(q => q.id === id)).sort((a, b) => b[1] - a[1])[0]
      if (p.saw && others.some(q => q.id === p.saw.who)) text = p.saw.what === 'vent' ? `I SAW ${byId(G, p.saw.who).name} jump into a vent!!` : p.saw.what === 'daze' ? `I saw ${byId(G, p.saw.who).name} glitching out! They're infected!` : `I saw ${byId(G, p.saw.who).name} right where the spark was!`
      else if (top && top[1] > 4) text = `${byId(G, top[0]).name} is acting really weird...`
      else text = pick(['I was doing my tasks.', 'Where was it?', 'I didn\'t see anything.', `I was in ${roomAt(p.x, p.y)?.name || 'the halls'}.`, 'Hmm...'])
    } else {
      const crew = others.filter(q => q.role === 'crew')
      text = R() < 0.5 && crew.length ? `I think it was ${pick(crew).name}.` : pick(['Not me! I was fixing wires.', 'I was in the Greenhouse.', 'Let\'s skip, we don\'t know yet.', 'Beep boop, I am innocent.'])
    }
    M.chat.push({ from: p.id, text })
    // telling everyone makes the other crew bots more suspicious
    if (p.role === 'crew' && p.saw) for (const q of others) if (q.bot && q.role === 'crew') q.sus[p.saw.who] = (q.sus[p.saw.who] || 0) + 5
  }
  if (!(p.id in M.votes) && M.t <= MEETING_TIME - VOTE_AFTER - 2 - (p.id.length % 5)) {
    let v = 'skip'
    if (p.role === 'crew') { const top = Object.entries(p.sus).filter(([id]) => others.some(q => q.id === id)).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= 5) v = top[0] }
    else { // the Glitch votes with the crowd, never for its own team
      const tally = {}; for (const x of Object.values(M.votes)) tally[x] = (tally[x] || 0) + 1
      const crowd = Object.entries(tally).filter(([id]) => id !== 'skip' && byId(G, id)?.role === 'crew').sort((a, b) => b[1] - a[1])[0]
      v = crowd ? crowd[0] : 'skip'
    }
    act(G, p.id, 'vote', v)
  }
}

// ── what one player is allowed to see (everything public, plus their own secrets) ──
export function viewFor(G, id) {
  const me = byId(G, id)
  const glitchTeam = me && me.role === 'glitch' ? G.players.filter(p => p.role === 'glitch').map(p => p.id) : []
  return {
    me: id, phase: G.phase, time: G.time, winner: G.winner, why: G.why,
    players: G.players.map(p => ({ id: p.id, name: p.name, color: shownColor(p), realColor: p.color, face: p.face, x: Math.round(p.x), y: Math.round(p.y), f: p.face2, ghost: p.ghost, vent: !!p.vent && (p.id === id || (me && me.role === 'glitch')) ? p.vent : (p.vent ? 'hidden' : null), moving: p.moving, bot: p.bot, dazed: (p.dazed || 0) > 0, glitch: glitchTeam.includes(p.id) || (G.phase === 'over' && p.role === 'glitch') })),
    sparks: G.sparks.map(S => ({ x: S.x, y: S.y, t: S.t })),
    sab: { ...G.sab }, bar: taskBar(G),
    meeting: G.meeting ? { caller: G.meeting.caller, reason: G.meeting.reason, t: G.meeting.t, voted: Object.keys(G.meeting.votes), myVote: G.meeting.votes[id], chat: G.meeting.chat, room: G.meeting.room } : null,
    eject: G.eject ? { ...G.eject } : null,
    mine: me ? { role: me.role, startRole: me.startRole, tasks: me.tasks, infectCd: me.infectCd, disCd: me.disCd, disT: me.disT, usedButton: me.usedButton, justInfected: me.justInfected || 0, ghost: me.ghost, vent: me.vent } : null,
    events: G.events.slice(-12),
  }
}
export { COLORS }
