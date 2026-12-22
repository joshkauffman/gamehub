// ── Monster Builder ── mix heads, bodies, legs, wings and colours to make a
// creature, give it a name, and get its own trading card. Save it to your
// collection (Card Designer can turn it into a real Glow Bug Galaxy card!).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { PARTS, COLORS, randomSpec, randomName, monsterUrl, monsterStats } from './parts.js'
import { earn } from '../../hub/coins.js'
import styles from './MonsterBuilder.module.css'

export const MONSTERS_KEY = 'monster-builder-v1'
export const loadMonsters = () => load(MONSTERS_KEY, [])
const TABS = [['body', '🫧 Body'], ['eyes', '👀 Eyes'], ['mouth', '👄 Mouth'], ['legs', '🦵 Legs'], ['extra', '✨ Extras'], ['pattern', '🎨 Pattern'], ['color', '🖍️ Colours']]
const POWERS = ['Can burp a rainbow', 'Is afraid of socks', 'Eats only pancakes', 'Can sneeze glitter', 'Sings opera at night', 'Turns invisible when tickled', 'Collects shiny rocks', 'Can talk to ducks', 'Bounces when it laughs', 'Hates Mondays', 'Is secretly a very good dancer', 'Glows when happy']

export function MonsterCard({ m, small }) {
  const st = monsterStats(m.spec)
  return <div className={`${styles.card} ${small ? styles.cardSmall : ''}`} style={{ '--c': m.spec.color, '--a': m.spec.accent }}>
    <b className={styles.cardName}>{m.name || '???'}</b>
    <img className={styles.cardArt} src={monsterUrl(m.spec)} alt="" />
    {!small && <><div className={styles.cardStats}><span>💪 {st.power}</span><span>💨 {st.speed}</span><span>🤪 {st.silly}</span></div><i className={styles.cardPower}>{m.power}</i></>}
  </div>
}
export default function MonsterBuilder() {
  const [spec, setSpec] = useState(() => randomSpec()), [name, setName] = useState(() => randomName()), [power, setPower] = useState(() => POWERS[Math.floor(Math.random() * POWERS.length)])
  const [tab, setTab] = useState('body'), [list, setList] = useState(loadMonsters), [msg, setMsg] = useState(''), [editing, setEditing] = useState(null)
  const set = (k, v) => setSpec(s => ({ ...s, [k]: v }))
  const save = () => {
    const m = { id: editing || 'm' + Date.now().toString(36), name: name.trim() || randomName(), spec, power, at: Date.now() }
    const next = [m, ...list.filter(x => x.id !== m.id)].slice(0, 60); setList(next); store(MONSTERS_KEY, next); setEditing(m.id)
    setMsg(`${m.name} joined your collection!`); earn('monster-builder-first', 10); if (next.length >= 10) earn('monster-builder-ten', 20)
  }
  const fresh = () => { setSpec(randomSpec()); setName(randomName()); setPower(POWERS[Math.floor(Math.random() * POWERS.length)]); setEditing(null); setMsg('') }
  return <Page title="🧌 Monster Builder" about="Mix and match parts to build your very own monster. Give it a name, then save it to your collection!" theme={{ '--bg': '#2a3a2a', '--accent': '#a7f070' }}>
    <div className={styles.work}>
      <div className={styles.left}>
        <MonsterCard m={{ name, spec, power }} />
        <div className={kit.row}><input className={kit.input} value={name} maxLength={16} onChange={(e) => setName(e.target.value)} aria-label="Monster name" /><button className={kit.btn} onClick={() => setName(randomName())}>🎲</button></div>
        <div className={kit.row}><span className={kit.small}>Secret power: {power}</span><button className={kit.btn} onClick={() => setPower(POWERS[Math.floor(Math.random() * POWERS.length)])}>🎲</button></div>
        <div className={kit.row}><button className={kit.big} onClick={save}>💾 {editing ? 'Save changes' : 'Save monster'}</button><button className={kit.btn} onClick={fresh}>🎲 Surprise monster</button></div>
        {msg && <p className={kit.msg}>{msg}</p>}
      </div>
      <div className={`${kit.panel} ${styles.right}`}>
        <div className={kit.row}>{TABS.map(([k, label]) => <button key={k} className={`${kit.btn} ${tab === k ? kit.on : ''}`} onClick={() => setTab(k)}>{label}</button>)}</div>
        {tab === 'color' ? <>
          <h2 className={kit.h2}>Main colour</h2><div className={styles.swatches}>{COLORS.map(c => <button key={c} className={`${styles.swatch} ${spec.color === c ? styles.swOn : ''}`} style={{ background: c }} onClick={() => set('color', c)} aria-label="main colour" />)}</div>
          <h2 className={kit.h2}>Second colour</h2><div className={styles.swatches}>{COLORS.map(c => <button key={c} className={`${styles.swatch} ${spec.accent === c ? styles.swOn : ''}`} style={{ background: c }} onClick={() => set('accent', c)} aria-label="second colour" />)}</div>
        </> : <div className={styles.options}>{Object.entries(PARTS[tab]).map(([k, label]) => <button key={k} className={`${styles.option} ${spec[tab] === k ? styles.optOn : ''}`} onClick={() => set(tab, k)}>
          <img src={monsterUrl({ ...spec, [tab]: k })} alt="" /><small>{label}</small></button>)}</div>}
      </div>
    </div>
    {list.length > 0 && <div className={`${kit.panel} ${styles.shelf}`}>
      <h2 className={kit.h2}>🗂️ My monster collection ({list.length})</h2>
      <div className={styles.collection}>{list.map(m => <div key={m.id} className={styles.mine}>
        <button className={styles.plain} onClick={() => { setSpec(m.spec); setName(m.name); setPower(m.power); setEditing(m.id); setMsg(''); window.scrollTo(0, 0) }}><MonsterCard m={m} small /></button>
        <button className={kit.btn} aria-label={'Delete ' + m.name} onClick={() => { const next = list.filter(x => x.id !== m.id); setList(next); store(MONSTERS_KEY, next) }}>🗑️</button>
      </div>)}</div>
      <p className={kit.small}>Want to battle with them? Turn one into a card in the <Link to="/card-designer" className={styles.link}>🃏 Card Designer</Link>!</p>
    </div>}
  </Page>
}
