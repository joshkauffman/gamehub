// ── Idea Board: ideas for games and tools we could make next ──
// Tap the star on the ones you like best, and they float to the top.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './IdeaBoard.module.css'

const KEY = 'idea-board-stars-v1'
const GROUPS = [
  { id: 'make', name: 'Making tools', icon: '🛠️', color: '#ffcd75' },
  { id: 'toy', name: 'Toys & pretend play', icon: '🧸', color: '#ff8fc8' },
  { id: 'game', name: 'Games', icon: '🎮', color: '#73eff7' },
  { id: 'link', name: 'Connects to what we have', icon: '🔗', color: '#a7f070' },
]
const IDEAS = [
  { n: 1, g: 'make', icon: '🎵', title: 'Music Maker', text: 'Tap squares on a grid to make 8-bit songs: rows are notes and drums. Press play to hear it loop, save your songs, and use them in Animation Station.' },
  { n: 2, g: 'make', icon: '🧌', title: 'Monster Builder', text: 'Mix heads, bodies, legs, wings, tails and colours to build a creature. Name it, give it powers, and it gets its own trading card.' },
  { n: 3, g: 'make', icon: '💬', title: 'Comic Strip Maker', text: 'Pick panels, drop in characters and backgrounds, add speech bubbles, and make a 4-panel comic for your shelf.' },
  { n: 4, g: 'make', icon: '🧱', title: 'Level Maker', text: 'Draw your own platformer level with blocks, spikes, coins and a flag, then press play and run through it!' },
  { n: 5, g: 'make', icon: '🔊', title: 'Sound Effect Lab', text: 'Silly buttons and sliders that make boings, zaps, burps and lasers. Record a "sound story".' },
  { n: 6, g: 'toy', icon: '🥚', title: 'Pet Hatchery', text: 'Hatch an egg into a random pixel pet. Feed it, play with it, and watch it grow into different forms depending on how you care for it.' },
  { n: 7, g: 'toy', icon: '👨‍🍳', title: 'Restaurant Kitchen', text: 'Cook for silly customers. A robot wants a pizza with ice cream and pickles!' },
  { n: 8, g: 'toy', icon: '🌦️', title: 'Weather Machine', text: 'Pull levers to make a tiny world rain, snow or have a tornado. Plants grow, snowmen appear, frogs come out in the rain.' },
  { n: 9, g: 'toy', icon: '🛰️', title: 'Space Station Builder', text: 'Snap rooms together in space and fill them with little astronauts who walk around doing jobs.' },
  { n: 10, g: 'game', icon: '🦴', title: 'Dino Dig', text: 'Dig up bones through layers of dirt, then put the skeleton together in a museum. Every one is a different made-up dinosaur.' },
  { n: 11, g: 'game', icon: '⛳', title: 'Mini Golf Designer', text: 'Draw crazy mini-golf holes with loops, fans and lava, then play them.' },
  { n: 12, g: 'game', icon: '🏎️', title: 'Racing Track Builder', text: 'Lay down track pieces, then race a little car against ghost cars.' },
  { n: 13, g: 'game', icon: '🗺️', title: 'Treasure Map Quest', text: 'A map with clues that sends you around a little island to dig for treasure. A new map every time!' },
  { n: 14, g: 'game', icon: '🤖', title: 'Robot Coding Puzzle', text: 'Give a robot arrow commands to get it through mazes. A first taste of programming, made very silly.' },
  { n: 15, g: 'link', icon: '🃏', title: 'Glow Bug Galaxy Card Designer', text: 'Invent your own little-monster card (picture, attack, health, power) and really use it in battles.' },
  { n: 16, g: 'link', icon: '🏆', title: 'GameHub Trophy Room', text: 'A room that shows trophies for everything you\'ve done across all the games.' },
]
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

export default function IdeaBoard() {
  const [stars, setStars] = useState(load)
  const [filter, setFilter] = useState('all')
  const toggle = (n) => { const s = { ...stars, [n]: !stars[n] }; if (!s[n]) delete s[n]; setStars(s); try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* full */ } }
  const shown = IDEAS.filter(i => filter === 'all' || (filter === 'starred' ? stars[i.n] : i.g === filter)).sort((a, b) => (stars[b.n] ? 1 : 0) - (stars[a.n] ? 1 : 0) || a.n - b.n)
  const count = Object.keys(stars).length
  return <div className={styles.page}>
    <header className={styles.head}>
      <h1>💡 Idea Board</h1>
      <p>Ideas for games and tools we could make next. Tap the ⭐ on the ones you like best, and they float to the top. Then ask for one by its number!</p>
      <p className={styles.count}>{count === 0 ? 'No favourites yet.' : `⭐ You picked ${count} favourite${count === 1 ? '' : 's'}: #${IDEAS.filter(i => stars[i.n]).map(i => i.n).join(', #')}`}</p>
    </header>
    <div className={styles.filters}>
      <button className={filter === 'all' ? styles.on : ''} onClick={() => setFilter('all')}>All 16</button>
      {GROUPS.map(g => <button key={g.id} className={filter === g.id ? styles.on : ''} onClick={() => setFilter(g.id)} style={{ '--c': g.color }}>{g.icon} {g.name}</button>)}
      <button className={filter === 'starred' ? styles.on : ''} onClick={() => setFilter('starred')}>⭐ My favourites</button>
    </div>
    {shown.length === 0 && <p className={styles.empty}>Nothing here yet. Tap a ⭐ on an idea!</p>}
    <div className={styles.board}>{shown.map((i, k) => { const G = GROUPS.find(g => g.id === i.g); return <article key={i.n} className={`${styles.note} ${stars[i.n] ? styles.starred : ''}`} style={{ '--c': G.color, '--tilt': `${((i.n * 37) % 7) - 3}deg` }}>
      <span className={styles.pin} />
      <span className={styles.num}>#{i.n}</span>
      <button className={styles.star} onClick={() => toggle(i.n)} aria-label={stars[i.n] ? 'Un-star ' + i.title : 'Star ' + i.title} aria-pressed={!!stars[i.n]}>{stars[i.n] ? '⭐' : '☆'}</button>
      <div className={styles.icon}>{i.icon}</div>
      <h2>{i.title}</h2>
      <p>{i.text}</p>
      <small className={styles.tag}>{G.icon} {G.name}</small>
    </article> })}</div>
    <Link className={styles.back} to="/">← Back to GameHub</Link>
  </div>
}
