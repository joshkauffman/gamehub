// ── Board Game Night, party shelf: Memory Match, Bingo and Who Is It? ──
import { useEffect, useMemo, useRef, useState } from 'react'
import styles from './BoardGames.module.css'
import { Setup } from './BoardGames.jsx'
import { COLORS } from './dice.js'
import { earn } from '../../hub/coins.js'

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
const Shell = ({ title, back, status, children, onNew }) => (
  <div className={styles.page}><div className={styles.table}>
    <div className={styles.bar}><button className={styles.ghost} onClick={back}>← Menu</button><b>{title}</b>{onNew ? <button className={styles.ghost} onClick={onNew}>↻ New game</button> : <span />}</div>
    {status && <div className={styles.status}><span>{status}</span></div>}
    {children}
  </div></div>
)

// ════════ Memory Match ════════
const PICS = ['🐶', '🐱', '🦊', '🐸', '🐼', '🦁', '🐵', '🦄', '🐙', '🦖', '🐝', '🦋', '🍕', '🍩', '🚀', '⚽', '🎸', '🌈']
export function Memory({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [cards, setCards] = useState([])
  const [open, setOpen] = useState([])
  const [owner, setOwner] = useState({})
  const [turn, setTurn] = useState(0)
  const [seen, setSeen] = useState({})
  const lock = useRef(false)
  const start = (c) => { const n = c.size || 8; setCfg(c); setCards(shuffle([...PICS.slice(0, n), ...PICS.slice(0, n)].map((e, i) => ({ e, i })).map((x, k) => ({ ...x, k })))); setOpen([]); setOwner({}); setTurn(0); setSeen({}) }
  const solo = cfg?.mode === 'solo', vsCpu = cfg?.mode === 'cpu'
  const done = cards.length && Object.keys(owner).length === cards.length
  const flipped = (k) => open.includes(k) || owner[k] !== undefined
  function flip(k) {
    if (lock.current || flipped(k) || open.length >= 2) return
    const o = [...open, k]; setOpen(o); setSeen(sn => ({ ...sn, [k]: cards[k].e }))
    if (o.length === 2) {
      lock.current = true
      const [a, b] = o, match = cards[a].e === cards[b].e
      setTimeout(() => { if (match) setOwner(w => ({ ...w, [a]: turn, [b]: turn })); else setTurn(t => (solo ? t : 1 - t)); setOpen([]); lock.current = false }, match ? 500 : 1000)
    }
  }
  // the computer flips two cards, one after the other
  function cpuPair(a, b) {
    lock.current = true; setOpen([a]); setSeen(sn => ({ ...sn, [a]: cards[a].e }))
    setTimeout(() => {
      setOpen([a, b]); setSeen(sn => ({ ...sn, [b]: cards[b].e }))
      const match = cards[a].e === cards[b].e
      setTimeout(() => { if (match) setOwner(w => ({ ...w, [a]: 1, [b]: 1 })); else setTurn(0); setOpen([]); lock.current = false }, match ? 500 : 1000)
    }, 600)
  }
  useEffect(() => {
    if (!vsCpu || turn !== 1 || done || lock.current) return
    const t = setTimeout(() => {
      const hidden = cards.map((c, k) => k).filter(k => !flipped(k))
      const memo = cfg.level === 'hard' ? 1 : cfg.level === 'medium' ? 0.6 : 0.25
      const known = hidden.filter(k => seen[k] && Math.random() < memo)
      // a pair we remember?
      for (const a of known) for (const b of known) if (a < b && cards[a].e === cards[b].e) { cpuPair(a, b); return }
      const a = hidden[Math.floor(Math.random() * hidden.length)], mate = known.find(k => k !== a && cards[k].e === cards[a].e), rest = hidden.filter(k => k !== a)
      cpuPair(a, mate ?? rest[Math.floor(Math.random() * rest.length)])
    }, 700)
    return () => clearTimeout(t)
  }, [turn, owner, cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const score = [0, 1].map(p => Object.values(owner).filter(v => v === p).length / 2)
  useEffect(() => { if (done && (solo || score[0] > score[1])) earn('board-win-memory', 2) }, [done]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <MemorySetup game={game} back={back} onStart={start} />
  const names = vsCpu ? ['You', '🤖 Computer'] : ['Player 1', 'Player 2']
  return (
    <Shell title="🧠 Memory Match" back={() => setCfg(null)} onNew={() => start(cfg)} status={done ? (solo ? '🎉 You found every pair!' : score[0] === score[1] ? '🤝 A tie!' : `🏆 ${names[score[0] > score[1] ? 0 : 1]} wins ${Math.max(...score)} to ${Math.min(...score)}!`) : solo ? `Pairs found: ${score[0]}` : `${names[turn] === 'You' ? 'Your' : names[turn] + "'s"} turn · ${names[0]}: ${score[0]} · ${names[1]}: ${score[1]}`}>
      <div className={styles.mem} style={{ gridTemplateColumns: `repeat(${cards.length > 24 ? 6 : 4}, 1fr)` }}>{cards.map((c, k) => <button key={k} className={`${styles.memCard} ${flipped(k) ? styles.memUp : ''} ${owner[k] !== undefined ? (owner[k] ? styles.memP2 : styles.memP1) : ''}`} onClick={() => !(vsCpu && turn === 1) && flip(k)}>{flipped(k) ? c.e : '❓'}</button>)}</div>
    </Shell>
  )
}
function MemorySetup({ game, back, onStart }) {
  const [mode, setMode] = useState('cpu'), [level, setLevel] = useState('medium'), [size, setSize] = useState(8)
  return (
    <div className={styles.page}><div className={styles.setup}>
      <button className={styles.ghost} onClick={back}>← All games</button>
      <h1>{game.emoji} {game.name}</h1><p className={styles.lede}>{game.about}</p>
      <h3>Who's playing?</h3><div className={styles.row}>{[['solo', '🧍 Just me'], ['cpu', '🤖 Me vs the computer'], ['2p', '👫 Two players']].map(([k, l]) => <button key={k} className={mode === k ? styles.on : ''} onClick={() => setMode(k)}>{l}</button>)}</div>
      <h3>How many pairs?</h3><div className={styles.row}>{[[6, '6 (easy)'], [8, '8'], [12, '12'], [18, '18 (hard!)']].map(([k, l]) => <button key={k} className={size === k ? styles.on : ''} onClick={() => setSize(k)}>{l}</button>)}</div>
      {mode === 'cpu' && <><h3>How good is the computer's memory?</h3><div className={styles.row}>{[['easy', '😊 Forgetful'], ['medium', '🤔 OK'], ['hard', '😈 Perfect']].map(([k, l]) => <button key={k} className={level === k ? styles.on : ''} onClick={() => setLevel(k)}>{l}</button>)}</div></>}
      <button className={styles.big} onClick={() => onStart({ mode, level, size })}>▶ Play!</button>
    </div></div>
  )
}

// ════════ Bingo ════════
const COLS = 'BINGO'
function bingoCard() { const card = []; for (let c = 0; c < 5; c++) { const nums = shuffle(Array.from({ length: 15 }, (_, k) => c * 15 + k + 1)).slice(0, 5); for (let r = 0; r < 5; r++) card[r * 5 + c] = nums[r] } card[12] = 0; return card }
const lineDone = (card, marks) => { const m = (i) => card[i] === 0 || marks.has(card[i]); for (let r = 0; r < 5; r++) if ([0, 1, 2, 3, 4].every(c => m(r * 5 + c))) return true; for (let c = 0; c < 5; c++) if ([0, 1, 2, 3, 4].every(r => m(r * 5 + c))) return true; return [0, 6, 12, 18, 24].every(m) || [4, 8, 12, 16, 20].every(m) }
export function Bingo({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [cards, setCards] = useState([])
  const [called, setCalled] = useState([])
  const [mine, setMine] = useState(new Set())
  const [winner, setWinner] = useState(null)
  const [msg, setMsg] = useState('')
  const bag = useRef([])
  const start = (c) => { const n = Math.max(2, c.n); setCfg({ ...c, n }); setCards(Array.from({ length: n }, bingoCard)); setCalled([]); setMine(new Set()); setWinner(null); setMsg('Numbers get called every few seconds. Click them on your card!'); bag.current = shuffle(Array.from({ length: 75 }, (_, k) => k + 1)) }
  const speed = cfg?.level === 'hard' ? 2600 : cfg?.level === 'medium' ? 3400 : 4400
  useEffect(() => {
    if (!cfg || winner !== null) return
    const t = setTimeout(() => {
      const n = bag.current.pop(); if (!n) return
      const all = [...called, n]; setCalled(all)
      // computers mark automatically, and shout BINGO a moment after they get a line
      const set = new Set(all)
      for (let p = 1; p < cards.length; p++) if (lineDone(cards[p], set)) { const delay = cfg.level === 'hard' ? 800 : cfg.level === 'medium' ? 1600 : 2600; setTimeout(() => setWinner(w => (w === null ? p : w)), delay) }
    }, speed)
    return () => clearTimeout(t)
  }, [cfg, called, winner]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0) earn('board-win-bingo', 3) }, [winner])
  if (!cfg) return <Setup game={game} back={back} many cpuFill onStart={start} />
  const last = called[called.length - 1], calledSet = new Set(called)
  const shout = () => { if (lineDone(cards[0], new Set([...mine].filter(x => calledSet.has(x))))) setWinner(w => (w === null ? 0 : w)); else setMsg('🤭 Not yet! You need 5 in a row (across, down or corner to corner).') }
  return (
    <Shell title="🎱 Bingo" back={() => setCfg(null)} onNew={() => start(cfg)} status={winner !== null ? (winner === 0 ? '🎉 BINGO! You win!' : `🤖 ${COLORS[winner].name} shouted BINGO first!`) : msg}>
      <div className={styles.row}><span className={styles.ball}>{last ? `${COLS[Math.floor((last - 1) / 15)]}-${last}` : '…'}</span><span className={styles.small2}>Called so far: {called.slice(-12).map(n => `${COLS[Math.floor((n - 1) / 15)]}${n}`).join(' · ')}</span></div>
      <div className={styles.bingos}>
        <div className={styles.bingo}>{COLS.split('').map(c => <b key={c}>{c}</b>)}{cards[0].map((n, i) => <button key={i} className={`${styles.bcell} ${n === 0 || mine.has(n) ? styles.bmark : ''}`} onClick={() => { if (n && calledSet.has(n)) setMine(m => new Set([...m, n])); else if (n) setMsg(`${n} hasn't been called yet!`) }}>{n === 0 ? '⭐' : n}</button>)}</div>
        <div className={styles.miniBingos}>{cards.slice(1).map((cd, p) => <div key={p} className={styles.miniBingo} style={{ borderColor: COLORS[p + 1].c }}><small>🤖 {COLORS[p + 1].name}</small><div>{cd.map((n, i) => <i key={i} className={n === 0 || calledSet.has(n) ? styles.bmark : ''} />)}</div></div>)}</div>
      </div>
      {winner === null && <button className={styles.big} onClick={shout}>📣 BINGO!</button>}
    </Shell>
  )
}

// ════════ Who Is It? ════════
// 24 made-up characters drawn from their traits
const NAMES = ['Ada', 'Bo', 'Cal', 'Dee', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Jo', 'Kai', 'Lulu', 'Max', 'Nia', 'Oz', 'Pip', 'Quinn', 'Rex', 'Sol', 'Tess', 'Uma', 'Vic', 'Wren', 'Zed']
const HAIR = { black: '#1a1410', brown: '#7a4a22', blond: '#f0c850', red: '#d8582a', white: '#e8e8e8', blue: '#3a8ad8' }
const SKIN = ['#f8d8b8', '#f0c8a0', '#d8a070', '#a86a40', '#6a4028']
export const PEOPLE = NAMES.map((name, k) => {
  const r = (n) => ((k * 7919 + n * 104729) % 97) / 97
  const hairKeys = Object.keys(HAIR)
  return { name, hair: hairKeys[k % 6], glasses: r(1) < 0.4, hat: r(2) < 0.33, mustache: k % 4 === 1 || k % 7 === 3, bald: k % 9 === 4, earrings: r(3) < 0.35, smile: r(4) < 0.6, eyes: r(5) < 0.5 ? 'blue' : 'brown', skin: SKIN[k % 5], bow: r(6) < 0.25 }
})
export const QUESTIONS = [
  { q: 'Do they wear glasses?', t: (p) => p.glasses }, { q: 'Do they wear a hat?', t: (p) => p.hat }, { q: 'Do they have a mustache?', t: (p) => p.mustache },
  { q: 'Are they bald?', t: (p) => p.bald }, { q: 'Do they wear earrings?', t: (p) => p.earrings }, { q: 'Are they smiling?', t: (p) => p.smile },
  { q: 'Do they have blue eyes?', t: (p) => p.eyes === 'blue' }, { q: 'Do they wear a bow?', t: (p) => p.bow },
  ...Object.keys(HAIR).map(h => ({ q: `Do they have ${h} hair?`, t: (p) => !p.bald && p.hair === h })),
]
function Face({ p, down, onClick, me }) {
  return <button className={`${styles.face} ${down ? styles.faceDown : ''} ${me ? styles.faceMe : ''}`} onClick={onClick}>
    <svg viewBox="0 0 100 110">
      <rect x="0" y="0" width="100" height="110" rx="10" fill={down ? '#6a4428' : '#cfe8ff'} />
      {!down && <>
        {!p.bald && <ellipse cx="50" cy="42" rx="34" ry="30" fill={HAIR[p.hair]} />}
        <ellipse cx="50" cy="55" rx="27" ry="31" fill={p.skin} />
        {!p.bald && <path d="M23 45 Q50 15 77 45 Q70 30 50 28 Q30 30 23 45" fill={HAIR[p.hair]} />}
        <circle cx="40" cy="52" r="4" fill={p.eyes === 'blue' ? '#2a6ad8' : '#4a2a10'} /><circle cx="60" cy="52" r="4" fill={p.eyes === 'blue' ? '#2a6ad8' : '#4a2a10'} />
        {p.glasses && <g fill="none" stroke="#1a1410" strokeWidth="2.5"><circle cx="40" cy="52" r="8" /><circle cx="60" cy="52" r="8" /><line x1="48" y1="52" x2="52" y2="52" /></g>}
        {p.mustache && <path d="M38 70 Q50 64 62 70 Q50 74 38 70" fill={HAIR[p.hair === 'white' ? 'white' : p.hair]} stroke="#0003" />}
        <path d={p.smile ? 'M40 76 Q50 86 60 76' : 'M41 79 L59 79'} stroke="#7a2a2a" strokeWidth="3" fill="none" strokeLinecap="round" />
        {p.earrings && <><circle cx="23" cy="64" r="3.5" fill="#f2c230" /><circle cx="77" cy="64" r="3.5" fill="#f2c230" /></>}
        {p.hat && <><rect x="18" y="20" width="64" height="8" rx="3" fill="#2a4ab8" /><rect x="30" y="4" width="40" height="20" rx="6" fill="#2a4ab8" /></>}
        {p.bow && <path d="M62 22 l12 -8 l0 16 z M62 22 l-12 -8 l0 16 z" fill="#ff4a8a" transform="translate(10 4)" />}
      </>}
      {down && <text x="50" y="62" textAnchor="middle" fontSize="34">❌</text>}
    </svg>
    <b>{p.name}</b>
  </button>
}
export function WhoIsIt({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [mySecret, setMySecret] = useState(null)
  const [cpuSecret, setCpuSecret] = useState(null)
  const [down, setDown] = useState(new Set())
  const [cpuLeft, setCpuLeft] = useState([])
  const [turn, setTurn] = useState(0)
  const [log, setLog] = useState([])
  const [winner, setWinner] = useState(null)
  const [asked, setAsked] = useState(new Set())
  const start = (c) => { setCfg(c); setMySecret(PEOPLE[Math.floor(Math.random() * 24)]); setCpuSecret(PEOPLE[Math.floor(Math.random() * 24)]); setDown(new Set()); setCpuLeft(PEOPLE.map(p => p.name)); setTurn(0); setWinner(null); setAsked(new Set()); setLog(['Ask a question about the computer\'s secret person, or make a guess!']) }
  const addLog = (t) => setLog(l => [...l.slice(-5), t])
  function myAsk(Q) {
    if (turn !== 0 || winner !== null) return
    const yes = Q.t(cpuSecret); addLog(`You asked: ${Q.q} 🤖 "${yes ? 'YES!' : 'Nope.'}"`); setAsked(a => new Set([...a, Q.q]))
    if (cfg.auto) setDown(d => new Set([...d, ...PEOPLE.filter(p => Q.t(p) !== yes).map(p => p.name)]))
    setTurn(1)
  }
  function myGuess(p) { if (turn !== 0 || winner !== null) return; if (p.name === cpuSecret.name) { setWinner(0); addLog(`🎉 YES! It was ${p.name}!`) } else { addLog(`You guessed ${p.name}… nope!`); setDown(d => new Set([...d, p.name])); setTurn(1) } }
  useEffect(() => {
    if (!cfg || turn !== 1 || winner !== null) return
    const t = setTimeout(() => {
      const left = PEOPLE.filter(p => cpuLeft.includes(p.name))
      if (left.length === 1 || (left.length <= 3 && cfg.level === 'easy' && Math.random() < 0.5)) { const g = left[Math.floor(Math.random() * left.length)]; if (g.name === mySecret.name) { setWinner(1); addLog(`🤖 "Is it ${g.name}?" Yes… the computer wins!`) } else { addLog(`🤖 "Is it ${g.name}?" No!`); setCpuLeft(l => l.filter(n => n !== g.name)); setTurn(0) } return }
      // the best question splits the people left in half
      let best = QUESTIONS[0], bv = 99
      for (const Q of QUESTIONS) { const y = left.filter(Q.t).length; if (!y || y === left.length) continue; const v = Math.abs(y - left.length / 2) + (cfg.level === 'easy' ? Math.random() * 8 : cfg.level === 'medium' ? Math.random() * 3 : 0); if (v < bv) { bv = v; best = Q } }
      const yes = best.t(mySecret); addLog(`🤖 asked: ${best.q} You: "${yes ? 'Yes' : 'No'}"`)
      setCpuLeft(l => l.filter(n => best.t(PEOPLE.find(p => p.name === n)) === yes)); setTurn(0)
    }, 1300)
    return () => clearTimeout(t)
  }, [turn]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0) earn('board-win-whoisit-' + cfg.level, cfg.level === 'hard' ? 5 : 3) }, [winner]) // eslint-disable-line react-hooks/exhaustive-deps
  const left = useMemo(() => PEOPLE.filter(p => !down.has(p.name)), [down])
  if (!cfg) return <WhoSetup game={game} back={back} onStart={start} />
  return (
    <Shell title="🕵️ Who Is It?" back={() => setCfg(null)} onNew={() => start(cfg)} status={winner === 0 ? `🏆 You figured it out! It was ${cpuSecret.name}!` : winner === 1 ? `🤖 The computer guessed your person (${mySecret.name})! Its person was ${cpuSecret.name}.` : turn === 0 ? `Your turn · ${left.length} people left` : '🤖 The computer is thinking…'}>
      <div className={styles.whoWrap}>
        <div className={styles.faces}>{PEOPLE.map(p => <Face key={p.name} p={p} down={down.has(p.name)} onClick={() => setDown(d => { const n = new Set(d); if (n.has(p.name)) n.delete(p.name); else n.add(p.name); return n })} />)}</div>
        <div className={styles.whoSide}>
          <p className={styles.small2}>Your secret person (the computer is trying to guess it):</p>
          <Face p={mySecret} me />
          <p className={styles.small2}>🤖 The computer has {cpuLeft.length} {cpuLeft.length === 1 ? 'person' : 'people'} left.</p>
          <div className={styles.cbLog}>{log.map((l, k) => <p key={k}>{l}</p>)}</div>
        </div>
      </div>
      {winner === null && turn === 0 && <>
        <div className={styles.questions}>{QUESTIONS.map(Q => <button key={Q.q} disabled={asked.has(Q.q)} onClick={() => myAsk(Q)}>{Q.q}</button>)}</div>
        <div className={styles.row}><span className={styles.small2}>Think you know?</span><select className={styles.sel} value="" onChange={e => { const p = PEOPLE.find(x => x.name === e.target.value); if (p) myGuess(p) }}><option value="">🎯 Guess who it is…</option>{left.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}</select></div>
        <p className={styles.small2}>{cfg.auto ? 'People who don\'t match get flipped down for you.' : 'Click people to flip them down when they can\'t be the one.'}</p>
      </>}
    </Shell>
  )
}
function WhoSetup({ game, back, onStart }) {
  const [level, setLevel] = useState('medium'), [auto, setAuto] = useState(true)
  return (
    <div className={styles.page}><div className={styles.setup}>
      <button className={styles.ghost} onClick={back}>← All games</button>
      <h1>{game.emoji} {game.name}</h1><p className={styles.lede}>{game.about}</p>
      <h3>How good is the computer?</h3><div className={styles.row}>{[['easy', '😊 Easy'], ['medium', '🤔 Medium'], ['hard', '😈 Hard']].map(([k, l]) => <button key={k} className={level === k ? styles.on : ''} onClick={() => setLevel(k)}>{l}</button>)}</div>
      <h3>Flip people down for me?</h3><div className={styles.row}><button className={auto ? styles.on : ''} onClick={() => setAuto(true)}>✅ Yes, do it for me</button><button className={!auto ? styles.on : ''} onClick={() => setAuto(false)}>✋ No, I'll do it myself</button></div>
      <button className={styles.big} onClick={() => onStart({ level, auto })}>▶ Play!</button>
    </div></div>
  )
}
