// ── World Maker 2: the rules of the galaxy (no THREE, no React) ──
import { topology, around, center } from './geo.js'
import { MATS, MAT, MID, LAND_MIX, PLANET_TYPES, PLANET_NAMES, PRESETS, speciesName, AGES, CIV_NAMES, TALK, RESEARCH, GODS, BATTLE } from './data.js'

export const SAVE_KEY = 'world-maker-2-v1'
let NID = 1
const nid = (p) => p + Date.now().toString(36).slice(-4) + (NID++).toString(36)
const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)

// ── making things ──
export function newGalaxy() {
  const G = { v: 1, year: 0, science: 20, speed: 1, planets: [], species: {}, civs: {}, research: {}, found: {}, blends: [], unlocked: { rocky: true, ocean: true, blank: true, microbe: true, animal: true, fish: true, people: true }, msgs: [], quests: [], rockets: [], events: [], stats: { evolved: 0 } }
  addPlanet(G, 'earthy', true)
  ensureGods(G)
  say(G, 'Welcome, Scientist! Professor Zib has given you a whole galaxy for your experiments. Start with this little world.', 'zib')
  return G
}
export const mine = (P) => !P.owner || P.owner === 'you'
export const myPlanets = (G) => G.planets.filter(mine)
export function addPlanet(G, type, free, owner = 'you') {
  const T = PLANET_TYPES[type]
  if (!free && myPlanets(G).length >= 8) return { ok: false, why: 'full' }
  if (!free && !G.unlocked[type]) { if (G.science < T.cost) return { ok: false, why: 'science' }; G.science -= T.cost; G.unlocked[type] = true }
  const { N, centers } = topology()
  const mat = new Uint8Array(N), wet = new Uint8Array(N)
  // blobby continents from a few random seeds
  const seeds = Array.from({ length: 7 }, () => [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)])
  const order = Object.entries(T.fill).sort((a, b) => b[1] - a[1])
  for (let f = 0; f < N; f++) {
    const x = centers[f * 3], y = centers[f * 3 + 1], z = centers[f * 3 + 2]
    let n = 0; for (const [a, b, c] of seeds) n += Math.sin(x * 3 + a * 9) * Math.cos(y * 3 + b * 7) * Math.sin(z * 3 + c * 5)
    n += Math.sin(x * 7 + y * 5) * 0.25
    const q = clamp((n + 1.6) / 3.2)
    let acc = 0, m = order[0][0]
    for (const [id, w] of order) { acc += w; if (q <= acc) { m = id; break } }
    // keep water where it's lowest, mountains where it's highest
    const sorted = [...order].sort((a, b) => MAT[a[0]].h - MAT[b[0]].h)
    acc = 0; for (const [id, w] of sorted) { acc += w; if (q <= acc) { m = id; break } }
    mat[f] = MID(m)
    wet[f] = MAT[m].water ? 255 : 90
  }
  // your worlds circle close to the sun; the other gods' worlds are farther out
  const k = owner === 'you' ? myPlanets(G).length : G.planets.filter(p => p.owner === owner).length
  const gi = GODS.findIndex(g => g.id === owner)
  // a friend online ('p2') gets their own ring, farthest out
  const a = owner === 'you' ? k * 2.4 : owner === 'p2' ? 1.1 + k * 1.3 : 0.6 + gi * (Math.PI * 2 / GODS.length)
  const dist = owner === 'you' ? 16 + k * 6 : owner === 'p2' ? 100 : 78
  const free2 = PLANET_NAMES.filter(n => !G.planets.some(p => p.name === n))
  const P = { id: nid('p'), name: pick(free2.length ? free2 : PLANET_NAMES) + (free2.length ? '' : ' ' + (k + 1)), type, pos: [Math.cos(a) * dist, owner === 'you' ? (k % 2 ? 2 : -2) : 4 - gi * 4, Math.sin(a) * dist], temp: T.temp, owner, mat, wet, pops: {}, towns: [], volcanoes: [], tornado: null, evo: {}, born: G.year }
  G.planets.push(P)
  if (myPlanets(G).length >= 2) research(G, 'planet2')
  emit(G, { type: 'planet', id: P.id })
  return { ok: true, planet: P }
}
export const planetById = (G, id) => G.planets.find(p => p.id === id)

// ── the other gods ──
export const godById = (id) => GODS.find(g => g.id === id)
// the other side of a battle: one of the computer gods, or a friend online ('p2')
export function godInfo(G, id) {
  if (id !== 'p2') return godById(id)
  const n = G.p2?.name || 'Player 2'
  return { id: 'p2', name: n, short: n, emoji: '🧑‍🚀', color: 0x5ad8ff, kind: 'player', life: [], prize: null, says: { challenge: 'Let the god battle begin!', win: 'Good game!', lose: 'Good game!' } }
}
export const p1Name = (G) => G.p1?.name || 'Player 1'
export const canEdit = (P, owner = 'you') => (owner === 'you' ? mine(P) : P.owner === owner)
export const godPlanet = (G, id) => G.planets.find(p => p.owner === id)
// old saves (and new galaxies) get the other gods and their worlds
export function ensureGods(G) {
  if (G.gods) return
  G.gods = {}
  for (const D of GODS) {
    G.gods[D.id] = { id: D.id, mood: D.kind === 'friend' ? 0.8 : 0.4, wins: 0, losses: 0, t: rnd(20, 60), met: false }
    const r = addPlanet(G, D.planet, true, D.id)
    r.planet.name = `${D.short}'s ${PLANET_TYPES[D.planet].name.split(' ')[0]} World`
    for (const k of D.life.slice(0, 2)) { const S = presetSpecies(G, k); const cells = homeCells(S, r.planet); if (cells.length) r.planet.pops[S.id] = 12 }
  }
  G.events = G.events.filter(e => e.type !== 'planet')
}
const godSay = (G, D, txt) => say(G, `${D.emoji} ${D.name}: "${txt}"`, 'god')
function godStep(G, dt) {
  for (const D of GODS) {
    const g = G.gods[D.id]
    g.t -= dt
    if (g.t > 0) continue
    g.t = rnd(25, 55)
    const P = godPlanet(G, D.id)
    // look after their own world
    if (P) {
      const have = speciesOn(G, P)
      if (have.length < 4 || Math.random() < 0.25) { const k = pick(D.life); const S = presetSpecies(G, k); if (homeCells(S, P).length) { P.pops[S.id] = (P.pops[S.id] || 0) + 8; maybeAwaken(G, P, S) } }
      const dry = [...P.mat.keys()].filter(f => MATS[P.mat[f]].id === 'desert')
      if (dry.length) usePower(G, P, 'rain', pick(dry), { quiet: true })
    }
    if (!g.met) continue
    const r = Math.random()
    if (r < 0.3) godSay(G, D, pick(D.says.taunt))
    else if (D.kind === 'trickster' && r < 0.55) prank(G, D)
    else if (D.kind === 'friend' && r < 0.5) gift(G, D)
    else if (D.kind !== 'friend' && !G.battle && !G.invite && G.year - (G.lastBattle || -999) > 160 && myPlanets(G).some(p => lifeCount(p) > 20)) {
      G.invite = { god: D.id, t: 80 }
      godSay(G, D, D.says.challenge)
      emit(G, { type: 'invite', god: D.id })
    }
  }
  if (G.invite) { G.invite.t -= dt; if (G.invite.t <= 0) G.invite = null }
}
// harmless tricks from Professor Blip
function prank(G, D) {
  const P = pick(myPlanets(G).filter(p => lifeCount(p) > 0)) || pick(myPlanets(G))
  if (!P) return
  const r = Math.random()
  if (r < 0.5) { const f = pick([...P.mat.keys()].filter(c => MATS[P.mat[c]].land)); if (f == null) return; const m = pick(['candy', 'crystal', 'slime', 'mushroom']); for (const c of around(f, 2)) if (MATS[P.mat[c]].land) P.mat[c] = MID(m); P.ver = (P.ver || 0) + 1; P.redraw = true; godSay(G, D, `Beep! I turned a bit of ${P.name} into ${MAT[m].name.toLowerCase()}. For science.`) }
  else { const S = pick(speciesOn(G, P)); if (!S) return; S.color = pick([0xb86aff, 0xff5ad8, 0x5affd8]); S.gen++; godSay(G, D, `Your ${S.name} look much better in this color. You're welcome.`) }
}
// presents from Lady Nebula
function gift(G, D) {
  const locked = Object.keys(PRESETS).filter(k => !G.unlocked[k] && !PRESETS[k].god)
  if (locked.length && Math.random() < 0.5) { const k = pick(locked); G.unlocked[k] = true; godSay(G, D, `I brought you some ${PRESETS[k].name} to play with! They're unlocked now.`) }
  else { G.science += 15; godSay(G, D, 'Here, have some of my science notes, dear. (+15 science)') }
}
export function meetGods(G) { for (const g of Object.values(G.gods)) if (!g.met) { g.met = true; const D = godById(g.id); godSay(G, D, D.says.hello) } research(G, 'meetgod') }

// ── god battles ──
// glory: how alive and clever a world is
export function glory(G, P) {
  if (!P) return 0
  let v = 0
  for (const S of speciesOn(G, P)) v += Math.sqrt(P.pops[S.id]) * 2 + 8
  v += P.towns.length * 6
  for (const C of Object.values(G.civs)) if (C.planet === P.id) v += (C.age + 1) * 25
  return Math.round(v)
}
export function startBattle(G, godId, mineId) {
  const theirs = godPlanet(G, godId)
  if (!theirs || G.battle) return { ok: false }
  const human = godId === 'p2'
  G.battle = { god: godId, human, mine: mineId, theirs: theirs.id, t: 0, dur: BATTLE.dur, energy: { you: 4, god: 4 }, shield: { you: 0, god: 0 }, aiT: rnd(6, 12), start: { you: glory(G, planetById(G, mineId)), god: glory(G, theirs) } }
  G.invite = null
  research(G, 'battle')
  const D = godInfo(G, godId)
  if (!human) godSay(G, D, D.says.challenge)
  say(G, `⚔️ GOD BATTLE! ${human ? p1Name(G) + "'s" : 'Your'} ${planetById(G, mineId).name} vs ${theirs.name}. Whoever's world has the most glory in ${BATTLE.dur} years wins!`, 'god')
  emit(G, { type: 'battle', start: true })
  return { ok: true }
}
// one move in a god battle. side = 'you' or 'god'
export function battleAct(G, side, action, f) {
  const b = G.battle, A = BATTLE.actions[action]
  if (!b || !A) return { ok: false }
  if (b.energy[side] < A.cost) return { ok: false, why: 'energy' }
  const other = side === 'you' ? 'god' : 'you'
  const myP = planetById(G, side === 'you' ? b.mine : b.theirs), targetP = planetById(G, side === 'you' ? b.theirs : b.mine)
  const D = godInfo(G, b.god), who = side === 'you' ? (b.human ? p1Name(G) : 'You') : D.name
  if (action === 'invade' && !Object.values(G.civs).some(c => c.planet === myP.id && c.age >= 2)) return { ok: false, why: 'civ' }
  b.energy[side] -= A.cost
  if (A.self) { b.shield[side] = 45; say(G, `🛡️ ${who} put a shield around ${myP.name}.`, 'god'); emit(G, { type: 'shield', planet: myP.id }); return { ok: true } }
  if (f == null) { const towns = targetP.towns.map(t => t.f); const land = [...targetP.mat.keys()].filter(c => MATS[targetP.mat[c]].land); f = pick(towns.length && Math.random() < 0.7 ? towns : land.length ? land : [0]) }
  // a shield stops the next attack
  if (b.shield[other] > 0) {
    b.shield[other] = 0
    say(G, `🛡️ ${other === 'you' ? (b.human ? p1Name(G) + "'s shield" : 'Your shield') : D.name + "'s shield"} blocked the ${A.name.toLowerCase()}!`, 'god')
    if (other === 'you') research(G, 'shield')
    emit(G, { type: 'blocked', planet: targetP.id, f })
    return { ok: true, blocked: true }
  }
  if (action === 'monster') {
    const S = makeSpecies(G, 'monster', { name: 'Giant ' + speciesName(), size: 3.6, fierce: 1, color: side === 'you' ? 0x6a3aff : D.color, preset: false })
    targetP.pops[S.id] = 6
    say(G, `👹 ${who} dropped a giant ${S.name} on ${targetP.name}!`, 'god')
  } else if (action === 'invade') {
    const C = Object.values(G.civs).find(c => c.planet === myP.id && c.age >= 2)
    G.rockets.push({ id: nid('r'), from: myP.id, to: targetP.id, civ: C.id, t: 0, dur: 4, invade: true })
    say(G, `🚀 ${who} sent an invasion fleet from ${C.name} toward ${targetP.name}!`, 'god')
    if (side === 'you') research(G, 'invade')
  } else {
    usePower(G, targetP, action, f, { quiet: true })
    say(G, `${A.emoji} ${who} hit ${targetP.name} with a ${A.name.toLowerCase()}!`, 'god')
  }
  return { ok: true }
}
function battleStep(G, dt) {
  const b = G.battle
  b.t += dt
  for (const k of ['you', 'god']) { b.energy[k] = Math.min(10, b.energy[k] + dt * 0.08); b.shield[k] = Math.max(0, b.shield[k] - dt) }
  // the other god's moves (a friend online makes their own)
  b.aiT -= dt
  if (!b.human && b.aiT <= 0) {
    b.aiT = rnd(7, 15)
    const theirs = planetById(G, b.theirs)
    const canInvade = Object.values(G.civs).some(c => c.planet === b.theirs && c.age >= 2)
    if (b.shield.god <= 0 && b.energy.god >= 3 && Math.random() < 0.25) battleAct(G, 'god', 'shield')
    else {
      const opts = Object.entries(BATTLE.actions).filter(([k, A]) => !A.self && A.cost <= b.energy.god && (k !== 'invade' || canInvade))
      if (opts.length && Math.random() < 0.8) battleAct(G, 'god', pick(opts)[0])
    }
    if (theirs && Math.random() < 0.5) { const D = godById(b.god); const S = presetSpecies(G, pick(D.life)); if (homeCells(S, theirs).length) theirs.pops[S.id] = (theirs.pops[S.id] || 0) + 4 }
  }
  if (b.t >= b.dur) endBattle(G)
}
function endBattle(G) {
  const b = G.battle, D = godInfo(G, b.god), g = G.gods[b.god]
  const you = glory(G, planetById(G, b.mine)), them = glory(G, planetById(G, b.theirs))
  G.battle = null; G.lastBattle = G.year
  const won = you >= them
  if (b.human) {
    const winner = won ? p1Name(G) : D.name
    say(G, `🏆 ${winner} won the god battle! (${p1Name(G)} ${you} glory, ${D.name} ${them} glory)`, 'good')
    G.science += 40
    emit(G, { type: 'battleEnd', won, you, them, god: 'p2' })
    G.lastResult = { won, you, them, god: 'p2', human: true, p1: p1Name(G), p2: D.name, at: G.year }
    return
  }
  if (won) {
    g.losses++; G.science += 80
    godSay(G, D, D.says.lose)
    if (!G.unlocked[D.prize]) { G.unlocked[D.prize] = true; say(G, `🏆 You won! ${PRESETS[D.prize].emoji} ${PRESETS[D.prize].name} are unlocked in Make Life. +80 science`, 'good') }
    else say(G, '🏆 You won the god battle! +80 science', 'good')
    research(G, 'winbattle')
    if (GODS.every(x => G.gods[x.id].losses > 0)) research(G, 'allgods')
  } else { g.wins++; G.science += 20; godSay(G, D, D.says.win); say(G, `😤 ${D.name} won this time (${them} glory to your ${you}). +20 science for trying!`, 'bad') }
  emit(G, { type: 'battleEnd', won, you, them, god: D.id })
  G.lastResult = { won, you, them, god: D.id, prize: won ? D.prize : null, at: G.year }
}
// every happening gets a number, so each screen (yours, and a friend's online) shows it exactly once
function emit(G, e) { e.id = G.evSeq = (G.evSeq || 0) + 1; G.events.push(e); if (G.events.length > 80) G.events.splice(0, G.events.length - 80) }
function say(G, txt, kind = 'info', planet = null) { G.msgs.push({ year: Math.floor(G.year), txt, kind, planet }); if (G.msgs.length > 60) G.msgs.shift() }
export function research(G, id) {
  if (G.research[id]) return
  const R = RESEARCH.find(r => r.id === id)
  if (!R) return
  G.research[id] = true; G.science += R.reward
  say(G, `🔬 Research done: ${R.text} +${R.reward} science`, 'zib')
  emit(G, { type: 'research', id })
}
// ── climate ──
let LAT = null
export function tempAt(P, f) {
  if (!LAT) { const { N, centers } = topology(); LAT = new Float32Array(N); for (let i = 0; i < N; i++) LAT[i] = 0.6 - Math.abs(centers[i * 3 + 1]) * 0.7 }
  const M = MATS[P.mat[f]]
  return clamp(LAT[f] + P.temp * 0.5 + (M.hot || 0) - (M.cold || 0))
}
export function landCount(P) { let n = 0; for (let f = 0; f < P.mat.length; f++) if (MATS[P.mat[f]].land) n++; return n }

// ── the land changes by itself ──
function terrain(G, P, n) {
  const { N, nbr } = topology()
  for (let i = 0; i < n; i++) {
    const f = Math.floor(Math.random() * N)
    const m = MATS[P.mat[f]].id, nb = nbr[f * 3 + Math.floor(Math.random() * 3)], nm = MATS[P.mat[nb]]
    const T = tempAt(P, f), W = P.wet[f]
    const set = (id) => { P.mat[f] = MID(id); P.dirty = true }
    // wetness slowly settles: water is wet, land next to water is damp
    if (MATS[P.mat[f]].water) P.wet[f] = 255
    else P.wet[f] = Math.max(0, Math.round(W + ((nm.water ? 170 : P.wet[nb] * 0.8) - W) * 0.15) - 1)
    if (m === 'fire') { if (Math.random() < 0.4) set('ash'); const g = MATS[P.mat[nb]].id; if (['forest', 'jungle', 'grass', 'farm', 'mushroom'].includes(g) && P.wet[nb] < 150 && Math.random() < 0.5) { P.mat[nb] = MID('fire'); P.dirty = true } }
    else if (m === 'lava') {
      if (nm.water) { set('rock'); if (Math.random() < 0.5) { P.mat[nb] = MID('rock') } }
      else if (nm.land && !nm.deadly && nm.id !== 'mountain' && Math.random() < 0.06) { P.mat[nb] = MID('lava'); P.dirty = true }
      else if (Math.random() < 0.015 && !P.volcanoes.includes(f)) set('rock')
    } else if (m === 'ash') { if (Math.random() < 0.04) set('grass') }
    else if (m === 'grass') {
      if (T < 0.16 && Math.random() < 0.05) set('snow')
      else if (W > 120 && T > 0.25 && T < 0.8 && Math.random() < 0.025) set(T > 0.68 ? 'jungle' : 'forest')
      else if (T > 0.74 && W < 50 && Math.random() < 0.03) set('desert')
    } else if (m === 'forest' || m === 'jungle') {
      if (T < 0.14 && Math.random() < 0.04) set('snow')
      else if (W < 30 && T > 0.7 && Math.random() < 0.02) set('grass')
      else if (nm.id === 'grass' && P.wet[nb] > 100 && Math.random() < 0.03) { P.mat[nb] = MID(m); P.dirty = true }
    } else if (m === 'desert') { if (W > 140 && Math.random() < 0.06) set('grass'); if (T < 0.25 && Math.random() < 0.03) set('snow') }
    else if (m === 'snow') { if (T > 0.36 && Math.random() < 0.05) set(W > 100 ? 'grass' : 'rock') }
    else if (m === 'ocean' || m === 'shallow') { if (T < 0.1 && Math.random() < 0.03) set('ice') }
    else if (m === 'ice') { if (T > 0.28 && Math.random() < 0.05) set('ocean') }
    else if (m === 'farm') { if (!nearTown(P, f, 3) && Math.random() < 0.03) set('grass') }
    else if (m === 'slime') { if (nm.land && !nm.deadly && nm.id !== 'slime' && Math.random() < 0.012) { P.mat[nb] = MID('slime'); P.dirty = true } }
    else if (m === 'candy') { if (nm.id === 'grass' && Math.random() < 0.006) { P.mat[nb] = MID('candy'); P.dirty = true } }
  }
  // volcanoes keep erupting for a while
  for (const v of [...P.volcanoes]) { P.mat[v] = MID('lava'); if (Math.random() < 0.02) { P.volcanoes = P.volcanoes.filter(x => x !== v); P.mat[v] = MID('mountain') } }
  // a tornado wanders and tears things up
  if (P.tornado) {
    const t = P.tornado
    if (Math.random() < 0.5) { const nb = nbr[t.f * 3 + Math.floor(Math.random() * 3)]; if (nb >= 0) t.f = nb }
    const id = MATS[P.mat[t.f]].id
    if (['forest', 'jungle', 'farm', 'mushroom', 'candy'].includes(id)) { P.mat[t.f] = MID('grass'); P.dirty = true }
    for (const tw of P.towns) if (around(t.f, 1).includes(tw.f)) tw.pop *= 0.97
  }
}
const nearTown = (P, f, r) => { if (!P.towns.length) return false; const near = around(f, r); return P.towns.some(t => near.includes(t.f)) }

// ── life ──
export function suitable(S, P, f) {
  const M = MATS[P.mat[f]]
  if (M.deadly && S.heat < 0.95) return 0
  if (S.habitat === 'land' && !M.land) return 0
  if (S.habitat === 'water' && !M.water) return 0
  const T = tempAt(P, f), lo = 0.5 - 0.5 * S.cold - 0.2, hi = 0.5 + 0.5 * S.heat + 0.2
  if (T < lo || T > hi) return 0
  if (S.diet === 'plants') return M.water ? 1 : (M.plant || 0.2)
  if (S.diet === 'rocks') return M.rock ? 1.5 : 0.3
  if (S.diet === 'meat') return 1
  return M.water ? 0.8 : (M.plant || 0.4) * 0.8 + 0.2
}
const habCache = new Map()
export function homeCells(S, P, max = 40) {
  const key = S.id + P.id + Math.floor((P.ver || 0) / 40) + ':' + S.gen + ':' + Math.round(P.temp * 20)
  if (habCache.has(key)) return habCache.get(key)
  const { N } = topology(), out = []
  for (let f = 0; f < N; f++) if (suitable(S, P, f) > 0) out.push(f)
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  const r = out.slice(0, Math.max(max, 600))
  habCache.set(key, r)
  if (habCache.size > 400) habCache.delete(habCache.keys().next().value)
  return r
}
function capOf(S, P, G) {
  const c0 = (P.cap ||= {})[S.id]
  if (c0 && G && G.year - c0.year < 4 && c0.gen === S.gen) return c0.v
  const v = capCalc(S, P)
  P.cap[S.id] = { v, year: G?.year || 0, gen: S.gen }
  return v
}
function capCalc(S, P) {
  const { N } = topology()
  let c = 0
  for (let f = 0; f < N; f += 2) c += suitable(S, P, f)
  c *= 2
  return c * 1.4 / Math.pow(S.size, 1.3)
}
export function makeSpecies(G, base, over = {}) {
  const B = PRESETS[base] || PRESETS.microbe
  // (the id always comes last, so copying another species never steals its id)
  const S = { name: over.name || B.name, base, body: B.body, color: B.color, size: B.size, habitat: B.habitat, diet: B.diet, smart: B.smart, cold: B.cold, heat: B.heat, fierce: B.fierce, parts: [...B.parts], gen: 1, parent: null, born: G.year, ...over, id: nid('s') }
  G.species[S.id] = S
  if (!G.found[S.id]) { G.found[S.id] = true; G.science += 3 }
  if (Object.keys(G.found).length >= 10) research(G, 'species10')
  return S
}
export const presetSpecies = (G, base) => Object.values(G.species).find(s => s.base === base && s.preset) || makeSpecies(G, base, { preset: true })
export function addLife(G, P, S, f, n = 10) {
  if (!suitable(S, P, f)) { const ok = homeCells(S, P).length; if (!ok) return { ok: false, why: 'nowhere' } }
  P.pops[S.id] = (P.pops[S.id] || 0) + n
  research(G, 'life')
  if (G.planets.filter(p => Object.values(p.pops).some(x => x > 1)).length >= 3) research(G, 'worlds3')
  emit(G, { type: 'life', planet: P.id, f, species: S.id })
  return { ok: true }
}
function lifeStep(G, P, dt) {
  let ids = Object.keys(P.pops)
  if (ids.length > 14) { ids.sort((a, b) => P.pops[a] - P.pops[b]); for (const id of ids.slice(0, ids.length - 14)) delete P.pops[id]; ids = Object.keys(P.pops) }
  const prey = ids.filter(id => G.species[id] && G.species[id].diet !== 'meat')
  const preyMass = prey.reduce((a, id) => a + P.pops[id] * G.species[id].size, 0)
  for (const id of ids) {
    const S = G.species[id]
    if (!S) { delete P.pops[id]; continue }
    let pop = P.pops[id]
    if (S.civ && Object.values(G.civs).some(c => c.species === id && c.planet === P.id)) continue
    const cap = S.diet === 'meat' ? Math.min(capOf(S, P, G) , preyMass * 0.12) : capOf(S, P, G)
    const r = 0.25 / Math.max(0.3, S.size)
    if (cap < 1) pop -= dt * 0.25 * pop
    else pop += dt * r * pop * (1 - pop / cap)
    // hunters eat
    if (S.diet === 'meat' && pop > 1 && prey.length) { const eat = dt * pop * 0.03 * (0.5 + S.fierce); for (const q of prey) P.pops[q] = Math.max(0, P.pops[q] - eat * (P.pops[q] / (preyMass / G.species[q].size || 1))) }
    P.pops[id] = pop
    if (pop < 0.5) { delete P.pops[id]; say(G, `💀 The ${S.name} died out on ${P.name}.`, 'bad', P.id); continue }
    // evolution
    // a species changes about once every 50–100 years (faster when there are lots of them)
    P.evo[id] = (P.evo[id] || 0) + dt * (1 + Math.min(1, pop / 100))
    if (P.evo[id] > 100 && pop > 6) { P.evo[id] = 0; evolve(G, P, S) }
  }
}
// species change to fit their planet
function evolve(G, P, S) {
  const home = homeCells(S, P)
  const { N } = topology()
  let T = 0, water = 0, n = 0
  for (const f of home.slice(0, 200)) { T += tempAt(P, f); n++ }
  for (let f = 0; f < N; f += 3) if (MATS[P.mat[f]].water) water++
  T = n ? T / n : 0.5; water = water / (N / 3)
  const hunted = Object.keys(P.pops).some(id => G.species[id] && G.species[id].diet === 'meat' && G.species[id].fierce > S.fierce && id !== S.id)
  const N2 = { ...S, parts: [...S.parts] }
  const changes = []
  const lerpCol = (a, b, k) => { const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255; return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k) }
  if (S.body === 'microbe') { N2.body = water > 0.5 ? 'fish' : 'blob'; N2.size = 0.6; N2.parts = water > 0.5 ? ['fins'] : []; changes.push(water > 0.5 ? 'grew fins and became fish' : 'became blobs') }
  else if (S.body === 'fish' && water < 0.75 && Math.random() < 0.6) { N2.body = 'quad'; N2.habitat = 'any'; N2.parts = N2.parts.filter(p => p !== 'fins').concat(['tail']); changes.push('crawled out of the sea on four legs') }
  if (T < 0.32 && S.cold < 0.85) { N2.cold = Math.min(1, S.cold + 0.25); if (!N2.parts.includes('fur')) N2.parts.push('fur'); N2.color = lerpCol(S.color, 0xffffff, 0.4); changes.push('grew thick fur for the cold') }
  if (T > 0.66 && S.heat < 0.85) { N2.heat = Math.min(1, S.heat + 0.25); N2.color = lerpCol(S.color, 0xff6a2a, 0.35); changes.push('got used to the heat') }
  if (hunted && Math.random() < 0.6) { const p = pick(['spikes', 'shell', 'horns']); if (!N2.parts.includes(p)) { N2.parts.push(p); N2.fierce = Math.min(1, S.fierce + 0.15); changes.push(`grew ${p} to protect themselves`) } }
  if (!hunted && Math.random() < 0.35 && S.size < 3.5) { N2.size = +(S.size * 1.25).toFixed(2); changes.push('got bigger') }
  if (Math.random() < 0.15) { const p = pick(['glow', 'eyes3', 'antenna', 'wings', 'tail']); if (!N2.parts.includes(p) && N2.parts.length < 5) { N2.parts.push(p); changes.push(`grew ${({ glow: 'a glow', eyes3: 'a third eye', antenna: 'antennae', wings: 'wings', tail: 'a tail' })[p]}`); if (p === 'wings' && S.body !== 'fish') N2.habitat = 'any' } }
  const brainy = ['biped', 'fairy', 'robot'].includes(S.body) || S.base === 'alien' || S.base === 'people'
  // brains grow slowly; only two-legged, flying-folk, robots and aliens get really smart
  N2.smart = clamp(S.smart + (brainy ? rnd(0.01, 0.04) : rnd(0, 0.012)), 0, brainy || S.body === 'biped' ? 1 : 0.55)
  if (S.body === 'quad' && N2.smart > 0.35 && Math.random() < 0.3) { N2.body = 'biped'; changes.push('started walking on two legs') }
  const wasDumb = S.smart < 0.7, nowSmart = N2.smart >= 0.7
  const newBody = N2.body !== S.body
  // small changes happen to the species itself; big ones split off a new species
  if (changes.length < 2 && !newBody && !(wasDumb && nowSmart)) { Object.assign(S, N2); S.gen++; if (changes.length && Math.random() < 0.5) say(G, `🧬 The ${S.name} on ${P.name} ${changes[0]}.`, 'info', P.id); return }
  // a brand-new species branches off
  const NS = makeSpecies(G, S.base, { ...N2, name: speciesName(), gen: S.gen + 1, parent: S.id, born: G.year, preset: false, civ: false })
  const pop = P.pops[S.id]
  P.pops[S.id] = pop * 0.4; P.pops[NS.id] = pop * 0.6
  G.stats.evolved++
  research(G, 'evolve')
  emit(G, { type: 'evolve', planet: P.id, species: NS.id })
  say(G, `🧬 On ${P.name}, some ${S.name} ${changes.join(', ') || 'got smarter'}. They're a new species now: the ${NS.name}!`, 'good', P.id)
  if (nowSmart) awaken(G, P, NS)
}
function awaken(G, P, S) {
  if (Object.values(G.civs).some(c => c.species === S.id && c.planet === P.id)) return
  const home = homeCells(S, P).filter(f => MATS[P.mat[f]].land)
  if (!home.length) return
  S.civ = true
  // a people that grows up on another god's world belongs to that god (and doesn't pray to you)
  const C = { id: nid('c'), name: pick(CIV_NAMES), species: S.id, planet: P.id, owner: P.owner && P.owner !== 'you' ? P.owner : 'you', age: 0, tech: 0, mood: 0.7, talkT: 20 + Math.random() * 20, war: null, color: S.color, born: G.year }
  G.civs[C.id] = C
  P.towns.push({ id: nid('t'), f: home[0], civ: C.id, pop: Math.max(5, P.pops[S.id] || 5), hp: 1 })
  P.pops[S.id] = Math.max(5, P.pops[S.id] || 5)
  research(G, 'smart')
  emit(G, { type: 'civ', planet: P.id, civ: C.id })
  say(G, `💡 The ${S.name} on ${P.name} have become SMART! They call themselves ${C.name} and built their first village. ${pick(TALK.hello)}`, 'good', P.id)
}
// tiny people and other smart starters make a civilization right away when you drop them
export function maybeAwaken(G, P, S) { if (S.smart >= 0.6) { S.smart = Math.max(S.smart, 0.7); awaken(G, P, S) } }

// ── civilizations ──
function civStep(G, P, dt) {
  for (const C of Object.values(G.civs)) {
    if (C.planet !== P.id) continue
    const towns = P.towns.filter(t => t.civ === C.id)
    if (!towns.length) { delete G.civs[C.id]; say(G, `🏚️ ${C.name} on ${P.name} is gone.`, 'bad', P.id); continue }
    const S = G.species[C.species]
    const capT = 20 + C.age * 18
    for (const t of towns) {
      const M = MATS[P.mat[t.f]]
      if (M.deadly || M.water) { t.pop -= dt * 3; if (Math.random() < dt * 0.2) say(G, `🔥 A town of ${C.name} is being destroyed!`, 'bad', P.id) }
      if (!S || !suitable(S, P, t.f)) t.pop -= dt * 0.5
      else t.pop += dt * 0.08 * t.pop * (1 - t.pop / capT)
      // farming
      if (C.age >= 1 && Math.random() < dt * 0.3) { const near = around(t.f, 2).filter(f => MATS[P.mat[f]].id === 'grass'); if (near.length) { P.mat[pick(near)] = MID('farm'); P.dirty = true } }
    }
    P.towns = P.towns.filter(t => t.pop > 0.6 || t.civ !== C.id)
    const total = towns.reduce((a, t) => a + t.pop, 0)
    if (S) P.pops[S.id] = total
    // inventing
    // inventing takes a few hundred years from the Stone Age to rockets
    C.tech += dt * (0.15 + towns.length * 0.08) * (C.mood > 0.3 ? 1 : 0.4) * (C.war ? 0.6 : 1)
    const next = AGES[C.age + 1]
    if (next && C.tech >= next.tech) {
      C.age++
      G.science += 10 + C.age * 5
      say(G, `${next.emoji} ${C.name} reached the ${next.name}! They invented ${next.invents}. "${pick(TALK.invent).replace('{x}', next.invents)}"`, 'good', P.id)
      emit(G, { type: 'age', planet: P.id, civ: C.id })
      if (C.age >= 2) research(G, 'castle')
      if (C.age >= 5) research(G, 'space')
    }
    // exploring: new towns
    const big = towns.find(t => t.pop > capT * 0.75)
    if (big && towns.length < 12 && P.towns.length < 40 && Math.random() < dt * 0.15) {
      const reach = C.age >= 2 ? 9 : 4
      const spots = around(big.f, reach).filter(f => S && suitable(S, P, f) && MATS[P.mat[f]].land && !P.towns.some(t => around(t.f, 1).includes(f)))
      if (spots.length) { const f = pick(spots); P.towns.push({ id: nid('t'), f, civ: C.id, pop: big.pop * 0.3, hp: 1 }); big.pop *= 0.7; if (Math.random() < 0.4) say(G, `🧭 Explorers from ${C.name} founded a new town.`, 'info', P.id) }
    }
    // arguing: big civs split, neighbours fight
    const civsHere = Object.values(G.civs).filter(o => o.planet === P.id).length
    if (towns.length >= 8 && civsHere < 4 && Math.random() < dt * 0.004) {
      const R = { ...C, id: nid('c'), name: pick(CIV_NAMES.filter(n => !Object.values(G.civs).some(o => o.name === n))) || `the ${C.name.replace(/^the /, '')} Rebels`, mood: 0.5, war: null, talkT: 30, born: G.year }
      G.civs[R.id] = R
      towns.slice(Math.ceil(towns.length / 2)).forEach(t => { t.civ = R.id })
      say(G, `😤 Some towns of ${C.name} got into a big argument and split off as ${R.name}!`, 'bad', P.id)
    }
    const rivals = Object.values(G.civs).filter(o => o.planet === P.id && o.id !== C.id)
    if (!C.war && rivals.length && Math.random() < dt * 0.012 * (0.5 + (S?.fierce || 0.3))) {
      const R = pick(rivals); C.war = { with: R.id, t: rnd(25, 55) }; R.war = { with: C.id, t: C.war.t }
      say(G, `⚔️ War! ${C.name} and ${R.name} are fighting. "${pick(TALK.war).replace('{a}', R.name)}"`, 'bad', P.id)
      emit(G, { type: 'war', planet: P.id })
    }
    if (C.war) {
      C.war.t -= dt
      const foe = G.civs[C.war.with]
      if (!foe) C.war = null
      else {
        for (const t of towns) t.pop -= dt * 0.4
        if (Math.random() < dt * 0.4) { const t = pick(towns); const n = around(t.f, 2); const f = pick(n); if (['forest', 'grass', 'farm'].includes(MATS[P.mat[f]].id)) { P.mat[f] = MID('fire'); P.dirty = true } }
        if (C.war.t <= 0) { C.war = null; if (foe.war?.with === C.id) foe.war = null; C.mood = Math.min(1, C.mood + 0.1); say(G, `🕊️ ${C.name} and ${foe.name} made peace.`, 'good', P.id) }
      }
    }
    C.mood = clamp(C.mood + dt * 0.004)
    // talking to you
    C.talkT -= dt
    if (C.talkT <= 0) { C.talkT = rnd(35, 75); if (!C.owner || C.owner === 'you') talk(G, P, C, towns) }
    // space age: rockets to other worlds
    if (C.age >= 5) {
      C.launchT = (C.launchT || 30) - dt
      if (C.launchT <= 0) {
        C.launchT = rnd(50, 90)
        const targets = G.planets.filter(p => p.id !== P.id && S && homeCells(S, p).some(f => MATS[p.mat[f]].land))
        if (targets.length) { const to = pick(targets); G.rockets.push({ id: nid('r'), from: P.id, to: to.id, civ: C.id, t: 0, dur: 6 }); say(G, `🚀 ${C.name} launched a rocket toward ${to.name}!`, 'good', P.id) }
        else if ((!C.owner || C.owner === 'you') && !G.quests.some(q => q.type === 'world')) addQuest(G, P, C, towns[0], 'world', '🚀 "Great Scientist, we can fly to the stars now, but there\'s nowhere to go! Please make us a new world with land."')
      }
    }
  }
}
function talk(G, P, C, towns) {
  const t = pick(towns)
  if (!t) return
  const nearCells = around(t.f, 2)
  const desert = nearCells.filter(f => MATS[P.mat[f]].id === 'desert').length
  const fire = nearCells.filter(f => MATS[P.mat[f]].id === 'fire').length
  const T = tempAt(P, t.f)
  const giant = Object.keys(P.pops).map(id => G.species[id]).find(s => s && s.size >= 2.5 && s.fierce >= 0.5 && P.pops[s.id] > 1)
  if (G.quests.filter(q => q.civ === C.id).length >= 2) { say(G, `💬 ${C.name}: "${pick(TALK.happy)}"`, 'talk', P.id); return }
  if (fire) addQuest(G, P, C, t, 'fire', '🔥 "Our forests are burning! Please make it rain!"')
  else if (desert >= 3) addQuest(G, P, C, t, 'rain', '🏜️ "Our land is so dry. Please send rain, Great Scientist!"')
  else if (giant) addQuest(G, P, C, t, 'monster', `👹 "A giant ${giant.name} is stomping our towns! Shrink it, please!"`, giant.id)
  else if (T < 0.25) addQuest(G, P, C, t, 'warm', '🥶 "It is SO cold here. Please make it warmer!"')
  else if (T > 0.75) addQuest(G, P, C, t, 'cool', '🥵 "It is too hot! Please send us snow!"')
  else if (Math.random() < 0.4) addQuest(G, P, C, t, 'gift', '⚡ "Show us your power! Strike lightning on a mountain near our town!"')
  else say(G, `💬 ${C.name}: "${pick(C.mood > 0.5 ? TALK.happy : TALK.scared)}"`, 'talk', P.id)
}
function addQuest(G, P, C, t, type, text, extra) {
  if (G.quests.length >= 5) { say(G, `💬 ${C.name}: "${pick(TALK.happy)}"`, 'talk', P.id); return }
  G.quests.push({ id: nid('q'), civ: C.id, planet: P.id, f: t?.f ?? 0, type, text, extra, t: 120 })
  say(G, `🙏 ${C.name} asks for your help: ${text}`, 'ask', P.id)
  emit(G, { type: 'ask', planet: P.id })
}
// did you help them?
function questStep(G, dt) {
  for (const q of [...G.quests]) {
    q.t -= dt
    const P = planetById(G, q.planet), C = G.civs[q.civ]
    if (!P || !C) { G.quests = G.quests.filter(x => x !== q); continue }
    const near = around(q.f, 3)
    const recent = (k) => (P.used || []).some(u => u.k === k && near.includes(u.f) && G.year - u.year < 20)
    let done = false
    if (q.type === 'fire') done = !near.some(f => MATS[P.mat[f]].id === 'fire') && recent('rain')
    if (q.type === 'rain') done = recent('rain')
    if (q.type === 'warm') done = recent('heat')
    if (q.type === 'cool') done = recent('snow')
    if (q.type === 'monster') done = !G.species[q.extra] || G.species[q.extra].size < 2 || !(P.pops[q.extra] > 1)
    if (q.type === 'gift') done = (P.used || []).some(u => u.k === 'lightning' && around(q.f, 4).includes(u.f) && !around(q.f, 1).includes(u.f) && G.year - u.year < 20)
    if (q.type === 'world') done = G.planets.length > (q.planets ??= G.planets.length)
    if (done) {
      G.quests = G.quests.filter(x => x !== q)
      C.mood = Math.min(1, C.mood + 0.3); G.science += 15
      research(G, 'talk')
      say(G, `🎉 ${C.name}: "Thank you, Great Scientist! We will tell stories about you forever!" +15 science`, 'good', P.id)
      emit(G, { type: 'thanks', planet: P.id, f: q.f })
    } else if (q.t <= 0) { G.quests = G.quests.filter(x => x !== q); C.mood = Math.max(0, C.mood - 0.15); say(G, `😞 ${C.name} gave up waiting for your help.`, 'bad', P.id) }
  }
}
function rocketStep(G, dt) {
  for (const r of [...G.rockets]) {
    r.t += dt
    if (r.t < r.dur) continue
    G.rockets = G.rockets.filter(x => x !== r)
    const to = planetById(G, r.to), C = G.civs[r.civ]
    if (!to || !C) continue
    if (r.invade) { invadeLand(G, to, C); continue }
    const S = G.species[C.species]
    const spots = S ? homeCells(S, to).filter(f => MATS[to.mat[f]].land) : []
    if (!spots.length) continue
    // a planet only has room for so many towns and peoples
    if (to.towns.length >= 40) { say(G, `🚀 The rocket from ${C.name} found ${to.name} too crowded and flew home.`, 'info', to.id); continue }
    let NC = Object.values(G.civs).find(c => c.planet === to.id && c.species === C.species)
    if (!NC) {
      if (Object.values(G.civs).filter(c => c.planet === to.id).length >= 6) continue
      NC = { ...C, id: nid('c'), name: `New ${C.name.replace(/^the /, '')}`, planet: to.id, war: null, talkT: 40, launchT: 80, born: G.year }
      G.civs[NC.id] = NC
    }
    to.towns.push({ id: nid('t'), f: spots[0], civ: NC.id, pop: 8, hp: 1 })
    to.pops[S.id] = (to.pops[S.id] || 0) + 8
    research(G, 'colony')
    if (G.planets.filter(p => Object.values(p.pops).some(x => x > 1)).length >= 3) research(G, 'worlds3')
    say(G, `🛸 The rocket from ${C.name} landed on ${to.name}! They started a colony: ${NC.name}.`, 'good', to.id)
  }
}
// the invasion fleet lands: it beats up a town and might take it over
function invadeLand(G, to, C) {
  const enemy = to.towns.filter(t => G.civs[t.civ]?.species !== C.species)
  if (!enemy.length) { say(G, `🚀 The invasion from ${C.name} found nobody to fight on ${to.name}.`, 'god'); return }
  const t = pick(enemy)
  t.pop *= 0.4
  let mineHere = Object.values(G.civs).find(c => c.planet === to.id && c.species === C.species)
  if (t.pop < 6 || Math.random() < 0.4) {
    if (!mineHere) { if (Object.values(G.civs).filter(c => c.planet === to.id).length >= 6) { say(G, `💥 ${C.name}'s invasion smashed a town on ${to.name}!`, 'god'); return } mineHere = { ...C, id: nid('c'), name: `${C.name.replace(/^the /, '')} Outpost`, planet: to.id, war: null, talkT: 60, launchT: 120, born: G.year }; G.civs[mineHere.id] = mineHere }
    t.civ = mineHere.id; t.pop = Math.max(t.pop, 6)
    to.pops[C.species] = (to.pops[C.species] || 0) + 6
    say(G, `🚩 ${C.name} captured a town on ${to.name}!`, 'god')
  } else say(G, `💥 ${C.name}'s invasion smashed a town on ${to.name}!`, 'god')
  emit(G, { type: 'invaded', planet: to.id, f: t.f })
}
// ── time passes ──
export function step(G, dtReal) {
  // god battles always run at normal speed (about 100 seconds), even if you fast-forward
  const years = dtReal * (G.battle ? Math.min(G.speed, 1) : G.speed) * 2
  if (years <= 0) return
  G.year += years
  for (const P of G.planets) {
    terrain(G, P, Math.min(4000, Math.round(160 * years) + 20))
    if (P.dirty) { P.ver = (P.ver || 0) + 1; P.dirty = false; P.redraw = true }
    lifeStep(G, P, years)
    civStep(G, P, years)
    if (P.tornado) { P.tornado.t -= years; if (P.tornado.t <= 0) P.tornado = null }
    if (P.used) P.used = P.used.filter(u => G.year - u.year < 30)
  }
  questStep(G, years)
  rocketStep(G, years)
  ensureGods(G)
  godStep(G, years)
  if (G.battle) battleStep(G, years)
}

// ── your powers ──
const mark = (G, P, k, f) => { (P.used ||= []).push({ k, f, year: G.year }) }
const ring = (P, f, r, fn) => { for (const c of around(f, r)) fn(c) }
export function usePower(G, P, power, f, opt = {}) {
  const set = (c, id) => { P.mat[c] = MID(id); P.dirty = true }
  const id = (c) => MATS[P.mat[c]].id
  const hurt = (r, k) => { for (const t of P.towns) if (around(f, r).includes(t.f)) { t.pop *= k; const C = G.civs[t.civ]; if (C) C.mood = Math.max(0, C.mood - 0.08) } }
  if (!opt.quiet) mark(G, P, power, f)
  emit(G, { type: 'power', power, planet: P.id, f })
  if (power === 'paint') ring(P, f, opt.size ?? 1, (c) => set(c, opt.mat))
  else if (power === 'rain') { let greened = 0; ring(P, f, 3, (c) => { P.wet[c] = 255; const m = id(c); if (m === 'fire') set(c, 'ash'); else if (m === 'desert' && Math.random() < 0.5) { set(c, 'grass'); greened++ } else if (m === 'grass' && Math.random() < 0.15) set(c, 'forest'); else if (m === 'lava' && Math.random() < 0.4) set(c, 'rock') }); P.temp = clamp(P.temp - 0.003, -1, 1); if (greened && !opt.quiet) research(G, 'rain') }
  else if (power === 'snow') { ring(P, f, 3, (c) => { const m = id(c); if (['grass', 'forest', 'desert', 'rock', 'farm'].includes(m) && Math.random() < 0.6) set(c, 'snow'); else if ((m === 'ocean' || m === 'shallow') && Math.random() < 0.4) set(c, 'ice'); else if (m === 'lava' || m === 'fire') set(c, 'rock') }); P.temp = clamp(P.temp - 0.015, -1, 1) }
  else if (power === 'heat') { ring(P, f, 3, (c) => { const m = id(c); if (m === 'ice') set(c, 'ocean'); else if (m === 'snow') set(c, 'grass'); else if (m === 'grass' && Math.random() < 0.3) set(c, 'desert'); P.wet[c] = Math.max(0, P.wet[c] - 80) }); P.temp = clamp(P.temp + 0.015, -1, 1) }
  else if (power === 'lightning') {
    const m = id(f)
    if (['forest', 'jungle', 'grass', 'farm', 'mushroom'].includes(m)) set(f, 'fire')
    else if (m === 'sand' || m === 'desert') { set(f, 'glass'); discover(G, 'glass') }
    else if (MATS[P.mat[f]].water && Math.random() < 0.7) {
      // the spark of life!
      const S = makeSpecies(G, 'microbe', { name: speciesName(), color: new Array(3).fill(0).reduce((a) => (a << 8) | Math.floor(120 + Math.random() * 135), 0) })
      P.pops[S.id] = 6; research(G, 'life')
      say(G, `⚡🦠 The lightning hit the ocean of ${P.name}... and something WIGGLED. Life! You made the ${S.name}.`, 'good', P.id)
      emit(G, { type: 'spark', planet: P.id, f })
    }
    for (const k of Object.keys(P.pops)) if (G.species[k] && suitable(G.species[k], P, f)) P.pops[k] = Math.max(0, P.pops[k] - 0.5)
    hurt(0, 0.7)
  } else if (power === 'meteor') {
    ring(P, f, 3, (c) => set(c, around(f, 1).includes(c) ? 'lava' : 'rock'))
    for (const c of around(f, 4)) if (!around(f, 3).includes(c) && MATS[P.mat[c]].land) set(c, 'mountain')
    for (const k of Object.keys(P.pops)) P.pops[k] *= 0.75
    hurt(4, 0.1)
    if (!opt.quiet) research(G, 'disaster')
    if (Math.random() < 0.3) { const S = makeSpecies(G, 'microbe', { name: 'Space spore ' + speciesName(), color: 0xd8ff3a, cold: 0.7, heat: 0.8 }); P.pops[S.id] = 5; say(G, `☄️🦠 Something alive was hiding inside the meteor! The ${S.name} are spreading.`, 'good', P.id) }
  } else if (power === 'quake') { ring(P, f, 5, (c) => { if (MATS[P.mat[c]].land && Math.random() < 0.35) set(c, 'mountain') }); hurt(5, 0.7); if (!opt.quiet) research(G, 'disaster') }
  else if (power === 'volcano') { set(f, 'lava'); ring(P, f, 1, (c) => { if (c !== f) set(c, 'mountain') }); P.volcanoes.push(f); hurt(2, 0.6); if (!opt.quiet) research(G, 'disaster') }
  else if (power === 'tornado') { P.tornado = { f, t: 12 }; if (!opt.quiet) research(G, 'disaster') }
  else if (power === 'flood') { ring(P, f, 4, (c) => { const M = MATS[P.mat[c]]; if (M.land && M.h <= 1.1 && M.id !== 'mountain') set(c, Math.random() < 0.5 ? 'shallow' : 'ocean') }); hurt(4, 0.5); if (!opt.quiet) research(G, 'disaster') }
  if (P.dirty) { P.ver = (P.ver || 0) + 1; P.dirty = false; P.redraw = true }
  if (mine(P) && !opt.quiet && landCount(P) >= 30) research(G, 'land')
  return { ok: true }
}
export function resize(G, S, grow) {
  S.size = +(clamp(S.size * (grow ? 1.6 : 1 / 1.6), 0.2, 6)).toFixed(2)
  if (grow && S.size >= 2.5) { S.fierce = Math.min(1, S.fierce + 0.15); research(G, 'giant') }
  emit(G, { type: 'resize', species: S.id })
}

// ── the mix lab ──
export function discover(G, matId) { if (!G.found['m:' + matId]) { G.found['m:' + matId] = true; G.science += 5; say(G, `🧪 You discovered a new kind of land: ${MAT[matId].name}!`, 'good') } }
export function mixLand(G, a, b) {
  const r = LAND_MIX[`${a}+${b}`] || LAND_MIX[`${b}+${a}`]
  research(G, 'mixland')
  if (r) { discover(G, r); return r }
  // anything else: a brand-new muddle of the two
  const key = [a, b].sort().join('+')
  let bl = G.blends.find(x => x.key === key)
  if (!bl) { const A = MAT[a], B = MAT[b]; bl = { key, id: 'blend_' + key.replace('+', '_'), name: `${A.name.split(' ')[0]}-${B.name.split(' ')[0].toLowerCase()}`, color: mixColor(A.color, B.color), h: (A.h + B.h) / 2, land: A.land || B.land, water: !A.land && !B.land, plant: ((A.plant || 0) + (B.plant || 0)) / 2, weird: true }; G.blends.push(bl); registerBlend(bl) }
  discover(G, bl.id)
  return bl.id
}
export function registerBlend(bl) { if (MAT[bl.id]) return; const m = { ...bl, mix: true }; MATS.push(m); MAT[bl.id] = { ...m, i: MATS.length - 1 } }
const mixColor = (a, b) => { const r = ((a >> 16) + (b >> 16)) >> 1, g = (((a >> 8) & 255) + ((b >> 8) & 255)) >> 1, bl = ((a & 255) + (b & 255)) >> 1; return (r << 16) | (g << 8) | bl }
export function mixSpecies(G, A, B) {
  const half = (s, end) => (end ? s.slice(Math.floor(s.length / 2)) : s.slice(0, Math.ceil(s.length / 2)))
  const S = makeSpecies(G, A.base, {
    name: (half(A.name) + half(B.name, true)).replace(/\s/g, ''), body: Math.random() < 0.5 ? A.body : B.body, color: mixColor(A.color, B.color),
    size: +((A.size + B.size) / 2).toFixed(2), habitat: A.habitat === B.habitat ? A.habitat : 'any', diet: A.diet === 'meat' || B.diet === 'meat' ? 'meat' : A.diet,
    smart: clamp((A.smart + B.smart) / 2 + 0.05), cold: Math.max(A.cold, B.cold), heat: Math.max(A.heat, B.heat), fierce: (A.fierce + B.fierce) / 2,
    parts: [...new Set([...A.parts, ...B.parts])].slice(0, 5), parent: A.id, invented: true, preset: false, civ: false,
  })
  research(G, 'invent')
  say(G, `🧪 You mixed ${A.name} and ${B.name} and made the ${S.name}!`, 'good')
  return S
}
export function mixSpeciesLand(G, A, m) {
  const o = { name: `${MAT[m].name.split(' ')[0]} ${A.name}`, parent: A.id, invented: true, preset: false, civ: false, parts: [...A.parts] }
  const add = (p) => { if (!o.parts.includes(p)) o.parts.push(p) }
  if (m === 'lava' || m === 'fire' || m === 'obsidian') { o.heat = 1; o.color = 0xff5a2a; add('spikes') }
  else if (m === 'ice' || m === 'snow') { o.cold = 1; o.color = 0xe8f4ff; add('fur') }
  else if (m === 'crystal' || m === 'glowforest' || m === 'gold') { add('glow'); o.color = MAT[m].color; o.smart = clamp(A.smart + 0.15) }
  else if (m === 'slime' || m === 'jelly') { o.body = 'blob'; o.color = MAT[m].color }
  else if (m === 'ocean' || m === 'shallow') { add('fins'); o.habitat = 'any' }
  else if (m === 'mountain' || m === 'rock') { o.size = +(A.size * 1.5).toFixed(2); add('shell'); o.diet = 'rocks' }
  else if (m === 'candy' || m === 'chocolate') { o.color = 0xff8ad8; o.fierce = 0 }
  else if (m === 'cloudland') { add('wings'); o.habitat = 'any'; o.color = 0xffffff }
  else { o.color = mixColor(A.color, MAT[m].color) }
  const S = makeSpecies(G, A.base, { ...A, ...o })
  research(G, 'invent')
  say(G, `🧪 You mixed ${A.name} with ${MAT[m].name.toLowerCase()} and made the ${S.name}!`, 'good')
  return S
}
export function inventSpecies(G, o) { const S = makeSpecies(G, o.base || 'animal', { ...o, invented: true, preset: false, civ: false }); research(G, 'invent'); say(G, `🧪 You invented the ${S.name}!`, 'good'); return S }
export function unlockPreset(G, k) { if (G.unlocked[k]) return true; if (G.science < PRESETS[k].cost) return false; G.science -= PRESETS[k].cost; G.unlocked[k] = true; return true }

// ── commands: every action from either player goes through here ──
// owner = 'you' for the host (and for a friend in "two gods, one world"), 'p2' for a friend's own worlds in an online battle
export function applyCmd(G, c, owner = 'you') {
  const P = c.planet && planetById(G, c.planet)
  const side = owner === 'p2' ? 'god' : 'you'
  if (c.t === 'power') { if (!P || !canEdit(P, owner)) return { ok: false, why: 'notyours' }; return usePower(G, P, c.power, c.f, c.opt || {}) }
  if (c.t === 'life') {
    if (!P || !canEdit(P, owner)) return { ok: false, why: 'notyours' }
    const S = c.key.startsWith('p:') ? presetSpecies(G, c.key.slice(2)) : G.species[c.key]
    if (!S) return { ok: false }
    const r = addLife(G, P, S, c.f, 10); if (r.ok) maybeAwaken(G, P, S); return { ...r, name: S.name }
  }
  if (c.t === 'resize') { const S = G.species[c.species]; if (!S) return { ok: false }; resize(G, S, c.grow); return { ok: true, name: S.name, size: S.size } }
  if (c.t === 'planet') {
    if (owner === 'p2') { if (G.planets.filter(p => p.owner === 'p2').length >= 3) return { ok: false, why: 'full' }; const r = addPlanet(G, c.type, true, 'p2'); r.planet.name = `${G.p2?.name || 'Player 2'}'s ${PLANET_TYPES[c.type].name.split(' ')[0]} World`; return r }
    return addPlanet(G, c.type)
  }
  if (c.t === 'unlock') return { ok: unlockPreset(G, c.key) }
  if (c.t === 'mix') {
    if (c.kind === 'ss') return { ok: true, species: mixSpecies(G, G.species[c.a], G.species[c.b]).id }
    if (c.kind === 'sm') return { ok: true, species: mixSpeciesLand(G, G.species[c.a], c.b).id }
    if (c.kind === 'mm') return { ok: true, mat: mixLand(G, c.a, c.b) }
    if (c.kind === 'invent') return { ok: true, species: inventSpecies(G, c.o).id }
  }
  if (c.t === 'battle') return battleAct(G, side, c.act, c.f)
  if (c.t === 'fight') { if (G.battle) return { ok: false }; const mineP = myPlanets(G).reduce((a, p) => (glory(G, p) > glory(G, a) ? p : a), myPlanets(G)[0]); return startBattle(G, 'p2', mineP.id) }
  if (c.t === 'speed') { G.speed = c.s; return { ok: true } }
  return { ok: false }
}
// a friend leaves: their worlds and any battle with them go away
export function dropP2(G) {
  if (G.battle?.god === 'p2') G.battle = null
  G.planets = G.planets.filter(p => p.owner !== 'p2')
  for (const [id, c] of Object.entries(G.civs)) if (!G.planets.some(p => p.id === c.planet)) delete G.civs[id]
  G.p2 = null
}

// ── saving ──
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s) }
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
export function serialize(G, net) { return JSON.stringify({ ...G, events: net ? G.events : [], planets: G.planets.map(p => ({ ...p, mat: b64(p.mat), wet: b64(p.wet), dirty: false, redraw: false })) }) }
export function deserialize(txt) {
  const o = JSON.parse(txt)
  if (!o || o.v !== 1) return null
  for (const bl of o.blends || []) registerBlend(bl)
  o.planets = o.planets.map(p => ({ ...p, mat: unb64(p.mat), wet: unb64(p.wet), redraw: true }))
  if (!o.events) o.events = []
  return o
}
export const speciesOn = (G, P) => Object.keys(P.pops).filter(id => G.species[id] && P.pops[id] >= 1).map(id => G.species[id])
export const lifeCount = (P) => Object.values(P.pops).reduce((a, n) => a + n, 0)
export { center }
