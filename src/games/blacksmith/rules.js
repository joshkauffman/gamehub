// ── The Blacksmith's Apprentice: the rules (no THREE, no React) ──
import { ITEMS, METALS, METAL_ORDER, GEMS, RANKS, rankOf, CUSTOMERS, MARKET, UPGRADES, HELPERS, RECIPES } from './data.js'

export const SAVE_KEY = 'blacksmith-v1'
let NID = 1
const nid = () => Date.now().toString(36) + (NID++).toString(36)

export function newSave() {
  return {
    v: 1, gold: 40, rep: 0, day: 1,
    inv: { iron: 4, bronze: 2, steel: 1, silver: 0, pattern: 0, adamantium: 0, wood: 4, leather: 3, charcoal: 6, string: 2, gears: 0, ore_iron: 0, ore_copper: 0, ore_silver: 0, ore_adamantium: 0 },
    gems: {}, items: [], rack: [], orders: [], door: [], job: null,
    up: {}, helpers: {}, recipes: {}, story: {}, secrets: {}, chickens: 0, best: null, tourneyDay: 0, sparDay: 0,
    made: 0, msgs: [],
  }
}
export const rank = (s) => rankOf(s.rep)
export const stars = (q) => (q >= 85 ? 5 : q >= 70 ? 4 : q >= 55 ? 3 : q >= 35 ? 2 : 1)
export const starText = (q) => '★'.repeat(stars(q)) + '☆'.repeat(5 - stars(q))
const say = (s, txt) => { s.msgs.push({ txt, t: Date.now() }); if (s.msgs.length > 20) s.msgs.shift() }

// ── what can you make right now? ──
export function canMake(s, id) {
  const I = ITEMS[id]
  if (!I || I.story) return false
  if (I.secret && !s.recipes[id]) return false
  return rank(s) >= I.rank
}
export function metalsFor(s, id) {
  const I = ITEMS[id]
  return METAL_ORDER.filter(m => {
    if (m === 'pattern' && !s.recipes.pattern) return false
    if (m === 'adamantium' && rank(s) < 3 && !I.story) return false
    if (I.kind === 'automaton' && m !== 'bronze') return false
    return rank(s) >= METALS[m].rank || I.story
  })
}
export function needs(s, id, metal) {
  const I = ITEMS[id]
  const n = { [metal]: I.bars, charcoal: 1 }
  if (I.wood) n.wood = I.wood
  if (I.steps.includes('hilt') && !['blade'].includes(I.kind)) n.wood = (n.wood || 0) + 1
  if (I.steps.includes('hilt') || I.steps.includes('straps')) n.leather = 1
  if (I.steps.includes('string')) n.string = 1
  if (I.steps.includes('gadget')) n.gears = 1
  return n
}
export function haveFor(s, n) { return Object.entries(n).every(([k, v]) => (s.inv[k] || 0) >= v) }
export function startJob(s, id, metal, gem) {
  const I = ITEMS[id], n = needs(s, id, metal)
  if (!haveFor(s, n)) return { ok: false, why: 'stuff' }
  if (gem && !(s.gems[gem] > 0)) return { ok: false, why: 'gem' }
  for (const [k, v] of Object.entries(n)) s.inv[k] -= v
  if (gem) s.gems[gem]--
  s.job = { id: nid(), item: id, metal, gem: gem || I.gem || null, step: 0, q: {}, progress: 0, temp: 0, burns: 0, cracked: false, water: false, hilt: false, carved: I.steps.includes('carve') ? 0 : 1, string: false, gadget: false, chain: false, polish: 0.2 }
  return { ok: true }
}
export const jobStep = (j) => (j ? ITEMS[j.item].steps[j.step] : null)
// one step done with a score 0..1
export function doneStep(s, score, extra = {}) {
  const j = s.job
  if (!j) return null
  const st = jobStep(j)
  j.q[st] = Math.max(0, Math.min(1, score))
  Object.assign(j, extra)
  if (st === 'hilt' || st === 'straps') j.hilt = true
  if (st === 'carve') j.carved = 1
  if (st === 'string') j.string = true
  if (st === 'gadget') j.gadget = true
  if (st === 'chain') j.chain = true
  if (st === 'grind') j.polish = 0.4 + score * 0.6
  if (st === 'hammer' || st === 'rings') j.progress = 1
  j.step++
  if (j.step >= ITEMS[j.item].steps.length) return finishJob(s)
  return null
}
const WEIGHT = { heat: 1, hammer: 2.5, rings: 2.5, chain: 1, quench: 1, temper: 1, grind: 1.2, hilt: 1, straps: 1, carve: 1, string: 0.6, gadget: 1 }
export function quality(j) {
  let sum = 0, w = 0
  for (const [k, v] of Object.entries(j.q)) { sum += v * (WEIGHT[k] || 1); w += WEIGHT[k] || 1 }
  let q = w ? (sum / w) * 100 : 50
  q -= j.burns * 6
  if (j.water && !j.cracked) q += 4
  if (j.cracked) q *= 0.55
  return Math.max(5, Math.min(100, Math.round(q)))
}
function finishJob(s) {
  const j = s.job, I = ITEMS[j.item]
  const it = { id: j.id, item: j.item, metal: j.metal, gem: j.gem, q: quality(j), tested: false, runes: !!s.recipes.runes && !!j.gem, day: s.day }
  s.job = null
  s.made++
  if (I.helper) { s.helpers.automaton = true; say(s, '🤖 Your bellows automaton clanks to life. It will pump the fire for you from now on.'); return { ...it, helper: true } }
  if (I.kind === 'chicken') { s.chickens++; say(s, `🐔 A chicken in armor now guards your forge. (${s.chickens} armored chicken${s.chickens > 1 ? 's' : ''})`) }
  s.items.push(it)
  if (j.item !== 'emberheart') s.rep += 1
  return it
}
export function scrapJob(s) { if (s.job) { s.inv.charcoal = (s.inv.charcoal || 0) + 0; s.job = null } }
export function valueOf(it) {
  const I = ITEMS[it.item]
  return Math.round(I.value * (METALS[it.metal]?.value || 1) * (0.35 + it.q / 100) * (it.gem ? (it.runes ? 1.9 : 1.5) : 1) * (it.tested ? 1.1 : 1))
}
export const nameOf = (it) => `${it.gem ? GEMS[it.gem].magic + ' ' : ''}${METALS[it.metal]?.name || ''} ${ITEMS[it.item].name}`.replace('Pattern-welded steel', 'Pattern-steel')

// ── the rack: what customers see when they walk past ──
export const rackSize = (s) => (s.up.rack ? 6 : 4)
export function toggleRack(s, id) {
  if (s.rack.includes(id)) { s.rack = s.rack.filter(x => x !== id); return true }
  if (s.rack.length >= rackSize(s)) return false
  s.rack.push(id); return true
}
export const rackItems = (s) => s.rack.map(id => s.items.find(i => i.id === id)).filter(Boolean)
export function rackLook(s) {
  const list = rackItems(s)
  if (!list.length) return { avg: 0, bad: 0, text: 'Your rack is empty. People walking past have nothing to look at.' }
  const avg = list.reduce((a, i) => a + stars(i.q), 0) / list.length
  const bad = list.filter(i => stars(i.q) <= 2).length
  return { avg, bad, text: bad ? `${bad} rough piece${bad > 1 ? 's' : ''} on your rack. People notice bad work, and some walk away.` : avg >= 4 ? 'Your rack looks magnificent. Word is spreading.' : 'Your rack looks solid.' }
}

// ── customers and orders ──
function makeOrder(s, C, R) {
  const wants = C.wants.filter(id => canMake(s, id))
  if (!wants.length) return null
  const item = wants[Math.floor(R() * wants.length)]
  const ms = metalsFor(s, item)
  const metal = R() < 0.4 && ms.length > 1 ? ms[Math.min(ms.length - 1, 1 + Math.floor(R() * (ms.length - 1)))] : null
  const gem = C.gem && rank(s) >= 1 && R() < 0.6 ? Object.keys(GEMS)[Math.floor(R() * 4)] : null
  const minStars = Math.max(1, Math.min(5, C.minStars + (rank(s) >= 2 && R() < 0.4 ? 1 : 0)))
  const base = ITEMS[item].value * (metal ? METALS[metal].value : 1) * C.pay * (gem ? 1.6 : 1)
  return { id: nid(), who: C.id, item, metal, gem, minStars, pay: Math.round(base * (0.7 + minStars * 0.15)), rep: 2 + minStars, day: s.day }
}
export function newDay(s, R = Math.random) {
  s.day++
  const out = []
  // helpers want paying
  for (const [h, on] of Object.entries(s.helpers)) if (on && HELPERS[h]) { s.gold -= HELPERS[h].perDay; out.push(`${HELPERS[h].emoji} Paid ${HELPERS[h].name.split(' ')[0]} ${HELPERS[h].perDay} gold.`) }
  if (s.gold < 0) { s.gold = 0; for (const h of Object.keys(HELPERS)) s.helpers[h] = false; out.push('You couldn\'t pay your helpers, so they went home.') }
  // the shopkeeper sells one piece that isn't on the rack
  if (s.helpers.shopkeep) { const it = s.items.find(i => !s.rack.includes(i.id) && !i.keep); if (it) { const v = Math.round(valueOf(it) * 0.8); s.gold += v; s.items = s.items.filter(i => i !== it); out.push(`👩 Mara sold your ${nameOf(it)} for ${v} gold.`) } }
  // who comes to the door depends on what's on your rack
  const look = rackLook(s)
  let n = 1 + Math.round(look.avg * 0.6)
  if (look.bad) { n -= look.bad; out.push('🚶 Someone looked at the rough work on your rack and walked away.'); s.rep = Math.max(0, s.rep - 1) }
  n = Math.max(1, Math.min(4, n))
  const pool = CUSTOMERS.filter(c => rank(s) >= c.rank)
  s.door = []
  for (let i = 0; i < n; i++) { const C = pool[Math.floor(R() * pool.length)]; const o = makeOrder(s, C, R); if (o) s.door.push(o) }
  if (s.door.length) out.push(`🔔 ${s.door.length} customer${s.door.length > 1 ? 's are' : ' is'} at your door.`)
  s.orders = s.orders.filter(o => s.day - o.day < 6)
  return out
}
export function accept(s, id) { const o = s.door.find(x => x.id === id); if (!o || s.orders.length >= 6) return false; s.door = s.door.filter(x => x !== o); s.orders.push(o); return true }
export function decline(s, id) { s.door = s.door.filter(x => x.id !== id) }
export function fits(o, it) { return it.item === o.item && stars(it.q) >= o.minStars && (!o.metal || METAL_ORDER.indexOf(it.metal) >= METAL_ORDER.indexOf(o.metal)) && (!o.gem || it.gem === o.gem) }
export function deliver(s, oid, iid) {
  const o = s.orders.find(x => x.id === oid), it = s.items.find(x => x.id === iid)
  if (!o || !it || !fits(o, it)) return null
  const bonus = Math.max(0, stars(it.q) - o.minStars) * 0.12 + (it.tested ? 0.1 : 0)
  const pay = Math.round(o.pay * (1 + bonus))
  s.gold += pay; s.rep += o.rep
  s.orders = s.orders.filter(x => x !== o); s.items = s.items.filter(x => x !== it); s.rack = s.rack.filter(x => x !== it.id)
  s.done = (s.done || 0) + 1
  s.served = s.served || {}; s.served[o.who] = (s.served[o.who] || 0) + 1
  return { pay, rep: o.rep }
}
export function sellItem(s, iid) { const it = s.items.find(x => x.id === iid); if (!it || it.item === 'emberheart') return 0; const v = valueOf(it); s.gold += v; s.items = s.items.filter(x => x !== it); s.rack = s.rack.filter(x => x !== it.id); return v }

// ── market, smelting ──
export const price = (k) => MARKET[k] || GEMS[k]?.price || 0
export function buy(s, k, n = 1) { const p = price(k) * n; if (s.gold < p) return false; s.gold -= p; if (GEMS[k]) s.gems[k] = (s.gems[k] || 0) + n; else s.inv[k] = (s.inv[k] || 0) + n; return true }
export function sellStuff(s, k) { if (GEMS[k] ? !(s.gems[k] > 0) : !(s.inv[k] > 0)) return 0; const v = Math.max(1, Math.round(price(k) * 0.5)); if (GEMS[k]) s.gems[k]--; else s.inv[k]--; s.gold += v; return v }
export const SMELT = [
  { id: 'iron', from: { ore_iron: 1, charcoal: 1 }, to: 'iron', name: 'Smelt iron ore' },
  { id: 'bronze', from: { ore_copper: 1, charcoal: 1 }, to: 'bronze', name: 'Smelt copper & tin into bronze' },
  { id: 'silver', from: { ore_silver: 1, charcoal: 1 }, to: 'silver', name: 'Smelt silver ore' },
  { id: 'steel', from: { iron: 1, charcoal: 2 }, to: 'steel', name: 'Make steel (iron + lots of charcoal)' },
  { id: 'pattern', from: { steel: 2, charcoal: 1 }, to: 'pattern', name: 'Fold pattern-welded steel', recipe: 'pattern' },
  { id: 'adamantium', from: { ore_adamantium: 1, charcoal: 3 }, to: 'adamantium', name: 'Smelt adamantium (needs a bigger furnace)', furnace: 1 },
]
export function smelt(s, id) {
  const r = SMELT.find(x => x.id === id)
  if (!r || (r.recipe && !s.recipes[r.recipe]) || (r.furnace && (s.up.furnace || 0) < r.furnace)) return false
  if (!haveFor(s, r.from)) return false
  for (const [k, v] of Object.entries(r.from)) s.inv[k] -= v
  s.inv[r.to] = (s.inv[r.to] || 0) + 1
  return true
}
// ── upgrades, helpers, recipes ──
export function upgrade(s, k) { const U = UPGRADES[k], lv = s.up[k] || 0, c = U.levels[lv]; if (c == null || s.gold < c) return false; s.gold -= c; s.up[k] = lv + 1; return true }
export function hire(s, k) { const H = HELPERS[k]; if (s.helpers[k]) { s.helpers[k] = false; return true } if (s.gold < H.cost) return false; s.gold -= H.cost; s.helpers[k] = true; return true }
export const RECIPE_PRICE = { pattern: 0, runes: 80, automaton: 120, clockbow: 200, stormhammer: 220, shadowfang: 200, dragonglaive: 350, chickenarmor: 10 }
export function recipeOpen(s, k) {
  const R = RECIPES[k]
  if (rank(s) < R.rank) return false
  if (k === 'shadowfang') return (s.served?.merc || 0) >= 2
  if (k === 'automaton' || k === 'clockbow') return !!s.story.stranger
  if (k === 'dragonglaive') return !!s.story.golem
  if (k === 'chickenarmor') return (s.served?.militia || 0) + (s.served?.dude || 0) + (s.served?.dude2 || 0) >= 1
  return true
}
export function learn(s, k) { if (s.recipes[k] || !recipeOpen(s, k) || s.gold < RECIPE_PRICE[k]) return false; s.gold -= RECIPE_PRICE[k]; s.recipes[k] = true; return true }
// your best weapon (for sparring and the guardian)
export function bestWeapon(s) {
  const w = s.items.filter(i => !ITEMS[i.item].armor && ITEMS[i.item].kind !== 'automaton')
  return w.sort((a, b) => stars(b.q) * METALS[b.metal].hard - stars(a.q) * METALS[a.metal].hard)[0] || null
}
export const power = (it) => (it ? 0.6 + stars(it.q) * 0.35 * METALS[it.metal].hard + (it.gem ? 0.6 : 0) : 0.5)

// ── the story ──
export function nextStory(s) {
  const r = rank(s)
  if (!s.story.intro) return 'intro'
  if (r >= 1 && !s.story.journeyman) return 'journeyman'
  if (r >= 1 && s.day >= 4 && !s.story.stranger) return 'stranger'
  if (r >= 2 && !s.story.master) return 'master'
  if (s.story.golem && !s.story.ready && (s.inv.adamantium || 0) >= 3 && s.gems.ruby > 0 && (s.up.furnace || 0) >= 1) return 'ready'
  return null
}
export function storySeen(s, k) {
  s.story[k] = true
  if (k === 'journeyman') s.recipes.pattern = true
}
export const RANK_NAMES = RANKS.map(r => r.name)
