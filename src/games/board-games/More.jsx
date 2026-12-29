// ── Board Game Night, shelf 2: Yacht Dice, Money Town, Backgammon, Sea Battle, Code Breaker ──
import { Fragment, useEffect, useRef, useState } from 'react'
import styles from './BoardGames.module.css'
import { Setup, Die } from './BoardGames.jsx'
import { COLORS } from './dice.js'
import { d6, CATS, catScore, totals, yachtKeep, yachtChoose, SPACES, GROUPS, SURPRISES, mtInit, ownsGroup, rentFor, worth, bgInit, bgLegal, bgPlay, bgWinner, bgRoll, bgEnd, bgAI, FLEET, placeFleet, sunk, allSunk, fire, seaAI, PEGS, newCode, grade } from './more.js'
import { earn } from '../../hub/coins.js'

const who = (cfg, k) => (k >= cfg.humans ? '🤖 ' : '') + COLORS[k].name
const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString()

// ════════ Yacht Dice ════════
export function Yacht({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [cards, setCards] = useState([])
  const [turn, setTurn] = useState(0)
  const [dice, setDice] = useState([1, 1, 1, 1, 1])
  const [keep, setKeep] = useState([false, false, false, false, false])
  const [rolls, setRolls] = useState(0)
  const [rolling, setRolling] = useState(false)
  const [msg, setMsg] = useState('')
  const busy = useRef(false)
  const done = cfg && cards.every(c => CATS.every(x => c[x.id] !== undefined))
  const cpu = cfg && turn >= cfg.humans
  function start(c) { setCfg(c); setCards(Array.from({ length: c.n }, () => ({}))); setTurn(0); setRolls(0); setKeep([false, false, false, false, false]); setMsg('Roll the dice! You get 3 rolls. Click dice to keep them.') }
  function rollDice(k2 = keep) { if (rolls >= 3 || busy.current) return; busy.current = true; setRolling(true); setTimeout(() => { setDice(d => d.map((v, i) => (k2[i] ? v : d6()))); setRolls(r => r + 1); setRolling(false); busy.current = false }, 450) }
  function score(id) {
    if (!rolls || cards[turn][id] !== undefined) return
    const v = catScore(id, dice), nc = cards.map((c, k) => (k === turn ? { ...c, [id]: v } : c))
    setCards(nc); setMsg(`${who(cfg, turn)} put ${v} in ${CATS.find(c => c.id === id).name}.${v === 50 && id === 'yacht' ? ' 🎉 YACHT!' : ''}`)
    setRolls(0); setKeep([false, false, false, false, false]); setTurn(t => (t + 1) % cfg.n)
  }
  // the computer's turn
  useEffect(() => {
    if (!cfg || done || !cpu || rolling) return
    const t = setTimeout(() => {
      if (rolls === 0) rollDice([false, false, false, false, false])
      else if (rolls < 3) { const k2 = yachtKeep(dice, cards[turn], 3 - rolls); const best = yachtChoose(dice, cards[turn]); if (cfg.level !== 'easy' && catScore(best, dice) >= 25 && ['full', 'small', 'large', 'yacht'].includes(best)) score(best); else { setKeep(k2); rollDice(k2) } }
      else score(yachtChoose(dice, cards[turn]))
    }, 800)
    return () => clearTimeout(t)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (done && cfg.humans === 1 && cfg.n > 1) { const t = cards.map(c => totals(c).total); if (t[0] === Math.max(...t)) earn('board-win-yacht', 5) } }, [done]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} many oneOk onStart={start} />
  const tot = cards.map(totals), best = Math.max(...tot.map(t => t.total))
  return (
    <div className={styles.page}><div className={styles.table}>
      <div className={styles.bar}><button className={styles.ghost} onClick={() => setCfg(null)}>← Menu</button><b>🎲 Yacht Dice</b><button className={styles.ghost} onClick={() => start(cfg)}>↻ New game</button></div>
      <div className={styles.status}><span>{done ? `🏆 ${tot.map((t, k) => t.total === best ? who(cfg, k) : null).filter(Boolean).join(' & ')} wins with ${best} points!` : msg || `${who(cfg, turn)}'s turn`}</span></div>
      {!done && <div className={styles.diceRow}>
        {dice.map((v, i) => <button key={i} className={`${styles.dieBtn} ${keep[i] ? styles.kept : ''}`} disabled={cpu || !rolls || rolls >= 3} onClick={() => setKeep(k => k.map((x, j) => (j === i ? !x : x)))}><Die v={v} rolling={rolling && !keep[i]} />{keep[i] && <small>KEEP</small>}</button>)}
        <button className={styles.big} disabled={cpu || rolls >= 3 || rolling} onClick={() => rollDice()}>🎲 Roll {rolls ? `again (${3 - rolls} left)` : ''}</button>
      </div>}
      <table className={styles.card}><thead><tr><th>Box</th>{cards.map((_, k) => <th key={k} style={{ color: COLORS[k].c }} className={turn === k && !done ? styles.thOn : ''}>{who(cfg, k)}</th>)}</tr></thead><tbody>
        {CATS.map((c, ci) => <Fragment key={c.id}>{ci === 6 && <tr key="bonus" className={styles.sub}><td>Bonus (63+ on top = 35)</td>{tot.map((t, k) => <td key={k}>{t.up}/63 {t.bonus ? '✅ +35' : ''}</td>)}</tr>}
          <tr key={c.id}><td><b>{c.name}</b><small> {c.hint}</small></td>{cards.map((card, k) => { const v = card[c.id], can = k === turn && !cpu && rolls > 0 && v === undefined; return <td key={k}>{v !== undefined ? v : can ? <button className={styles.scoreBtn} onClick={() => score(c.id)}>{catScore(c.id, dice)}</button> : ''}</td> })}</tr></Fragment>)}
        <tr className={styles.sub}><td><b>TOTAL</b></td>{tot.map((t, k) => <td key={k}><b>{t.total}</b></td>)}</tr>
      </tbody></table>
    </div></div>
  )
}

// ════════ Money Town ════════
export function MoneyTown({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [card, setCard] = useState(null)
  const cur = s?.players[s.turn], cpu = cur?.cpu
  const alive = s?.players.filter(p => !p.out) || []
  const winner = s && (alive.length === 1 ? s.players.indexOf(alive[0]) : s.round > (cfg?.rounds || 99) ? s.players.map((_, k) => k).filter(k => !s.players[k].out).sort((a, b) => worth(s, b) - worth(s, a))[0] : null)
  const up = (fn) => setS(old => { const n = JSON.parse(JSON.stringify(old)); fn(n); n.log = n.log.slice(-6); return n })
  const say = (n, t) => n.log.push(t)
  const name = (n, k) => (n.players[k].cpu ? '🤖 ' : '') + COLORS[k].name
  function pay(n, from, to, amt, why) {
    n.players[from].money -= amt; if (to !== null) n.players[to].money += amt
    say(n, `${name(n, from)} paid ${money(amt)}${to !== null ? ` to ${name(n, to)}` : ''}${why ? ' for ' + why : ''}.`)
    if (n.players[from].money < 0) { // sell houses, then streets, to pay
      for (const [i, o] of Object.entries(n.own)) if (o === from && n.players[from].money < 0) { const h = n.houses[i] || 0; n.players[from].money += h * GROUPS[SPACES[i].group].house / 2 + SPACES[i].price / 2; delete n.houses[i]; delete n.own[i]; say(n, `${name(n, from)} sold ${SPACES[i].name}.`) }
      if (n.players[from].money < 0) { n.players[from].out = true; say(n, `💸 ${name(n, from)} ran out of money and is out!`) }
    }
  }
  function land(n, dsum) {
    const P = n.players[n.turn], sp = SPACES[P.pos]
    if (sp.kind === 'street' || sp.kind === 'bus') { const o = n.own[P.pos]; if (o === undefined) n.phase = 'buy'; else if (o !== n.turn) pay(n, n.turn, o, rentFor(n, P.pos, dsum), `rent on ${sp.name}`) }
    else if (sp.kind === 'tax') pay(n, n.turn, null, sp.amt, sp.name)
    else if (sp.kind === 'gotimeout') { P.pos = SPACES.findIndex(x => x.kind === 'timeout'); P.timeout = 1; n.doubles = 0; say(n, `🚓 ${name(n, n.turn)} went to TIME OUT!`) }
    else if (sp.kind === 'surprise') {
      const c = SURPRISES[Math.floor(Math.random() * SURPRISES.length)]; n.card = c.text; say(n, `❓ Surprise: ${c.text}`)
      if (c.money) { if (c.money > 0) P.money += c.money; else pay(n, n.turn, null, -c.money) }
      if (c.fromAll) n.players.forEach((q, k) => { if (k !== n.turn && !q.out) pay(n, k, n.turn, c.fromAll, 'the birthday') })
      if (c.toAll) n.players.forEach((q, k) => { if (k !== n.turn && !q.out) pay(n, n.turn, k, c.toAll, 'pizza') })
      if (c.perHouse) { const h = Object.entries(n.houses).filter(([i]) => n.own[i] === n.turn).reduce((a, [, v]) => a + v, 0); if (h) pay(n, n.turn, null, h * c.perHouse, 'house repairs') }
      if (c.freeCard) P.free++
      if (c.timeout) { P.pos = SPACES.findIndex(x => x.kind === 'timeout'); P.timeout = 1; n.doubles = 0 }
      if (c.goto !== undefined) { if (c.goto < P.pos) { P.money += 200; say(n, `${name(n, n.turn)} passed START: +$200`) } P.pos = c.goto; land(n, dsum) }
      if (c.move) { P.pos = (P.pos + c.move + SPACES.length) % SPACES.length; land(n, dsum) }
    }
  }
  function roll() {
    up(n => {
      const P = n.players[n.turn], a = d6(), b = d6(); n.dice = [a, b]; n.card = null
      if (P.timeout) {
        if (a === b) { P.timeout = 0; P.tries = 0; say(n, `${name(n, n.turn)} rolled doubles and got out of TIME OUT!`) }
        else if (P.free) { P.free--; P.timeout = 0; say(n, `${name(n, n.turn)} used a free card to leave TIME OUT.`) }
        else { P.tries++; if (P.tries >= 3) { pay(n, n.turn, null, 50, 'leaving TIME OUT'); P.timeout = 0; P.tries = 0 } else { say(n, `${name(n, n.turn)} is still in TIME OUT (try ${P.tries} of 3).`); n.phase = 'end'; return } }
      }
      if (a === b) { n.doubles++; if (n.doubles >= 3) { P.pos = SPACES.findIndex(x => x.kind === 'timeout'); P.timeout = 1; n.doubles = 0; say(n, `🚓 Three doubles in a row! ${name(n, n.turn)} goes to TIME OUT.`); n.phase = 'end'; return } }
      const to = P.pos + a + b; if (to >= SPACES.length) { P.money += 200; say(n, `${name(n, n.turn)} passed START: +$200`) }
      P.pos = to % SPACES.length; say(n, `${name(n, n.turn)} rolled ${a} + ${b} and landed on ${SPACES[P.pos].name}.`)
      n.phase = 'end'; land(n, a + b)
      if (n.phase !== 'buy' && a === b && !P.timeout && !P.out) { n.phase = 'roll'; say(n, 'Doubles: roll again!') }
    })
  }
  function buy() { up(n => { const P = n.players[n.turn], sp = SPACES[P.pos]; if (P.money >= sp.price) { P.money -= sp.price; n.own[P.pos] = n.turn; say(n, `🏠 ${name(n, n.turn)} bought ${sp.name} for ${money(sp.price)}!`) } n.phase = n.dice[0] === n.dice[1] && !P.timeout ? 'roll' : 'end' }) }
  function skip() { up(n => { n.phase = n.dice[0] === n.dice[1] && !n.players[n.turn].timeout ? 'roll' : 'end' }) }
  function build(i) { up(n => { const g = GROUPS[SPACES[i].group]; if ((n.houses[i] || 0) < 3 && n.players[n.turn].money >= g.house) { n.houses[i] = (n.houses[i] || 0) + 1; n.players[n.turn].money -= g.house; say(n, `🏡 ${name(n, n.turn)} built a house on ${SPACES[i].name}.`) } }) }
  function endTurn() { up(n => { n.doubles = 0; let k = n.turn; do { k = (k + 1) % n.players.length } while (n.players[k].out && n.players.some(p => !p.out)); if (k <= n.turn) n.round++; n.turn = k; n.phase = 'roll' }) }
  const buildable = s ? Object.entries(s.own).filter(([i, o]) => o === s.turn && SPACES[i].kind === 'street' && ownsGroup(s, s.turn, SPACES[i].group) && (s.houses[i] || 0) < 3).map(([i]) => +i) : []
  // the computer
  useEffect(() => {
    if (!s || !cpu || winner !== null && winner !== undefined) return
    const t = setTimeout(() => {
      if (s.phase === 'roll') roll()
      else if (s.phase === 'buy') { const sp = SPACES[cur.pos]; if (cur.money - sp.price > (cfg.level === 'hard' ? 120 : cfg.level === 'medium' ? 200 : 350) || (cfg.level === 'easy' && Math.random() < 0.3 && cur.money >= sp.price)) buy(); else skip() }
      else { const b = buildable.find(i => cur.money - GROUPS[SPACES[i].group].house > 250); if (b !== undefined && cfg.level !== 'easy') build(b); else endTurn() }
    }, 900)
    return () => clearTimeout(t)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner !== null && winner !== undefined && cfg?.humans === 1 && winner === 0) earn('board-win-moneytown', 10) }, [winner]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} many onStart={(c) => { setCfg({ ...c, rounds: 30 }); setS(mtInit(c.n, c.humans)) }} />
  const cellAt = (i) => { if (i <= 8) return [8, 8 - i]; if (i <= 16) return [8 - (i - 8), 0]; if (i <= 24) return [0, i - 16]; return [i - 24, 8] }
  void card; void setCard
  return (
    <div className={styles.page}><div className={styles.table}>
      <div className={styles.bar}><button className={styles.ghost} onClick={() => setCfg(null)}>← Menu</button><b>🏙️ Money Town</b><span className={styles.score}>Round {Math.min(s.round, cfg.rounds)} of {cfg.rounds}</span></div>
      <div className={styles.mt}>
        {SPACES.map((sp, i) => { const [r, c] = cellAt(i), o = s.own[i], h = s.houses[i] || 0; return <div key={i} className={`${styles.mtc} ${['start', 'timeout', 'picnic', 'gotimeout'].includes(sp.kind) ? styles.mtCorner : ''}`} style={{ gridRow: r + 1, gridColumn: c + 1, borderColor: o !== undefined ? COLORS[o].c : undefined }}>
          {sp.kind === 'street' && <i className={styles.mtBand} style={{ background: GROUPS[sp.group].color }} />}
          <b>{{ start: '🏁 ', bus: '🚌 ', surprise: '❓ ', tax: '💰 ', timeout: '⏸️ ', picnic: '🧺 ', gotimeout: '🚓 ' }[sp.kind] || ''}{sp.name}</b>
          {sp.price && <small>{o === undefined ? money(sp.price) : `rent ${money(rentFor(s, i, 7))}`}</small>}
          {h > 0 && <span className={styles.mtHouses}>{'🏠'.repeat(h)}</span>}
          <span className={styles.mtToks}>{s.players.map((p, k) => !p.out && p.pos === i ? <i key={k} style={{ background: COLORS[k].c }} /> : null)}</span>
        </div> })}
        <div className={styles.mtMid}>
          <div className={styles.row}>{s.players.map((p, k) => <span key={k} className={`${styles.who} ${s.turn === k ? styles.whoOn : ''}`} style={{ borderColor: COLORS[k].c, opacity: p.out ? 0.35 : undefined }}>{p.cpu ? '🤖' : '🧑'} {COLORS[k].name}: {money(p.money)}{p.timeout ? ' ⏸️' : ''}{p.free ? ' 🎟️' : ''}</span>)}</div>
          <div className={styles.diceRow}><Die v={s.dice[0]} /><Die v={s.dice[1]} /></div>
          {s.card && <p className={styles.mtCard}>❓ {s.card}</p>}
          <div className={styles.mtLog}>{s.log.map((l, k) => <p key={k}>{l}</p>)}</div>
          {winner !== null && winner !== undefined ? <p className={styles.win}>🏆 {COLORS[winner].name} wins with {money(worth(s, winner))}! <button className={styles.ghost} onClick={() => setS(mtInit(cfg.n, cfg.humans))}>↻ Play again</button></p> : !cpu && <div className={styles.row}>
            {s.phase === 'roll' && <button className={styles.big} onClick={roll}>🎲 Roll</button>}
            {s.phase === 'buy' && <><button className={styles.big} disabled={cur.money < SPACES[cur.pos].price} onClick={buy}>🏠 Buy {SPACES[cur.pos].name} ({money(SPACES[cur.pos].price)})</button><button className={styles.ghost} onClick={skip}>No thanks</button></>}
            {s.phase === 'end' && <button className={styles.big} onClick={endTurn}>✅ End turn</button>}
            {s.phase !== 'buy' && buildable.length > 0 && <select className={styles.sel} value="" onChange={e => e.target.value && build(+e.target.value)}><option value="">🏡 Build a house…</option>{buildable.map(i => <option key={i} value={i}>{SPACES[i].name} ({money(GROUPS[SPACES[i].group].house)})</option>)}</select>}
          </div>}
          <p className={styles.small2}>Own every street of one color to double the rent and build houses (up to 3 each). Richest after {cfg.rounds} rounds wins, or be the last one with money!</p>
        </div>
      </div>
    </div></div>
  )
}

// ════════ Backgammon ════════
export function Backgammon({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [s, setS] = useState(null)
  const [sel, setSel] = useState(null)
  const win = s && bgWinner(s), cpu = cfg?.mode === 'cpu' && s?.turn === 1
  const legal = s && s.rolled ? bgLegal(s) : []
  const names = cfg?.mode === 'cpu' ? ['You (white)', '🤖 Computer (black)'] : ['White', 'Black']
  useEffect(() => {
    if (!s || win !== null) return
    if (s.rolled && !legal.length) { const t = setTimeout(() => setS(x => bgEnd(x)), s.dice.length ? 1100 : 300); return () => clearTimeout(t) }
    if (!cpu) return
    const t = setTimeout(() => { if (!s.rolled) setS(bgRoll(s)); else { const m = bgAI(s, cfg.level); if (m) setS(bgPlay(s, m)) } }, 650)
    return () => clearTimeout(t)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (win === 0 && cfg?.mode === 'cpu') earn('board-win-backgammon-' + cfg.level, cfg.level === 'hard' ? 10 : 5) }, [win]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} onStart={(c) => { setCfg(c); setS(bgInit()); setSel(null) }} />
  const from = sel, targets = legal.filter(m => m.from === from)
  const click = (i) => { if (cpu || win !== null) return; const t = targets.find(m => m.to === i); if (t) { setS(bgPlay(s, t)); setSel(null); return } if (legal.some(m => m.from === i)) setSel(i); else setSel(null) }
  const point = (i, top) => {
    const v = s.b[i], n = Math.abs(v), col = v > 0 ? styles.bgW : styles.bgB, t = targets.some(m => m.to === i), can = legal.some(m => m.from === i)
    return <button key={i} className={`${styles.pt} ${top ? styles.ptTop : ''} ${i % 2 ? styles.ptA : styles.ptB} ${t ? styles.ptTarget : ''} ${sel === i ? styles.ptSel : ''}`} onClick={() => click(i)}>
      <span className={styles.tri} />
      <span className={styles.stack}>{Array.from({ length: Math.min(n, 5) }, (_, k) => <i key={k} className={`${styles.chk} ${col} ${can && k === Math.min(n, 5) - 1 && !cpu ? styles.chkCan : ''}`}>{k === 4 && n > 5 ? n : ''}</i>)}</span>
    </button>
  }
  return (
    <div className={styles.page}><div className={styles.table}>
      <div className={styles.bar}><button className={styles.ghost} onClick={() => setCfg(null)}>← Menu</button><b>⚪ Backgammon</b><button className={styles.ghost} onClick={() => { setS(bgInit()); setSel(null) }}>↻ New game</button></div>
      <div className={styles.status}><span>{win !== null ? `🏆 ${names[win]} wins! All 15 checkers are off the board.` : `${names[s.turn]}'s turn · ${!s.rolled ? 'roll the dice' : legal.length ? `moves left: ${s.dice.join(', ')}` : 'no moves left'}`}</span><span className={styles.score}>Off: ⚪ {s.off[0]} · ⚫ {s.off[1]}</span></div>
      <div className={styles.bg}>
        <div className={styles.bgHalf}>{[12, 13, 14, 15, 16, 17].map(i => point(i, true))}<div className={styles.barCol} onClick={() => click('bar')}>{Array.from({ length: s.bar[1] }, (_, k) => <i key={k} className={`${styles.chk} ${styles.bgB}`} />)}</div>{[18, 19, 20, 21, 22, 23].map(i => point(i, true))}</div>
        <div className={styles.bgHalf}>{[11, 10, 9, 8, 7, 6].map(i => point(i, false))}<div className={styles.barCol} onClick={() => click('bar')}>{Array.from({ length: s.bar[0] }, (_, k) => <i key={k} className={`${styles.chk} ${styles.bgW} ${s.turn === 0 && legal.some(m => m.from === 'bar') && !cpu ? styles.chkCan : ''}`} />)}</div>{[5, 4, 3, 2, 1, 0].map(i => point(i, false))}</div>
        {targets.some(m => m.to === 'off') && <button className={styles.offBtn} onClick={() => click('off')}>⬆️ Bear off</button>}
      </div>
      <div className={styles.diceRow}>{(s.shown || [1, 1]).map((v, k) => <Die key={k} v={v} />)}{!cpu && win === null && !s.rolled && <button className={styles.big} onClick={() => setS(bgRoll(s))}>🎲 Roll</button>}</div>
      <p className={styles.small2}>White moves counter-clockwise toward the bottom right. Land on a single enemy checker to send it to the middle bar! When all your checkers are home (the last six points), bear them off. Click a checker, then where to go.</p>
    </div></div>
  )
}

// ════════ Sea Battle ════════
export function SeaBattle({ game, back }) {
  const [cfg, setCfg] = useState(null)
  const [mine, setMine] = useState(null)
  const [theirs, setTheirs] = useState(null)
  const [turn, setTurn] = useState(0)
  const [msg, setMsg] = useState('Fire at the enemy waters! Find and sink all 5 ships.')
  const win = mine && (allSunk(theirs) ? 0 : allSunk(mine) ? 1 : null)
  useEffect(() => {
    if (!cfg || turn !== 1 || win !== null) return
    const t = setTimeout(() => { const i = seaAI(mine, cfg.level), r = fire(mine, i); setMine(r.B); setMsg(r.sank ? `💥 The computer sank your ${r.sank}!` : r.hit ? '🔥 The computer hit one of your ships!' : '💦 The computer missed.'); if (!r.hit) setTurn(0) }, 700)
    return () => clearTimeout(t)
  }, [turn, mine]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (win === 0) earn('board-win-sea-' + cfg.level, cfg.level === 'hard' ? 8 : 4) }, [win]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cfg) return <Setup game={game} back={back} cpuOnly onStart={(c) => { setCfg(c); setMine(placeFleet()); setTheirs(placeFleet()); setTurn(0) }} />
  const shoot = (i) => { if (turn !== 0 || win !== null || theirs.shots[i]) return; const r = fire(theirs, i); setTheirs(r.B); setMsg(r.sank ? `💥 You sank their ${r.sank}! Fire again!` : r.hit ? '🔥 HIT! Fire again!' : '💦 Miss.'); if (!r.hit) setTurn(1) }
  const grid = (B, enemy) => <div className={styles.sea}>{B.grid.map((g, i) => { const sh = B.shots[i], show = !enemy || win !== null; return <button key={i} className={`${styles.wave} ${show && g >= 0 ? styles.ship : ''} ${sh === 2 ? (sunk(B, g) ? styles.sunkC : styles.hitC) : sh === 1 ? styles.missC : ''}`} disabled={!enemy} onClick={() => shoot(i)}>{sh === 2 ? '🔥' : sh === 1 ? '•' : ''}</button> })}</div>
  return (
    <div className={styles.page}><div className={styles.table}>
      <div className={styles.bar}><button className={styles.ghost} onClick={() => setCfg(null)}>← Menu</button><b>🚢 Sea Battle</b><button className={styles.ghost} onClick={() => { setMine(placeFleet()); setTheirs(placeFleet()); setTurn(0); setMsg('New battle! Fire away.') }}>↻ New battle</button></div>
      <div className={styles.status}><span>{win === 0 ? '🏆 You sank the whole fleet! YOU WIN!' : win === 1 ? '😵 The computer sank all your ships…' : msg}</span></div>
      <div className={styles.seas}>
        <div><h3 className={styles.seaH}>🎯 Enemy waters {turn === 0 && win === null ? '(your turn)' : ''}</h3>{grid(theirs, true)}<p className={styles.small2}>Ships left: {FLEET.filter((_, k) => !sunk(theirs, k)).map(f => f.name).join(', ')}</p></div>
        <div><h3 className={styles.seaH}>🛟 Your fleet</h3>{grid(mine, false)}</div>
      </div>
    </div></div>
  )
}

// ════════ Code Breaker ════════
export function CodeBreaker({ back }) {
  const [code, setCode] = useState(() => newCode())
  const [rows, setRows] = useState([])
  const [cur, setCur] = useState([])
  const solved = rows.some(r => r.g.exact === 4), lost = !solved && rows.length >= 10
  useEffect(() => { if (solved) earn('board-win-code', 4) }, [solved])
  const peg = (c, k) => <i key={k} className={styles.peg} style={{ background: c === undefined ? '#5a4030' : PEGS[c] }} />
  return (
    <div className={styles.page}><div className={styles.table}>
      <div className={styles.bar}><button className={styles.ghost} onClick={back}>← All games</button><b>🔐 Code Breaker</b><button className={styles.ghost} onClick={() => { setCode(newCode()); setRows([]); setCur([]) }}>↻ New code</button></div>
      <div className={styles.status}><span>{solved ? `🎉 You cracked it in ${rows.length} tries!` : lost ? 'Out of tries! The code was:' : `Guess the secret 4-color code. ${10 - rows.length} tries left.`}</span>{(solved || lost) && <span className={styles.row}>{code.map(peg)}</span>}</div>
      <div className={styles.cb}>
        {rows.map((r, k) => <div key={k} className={styles.cbRow}><b>{k + 1}</b>{r.guess.map(peg)}<span className={styles.hints}>{Array.from({ length: r.g.exact }, (_, j) => <i key={'e' + j} className={styles.hintE} />)}{Array.from({ length: r.g.near }, (_, j) => <i key={'n' + j} className={styles.hintN} />)}</span></div>)}
        {!solved && !lost && <div className={`${styles.cbRow} ${styles.cbCur}`}><b>{rows.length + 1}</b>{[0, 1, 2, 3].map(k => <button key={k} className={styles.pegBtn} onClick={() => setCur(cur.slice(0, k))}>{peg(cur[k], k)}</button>)}</div>}
      </div>
      {!solved && !lost && <div className={styles.row}>{PEGS.map((c, k) => <button key={k} className={styles.pegPick} style={{ background: c }} disabled={cur.length >= 4} onClick={() => setCur([...cur, k])} />)}<button className={styles.big} disabled={cur.length < 4} onClick={() => { setRows([...rows, { guess: cur, g: grade(code, cur) }]); setCur([]) }}>✅ Check</button></div>}
      <p className={styles.small2}>⚫ black pin = right color in the right spot. ⚪ white pin = right color, wrong spot. Colors can repeat!</p>
    </div></div>
  )
}
