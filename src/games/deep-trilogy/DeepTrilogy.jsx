// ── The Deep ──────────────────────────────────────────────────────────
// A pack of adventures: the trilogy (Rootdeep, Glimmerdeep, Geardeep) plus game 4, Frostdeep. One card on the home page opens this screen; each
// game keeps its own save, and the tiles show how far you've got in each.
import { Link } from 'react-router-dom'
import styles from './DeepTrilogy.module.css'
import { ROOMS as ROOT_ROOMS, SAVE_KEY as ROOT_KEY } from '../rootdeep/game.js'
import { CRYSTAL_ROOMS, SAVE_KEY as GLIM_KEY } from '../glimmerdeep/game.js'
import { LIGHT_ROOMS, SAVE_KEY as GEAR_KEY } from '../geardeep/game.js'
import { SHRINE_ROOMS, SAVE_KEY as FROST_KEY } from '../frostdeep/game.js'
import { CHIME_ROOMS, WINGS, SAVE_KEY as SKY_KEY } from '../skydeep/game.js'
import { LANTERN_ROOMS, STAR_IDS, CAGE_IDS, SAVE_KEY as STAR_KEY } from '../stardeep/game.js'
import { BEACON_ROOMS, PEARL_IDS, NET_IDS, SAVE_KEY as TIDE_KEY } from '../tidedeep/game.js'
import { SEED_IDS, SEEDLING_ROOMS, SAVE_KEY as INTO_KEY } from '../into-the-deep/game.js'

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }

// how far you've got in each game, as a 0–1 number and a line of text
function rootdeepProgress() {
  const s = read(ROOT_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const bosses = ['mold', 'knight', 'gnarl'].filter(b => s.bosses?.[b]).length, rooms = Object.keys(s.visited || {}).length, total = Object.keys(ROOT_ROOMS).length
  return { pct: (bosses / 3) * 0.7 + (rooms / total) * 0.3, text: bosses === 3 ? '🏆 Finished! The Heart of the Deep is saved.' : `${bosses}/3 bosses beaten · ${rooms}/${total} rooms found` }
}
function glimmerdeepProgress() {
  const s = read(GLIM_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const parts = [s.part1, s.part2, s.part3].filter(Boolean).length, lit = CRYSTAL_ROOMS.filter(r => s.lit?.[r]).length
  return { pct: (parts / 3) * 0.7 + (lit / CRYSTAL_ROOMS.length) * 0.3, text: `${s.crown ? '👑 Secret ending found! · ' : parts === 3 ? '🏆 All 3 parts done · ' : `Part ${parts + 1} of 3 · `}✦ ${lit}/${CRYSTAL_ROOMS.length} crystals relit` }
}
function geardeepProgress() {
  const s = read(GEAR_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const parts = [s.part1, s.part2, s.part3].filter(Boolean).length, lit = LIGHT_ROOMS.filter(r => s.lit?.[r]).length
  return { pct: (parts / 3) * 0.7 + (lit / LIGHT_ROOMS.length) * 0.3, text: `${parts === 3 ? '🏆 THE END! The light is back · ' : parts ? `${parts} part${parts > 1 ? 's' : ''} done · ` : 'Part 1 · '}💡 ${lit}/${LIGHT_ROOMS.length} lights · ⚙ ${s.gears || 0} gears` }
}
function frostdeepProgress() {
  const s = read(FROST_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const lit = SHRINE_ROOMS.filter(r => s.lit?.[r]).length, friends = Object.keys(s.creatures || {}).length
  const parts = [s.part1, s.part2, s.part3].filter(Boolean).length
  return { pct: parts * 0.2 + (lit / SHRINE_ROOMS.length) * 0.25 + (friends / 9) * 0.15, text: `${parts === 3 ? '🏆 THE END… the Heart of Winter is safe · ' : parts ? `${parts} part${parts > 1 ? 's' : ''} done · ` : 'Part 1 · '}❄ ${lit}/${SHRINE_ROOMS.length} shrines · ${friends}/9 creature friends` }
}
function skydeepProgress() {
  const s = read(SKY_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const lit = CHIME_ROOMS.filter(r => s.lit?.[r]).length, wings = Object.keys(s.wings || {}).filter(k => WINGS[k]).length
  const parts = [s.part1, s.part2, s.part3].filter(Boolean).length
  return { pct: parts / 3 * 0.5 + (lit / CHIME_ROOMS.length) * 0.3 + (wings / Object.keys(WINGS).length) * 0.2, text: `${parts === 3 ? '🏆 THE END… the sky is safe · ' : parts ? `${parts} part${parts > 1 ? 's' : ''} done · ` : 'Part 1 · '}🎐 ${lit}/${CHIME_ROOMS.length} chimes · 🪽 ${wings}/${Object.keys(WINGS).length} wings` }
}
function stardeepProgress() {
  const s = read(STAR_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const stars = STAR_IDS.filter(id => s.got?.[id]).length, friends = CAGE_IDS.filter(id => s.freed?.[id]).length, lit = LANTERN_ROOMS.filter(r => s.lit?.[r]).length
  const parts = [s.part1, s.part2, s.part3].filter(Boolean).length
  return { pct: parts / 3 * 0.5 + (stars / STAR_IDS.length) * 0.3 + (lit / LANTERN_ROOMS.length) * 0.1 + (friends / CAGE_IDS.length) * 0.1, text: `${parts === 3 ? '🏆 THE END… the stars are home · ' : parts ? `${parts} part${parts > 1 ? 's' : ''} done · ` : 'Part 1 · '}⭐ ${stars}/${STAR_IDS.length} stars home · ✨ ${friends}/${CAGE_IDS.length} star friends` }
}
function tidedeepProgress() {
  const s = read(TIDE_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const pearls = PEARL_IDS.filter(id => s.got?.[id]).length, freed = NET_IDS.filter(id => s.freed?.[id]).length, lit = BEACON_ROOMS.filter(r => s.lit?.[r]).length
  const parts = [s.part1, s.part2, s.part3].filter(Boolean).length
  return { pct: parts / 3 * 0.5 + (pearls / PEARL_IDS.length) * 0.25 + (lit / BEACON_ROOMS.length) * 0.1 + (freed / NET_IDS.length) * 0.15, text: `${parts === 3 ? '🏆 THE END… the sea is safe · ' : parts ? `${parts} part${parts > 1 ? 's' : ''} done · ` : 'Part 1 · '}🦪 ${pearls}/${PEARL_IDS.length} pearls · 🐠 ${freed}/${NET_IDS.length} rescued` }
}
function intoTheDeepProgress() {
  const s = read(INTO_KEY); if (!s) return { pct: 0, text: 'Not started yet' }
  const seeds = SEED_IDS.filter(id => s.got?.[id]).length, lit = SEEDLING_ROOMS.filter(r => s.lit?.[r]).length, parts = ['part1', 'part2', 'part3', 'part4', 'part5'].filter(k => s[k]).length
  return { pct: parts / 5 * 0.6 + (seeds / SEED_IDS.length) * 0.3 + (lit / SEEDLING_ROOMS.length) * 0.1, text: `${parts === 5 ? '🏆 THE END · ' : `Part ${Math.min(5, parts + 1)} of 5 · `}🌱 ${seeds}/${SEED_IDS.length} light seeds` }
}

const GAMES = [
  { n: 1, id: 'rootdeep', title: 'Rootdeep', path: '/rootdeep', icon: '🌱', hero: 'Thistle, the beetle knight', tag: 'Deep under an old garden, the roots have gone dark.', blurb: 'Slash and pogo through a papercut root kingdom, glide on Leafwings, wall-jump with Bark Claws and blast through the Thorn Tunnel with the Rushroot dash. Beat the Mold Mother, the Bramble Knight and Gnarlroot.', progress: rootdeepProgress, theme: styles.root },
  { n: 2, id: 'glimmerdeep', title: 'Glimmerdeep', path: '/glimmerdeep', icon: '🐸', hero: 'Fen, the frog knight', tag: 'Even deeper, the crystal caves are going dark.', blurb: 'Swim, tongue-grapple and shape-shift into NINE forms, flip gravity, and relight the crystals across three parts, all the way down to the Moth Monster and a secret golden cave.', progress: glimmerdeepProgress, theme: styles.glim },
  { n: 3, id: 'geardeep', title: 'Geardeep', path: '/geardeep', icon: '⚙️', hero: 'Cog, the mole knight', tag: 'Deepest of all: a lost city of gears.', blurb: 'Dig through dirt, swing on a grappling hook, cast Lamp Flash, and build gadgets with Flicker (Mothwick\'s daughter) to find out what\'s stealing the light. Build bombs, rocket boots, a Magnet Glove, a Light Cannon and a Battle Mech, team up with Fen and Thistle, and face the Light Machine itself. All 3 parts, and the trilogy\'s ending!', progress: geardeepProgress, theme: styles.gear },
  { n: 4, id: 'frostdeep', title: 'Frostdeep', path: '/frostdeep', icon: '❄️', hero: 'Flurry, the ice spirit', tag: 'And then, way up top: the light woke something up.', blurb: 'A fire elemental is melting the frozen lands! Shoot ice shards, freeze fire monsters solid and stand on them, build ice bridges, slide and blow snow storms. Make friends with NINE snow creatures and RIDE them (fox, polar bear, owl, seal, ice bat, penguin, yeti baby, snow leopard and woolly mammoth), then climb the frozen mountain to save the Heart of Winter. All 3 parts!', progress: frostdeepProgress, theme: styles.frost },
  { n: 5, id: 'skydeep', title: 'Skydeep', path: '/skydeep', icon: '🪽', hero: 'Zephyr, the winged sky kid', tag: 'And now the roots are reaching for the SKY.', blurb: 'Flap, glide and blow wind gusts across floating islands, make clouds to stand on, bounce on cloud sheep, race your sister Breeze, and customize your wings (shapes AND colours!). Then ride a WIND WHALE into the storm, team up with a baby thunderbird for lightning, spin into a tornado, and face the Smog Serpent and the Storm Giant, with Flurry, Cog & Flicker and Fen & Thistle. Then go all the way DOWN the roots, become a glowing SKY SPIRIT, and face Gnarlroot\'s big brother with your whole family. All 3 parts!', progress: skydeepProgress, theme: styles.sky },
  { n: 6, id: 'stardeep', title: 'Stardeep', path: '/stardeep', icon: '⭐', hero: 'Flash, the littlest star', tag: 'Then a greedy dragon stole every star in the sky.', blurb: 'The Collector dragon stuffed the whole sky into his sack and dove into a volcano! Throw star shots, star-hop, dash like a shooting star and flash super-bright. Rescue caged star friends, find a moon kitten who can smell stars, turn into the STAR WOLF, BEAR, WHALE and DRAGON, wake up Rivet the robot, become the STAR GOD and a BLACK HOLE, team up with ALL your old friends, and take on the Greedy Collector himself. All 3 parts!', progress: stardeepProgress, theme: styles.star },
  { n: 7, id: 'tidedeep', title: 'Tidedeep', path: '/tidedeep', icon: '🤖', hero: 'Rivet, the little robot', tag: 'And the Collector ran away… to the bottom of the sea.', blurb: 'Rivet, the robot Cog and Flicker built, dives under the sea! A robot on land, a SUBMARINE in the water. Blast with the arm cannon, grab with the grabber arm, rescue baby sea creatures from the Collector\'s nets, collect bolts and pearls for upgrades and paint jobs, ride Sunny the seahorse, shrink and grow, beat a ghost pirate and the Great Anglerfish, build the SHARK, CRAB, OCTOPUS and ROBOT SUIT mechs, and combine them all into MEGA RIVET to beat the Greedy Collector for good. All 3 parts!', progress: tidedeepProgress, theme: styles.tide },
  { n: 8, id: 'into-the-deep', title: 'Into the Deep', path: '/into-the-deep', icon: '🌿', hero: 'Shade (Little Gnarl, all grown up)', tag: 'The last one. Every world, twisted upside-down.', blurb: 'Shade\'s own shadow, UMBRA, came alive, stole the magic seed that grew every Deep world, and twisted them all upside-down. Crack your root whip, swing from hooks, grow beanstalks, and team up with a buddy you can tag in and out. Beat the shadow copies of every hero to free the real ones! Then melt into a SHADOW STEP through the backwards Gear City, free Cog, and crack open the Twisted Engine. Then put on THORN ARMOR on a black-snow mountain, fall into the sky underneath it, and free Flurry and Zephyr. Then cross COLD lava and a sea that\'s ON FIRE to free Flash and Rivet, climb into the Twisted Stars, and go all the way down to Umbra and the Dark Tree, where Shade becomes the GNARL KING. All 5 parts, the whole finale!', progress: intoTheDeepProgress, theme: styles.into },
]

export default function DeepTrilogy() {
  const prog = GAMES.map(g => g.progress())
  const overall = prog.reduce((a, p) => a + p.pct, 0) / GAMES.length
  return <div className={styles.page}>
    <Link className={styles.back} to="/">← GameHub</Link>
    <header className={styles.head}>
      <div className={styles.kicker}>The trilogy, and what came after: 8 adventures</div>
      <h1 className={styles.logo}>THE DEEP</h1>
      <p className={styles.sub}>Something is stealing the light from under the world. Follow it down, one game at a time.</p>
      <div className={styles.overall}><div style={{ width: `${Math.round(overall * 100)}%` }} /><span>Pack progress: {Math.round(overall * 100)}%</span></div>
    </header>
    <div className={styles.tiles}>
      {GAMES.map((g, i) => <Link key={g.id} to={g.path} className={`${styles.tile} ${g.theme}`}>
        <div className={styles.num}>Game {g.n}</div>
        <div className={styles.icon}>{g.icon}</div>
        <h2>{g.title}</h2>
        <div className={styles.hero}>Starring {g.hero}</div>
        <p className={styles.tag}>{g.tag}</p>
        <p className={styles.blurb}>{g.blurb}</p>
        <div className={styles.bar}><div style={{ width: `${Math.round(prog[i].pct * 100)}%` }} /></div>
        <div className={styles.progress}>{prog[i].text}</div>
        <span className={styles.play}>{prog[i].pct > 0 ? 'Keep playing ▶' : 'Play ▶'}</span>
      </Link>)}
    </div>
  </div>
}
