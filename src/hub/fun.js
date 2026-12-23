// ── Just-for-fun hub features ────────────────────────────────────────────
// The weekly Hub Boss, crossover cameos, the Mystery Box of the Day,
// April-Fools Mode and the secret mini-games' best scores. Saved per player.
import { pkey } from './profiles.js'
import { dayKey } from './playStats.js'

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(pkey(k))) ?? d } catch { return d } }
const store = (k, v) => { try { localStorage.setItem(pkey(k), JSON.stringify(v)) } catch { /* storage unavailable */ } }
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

// Weeks start on Mondays (2024-01-01 was a Monday).
export const weekNo = (d = new Date()) => Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(2024, 0, 1)) / (7 * 864e5))
export const daysLeftInWeek = () => 7 - ((new Date().getDay() + 6) % 7)

// ── The Hub Boss ──
// Every second you spend in ANY game hurts it, and each different game you
// play this week lands a big combo hit.
export const BOSS_HP = 1500
export const NEW_GAME_HIT = 120
export const BOSSES = [
  { id: 'broccoli', name: 'MEGA BROCCOLI', emoji: '🥦', color: '#3a9a3a', taunt: 'Eat your vegetables! ALL OF THEM! FOREVER!', hit: 'Bob would be proud!' },
  { id: 'sock', name: 'The Sock Monster', emoji: '🧦', color: '#c85ad8', taunt: 'I ate every left sock in the world. You\'re next!', hit: 'The Sock Monster is unravelling!' },
  { id: 'kraken', name: 'The Glitch Kraken', emoji: '🐙', color: '#29c4ff', taunt: 'I wIlL gLiTcH aLl YoUr GaMeS!', hit: 'Its tentacles are going pixelly!' },
  { id: 'toaster', name: 'Robo-Toaster 3000', emoji: '🤖', color: '#ff8a2a', taunt: 'BEEP BOOP. I WILL TOAST YOUR HIGH SCORES.', hit: 'Its toast is getting burnt!' },
  { id: 'sneeze', name: 'The Giant Sneeze Cloud', emoji: '🤧', color: '#9ab8d8', taunt: 'AH… AH… AHHH… I\'m gonna sneeze on the whole GameHub!', hit: 'It\'s running out of sneezes!' },
  { id: 'kingcat', name: 'King Zombie Cat', emoji: '😼', color: '#7bd13a', taunt: 'Mrrrraaaains… I mean MEOW. Bow to your king!', hit: 'Mr. Chubbs is cheering for you!' },
  { id: 'homework', name: 'The Homework Dragon', emoji: '🐉', color: '#d82a1a', taunt: 'ROAR! Do 10,000 math problems before bedtime!', hit: 'Its homework pile is shrinking!' },
  { id: 'cobweb', name: 'Captain Cobweb', emoji: '🕷️', color: '#5a5a6a', taunt: 'I\'ll cover every game in sticky webs!', hit: 'The webs are breaking!' },
]
export const bossOfWeek = (w = weekNo()) => BOSSES[((w % BOSSES.length) + BOSSES.length) % BOSSES.length]
const BOSS_KEY = 'gamehub-boss'
export function loadBoss() {
  const w = weekNo(), s = load(BOSS_KEY, null)
  if (s && s.week === w) return s
  return { week: w, dmg: 0, games: [], seen: 0, claimed: false, pokes: { day: '', n: 0 }, lastWeek: s && s.week === w - 1 ? { boss: bossOfWeek(w - 1).id, won: s.dmg >= BOSS_HP } : null }
}
export function hitBoss(n, game) {
  const s = loadBoss()
  if (s.dmg >= BOSS_HP) return s
  let add = n
  if (game && !s.games.includes(game)) { s.games = [...s.games, game]; add += NEW_GAME_HIT }
  s.dmg = Math.min(BOSS_HP, s.dmg + add)
  store(BOSS_KEY, s)
  return s
}
export const POKES_PER_DAY = 40
export function pokeBoss() {
  const s = loadBoss(), today = dayKey()
  if (s.pokes.day !== today) s.pokes = { day: today, n: 0 }
  if (s.pokes.n >= POKES_PER_DAY || s.dmg >= BOSS_HP) return null
  s.pokes.n++; s.dmg = Math.min(BOSS_HP, s.dmg + 1)
  store(BOSS_KEY, s)
  return s
}
export function markBossSeen() { const s = loadBoss(); s.seen = s.dmg; store(BOSS_KEY, s); return s }
export function claimBoss() { const s = loadBoss(); s.claimed = true; store(BOSS_KEY, s); return s }

// ── Crossover cameos ──
// While you play, characters from OTHER games sometimes peek in. Catch them!
export const CAMEOS = [
  { id: 'chubbs', name: 'Mr. Chubbs', emoji: '🐱', from: 'zombie-cats', line: 'Have you seen any zombie cats around here?' },
  { id: 'bob', name: 'Bob', emoji: '🍔', from: 'bob-vs-health-food', line: 'Hide me! The broccoli is coming!' },
  { id: 'sock', name: 'Soggy Sock', emoji: '🧦', from: 'soggy-sock', line: 'Squish squish. I\'m the ugliest pet ever!' },
  { id: 'pidgy', name: 'Mr. Pidgy Boi', emoji: '🐦', from: 'mr-pidgy-boi', line: 'Coo! I\'m on a break from building New York.' },
  { id: 'hoppy', name: 'Mr. Hoppypants', emoji: '🐰', from: 'mr-hoppypants', line: 'Wrong moon! Which way to the forge?' },
  { id: 'goose', name: 'Flappy Goose', emoji: '🪿', from: 'flappy-goose', line: 'HONK! Flap flap flap!' },
  { id: 'fen', name: 'Fen the Frog Knight', emoji: '🐸', from: 'deep-trilogy', line: 'Ribbit! Is this another Deep world?' },
  { id: 'nova', name: 'Nova the Glow Wizard', emoji: '🧙', from: 'glow-bug-galaxy', line: 'My glow bugs got lost. Have you seen them?' },
  { id: 'firefly', name: 'The Funland Firefly', emoji: '✨', from: 'lights-out-funland', line: 'Shhh… the lights are off over in Funland.' },
  { id: 'dino', name: 'Suit-Up Dino', emoji: '🦖', from: 'dino-suit-up', line: 'RAWR! Like my new suit?' },
  { id: 'dogman', name: 'Dog Man', emoji: '🐶', from: 'dog-man-dash', line: 'Woof! Supa Buddies, assemble!' },
  { id: 'snake', name: 'Snake Clash Snake', emoji: '🐍', from: 'snake-clash', line: 'Sssso many games! I want to eat them all!' },
  { id: 'monster', name: 'Nobody Knows Glitch Monster', emoji: '👾', from: 'nobody-knows', line: 'Nobody knows I\'m here… except you!' },
  { id: 'wizard', name: 'Wizard Wars Wizard', emoji: '🪄', from: 'wizard-wars', line: 'Fire + ice = steam! Wanna see?' },
  { id: 'racer', name: 'Racer Rex', emoji: '🏎️', from: 'redline', line: 'Vroom! Race you to the summit!' },
  { id: 'ghost', name: 'The Hub Ghost', emoji: '👻', from: null, line: 'Boo! I go EVERYWHERE.' },
]
const CAMEO_KEY = 'gamehub-cameos'
export const loadCameos = () => load(CAMEO_KEY, {})
export function catchCameo(id, game) { const c = loadCameos(); const first = !c[id]; if (first) { c[id] = { at: Date.now(), game }; store(CAMEO_KEY, c) } return first }
export const cameoFor = (game) => pick(CAMEOS.filter(c => c.from !== game))

// ── Mystery Box of the Day ──
export const TWISTS = [
  { id: 'upside', name: 'Upside down', icon: '🙃', desc: 'The whole game is upside down!' },
  { id: 'mirror', name: 'Mirror world', icon: '🪞', desc: 'Everything is flipped left-to-right.' },
  { id: 'rainbow', name: 'Rainbow mode', icon: '🌈', desc: 'The colours keep changing.' },
  { id: 'oldmovie', name: 'Old movie', icon: '🎞️', desc: 'Like a really old black-and-white film.' },
  { id: 'tiny', name: 'Tiny TV', icon: '📺', desc: 'The game shrank onto a tiny TV!' },
  { id: 'wobbly', name: 'Wobbly', icon: '🍮', desc: 'The screen wobbles like jelly.' },
  { id: 'underwater', name: 'Underwater', icon: '🐠', desc: 'Blub blub. Everything is under the sea.' },
  { id: 'inverted', name: 'Opposite colours', icon: '🔄', desc: 'Black is white and white is black!' },
]
export const MYSTERY_SECONDS = 120, MYSTERY_COINS = 25
const MYSTERY_KEY = 'gamehub-mystery'
export function loadMystery() { const s = load(MYSTERY_KEY, null); return s && s.day === dayKey() ? s : { day: dayKey(), opened: false } }
export function openMystery(games) {
  const s = { day: dayKey(), opened: true, game: pick(games).id, twist: pick(TWISTS).id, played: 0, done: false, on: true }
  store(MYSTERY_KEY, s)
  return s
}
export function saveMystery(s) { store(MYSTERY_KEY, s) }

// ── April-Fools Mode ── (on by itself on April 1st, unless you turn it off)
const FOOLS_KEY = 'gamehub-fools'
export function foolsOn() {
  const s = load(FOOLS_KEY, {}), d = new Date(), april1 = d.getMonth() === 3 && d.getDate() === 1
  if (s.offDay === dayKey()) return false
  return !!s.on || april1
}
export function setFools(on) { store(FOOLS_KEY, on ? { on: true } : { on: false, offDay: dayKey() }) }

// ── Secret mini-game best scores ──
const BEST_KEY = 'gamehub-mini-best'
export const loadBests = () => load(BEST_KEY, {})
export function saveBest(id, n) { const b = loadBests(); if (n > (b[id] || 0)) { b[id] = n; store(BEST_KEY, b); return true } return false }
