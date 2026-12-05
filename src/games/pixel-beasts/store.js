// ── Pixel Beasts — save file, mystery eggs, unlocks ────────────────────
import { SAVE_KEY, MONSTERS, HEADS, BODIES, LEGS, EXTRAS, CUPS } from './constants.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const blank = () => ({ monsters: MONSTERS.filter(m => m.start).map(m => m.id), parts: [], custom: [], pick: 'chompy', eggs: [], trophies: {}, golden: {}, bossBeaten: false })

export function loadSave() {
  let s
  try { s = { ...blank(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) } } catch { s = blank() }
  return s
}
export function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }
export function update(fn) { const s = loadSave(); fn(s); writeSave(s); return s }

// localhost: every monster and part is already yours
export const ownsMonster = (s, id) => UNLOCK_ALL || s.monsters.includes(id)
export const ownsPart = (s, kind, id) => UNLOCK_ALL || ({ head: HEADS, body: BODIES, legs: LEGS, extra: EXTRAS }[kind][id]?.unlocked) || s.parts.includes(`${kind}:${id}`)
export const cupsWon = (s) => CUPS.filter(c => s.trophies[c.id]).length
export const bossUnlocked = (s) => UNLOCK_ALL || cupsWon(s) >= CUPS.length

// Egg kinds: gold (1st place / golden egg found), silver (2nd–3rd), plain.
export const EGG_LOOK = { gold: { name: 'Golden Egg', color: '#ffd23a', spots: '#fff6b0' }, silver: { name: 'Silver Egg', color: '#c8d0e0', spots: '#ffffff' }, plain: { name: 'Mystery Egg', color: '#8ad86a', spots: '#4a8a3a' } }
export function eggForPlace(place) { return place === 1 ? 'gold' : place <= 3 ? 'silver' : 'plain' }
export function addEgg(kind) { return update(s => { s.eggs.push(kind) }) }

// Hatch the first egg: gold eggs prefer monsters, plain eggs prefer parts.
export function hatchEgg() {
  const s = loadSave()
  if (!s.eggs.length) return null
  const kind = s.eggs.shift()
  const lockedMonsters = MONSTERS.filter(m => !s.monsters.includes(m.id))
  const lockedParts = []
  for (const [k, table] of [['head', HEADS], ['body', BODIES], ['legs', LEGS], ['extra', EXTRAS]]) for (const [id, def] of Object.entries(table)) if (!def.unlocked && !s.parts.includes(`${k}:${id}`)) lockedParts.push({ k, id, name: def.name })
  const preferMonster = kind === 'gold' ? 0.75 : kind === 'silver' ? 0.5 : 0.3
  let prize
  if (lockedMonsters.length && (Math.random() < preferMonster || !lockedParts.length)) {
    const m = lockedMonsters[Math.floor(Math.random() * lockedMonsters.length)]
    s.monsters.push(m.id); prize = { type: 'monster', id: m.id, name: m.name, look: m }
  } else if (lockedParts.length) {
    const p = lockedParts[Math.floor(Math.random() * lockedParts.length)]
    s.parts.push(`${p.k}:${p.id}`); prize = { type: 'part', kind: p.k, id: p.id, name: p.name }
  } else prize = { type: 'nothing', name: 'Pixel Confetti! (You already have everything!)' }
  writeSave(s)
  return { egg: kind, prize }
}

// Your racer's look (a ready-made monster, or one you built).
export function lookFor(s, pickId) {
  const custom = s.custom.find(c => c.id === pickId)
  if (custom) return { name: custom.name, look: custom }
  const m = MONSTERS.find(x => x.id === pickId) || MONSTERS[0]
  return { name: m.name, look: m }
}
