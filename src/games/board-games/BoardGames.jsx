// ── Board Game Night: classic board games against the computer or a friend on the same computer ──
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './BoardGames.module.css'
import * as chess from './chess.js'
import { checkers, four, five, reversi, mancala, dots } from './games.js'
import { COLORS, roll, JUMPS, snakesMove, snakesCell, ludoMoves, ludoApply, ludoAI, ludoCell, LOOP, HOME_PATH, SAFE, loopSq } from './dice.js'
import { earn } from '../../hub/coins.js'
import { Yacht, MoneyTown, Backgammon, SeaBattle, CodeBreaker } from './More.jsx'
import { War, GoFish, CrazyEights, Solitaire, RainbowStables } from './Cards.jsx'
import { Memory, Bingo, WhoIsIt } from './Party.jsx'
import { MorrisBoard, GoBoard, Dominoes, ChineseCheckers } from './Strategy.jsx'
import { morris, go } from './strategy.js'
import { SweetTrail, Mystery, CaptureFlag, Conquer, WordTiles } from './Adventure.jsx'

// chess uses 'w'/'b' for whose turn it is; everything else uses 0/1
const chessG = { init: chess.init, legal: chess.legal, play: chess.play, result: chess.result, ai: chess.ai, turnOf: (s) => (s.turn === 'w' ? 0 : 1) }
const T = (G, s) => (G.turnOf ? G.turnOf(s) : s.turn)

const GAMES = [
  { id: 'chess', name: 'Chess', emoji: '♟️', G: chessG, sides: ['White', 'Black'], about: 'The king of board games! Checkmate the other king to win. Pawns that reach the end become queens.' },
  { id: 'checkers', name: 'Checkers', emoji: '🔴', G: checkers, sides: ['Red', 'Black'], about: 'Jump over pieces to capture them (you have to jump if you can!). Reach the far side to become a king.' },
  { id: 'four', name: 'Four in a Row', emoji: '🟡', G: four, sides: ['Red', 'Yellow'], about: 'Drop discs into the columns. First to get four in a row (any direction) wins.' },
  { id: 'reversi', name: 'Reversi', emoji: '⚫', G: reversi, sides: ['Black', 'White'], about: 'Trap the other color between yours to flip them. Most discs at the end wins. Corners are super strong!' },
  { id: 'five', name: 'Five in a Row', emoji: '⭕', G: five, sides: ['Black', 'White'], about: 'Take turns placing stones. First to make a line of five wins.' },
  { id: 'mancala', name: 'Mancala', emoji: '🪨', G: mancala, sides: ['Bottom', 'Top'], about: 'Pick up a pit of stones and drop one in each pit going around. End in your store for another turn! End in an empty pit on your side to capture.' },
  { id: 'dots', name: 'Dots & Boxes', emoji: '🔲', G: dots, sides: ['Blue', 'Pink'], about: 'Take turns drawing lines. Close a box to claim it and go again. Careful not to give away the third side!' },
  { id: 'chinese', name: 'Chinese Checkers', emoji: '✡️', custom: ChineseCheckers, about: 'Race your 10 marbles across the star into the opposite triangle. Hop over marbles again and again to zoom across! 2, 3, 4 or 6 players.' },
  { id: 'morris', name: "Nine Men's Morris", emoji: '⭕', G: morris, sides: ['White', 'Black'], about: 'A game over 2,000 years old! Place and move your 9 pieces. Make three in a row (a mill) to take one of theirs.' },
  { id: 'dominoes', name: 'Dominoes', emoji: '🁫', custom: Dominoes, about: 'Match the dots on the ends of the line. Can\'t play? Draw from the pile. First to play all their tiles wins!' },
  { id: 'go', name: 'Go', emoji: '⚫', G: go, sides: ['Black', 'White'], about: 'The ancient game of surrounding. Place stones to fence in empty space and capture stones you surround. Small 9×9 board.' },
  { id: 'mystery', name: 'Mystery Mansion', emoji: '🏚️', custom: Mystery, about: 'Someone took the Golden Cake! Ask questions, collect clues, and be the first detective to say WHO did it, WHERE, and WITH WHAT.' },
  { id: 'ctf', name: 'Capture the Flag', emoji: '🚩', custom: CaptureFlag, about: 'Two hidden armies! You can\'t see what the enemy pieces are until you battle them. Find and capture their flag, but watch out for bombs!' },
  { id: 'conquer', name: 'Conquer the Map', emoji: '🗺️', custom: Conquer, about: 'Roll dice to battle for Candy Land, Dino Land, Ice Land and Robot Land. Take over the whole world!' },
  { id: 'sweettrail', name: 'Sweet Trail', emoji: '🍬', custom: SweetTrail, about: 'An easy candy race for little kids! Draw a color card and hop to that color. First to the Candy Castle wins.' },
  { id: 'wordtiles', name: 'Word Tiles', emoji: '🔤', custom: WordTiles, about: 'Spell words with letter tiles on the board, crossword style. Land on bonus squares for big points!' },
  { id: 'snakes', name: 'Snakes & Ladders', emoji: '🐍', dice: true, about: 'Roll and race to 100! Ladders take you up, snakes slide you down. Land exactly on 100 to win.' },
  { id: 'ludo', name: 'Ludo', emoji: '🎲', dice: true, about: 'Roll a 6 to leave your yard, race all 4 pieces around the board and home. Land on someone to send them back!' },
  { id: 'moneytown', name: 'Money Town', emoji: '🏙️', custom: MoneyTown, about: 'Roll around the board buying streets. Collect rent when people land on yours, build houses, and be the richest in town!' },
  { id: 'yacht', name: 'Yacht Dice', emoji: '🎯', custom: Yacht, about: 'Roll five dice up to three times and fill your scorecard: full house, straights, and the big one: five of a kind!' },
  { id: 'backgammon', name: 'Backgammon', emoji: '⚪', custom: Backgammon, about: 'An ancient race game. Move your checkers around and off the board first. Hit lonely enemy checkers to send them back!' },
  { id: 'sea', name: 'Sea Battle', emoji: '🚢', custom: SeaBattle, about: 'Hidden fleets! Take turns firing at the enemy waters. Hit, hit, SINK! Sink all 5 of their ships first.' },
  { id: 'eights', name: 'Crazy Eights', emoji: '🎱', custom: CrazyEights, about: 'Match the color or the number. 8s are wild: play one and pick the new suit! First to get rid of all their cards wins.' },
  { id: 'gofish', name: 'Go Fish', emoji: '🐟', custom: GoFish, about: 'Ask for cards you need. If they don\'t have it: GO FISH! Collect all four of a number to make a book.' },
  { id: 'solitaire', name: 'Solitaire', emoji: '🂡', custom: Solitaire, about: 'The classic one-player card game. Stack cards down in alternating colors and build each suit from Ace to King.' },
  { id: 'war', name: 'War', emoji: '⚔️', custom: War, about: 'Flip a card: the higher card wins both! Same card? That means WAR!' },
  { id: 'unicorns', name: 'Rainbow Stables', emoji: '🦄', custom: RainbowStables, about: 'Collect unicorns in your stable! Play magic to snatch, swap and POOF other players\' unicorns. Block attacks with NOPE cards.' },
  { id: 'memory', name: 'Memory Match', emoji: '🧠', custom: Memory, about: 'Flip two cards at a time and find all the matching pairs. Remember where everything is!' },
  { id: 'bingo', name: 'Bingo', emoji: '🔢', custom: Bingo, about: 'Numbers get called out. Mark them on your card and shout BINGO when you get five in a row!' },
  { id: 'whoisit', name: 'Who Is It?', emoji: '🕵️', custom: WhoIsIt, about: 'Ask yes-or-no questions to figure out the computer\'s secret person before it guesses yours!' },
  { id: 'code', name: 'Code Breaker', emoji: '🔐', custom: CodeBreaker, about: 'Crack the secret 4-color code in 10 tries. The pins tell you how close you are.' },
]

export default function BoardGames() {
  const [pick, setPick] = useState(null)
  const game = GAMES.find(g => g.id === pick)
  if (game?.custom) { const C = game.custom; return <C game={game} back={() => setPick(null)} /> }
  if (game) return game.dice ? <DiceGame game={game} back={() => setPick(null)} /> : <TurnGame game={game} back={() => setPick(null)} />
  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>← GameHub</Link>
      <div className={styles.shelf}>
        <h1>Board Game <span>Night</span></h1>
        <p className={styles.lede}>Pick a game off the shelf! Play against the computer, or with friends on the same computer.</p>
        <div className={styles.boxes}>{GAMES.map(g => <button key={g.id} className={styles.gameBox} onClick={() => setPick(g.id)}><span>{g.emoji}</span><b>{g.name}</b><small>{g.about}</small></button>)}</div>
      </div>
    </div>
  )
}

// ── setup: computer (easy / medium / hard) or two players ──
export function Setup({ game, onStart, back, many, oneOk, cpuOnly, cpuFill }) {
  const [mode, setMode] = useState('cpu')
  const [level, setLevel] = useState('medium')
  const [n, setN] = useState(many ? (oneOk ? 2 : 4) : 2)
  const [humans, setHumans] = useState(1)
  return (
    <div className={styles.page}>
      <div className={styles.setup}>
        <button className={styles.ghost} onClick={back}>← All games</button>
        <h1>{game.emoji} {game.name}</h1>
        <p className={styles.lede}>{game.about}</p>
        {many ? <>
          <h3>How many players?</h3>
          <div className={styles.row}>{(oneOk ? [1, 2, 3, 4] : [2, 3, 4]).map(k => <button key={k} className={n === k ? styles.on : ''} onClick={() => { setN(k); setHumans(Math.min(humans, k)) }}>{k} players</button>)}</div>
          {!cpuFill && <><h3>How many are real people? (the rest are the computer)</h3>
          <div className={styles.row}>{Array.from({ length: n }, (_, k) => k + 1).map(k => <button key={k} className={humans === k ? styles.on : ''} onClick={() => setHumans(k)}>{k}</button>)}</div></>}
          {cpuFill && <p className={styles.small}>You play against {n - 1} computer player{n > 2 ? 's' : ''}.</p>}
        </> : <>
          <h3>Who do you want to play?</h3>
          <div className={styles.row}><button className={mode === 'cpu' ? styles.on : ''} onClick={() => setMode('cpu')}>🤖 The computer</button>{!cpuOnly && <button className={mode === '2p' ? styles.on : ''} onClick={() => setMode('2p')}>👫 A friend (same computer)</button>}</div>
        </>}
        {(many ? (cpuFill || humans < n) : mode === 'cpu') && <><h3>How good is the computer?</h3><div className={styles.row}>{[['easy', '😊 Easy'], ['medium', '🤔 Medium'], ['hard', '😈 Hard']].map(([k, l]) => <button key={k} className={level === k ? styles.on : ''} onClick={() => setLevel(k)}>{l}</button>)}</div></>}
        <button className={styles.big} onClick={() => onStart(many ? { n, humans: cpuFill ? 1 : humans, level } : { mode, level })}>▶ Play!</button>
      </div>
    </div>
  )
}

// ── turn-by-turn games (chess, checkers, four in a row, …) ──
function TurnGame({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [hist, setHist] = useState(null)
  const [sel, setSel] = useState(null)
  const [thinking, setThinking] = useState(false)
  const [flip, setFlip] = useState(false)
  const G = game.G
  const s = hist?.[hist.length - 1]
  const res = s && G.result(s)
  const turn = s && T(G, s)
  const cpuTurn = cfg?.mode === 'cpu' && turn === 1 && !res
  const legal = useMemo(() => (s && !res ? G.legal(s) : []), [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!cpuTurn) return
    setThinking(true)
    const t = setTimeout(() => { const m = G.ai(s, cfg.level); setThinking(false); if (m !== undefined && m !== null) setHist(h => [...h, G.play(h[h.length - 1], m)]) }, game.id === 'chess' && cfg.level === 'hard' ? 120 : 450)
    return () => clearTimeout(t)
  }, [s, cpuTurn]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (res && cfg?.mode === 'cpu' && res.winner === 0) earn('board-win-' + game.id + '-' + cfg.level, cfg.level === 'hard' ? 10 : cfg.level === 'medium' ? 5 : 2) }, [res?.winner]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} onStart={(c) => { setCfg(c); setHist([G.init()]); setSel(null) }} />
  const move = (m) => { if (res || cpuTurn) return; setHist(h => [...h, G.play(h[h.length - 1], m)]); setSel(null) }
  const undo = () => { setSel(null); setHist(h => { let k = h.length - 1; if (cfg.mode === 'cpu') { while (k > 0 && T(G, h[k]) !== 0) k--; if (k > 0) k--; while (k > 0 && T(G, h[k]) !== 0) k-- } else k = Math.max(0, k - 1); return h.slice(0, Math.max(1, k + 1)) }) }
  const names = cfg.mode === 'cpu' ? ['You', '🤖 Computer'] : game.sides
  const B = { chess: ChessBoard, checkers: CheckersBoard, four: FourBoard, reversi: ReversiBoard, five: FiveBoard, mancala: MancalaBoard, dots: DotsBoard, morris: MorrisBoard, go: GoBoard }[game.id]
  const extra = game.id === 'reversi' ? reversi.count(s) : game.id === 'dots' ? dots.count(s) : game.id === 'mancala' ? [s.b[6], s.b[13]] : null
  return (
    <div className={styles.page}>
      <div className={styles.table}>
        <div className={styles.bar}>
          <button className={styles.ghost} onClick={() => setCfg(null)}>← Menu</button>
          <b>{game.emoji} {game.name}</b>
          <div className={styles.row}>
            <button className={styles.ghost} onClick={undo} disabled={hist.length < 2}>↶ Undo</button>
            {game.id === 'chess' && cfg.mode === '2p' && <button className={styles.ghost} onClick={() => setFlip(!flip)}>🔄 Flip board</button>}
            <button className={styles.ghost} onClick={() => { setHist([G.init()]); setSel(null) }}>↻ New game</button>
          </div>
        </div>
        <div className={styles.status}>
          {res ? <span className={styles.win}>{res.winner === 'draw' ? '🤝 ' + res.text : `🏆 ${names[res.winner]} ${cfg.mode === 'cpu' && res.winner === 1 ? 'wins' : names[res.winner] === 'You' ? 'win' : 'wins'}! ${res.text}`}</span>
            : <span>{thinking ? '🤖 Thinking…' : `${names[turn]}${names[turn] === 'You' ? "r" : "'s"} turn${game.sides ? ` (${game.sides[turn]})` : ''}`}{game.id === 'chess' && chess.inCheck(s) ? ' · ⚠️ CHECK!' : ''}{game.id === 'checkers' && s.chain >= 0 ? ' · keep jumping!' : ''}{game.id === 'mancala' && s.extra && hist.length > 1 ? ' · landed in the store: go again!' : ''}</span>}
          {extra && <span className={styles.score}>{names[0]}: {extra[0]} · {names[1]}: {extra[1]}</span>}
        </div>
        <B s={s} legal={legal} move={move} sel={sel} setSel={setSel} turn={turn} lock={!!res || cpuTurn} res={res} flip={game.id === 'chess' && (flip)} />
        {game.id === 'reversi' && legal[0] === 'pass' && !res && !cpuTurn && <button className={styles.big} onClick={() => move('pass')}>No moves: pass</button>}
        {G.canPass && !res && !cpuTurn && <button className={styles.ghost} onClick={() => move('pass')}>⏭️ Pass</button>}
      </div>
    </div>
  )
}

function ChessBoard({ s, legal, move, sel, setSel, lock, flip }) {
  const targets = sel !== null ? legal.filter(m => m.from === sel) : []
  const [promo, setPromo] = useState(null)
  const order = Array.from({ length: 64 }, (_, i) => (flip ? 63 - i : i))
  const king = chess.inCheck(s) ? s.b.indexOf(s.turn + 'K') : -1
  return (<>
    <div className={styles.chess}>{order.map(i => {
      const p = s.b[i], r = i >> 3, c = i & 7, dark = (r + c) % 2 === 1, t = targets.find(m => m.to === i)
      return <button key={i} className={`${styles.sq} ${dark ? styles.dark : styles.light} ${sel === i ? styles.selSq : ''} ${s.last && (s.last.from === i || s.last.to === i) ? styles.lastSq : ''} ${king === i ? styles.checkSq : ''}`}
        onClick={() => { if (lock) return; if (t) { const opts = targets.filter(m => m.to === i); if (opts.length > 1) setPromo(opts); else move(t); return } if (p && p[0] === s.turn) setSel(i); else setSel(null) }}>
        {p && <span className={p[0] === 'w' ? styles.wPiece : styles.bPiece}>{chess.GLYPH[p[1]]}</span>}
        {t && <i className={p ? styles.capDot : styles.dot} />}
        {c === (flip ? 7 : 0) && <em className={styles.coordR}>{8 - r}</em>}{r === (flip ? 0 : 7) && <em className={styles.coordC}>{'abcdefgh'[c]}</em>}
      </button>
    })}</div>
    {promo && <div className={styles.promo}><p>Turn your pawn into…</p>{promo.map(m => <button key={m.promo} onClick={() => { move(m); setPromo(null) }}><span className={s.turn === 'w' ? styles.wPiece : styles.bPiece}>{chess.GLYPH[m.promo]}</span></button>)}</div>}
  </>)
}
function CheckersBoard({ s, legal, move, sel, setSel, lock }) {
  const from = s.chain >= 0 ? s.chain : sel
  const targets = from !== null ? legal.filter(m => m.from === from) : []
  const movable = new Set(legal.map(m => m.from))
  return <div className={styles.chess}>{s.b.map((p, i) => {
    const r = i >> 3, c = i & 7, dark = (r + c) % 2 === 1, t = targets.find(m => m.to === i)
    return <button key={i} className={`${styles.sq} ${dark ? styles.cDark : styles.cLight} ${from === i ? styles.selSq : ''}`} onClick={() => { if (lock) return; if (t) return move(t); if (p && movable.has(i)) setSel(i); else setSel(null) }}>
      {p && <span className={`${styles.checker} ${p.p === 0 ? styles.red : styles.black} ${movable.has(i) && !lock ? styles.canMove : ''}`}>{p.k ? '👑' : ''}</span>}
      {t && <i className={styles.dot} />}
    </button>
  })}</div>
}
function FourBoard({ s, legal, move, lock, res }) {
  const win = new Set(res?.line || [])
  return <div className={styles.four}>{Array.from({ length: four.W }, (_, c) => <button key={c} className={styles.col} disabled={lock || !legal.includes(c)} onClick={() => move(c)}>
    {Array.from({ length: four.H }, (_, r) => { const v = s.b[r * four.W + c]; return <span key={r} className={`${styles.hole} ${v === 0 ? styles.red : v === 1 ? styles.yellow : ''} ${win.has(r * four.W + c) ? styles.winCell : ''} ${s.last === r * four.W + c ? styles.drop : ''}`} /> })}
  </button>)}</div>
}
function ReversiBoard({ s, legal, move, lock }) {
  return <div className={`${styles.chess} ${styles.green}`}>{s.b.map((v, i) => <button key={i} className={styles.rsq} onClick={() => !lock && legal.includes(i) && move(i)}>
    {v >= 0 && <span className={`${styles.disc} ${v === 0 ? styles.black : styles.white} ${s.last === i ? styles.drop : ''}`} />}
    {v < 0 && !lock && legal.includes(i) && <i className={styles.dot} />}
  </button>)}</div>
}
function FiveBoard({ s, legal, move, lock, res }) {
  const win = new Set(res?.line || [])
  return <div className={styles.go} style={{ gridTemplateColumns: `repeat(${five.N}, 1fr)` }}>{s.b.map((v, i) => <button key={i} className={styles.gsq} onClick={() => !lock && v < 0 && move(i)}>
    {v >= 0 && <span className={`${styles.stone} ${v === 0 ? styles.black : styles.white} ${win.has(i) ? styles.winCell : ''} ${s.last === i ? styles.lastStone : ''}`} />}
  </button>)}</div>
}
function MancalaBoard({ s, legal, move, lock }) {
  const pit = (i) => <button key={i} className={`${styles.pit} ${!lock && legal.includes(i) ? styles.canPit : ''} ${s.last === i ? styles.lastPit : ''}`} onClick={() => !lock && legal.includes(i) && move(i)}><Stones n={s.b[i]} /><b>{s.b[i]}</b></button>
  return <div className={styles.mancala}>
    <div className={styles.store}><Stones n={s.b[13]} /><b>{s.b[13]}</b></div>
    <div className={styles.pits}><div className={styles.pitRow}>{[12, 11, 10, 9, 8, 7].map(pit)}</div><div className={styles.pitRow}>{[0, 1, 2, 3, 4, 5].map(pit)}</div></div>
    <div className={styles.store}><Stones n={s.b[6]} /><b>{s.b[6]}</b></div>
  </div>
}
function Stones({ n }) {
  const cols = ['#6ab8e8', '#e86a8a', '#8ad86a', '#f2c230', '#b88ae8']
  return <span className={styles.stones}>{Array.from({ length: Math.min(n, 24) }, (_, k) => <i key={k} style={{ background: cols[k % 5], left: `${50 + Math.cos(k * 2.4) * Math.sqrt(k) * 11}%`, top: `${45 + Math.sin(k * 2.4) * Math.sqrt(k) * 11}%` }} />)}</span>
}
function DotsBoard({ s, legal, move, lock }) {
  const N = dots.N, G = 70, P = 20, W = N * G + P * 2, col = ['#3a7ae8', '#e8458a']
  const edge = (id, x1, y1, x2, y2) => { const v = s.e[id]; return <g key={id} onClick={() => !lock && v < 0 && move(id)} style={{ cursor: !lock && v < 0 ? 'pointer' : 'default' }}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="18" /><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={v >= 0 ? col[v] : '#d8cbb0'} strokeWidth={v >= 0 ? 7 : 4} strokeLinecap="round" strokeDasharray={v >= 0 ? '' : '2 8'} className={v < 0 && !lock ? styles.edgeHover : ''} /></g> }
  const els = []
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const v = s.box[r * N + c]; if (v >= 0) els.push(<rect key={'b' + r + c} x={P + c * G + 6} y={P + r * G + 6} width={G - 12} height={G - 12} rx="8" fill={col[v]} opacity="0.3" />) }
  for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) els.push(edge(dots.hId(r, c), P + c * G, P + r * G, P + (c + 1) * G, P + r * G))
  for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) els.push(edge(dots.vId(r, c), P + c * G, P + r * G, P + c * G, P + (r + 1) * G))
  for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) els.push(<circle key={'d' + r + c} cx={P + c * G} cy={P + r * G} r="7" fill="#3a2a1e" />)
  return <svg className={styles.dots} viewBox={`0 0 ${W} ${W}`}>{els}</svg>
}

// ── dice games ──
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
export function Die({ v, rolling }) { const show = rolling ? 1 + Math.floor(Math.random() * 6) : v || 1; return <span className={`${styles.die} ${rolling ? styles.rolling : ''}`}>{Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[show].includes(k) ? styles.pip : ''} />)}</span> }
function DiceGame({ game, back }) {
  const [cfg, setCfg] = useState(null)
  if (!cfg) return <Setup game={game} back={back} many onStart={setCfg} />
  return game.id === 'snakes' ? <Snakes cfg={cfg} back={() => setCfg(null)} /> : <Ludo cfg={cfg} back={() => setCfg(null)} />
}
const isCpu = (cfg, k) => k >= cfg.humans
function Snakes({ cfg, back }) {
  const [pos, setPos] = useState(() => Array(cfg.n).fill(1))
  const [turn, setTurn] = useState(0)
  const [die, setDie] = useState(1)
  const [rolling, setRolling] = useState(false)
  const [log, setLog] = useState('Roll the die to start!')
  const [winner, setWinner] = useState(null)
  const busy = useRef(false)
  function go() {
    if (busy.current || winner !== null) return
    busy.current = true; setRolling(true)
    setTimeout(() => {
      const d = roll(); setDie(d); setRolling(false)
      const r = snakesMove(pos[turn], d), who = isCpu(cfg, turn) ? `🤖 ${COLORS[turn].name}` : COLORS[turn].name
      setPos(p => { const q = [...p]; q[turn] = r.landed; return q })
      setTimeout(() => {
        setPos(p => { const q = [...p]; q[turn] = r.to; return q })
        setLog(r.win ? `🏆 ${who} reached 100 and WINS!` : r.ladder ? `🪜 ${who} rolled ${d} and climbed a ladder to ${r.to}!` : r.snake ? `🐍 Oh no! ${who} rolled ${d} and slid down a snake to ${r.to}.` : r.bounced ? `${who} rolled ${d}, bounced back off 100 to ${r.to}.` : `${who} rolled ${d} and moved to ${r.to}.${d === 6 ? ' A six: roll again!' : ''}`)
        if (r.win) { setWinner(turn); if (!isCpu(cfg, turn) && cfg.humans === 1) earn('board-win-snakes', 3) }
        else if (d !== 6) setTurn(t => (t + 1) % cfg.n)
        busy.current = false
      }, r.to !== r.landed ? 600 : 50)
    }, 500)
  }
  useEffect(() => { if (winner === null && isCpu(cfg, turn)) { const t = setTimeout(go, 700); return () => clearTimeout(t) } }) // eslint-disable-line react-hooks/exhaustive-deps
  const cells = []
  for (let n = 1; n <= 100; n++) { const { r, c } = snakesCell(n); cells.push(<div key={n} className={`${styles.sl} ${(r + c) % 2 ? styles.slA : styles.slB}`} style={{ gridRow: r + 1, gridColumn: c + 1 }}><em>{n}</em>{pos.map((p, k) => p === n ? <span key={k} className={styles.token} style={{ background: COLORS[k].c, transform: `translate(${(k % 2) * 10 - 5}px, ${Math.floor(k / 2) * 10 - 5}px)` }} /> : null)}</div>) }
  const center = (n) => { const { r, c } = snakesCell(n); return [c * 10 + 5, r * 10 + 5] }
  return (
    <div className={styles.page}><div className={styles.table}>
      <div className={styles.bar}><button className={styles.ghost} onClick={back}>← Menu</button><b>🐍 Snakes & Ladders</b><span /></div>
      <div className={styles.status}><span>{winner !== null ? log : log}</span></div>
      <div className={styles.slWrap}>
        <div className={styles.slBoard}>{cells}</div>
        <svg className={styles.slOver} viewBox="0 0 100 100">{Object.entries(JUMPS).map(([a, b]) => { const [x1, y1] = center(+a), [x2, y2] = center(b); const up = b > a; return up ? <g key={a}><line x1={x1 - 1.5} y1={y1} x2={x2 - 1.5} y2={y2} stroke="#a8703a" strokeWidth="1" /><line x1={x1 + 1.5} y1={y1} x2={x2 + 1.5} y2={y2} stroke="#a8703a" strokeWidth="1" />{Array.from({ length: 6 }, (_, k) => { const t = (k + 0.5) / 6; return <line key={k} x1={x1 - 1.5 + (x2 - x1) * t} y1={y1 + (y2 - y1) * t} x2={x1 + 1.5 + (x2 - x1) * t} y2={y1 + (y2 - y1) * t} stroke="#c8904a" strokeWidth="0.8" /> })}</g> : <g key={a}><path d={`M${x1} ${y1} Q ${(x1 + x2) / 2 + 8} ${(y1 + y2) / 2 - 6} ${x2} ${y2}`} stroke="#2a8a3a" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.9" /><path d={`M${x1} ${y1} Q ${(x1 + x2) / 2 + 8} ${(y1 + y2) / 2 - 6} ${x2} ${y2}`} stroke="#8ad86a" strokeWidth="0.8" fill="none" strokeDasharray="1.5 2" opacity="0.9" /><circle cx={x1} cy={y1} r="2.3" fill="#2a8a3a" /><circle cx={x1 - 0.8} cy={y1 - 0.6} r="0.55" fill="#fff" /><circle cx={x1 + 0.8} cy={y1 - 0.6} r="0.55" fill="#fff" /><circle cx={x1 - 0.8} cy={y1 - 0.6} r="0.25" fill="#000" /><circle cx={x1 + 0.8} cy={y1 - 0.6} r="0.25" fill="#000" /><path d={`M${x1} ${y1 + 1.6} l0 1.2 l-0.5 0.6 M${x1} ${y1 + 2.8} l0.5 0.6`} stroke="#e8202a" strokeWidth="0.35" fill="none" /></g> })}</svg>
      </div>
      <div className={styles.diceRow}>
        {COLORS.slice(0, cfg.n).map((C, k) => <span key={k} className={`${styles.who} ${turn === k && winner === null ? styles.whoOn : ''}`} style={{ borderColor: C.c }}>{isCpu(cfg, k) ? '🤖' : '🧑'} {C.name}: {pos[k]}</span>)}
        <Die v={die} rolling={rolling} />
        {winner === null ? <button className={styles.big} disabled={isCpu(cfg, turn) || rolling} onClick={go}>🎲 Roll ({COLORS[turn].name})</button> : <button className={styles.big} onClick={() => { setPos(Array(cfg.n).fill(1)); setTurn(0); setWinner(null); setLog('Roll the die to start!') }}>↻ Play again</button>}
      </div>
    </div></div>
  )
}
// Ludo: players 0..3 sit at red, blue, green, yellow; with 2 players use red and green (opposite corners)
function Ludo({ cfg, back }) {
  const seats = cfg.n === 2 ? [0, 2] : cfg.n === 3 ? [0, 1, 2] : [0, 1, 2, 3]
  const [pieces, setPieces] = useState(() => [0, 1, 2, 3].map(() => [-1, -1, -1, -1]))
  const [ti, setTi] = useState(0)
  const [die, setDie] = useState(null)
  const [rolling, setRolling] = useState(false)
  const [log, setLog] = useState('Roll a 6 to get a piece out of your yard!')
  const [winner, setWinner] = useState(null)
  const seat = seats[ti], cpu = isCpu(cfg, ti), moves = die ? ludoMoves(pieces, seat, die) : []
  const name = (k) => `${isCpu(cfg, seats.indexOf(k)) ? '🤖 ' : ''}${COLORS[k].name}`
  function next(d) { if (d !== 6) setTi(t => (t + 1) % seats.length); setDie(null) }
  function rollDie() {
    if (die || rolling || winner !== null) return
    setRolling(true)
    setTimeout(() => {
      const d = roll(); setRolling(false); setDie(d)
      const M = ludoMoves(pieces, seat, d)
      if (!M.length) { setLog(`${name(seat)} rolled ${d}… no moves.`); setTimeout(() => next(d === 6 ? 0 : d), 900) }
      else setLog(`${name(seat)} rolled ${d}${d === 6 ? ' (roll again after!)' : ''}. ${cpu ? '' : 'Click a glowing piece to move it.'}`)
    }, 450)
  }
  function doMove(m) {
    const r = ludoApply(pieces, seat, m); setPieces(r.pieces)
    const msg = r.captured !== null ? `💥 ${name(seat)} sent ${COLORS[r.captured].name} back to their yard!` : r.home ? `🏠 ${name(seat)} got a piece home!` : m.to === 0 ? `${name(seat)} brought out a new piece!` : `${name(seat)} moved.`
    if (r.pieces[seat].every(x => x === 57)) { setWinner(seat); setLog(`🏆 ${name(seat)} got all 4 home and WINS!`); setDie(null); if (!cpu && cfg.humans === 1) earn('board-win-ludo', 5); return }
    setLog(msg + (die === 6 || r.captured !== null ? ' Roll again!' : ''))
    if (r.captured !== null) { setDie(null) } else next(die)
  }
  useEffect(() => {
    if (winner !== null || !cpu) return
    const t = setTimeout(() => { if (!die) rollDie(); else { const m = ludoAI(pieces, seat, die, cfg.level); if (m) doMove(m) } }, 700)
    return () => clearTimeout(t)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const cells = []
  const loopSet = new Map(LOOP.map((p, k) => [p[0] * 15 + p[1], k]))
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
    const k = loopSet.get(r * 15 + c), home = HOME_PATH.findIndex(h => h.some(([a, b]) => a === r && b === c))
    const yard = r < 6 && c < 6 ? 1 : r < 6 && c > 8 ? 2 : r > 8 && c < 6 ? 0 : r > 8 && c > 8 ? 3 : -1
    let bg = '#fbf5ea'
    if (k !== undefined) bg = [0, 13, 26, 39].includes(k) ? COLORS[[0, 13, 26, 39].indexOf(k)].c : SAFE.includes(k) ? '#e8dcc4' : '#fff'
    else if (home >= 0) bg = COLORS[home].c
    else if (yard >= 0) bg = COLORS[yard].c + '55'
    else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) bg = '#3a2a1e'
    cells.push(<div key={r * 15 + c} className={styles.lc} style={{ background: bg }}>{k !== undefined && SAFE.includes(k) && ![0, 13, 26, 39].includes(k) ? '⭐' : ''}</div>)
  }
  const tokens = []
  seats.forEach(p => pieces[p].forEach((st, k) => {
    const [r, c] = ludoCell(p, st, k), can = p === seat && !cpu && moves.some(m => m.k === k)
    const stack = st >= 0 && st < 57 ? pieces.flatMap((arr, o) => arr.map((x, j) => ({ o, j, x }))).filter(q => seats.includes(q.o) && q.x >= 0 && q.x < 57 && ludoCell(q.o, q.x, q.j).join() === [r, c].join()).findIndex(q => q.o === p && q.j === k) : 0
    tokens.push(<button key={p + '-' + k} className={`${styles.ltok} ${can ? styles.ltokCan : ''}`} style={{ left: `${(c + 0.5) / 15 * 100}%`, top: `${(r + 0.5) / 15 * 100}%`, background: COLORS[p].c, transform: `translate(calc(-50% + ${stack * 5}px), calc(-50% - ${stack * 5}px))` }} onClick={() => can && doMove(moves.find(m => m.k === k))}>{st === 57 ? '★' : ''}</button>)
  }))
  return (
    <div className={styles.page}><div className={styles.table}>
      <div className={styles.bar}><button className={styles.ghost} onClick={back}>← Menu</button><b>🎲 Ludo</b><span /></div>
      <div className={styles.status}><span>{log}</span></div>
      <div className={styles.ludo}><div className={styles.lgrid}>{cells}</div>{tokens}</div>
      <div className={styles.diceRow}>
        {seats.map((p, k) => <span key={p} className={`${styles.who} ${ti === k && winner === null ? styles.whoOn : ''}`} style={{ borderColor: COLORS[p].c }}>{isCpu(cfg, k) ? '🤖' : '🧑'} {COLORS[p].name}: {pieces[p].filter(x => x === 57).length}/4 home</span>)}
        <Die v={die || 1} rolling={rolling} />
        {winner === null ? <button className={styles.big} disabled={cpu || !!die || rolling} onClick={rollDie}>🎲 Roll ({COLORS[seat].name})</button> : <button className={styles.big} onClick={() => { setPieces([0, 1, 2, 3].map(() => [-1, -1, -1, -1])); setTi(0); setWinner(null); setDie(null); setLog('Roll a 6 to get a piece out of your yard!') }}>↻ Play again</button>}
      </div>
    </div></div>
  )
}
void loopSq
