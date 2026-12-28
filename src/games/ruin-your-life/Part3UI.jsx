// ── Ruin Your Life, Part 3: playing online with friends ──
import { useState } from 'react'
import styles from './RuinYourLife.module.css'
import { CROPS, RECIPES, fishInfo } from './data.js'
import { Modal } from './Part2UI.jsx'

export const EMOTE_LIST = [['wave', '👋', '7'], ['dance', '💃', '8'], ['laugh', '😂', '9'], ['thumbs', '👍', '6'], ['heart', '❤️', '0']]

// what you can trade: money, parts, and things in your bag
export function tradeables(save) {
  const out = [{ kind: 'money', id: 'money', name: 'Money', emoji: '💵', have: save.money }, { kind: 'parts', id: 'parts', name: 'Machine parts', emoji: '🔩', have: save.parts }]
  for (const [id, n] of Object.entries(save.bag.fish)) if (n > 0) { const f = fishInfo(id); out.push({ kind: 'fish', id, name: f.name, emoji: f.emoji, have: n }) }
  for (const [id, n] of Object.entries(save.bag.crops)) if (n > 0) out.push({ kind: 'crops', id, name: CROPS[id].name, emoji: CROPS[id].emoji, have: n })
  for (const [id, n] of Object.entries(save.bag.meals)) if (n > 0) out.push({ kind: 'meals', id, name: RECIPES[id].name, emoji: RECIPES[id].emoji, have: n })
  return out
}
export const itemText = (it) => (it.kind === 'money' ? `$${it.n}` : `${it.n} × ${it.emoji} ${it.name}`)
// the things anyone could ask for in a trade
const WANTABLE = [{ kind: 'money', id: 'money', name: 'Money', emoji: '💵' }, { kind: 'parts', id: 'parts', name: 'Machine parts', emoji: '🔩' },
  ...Object.entries(CROPS).map(([id, C]) => ({ kind: 'crops', id, name: C.name, emoji: C.emoji })), ...Object.entries(RECIPES).map(([id, R]) => ({ kind: 'meals', id, name: R.name, emoji: R.emoji }))]

// the 🌐 Online tab on your phone
export function OnlineTab({ net, save, myStats, onHost, onJoin, onLeave, onGift, onTrade, onPhoto }) {
  const [code, setCode] = useState('')
  const [view, setView] = useState('players')
  const peers = [...net.peers.entries()].filter(([, p]) => p.st)
  if (net.role === 'solo') return (
    <div className={styles.list}>
      <p className={styles.muted}>Play Glow City with friends! One person hosts and gets a room code. Everyone else types it in. You'll see each other walking and driving around, and you can wave, dance, trade, compare scores and share photos.</p>
      <button className={styles.bigBtn} onClick={onHost}>🌐 Host a room</button>
      <form className={styles.row} onSubmit={(e) => { e.preventDefault(); if (code.length === 4) onJoin(code) }}><input id="room-code" className={styles.input} value={code} maxLength={4} placeholder="ROOM CODE" onChange={e => setCode(e.target.value.toUpperCase())} /><button disabled={code.length < 4}>Join</button></form>
      <h3>📸 Your photos</h3>
      <Photos net={net} onPhoto={onPhoto} />
    </div>
  )
  return (
    <div className={styles.list}>
      <div className={styles.row}>{net.role === 'host' ? <span>Room code: <b className={styles.code}>{net.code || '…'}</b></span> : <span>In a room ({net.code})</span>}<span className={styles.muted}>{peers.length ? `${peers.length} friend${peers.length > 1 ? 's' : ''} here` : 'Waiting for friends to join…'}</span><button className={styles.ghostBtn} onClick={onLeave}>Leave room</button></div>
      <div className={styles.tabs}>{[['players', '👥 Players'], ['board', '🏆 Leaderboard'], ['photos', '📸 Photos']].map(([k, l]) => <button key={k} className={view === k ? styles.on : ''} onClick={() => setView(k)}>{l}</button>)}</div>
      {view === 'players' && (peers.length ? peers.map(([id, p]) => <div key={id} className={styles.line}><span className={styles.big2}>🧑</span><div><b>{p.st.name}</b><small>{p.st.region === 'city' ? p.st.car ? 'driving around' : 'walking around' : p.st.region === 'under' ? 'down in the caves' : 'in the old house'}{p.st.ghost ? ' (as a ghost 👻)' : ''}</small></div>
        <button onClick={() => onGift(id, { kind: 'money', id: 'money', n: 20 })} disabled={save.money < 20}>Give $20</button><button onClick={() => onTrade(id)}>🔁 Trade</button></div>) : <p className={styles.muted}>Nobody else is here yet. Tell your friends the room code!</p>)}
      {view === 'board' && <Board net={net} me={{ name: save.name + ' (you)', ...myStats }} />}
      {view === 'photos' && <Photos net={net} onPhoto={onPhoto} />}
    </div>
  )
}
function Board({ net, me }) {
  const rows = [me, ...[...net.peers.values()].filter(p => p.stats).map(p => ({ name: p.st?.name || 'Friend', ...p.stats }))]
  const cols = [['money', '💰 Money', (v) => `$${(v || 0).toLocaleString()}`, 'high'], ['ruin', '📉 Ruined', (v) => `${v || 0}%`, 'high'], ['jobs', '💼 Jobs', (v) => v || 0, 'high'], ['street', '🏁 Street race', (v) => (v ? `${v}s` : '–'), 'low'], ['forest', '🌲 Forest Run', (v) => (v ? `${v}s` : '–'), 'low'], ['ghosts', '👻 Ghosted', (v) => v || 0, 'high']]
  const best = Object.fromEntries(cols.map(([k, , , dir]) => { const vals = rows.map(r => r[k]).filter(v => v); return [k, vals.length ? (dir === 'low' ? Math.min(...vals) : Math.max(...vals)) : null] }))
  return (
    <div className={styles.boardWrap}><table className={styles.board}><thead><tr><th>Player</th>{cols.map(([k, l]) => <th key={k}>{l}</th>)}</tr></thead>
      <tbody>{rows.sort((a, b) => (b.money || 0) - (a.money || 0)).map((r, i) => <tr key={i}><td>{r.name}</td>{cols.map(([k, , f]) => <td key={k} className={best[k] != null && r[k] === best[k] ? styles.top : ''}>{f(r[k])}{best[k] != null && r[k] === best[k] && rows.length > 1 ? ' 👑' : ''}</td>)}</tr>)}</tbody></table></div>
  )
}
function Photos({ net, onPhoto }) {
  return <>
    <button onClick={onPhoto}>📸 Take a photo (or press O while playing)</button>
    {net.photos.length ? <div className={styles.photos}>{net.photos.slice().reverse().map((p, i) => <figure key={i}><img src={p.img} alt={`Photo by ${p.by}`} /><figcaption>by {p.by}</figcaption></figure>)}</div> : <p className={styles.muted}>No photos yet. Photos you take are shared with everyone in your room.</p>}
  </>
}

// making a trade offer
export function TradeMaker({ save, toName, onSend, onClose }) {
  const mine = tradeables(save)
  const [give, setGive] = useState(mine[0]?.id + '|' + mine[0]?.kind), [gn, setGn] = useState(10)
  const [want, setWant] = useState('crops|carrot'), [wn, setWn] = useState(1)
  const g = mine.find(x => x.id + '|' + x.kind === give), [wk, wid] = want.split('|'), w = WANTABLE.find(x => x.kind === wk && x.id === wid)
  return (
    <Modal title={`🔁 Trade with ${toName}`} onClose={onClose}>
      <div className={styles.row}><b>You give:</b><input type="number" id="give-n" className={styles.num} min={1} max={g?.have || 1} value={gn} onChange={e => setGn(Math.max(1, Math.min(g?.have || 1, +e.target.value || 1)))} />
        <select id="give-what" className={styles.input} value={give} onChange={e => setGive(e.target.value)}>{mine.map(x => <option key={x.kind + x.id} value={x.id + '|' + x.kind}>{x.emoji} {x.name} (you have {x.have})</option>)}</select></div>
      <div className={styles.row}><b>You get:</b><input type="number" id="want-n" className={styles.num} min={0} value={wn} onChange={e => setWn(Math.max(0, +e.target.value || 0))} />
        <select id="want-what" className={styles.input} value={want} onChange={e => setWant(e.target.value)}>{WANTABLE.map(x => <option key={x.kind + x.id} value={x.kind + '|' + x.id}>{x.emoji} {x.name}</option>)}</select></div>
      <p className={styles.muted}>Set "You get" to 0 to just give it as a present. {toName} has to say yes.</p>
      <button className={styles.bigBtn} disabled={!g || gn > g.have} onClick={() => onSend({ kind: g.kind, id: g.id, n: gn, name: g.name, emoji: g.emoji }, wn > 0 ? { kind: w.kind, id: w.id, n: wn, name: w.name, emoji: w.emoji } : null)}>Send the offer</button>
    </Modal>
  )
}
// someone wants to trade with you
export function TradeOffer({ offer, onAnswer }) {
  return (
    <Modal title={`🔁 ${offer.fromName} wants to trade`} onClose={() => onAnswer(false)}>
      <p className={styles.quote}>{offer.fromName} gives you <b>{itemText(offer.give)}</b>{offer.want ? <> for your <b>{itemText(offer.want)}</b></> : ' as a present!'}</p>
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => onAnswer(true)}>✅ Deal</button><button onClick={() => onAnswer(false)}>No thanks</button></div>
    </Modal>
  )
}
