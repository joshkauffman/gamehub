// ── Pixelvale Legends — the hero: stats, skills, leveling ───────────────
import { RACES, CLASSES, GEAR, XP_FOR } from './data.js'

// ── the hero ──────────────────────────────────────────────────────────
export function newHero(name, race, cls) {
  const h = { name, race, cls, lvl: 1, xp: 0, gold: 30, gear: { weapon: 0, armor: 0 }, items: { potion: 3, ether: 1 }, level: 0, beaten: [], cleared: [] }
  Object.assign(h, statsFor(h))
  h.hp = h.maxHp; h.mp = h.maxMp
  return h
}
export function statsFor(h) {
  const c = CLASSES[h.cls], r = RACES[h.race], L = h.lvl - 1
  const s = (k) => Math.round(c.base[k] + c.grow[k] * L + r.bonus[k])
  return {
    maxHp: Math.max(10, s('hp')), maxMp: Math.max(4, s('mp')),
    atk: Math.max(1, s('atk') + GEAR.weapon[h.gear.weapon].atk), mag: Math.max(1, s('mag') + Math.round(GEAR.weapon[h.gear.weapon].atk * 0.6)),
    def: Math.max(0, s('def') + GEAR.armor[h.gear.armor].def), spd: Math.max(1, s('spd')),
  }
}
export function skillsFor(h) {
  const list = CLASSES[h.cls].skills.filter(([, lv]) => h.lvl >= lv).map(([id]) => id)
  return [...list, RACES[h.race].skill]
}
// Adds XP; returns the list of level-ups (with new skills) that happened.
export function gainXp(h, xp) {
  h.xp += Math.round(xp * (RACES[h.race].xpMul || 1))
  const ups = []
  while (h.xp >= XP_FOR(h.lvl) && h.lvl < 30) {
    h.xp -= XP_FOR(h.lvl)
    const before = skillsFor(h)
    h.lvl++
    Object.assign(h, statsFor(h))
    h.hp = h.maxHp; h.mp = h.maxMp
    const learned = skillsFor(h).filter(id => !before.includes(id))
    ups.push({ lvl: h.lvl, learned })
  }
  return ups
}

