// ── Glow Bug Galaxy: little-monster card battles ─────────────────────────
// Pure rules, no screen. The wizards don't fight: each wizard puts little
// monsters onto their 4 spots. At the end of your turn, every one of your
// monsters attacks the monster in the spot across from it (which hits back).
// If that spot is empty, or your monster flies (over a monster that doesn't), it bonks the other wizard!
// The same seed + the same choices always give the same battle, so two players
// online can each run it and just send each other what they played.
import { CARDS } from './data.js'

export const LANES = 4
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// spec: { name, hp, deck, ai, mods: { mana, hand, dmgMul, star, fireBonus, iceDiscount, fishHeal, pet, blockBonus, healBonus, startBlock } }
export function createBattle({ seed = 1, a, b, first = 'a' }) {
  const R = rng(seed)
  const mk = (s, side) => ({ side, name: s.name, hp: s.hp, maxHp: s.maxHp || s.hp, block: s.mods?.startBlock || 0, mana: 0, turns: 0, deck: shuffle(s.deck.slice(), R), hand: [], discard: [], board: Array(LANES).fill(null), ai: !!s.ai, mods: s.mods || {}, st: { burn: 0, poison: 0, sticky: 0, scatter: 0, glowup: 0 }, summoned: 0 })
  const B = { R, turn: first, n: 0, over: false, winner: null, log: [], uid: 0, f: { a: mk(a, 'a'), b: mk(b, 'b') } }
  if (B.f.b.mods.pet === 'dragon') B.f.a.st.burn = 2
  if (B.f.a.mods.pet === 'dragon') B.f.b.st.burn = 2
  startTurn(B, first)
  return B
}
function shuffle(arr, R) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]] } return arr }
export const other = (side) => side === 'a' ? 'b' : 'a'
const say = (B, side, text) => { B.log.push({ side, text }); if (B.log.length > 80) B.log.shift() }
export function cardCost(F, id) { let cost = CARDS[id].cost; if (id === 'freeze' && F.mods.iceDiscount) cost--; return Math.max(0, cost) }
export const boardFull = (F) => F.board.every(Boolean)
// can this card be played right now?
export const canPlay = (B, side, i) => { const F = B.f[side], id = F.hand[i]; return !B.over && B.turn === side && !!id && cardCost(F, id) <= F.mana }
const power = (m) => m.atk * 1.6 + m.hp

function draw(B, F, n) {
  for (let i = 0; i < n; i++) {
    if (!F.deck.length) { if (!F.discard.length) return; F.deck = shuffle(F.discard, B.R); F.discard = [] }
    F.hand.push(F.deck.pop())
  }
}
function startTurn(B, side) {
  const F = B.f[side]
  B.turn = side; B.n++; F.turns++
  if (B.over) return
  F.block = 0
  if (F.st.burn > 0) { F.st.burn--; hurtWizard(B, side, 2, '🔥 Burning'); if (B.over) return }
  if (F.st.poison > 0) { F.st.poison--; hurtWizard(B, side, 2, '🤢 Feeling sick'); if (B.over) return }
  // a long battle makes everyone SLEEPY, so every battle ends
  if (F.turns > 12) { hurtWizard(B, side, F.turns - 12, '😴 So sleepy'); if (B.over) return }
  if (F.mods.fishHeal) healWizard(F, 1)
  if (F.mods.pet === 'moth') healWizard(F, 2)
  for (const m of F.board) if (m?.kw.regen && m.hp < m.maxHp) m.hp++
  // glow (mana) grows each turn: 2, 3, 4, 5, then 6
  F.mana = Math.max(0, Math.min(6, 1 + F.turns) + (F.mods.mana || 0) + F.st.glowup - F.st.sticky); F.st.sticky = 0
  const want = (F.mods.hand || 5) + (F.turns === 1 && F.mods.pet === 'cat' ? 1 : 0) - F.st.scatter; F.st.scatter = 0
  draw(B, F, Math.max(2, want - F.hand.length))
}
function healWizard(F, n) { const before = F.hp; F.hp = Math.min(F.maxHp, F.hp + n); return F.hp - before }
function hurtWizard(B, side, n, why) {
  const F = B.f[side]
  n = Math.max(0, Math.round(n))
  const blocked = Math.min(F.block, n); F.block -= blocked; n -= blocked
  F.hp -= n; F.hitN = (F.hitN || 0) + 1
  say(B, side, `${why}: ${F.name} takes ${n}${blocked ? ` (${blocked} blocked)` : ''}`)
  if (F.hp <= 0) { F.hp = 0; B.over = true; B.winner = other(side); say(B, side, `💫 ${F.name} is out of glow!`) }
  return n
}
// hurt the little monster in `lane` on `side`; returns true if it was knocked out
function hurtMon(B, side, lane, n, why) {
  const F = B.f[side], m = F.board[lane]
  if (!m || n <= 0) return false
  if (m.dodge) { m.dodge = 0; say(B, side, `🌀 ${m.name} dodges${why ? ' the ' + why : ''}!`); return false }
  n = Math.max(0, n - (m.kw.shell ? 1 : 0))
  m.hp -= n; m.hitN++
  if (m.hp <= 0) { say(B, side, `💥 ${m.name} is knocked out!${why ? ` (${why})` : ''}`); F.board[lane] = null; F.discard.push(m.id); return true }
  return false
}
function makeMon(B, F, id) {
  const c = CARDS[id]
  let atk = c.atk, hp = c.hp
  if (F.mods.dmgMul) { atk = Math.round(atk * F.mods.dmgMul); hp = Math.max(1, Math.round(hp * (0.5 + F.mods.dmgMul / 2))) }
  if (F.mods.star) atk++
  if (c.fire && F.mods.fireBonus) atk += 2
  if (F.mods.blockBonus) hp += 1
  if (F.summoned === 0 && F.mods.pet === 'pup') atk += 3
  F.summoned++
  return { uid: ++B.uid, id, name: c.name, icon: c.icon, atk, hp, maxHp: hp, kw: c.kw || {}, dodge: c.kw?.dodge ? 1 : 0, frozen: 0, slip: 0, hitN: 0, fresh: true }
}
// the best empty spot: one facing an enemy monster (to block it), else the first empty one
export function bestLane(B, side) {
  const F = B.f[side], E = B.f[other(side)]
  const empty = F.board.map((m, i) => m ? -1 : i).filter(i => i >= 0)
  if (!empty.length) { let w = 0; F.board.forEach((m, i) => { if (power(m) < power(F.board[w])) w = i }); return w } // swap out the weakest
  return empty.slice().sort((x, y) => (E.board[y] ? E.board[y].atk + 1 : 0) - (E.board[x] ? E.board[x].atk + 1 : 0))[0]
}

// play the card at `index` in `side`'s hand onto spot `lane` (or the best spot). Returns true if it was played.
export function play(B, side, index, lane) {
  if (!canPlay(B, side, index)) return false
  const F = B.f[side], E = B.f[other(side)], id = F.hand[index], c = CARDS[id]
  if (lane == null || lane < 0 || lane >= LANES || (F.board[lane] && !boardFull(F))) lane = bestLane(B, side)
  F.mana -= cardCost(F, id)
  F.hand.splice(index, 1)
  const m = makeMon(B, F, id)
  const old = F.board[lane]
  if (old) { say(B, side, `👋 ${old.name} goes home for a nap.`); F.discard.push(old.id) }
  F.board[lane] = m
  say(B, side, `${c.icon} ${m.name} jumps onto ${F.name}'s side!`)
  const p = c.play || {}, front = E.board[lane], es = other(side)
  if (p.heal) { const h = healWizard(F, p.heal + (F.mods.healBonus || 0)); say(B, side, `💚 ${F.name} heals ${h}.`) }
  if (p.shield) F.block += p.shield
  if (p.burn) { E.st.burn = Math.max(E.st.burn, p.burn); say(B, side, `🔥 ${E.name} is burning!`) }
  if (p.poison) { E.st.poison += p.poison; say(B, side, `🤢 ${E.name} feels sick!`) }
  if (p.sticky) E.st.sticky += p.sticky
  if (p.scatter) E.st.scatter = 2
  if (p.glowup) { F.st.glowup++; say(B, side, `🌟 ${F.name} GLOWS UP! +1 glow every turn.`) }
  if (p.mana) F.mana += p.mana
  if (p.draw) draw(B, F, p.draw)
  if (p.boost) { let n = 0; for (const o of F.board) if (o && o !== m) { o.atk += p.boost; n++ } if (n) say(B, side, `${c.icon} Its friends get +${p.boost} ⚔️!`) }
  if (p.handAtk) { m.atk += F.hand.length; say(B, side, `🃏 ${m.name} gets +${F.hand.length} ⚔️!`) }
  if (front) {
    if (p.freeze) { front.frozen = 1; say(B, side, `🧊 ${front.name} is frozen solid!`) }
    if (p.slip) { front.slip = 1; say(B, side, `🍌 ${front.name} is going to slip!`) }
    if (p.weaken) { front.atk = Math.max(0, front.atk - p.weaken); say(B, side, `🔍 ${front.name} shrinks! -${p.weaken} ⚔️`) }
    if (p.copy) { m.atk = front.atk; m.hp = m.maxHp = Math.max(1, front.maxHp); m.icon = front.icon; m.art = front.art || front.id; m.kw = { ...front.kw }; m.name = 'Copycat ' + front.name; say(B, side, `🦎 It turns into a copy of ${front.name}!`) }
  }
  if (p.zap) { if (front) { say(B, side, `${c.icon} Pinch!`); hurtMon(B, es, lane, p.zap, c.name) } else hurtWizard(B, es, p.zap, `${c.icon} ${c.name}`) }
  if (p.zapAll) { say(B, side, `🎆 ${c.name} hits EVERY enemy monster for ${p.zapAll}!`); for (let l = 0; l < LANES; l++) hurtMon(B, es, l, p.zapAll, '') }
  return true
}

// the fight: every monster on `side` attacks, left to right
function attack(B, side) {
  const F = B.f[side], es = other(side), E = B.f[es]
  for (let l = 0; l < LANES && !B.over; l++) {
    const m = F.board[l]
    if (!m) continue
    m.fresh = false
    if (m.frozen) { m.frozen = 0; say(B, side, `🧊 ${m.name} is frozen and can't attack.`); continue }
    for (let k = 0; k < (m.kw.twice ? 2 : 1) && !B.over && F.board[l] === m; k++) {
      if (m.slip) { m.slip = 0; say(B, side, `🍌 ${m.name} slips and MISSES!`); continue }
      if (m.atk <= 0) continue
      const foe = E.board[l]
      // flyers zoom over everything except other flyers
      if (!foe || (m.kw.fly && !foe.kw.fly)) { hurtWizard(B, es, m.atk, `${m.icon} ${m.name} bonks the wizard`); continue }
      say(B, side, `${m.icon} ${m.name} attacks ${foe.icon} ${foe.name}!`)
      const thorns = foe.kw.thorns || 0, back = foe.frozen || foe.dodge ? 0 : foe.atk
      hurtMon(B, es, l, m.atk, '')
      if (back > 0) hurtMon(B, side, l, back, 'hit back')
      if (thorns && F.board[l] === m) hurtMon(B, side, l, thorns, 'spikes')
    }
  }
}
export function endTurn(B, side) {
  if (B.over || B.turn !== side) return false
  const F = B.f[side]
  attack(B, side)
  if (B.over) return true
  F.discard.push(...F.hand); F.hand = []
  startTurn(B, other(side))
  return true
}

// the monster's brain: play the best little monster it can afford, again and again
function value(B, side, id) {
  const F = B.f[side], E = B.f[other(side)], c = CARDS[id], p = c.play || {}
  let v = c.atk * 1.6 + c.hp + (c.kw?.fly ? 2 : 0) + (c.kw?.shell ? 2 : 0) + (c.kw?.thorns ? 2 : 0) + (c.kw?.twice ? c.atk : 0)
  if (p.heal) v += F.hp < F.maxHp * 0.6 ? p.heal : p.heal * 0.3
  if (p.zapAll) v += p.zapAll * E.board.filter(Boolean).length * 1.5
  if (p.zap) v += 2
  if (p.boost) v += F.board.filter(Boolean).length * 1.5
  if (p.draw || p.mana) v += 1.5
  if (p.freeze || p.slip) v += E.board.some(Boolean) ? 3 : 0
  return v + B.R() * 1.5
}
export function aiChoose(B, side) {
  const F = B.f[side]
  let best = -1, bestV = -Infinity
  const weakest = boardFull(F) ? Math.min(...F.board.map(power)) + 3 : 0 // only swap for something much better
  F.hand.forEach((id, i) => { if (!canPlay(B, side, i)) return; const v = value(B, side, id) - weakest; if (v > 0 && v > bestV) { bestV = v; best = i } })
  return best
}
// run a whole AI turn; returns how many cards it played
export function aiTurn(B, side) {
  let n = 0
  while (!B.over && B.turn === side && n < 12) { const i = aiChoose(B, side); if (i < 0) break; play(B, side, i); n++ }
  if (!B.over && B.turn === side) endTurn(B, side)
  return n
}
