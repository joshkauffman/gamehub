// ── My Dragon: design your own dragon (or a hybrid), level it up, and maybe be born with a rare gift ──
import { TRIBES, getTribe } from './constants.js'
import { pkey } from '../../hub/profiles.js'

export const HORNS = [['long', 'Long and swept back'], ['curl', 'Curly'], ['small', 'Little nubs'], ['thick', 'Big and thick'], ['jagged', 'Jagged'], ['crystal', 'Crystal']]
export const WINGS = [['plain', 'Plain'], ['stripes', 'Stripes'], ['spots', 'Spots'], ['fade', 'Fade'], ['stars', 'Starry']]
export const SWATCHES = [0xd6472c, 0xff8a3a, 0xffd23a, 0x8ad84a, 0x3a8a3a, 0x2c8fc9, 0x8fe0ff, 0xbfe6ff, 0x6a4ab8, 0xd85fd0, 0xff8fa3, 0x8a6a42, 0xe0c375, 0x2a2a30, 0xf4f0e8, 0x8a96a8]
// very rare gifts a dragon can be born with
export const GIFTS = {
  animus: { e: '🪄', name: 'Animus', chance: 0.03, desc: 'You can enchant things! Press T for a burst of magic: super speed when flying, and healing in battle.' },
  future: { e: '🔮', name: 'Future-Seer', chance: 0.04, desc: 'You can see what is coming. An arrow shows you where the next treasure is, and enemy attacks look slow to you.' },
  mind: { e: '🧠', name: 'Mind-Reader', chance: 0.04, desc: 'You can hear what dragons are thinking. You know when an enemy is about to attack, and you can sense every treasure on your map.' },
  brightest: { e: '🌕', name: 'Born on the Brightest Night', chance: 0.015, desc: 'All three moons were full when you hatched! You can see the future AND read minds, and you glow a little.' },
}
export function rollGift() { const r = Math.random(); let acc = 0; for (const [k, G] of Object.entries(GIFTS).reverse()) { acc += G.chance; if (r < acc) return k } return null }
// animus-touched treasures hidden in the Dragon Lands
export const ITEMS = {
  ring: { e: '💍', name: 'Ring of Shadows', desc: 'Your breath attacks turn you invisible for a moment.', x: -60, y: 58, z: -370 },
  bracelet: { e: '📿', name: 'Swift Bracelet', desc: 'You fly 15% faster.', x: 10, y: 150, z: -215 },
  charm: { e: '🛡️', name: 'Scale Charm', desc: 'You take 20% less damage.', x: 470, y: 8, z: 40 },
  gem: { e: '💎', name: 'Healing Gem', desc: 'You slowly heal during battles.', x: -1260, y: 24, z: 210 },
  earring: { e: '🔥', name: 'Flame Earring', desc: 'Your breath attacks hit 25% harder.', x: 60, y: 52, z: 790 },
}
// what you get at each level
export const LEVEL_UNLOCKS = { 3: '⚡ Mega Boost: Q boost is even faster', 5: '🌪️ Roar: press R to roar and scare everything nearby', 8: '💥 Power Breath: bigger, stronger breath attacks', 10: '👑 Legend: your dragon glows like a hero' }
export const xpFor = (lvl) => 100 * lvl * (lvl + 1) / 2 // total XP to reach the next level
export function levelOf(xp) { let l = 1; while (xp >= xpFor(l) && l < 30) l++; return l }

const KEY = () => pkey('wof-mydragon-v1')
export function loadMine() { try { return JSON.parse(localStorage.getItem(KEY()) || 'null') } catch { return null } }
export function saveMine(p) { try { localStorage.setItem(KEY(), JSON.stringify(p)) } catch { /* full */ } registerMine(p) }
export function addXp(n) { const p = loadMine(); if (!p) return null; const before = levelOf(p.xp || 0); p.xp = (p.xp || 0) + n; saveMine(p); const after = levelOf(p.xp); return after > before ? after : null }
export function addItem(id) { const p = loadMine(); if (!p) return; p.items = [...new Set([...(p.items || []), id])]; saveMine(p) }

// turn the profile into a playable tribe called 'mine'
export function registerMine(p) {
  const i = TRIBES.findIndex(t => t.key === 'mine'); if (i >= 0) TRIBES.splice(i, 1)
  if (!p) return null
  const A = getTribe(p.base), B = p.hybrid ? getTribe(p.hybrid) : null, lvl = levelOf(p.xp || 0), items = p.items || []
  const avg = (f) => (B ? (f(A) + f(B)) / 2 : f(A))
  const dmg = (1 + (lvl - 1) * 0.05) * (items.includes('earring') ? 1.25 : 1) * (p.gift === 'brightest' ? 1.1 : 1)
  const scaleB = (b) => b && { ...b, damage: Math.round(b.damage * dmg), radius: b.radius * (lvl >= 8 ? 1.3 : 1), camo: items.includes('ring') ? 1.2 : b.camo }
  const breaths = [A.breath, B?.breath].filter(Boolean).map(scaleB)
  const T = {
    key: 'mine', name: p.name || 'My Dragon', icon: '🐉', color: p.color, accent: p.accent, mine: true,
    desc: `${A.name}${B ? ` + ${B.name} hybrid` : ''} · Level ${lvl}`,
    maxHp: Math.round(avg(t => t.maxHp) + (lvl - 1) * 5), speedMult: avg(t => t.speedMult) * (1 + (lvl - 1) * 0.02) * (items.includes('bracelet') ? 1.15 : 1),
    claw: { ...A.claw, damage: Math.round(A.claw.damage * dmg) },
    breath: breaths.length ? { ...breaths[0], alt: breaths.length > 1 ? breaths : null } : null,
    charge: breaths.length ? null : A.charge, fireResist: A.fireResist || B?.fireResist,
    resist: items.includes('charm') ? 0.2 : 0, regen: items.includes('gem') ? 1.5 : 0,
    animus: p.gift === 'animus', foresight: p.gift === 'future' || p.gift === 'brightest', mindread: p.gift === 'mind' || p.gift === 'brightest',
    look: { base: p.base, hybrid: p.hybrid, horns: p.horns, wing: p.wing, eye: p.eye, bright: p.gift === 'brightest' || lvl >= 10 },
    level: lvl,
  }
  TRIBES.push(T)
  return T
}
registerMine(loadMine())
