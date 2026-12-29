// ── Board Game Night, adventure shelf: Sweet Trail, Mystery Mansion, Capture the Flag, Conquer the Map, Word Tiles ──
import { useEffect, useState } from 'react'
import styles from './BoardGames.module.css'
import { Setup } from './BoardGames.jsx'
import { COLORS } from './dice.js'
import { shuffle, TRAIL_COLORS, TREATS, STICKY, TRAIL_LEN, trailColor, trailDeck, trailMove, SUSPECTS, ITEMS, ROOMS, ALL_CARDS, mysteryInit, respond, unknownOf, RANKS, LAKES, ctfInit, ctfMoves, ctfPlay, ctfAI, LANDS, CONTS, LINKS, adj, mapInit, reinforcements, rollBattle, WN, PREMIUM, tileBag, val, loadDict, wtAI, checkMove } from './adventure.js'
import { earn } from '../../hub/coins.js'

const Shell = ({ title, back, status, children, onNew }) => (
  <div className={styles.page}><div className={styles.table}>
    <div className={styles.bar}><button className={styles.ghost} onClick={back}>← Menu</button><b>{title}</b>{onNew ? <button className={styles.ghost} onClick={onNew}>↻ New game</button> : <span />}</div>
    {status && <div className={styles.status}><span>{status}</span></div>}
    {children}
  </div></div>
)
const pn = (cfg, k) => (k < cfg.humans ? (cfg.humans === 1 ? 'You' : `🧑 ${COLORS[k].name}`) : `🤖 ${COLORS[k].name}`)

// ════════ Sweet Trail ════════
export function SweetTrail({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [pos, setPos] = useState([])
  const [turn, setTurn] = useState(0)
  const [deck, setDeck] = useState([])
  const [card, setCard] = useState(null)
  const [skip, setSkip] = useState([])
  const [msg, setMsg] = useState('')
  const winner = pos.findIndex(p => p >= TRAIL_LEN)
  const start = (c) => { setCfg(c); setPos(Array(c.n).fill(0)); setTurn(0); setDeck(trailDeck()); setCard(null); setSkip(Array(c.n).fill(false)); setMsg('Draw a card and hop to the next square of that color!') }
  function draw() {
    if (winner >= 0) return
    if (skip[turn]) { setSkip(s => s.map((x, k) => (k === turn ? false : x))); setMsg(`${pn(cfg, turn)} ${turn < cfg.humans && cfg.humans === 1 ? 'are' : 'is'} stuck in gooey marshmallow and misses this turn!`); setTurn(t => (t + 1) % cfg.n); return }
    let d = deck.length ? [...deck] : trailDeck(); const c = d.pop(); setDeck(d); setCard(c)
    const to = trailMove(pos[turn], c); setPos(p => p.map((x, k) => (k === turn ? to : x)))
    const t = TREATS.find(x => x.at === to)
    setMsg(to >= TRAIL_LEN ? `🏰 ${pn(cfg, turn)} reached the Candy Castle!` : c.treat ? `✨ A magic card! ${pn(cfg, turn)} zoomed to ${t.e} ${t.name}!` : STICKY.includes(to) ? `🍡 Oh no, gooey marshmallow! ${pn(cfg, turn)} will miss a turn.` : `${pn(cfg, turn)} drew ${c.double ? 'a DOUBLE ' : ''}${c.color} and hopped ahead!`)
    if (STICKY.includes(to)) setSkip(s => s.map((x, k) => (k === turn ? true : x)))
    if (to < TRAIL_LEN) setTurn(tt => (tt + 1) % cfg.n)
  }
  useEffect(() => { if (cfg && winner < 0 && turn >= cfg.humans) { const t = setTimeout(draw, 1000); return () => clearTimeout(t) } }) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0 && cfg.humans === 1) earn('board-win-sweettrail', 2) }, [winner]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} many onStart={start} />
  // a winding path: 6 rows going back and forth
  const at = (i) => { const k = Math.max(0, i - 1), row = Math.floor(k / 11), col = row % 2 ? 10 - (k % 11) : k % 11; return [6 + col * 8.8, 90 - row * 14] }
  const squares = Array.from({ length: TRAIL_LEN - 1 }, (_, k) => k + 1)
  return (
    <Shell title="🍬 Sweet Trail" back={() => setCfg(null)} onNew={() => start(cfg)} status={winner >= 0 ? `🏆 ${pn(cfg, winner)} made it to the Candy Castle first!` : msg}>
      <svg className={styles.trail} viewBox="0 0 100 100">
        <path d={'M' + squares.map(i => at(i).join(' ')).join(' L')} stroke="#fff8" strokeWidth="7" fill="none" strokeLinejoin="round" />
        {squares.map(i => { const [x, y] = at(i), t = TREATS.find(q => q.at === i); return <g key={i}><rect x={x - 3.6} y={y - 3.6} width="7.2" height="7.2" rx="1.6" fill={trailColor(i).c} stroke="#fff" strokeWidth="0.5" />{t && <text x={x} y={y + 1.8} textAnchor="middle" fontSize="5">{t.e}</text>}{STICKY.includes(i) && <text x={x} y={y + 1.6} textAnchor="middle" fontSize="4.5">🍡</text>}</g> })}
        <text x={at(TRAIL_LEN - 1)[0] - 8} y={at(TRAIL_LEN - 1)[1] - 4} fontSize="9">🏰</text>
        <text x="1" y="99" fontSize="4" fill="#fff">START</text>
        {pos.map((p, k) => { const [x, y] = p >= TRAIL_LEN ? [at(TRAIL_LEN - 1)[0] - 4, at(TRAIL_LEN - 1)[1] - 8] : p === 0 ? [3 + k * 3, 96] : at(p); return <circle key={k} cx={x + (k % 2) * 2 - 1} cy={y + Math.floor(k / 2) * 2 - 1} r="2.2" fill={COLORS[k].c} stroke="#fff" strokeWidth="0.6" /> })}
      </svg>
      <div className={styles.diceRow}>
        {pos.map((p, k) => <span key={k} className={`${styles.who} ${turn === k && winner < 0 ? styles.whoOn : ''}`} style={{ borderColor: COLORS[k].c }}>{k < cfg.humans ? '🧑' : '🤖'} {COLORS[k].name}{skip[k] ? ' 🍡' : ''}</span>)}
        {card && <span className={styles.trailCard} style={{ background: card.treat ? '#fff' : TRAIL_COLORS.find(c => c.id === card.color).c }}>{card.treat ? TREATS.find(t => t.at === card.treat).e : card.double ? '● ●' : '●'}</span>}
        {winner < 0 && turn < cfg.humans && <button className={styles.big} onClick={draw}>🃏 Draw a card ({COLORS[turn].name})</button>}
        {winner >= 0 && <button className={styles.big} onClick={() => start(cfg)}>↻ Play again</button>}
      </div>
    </Shell>
  )
}

// ════════ Mystery Mansion ════════
const cardOf = (id) => ALL_CARDS.find(c => c.id === id)
export function Mystery({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [g, setG] = useState({ who: null, what: null, where: null })
  const [show, setShow] = useState(null) // a card someone just showed you
  const start = (c) => { const n = Math.max(3, c.n); setCfg({ ...c, n, humans: 1 }); const st = mysteryInit(n); st.log = ['🎂 Someone took the Golden Cake! Visit a room, then guess WHO did it and WITH WHAT.']; setS(st); setG({ who: null, what: null, where: null }); setShow(null) }
  const nm = (k) => (k === 0 ? 'You' : `🤖 ${COLORS[k].name}`)
  const up = (fn) => setS(o => { const n = JSON.parse(JSON.stringify(o)); fn(n); n.log = n.log.slice(-6); return n })
  const nextTurn = (n) => { let t = n.turn; do { t = (t + 1) % n.hands.length } while (n.out.includes(t) && n.out.length < n.hands.length); n.turn = t }
  function suggest(p, guess) {
    up(n => {
      n.log.push(`${nm(p)} asked: was it ${cardOf(guess.who).name} in the ${cardOf(guess.where).name} with the ${cardOf(guess.what).name}?`)
      const r = respond(n, p, guess, (q, has) => { if (q === 0) return has[0]; const shown = n.seen.filter(x => x.to === p); return has.find(id => shown.some(x => x.card === id)) || has[0] })
      if (!r) { n.log.push('😮 Nobody could show a card!'); if (p !== 0) { for (const k of ['who', 'what', 'where']) if (!n.hands[p].includes(guess[k])) n.notes[p]['sure_' + k] = guess[k] } }
      else {
        n.log.push(`${nm(r.by)} showed ${p === 0 ? 'you' : nm(p)} a card${p === 0 || r.by === 0 ? `: ${cardOf(r.card).e} ${cardOf(r.card).name}` : '.'}`)
        n.notes[p][r.card] = nm(r.by); n.seen.push({ to: p, card: r.card, by: r.by })
        if (p === 0) setShow({ card: r.card, by: r.by })
        // smart computers watching: if someone shows a card for a guess, they own one of those three
      }
      nextTurn(n)
    })
  }
  function accuse(p, guess) {
    up(n => {
      const right = n.answer.who === guess.who && n.answer.what === guess.what && n.answer.where === guess.where
      n.log.push(`${nm(p)} ${p === 0 ? 'say' : 'says'}: "It was ${cardOf(guess.who).name}, in the ${cardOf(guess.where).name}, with the ${cardOf(guess.what).name}!" ${right ? '✅ CORRECT!' : '❌ Wrong!'}`)
      if (right) n.winner = p; else { n.out.push(p); if (n.out.length >= n.hands.length - 1) n.winner = [...n.hands.keys()].find(k => !n.out.includes(k)); nextTurn(n) }
    })
  }
  useEffect(() => {
    if (!s || s.winner !== null || s.turn === 0) return
    const t = setTimeout(() => {
      const p = s.turn, u = unknownOf(s.notes[p])
      const sure = (k) => s.notes[p]['sure_' + k] || (u[k].length === 1 ? u[k][0] : null)
      const answer = { who: sure('who'), what: sure('what'), where: sure('where') }
      if (answer.who && answer.what && answer.where && (cfg.level !== 'easy' || Math.random() < 0.6)) { accuse(p, answer); return }
      const forget = cfg.level === 'easy' ? 0.35 : 0
      const choose = (k, list) => answer[k] && Math.random() < 0.3 ? answer[k] : list.filter(() => Math.random() >= forget)[0] || list[Math.floor(Math.random() * list.length)]
      suggest(p, { who: choose('who', shuffle(u.who.length ? u.who : SUSPECTS.map(x => x.id))), what: choose('what', shuffle(u.what.length ? u.what : ITEMS.map(x => x.id))), where: choose('where', shuffle(u.where.length ? u.where : ROOMS.map(x => x.id))) })
    }, 1300)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s?.winner === 0) earn('board-win-mystery-' + cfg.level, cfg.level === 'hard' ? 8 : 4) }, [s?.winner]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} many cpuFill onStart={start} />
  const myTurn = s.turn === 0 && s.winner === null && !s.out.includes(0)
  const note = (id) => s.notes[0][id]
  const pickRow = (k, list) => <div className={styles.mmRow}>{list.map(x => <button key={x.id} className={`${styles.mmCard} ${g[k] === x.id ? styles.on : ''} ${note(x.id) ? styles.mmCrossed : ''}`} onClick={() => setG(o => ({ ...o, [k]: x.id }))}><span>{x.e}</span>{x.name}{note(x.id) && <small>{note(x.id) === 'mine' ? '✋ yours' : `👁️ ${note(x.id)}`}</small>}</button>)}</div>
  const ready = g.who && g.what && g.where
  return (
    <Shell title="🏚️ Mystery Mansion" back={() => setCfg(null)} onNew={() => start(cfg)} status={s.winner !== null ? (s.winner === 0 ? '🕵️ You solved the mystery!' : `🤖 ${COLORS[s.winner].name} solved it!`) + ` It was ${cardOf(s.answer.who).e} ${cardOf(s.answer.who).name} in the ${cardOf(s.answer.where).name} with the ${cardOf(s.answer.what).name}!` : s.out.includes(0) ? '❌ You guessed wrong and are out. Watch the others!' : myTurn ? 'Your turn: pick a WHO, a WHAT and a WHERE.' : `${nm(s.turn)} is investigating…`}>
      <div className={styles.cbLog}>{s.log.map((l, k) => <p key={k}>{l}</p>)}</div>
      {show && <div className={styles.mmShow} onClick={() => setShow(null)}><b>{nm(show.by)} secretly showed you:</b><span>{cardOf(show.card).e}</span><b>{cardOf(show.card).name}</b><small>So that's NOT the answer! (Your notebook remembers.) Tap to close.</small></div>}
      <h3 className={styles.seaH}>🧑 WHO took the cake?</h3>{pickRow('who', SUSPECTS)}
      <h3 className={styles.seaH}>🔧 WITH WHAT?</h3>{pickRow('what', ITEMS)}
      <h3 className={styles.seaH}>🚪 WHERE? (the room you search)</h3>{pickRow('where', ROOMS)}
      {myTurn && <div className={styles.row}><button className={styles.big} disabled={!ready} onClick={() => suggest(0, g)}>🔍 Ask everyone</button><button className={styles.ghost} disabled={!ready} onClick={() => accuse(0, g)}>☝️ I KNOW! Final answer</button></div>}
      <p className={styles.small2}>Cards marked ✋ are in your hand, and 👁️ ones someone showed you, so they're NOT the answer. When only one is left in each row, make your final answer. Wrong final answer = you're out!</p>
    </Shell>
  )
}

// ════════ Capture the Flag ════════
export function CaptureFlag({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [sel, setSel] = useState(null)
  const [setup, setSetup] = useState(true)
  const start = (c) => { setCfg(c); setS(ctfInit()); setSel(null); setSetup(true) }
  useEffect(() => {
    if (!s || setup || s.winner !== null || s.turn !== 1) return
    const t = setTimeout(() => { const m = ctfAI(s, cfg.level); if (m) setS(ctfPlay(s, m)) }, 700)
    return () => clearTimeout(t)
  }, [s, setup]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s?.winner === 0) earn('board-win-ctf-' + cfg.level, cfg.level === 'hard' ? 8 : 4) }, [s?.winner]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} cpuOnly onStart={start} />
  const moves = s.turn === 0 && !setup && s.winner === null ? ctfMoves(s, 0) : []
  const targets = sel !== null ? moves.filter(m => m.from === sel).map(m => m.to) : []
  function click(i) {
    if (setup) { // swap two of your pieces
      if (!s.b[i] || s.b[i].p !== 0) return
      if (sel === null) { setSel(i); return }
      const b = [...s.b];[b[sel], b[i]] = [b[i], b[sel]]; setS({ ...s, b }); setSel(null); return
    }
    if (targets.includes(i)) { setS(ctfPlay(s, { from: sel, to: i })); setSel(null); return }
    if (s.b[i]?.p === 0 && moves.some(m => m.from === i)) setSel(i); else setSel(null)
  }
  return (
    <Shell title="🚩 Capture the Flag" back={() => setCfg(null)} onNew={() => start(cfg)} status={s.winner !== null ? (s.winner === 0 ? '🏆 You captured the flag!' : '🤖 The computer captured your flag!') : setup ? 'Get ready! Click two of your pieces to swap them. Hide your flag 🚩 behind bombs 💣!' : s.turn === 0 ? (s.log || 'Your move! Click a piece, then where it goes.') : '🤖 The computer is moving…'}>
      <div className={styles.ctf}>{s.b.map((pc, i) => {
        const mine = pc?.p === 0, shown = pc && (mine || s.seen[i] || s.winner !== null)
        return <button key={i} className={`${styles.ctfC} ${LAKES.includes(i) ? styles.lake : ''} ${sel === i ? styles.selSq : ''} ${targets.includes(i) ? styles.ptTarget : ''} ${s.last && (s.last.from === i || s.last.to === i) ? styles.lastSq : ''}`} onClick={() => click(i)}>
          {LAKES.includes(i) && '🌊'}
          {pc && <span className={`${styles.ctfP} ${mine ? styles.ctfMine : styles.ctfThem}`}>{shown ? <><i>{RANKS[pc.k].e}</i><b>{RANKS[pc.k].r || ''}</b></> : '❓'}</span>}
          {targets.includes(i) && !pc && <i className={styles.dot} />}
        </button>
      })}</div>
      {setup && <div className={styles.row}><button className={styles.ghost} onClick={() => setS({ ...ctfInit(), b: (() => { const n = ctfInit().b; return s.b.map((x, i) => (x?.p === 1 ? x : n[i]?.p === 0 ? n[i] : x)) })() })}>🔀 Shuffle my army</button><button className={styles.big} onClick={() => { setSetup(false); setSel(null) }}>⚔️ Start the battle!</button></div>}
      <p className={styles.small2}>Higher number wins a battle (same = both out). 🏃 Scouts zoom any distance. ⛏️ Miners defuse 💣 bombs (anyone else who hits a bomb is out). 🕵️ The Spy beats 👑 the Marshal if the Spy attacks. Bombs and flags can't move. Lost: you {s.lost[0].length} · computer {s.lost[1].length}.</p>
    </Shell>
  )
}

// ════════ Conquer the Map ════════
export function Conquer({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [sel, setSel] = useState(null)
  const [dice, setDice] = useState(null)
  const start = (c) => { const n = Math.max(2, c.n); setCfg({ ...c, n }); const st = mapInit(n); st.bank = reinforcements(st, 0); st.log = [`You get ${st.bank} new armies. Click your lands to add them!`]; setS(st); setSel(null); setDice(null) }
  const alive = s ? [...Array(cfg.n).keys()].filter(p => s.owner.includes(p)) : []
  const winner = s && (alive.length === 1 ? alive[0] : s.round > 25 ? alive.sort((a, b) => s.owner.filter(o => o === b).length - s.owner.filter(o => o === a).length)[0] : null)
  const nm = (k) => pn(cfg, k)
  const up = (fn) => setS(o => { const n = JSON.parse(JSON.stringify(o)); fn(n); n.log = n.log.slice(-6); return n })
  function endTurn(n) { let t = n.turn; do { t = (t + 1) % cfg.n } while (!n.owner.includes(t)); if (t <= n.turn) n.round++; n.turn = t; n.phase = 'reinforce'; n.bank = reinforcements(n, t); n.fortified = false; n.log.push(`${nm(t)} ${t < cfg.humans && cfg.humans === 1 ? 'get' : 'gets'} ${n.bank} new armies.`) }
  function attack(n, from, to) {
    const r = rollBattle(n.armies[from], n.armies[to]); n.armies[from] -= r.la; n.armies[to] -= r.ld; setDice(r)
    const def = n.owner[to]
    if (n.armies[to] <= 0) { n.owner[to] = n.turn; const move = Math.min(3, n.armies[from] - 1); n.armies[to] = Math.max(1, move); n.armies[from] -= Math.max(1, move); n.log.push(`🎉 ${nm(n.turn)} conquered ${LANDS[to].name} from ${nm(def)}!`); return true }
    n.log.push(`⚔️ ${LANDS[from].name} attacked ${LANDS[to].name}: lost ${r.la}, they lost ${r.ld}.`); return false
  }
  function click(i) {
    if (!s || winner !== null || s.turn >= cfg.humans) return
    if (s.phase === 'reinforce') { if (s.owner[i] !== s.turn) return; up(n => { n.armies[i]++; n.bank--; if (n.bank <= 0) { n.phase = 'attack'; n.log.push('Now attack! Click one of your lands (2+ armies), then an enemy next to it.') } }); return }
    if (s.phase === 'attack') {
      if (s.owner[i] === s.turn && s.armies[i] > 1) { setSel(i); return }
      if (sel !== null && s.owner[i] !== s.turn && adj(sel).includes(i)) { up(n => { if (attack(n, sel, i)) setSel(i) }) }
      return
    }
    if (s.phase === 'move') {
      if (sel === null) { if (s.owner[i] === s.turn && s.armies[i] > 1) setSel(i); return }
      if (s.owner[i] === s.turn && adj(sel).includes(i)) { up(n => { const k = Math.floor((n.armies[sel] - 1) / 2) || 1; n.armies[sel] -= k; n.armies[i] += k; n.log.push(`${nm(n.turn)} moved ${k} armies to ${LANDS[i].name}.`); endTurn(n) }); setSel(null) }
    }
  }
  // the computer's turn
  useEffect(() => {
    if (!s || winner !== null || s.turn < cfg.humans) return
    const t = setTimeout(() => {
      const p = s.turn
      up(n => {
        const mine = n.owner.map((o, i) => (o === p ? i : -1)).filter(i => i >= 0)
        const front = mine.filter(i => adj(i).some(j => n.owner[j] !== p))
        if (n.phase === 'reinforce') { while (n.bank > 0) { const tgt = (cfg.level === 'easy' ? mine : front.length ? front : mine).sort((a, b) => n.armies[b] - n.armies[a])[cfg.level === 'easy' ? Math.floor(Math.random() * mine.length) : 0]; n.armies[tgt]++; n.bank-- } n.phase = 'attack'; return }
        if (n.phase === 'attack') {
          const need = cfg.level === 'hard' ? 1 : cfg.level === 'medium' ? 2 : 3
          let opts = []; for (const i of mine) for (const j of adj(i)) if (n.owner[j] !== p && n.armies[i] - n.armies[j] >= need && n.armies[i] > 1) opts.push([i, j])
          if (opts.length && Math.random() < 0.92) { const [a, b] = opts.sort((x, y) => (n.armies[y[0]] - n.armies[y[1]]) - (n.armies[x[0]] - n.armies[x[1]]))[0]; attack(n, a, b) } else n.phase = 'move'
          return
        }
        // move armies from the safe middle toward the front, then end the turn
        const back2 = mine.filter(i => !adj(i).some(j => n.owner[j] !== p) && n.armies[i] > 1)
        if (back2.length) { const a = back2[0], b = adj(a).find(j => n.owner[j] === p); if (b !== undefined) { const k = n.armies[a] - 1; n.armies[a] -= k; n.armies[b] += k } }
        endTurn(n)
      })
    }, 650)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0 && cfg.humans === 1) earn('board-win-conquer-' + cfg.level, cfg.level === 'hard' ? 10 : 5) }, [winner]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} many onStart={start} />
  const human = s.turn < cfg.humans
  return (
    <Shell title="🗺️ Conquer the Map" back={() => setCfg(null)} onNew={() => start(cfg)} status={winner !== null ? `🏆 ${nm(winner)} ${winner === 0 && cfg.humans === 1 ? 'rule' : 'rules'} the world!` : `${nm(s.turn)} · ${s.phase === 'reinforce' ? `add ${s.bank} armies` : s.phase === 'attack' ? 'attack!' : 'move armies (or end turn)'} · round ${s.round}/25`}>
      <svg className={styles.map} viewBox="0 0 100 92">
        <rect x="0" y="0" width="100" height="92" fill="#3a7ab8" />
        {CONTS.map((c, k) => { const ls = LANDS.filter(l => l.cont === k), cx = ls.reduce((a, l) => a + l.x, 0) / 4, cy = ls.reduce((a, l) => a + l.y, 0) / 4; return <g key={k}><ellipse cx={cx} cy={cy} rx="21" ry="16" fill={c.c} opacity="0.85" /><text x={cx} y={cy - 13} textAnchor="middle" fontSize="3.4" fill="#1a1410" fontWeight="900">{c.name} (+{c.bonus})</text></g> })}
        {LINKS.map(([a, b], k) => <line key={k} x1={LANDS[a].x} y1={LANDS[a].y} x2={LANDS[b].x} y2={LANDS[b].y} stroke="#fff" strokeWidth="0.5" strokeDasharray={LANDS[a].cont !== LANDS[b].cont ? '1.4 1' : ''} opacity="0.8" />)}
        {LANDS.map(l => { const o = s.owner[l.id], can = sel !== null && adj(sel).includes(l.id) && (s.phase === 'attack' ? o !== s.turn : o === s.turn); return <g key={l.id} onClick={() => click(l.id)} style={{ cursor: 'pointer' }}>
          <circle cx={l.x} cy={l.y} r="5" fill={COLORS[o].c} stroke={sel === l.id ? '#fff' : can ? '#ffe14a' : '#0006'} strokeWidth={sel === l.id || can ? 1 : 0.4} />
          <text x={l.x} y={l.y + 1.6} textAnchor="middle" fontSize="4.6" fill="#fff" fontWeight="900">{s.armies[l.id]}</text>
          <text x={l.x} y={l.y + 8.4} textAnchor="middle" fontSize="2.6" fill="#1a1410" fontWeight="800">{l.name}</text>
        </g> })}
      </svg>
      {dice && <div className={styles.row}><span className={styles.small2}>⚔️ Attack {dice.a.join(' ')} vs defend {dice.d.join(' ')}</span></div>}
      <div className={styles.cbLog}>{s.log.map((l, k) => <p key={k}>{l}</p>)}</div>
      {human && winner === null && <div className={styles.row}>
        {s.phase === 'attack' && <button className={styles.big} onClick={() => { up(n => { n.phase = 'move' }); setSel(null) }}>✋ Done attacking</button>}
        {s.phase === 'move' && <button className={styles.big} onClick={() => { up(n => endTurn(n)); setSel(null) }}>✅ End turn</button>}
      </div>}
      <p className={styles.small2}>Own a whole land (all 4 places of one color) for bonus armies. Attacking rolls up to 3 dice against 2: the highest dice battle! Dashed lines are bridges across the sea.</p>
    </Shell>
  )
}

// ════════ Word Tiles ════════
export function WordTiles({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [ready, setReady] = useState(false)
  const [s, setS] = useState(null)
  const [sel, setSel] = useState(null) // a rack index
  const [placed, setPlaced] = useState([]) // [{ i, l, r }] tiles you put down this turn
  const [msg, setMsg] = useState('')
  useEffect(() => { loadDict().then(() => setReady(true)) }, [])
  const start = (c) => { setCfg(c); const bag = tileBag(); setS({ b: Array(WN * WN).fill(null), bag, racks: [bag.splice(0, 7), bag.splice(0, 7)], score: [0, 0], turn: 0, first: true, passes: 0, last: [] }); setPlaced([]); setSel(null); setMsg('Click a letter, then a square. The first word covers the ⭐!') }
  const over = s && (s.passes >= 4 || s.racks.some(r => !r.length && !s.bag.length))
  const names = cfg?.mode === 'cpu' ? ['You', '🤖 Computer'] : ['Player 1', 'Player 2']
  const cpu = cfg?.mode === 'cpu' && s?.turn === 1
  function commit(n, p, place, score) { for (const x of place) { n.b[x.i] = x.l; n.racks[p].splice(n.racks[p].indexOf(x.l), 1) } n.score[p] += score; n.first = false; n.passes = 0; while (n.racks[p].length < 7 && n.bag.length) n.racks[p].push(n.bag.pop()); n.turn = 1 - p; n.last = place.map(x => x.i) }
  function finishOver(n) { if (n.racks.some(r => !r.length) || n.passes >= 4) for (let p = 0; p < 2; p++) n.score[p] -= n.racks[p].reduce((a, l) => a + val(l), 0) }
  useEffect(() => {
    if (!s || over || !cpu) return
    const t = setTimeout(() => {
      const mv = wtAI(s.b, s.racks[1], cfg.level, s.first)
      setS(o => { const n = JSON.parse(JSON.stringify(o)); if (mv) { commit(n, 1, mv.place, mv.score); setMsg(`🤖 played ${mv.words.map(w => w.toUpperCase()).join(', ')} for ${mv.score} points!`) } else if (n.bag.length >= 7) { n.bag.push(...n.racks[1]); n.bag = shuffle(n.bag); n.racks[1] = n.bag.splice(0, 7); n.passes++; n.turn = 0; setMsg('🤖 didn\'t like its letters and swapped them.') } else { n.passes++; n.turn = 0; setMsg('🤖 passed.') } if (n.passes >= 4 || n.racks.some(r => !r.length && !n.bag.length)) finishOver(n); return n })
    }, 900)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (over && cfg.mode === 'cpu' && s.score[0] > s.score[1]) earn('board-win-wordtiles-' + cfg.level, cfg.level === 'hard' ? 10 : 5) }, [over]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} onStart={start} />
  if (!ready) return <Shell title="🔤 Word Tiles" back={() => setCfg(null)} status="📖 Opening the dictionary…" />
  const p = s.turn, rack = s.racks[p], usedIdx = new Set(placed.map(x => x.r))
  const cellClick = (i) => {
    if (over || cpu) return
    const mine = placed.find(x => x.i === i); if (mine) { setPlaced(placed.filter(x => x !== mine)); return }
    if (s.b[i] || sel === null) return
    setPlaced([...placed, { i, l: rack[sel], r: sel }]); setSel(null)
  }
  const play = () => { const res = checkMove(s.b, placed, s.first); if (!res.ok) { setMsg('❌ ' + res.why); return } setS(o => { const n = JSON.parse(JSON.stringify(o)); commit(n, p, placed, res.score); if (n.racks.some(r => !r.length && !n.bag.length)) finishOver(n); return n }); setMsg(`✅ ${names[p]} played ${res.words.map(w => w.toUpperCase()).join(', ')} for ${res.score} points!${placed.length === 7 ? ' 🎉 ALL SEVEN TILES: +35!' : ''}`); setPlaced([]) }
  const pass = (swap) => { setS(o => { const n = JSON.parse(JSON.stringify(o)); if (swap && n.bag.length >= 7) { n.bag.push(...n.racks[p]); n.bag = shuffle(n.bag); n.racks[p] = n.bag.splice(0, 7) } n.passes++; n.turn = 1 - p; if (n.passes >= 4) finishOver(n); return n }); setPlaced([]); setMsg(swap ? `${names[p]} swapped tiles.` : `${names[p]} passed.`) }
  const preview = placed.length ? checkMove(s.b, placed, s.first) : null
  const PREM = { TW: ['TRIPLE WORD', '#e8453c'], DW: ['DOUBLE WORD', '#ff9ab8'], TL: ['TRIPLE LETTER', '#3a7ae8'], DL: ['DOUBLE LETTER', '#8ad0ff'], STAR: ['⭐', '#ff9ab8'] }
  return (
    <Shell title="🔤 Word Tiles" back={() => setCfg(null)} onNew={() => start(cfg)} status={over ? `🏁 Game over! ${names[0]}: ${s.score[0]} · ${names[1]}: ${s.score[1]} · ${s.score[0] === s.score[1] ? 'a tie!' : `🏆 ${names[s.score[0] > s.score[1] ? 0 : 1]} wins!`}` : `${names[0]}: ${s.score[0]} · ${names[1]}: ${s.score[1]} · ${cpu ? '🤖 thinking…' : names[p] === 'You' ? 'Your turn' : `${names[p]}'s turn`} · ${s.bag.length} tiles in the bag`}>
      <div className={styles.wt}>{s.b.map((l, i) => { const pl = placed.find(x => x.i === i), pr = PREMIUM[i], t = l || pl?.l; return <button key={i} className={`${styles.wtC} ${t ? styles.wtTile : ''} ${pl ? styles.wtNew : ''} ${s.last.includes(i) ? styles.wtLast : ''}`} style={!t && pr ? { background: PREM[pr][1] } : undefined} onClick={() => cellClick(i)}>{t ? <><b>{t.toUpperCase()}</b><small>{val(t)}</small></> : pr ? <em>{PREM[pr][0]}</em> : ''}</button> })}</div>
      <div className={styles.cbLog}><p>{msg}</p>{preview && <p>{preview.ok ? `👉 That makes ${preview.words.map(w => w.toUpperCase()).join(', ')}: ${preview.score} points` : `🤔 ${preview.why}`}</p>}</div>
      {!over && !cpu && <>
        <div className={styles.rack}>{rack.map((l, k) => <button key={k} className={`${styles.wtTile} ${styles.rackT} ${sel === k ? styles.psel : ''}`} style={{ visibility: usedIdx.has(k) ? 'hidden' : 'visible' }} onClick={() => setSel(k)}><b>{l.toUpperCase()}</b><small>{val(l)}</small></button>)}</div>
        <div className={styles.row}><button className={styles.big} disabled={!placed.length} onClick={play}>✅ Play word</button><button className={styles.ghost} onClick={() => setPlaced([])}>↩️ Take back</button><button className={styles.ghost} onClick={() => setS(o => ({ ...o, racks: o.racks.map((r, k) => (k === p ? shuffle(r) : r)) }))}>🔀 Mix</button><button className={styles.ghost} onClick={() => pass(true)}>♻️ Swap all</button><button className={styles.ghost} onClick={() => pass(false)}>⏭️ Pass</button></div>
      </>}
      <p className={styles.small2}>Click a letter, then a square. Click a tile you just put down to pick it back up. Words read left to right or top to bottom and must touch the other tiles. Use all 7 for +35!</p>
    </Shell>
  )
}
