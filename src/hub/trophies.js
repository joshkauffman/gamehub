// ── Trophy shelf ─────────────────────────────────────────────────────────
// Reads the scores and progress each game already saves in this browser
// and turns them into little shelf entries. Read-only: never writes to a
// game's save. Each reader returns null when there's nothing to show yet.
import { ACHIEVEMENTS } from '../games/totally-scary-horror-game/achievements.js'
import { TOTAL_WINS } from '../games/easy-game/wins.js'
import { LEVELS as GEO_LEVELS } from '../games/geometry-rush/engine.js'

function get(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
function json(key) {
  try { const v = get(key); return v ? JSON.parse(v) : null } catch { return null }
}
function num(key) {
  const v = Number(get(key))
  return Number.isFinite(v) && v > 0 ? v : 0
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// medal: 'gold' | 'silver' | 'bronze' — how far along you are
const medal = (frac) => (frac >= 1 ? 'gold' : frac >= 0.5 ? 'silver' : 'bronze')

const READERS = {
  'totally-scary-horror-game': () => {
    const p = json('totallyScaryHorrorGame.progress.v1')
    if (!p) return null
    const got = Object.keys(p.achievements || {}).length
    const best = (p.records || []).filter(r => r.startFloor === 1).sort((a, b) => a.seconds - b.seconds)[0]
    if (!got && !best) return null
    return { medal: medal(got / ACHIEVEMENTS.length), stats: [`🏆 ${got}/${ACHIEVEMENTS.length} achievements`, best ? `⏱️ best escape ${fmtTime(best.seconds)}` : null] }
  },
  'easy-game': () => {
    const wins = json('easy-game-wins-v1')
    if (!wins?.length) return null
    return { medal: medal(wins.length / TOTAL_WINS), stats: [`🏆 ${wins.length}/${TOTAL_WINS} secret wins`] }
  },
  'retro-arcade': () => {
    const s = json('retro-arcade-high-scores-v1')
    const e = s && Object.entries(s).sort((a, b) => b[1] - a[1])
    if (!e?.length) return null
    return { medal: medal(e.length / 9), stats: [`🕹️ ${e.length} cabinets played`, `⭐ top score ${e[0][1].toLocaleString()}`] }
  },
  'geometry-rush': () => {
    const best = num('geometry-rush-best'), lv = json('geometry-rush-levels-complete') || []
    if (!best && !lv.length) return null
    return { medal: medal(lv.length / GEO_LEVELS.length), stats: [lv.length ? `✅ ${lv.length}/${GEO_LEVELS.length} levels beaten` : null, best ? `⭐ best ${best}` : null] }
  },
  'orbit-maze': () => {
    const t = json('orbit-maze-2d-best-times')
    const v = t && Object.values(t)
    if (!v?.length) return null
    return { medal: medal(v.length / 5), stats: [`🌀 ${v.length} mazes solved`, `⏱️ fastest ${fmtTime(Math.min(...v))}`] }
  },
  'kaboom-corral': () => {
    const s = json('kaboom-corral-stats-v1')
    if (!s?.gamesPlayed) return null
    return { medal: medal(s.gamesWon / 10), stats: [`💥 ${s.gamesWon} wins`, `🎮 ${s.gamesPlayed} games`] }
  },
  'snack-squad': () => {
    const s = json('snackSquadSaveV1')
    const kinds = s?.owned ? Object.keys(s.owned).filter(k => s.owned[k] > 0).length : 0
    if (!kinds) return null
    return { medal: medal(kinds / 60), stats: [`🍪 ${kinds} different cards`, `🪙 ${s.coins} coins`] }
  },
  'questing-kingdom': () => {
    const s = json('questing-kingdom-v1')
    if (!s || !s.level) return null
    return { medal: s.level >= 10 ? 'gold' : s.level >= 5 ? 'silver' : 'bronze', stats: [`⚔️ level ${s.level} ${s.name}`, `📜 ${(s.quests?.done || []).length} quests done`] }
  },
  'wizard-wars': () => {
    const s = json('wizard-wars-v1')
    if (!s || !s.found || !Object.keys(s.found).length) return null
    const lands = Object.keys(s.beaten || {}).length
    return { medal: s.beaten?.orc ? 'gold' : lands >= 3 ? 'silver' : 'bronze', stats: [`🗺️ ${lands}/6 lands saved`, `📖 ${Object.keys(s.found).length} spells found`] }
  },
  'the-game': () => {
    const s = json('the-game-v1')
    if (!s || !s.deepest) return null
    return { medal: s.deepest >= 16 ? 'gold' : s.deepest >= 8 ? 'silver' : 'bronze', stats: [`📺 game #${s.deepest} deep`, '🏆 You can\'t win.'] }
  },
  'rabbit-hole': () => {
    const s = json('rabbit-hole-v1')
    if (!s || !s.best) return null
    return { medal: s.best >= 20 ? 'gold' : s.best >= 10 ? 'silver' : 'bronze', stats: [`🕳️ ${s.best} ads deep`, `🤪 ${(s.seen || []).length} weird things seen`] }
  },
  'nobody-knows': () => {
    const s = json('nobody-knows-v1')
    if (!s || !s.built) return null
    const secrets = Object.keys(s.secrets || {}).length, endings = Object.keys(s.endings || {}).length
    return { medal: endings >= 3 || secrets >= 21 ? 'gold' : endings || secrets >= 8 ? 'silver' : 'bronze', stats: [`🔍 ${secrets} / 21 secrets`, `🌀 ${endings} / 6 endings`] }
  },
  'island-escape': () => {
    const s = json('island-escape-v1')
    if (!s || !s.xp) return null
    const bosses = Object.keys(s.beaten || {}).length
    return { medal: s.escaped ? 'gold' : bosses ? 'silver' : 'bronze', stats: [s.escaped ? '🏠 Escaped the island!' : `📅 Day ${s.day}`, `${{ frost: '❄️ Frostbite Isle', ember: '🌋 Ember Isle', jungle: '🌿 Jungle Ruins' }[s.island] || '🏝️ Driftwood Isle'} · 🏆 ${bosses} / 2 bosses`] }
  },
  'bob-vs-health-food': () => {
    const s = json('bob-vs-health-food-v1')
    if (!s) return null
    return { medal: s.done ? (s.got?.chips?.length >= 5 ? 'gold' : 'silver') : 'bronze', stats: [`🍬 ${s.candy} candy`, s.done ? '👑 King Broccoli beaten' : `✨ ${s.got?.chips?.length || 0} / 5 golden chips`] }
  },
  'pixelvale-legends': () => {
    const s = json('pixelvale-legends-v1')
    if (!s) return null
    const bosses = (s.beaten || []).length
    return { medal: bosses >= 5 ? 'gold' : bosses >= 2 ? 'silver' : 'bronze', stats: [`🗡️ Lv ${s.lvl} ${s.cls}`, `👑 ${bosses} / 5 bosses`] }
  },
  'pixel-beasts': () => {
    const s = json('pixel-beasts-v1')
    if (!s) return null
    const cups = Object.keys(s.trophies || {}).length, mons = (s.monsters || []).length
    if (!cups && mons <= 4) return null
    return { medal: s.bossBeaten ? 'gold' : cups >= 2 ? 'silver' : 'bronze', stats: [`🏆 ${cups} / 4 cups`, `👾 ${mons} / 12 monsters`, s.bossBeaten ? '🚪 escaped the game!' : null].filter(Boolean) }
  },
  'five-nights-at-noahs': () => {
    const s = json('five-nights-at-noahs-v1')
    const n = s?.cleared ? Object.keys(s.cleared).length : 0
    if (!n) return null
    return { medal: n >= 5 ? 'gold' : n >= 3 ? 'silver' : 'bronze', stats: [`🌙 ${n} / 5 nights survived`] }
  },
  'twisted-fort': () => {
    const s = json('twisted-fort-v1')
    if (!s || (!s.wins && !s.best)) return null
    const w = s.wins || {}
    return { medal: w.survive || w.escape ? 'gold' : (s.best || 0) >= 10 ? 'silver' : 'bronze', stats: [w.survive ? `🏆 saved the fort ×${w.survive}` : null, w.escape ? `🌀 escaped ×${w.escape}` : null, s.best ? `♾️ endless best: wave ${s.best}` : null].filter(Boolean) }
  },
  'soggy-sock': () => {
    const s = json('soggy-sock-save-v1')
    if (!s) return null
    const bosses = Object.keys(s.bosses || {}).length
    if (s.champion) return { medal: 'gold', stats: ['🏆 Royal Pet Show CHAMPION!', `📖 ${s.dex.length}/17 forms`] }
    return { medal: bosses >= 4 ? 'silver' : medal(s.dex.length / 6), stats: [`🧦 ${s.name} · Lv ${s.level}`, `📖 ${s.dex.length}/17 forms`, bosses ? `👑 ${bosses}/7 bosses` : null].filter(Boolean) }
  },
  'mr-pidgy-boi': () => {
    const s = json('mr-pidgy-boi-save-v1')
    if (!s) return null
    const built = (s.lots || []).filter(b => b && !b.broken).length
    const missions = s.stats?.missions || 0
    return { medal: missions >= 11 ? 'gold' : missions >= 5 ? 'silver' : 'bronze', stats: [`🏙️ ${built} buildings`, `📋 ${missions}/11 quests`, s.flags?.frankBeaten ? '🌀 escaped the Shadow City!' : null].filter(Boolean) }
  },
  'mr-hoppypants': () => {
    const s = json('mr-hoppypants-save-v1')
    if (!s) return null
    const crafted = s.stats?.crafted || 0
    const bosses = ['boss1', 'boss2', 'boss3', 'boss4', 'boss5'].filter(f => s.flags?.[f]).length
    if (s.flags?.boss5) return { medal: 'gold', stats: ['🍡 BEAT THE WHOLE GAME!', `🔨 ${crafted} things forged`] }
    return { medal: bosses >= 4 ? 'gold' : bosses >= 1 ? 'silver' : medal(crafted / 8), stats: [bosses ? `👑 ${bosses} boss${bosses > 1 ? 'es' : ''} beaten` : '🐰 still exploring Frostcap', `🔨 ${crafted} things forged`] }
  },
  'dino-suit-up': () => {
    const s = json('dino-suit-up-save-v1')
    if (!s) return null
    const n = (s.bossesDefeated || 0)
    return { medal: s.won ? 'gold' : medal(n / 6), stats: [s.won ? '👑 won the game!' : `🦖 suit tier ${s.player?.suitTier ?? 0}`, `💀 ${n} bosses beaten`] }
  },
  'lil-monster-battles': () => {
    const u = json('lilMonsterBattlesUnlocks')
    if (!u?.length) return null
    return { medal: medal(u.length / 4), stats: [`🐉 ${u.length}/4 legendaries unlocked`] }
  },
  'obvious-crossyroad-knockoff': () => {
    const h = num('obvious-crossyroad-knockoff:high-score')
    return h ? { medal: medal(h / 100), stats: [`🐔 best ${h} hops`] } : null
  },
  'flappy-goose': () => {
    const h = num('flappyGooseHigh')
    return h ? { medal: medal(h / 50), stats: [`🪿 high score ${h}`] } : null
  },
  'snake-clash': () => {
    const h = num('snakeClashHigh'), c = num('snakeClashCoins')
    return h ? { medal: medal(h / 300), stats: [`🐍 high score ${h}`, c ? `🪙 ${c} coins` : null] } : null
  },
  'school-prep': () => {
    const h = json('school-prep:history')
    if (!h?.length) return null
    const best = Math.max(...h.map(r => r.percent || 0))
    return { medal: medal(best / 100), stats: [`📝 ${h.length} rounds`, `⭐ best ${Math.round(best)}%`] }
  },
  'loot-and-scoot': () => {
    const s = json('loot-and-scoot-v1')
    if (!s?.jobsDone) return null
    return { medal: medal(s.jobsDone / 20), stats: [`💰 ${s.jobsDone} jobs done`, `💵 $${(s.cash || 0).toLocaleString()}`] }
  },
  'treasure-dig': () => {
    const s = json('treasure-dig-v1')
    const st = s?.stars ? Object.values(s.stars) : []
    if (!st.length) return null
    const total = st.reduce((a, b) => a + b, 0)
    return { medal: medal(total / 12), stats: [`🏝️ ${st.length}/4 islands`, `⭐ ${total}/12 stars`] }
  },
  'intergalactic-poker': () => {
    const w = num('intergalactic-poker-wallet')
    return w ? { medal: medal(w / 5000), stats: [`🪐 ${w.toLocaleString()} chips`] } : null
  },
}

export function readShelf(catalog) {
  const out = []
  for (const [id, read] of Object.entries(READERS)) {
    if (!catalog[id]) continue
    let r = null
    try { r = read() } catch { r = null }
    if (r) out.push({ id, game: catalog[id], medal: r.medal, stats: r.stats.filter(Boolean) })
  }
  const rank = { gold: 0, silver: 1, bronze: 2 }
  return out.sort((a, b) => rank[a.medal] - rank[b.medal])
}

// Which games have a shelf reader, and one game's current entry (or null) —
// the daily challenge compares these to spot a new record.
export const TROPHY_GAMES = Object.keys(READERS)
export function readTrophy(id) {
  try { const r = READERS[id]?.(); return r ? { medal: r.medal, stats: r.stats.filter(Boolean) } : null } catch { return null }
}
