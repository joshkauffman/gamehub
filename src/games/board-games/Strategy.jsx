// ── Board Game Night, strategy shelf: boards for Nine Men's Morris and Go, plus Dominoes and Chinese Checkers ──
import { useEffect, useState } from 'react'
import styles from './BoardGames.module.css'
import { Setup } from './BoardGames.jsx'
import { COLORS } from './dice.js'
import { MP, morris, go, GN, dominoInit, dominoMoves, dominoPlay, dominoAI, ends, pips, HOLES, ccInit, ccMovesFrom, ccPlay, ccAI, CORNERS, inCorner, opposite } from './strategy.js'
import { earn } from '../../hub/coins.js'

const Shell = ({ title, back, status, children, onNew }) => (
  <div className={styles.page}><div className={styles.table}>
    <div className={styles.bar}><button className={styles.ghost} onClick={back}>← Menu</button><b>{title}</b>{onNew ? <button className={styles.ghost} onClick={onNew}>↻ New game</button> : <span />}</div>
    {status && <div className={styles.status}><span>{status}</span></div>}
    {children}
  </div></div>
)

// ── Nine Men's Morris board (used by the shared turn-game screen) ──
export function MorrisBoard({ s, legal, move, lock }) {
  const [from, setFrom] = useState(null)
  const [pend, setPend] = useState(null) // a move that made a mill: now pick what to take
  useEffect(() => { setFrom(null); setPend(null) }, [s])
  const placing = s.hand[s.turn] > 0
  const removeOpts = pend ? legal.filter(m => m.from === pend.from && m.to === pend.to && m.rm !== undefined).map(m => m.rm) : []
  const click = (i) => {
    if (lock) return
    if (pend) { if (removeOpts.includes(i)) move(legal.find(m => m.from === pend.from && m.to === pend.to && m.rm === i)); return }
    const tryMove = (f) => { const opts = legal.filter(m => m.from === f && m.to === i); if (!opts.length) return false; if (opts[0].rm === undefined) move(opts[0]); else setPend({ from: f, to: i }); return true }
    if (placing) { tryMove(null); return }
    if (s.b[i] === s.turn) { setFrom(i); return }
    if (from !== null) tryMove(from)
  }
  const pos = (i) => [MP[i][1] * 15 + 5, MP[i][0] * 15 + 5]
  const targets = placing ? legal.filter(m => m.from === null).map(m => m.to) : from !== null ? legal.filter(m => m.from === from).map(m => m.to) : []
  return <div className={styles.morrisWrap}>
    <svg className={styles.morris} viewBox="0 0 100 100">
      {[0, 1, 2].map(k => <rect key={k} x={5 + k * 15} y={5 + k * 15} width={90 - k * 30} height={90 - k * 30} fill="none" stroke="#3a2414" strokeWidth="1.2" />)}
      {[[50, 5, 50, 35], [50, 65, 50, 95], [5, 50, 35, 50], [65, 50, 95, 50]].map((l, k) => <line key={k} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#3a2414" strokeWidth="1.2" />)}
      {MP.map((_, i) => { const [x, y] = pos(i), v = s.b[i], t = targets.includes(i), rm = removeOpts.includes(i); return <g key={i} onClick={() => click(i)} style={{ cursor: 'pointer' }}>
        <circle cx={x} cy={y} r="4.4" fill="transparent" />
        {v < 0 && <circle cx={x} cy={y} r={t ? 2.2 : 1.6} fill={t ? '#2f6a4a' : '#3a2414'} />}
        {v >= 0 && <circle cx={x} cy={y} r="3.8" fill={v === 0 ? '#f4f0e8' : '#1a1410'} stroke={rm ? '#ff3a3a' : from === i ? '#f2b636' : v === 0 ? '#8a7a68' : '#5a4a40'} strokeWidth={rm || from === i ? 1.2 : 0.6} />}
        {rm && <text x={x} y={y + 1.5} textAnchor="middle" fontSize="4">❌</text>}
      </g> })}
    </svg>
    <p className={styles.small2}>{pend ? '🎉 You made a mill (three in a row)! Click an enemy piece to take it.' : placing ? `Place your pieces (${s.hand[0]} left for White, ${s.hand[1]} for Black). Make three in a row to take a piece!` : morris.onBoard(s, s.turn) === 3 ? 'Only 3 left: you can FLY to any empty spot!' : 'Click one of your pieces, then a spot next to it.'}</p>
  </div>
}

// ── Go board ──
export function GoBoard({ s, legal, move, lock, res }) {
  const terr = res ? go.territory(s) : null
  const cells = []
  for (let i = 0; i < GN * GN; i++) {
    const v = s.b[i], ok = !lock && v < 0 && legal.includes(i)
    cells.push(<button key={i} className={styles.gsq} onClick={() => ok && move(i)}>
      {v >= 0 && <span className={`${styles.stone} ${v === 0 ? styles.black : styles.white} ${s.last === i ? styles.lastStone : ''}`} />}
      {terr && v < 0 && terr[i] >= 0 && <i className={`${styles.terr} ${terr[i] === 0 ? styles.black : styles.white}`} />}
    </button>)
  }
  return <div className={styles.goWrap}>
    <div className={styles.go} style={{ gridTemplateColumns: `repeat(${GN}, 1fr)`, width: 'min(560px, 94vw)' }}>{cells}</div>
    <p className={styles.small2}>Captured: Black {s.caps[0]} · White {s.caps[1]}. Surround stones to capture them! When neither player has a good move, both pass and the bigger area wins.{s.last === 'pass' ? ' (The last player passed.)' : ''}</p>
  </div>
}

// ════════ Dominoes ════════
function Tile({ t, onClick, sel, dim, flat }) {
  const P = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
  const half = (n) => <span className={styles.dhalf}>{Array.from({ length: 9 }, (_, k) => <i key={k} className={P[n].includes(k) ? styles.dpip : ''} />)}</span>
  return <span className={`${styles.domino} ${flat ? styles.dflat : ''} ${sel ? styles.psel : ''} ${dim ? styles.pdim : ''}`} onClick={onClick}>{half(t[0])}<b />{half(t[1])}</span>
}
export function Dominoes({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [sel, setSel] = useState(null)
  const nm = (k) => (k === 0 ? 'You' : `🤖 ${COLORS[k].name}`)
  const start = (c) => { const n = Math.max(2, c.n); setCfg({ ...c, n }); const d = dominoInit(n); d.log = [`${nm(d.turn)} ${d.turn ? 'has' : 'have'} the biggest double and ${d.turn ? 'goes' : 'go'} first!`]; setS(d); setSel(null) }
  const out = s ? s.hands.findIndex(h => !h.length) : -1
  const blocked = s && s.passes >= s.hands.length
  const winner = out >= 0 ? out : blocked ? s.hands.map((h, k) => [pips(h), k]).sort((a, b) => a[0] - b[0])[0][1] : -1
  const add = (n, t) => { n.log = [...n.log.slice(-4), t] }
  function act(p, m) { setS(o => { const n = dominoPlay(o, p, m); const t = o.hands[p][m.k]; add(n, `${nm(p)} played ${t[0]}|${t[1]}.${n.hands[p].length === 1 ? ' One tile left!' : ''}`); return n }); setSel(null) }
  function drawOrPass(p) { setS(o => { const n = { ...o, hands: o.hands.map(h => [...h]), yard: [...o.yard] }; if (n.yard.length) { n.hands[p].push(n.yard.pop()); add(n, `${nm(p)} drew from the pile.`) } else { n.turn = (p + 1) % n.hands.length; n.passes = o.passes + 1; add(n, `${nm(p)} can't play and passed.`) } return n }) }
  useEffect(() => {
    if (!s || winner >= 0 || s.turn === 0) return
    const t = setTimeout(() => { const m = dominoAI(s, s.turn, cfg.level); if (m) act(s.turn, m); else drawOrPass(s.turn) }, 850)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0) earn('board-win-dominoes', 3) }, [winner])
  if (!cfg) return <Setup game={game} back={back} many cpuFill onStart={start} />
  const M = winner < 0 && s.turn === 0 ? dominoMoves(s, 0) : []
  const e = ends(s)
  const mineOpts = sel !== null ? M.filter(m => m.k === sel) : []
  return (
    <Shell title="🁫 Dominoes" back={() => setCfg(null)} onNew={() => start(cfg)} status={winner >= 0 ? `🏆 ${nm(winner)} ${winner ? 'wins' : 'win'}!${blocked ? ' (Everyone was stuck, so the fewest dots won.)' : ''}` : s.turn === 0 ? (e ? `Your turn · match a ${e[0]} or a ${e[1]}` : 'Your turn · play any tile') : `${nm(s.turn)} is thinking…`}>
      <div className={styles.row}>{s.hands.map((h, k) => k ? <span key={k} className={`${styles.who} ${s.turn === k ? styles.whoOn : ''}`} style={{ borderColor: COLORS[k].c }}>{nm(k)}: {h.length} tiles</span> : null)}<span className={styles.small2}>🁫 {s.yard.length} in the pile</span></div>
      <div className={styles.dline}>{mineOpts.some(m => m.side === 'L') && <button className={styles.dEnd} onClick={() => act(0, mineOpts.find(m => m.side === 'L'))}>⬅️ Here</button>}{s.line.map((t, k) => <Tile key={k} t={t} flat={t[0] !== t[1]} />)}{!s.line.length && <span className={styles.small2}>Play the first tile!</span>}{mineOpts.some(m => m.side === 'R') && <button className={styles.dEnd} onClick={() => act(0, mineOpts.find(m => m.side === 'R'))}>Here ➡️</button>}</div>
      <div className={styles.cbLog}>{s.log.map((l, k) => <p key={k}>{l}</p>)}</div>
      {winner < 0 && s.turn === 0 && !M.length && <button className={styles.big} onClick={() => drawOrPass(0)}>{s.yard.length ? '🁫 No match: draw a tile' : '⏭️ Pass'}</button>}
      <div className={styles.hand}>{s.hands[0].map((t, k) => <Tile key={t.join()} t={t} sel={sel === k} dim={s.turn === 0 && !M.some(m => m.k === k)} onClick={() => { const opts = M.filter(m => m.k === k); if (!opts.length) return; if (opts.length === 1 || opts.every(o => o.side === opts[0].side) || (e && e[0] === e[1])) act(0, opts[0]); else setSel(k) }} />)}</div>
      {mineOpts.length > 1 && <p className={styles.small2}>That tile fits on both ends: pick a side!</p>}
    </Shell>
  )
}

// ════════ Chinese Checkers ════════
const CC_COL = ['#e8453c', '#3a7ae8', '#3aa84a', '#f2c230', '#b84ae8', '#f28a2a']
export function ChineseCheckers({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [sel, setSel] = useState(null)
  const start = (c) => { const n = c.n; setCfg(c); setS(ccInit(n)); setSel(null) }
  const n = s?.seats.length || 0
  const over = s && s.done.length >= n - 1
  const human = (p) => p < cfg.humans
  useEffect(() => {
    if (!s || over || human(s.turn)) return
    const t = setTimeout(() => { const m = ccAI(s, cfg.level); if (m) setS(ccPlay(s, m[0], m[1])); else setS({ ...s, turn: (s.turn + 1) % n }) }, 450)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s?.done[0] === 0 && cfg.humans === 1) earn('board-win-chinesecheckers', 5) }, [s?.done.length]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <CCSetup game={game} back={back} onStart={start} />
  const targets = sel !== null ? ccMovesFrom(s, sel) : []
  const px = (h) => [(h[0] + h[1] / 2) * 6 + 55, h[1] * 5.2 + 50]
  const nm = (p) => `${human(p) ? '🧑' : '🤖'} ${['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'][p]}`
  return (
    <Shell title="✡️ Chinese Checkers" back={() => setCfg(null)} onNew={() => start(cfg)} status={over ? `🏆 ${s.done.map((p, k) => `${['1st', '2nd', '3rd', '4th', '5th'][k]}: ${nm(p)}`).join(' · ')}` : `${nm(s.turn)}'s turn${human(s.turn) ? ' · click a marble, then where it goes (hop over marbles to go far!)' : ''}${s.done.length ? ` · finished: ${s.done.map(nm).join(', ')}` : ''}`}>
      <svg className={styles.cc} viewBox="0 0 110 100">
        <polygon points="55,6 93,72 17,72" fill="#e8c890" opacity="0.5" /><polygon points="55,94 93,28 17,28" fill="#e8c890" opacity="0.5" />
        {s.seats.map((c, p) => { const cells = HOLES.filter(h => inCorner(h, opposite(c))); const [x, y] = cells.reduce((a, h) => { const [hx, hy] = px(h); return [a[0] + hx / 10, a[1] + hy / 10] }, [0, 0]); return <circle key={p} cx={x} cy={y} r="7" fill={CC_COL[p]} opacity="0.13" /> })}
        {HOLES.map((h, i) => { const [x, y] = px(h), v = s.b[i], t = targets.includes(i); return <g key={i} onClick={() => { if (over || !human(s.turn)) return; if (t) { setS(ccPlay(s, sel, i)); setSel(null) } else if (v === s.turn) setSel(i) }} style={{ cursor: 'pointer' }}>
          <circle cx={x} cy={y} r="2.2" fill={t ? '#5ad86a' : '#8a6a48'} opacity={v < 0 ? 0.55 : 1} />
          {v >= 0 && <circle cx={x} cy={y} r="2.3" fill={CC_COL[v]} stroke={sel === i ? '#fff' : s.last?.[1] === i ? '#ffe14a' : '#0006'} strokeWidth={sel === i ? 0.9 : 0.4} />}
        </g> })}
      </svg>
      <p className={styles.small2}>Get all 10 marbles into the triangle across from you. You can step one space, or hop over any marble again and again!</p>
    </Shell>
  )
  void CORNERS
}
function CCSetup({ game, back, onStart }) {
  const [n, setN] = useState(2), [humans, setHumans] = useState(1), [level, setLevel] = useState('medium')
  return (
    <div className={styles.page}><div className={styles.setup}>
      <button className={styles.ghost} onClick={back}>← All games</button>
      <h1>{game.emoji} {game.name}</h1><p className={styles.lede}>{game.about}</p>
      <h3>How many players?</h3><div className={styles.row}>{[2, 3, 4, 6].map(k => <button key={k} className={n === k ? styles.on : ''} onClick={() => { setN(k); setHumans(Math.min(humans, k)) }}>{k} players</button>)}</div>
      <h3>How many are real people? (the rest are the computer)</h3><div className={styles.row}>{Array.from({ length: n }, (_, k) => k + 1).map(k => <button key={k} className={humans === k ? styles.on : ''} onClick={() => setHumans(k)}>{k}</button>)}</div>
      {humans < n && <><h3>How good is the computer?</h3><div className={styles.row}>{[['easy', '😊 Easy'], ['medium', '🤔 Medium'], ['hard', '😈 Hard']].map(([k, l]) => <button key={k} className={level === k ? styles.on : ''} onClick={() => setLevel(k)}>{l}</button>)}</div></>}
      <button className={styles.big} onClick={() => onStart({ n, humans, level })}>▶ Play!</button>
    </div></div>
  )
}
