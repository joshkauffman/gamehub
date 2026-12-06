// ── Soggy Sock — pure game logic (no DOM; Node-testable) ───────────────
import {
  ELEMENTS, BEATS, EVOLVE_LV, STAGE_STATS, xpNeeded, FORMS, EVOLUTIONS, RAINBOW_NEED,
  MOVES, food, gear, MONSTERS, PLACES, ADVENTURE_STEPS,
} from './constants.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

export function newSave(name = 'Soggy') {
  const s = {
    v: 1, name, form: 'sock', stage: 0, level: 1, xp: 0, hp: 1,
    el: { fire: 0, water: 0, leaf: 0, metal: 0, sky: 0 },
    hunger: 70, happy: 30, coins: 40,
    inv: { crumb: 3, burger: 1 },
    gear: { owned: ['stick'], hat: null, body: null, weapon: 'stick' },
    dex: ['sock'], bosses: {}, champion: false,
    stats: { battles: 0, wins: 0, fed: 0, evolutions: 0, steps: 0 },
  }
  s.hp = maxHp(s)
  return s
}

const sumGear = (s, k) => ['hat', 'body', 'weapon'].reduce((n, slot) => n + ((s.gear[slot] && gear(s.gear[slot])?.[k]) || 0), 0)

export function maxHp(s) { return Math.round(STAGE_STATS[s.stage].hp + s.level * 5 + sumGear(s, 'hp')) }
export function attack(s) { return STAGE_STATS[s.stage].atk + s.level * 1.5 + sumGear(s, 'atk') }
export function defense(s) { return STAGE_STATS[s.stage].def + s.level * 0.7 + sumGear(s, 'def') }

// Element points = everything eaten + whatever it's wearing right now.
export function elements(s) {
  const out = { ...s.el }
  for (const slot of ['hat', 'body', 'weapon']) {
    const g = s.gear[slot] && gear(s.gear[slot])
    if (g) for (const [k, v] of Object.entries(g.el || {})) out[k] = (out[k] || 0) + v
  }
  return out
}
export function dominant(s) {
  const e = elements(s)
  let best = null, bv = 0
  for (const k of ELEMENTS) if (e[k] > bv) { bv = e[k]; best = k }
  return best
}
export function isRainbow(s) {
  const e = elements(s)
  return ELEMENTS.every(k => e[k] >= RAINBOW_NEED)
}
// Which element the pet "is" in battle.
export function petElement(s) { return FORMS[s.form].el }

export function nextFormId(s) {
  if (s.stage >= 3) return null
  const st = s.stage + 1
  if (st === 3 && isRainbow(s)) return 'rainbow'
  const d = dominant(s) || ELEMENTS[Math.floor((s.level + s.stats.fed) % 5)]
  return EVOLUTIONS[st][d]
}
export function canEvolve(s) { return s.stage < 3 && s.level >= EVOLVE_LV[s.stage + 1] }

export function evolve(s) {
  if (!canEvolve(s)) return null
  const id = nextFormId(s)
  const from = s.form
  s.form = id
  s.stage += 1
  if (!s.dex.includes(id)) s.dex.push(id)
  s.stats.evolutions += 1
  s.hp = maxHp(s)
  s.happy = 100
  return { from, to: id }
}

export function gainXp(s, n) {
  s.xp += n
  let ups = 0
  while (s.xp >= xpNeeded(s.level) && s.level < 40) {
    s.xp -= xpNeeded(s.level)
    s.level += 1
    ups += 1
    s.hp = maxHp(s)
  }
  return ups
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function feed(s, id) {
  const f = food(id)
  if (!f || !(s.inv[id] > 0)) return null
  s.inv[id] -= 1
  if (!s.inv[id]) delete s.inv[id]
  for (const [k, v] of Object.entries(f.el)) s.el[k] = (s.el[k] || 0) + v
  s.hunger = clamp(s.hunger + f.hunger, 0, 100)
  s.hp = Math.min(maxHp(s), s.hp + f.heal)
  s.happy = clamp(s.happy + 5, 0, 100)
  s.stats.fed += 1
  const ups = gainXp(s, f.xp)
  return { food: f, ups }
}

export function bossesBeaten(s) { return Object.keys(s.bosses).length }

export function shopUnlocked(s, item) { return UNLOCK_ALL || (item.need || 0) <= bossesBeaten(s) }

export function buyFood(s, id, n = 1) {
  const f = food(id)
  if (!f || !shopUnlocked(s, f) || s.coins < devPrice(f.price) * n) return false
  s.coins -= devPrice(f.price) * n
  s.inv[id] = (s.inv[id] || 0) + n
  return true
}
export function buyGear(s, id) {
  const g = gear(id)
  if (!g || g.shop === false || s.gear.owned.includes(id) || !shopUnlocked(s, g) || s.coins < devPrice(g.price)) return false
  s.coins -= devPrice(g.price)
  s.gear.owned.push(id)
  equip(s, id)
  return true
}
export function equip(s, id) {
  const g = gear(id)
  if (!g || !s.gear.owned.includes(id)) return false
  s.gear[g.slot] = s.gear[g.slot] === id ? null : id
  s.hp = Math.min(s.hp, maxHp(s))
  return true
}

export function petIt(s) { s.happy = clamp(s.happy + 4, 0, 100) }
export function nap(s) { s.hp = maxHp(s); s.hunger = clamp(s.hunger - 10, 0, 100) }

// ── Adventures ──
export function placeUnlocked(s, idx) {
  if (UNLOCK_ALL) return true
  const p = PLACES[idx]
  if (p.final) return PLACES.filter(q => !q.final).every(q => s.bosses[q.boss])
  return idx === 0 || !!s.bosses[PLACES[idx - 1].boss]
}

export function startAdventure(s, placeId) {
  const place = PLACES.find(p => p.id === placeId)
  return { place: place.id, step: place.final ? ADVENTURE_STEPS - 1 : 0, found: [], done: false }
}

const rint = (rng, a, b) => a + Math.floor(rng() * (b - a + 1))

// Take one step down the path. Returns an event the UI shows.
export function advStep(s, adv, rng = Math.random) {
  const place = PLACES.find(p => p.id === adv.place)
  adv.step += 1
  s.stats.steps += 1
  s.hunger = clamp(s.hunger - 4, 0, 100)
  if (adv.step >= ADVENTURE_STEPS) {
    if (!s.bosses[place.boss] || place.final) return { type: 'battle', enemy: makeEnemy(place.boss, place.bossLv, true, place.id) }
    // boss already beaten: big treasure, or a rematch for fun
    if (rng() < 0.5) return { type: 'battle', enemy: makeEnemy(place.boss, place.bossLv + 2, true, place.id, true) }
    return chest(s, adv, place, rng, 3)
  }
  const r = rng()
  if (r < 0.55) {
    const id = place.monsters[Math.floor(rng() * place.monsters.length)]
    return { type: 'battle', enemy: makeEnemy(id, rint(rng, place.lv[0], place.lv[1]), false, place.id) }
  }
  if (r < 0.78) return chest(s, adv, place, rng, 1)
  if (r < 0.92) {
    const id = place.loot[Math.floor(rng() * place.loot.length)]
    s.inv[id] = (s.inv[id] || 0) + 1
    adv.found.push(id)
    return { type: 'food', item: id }
  }
  const lines = FUNNY[place.id] || FUNNY.laundry
  return { type: 'nothing', text: lines[Math.floor(rng() * lines.length)] }
}

function chest(s, adv, place, rng, mult) {
  const coins = Math.round((5 + place.lv[0] * 2 + rint(rng, 0, 6)) * mult)
  s.coins += coins
  const id = place.loot[Math.floor(rng() * place.loot.length)]
  const n = mult > 1 ? 2 : 1
  s.inv[id] = (s.inv[id] || 0) + n
  adv.found.push(id)
  return { type: 'chest', coins, item: id, n }
}

const FUNNY = {
  laundry: ['You found a single button. Neat.', 'A lonely sock waves at you from under the dryer.', 'It smells like fabric softener here. Your sock sneezes.'],
  backyard: ['A worm says hi. You say hi back.', 'You hide behind a giant dandelion. Nobody was chasing you.', 'A butterfly lands on your pet\'s nose!'],
  beach: ['You build a tiny sandcastle.', 'A wave splashes you. SOGGY AGAIN!', 'You find a seashell that sounds like the ocean.'],
  volcano: ['Your toes are toasty. Too toasty.', 'A marshmallow on a stick, roasted perfectly. Yum!', 'The ground rumbles… then burps.'],
  junkyard: ['An old robot says "BEEP" and goes back to sleep.', 'You find a spring. Boing!', 'A broken TV is playing cartoons.'],
  skycastle: ['You bounce on a cloud. Boing!', 'A rainbow slide! Wheeee!', 'A tiny thundercloud follows you around.'],
}

export function makeEnemy(id, lv, boss = false, placeId = null, rematch = false) {
  const m = MONSTERS[id]
  const hpMult = id === 'poodle' ? 2.6 : boss ? 2.2 : 1
  const atkMult = id === 'poodle' ? 1.3 : boss ? 1.25 : 1
  const hp = Math.round((12 + lv * 8) * hpMult)
  return {
    id, name: m.name, el: m.el, lv, boss, placeId, rematch,
    hp, maxHp: hp, atk: (2 + lv * 1.75) * atkMult, def: 1 + lv * 0.8,
    burn: 0, weak: 0, stun: 0, phase: 1,
  }
}

// ── Battle ──
export function startBattle(s, enemy) {
  s.stats.battles += 1
  return { enemy, energy: 1, shield: 0, guard: false, turn: 1, log: [`A wild ${enemy.name} (Lv ${enemy.lv}) appears!`], over: null, fx: [], reward: null }
}

export function petMove(s) {
  return s.form === 'sock' ? FORMS.sock.move : MOVES[petElement(s)]
}
export const SPECIAL_COST = 2

function dmgCalc(atk, def, rng) { return Math.max(1, Math.round(atk * (0.85 + rng() * 0.3) - def * 0.5)) }

// action: 'attack' | 'special' | 'defend' | 'snack' | 'run'
export function battleAct(s, b, action, rng = Math.random, arg = null) {
  if (b.over) return b
  const e = b.enemy
  b.fx = []
  const say = (t) => b.log.push(t)
  const hungry = s.hunger <= 0
  const happyBonus = s.happy >= 80 ? 0.15 : 0
  let atk = attack(s) * (hungry ? 0.7 : 1)
  b.guard = false

  if (action === 'attack') {
    let d = dmgCalc(atk, e.def, rng)
    const crit = rng() < 0.08 + happyBonus
    if (crit) d = Math.round(d * 1.5)
    e.hp -= d
    b.fx.push({ who: 'enemy', type: 'hit', amount: d, crit })
    say(`${s.name} bonks ${e.name} for ${d}!${crit ? ' CRITICAL HIT!' : ''}`)
    b.energy = Math.min(3, b.energy + 1)
  } else if (action === 'special') {
    if (b.energy < SPECIAL_COST) { say('Not enough energy! Attack or defend to charge up.'); return b }
    b.energy -= SPECIAL_COST
    const mv = petMove(s)
    const pel = s.form === 'sock' ? null : petElement(s)
    let mult = mv.kind === 'rainbow' ? 2.5 : 1.8
    let sup = false
    if (pel && pel !== 'rainbow' && BEATS[pel] === e.el) { mult *= 1.5; sup = true }
    if (s.form === 'sock') mult = 1.2
    const d = dmgCalc(atk * mult, e.def, rng)
    e.hp -= d
    b.fx.push({ who: 'enemy', type: 'special', el: pel || 'sock', amount: d, sup })
    say(`${s.name} uses ${mv.icon} ${mv.name}! ${d} damage!${sup ? ' SUPER EFFECTIVE!' : ''}`)
    if (mv.kind === 'burn') { e.burn = 3; say(`${e.name} is on fire! 🔥`) }
    if (mv.kind === 'weak') { e.weak = 3; say(s.form === 'sock' ? `${e.name} is grossed out by the smell! Its attacks are weaker.` : `${e.name} is soaked! Its attacks are weaker.`) }
    if (mv.kind === 'heal') { const h = Math.round(maxHp(s) * 0.2); s.hp = Math.min(maxHp(s), s.hp + h); b.fx.push({ who: 'pet', type: 'heal', amount: h }); say(`Healing leaves! +${h} HP 🍃`) }
    if (mv.kind === 'shield') { b.shield = 2; say('Iron shield up! Damage is cut in half for 2 turns.') }
    if (mv.kind === 'stun' && rng() < 0.45) { e.stun = 1; say(`${e.name} is zapped and can't move! ⚡`) }
    if (mv.kind === 'rainbow') { const h = Math.round(maxHp(s) * 0.15); s.hp = Math.min(maxHp(s), s.hp + h); e.burn = 2; say('Rainbows everywhere! ✨') }
  } else if (action === 'defend') {
    b.guard = true
    b.energy = Math.min(3, b.energy + 1)
    say(`${s.name} curls up and defends.`)
  } else if (action === 'snack') {
    const r = feed(s, arg)
    if (!r) { say('No snack!'); return b }
    b.fx.push({ who: 'pet', type: 'heal', amount: r.food.heal })
    say(`${s.name} eats a ${r.food.emoji} ${r.food.name}! +${r.food.heal} HP`)
  } else if (action === 'run') {
    if (e.boss) { say("You can't run from a boss!"); return b }
    if (rng() < 0.75) { say('You ran away safely!'); b.over = 'run'; return b }
    say("Couldn't get away!")
  }

  if (e.hp <= 0) return winBattle(s, b)

  // burn tick
  if (e.burn > 0) {
    const d = Math.max(1, Math.round(e.maxHp * 0.05))
    e.hp -= d; e.burn -= 1
    say(`${e.name} takes ${d} burn damage.`)
    if (e.hp <= 0) return winBattle(s, b)
  }

  // final boss powers up at half health
  if (e.id === 'poodle' && e.phase === 1 && e.hp < e.maxHp / 2) {
    e.phase = 2; e.atk *= 1.15
    say('💎 Duchess Diamond Poodle: "HOW DARE YOU! My hair is RUINED!" She sparkles with rage!')
  }

  // enemy turn
  if (e.stun > 0) { e.stun -= 1; say(`${e.name} is stunned!`) } else {
    const special = rng() < (e.boss ? 0.35 : 0.2)
    let eatk = e.atk * (special ? 1.4 : 1) * (e.weak > 0 ? 0.7 : 1)
    if (special && e.el && petElement(s) && BEATS[e.el] === petElement(s)) eatk *= 1.3
    let d = dmgCalc(eatk, defense(s), rng)
    if (b.guard) d = Math.ceil(d / 2)
    if (b.shield > 0) d = Math.ceil(d / 2)
    s.hp -= d
    b.fx.push({ who: 'pet', type: special ? 'special' : 'hit', el: e.el, amount: d })
    say(`${e.name} ${special ? 'uses a SPECIAL attack' : 'attacks'}! ${d} damage.`)
    if (s.hp <= 0) {
      s.hp = 0
      b.over = 'lose'
      say(`${s.name} fainted! It runs home to take a nap…`)
      s.hp = Math.ceil(maxHp(s) / 2)
      return b
    }
  }
  if (e.weak > 0) e.weak -= 1
  if (b.shield > 0) b.shield -= 1
  b.turn += 1
  return b
}

function winBattle(s, b) {
  const e = b.enemy
  e.hp = 0
  b.over = 'win'
  s.stats.wins += 1
  const xp = Math.round((3 + e.lv * 3) * (e.boss ? 2 : 1))
  const coins = Math.round((3 + e.lv * 2) * (e.boss ? 4 : 1))
  s.coins += coins
  const ups = gainXp(s, xp)
  const reward = { xp, coins, ups, drop: null, firstBoss: false }
  if (e.boss) {
    const place = PLACES.find(p => p.boss === e.id)
    if (!s.bosses[e.id]) { s.bosses[e.id] = true; reward.firstBoss = true }
    if (place && !s.gear.owned.includes(place.drop)) { s.gear.owned.push(place.drop); reward.drop = place.drop }
    if (e.id === 'poodle') s.champion = true
  }
  b.reward = reward
  b.log.push(`You won! +${xp} XP, +${coins} coins${ups ? ` — LEVEL UP! (Lv ${s.level})` : ''}`)
  return b
}
