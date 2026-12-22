// ── Robot Coding Puzzle ── give Bolt the robot a list of commands, press Run,
// and watch it follow them EXACTLY. Grab every 🔋 battery, then reach the 🏁 flag.
// Later levels have room for only a few commands, so you need 🔁 repeat blocks.
import { useEffect, useRef, useState } from 'react'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { petSprite } from '../../hub/pixelPet.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { earn } from '../../hub/coins.js'
import styles from './RobotCoding.module.css'
import { LEVELS } from './levels.js'

const DIRS = { up: ['⬆️', 0, -1], down: ['⬇️', 0, 1], left: ['⬅️', -1, 0], right: ['➡️', 1, 0] }
const KEY = 'robot-coding-progress-v1'
const parse = (L) => { let start = null; const batt = []; let flag = null; L.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'R') start = { x, y }; if (ch === 'B') batt.push(x + ',' + y); if (ch === 'F') flag = { x, y } })); return { start, batt, flag, w: L.map[0].length, h: L.map.length } }
const blocks = (prog) => prog.reduce((n, c) => n + (c.n > 1 ? 2 : 1), 0) // a repeat block counts as one more

export default function RobotCoding() {
  const [progress, setProgress] = useState(() => load(KEY, {}))
  const [li, setLi] = useState(null)
  if (li == null) return <Page title="🤖 Robot Coding" about="Tell Bolt the robot what to do, one step at a time. Robots do EXACTLY what you say… even if it's silly!" theme={{ '--bg': '#1a2a3a', '--accent': '#a7f070' }}>
    <div className={styles.levels}>{LEVELS.map((L, i) => { const open = UNLOCK_ALL || i === 0 || progress[i - 1]; return <button key={i} className={styles.levelBtn} disabled={!open} onClick={() => setLi(i)}>
      <b>{i + 1}</b><span>{open ? L.name : '🔒'}</span><small>{'⭐'.repeat(progress[i] || 0)}{'☆'.repeat(3 - (progress[i] || 0))}</small></button> })}</div>
  </Page>
  return <Level key={li} i={li} best={progress[li] || 0} onBack={() => setLi(null)} onWin={(stars) => { const p = { ...progress, [li]: Math.max(progress[li] || 0, stars) }; setProgress(p); store(KEY, p); if (li === LEVELS.length - 1) earn('robot-coding-all', 30) }} onNext={() => setLi(li + 1 < LEVELS.length ? li + 1 : null)} />
}

function Level({ i, best, onBack, onWin, onNext }) {
  const L = LEVELS[i], info = parse(L)
  const [prog, setProg] = useState([]), [rep, setRep] = useState(1)
  const [bot, setBot] = useState({ ...info.start, got: [], face: 1, bonk: false }), [running, setRunning] = useState(false), [result, setResult] = useState(null), [cur, setCur] = useState(-1)
  const speed = useRef(380)
  const used = blocks(prog), full = used + (rep > 1 ? 2 : 1) > L.cap
  const add = (dir) => { if (running || full) return; setProg(p => [...p, { dir, n: rep }]); setRep(1); setResult(null) }
  const reset = () => { setBot({ ...info.start, got: [], face: 1, bonk: false }); setResult(null); setCur(-1) }
  const run = async () => {
    if (!prog.length || running) return
    reset(); setRunning(true)
    let b = { ...info.start, got: [], face: 1, bonk: false }
    const wait = (ms) => new Promise(r => setTimeout(r, ms))
    await wait(250)
    for (let k = 0; k < prog.length; k++) {
      setCur(k)
      for (let r = 0; r < prog[k].n; r++) {
        const [, dx, dy] = DIRS[prog[k].dir], nx = b.x + dx, ny = b.y + dy
        if (dx) b.face = dx
        if (L.map[ny]?.[nx] === '#' || L.map[ny]?.[nx] == null) { b = { ...b, bonk: true }; setBot(b); await wait(700); setRunning(false); setCur(-1); setResult({ ok: false, text: 'BONK! 💥 Bolt walked into a wall. Change the commands and try again!' }); return }
        b = { ...b, x: nx, y: ny, got: info.batt.includes(nx + ',' + ny) && !b.got.includes(nx + ',' + ny) ? [...b.got, nx + ',' + ny] : b.got }
        setBot(b); await wait(speed.current)
        if (nx === info.flag.x && ny === info.flag.y && b.got.length === info.batt.length) {
          const stars = used <= L.par ? 3 : used <= L.par + 2 ? 2 : 1
          setRunning(false); setCur(-1); onWin(stars); setResult({ ok: true, stars, text: stars === 3 ? 'PERFECT! You used the fewest blocks possible!' : `You did it! (Can you do it with only ${L.par} blocks?)` }); return
        }
      }
    }
    setRunning(false); setCur(-1)
    setResult({ ok: false, text: b.got.length < info.batt.length ? `Bolt stopped. There's still a 🔋 battery to grab!` : 'Bolt stopped before the 🏁 flag. Add more commands!' })
  }
  useEffect(() => { const k = (e) => { const d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (d) { e.preventDefault(); add(d) } else if (e.key === 'Enter') run(); else if (e.key === 'Backspace') setProg(p => p.slice(0, -1)) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  const cell = Math.min(56, Math.floor(Math.min(560, window.innerWidth - 40) / info.w))
  return <Page title={`🤖 Level ${i + 1}: ${L.name}`} about={L.hint || 'Grab every 🔋 battery, then get to the 🏁 flag.'} theme={{ '--bg': '#1a2a3a', '--accent': '#a7f070' }}>
    <div className={styles.board} style={{ gridTemplateColumns: `repeat(${info.w}, ${cell}px)`, gridAutoRows: cell + 'px' }}>
      {L.map.flatMap((row, y) => [...row].map((ch, x) => {
        const k = x + ',' + y, isBot = bot.x === x && bot.y === y
        return <div key={k} className={ch === '#' ? styles.wall : styles.floor}>
          {ch === 'B' && !bot.got.includes(k) && <span className={styles.thing}>🔋</span>}
          {ch === 'F' && !isBot && <span className={styles.thing}>🏁</span>}
          {isBot && <img className={`${styles.bot} ${bot.bonk ? styles.bonk : ''}`} src={petSprite('robo', running ? (x + y) % 2 : 0)} alt="Bolt" style={{ transform: `scaleX(${bot.face})` }} />}
        </div>
      }))}
    </div>
    <div className={`${kit.panel} ${styles.code}`}>
      <div className={styles.progLine}><b>Commands</b><small>{used} of {L.cap} blocks</small></div>
      <div className={styles.prog}>{prog.length === 0 && <span className={kit.small}>Tap the arrows below to give Bolt commands…</span>}
        {prog.map((c, k) => <button key={k} className={`${styles.chip} ${cur === k ? styles.chipNow : ''}`} disabled={running} onClick={() => setProg(p => p.filter((_, j) => j !== k))} title="Tap to remove">{c.n > 1 && <i>🔁{c.n}</i>}{DIRS[c.dir][0]}</button>)}
        {rep > 1 && <span className={`${styles.chip} ${styles.pending}`}>🔁{rep} …</span>}</div>
      <div className={kit.row}>{Object.entries(DIRS).map(([d, [ic]]) => <button key={d} className={styles.arrow} disabled={running || full} onClick={() => add(d)}>{ic}</button>)}</div>
      {i >= 6 && <div className={kit.row}><span className={kit.small}>Repeat the next arrow:</span>{[2, 3, 4, 5, 6].map(n => <button key={n} className={`${kit.btn} ${rep === n ? kit.on : ''}`} disabled={running || used + 2 > L.cap} onClick={() => setRep(rep === n ? 1 : n)}>🔁{n}</button>)}</div>}
      <div className={kit.row}>
        <button className={kit.big} disabled={running || !prog.length} onClick={run}>▶ RUN</button>
        <button className={kit.btn} disabled={running} onClick={() => setProg(p => p.slice(0, -1))}>⌫ Undo</button>
        <button className={kit.btn} disabled={running} onClick={() => { setProg([]); setRep(1); reset() }}>🧹 Clear</button>
        <label className={styles.speed}>🐢<input type="range" min={120} max={700} defaultValue={380} onChange={(e) => { speed.current = 820 - +e.target.value }} />🐇</label>
      </div>
    </div>
    {result && <div className={`${kit.panel} ${styles.result}`}><b>{result.ok ? `${'⭐'.repeat(result.stars)} You did it!` : '🤔 Hmm…'}</b><p>{result.text}</p>
      <div className={kit.row}>{result.ok && <button className={kit.big} onClick={onNext}>{i + 1 < LEVELS.length ? 'Next level ➜' : '🏆 All done!'}</button>}<button className={kit.btn} onClick={reset}>Try again</button></div></div>}
    <div className={kit.row}><button className={kit.btn} onClick={onBack}>← All levels</button>{best > 0 && <span className={kit.small}>Best: {'⭐'.repeat(best)}</span>}</div>
  </Page>
}
