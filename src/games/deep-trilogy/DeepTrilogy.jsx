// ── The Deep Trilogy ──────────────────────────────────────────────────
// A pack of underground adventures: Rootdeep, Glimmerdeep and Geardeep. One card on the home page opens this screen; each
// game keeps its own save, and the tiles show how far you've got in each.
import { Link } from 'react-router-dom'
import styles from './DeepTrilogy.module.css'
import { ROOMS as ROOT_ROOMS, SAVE_KEY as ROOT_KEY } from '../rootdeep/game.js'
import { CRYSTAL_ROOMS, SAVE_KEY as GLIM_KEY } from '../glimmerdeep/game.js'
import { LIGHT_ROOMS, SAVE_KEY as GEAR_KEY } from '../geardeep/game.js'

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

const GAMES = [
  { n: 1, id: 'rootdeep', title: 'Rootdeep', path: '/rootdeep', icon: '🌱', hero: 'Thistle, the beetle knight', tag: 'Deep under an old garden, the roots have gone dark.', blurb: 'Slash and pogo through a papercut root kingdom, glide on Leafwings, wall-jump with Bark Claws and blast through the Thorn Tunnel with the Rushroot dash. Beat the Mold Mother, the Bramble Knight and Gnarlroot.', progress: rootdeepProgress, theme: styles.root },
  { n: 2, id: 'glimmerdeep', title: 'Glimmerdeep', path: '/glimmerdeep', icon: '🐸', hero: 'Fen, the frog knight', tag: 'Even deeper, the crystal caves are going dark.', blurb: 'Swim, tongue-grapple and shape-shift into NINE forms, flip gravity, and relight the crystals across three parts, all the way down to the Moth Monster and a secret golden cave.', progress: glimmerdeepProgress, theme: styles.glim },
  { n: 3, id: 'geardeep', title: 'Geardeep', path: '/geardeep', icon: '⚙️', hero: 'Cog, the mole knight', tag: 'Deepest of all: a lost city of gears.', blurb: 'Dig through dirt, swing on a grappling hook, cast Lamp Flash, and build gadgets with Flicker (Mothwick\'s daughter) to find out what\'s stealing the light. Build bombs, rocket boots, a Magnet Glove, a Light Cannon and a Battle Mech, team up with Fen and Thistle, and face the Light Machine itself. All 3 parts, and the trilogy\'s ending!', progress: geardeepProgress, theme: styles.gear },
]

export default function DeepTrilogy() {
  const prog = GAMES.map(g => g.progress())
  const overall = prog.reduce((a, p) => a + p.pct, 0) / 3
  return <div className={styles.page}>
    <Link className={styles.back} to="/">← GameHub</Link>
    <header className={styles.head}>
      <div className={styles.kicker}>A pack of 3 underground adventures</div>
      <h1 className={styles.logo}>THE DEEP TRILOGY</h1>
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
