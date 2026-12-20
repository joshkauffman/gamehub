// ── Rootdeep Clicker ──────────────────────────────────────────────────
// A Rootdeep spin-off clicker: tap the glowing Heartroot Seed for pollen,
// hire helpers from the root kingdom (glowworms, mosslings, beetle squires,
// snail caravans, bark golems…), grow the GIANT tech tree, catch lucky
// ladybugs, and click Rootdeep's bosses down before time runs out.
// Built on the shared Clicker Kit.
import ClickerGame from '../clicker-kit/ClickerGame.jsx'
import { createClicker } from '../clicker-kit/engine.js'

// the Heartroot Seed: a big glowing seed with a root-spirit inside, roots below and a sprout on top
function HeartrootSeed({ className }) {
  return (
    <svg viewBox="0 0 200 230" className={className}>
      <defs>
        <radialGradient id="rdSeed" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stopColor="#f6c27a" /><stop offset="0.55" stopColor="#c8782a" /><stop offset="1" stopColor="#6a3a1a" /></radialGradient>
        <radialGradient id="rdCore" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor="#bfffe8" /><stop offset="1" stopColor="#3ac8a0" stopOpacity="0" /></radialGradient>
        <linearGradient id="rdLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b8f08a" /><stop offset="1" stopColor="#3a8a4a" /></linearGradient>
      </defs>
      {/* roots */}
      <g stroke="#7a4a24" strokeLinecap="round" fill="none">
        <path d="M100 196 C96 210 84 216 70 226" strokeWidth="7" />
        <path d="M100 196 C104 212 118 218 134 226" strokeWidth="7" />
        <path d="M92 190 C70 200 52 198 34 212" strokeWidth="5" />
        <path d="M108 190 C132 200 150 198 168 212" strokeWidth="5" />
        <path d="M100 198 L100 228" strokeWidth="6" />
      </g>
      {/* sprout */}
      <path d="M100 52 C100 36 98 26 96 16" stroke="#5aa84a" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M97 26 C80 10 60 14 54 22 C70 32 88 32 97 26 Z" fill="url(#rdLeaf)" />
      <path d="M99 20 C112 2 136 4 142 12 C126 24 108 26 99 20 Z" fill="url(#rdLeaf)" />
      {/* the seed */}
      <path d="M100 48 C146 48 168 98 160 140 C152 178 124 200 100 200 C76 200 48 178 40 140 C32 98 54 48 100 48 Z" fill="url(#rdSeed)" stroke="#4a2a12" strokeWidth="4" />
      <path d="M70 70 C60 92 58 118 62 140" stroke="#f6d8a0" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M100 56 C96 90 96 120 100 196" stroke="#6a3a1a" strokeWidth="2.5" fill="none" opacity="0.5" />
      {/* the glowing spirit inside */}
      <circle cx="100" cy="128" r="44" fill="url(#rdCore)" />
      <ellipse cx="88" cy="124" rx="5" ry="7" fill="#0e3a30" />
      <ellipse cx="112" cy="124" rx="5" ry="7" fill="#0e3a30" />
      <circle cx="90" cy="121" r="1.8" fill="#fff" />
      <circle cx="114" cy="121" r="1.8" fill="#fff" />
    </svg>
  )
}

export const ROOTDEEP_THEME = {
  saveKey: 'rootdeep-clicker-v1',
  title: ['ROOTDEEP', 'CLICKER'],
  currency: { name: 'pollen', icon: '❀' },
  verb: 'Gather', verbPast: 'gathered', target: 'the seed', helperIcon: '🪲',
  Big: HeartrootSeed,
  golden: { name: 'lucky ladybug', icon: '🐞', frenzy: 'Pollen Storm' },
  colors: { '--accent': '#ffb84a', '--accent-soft': '#ffd9a0', '--bright': '#fff2d0', '--glow': 'rgba(255, 190, 90, 0.6)', '--glow-hi': 'rgba(190, 255, 230, 0.9)', '--tint': 'rgba(255, 184, 74, 0.08)', '--tint-hi': 'rgba(255, 184, 74, 0.17)', '--title1a': '#fff2d0', '--title1b': '#ffd27a', '--title1c': '#c8782a', '--title2a': '#d8fff0', '--title2b': '#8affd8', '--fight-a': '#ffe0a0', '--fight-b': '#e8902a', '--fight-edge': '#fff2d0' },
  helpers: [
    { id: 'glowworm', name: 'Glowworm Lantern', icon: '🐛', base: 15, cps: 0.1, boost: 'Brighter Glow', desc: 'A sleepy glowworm lights the way to loose pollen.' },
    { id: 'mossling', name: 'Mossling Gatherer', icon: '🌿', base: 100, cps: 1, boost: 'Soft Moss', desc: 'Little moss sprites sweep up pollen from the cave floor.' },
    { id: 'squire', name: 'Beetle Squire', icon: '🪲', base: 1100, cps: 8, boost: 'Shiny Shells', desc: 'Thistle\'s loyal squires dig pollen out of the root-earth.' },
    { id: 'ring', name: 'Mushroom Ring', icon: '🍄', base: 12000, cps: 47, boost: 'Spore Dance', desc: 'A ring of glowing mushrooms puffs out pollen all day long.' },
    { id: 'badger', name: 'Old Burrow\'s Diggers', plural: 'Old Burrow\'s Diggers', icon: '🦡', base: 130000, cps: 260, boost: 'Deep Digging', desc: 'Old Burrow sends his diggers into the deepest tunnels.' },
    { id: 'leafwing', name: 'Leafwing Flock', icon: '🍃', base: 1.4e6, cps: 1400, boost: 'Tailwind', desc: 'A flock of leafwings glides pollen up from far-off caverns.' },
    { id: 'snail', name: 'Snail Caravan', icon: '🐌', base: 2e7, cps: 7800, boost: 'Speedy Shells', desc: 'Slow, but they carry SO much pollen on their shells.' },
    { id: 'golem', name: 'Bark Golem', icon: '🪵', base: 3.3e8, cps: 44000, boost: 'Ironbark', desc: 'Huge golems of living bark crack open pollen pods.' },
    { id: 'shrine', name: 'Windstone Shrine', icon: '🗿', base: 5.1e9, cps: 260000, boost: 'Wind Song', desc: 'The old windstones whistle pollen in from the whole kingdom.' },
    { id: 'elder', name: 'Elder Heartroot', icon: '🌳', base: 7.5e10, cps: 1.6e6, boost: 'Heartwood', desc: 'A great root of the Heart of the Deep, glowing forever.' },
  ],
  bosses: [
    { id: 'spore', name: 'The Sporepuff Giant', icon: '🍄', color: '#d8a8ff' },
    { id: 'snap', name: 'King Snapjaw', icon: '🐊', color: '#8ad87a' },
    { id: 'mold', name: 'The Mold Mother', icon: '🦠', color: '#c86aa8' },
    { id: 'thorn', name: 'The Thornbat Queen', icon: '🦇', color: '#ff8a6a' },
    { id: 'knight', name: 'The Bramble Knight', icon: '🛡️', color: '#ffd27a' },
    { id: 'gnarl', name: 'Gnarlroot, the Heart of the Deep', icon: '🌳', color: '#8affd8' },
  ],
  areas: [
    { at: 0, name: 'Seedfall', bg: ['#10282e', '#1e4a44'] },
    { at: 1e3, name: 'Amber Hollow', bg: ['#2a1e0e', '#4a3418'] },
    { at: 1e6, name: 'The Drip Caverns', bg: ['#0a2230', '#143a4a'] },
    { at: 1e9, name: 'The Mold Hall', bg: ['#22102a', '#3a1a40'] },
    { at: 1e12, name: 'The Old Cistern', bg: ['#0e2a2a', '#1a4440'] },
    { at: 1e14, name: 'The Bramble Court', bg: ['#2a1a0a', '#40280e'] },
    { at: 1e16, name: 'The Heartroot', bg: ['#0a2a22', '#2a5a4e'] },
  ],
  achNames: {
    total: ['First Bloom', 'Pockets of Pollen', 'Pollen Billionaire', 'Trillion Petals', 'Brighter Than Spring', 'Pollen Legend'],
    clicks: ['Tap Tap', 'Busy Fingers', 'Unstoppable Tapper'],
    helpers: ['A Little Burrow', 'Busy Roots', 'Crowded Tunnels', 'A Whole Kingdom'],
    boss: ['Boss Bonker', 'Beat Them All', 'Boss Collector'],
    golden: ['Lucky Day!', 'Ladybug Catcher'],
    tree: ['Sprouting', 'Branching Out', 'Brain Hurts', 'Master of Rootdeep'],
  },
  tree: {
    root: { name: 'First Sprout', icon: '🌱', desc: 'The very first sprout.' },
    paths: [{ name: 'Thorn Path', icon: '🗡️' }, { name: 'Root Path', icon: '🌿' }],
    schools: [
      { id: 'thorn', kind: 'clicks', name: 'Thorns', icon: '🗡️', color: '#ffd27a' },
      { id: 'glow', kind: 'luck', name: 'Spirit Glow', icon: '✨', color: '#8affd8' },
      { id: 'roots', kind: 'helpers', name: 'Deep Roots', icon: '🌿', color: '#9ae86a' },
      { id: 'old', kind: 'wild', name: 'Old Magic', icon: '🍂', color: '#e8a06a' },
    ],
    // Rootdeep's own names for every kind of node
    names: {
      click: ['Sharper Thorn', 'Bramble Blade', 'Thorn Spin', 'Rushroot Strike', 'Bark Claws', 'Needle Point', 'Briar Edge', 'Spirit Slash'],
      clickPct: ['Seedbolt', 'Glow Touch', 'Sap Tap', 'Spirit Spark', 'Pollen Palm', 'Root Reach', 'Bloom Burst', 'Sunny Fingers'],
      combo: ['Pogo Combo', 'Windstep Dash', 'Rapid Slash', 'Spin Chain', 'Leafwing Flurry', 'Endless Pogo'],
      bossDmg: ['Boss Smasher', 'Knight Breaker', 'Mold Cleaner', 'Gnarl Chopper', 'Snapjaw Snapper', 'Mighty Whack'],
      crit: ['Lucky Clover', 'Four-Leaf Thorn', 'Dewdrop Luck', 'Shooting Star', 'Lucky Acorn', 'Golden Petal'],
      goldenFreq: ['Ladybug Lure', 'Sweet Nectar', 'Spotted Trail', 'Bug Whistle', 'Red Lantern', 'Ladybug Magnet'],
      goldenDur: ['Lazy Ladybug', 'Long Storm', 'Slow Wings', 'Sticky Pollen', 'Lasting Luck', 'Forever Storm'],
      goldenMult: ['Golden Pollen', 'Lucky Spots', 'Treasure Bug', 'Jackpot', 'Honey Hoard', 'Pollen Mountain'],
      auto: ['Glowworm Tapper', 'Firefly Friend', 'Busy Bees', 'Tap Beetle', 'Moss Tapper', 'Sprite Swarm'],
      all: ['Rich Soil', 'Morning Dew', 'Root Song', 'Team Spirit', 'Heart Glow', 'Big Burrow', 'Spring Rain', 'Deep Roots'],
      cost: ['Burrow Bargain', 'Old Burrow\'s Deal', 'Haggling', 'Bulk Seeds', 'Friendly Prices', 'Mega Sale'],
      offRate: ['Night Shift', 'Moon Gatherers', 'Owl Watch', 'Dream Diggers', 'Sleepwalkers', 'Starlight Crew'],
      offCap: ['Long Nap', 'Cozy Burrow', 'Big Sleep', 'Hibernation', 'Leaf Blanket', 'Snooze Button'],
      bossReward: ['Boss Hunter', 'Treasure Map', 'Boss Bounty', 'Loot Sack', 'Trophy Root', 'Gnarl\'s Gold'],
      bossTime: ['Extra Time', 'Sand Timer', 'Slow Clock', 'Time Seed', 'Pause Spore', 'Long Fight'],
      bossAuto: ['Squire Squad', 'Beetle Army', 'Mossling Mob', 'Golem Guard', 'Snail Shield', 'Leafwing Legion'],
    },
    icons: { click: '🗡️', clickPct: '🌰', combo: '🌀', crit: '🍀', goldenFreq: '🐞', goldenDur: '⏳', goldenMult: '🍯', auto: '🐝', all: '💧', offRate: '🌙', bossAuto: '🪲' },
    shower: ['Pollen Shower', '🌸'],
    fusions: [['Root Storm', '🌪️'], ['Golden Thorn', '🔱'], ['Ladybug Kingdom', '🐞'], ['Glowworm Sea', '🌊'], ['Windstone Heart', '🗿'], ['Beetle Legion', '🪲'], ['Endless Night', '🌌'], ['Time Seed', '⌛']],
    heart: { name: 'Heart of the Deep', icon: '💚' },
  },
}
const GAME = createClicker(ROOTDEEP_THEME)
export default function RootdeepClicker() { return <ClickerGame game={GAME} /> }
