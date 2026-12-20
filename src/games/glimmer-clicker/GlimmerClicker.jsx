// ── Glimmerdeep Clicker ───────────────────────────────────────────────
// A Glimmerdeep spin-off clicker: tap the Heart Crystal for glimmer, hire
// helpers from the caves, grow the GIANT tech tree, catch golden moths, and
// click the old bosses down. Built on the shared Clicker Kit.
import ClickerGame from '../clicker-kit/ClickerGame.jsx'
import { createClicker } from '../clicker-kit/engine.js'

function HeartCrystal({ className }) {
  return (
  <svg viewBox="0 0 200 220" className={className}>
    <defs>
      <linearGradient id="cg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd8ee" /><stop offset="1" stopColor="#ff6aa8" /></linearGradient>
      <linearGradient id="cg2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffb0d8" /><stop offset="1" stopColor="#c83a7a" /></linearGradient>
    </defs>
    <polygon points="100,8 170,62 150,170 100,212 50,170 30,62" fill="url(#cg2)" />
    <polygon points="100,8 170,62 100,96" fill="#ffe8f4" opacity="0.9" />
    <polygon points="100,8 30,62 100,96" fill="url(#cg1)" />
    <polygon points="30,62 100,96 50,170" fill="#ff8ac0" />
    <polygon points="170,62 100,96 150,170" fill="#e8508a" />
    <polygon points="50,170 100,96 150,170 100,212" fill="#ff9ac8" />
    <polygon points="88,30 100,14 104,40" fill="#fff" opacity="0.8" />
  </svg>
  )
}

export const GLIMMER_THEME = {
  saveKey: 'glimmer-clicker-v1',
  title: ['GLIMMERDEEP', 'CLICKER'],
  currency: { name: 'glimmer', icon: '✦' },
  verb: 'Mine', verbPast: 'mined', target: 'the crystal', helperIcon: '🐸',
  Big: HeartCrystal,
  golden: { name: 'golden moth', icon: '🦋', frenzy: 'Glimmer Frenzy' },
  colors: { '--accent': '#ff8ac0', '--accent-soft': '#ffc8e4', '--bright': '#fff4fb', '--glow': 'rgba(255, 140, 200, 0.6)', '--glow-hi': 'rgba(255, 200, 230, 0.95)', '--tint': 'rgba(255, 138, 192, 0.08)', '--tint-hi': 'rgba(255, 138, 192, 0.16)', '--title1a': '#e8fbff', '--title1b': '#8ae8ff', '--title1c': '#c8a8ff', '--title2a': '#ffd8ee', '--title2b': '#ff8ac0' },
  helpers: [
    { id: 'jelly', name: 'Jelly Zapper', icon: '🪼', base: 15, cps: 0.1, boost: 'Jelly Snacks', desc: 'Jelly zaps loose glimmer off the walls.' },
    { id: 'worm', name: 'Glimmerworm Digger', icon: '🐛', base: 100, cps: 1, boost: 'Worm Wiggle', desc: 'Wiggles through rock, eating dirt and spitting out shards.' },
    { id: 'tiny', name: 'Tiny Fen Miner', icon: '🔹', base: 1100, cps: 8, boost: 'Tiny Tools', desc: 'Squeezes into the tiniest cracks for hidden glimmer.' },
    { id: 'mushroom', name: 'Mushroom Farm', icon: '🍄', base: 12000, cps: 47, boost: 'Spore Magic', desc: 'Glowing mushrooms grow glimmer right out of their caps.' },
    { id: 'golem', name: 'Crystal Golem', icon: '💎', base: 130000, cps: 260, boost: 'Golem Polish', desc: 'SMASH. Whole crystal walls, all at once.' },
    { id: 'bat', name: 'Bat Courier', icon: '🦇', base: 1.4e6, cps: 1400, boost: 'Echo Wings', desc: 'Zooms glimmer up from the deepest caves.' },
    { id: 'slime', name: 'Slime Smelter', icon: '🟢', base: 2e7, cps: 7800, boost: 'Slime Stew', desc: 'Swallows raw rock, burps out pure glimmer.' },
    { id: 'salamander', name: 'Salamander Forge', icon: '🦎', base: 3.3e8, cps: 44000, boost: 'Hot Coals', desc: 'Lava-hot forges melt crystal into glimmer bars.' },
    { id: 'dragon', name: 'Dragon Hoard', icon: '🐉', base: 5.1e9, cps: 260000, boost: 'Dragon Song', desc: 'Crystal dragons bring back treasure from far-off caves.' },
    { id: 'heart', name: 'Heart Crystal Shrine', icon: '💗', base: 7.5e10, cps: 1.6e6, boost: 'Heart Glow', desc: 'A little piece of the Heart Crystal, glowing forever.' },
  ],
  bosses: [
    { id: 'crab', name: 'Shellcrack the Quartz Crab', icon: '🦀', color: '#ff8aa8' },
    { id: 'gloom', name: 'Gloomcap, the Dark Mushroom King', icon: '🍄', color: '#a87ad8' },
    { id: 'gulp', name: 'Gulp, the Great Slime', icon: '🟢', color: '#7aff7a' },
    { id: 'dusk', name: 'Duskwing, the Shadow Bat', icon: '🦇', color: '#c88aff' },
    { id: 'moth', name: 'Mothwick, the Moth Monster', icon: '🦋', color: '#ffe0a0' },
    { id: 'hydra', name: 'The Crystal Hydra', icon: '🐉', color: '#8ae8d8' },
  ],
  areas: [
    { at: 0, name: 'Glimmer Gate', bg: ['#0c2236', '#143650'] },
    { at: 1e3, name: 'The Crystal Grotto', bg: ['#0e2a40', '#1a3a5a'] },
    { at: 1e6, name: 'The Drowned Geode', bg: ['#081a34', '#0e2a4e'] },
    { at: 1e9, name: 'Mushroom Hollow', bg: ['#0e2218', '#1a3a2a'] },
    { at: 1e12, name: 'The Heart Chamber', bg: ['#2a0e22', '#401634'] },
    { at: 1e14, name: 'The Deepest Dark', bg: ['#0a0416', '#1a0a2a'] },
    { at: 1e16, name: 'The Golden Cave', bg: ['#2a200a', '#4a3a12'] },
  ],
  achNames: {
    total: ['First Sparkle', 'Shiny Pockets', 'Glimmer Billionaire', 'Trillion Twinkles', 'Brighter Than the Sun', 'Glimmer Legend'],
    clicks: ['Tap Tap', 'Clicky Fingers', 'Unstoppable Tapper'],
    helpers: ['A Little Team', 'Busy Caves', 'Crowded Caves', 'A Whole Kingdom'],
    boss: ['Boss Bonker', 'Beat Them All', 'Boss Collector'],
    golden: ['Ooh, Shiny!', 'Moth Catcher'],
    tree: ['Learner', 'Scholar', 'Brain Hurts', 'Master of Glimmerdeep'],
  },
  tree: {
    root: { name: 'First Spark', icon: '✦', desc: 'The very first spark.' },
    paths: [{ name: 'Mining Path', icon: '⛏️' }, { name: 'Magic Path', icon: '🔮' }],
    schools: [
      { id: 'pick', kind: 'clicks', name: 'Pickaxes', icon: '⛏️', color: '#8ae8ff' },
      { id: 'luck', kind: 'luck', name: 'Luck', icon: '🍀', color: '#ffe080' },
      { id: 'help', kind: 'helpers', name: 'Helpers', icon: '🐸', color: '#8aff8a' },
      { id: 'wild', kind: 'wild', name: 'Wild Magic', icon: '🌙', color: '#d8a8ff' },
    ],
    shower: ['Shard Shower', '🌠'],
    fusions: [['Crystal Storm', '🌪️'], ['Golden Hammer', '🔨'], ['Moth Kingdom', '🦋'], ['Jelly Ocean', '🌊'], ['Dragon Heart', '🐉'], ['Shadow Legion', '👥'], ['Endless Night', '🌌'], ['Time Bender', '⌛']],
    heart: { name: 'Heart of Glimmerdeep', icon: '💗' },
  },
}
const GAME = createClicker(GLIMMER_THEME)
export default function GlimmerClicker() { return <ClickerGame game={GAME} /> }
