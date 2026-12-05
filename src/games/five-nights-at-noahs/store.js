// ── 5 Nights at Noah's — save file, shop and coins ─────────────────────
// Money is the GameHub's hub coins (hub/coins.js). Expansions are real
// hub expansion packs (also sold in the Hub Shop); everything else in the
// lobby shop lives in this game's own save.

import { SAVE_KEY, SHOP_ITEMS, shopItemById, ALL_NIGHTS } from './constants.js'
import { loadWallet, spend, earn, earnedToday, buy as hubBuy, packsFor, ownedPacks } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const GAME = 'five-nights-at-noahs'
const blank = () => ({ cleared: {}, owned: [], items: {}, hat: null, outfit: null })

export function loadSave() {
  let s
  try { s = { ...blank(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) } } catch { s = blank() }
  // localhost: everything in the shop is already yours (and a few of each power-up)
  if (UNLOCK_ALL) {
    s.owned = [...new Set([...s.owned, ...SHOP_ITEMS.filter(i => i.kind !== 'item').map(i => i.id)])]
    for (const i of SHOP_ITEMS) if (i.kind === 'item') s.items[i.id] = Math.max(5, s.items[i.id] || 0)
  }
  return s
}
function write(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }
function update(fn) {
  let raw
  try { raw = { ...blank(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) } } catch { raw = blank() }
  const next = fn(raw) || raw
  write(next)
  return loadSave()
}

export const coins = () => loadWallet().balance
export const owns = (save, id) => save.owned.includes(id)
export const itemCount = (save, id) => save.items[id] || 0

// Buy a lobby-shop item with hub coins. Returns { ok, save, msg }.
export function buyItem(id) {
  const item = shopItemById(id)
  if (!item) return { ok: false, msg: 'Unknown item' }
  const save = loadSave()
  if (item.kind !== 'item' && owns(save, id)) return { ok: false, msg: 'You already have it!' }
  if (!spend(item.price)) return { ok: false, msg: `Not enough coins — you need ${item.price} 🪙` }
  const next = update(s => {
    if (item.kind === 'item') s.items[id] = (s.items[id] || 0) + 1
    else s.owned.push(id)
    if (item.kind === 'hat') s.hat = id
    if (item.kind === 'outfit') s.outfit = id
  })
  return { ok: true, save: next, msg: `${item.icon} ${item.name} — yours!` }
}

export function equip(kind, id) {
  return update(s => { s[kind] = s[kind] === id ? null : id })
}

// Use up one power-up (returns false if you have none).
export function consumeItem(id) {
  const s = loadSave()
  if (!itemCount(s, id)) return false
  update(r => { r.items[id] = Math.max(0, (r.items[id] || 0) - 1) })
  return true
}

// ── expansions (hub packs) ──
export const expansionPacks = () => packsFor(GAME)
export const ownedExpansionFlags = () => ownedPacks(GAME)
export function buyExpansion(packId) {
  const item = expansionPacks().find(p => p.id === packId)
  if (!item) return { ok: false, msg: 'Unknown pack' }
  if (loadWallet().owned.includes(item.id)) return { ok: false, msg: 'You already have it!' }
  const w = hubBuy(item)
  if (!w) return { ok: false, msg: `Not enough coins — you need ${item.price} 🪙` }
  return { ok: true, msg: `${item.icon} ${item.name} unlocked!` }
}
export const nightUnlockedByPack = (night) => !night.pack || ownedExpansionFlags().includes(night.pack)

// ── progress + coins earned for playing ──
export function saveCleared(i, time) {
  return update(s => {
    const prev = s.cleared[i]
    if (!prev || time < prev.best) s.cleared[i] = { best: time }
  })
}

// Paid on escaping a night: a first-clear bonus once per night, plus a
// smaller reward every time (up to 10 paid runs a day).
export function payForNight(nightIndex, books, team) {
  let total = 0
  const first = earn(`fnan:clear:${ALL_NIGHTS[nightIndex].id}`, 40)
  if (first) total += 40
  if (earnedToday('fnan:run:') < 10) {
    const n = 8 + books * 2 + (team ? 4 : 0)
    if (earn(`fnan:run:${Date.now()}`, n)) total += n
  }
  return total
}

// What this player wears and the perks they bring into a night.
export function myLook(save) {
  return { hat: save.hat, outfit: save.outfit }
}
export function myPerks(save) {
  const o = (id) => owns(save, id)
  return { bigBattery: o('bigBattery'), fastCharge: o('fastCharge'), wideBeam: o('wideBeam'), turbo: o('turbo'), sneakers: o('sneakers'), lives: itemCount(save, 'item:life') }
}
