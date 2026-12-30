// ── Pictures instead of emojis: real screenshots from each game, or a little drawn token ──
import { PREVIEW_FRAMES } from './previews.js'
import { BY_GAME } from './world/islands.js'
import { petSprite } from './pixelPet.js'
import styles from './Art.module.css'

const BASE = import.meta.env.BASE_URL || '/'
// a game's screenshot (frame 0), or null if we don't have one
export const shotOf = (id) => (id && PREVIEW_FRAMES[id] ? `${BASE}previews/${id}-0.jpg` : null)

// things in the hub that belong to a game get that game's picture
export const BOSS_GAME = { broccoli: 'bob-vs-health-food', sock: 'soggy-sock', kraken: 'deep-trilogy', toaster: 'bolt-buddies', sneeze: 'rabbit-hole', kingcat: 'zombie-cats', homework: 'wings-of-fire', cobweb: 'lights-out-funland' }
export const PET_GAME = { bird: 'mr-pidgy-boi', dino: 'dino-suit-up', bug: 'rootdeep-clicker', sea: 'deep-trilogy', cat: 'zombie-cats' }
export const islandGame = (islId) => (BY_GAME?.[islId] || []).find(id => PREVIEW_FRAMES[id]) || null

const hue = (s) => { let h = 0; for (const ch of String(s || '?')) h = (h * 31 + ch.codePointAt(0)) % 360; return h }
const initials = (s) => String(s || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'

// a game's picture, cropped to a tile
export function GameArt({ id, size = 40, round = false, fill = false, title, className = '' }) {
  const src = shotOf(id), cls = `${round ? styles.round : ''} ${fill ? styles.fill : ''} ${className}`
  if (!src) return <Token label={title || id} size={size} round={round} className={cls} />
  return <img src={src} alt="" draggable="false" className={`${styles.art} ${cls}`} style={{ width: size, height: size }} />
}
// a little colored tile with letters, for things that aren't a game
export function Token({ label, size = 40, round = false, color, className = '' }) {
  const h = color ?? hue(label)
  return <span className={`${styles.token} ${round ? styles.round : ''} ${className}`} style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 40) % 360} 70% 40%))` }} aria-hidden="true">{initials(label)}</span>
}
// drawn symbols that replace common emojis
export function Lock({ size = 20 }) { return <span className={styles.lock} style={{ width: size, height: size }} aria-label="locked" /> }
export function Coin({ size = 18 }) { return <span className={styles.coin} style={{ width: size, height: size }} aria-hidden="true" /> }
export function Star({ size = 18 }) { return <span className={styles.star} style={{ width: size, height: size }} aria-hidden="true" /> }
// for canvas/three.js: load a game's screenshot as an image (or null)
export function shotImage(id) { const src = shotOf(id); if (!src) return null; const img = new Image(); img.src = src; return img }
// gold, silver and bronze medals
export function Medal({ kind = 'gold', size = 22 }) { const c = { gold: ['#fff4a0', '#e8b020'], silver: ['#ffffff', '#a8b0c0'], bronze: ['#ffd0a0', '#b86a30'] }[kind] || ['#fff', '#aaa']; return <span className={styles.medal} style={{ width: size, height: size, background: `radial-gradient(circle at 35% 30%, ${c[0]}, ${c[1]})` }} aria-label={`${kind} medal`} /> }
// drawn game pieces for the hub's little games (a picture URL shows that picture instead)
const PIECES = new Set(['basket', 'bomb', 'star', 'planet', 'rock', 'ufo', 'rocket', 'spiky', 'heart', 'heartEmpty', 'bubble', 'goldBubble', 'pepperoni', 'mushroom', 'pepper', 'cheese', 'dizzy'])
// e can be: a picture URL, a drawn piece name, a floating-thing name, a game id, or an old saved emoji
export function Piece({ e, size = 44 }) {
  if (typeof e === 'string' && /\.(jpg|png|webp)$|^\/|^http/.test(e)) return <img src={e} alt="" draggable="false" className={styles.art} style={{ width: size, height: size }} />
  if (PIECES.has(e)) return <span className={`${styles.piece} ${styles['p_' + e]}`} style={{ width: size, height: size }} aria-hidden="true" />
  if (FLOAT_KINDS.includes(e) || FLOAT_OF[e]) return <Floaty e={e} size={size} />
  return <GameArt id={avatarGame(e)} size={size} round />
}
// take emojis out of text that was saved before (old ideas, old names)
export const noEmoji = (t) => String(t ?? '').replace(/(?![©®™])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}][\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\u{20E3}\p{Extended_Pictographic}]*\s?/gu, '').trim()

// ── Player avatars are pictures from the games ──
// (old saves stored an emoji; each one maps to a game that fits it)
const AVATAR_GAME = { '\u{1f98a}': 'shrink-ray-backyard', '\u{1f438}': 'glimmerdeep-clicker', '\u{1f43c}': 'pixel-pets', '\u{1f981}': 'pixel-beasts', '\u{1f42f}': 'lil-monster-battles', '\u{1f419}': 'deep-trilogy', '\u{1f984}': 'pet-hatchery', '\u{1f432}': 'wings-of-fire', '\u{1f409}': 'wings-of-fire', '\u{1f435}': 'obvious-donkeykong-knockoff', '\u{1f427}': 'snowball-fort', '\u{1f996}': 'dino-suit-up', '\u{1f43b}': 'tailbound', '\u{1f436}': 'dog-man-dash', '\u{1f431}': 'zombie-cats', '\u{1f989}': 'hollowstar', '\u{1f41d}': 'rootdeep-clicker', '\u{1f47d}': 'glow-bug-galaxy', '\u{1f916}': 'bolt-buddies', '\u{1f9d9}': 'wizard-wars', '\u{1f9b8}': 'capeville', '\u{1f988}': 'deep-trilogy', '\u{1f977}': 'hollowish-night', '\u{1f9db}': 'five-nights-at-noahs', '\u{1f9dc}': 'island-escape', '\u{1f9da}': 'world3d', '\u{1f9a9}': 'mr-pidgy-boi', '\u{1f43a}': 'zombie-survival', '\u{1f451}': 'questing-kingdom', '\u{1f642}': 'avatar' }
export function avatarGame(v) {
  if (v && PREVIEW_FRAMES[v]) return v
  const m = AVATAR_GAME[v]; if (m && PREVIEW_FRAMES[m]) return m
  const ids = Object.keys(PREVIEW_FRAMES); return ids[hue(v) % ids.length]
}
export function Avatar({ value, size = 28, className = '' }) { return <GameArt id={avatarGame(value)} size={size} round className={className} /> }

// ── The hub pet, drawn with the hub's pixel-pet sprites ──
export function PetPic({ sprite, size = 48, className = '' }) {
  if (!sprite || sprite === 'egg') return <span className={`${styles.egg} ${className}`} style={{ width: size * 0.78, height: size }} aria-hidden="true" />
  return <img src={petSprite(sprite)} alt="" draggable="false" className={`${styles.pix} ${className}`} style={{ width: size, height: size }} />
}
// pet hats: old saves keep an emoji, so each one has a drawing
const HAT_KIND = { '\u{1f380}': 'bow', '\u{1f9e2}': 'cap', '\u{1f3a9}': 'tophat', '\u{1f576}\u{fe0f}': 'shades', '\u{1f576}': 'shades', '\u{1f451}': 'crown', '\u{1fa96}': 'helmet', '\u{1f393}': 'grad', '\u{1f9d9}': 'wizard', '\u{1f355}': 'pizza' }
const HAT_KINDS = ['bow', 'cap', 'tophat', 'shades', 'crown', 'helmet', 'grad', 'wizard', 'pizza']
export function Hat({ value, size = 26 }) { const v = String(value || '').replace(/^hat:/, ''); const k = HAT_KINDS.includes(v) ? v : HAT_KIND[value] || HAT_KIND[String(value || '').replace(/^hat:/, '')] || 'crown'; return <span className={`${styles.hat} ${styles['hat_' + k]}`} style={{ width: size, height: size * 0.7 }} aria-hidden="true" /> }

// ── Shop items: each one gets a drawing (avatars are game pictures) ──
const SWATCH = { gold: ['#ffe066', '#d8a020'], ice: ['#c8f0ff', '#5ab8e8'], fire: ['#ffd23a', '#e8402a'], rainbow: ['#ff5a5a', '#5a8aff'], galaxy: ['#8a5cff', '#1a1040'], ocean: ['#5ad8ff', '#1a4a9a'], candy: ['#ffb8e0', '#ff5aa8'], jungle: ['#8ae05a', '#1a7a3a'], stars: ['#fff4a0', '#ffc83a'], hearts: ['#ff9ab8', '#ff3a6a'], bubbles: ['#e0f8ff', '#8ad0ff'], snow: ['#ffffff', '#a8d8ff'], coins: ['#fff4b0', '#c8901a'] }
export function ItemArt({ item, size = 40 }) {
  if (item.kind === 'avatar') return <Avatar value={item.id.slice(7)} size={size} />
  if (item.kind === 'hat') return <span className={styles.hatBox} style={{ width: size, height: size }}><Hat value={item.id} size={size * 0.85} /></span>
  const key = item.id.split(':')[1], c = SWATCH[key]
  if (item.game) return <GameArt id={item.game} size={size} />
  if (c) return <span className={styles.swatch} style={{ width: size, height: size, background: key === 'rainbow' ? 'linear-gradient(135deg,#ff5a5a,#ffd23a,#5ae05a,#5a8aff,#c85aff)' : `radial-gradient(circle at 35% 30%, ${c[0]}, ${c[1]})` }} aria-hidden="true" />
  return <Token label={item.name} size={size} />
}

// ── Little drawn things that float, fall or follow the mouse ──
export const FLOAT_KINDS = ['star', 'heart', 'snow', 'leaf', 'bubble', 'balloon', 'petal', 'sparkle', 'fish', 'ghost', 'pumpkin', 'candy', 'gift', 'clover', 'bat', 'butterfly', 'confetti', 'rocket', 'ball', 'fire', 'coin', 'slime']
// old saved themes stored emojis: each one becomes the closest drawing
const FLOAT_OF = { '\u{2b50}': 'star', '\u{1f31f}': 'star', '\u{2728}': 'sparkle', '\u{2764}\u{fe0f}': 'heart', '\u{1f496}': 'heart', '\u{1f495}': 'heart', '\u{1f497}': 'heart', '\u{1f498}': 'heart', '\u{1f49d}': 'heart', '\u{2744}\u{fe0f}': 'snow', '\u{2745}': 'snow', '\u{2746}': 'snow', '\u{26c4}': 'snow', '\u{1f342}': 'leaf', '\u{1f341}': 'leaf', '\u{1f343}': 'leaf', '\u{1f33f}': 'leaf', '\u{1fae7}': 'bubble', '\u{1f388}': 'balloon', '\u{1f338}': 'petal', '\u{1f33c}': 'petal', '\u{1f41f}': 'fish', '\u{1f420}': 'fish', '\u{1f421}': 'fish', '\u{1f47b}': 'ghost', '\u{1f383}': 'pumpkin', '\u{1f36c}': 'candy', '\u{1f36d}': 'candy', '\u{1f9c1}': 'candy', '\u{1f369}': 'candy', '\u{1f381}': 'gift', '\u{1f340}': 'clover', '\u{2618}\u{fe0f}': 'clover', '\u{1f987}': 'bat', '\u{1f98b}': 'butterfly', '\u{1f389}': 'confetti', '\u{1f386}': 'sparkle', '\u{1f387}': 'sparkle', '\u{1f973}': 'confetti', '\u{1f680}': 'rocket', '\u{26bd}': 'ball', '\u{1f525}': 'fire', '\u{1fa99}': 'coin', '\u{1fa90}': 'ball', '\u{2604}\u{fe0f}': 'rocket', '\u{1f99c}': 'butterfly', '\u{1f355}': 'candy', '\u{1f47e}': 'slime', '\u{1f996}': 'leaf', '\u{1f41d}': 'butterfly', '\u{1f308}': 'confetti', '\u{1f382}': 'gift', '\u{1f921}': 'balloon', '\u{1f643}': 'balloon', '\u{1f3ad}': 'confetti' }
export const floatKind = (e) => (FLOAT_KINDS.includes(e) ? e : FLOAT_OF[e] || 'sparkle')
export const floatClass = (e) => `${styles.fl} ${styles['fl_' + floatKind(e)]}`
export function Floaty({ e, size }) { return <span className={floatClass(e)} style={size ? { width: size, height: size } : undefined} aria-hidden="true" /> }

// ── Hub badges: a ribbon medal in the badge's own color ──
export function BadgeArt({ b, on = true, size = 40 }) {
  const h = hue(b.id)
  return (
    <span className={styles.badge} style={{ width: size, height: size, filter: on ? 'none' : 'grayscale(1) opacity(0.45)' }} aria-hidden="true">
      <span className={styles.ribbon} style={{ background: `hsl(${(h + 180) % 360} 70% 50%)` }} />
      <span className={styles.badgeDisc} style={{ background: `radial-gradient(circle at 35% 30%, hsl(${h} 90% 75%), hsl(${h} 70% 40%))`, fontSize: size * 0.32 }}>{initials(b.name)}</span>
    </span>
  )
}
// a cameo character shows the game they come from
export function CameoArt({ c, size = 48 }) { if (c?.id === 'ghost') return <Floaty e="ghost" size={size} />; return c?.from ? <GameArt id={c.from} title={c.name} size={size} round /> : <Token label={c?.name} size={size} round /> }
// an island shows a picture from one of its games
export function IslandArt({ isl, size = 40 }) { const g = islandGame(isl?.id); return g ? <GameArt id={g} size={size} round /> : <Token label={isl?.name} size={size} round /> }
