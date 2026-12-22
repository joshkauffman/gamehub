// ── Trophy Room ── a room full of trophies for everything you've done in
// GameHub: games tried, time played, streaks, coins, pets, and things you made.
// Read-only: it only looks at what the games already saved.
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Page, kit, load } from '../idea-kit/Kit.jsx'
import { CATEGORIES, SECRET_GAMES } from '../../pages/Home.jsx'
import { loadStats, summarize, fmtDuration } from '../../hub/playStats.js'
import { readShelf } from '../../hub/trophies.js'
import { BADGES, loadBadges } from '../../hub/badges.js'
import { loadWallet } from '../../hub/coins.js'
import { loadPixelPets, PIXEL_PETS } from '../../hub/pixelPet.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import styles from './TrophyRoom.module.css'

// a little pixel trophy cup
const CUP = { gold: ['#ffcd75', '#e0a030', '#fff6b0'], silver: ['#d8e0e8', '#94b0c2', '#ffffff'], bronze: ['#ef9a57', '#b8642a', '#ffd0a0'], none: ['#4a4a5a', '#3a3a4a', '#5a5a6a'] }
const cupUrls = {}
function cupUrl(kind) {
  if (cupUrls[kind]) return cupUrls[kind]
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), [m, d, l] = CUP[kind]
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  P(3, 1, 10, 6, m); P(4, 7, 8, 2, m); P(6, 9, 4, 2, d); P(7, 11, 2, 1, d); P(4, 12, 8, 3, d); P(5, 12, 6, 1, m); P(1, 2, 2, 4, d); P(13, 2, 2, 4, d); P(0, 2, 1, 3, d); P(15, 2, 1, 3, d); P(4, 2, 2, 4, l); P(3, 1, 10, 1, l)
  return (cupUrls[kind] = c.toDataURL())
}
const tier = (n, [b, s, g]) => (n >= g ? 'gold' : n >= s ? 'silver' : n >= b ? 'bronze' : 'none')
const nextGoal = (n, goals) => goals.find(x => n < x)

export default function TrophyRoom() {
  const [filter, setFilter] = useState('all')
  const data = useMemo(() => {
    const games = [...CATEGORIES.flatMap(c => c.games), ...SECRET_GAMES]
    const catalog = Object.fromEntries(games.map(g => [g.id, g]))
    const sum = summarize(loadStats(), catalog), wallet = loadWallet(), pets = loadPixelPets()
    const gb = load('glowbug-save-v1', null), monsters = load('monster-builder-v1', []), anims = load('animation-station-v1', [])
    const robot = load('robot-coding-progress-v1', {}), hatch = load('pet-hatchery-v1', { pets: [] })
    const petCount = UNLOCK_ALL ? (load('gamehub-pixel-pet', {}).owned || ['pup']).length : pets.owned.length
    // [group, icon, name, how far, [bronze, silver, gold goals], what it counts]
    const T = [
      ['play', '🎮', 'Game Explorer', sum.tried, [1, 10, 25], 'different games tried'],
      ['play', '⏱️', 'Playtime', Math.floor(sum.seconds / 60), [10, 60, 300], 'minutes played'],
      ['play', '🔥', 'Streak', sum.best, [3, 7, 14], 'days in a row (best)'],
      ['play', '🕹️', 'Button Masher', sum.plays, [10, 50, 200], 'games started'],
      ['coins', '🪙', 'Coin Collector', wallet.total, [50, 250, 1000], 'coins earned'],
      ['coins', '🐾', 'Pet Friend', petCount, [2, 10, Object.keys(PIXEL_PETS).length], 'pixel pets adopted'],
      ['coins', '🏅', 'Sticker Book', Object.keys(loadBadges()).length, [1, 3, BADGES.length], 'badges'],
      ['make', '🎬', 'Animator', anims.length, [1, 3, 10], 'animations made'],
      ['make', '🧌', 'Monster Maker', monsters.length, [1, 5, 15], 'monsters built'],
      ['make', '🃏', 'Card Inventor', load('glowbug-custom-cards', []).length, [1, 3, 8], 'cards designed'],
      ['make', '🎵', 'Composer', load('music-maker-songs-v1', []).length, [1, 3, 8], 'songs saved'],
      ['make', '🎙️', 'Sound Storyteller', load('sound-lab-stories-v1', []).length, [1, 3, 6], 'sound stories'],
      ['make', '🧱', 'Level Designer', load('level-maker-v1', []).length, [1, 3, 8], 'levels made'],
      ['make', '⛳', 'Golf Course Designer', load('mini-golf-v1', []).length, [1, 3, 6], 'golf holes made'],
      ['make', '🏎️', 'Track Builder', load('race-tracks-v1', []).length, [1, 3, 6], 'race tracks made'],
      ['make', '🛰️', 'Space Architect', (load('space-station-v1', {}).rooms || []).length, [3, 10, 25], 'space station rooms'],
      ['win', '🤖', 'Robot Coder', Object.keys(robot).length, [1, 5, 10], 'robot levels solved'],
      ['win', '⭐', 'Perfect Coder', Object.values(robot).filter(s => s === 3).length, [1, 5, 10], 'robot levels with 3 stars'],
      ['win', '🥚', 'Pet Parent', (hatch.pets || []).filter(p => p.growth >= 60).length, [1, 3, 6], 'hatchery pets grown up'],
      ['win', '🐞', 'Glow Wizard', gb?.level || 0, [3, 8, 15], 'Glow Bug Galaxy level'],
      ['win', '🏆', 'Best Card Haver', gb ? Object.keys(gb.badges || {}).length + (gb.beatMaster ? 1 : 0) : 0, [1, 4, 5], 'Card Captains (and the Card Master) beaten'],
      ['win', '🌟', 'Star Finder', gb?.stars || 0, [5, 15, 24], 'Glow Bug Galaxy stars'],
    ].map(([group, icon, name, n, goals, what]) => ({ group, icon, name, n: n || 0, goals, what, medal: tier(n || 0, goals), next: nextGoal(n || 0, goals) }))
    return { T, sum, shelf: readShelf(catalog), badges: loadBadges() }
  }, [])
  const { T, sum, shelf, badges } = data
  const got = T.filter(t => t.medal !== 'none').length, golds = T.filter(t => t.medal === 'gold').length
  const shown = T.filter(t => filter === 'all' || t.group === filter)
  return <Page title="🏆 Trophy Room" about="Every trophy you've earned in GameHub, all in one place. Gold means you totally did it!" theme={{ '--bg': '#2a1a2a', '--accent': '#ffcd75' }}>
    <div className={styles.summary}><span>🏆 <b>{got}</b> of {T.length} trophies</span><span>🥇 <b>{golds}</b> gold</span><span>🎮 {sum.tried} games tried</span><span>⏱️ {fmtDuration(sum.seconds)} played</span><span>🔥 best streak {sum.best} days</span></div>
    <div className={kit.row}>{[['all', 'All'], ['play', '🎮 Playing'], ['coins', '🪙 Collecting'], ['make', '🎨 Making'], ['win', '⭐ Winning']].map(([k, l]) => <button key={k} className={`${kit.btn} ${filter === k ? kit.on : ''}`} onClick={() => setFilter(k)}>{l}</button>)}</div>
    <div className={styles.shelves}>{shown.map(t => <div key={t.name} className={`${styles.trophy} ${styles[t.medal]}`} title={`${t.n} ${t.what}`}>
      <img src={cupUrl(t.medal)} alt="" /><b>{t.icon} {t.name}</b>
      <small>{t.n} {t.what}</small>
      <small className={styles.next}>{t.next != null ? `Next: ${t.next} (${t.medal === 'none' ? 'bronze' : t.medal === 'bronze' ? 'silver' : 'gold'})` : '🥇 GOLD!'}</small>
      <i className={styles.bar}><i style={{ width: Math.min(100, t.n / t.goals[2] * 100) + '%' }} /></i>
    </div>)}</div>
    {(filter === 'all' || filter === 'win') && shelf.length > 0 && <div className={`${kit.panel} ${styles.games}`}>
      <h2 className={kit.h2}>🎮 Game records</h2>
      <div className={styles.recs}>{shelf.map(s => <Link key={s.id} to={s.game.path} className={styles.rec}><img src={cupUrl(s.medal)} alt="" /><b>{s.game.emoji} {s.game.title}</b><small>{s.stats.join(' · ')}</small></Link>)}</div>
    </div>}
    {(filter === 'all' || filter === 'coins') && <div className={`${kit.panel} ${styles.games}`}>
      <h2 className={kit.h2}>🏅 Badges</h2>
      <div className={styles.recs}>{BADGES.map(b => <div key={b.id} className={`${styles.badge} ${badges[b.id] ? '' : styles.locked}`}><span>{badges[b.id] ? b.icon : '🔒'}</span><b>{b.name}</b><small>{b.how}</small></div>)}</div>
    </div>}
  </Page>
}
