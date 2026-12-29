// ── Board Game Night, card shelf: War, Go Fish, Crazy Eights, Solitaire and Rainbow Stables ──
import { useEffect, useRef, useState } from 'react'
import styles from './BoardGames.module.css'
import { Setup } from './BoardGames.jsx'
import { COLORS } from './dice.js'
import { earn } from '../../hub/coins.js'

const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
export const deck = () => shuffle(SUITS.flatMap((s, si) => RANKS.map((r, ri) => ({ s, r, v: ri + 1, red: si === 1 || si === 2, id: s + r }))))
const pname = (cfg, k) => (k === 0 ? 'You' : `🤖 ${COLORS[k].name}`)
export function Card({ c, back, onClick, sel, small, dim }) {
  if (back) return <span className={`${styles.pcard} ${styles.pback} ${small ? styles.psmall : ''}`} onClick={onClick} />
  if (!c) return <span className={`${styles.pcard} ${styles.pempty} ${small ? styles.psmall : ''}`} onClick={onClick} />
  return <span className={`${styles.pcard} ${c.red ? styles.pred : ''} ${sel ? styles.psel : ''} ${small ? styles.psmall : ''} ${dim ? styles.pdim : ''}`} onClick={onClick}><b>{c.r}</b><i>{c.s}</i><em>{c.s}</em></span>
}
const Shell = ({ title, back, status, children, onNew }) => (
  <div className={styles.page}><div className={styles.table}>
    <div className={styles.bar}><button className={styles.ghost} onClick={back}>← Menu</button><b>{title}</b>{onNew ? <button className={styles.ghost} onClick={onNew}>↻ New game</button> : <span />}</div>
    {status && <div className={styles.status}><span>{status}</span></div>}
    {children}
  </div></div>
)

// ════════ War ════════
export function War({ back }) {
  const init = () => { const d = deck(); return { a: d.slice(0, 26), b: d.slice(26), up: [], log: 'Flip a card! Higher card wins both.', flips: 0 } }
  const [s, setS] = useState(init)
  const [auto, setAuto] = useState(false)
  const done = !s.a.length || !s.b.length || s.flips >= 150
  function flip() {
    setS(o => {
      if (!o.a.length || !o.b.length) return o
      const a = [...o.a], b = [...o.b], pot = []
      let ca = a.shift(), cb = b.shift(); pot.push(ca, cb)
      let log = ''
      while ((ca.v === 1 ? 14 : ca.v) === (cb.v === 1 ? 14 : cb.v)) {
        log += `${ca.r} and ${cb.r} match: WAR! `
        if (a.length < 2 || b.length < 2) break
        pot.push(...a.splice(0, 3), ...b.splice(0, 3)); if (!a.length || !b.length) break
        ca = a.shift(); cb = b.shift(); pot.push(ca, cb)
      }
      const va = ca.v === 1 ? 14 : ca.v, vb = cb.v === 1 ? 14 : cb.v
      if (va > vb) { a.push(...shuffle(pot)); log += `Your ${ca.r} beats ${cb.r}! You get ${pot.length} cards.` } else { b.push(...shuffle(pot)); log += `The computer's ${cb.r} beats your ${ca.r}.` }
      return { a, b, up: [ca, cb], log, flips: o.flips + 1 }
    })
  }
  useEffect(() => { if (auto && !done) { const t = setTimeout(flip, 350); return () => clearTimeout(t) } }, [auto, s, done]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (done && s.a.length > s.b.length) earn('board-win-war', 2) }, [done]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Shell title="⚔️ War" back={back} onNew={() => { setS(init()); setAuto(false) }} status={done ? (s.a.length > s.b.length ? `🏆 You win with ${s.a.length} cards!` : s.a.length === s.b.length ? '🤝 A tie!' : `🤖 The computer wins with ${s.b.length} cards.`) : s.log}>
      <div className={styles.cardTable}>
        <div className={styles.cardSide}><Card back /><b>🤖 {s.b.length} cards</b></div>
        <div className={styles.row}><Card c={s.up[1]} /><span className={styles.vs}>VS</span><Card c={s.up[0]} /></div>
        <div className={styles.cardSide}><Card back onClick={flip} /><b>You: {s.a.length} cards</b></div>
      </div>
      {!done && <div className={styles.row}><button className={styles.big} onClick={flip}>🃏 Flip!</button><button className={styles.ghost} onClick={() => setAuto(!auto)}>{auto ? '⏸️ Stop' : '⏩ Auto flip'}</button></div>}
      <p className={styles.small2}>After 150 flips, whoever has more cards wins.</p>
    </Shell>
  )
}

// ════════ Go Fish ════════
export function GoFish({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [ask, setAsk] = useState(null)
  const start = (c) => { const n = Math.max(2, c.n), d = deck(), k = n <= 2 ? 7 : 5; setCfg({ ...c, n }); setS({ hands: Array.from({ length: n }, (_, i) => d.slice(i * k, i * k + k)), pile: d.slice(n * k), books: Array.from({ length: n }, () => []), turn: 0, log: ['Pick a card from your hand, then pick who to ask!'], memory: {} }); setAsk(null) }
  const over = s && s.books.flat().length === 13
  const lay = (n, p) => { const h = n.hands[p], by = {}; for (const c of h) (by[c.r] ||= []).push(c); for (const [r, cs] of Object.entries(by)) if (cs.length === 4) { n.hands[p] = n.hands[p].filter(c => c.r !== r); n.books[p].push(r); n.log.push(`📚 ${pname(cfg, p)} made a book of ${r}s!`) } }
  const refill = (n, p) => { if (!n.hands[p].length && n.pile.length) n.hands[p].push(n.pile.pop()) }
  function doAsk(from, to, rank) {
    setS(o => {
      const n = JSON.parse(JSON.stringify(o)); n.log = n.log.slice(-5)
      const got = n.hands[to].filter(c => c.r === rank); n.memory[from + ':' + rank] = true
      if (got.length) { n.hands[to] = n.hands[to].filter(c => c.r !== rank); n.hands[from].push(...got); n.log.push(`${pname(cfg, from)} asked ${pname(cfg, to)} for ${rank}s and got ${got.length}! Go again.`); lay(n, from); refill(n, from); refill(n, to) }
      else {
        n.log.push(`${pname(cfg, from)} asked ${pname(cfg, to)} for ${rank}s. 🐟 Go fish!`)
        const c = n.pile.pop()
        if (c) { n.hands[from].push(c); lay(n, from); if (c.r === rank) n.log.push(`${pname(cfg, from)} fished the ${rank} they wanted! Go again.`); else { n.turn = (n.turn + 1) % n.hands.length } } else n.turn = (n.turn + 1) % n.hands.length
        refill(n, from)
      }
      // skip players with no cards
      for (let k = 0; k < n.hands.length && !n.hands[n.turn].length; k++) n.turn = (n.turn + 1) % n.hands.length
      return n
    })
    setAsk(null)
  }
  useEffect(() => {
    if (!s || over || s.turn === 0) return
    const t = setTimeout(() => {
      const me = s.turn, h = s.hands[me]; if (!h.length) return
      const cnt = {}; for (const c of h) cnt[c.r] = (cnt[c.r] || 0) + 1
      const ranks = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])
      let rank = ranks[0], to = (me + 1 + Math.floor(Math.random() * (s.hands.length - 1))) % s.hands.length
      if (cfg.level !== 'easy') for (const r of ranks) for (let p = 0; p < s.hands.length; p++) if (p !== me && s.memory[p + ':' + r] && s.hands[p].length) { rank = r; to = p }
      if (cfg.level === 'easy') rank = ranks[Math.floor(Math.random() * ranks.length)]
      if (to === me || !s.hands[to].length) to = s.hands.findIndex((hh, p) => p !== me && hh.length)
      if (to >= 0) doAsk(me, to, rank)
    }, 1100)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (over && s.books[0].length === Math.max(...s.books.map(b => b.length))) earn('board-win-gofish', 3) }, [over]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} many oneOk={false} cpuFill onStart={start} />
  const mine = [...s.hands[0]].sort((a, b) => a.v - b.v)
  const best = Math.max(...s.books.map(b => b.length))
  return (
    <Shell title="🐟 Go Fish" back={() => setCfg(null)} onNew={() => start(cfg)} status={over ? `🏆 ${s.books.map((b, k) => b.length === best ? pname(cfg, k) : null).filter(Boolean).join(' & ')} win${s.books[0].length === best ? '' : 's'} with ${best} books!` : s.turn === 0 ? (ask ? `Ask who for ${ask}s?` : 'Your turn: click a card to ask for that number') : `${pname(cfg, s.turn)} is thinking…`}>
      <div className={styles.row}>{s.hands.map((h, k) => k === 0 ? null : <button key={k} className={`${styles.who} ${s.turn === k ? styles.whoOn : ''} ${ask ? styles.askable : ''}`} style={{ borderColor: COLORS[k].c }} disabled={!ask || !h.length} onClick={() => ask && doAsk(0, k, ask)}>{pname(cfg, k)} · {h.length} cards · 📚 {s.books[k].join(' ')}</button>)}</div>
      <div className={styles.row}><Card back small /><span className={styles.small2}>{s.pile.length} cards in the pond</span></div>
      <div className={styles.cbLog}>{s.log.map((l, k) => <p key={k}>{l}</p>)}</div>
      <div className={styles.hand}>{mine.map(c => <Card key={c.id} c={c} sel={ask === c.r} onClick={() => s.turn === 0 && !over && setAsk(c.r)} />)}</div>
      <p className={styles.small2}>Your books: {s.books[0].join(' ') || 'none yet'}. Collect all four of a number to make a book!</p>
    </Shell>
  )
}

// ════════ Crazy Eights ════════
export function CrazyEights({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [choose, setChoose] = useState(null)
  const start = (c) => { const n = Math.max(2, c.n), d = deck(), k = n === 2 ? 7 : 5; let pile = d.slice(n * k); let top = pile.pop(); while (top.r === '8') { pile.unshift(top); top = pile.pop() } setCfg({ ...c, n }); setS({ hands: Array.from({ length: n }, (_, i) => d.slice(i * k, i * k + k)), pile, discard: [top], suit: top.s, turn: 0, drew: false, log: 'Match the suit or the number. 8s are wild!' }) }
  const top = s?.discard[s.discard.length - 1]
  const canPlay = (c) => c.r === '8' || c.s === s.suit || c.r === top.r
  const winner = s ? s.hands.findIndex(h => !h.length) : -1
  function play(p, c, suit) {
    setS(o => {
      const n = JSON.parse(JSON.stringify(o)); n.hands[p] = n.hands[p].filter(x => x.id !== c.id); n.discard.push(c); n.suit = c.r === '8' ? suit : c.s
      n.log = `${pname(cfg, p)} played ${c.r}${c.s}${c.r === '8' ? ` and picked ${suit}!` : ''}${n.hands[p].length === 1 ? ' · ONE CARD LEFT!' : ''}`
      n.turn = (p + 1) % n.hands.length; n.drew = false; return n
    })
  }
  function draw(p) {
    setS(o => {
      const n = JSON.parse(JSON.stringify(o))
      if (!n.pile.length) { const t = n.discard.pop(); n.pile = shuffle(n.discard); n.discard = [t] }
      if (!n.pile.length || n.drew) { n.turn = (p + 1) % n.hands.length; n.drew = false; n.log = `${pname(cfg, p)} passed.`; return n }
      n.hands[p].push(n.pile.pop()); n.drew = true; n.log = `${pname(cfg, p)} drew a card.`; return n
    })
  }
  useEffect(() => {
    if (!s || winner >= 0 || s.turn === 0) return
    const t = setTimeout(() => {
      const h = s.hands[s.turn], ok = h.filter(canPlay)
      if (!ok.length) { draw(s.turn); return }
      const non8 = ok.filter(c => c.r !== '8'), c = cfg.level === 'easy' ? ok[Math.floor(Math.random() * ok.length)] : (non8.length ? non8.sort((a, b) => h.filter(x => x.s === b.s).length - h.filter(x => x.s === a.s).length)[0] : ok[0])
      const cnt = {}; for (const x of h) if (x.id !== c.id) cnt[x.s] = (cnt[x.s] || 0) + 1
      play(s.turn, c, Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || '♥')
    }, 900)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0) earn('board-win-eights', 3) }, [winner])
  if (!cfg) return <Setup game={game} back={back} many oneOk={false} cpuFill onStart={start} />
  const mine = [...s.hands[0]].sort((a, b) => a.s.localeCompare(b.s) || a.v - b.v)
  return (
    <Shell title="🎱 Crazy Eights" back={() => setCfg(null)} onNew={() => start(cfg)} status={winner >= 0 ? `🏆 ${pname(cfg, winner)} ${winner ? 'wins' : 'win'}! No cards left.` : s.turn === 0 ? `Your turn · play a ${s.suit} or a ${top.r} (or an 8)` : s.log}>
      <div className={styles.row}>{s.hands.map((h, k) => k ? <span key={k} className={`${styles.who} ${s.turn === k ? styles.whoOn : ''}`} style={{ borderColor: COLORS[k].c }}>{pname(cfg, k)}: {h.length} card{h.length === 1 ? '' : 's'}</span> : null)}</div>
      <div className={styles.row}><Card back onClick={() => s.turn === 0 && winner < 0 && (s.drew && !mine.some(canPlay) ? draw(0) : !mine.some(canPlay) ? draw(0) : null)} /><Card c={top} /><span className={styles.suitNow} style={{ color: s.suit === '♥' || s.suit === '♦' ? '#d8202a' : '#1a1410' }}>{s.suit}</span></div>
      {s.turn === 0 && winner < 0 && !mine.some(canPlay) && <button className={styles.big} onClick={() => draw(0)}>{s.drew ? '⏭️ Pass' : '🃏 No match: draw a card'}</button>}
      <div className={styles.cbLog}><p>{s.log}</p></div>
      {choose && <div className={styles.row}><b className={styles.small2}>Pick the new suit:</b>{SUITS.map(x => <button key={x} className={styles.suitBtn} style={{ color: x === '♥' || x === '♦' ? '#d8202a' : '#1a1410' }} onClick={() => { play(0, choose, x); setChoose(null) }}>{x}</button>)}</div>}
      <div className={styles.hand}>{mine.map(c => <Card key={c.id} c={c} dim={s.turn === 0 && !canPlay(c)} onClick={() => { if (s.turn !== 0 || winner >= 0 || !canPlay(c)) return; if (c.r === '8') setChoose(c); else play(0, c) }} />)}</div>
    </Shell>
  )
}

// ════════ Solitaire (Klondike, draw one) ════════
export function Solitaire({ back }) {
  const init = () => { const d = deck().map(c => ({ ...c, up: false })); const tab = Array.from({ length: 7 }, (_, i) => { const pile = d.splice(0, i + 1); pile[pile.length - 1].up = true; return pile }); return { tab, stock: d, waste: [], found: [[], [], [], []], moves: 0 } }
  const [s, setS] = useState(init)
  const [sel, setSel] = useState(null) // { from: 'waste' | ['tab', i, k] | ['found', i] }
  const won = s.found.every(f => f.length === 13)
  useEffect(() => { if (won) earn('board-win-solitaire', 5) }, [won])
  const fits = (c, pile) => { const t = pile[pile.length - 1]; return t ? t.up && t.red !== c.red && t.v === c.v + 1 : c.v === 13 }
  const fitsF = (c, f) => { const t = f[f.length - 1]; return t ? t.s === c.s && c.v === t.v + 1 : c.v === 1 }
  const take = (n, from) => { if (from === 'waste') return [n.waste.pop()]; if (from[0] === 'found') return [n.found[from[1]].pop()]; const p = n.tab[from[1]]; const out = p.splice(from[2]); if (p.length && !p[p.length - 1].up) p[p.length - 1].up = true; return out }
  const cardsAt = (from) => (from === 'waste' ? [s.waste[s.waste.length - 1]] : from[0] === 'found' ? [s.found[from[1]][s.found[from[1]].length - 1]] : s.tab[from[1]].slice(from[2]))
  function moveTo(from, to) {
    const cs = cardsAt(from); if (!cs[0]) return false
    if (to[0] === 'found') { if (cs.length !== 1 || !fitsF(cs[0], s.found[to[1]])) return false }
    else if (!fits(cs[0], s.tab[to[1]])) return false
    setS(o => { const n = JSON.parse(JSON.stringify(o)); const moved = take(n, from); if (to[0] === 'found') n.found[to[1]].push(...moved); else n.tab[to[1]].push(...moved); n.moves++; return n })
    setSel(null); return true
  }
  function auto(from) { // double click: send to a foundation if it fits, else anywhere it fits
    const cs = cardsAt(from); if (!cs[0]) return
    if (cs.length === 1) for (let f = 0; f < 4; f++) if (fitsF(cs[0], s.found[f])) return moveTo(from, ['found', f])
    for (let t = 0; t < 7; t++) if (!(Array.isArray(from) && from[0] === 'tab' && from[1] === t) && fits(cs[0], s.tab[t])) return moveTo(from, ['tab', t])
  }
  function clickCard(from) { if (sel) { if (JSON.stringify(sel) === JSON.stringify(from)) { auto(from); setSel(null); return } const to = from === 'waste' ? null : from[0] === 'found' ? ['found', from[1]] : ['tab', from[1]]; if (to && moveTo(sel, to)) return } setSel(from) }
  const stockClick = () => setS(o => { const n = JSON.parse(JSON.stringify(o)); if (n.stock.length) { const c = n.stock.pop(); c.up = true; n.waste.push(c) } else { n.stock = n.waste.reverse().map(c => ({ ...c, up: false })); n.waste = [] } return n })
  const canAuto = !won && s.stock.length === 0 && s.waste.length === 0 && s.tab.every(p => p.every(c => c.up))
  useEffect(() => { if (!canAuto) return; const t = setTimeout(() => { for (let i = 0; i < 7; i++) { const p = s.tab[i]; if (p.length) for (let f = 0; f < 4; f++) if (fitsF(p[p.length - 1], s.found[f])) { moveTo(['tab', i, p.length - 1], ['found', f]); return } } }, 120); return () => clearTimeout(t) }) // eslint-disable-line react-hooks/exhaustive-deps
  const isSel = (from) => sel && JSON.stringify(sel) === JSON.stringify(from)
  return (
    <Shell title="🂡 Solitaire" back={back} onNew={() => { setS(init()); setSel(null) }} status={won ? `🎉 You won in ${s.moves} moves!` : `Moves: ${s.moves} · Click a card, then where it goes. Click it twice to send it up automatically.`}>
      <div className={styles.sol}>
        <div className={styles.solTop}>
          <span onClick={stockClick}>{s.stock.length ? <Card back /> : <Card />}</span>
          <span onClick={() => s.waste.length && clickCard('waste')}><Card c={s.waste[s.waste.length - 1]} sel={isSel('waste')} /></span>
          <span className={styles.solGap} />
          {s.found.map((f, i) => <span key={i} onClick={() => (sel ? moveTo(sel, ['found', i]) : f.length && clickCard(['found', i]))}><Card c={f[f.length - 1]} /></span>)}
        </div>
        <div className={styles.solTab}>{s.tab.map((p, i) => <div key={i} className={styles.solPile} onClick={() => !p.length && sel && moveTo(sel, ['tab', i])}>
          {!p.length && <Card />}
          {p.map((c, k) => <div key={c.id} className={styles.solCard} style={{ top: p.slice(0, k).reduce((t, x) => t + (x.up ? 26 : 12), 0) }} onClick={(e) => { e.stopPropagation(); if (c.up) clickCard(['tab', i, k]) }}>{c.up ? <Card c={c} sel={sel && sel[0] === 'tab' && sel[1] === i && k >= sel[2]} /> : <Card back />}</div>)}
        </div>)}</div>
      </div>
    </Shell>
  )
}

// ════════ Rainbow Stables: collect unicorns, play magic, first to a full stable wins ════════
const UNICORNS = [['Sparkle Hoof', '🦄'], ['Captain Glitter', '🦄'], ['Moonbeam', '🌙'], ['Princess Pancake', '🥞'], ['Rocket Horn', '🚀'], ['Sir Fluffington', '☁️'], ['Bubblegum', '🍬'], ['Disco Dazzle', '🪩'], ['Ninja Nugget', '🥷'], ['Rainbow Rumble', '🌈'], ['Pizza Pony', '🍕'], ['Thunder Toes', '⚡'], ['Cupcake Queen', '🧁'], ['Lava Lamp', '🌋'], ['Sneaky Sprinkles', '🍩'], ['Starlight', '⭐'], ['Galaxy Gus', '🌌'], ['Cotton Candy', '🍭'], ['Dino Unicorn', '🦖'], ['Pirate Prancer', '🏴‍☠️'], ['Snowflake', '❄️'], ['Taco Tuesday', '🌮'], ['Bouncy Biscuit', '🍪'], ['Mermaid Mane', '🧜']]
const MAGIC = [
  { kind: 'snatch', name: 'Snatch!', emoji: '🫳', text: 'Steal a unicorn from someone else' }, { kind: 'snatch', name: 'Snatch!', emoji: '🫳', text: 'Steal a unicorn from someone else' }, { kind: 'snatch', name: 'Snatch!', emoji: '🫳', text: 'Steal a unicorn from someone else' },
  { kind: 'poof', name: 'Poof!', emoji: '💨', text: 'Send someone\'s unicorn to the discard pile' }, { kind: 'poof', name: 'Poof!', emoji: '💨', text: 'Send someone\'s unicorn to the discard pile' }, { kind: 'poof', name: 'Poof!', emoji: '💨', text: 'Send someone\'s unicorn to the discard pile' }, { kind: 'poof', name: 'Poof!', emoji: '💨', text: 'Send someone\'s unicorn to the discard pile' },
  { kind: 'rainbow', name: 'Lucky Rainbow', emoji: '🌈', text: 'Draw 2 cards' }, { kind: 'rainbow', name: 'Lucky Rainbow', emoji: '🌈', text: 'Draw 2 cards' }, { kind: 'rainbow', name: 'Lucky Rainbow', emoji: '🌈', text: 'Draw 2 cards' },
  { kind: 'swap', name: 'Stable Swap', emoji: '🔄', text: 'Swap one of your unicorns for one of theirs' }, { kind: 'swap', name: 'Stable Swap', emoji: '🔄', text: 'Swap one of your unicorns for one of theirs' },
  { kind: 'rescue', name: 'Unicorn Rescue', emoji: '🛟', text: 'Bring a unicorn back from the discard pile' }, { kind: 'rescue', name: 'Unicorn Rescue', emoji: '🛟', text: 'Bring a unicorn back from the discard pile' },
  { kind: 'nope', name: 'NOPE!', emoji: '🙅', text: 'Keep it! When someone plays magic on YOU, this blocks it.' }, { kind: 'nope', name: 'NOPE!', emoji: '🙅', text: 'Keep it! When someone plays magic on YOU, this blocks it.' }, { kind: 'nope', name: 'NOPE!', emoji: '🙅', text: 'Keep it! When someone plays magic on YOU, this blocks it.' }, { kind: 'nope', name: 'NOPE!', emoji: '🙅', text: 'Keep it! When someone plays magic on YOU, this blocks it.' },
]
const rsDeck = () => shuffle([...UNICORNS.map(([name, emoji], k) => ({ id: 'u' + k, kind: 'unicorn', name, emoji, text: 'Put it in your stable' })), ...MAGIC.map((m, k) => ({ ...m, id: 'm' + k }))])
const UCOL = ['#ff9ad8', '#9ad8ff', '#c8a8ff', '#ffd88a', '#a8f0c8']
function RCard({ c, onClick, sel, dim, small }) { return <span className={`${styles.rcard} ${c.kind === 'unicorn' ? styles.rUni : c.kind === 'nope' ? styles.rNope : styles.rMagic} ${sel ? styles.psel : ''} ${dim ? styles.pdim : ''} ${small ? styles.rSmall : ''}`} style={c.kind === 'unicorn' ? { background: `linear-gradient(160deg, ${UCOL[c.name.length % 5]}, #fff)` } : undefined} onClick={onClick}><i>{c.emoji}</i><b>{c.name}</b>{!small && <small>{c.text}</small>}</span> }
export function RainbowStables({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [sel, setSel] = useState(null)
  const [target, setTarget] = useState(null)
  const goal = cfg?.n >= 3 ? 6 : 7
  const start = (c) => { const n = Math.max(2, c.n), d = rsDeck(); setCfg({ ...c, n }); setS({ hands: Array.from({ length: n }, (_, i) => d.slice(i * 5, i * 5 + 5)), stables: Array.from({ length: n }, () => []), pile: d.slice(n * 5), disc: [], turn: 0, phase: 'draw', log: ['Draw a card to start your turn!'] }); setSel(null); setTarget(null) }
  const winner = s ? s.stables.findIndex(st => st.length >= goal) : -1
  const up = (fn) => setS(o => { const n = JSON.parse(JSON.stringify(o)); fn(n); n.log = n.log.slice(-6); return n })
  const draw1 = (n, p) => { if (!n.pile.length) { n.pile = shuffle(n.disc.filter(c => c.kind !== 'unicorn')); n.disc = n.disc.filter(c => c.kind === 'unicorn') } const c = n.pile.pop(); if (c) n.hands[p].push(c); return c }
  const nm = (k) => pname(cfg, k)
  const endTurn = (n) => { n.turn = (n.turn + 1) % n.hands.length; n.phase = 'draw'; while (n.hands[n.turn].length > 7) n.disc.push(n.hands[n.turn].pop()) }
  // play a card: for magic that targets someone, they can block it with a NOPE card
  function playCard(p, card, tgt) {
    up(n => {
      n.hands[p] = n.hands[p].filter(c => c.id !== card.id)
      if (card.kind === 'unicorn') { n.stables[p].push(card); n.log.push(`🦄 ${nm(p)} added ${card.name} to ${p === 0 ? 'your' : 'their'} stable!`) }
      else {
        n.disc.push(card)
        const victim = tgt?.player
        if (victim !== undefined && victim !== p) { const nope = n.hands[victim].find(c => c.kind === 'nope'); const willNope = nope && (victim === 0 ? true : cfg.level !== 'easy' || Math.random() < 0.5); if (willNope) { n.hands[victim] = n.hands[victim].filter(c => c.id !== nope.id); n.disc.push(nope); n.log.push(`🙅 ${nm(victim)} played NOPE! ${nm(p)}'s ${card.name} was blocked!`); endTurn(n); return } }
        if (card.kind === 'snatch' && tgt) { const u = n.stables[tgt.player].splice(tgt.k, 1)[0]; if (u) { n.stables[p].push(u); n.log.push(`🫳 ${nm(p)} snatched ${u.name} from ${nm(tgt.player)}!`) } }
        else if (card.kind === 'poof' && tgt) { const u = n.stables[tgt.player].splice(tgt.k, 1)[0]; if (u) { n.disc.push(u); n.log.push(`💨 Poof! ${nm(p)} sent ${nm(tgt.player)}'s ${u.name} away!`) } }
        else if (card.kind === 'swap' && tgt) { const mine = n.stables[p].length - 1, a = n.stables[p][tgt.mine ?? mine], b = n.stables[tgt.player][tgt.k]; if (a && b) { n.stables[p][tgt.mine ?? mine] = b; n.stables[tgt.player][tgt.k] = a; n.log.push(`🔄 ${nm(p)} swapped ${a.name} for ${nm(tgt.player)}'s ${b.name}!`) } }
        else if (card.kind === 'rainbow') { draw1(n, p); draw1(n, p); n.log.push(`🌈 ${nm(p)} drew 2 cards!`) }
        else if (card.kind === 'rescue') { const k = n.disc.findIndex(c => c.kind === 'unicorn'); if (k >= 0) { const u = n.disc.splice(k, 1)[0]; n.stables[p].push(u); n.log.push(`🛟 ${nm(p)} rescued ${u.name}!`) } else n.log.push(`${nm(p)} tried a rescue, but no unicorns were in the discard pile.`) }
      }
      endTurn(n)
    })
    setSel(null); setTarget(null)
  }
  const needsTarget = (c) => ['snatch', 'poof', 'swap'].includes(c.kind)
  useEffect(() => {
    if (!s || winner >= 0 || s.turn === 0) return
    const t = setTimeout(() => {
      const p = s.turn
      if (s.phase === 'draw') { up(n => { draw1(n, p); n.phase = 'act'; n.log.push(`${nm(p)} drew a card.`) }); return }
      const h = s.hands[p], others = s.stables.map((st, k) => ({ k, n: st.length })).filter(o => o.k !== p && o.n > 0).sort((a, b) => b.n - a.n)
      const leader = others[0]
      const pickU = (pl) => Math.floor(Math.random() * s.stables[pl].length)
      let card = null, tgt = null
      const snatch = h.find(c => c.kind === 'snatch'), poof = h.find(c => c.kind === 'poof'), uni = h.find(c => c.kind === 'unicorn'), rescue = h.find(c => c.kind === 'rescue') && s.disc.some(c => c.kind === 'unicorn') ? h.find(c => c.kind === 'rescue') : null
      if (leader && leader.n >= goal - 1 && (poof || snatch) && cfg.level !== 'easy') { card = snatch || poof; tgt = { player: leader.k, k: pickU(leader.k) } }
      else if (uni) card = uni
      else if (snatch && leader) { card = snatch; tgt = { player: leader.k, k: pickU(leader.k) } }
      else if (rescue) card = rescue
      else if (h.find(c => c.kind === 'rainbow')) card = h.find(c => c.kind === 'rainbow')
      else if (poof && leader) { card = poof; tgt = { player: leader.k, k: pickU(leader.k) } }
      if (card) playCard(p, card, tgt)
      else up(n => { draw1(n, p); n.log.push(`${nm(p)} drew another card.`); endTurn(n) })
    }, 1100)
    return () => clearTimeout(t)
  }, [s]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0) earn('board-win-unicorns', 5) }, [winner])
  if (!cfg) return <Setup game={game} back={back} many oneOk={false} cpuFill onStart={start} />
  const my = s.hands[0], myTurn = s.turn === 0 && winner < 0
  const pickTarget = (pl, k) => { if (!sel || !needsTarget(sel) || pl === 0) return; playCard(0, sel, { player: pl, k, mine: target ?? undefined }) }
  return (
    <Shell title="🦄 Rainbow Stables" back={() => setCfg(null)} onNew={() => start(cfg)} status={winner >= 0 ? `🏆 ${nm(winner)} ${winner ? 'has' : 'have'} ${goal} unicorns and ${winner ? 'wins' : 'win'}!` : myTurn ? (s.phase === 'draw' ? 'Your turn: draw a card!' : sel ? (needsTarget(sel) ? `Now click a unicorn in someone else's stable${sel.kind === 'swap' ? ' (your newest unicorn gets swapped)' : ''}` : 'Click Play!') : 'Play a card, or draw one more and end your turn') : `${nm(s.turn)} is taking their turn…`}>
      <div className={styles.stables}>{s.stables.map((st, k) => <div key={k} className={`${styles.stable} ${s.turn === k ? styles.stableOn : ''}`} style={{ borderColor: COLORS[k].c }}>
        <b>{nm(k)} · {st.length}/{goal} 🦄 {k ? `· ${s.hands[k].length} cards` : ''}</b>
        <div className={styles.stableRow}>{st.map((u, j) => <RCard key={u.id} c={u} small onClick={() => pickTarget(k, j)} sel={sel && needsTarget(sel) && k !== 0} />)}{!st.length && <small className={styles.small2}>empty stable</small>}</div>
      </div>)}</div>
      <div className={styles.cbLog}>{s.log.map((l, k) => <p key={k}>{l}</p>)}</div>
      {myTurn && <div className={styles.row}>
        {s.phase === 'draw' && <button className={styles.big} onClick={() => up(n => { draw1(n, 0); n.phase = 'act'; n.log.push('You drew a card.') })}>🃏 Draw a card</button>}
        {s.phase === 'act' && sel && !needsTarget(sel) && sel.kind !== 'nope' && <button className={styles.big} onClick={() => playCard(0, sel)}>✨ Play {sel.name}</button>}
        {s.phase === 'act' && <button className={styles.ghost} onClick={() => up(n => { draw1(n, 0); n.log.push('You drew another card.'); endTurn(n) })}>🃏 Draw one more and end turn</button>}
      </div>}
      <div className={styles.hand}>{my.map(c => <RCard key={c.id} c={c} sel={sel?.id === c.id} dim={c.kind === 'nope'} onClick={() => myTurn && s.phase === 'act' && c.kind !== 'nope' && setSel(c)} />)}</div>
      <p className={styles.small2}>First to {goal} unicorns wins. 🙅 NOPE cards stay in your hand and block magic played on you automatically.</p>
    </Shell>
  )
}
void useRef
