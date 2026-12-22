// ── Card Designer ── invent your own little-monster card for Glow Bug Galaxy:
// pick its picture, name, attack, health and special power. Stronger cards
// cost more glow. Then it's REALLY in the game: 2 copies go in your collection.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { randomSpec, randomName, monsterUrl } from '../monster-builder/parts.js'
import { CUSTOM_KEY } from '../glow-bug-galaxy/data.js'
import { earn } from '../../hub/coins.js'
import styles from './CardDesigner.module.css'

// what each power does in battle, and how much it's worth (stronger = costs more)
const POWERS = [
  { id: 'none', icon: '🙂', name: 'No power', text: 'Just a good little monster.', v: 0 },
  { id: 'fly', icon: '🪽', name: 'Flying', kw: { fly: 1 }, text: 'Flies over monsters and bonks the wizard!', v: 3 },
  { id: 'shell', icon: '🛡️', name: 'Shell', kw: { shell: 1 }, text: 'Takes 1 less damage from every hit.', v: 2 },
  { id: 'thorns', icon: '🌵', name: 'Spikes', kw: { thorns: 2 }, text: 'Whoever hits it gets hurt for 2.', v: 2 },
  { id: 'dodge', icon: '🌀', name: 'Dodge', kw: { dodge: 1 }, text: 'Dodges the first hit.', v: 1.5 },
  { id: 'regen', icon: '💗', name: 'Healing body', kw: { regen: 1 }, text: 'Heals 1 every turn.', v: 1.5 },
  { id: 'twice', icon: '✌️', name: 'Double attack', kw: { twice: 1 }, text: 'Attacks TWICE!', v: 'atk' },
  { id: 'heal', icon: '💚', name: 'Healer', play: { heal: 4 }, text: 'Arrives: heals your wizard 4.', v: 2 },
  { id: 'burn', icon: '🔥', name: 'Fire', play: { burn: 2 }, text: 'Arrives: the other wizard BURNS for 2 turns.', v: 2 },
  { id: 'poison', icon: '🤢', name: 'Stinky', play: { poison: 2 }, text: 'Arrives: the other wizard feels sick for 2 turns.', v: 2 },
  { id: 'freeze', icon: '🧊', name: 'Freeze', play: { freeze: 1 }, text: 'Arrives: freezes the monster in front.', v: 3 },
  { id: 'slip', icon: '🍌', name: 'Banana', play: { slip: 1 }, text: 'Arrives: the monster in front slips and misses.', v: 1.5 },
  { id: 'zap', icon: '⚡', name: 'Zap', play: { zap: 2 }, text: 'Arrives: zaps the monster in front for 2.', v: 2 },
  { id: 'zapAll', icon: '🎆', name: 'Fireworks', play: { zapAll: 1 }, text: 'Arrives: 1 damage to EVERY enemy monster.', v: 3 },
  { id: 'boost', icon: '📣', name: 'Cheerleader', play: { boost: 1 }, text: 'Arrives: your other monsters get +1 ⚔️.', v: 2 },
  { id: 'draw', icon: '🃏', name: 'Card finder', play: { draw: 1 }, text: 'Arrives: draw a card.', v: 1.5 },
  { id: 'mana', icon: '✨', name: 'Glow giver', play: { mana: 1 }, text: 'Arrives: +1 glow this turn.', v: 1.5 },
  { id: 'weaken', icon: '🔍', name: 'Shrinker', play: { weaken: 2 }, text: 'Arrives: the monster in front gets -2 ⚔️.', v: 1.5 },
  { id: 'glowup', icon: '🌟', name: 'Glow up', play: { glowup: 1 }, text: 'Arrives: +1 glow every turn for the rest of the battle!', v: 4 },
]
const byId = Object.fromEntries(POWERS.map(p => [p.id, p]))
export const costFor = (atk, hp, power) => { const p = byId[power], v = p.v === 'atk' ? atk * 1.6 : p.v; return Math.max(0, Math.min(6, Math.round((atk * 1.6 + hp + v - 3) / 3.2))) }

function Preview({ name, spec, atk, hp, power, cost }) {
  const p = byId[power]
  return <div className={styles.card}>
    <span className={styles.cost}>{cost}</span>
    <img className={styles.art} src={monsterUrl(spec)} alt="" />
    <b>{name || '???'}</b>
    <span className={styles.stats}><i>⚔️{atk}</i><i>❤️{hp}</i></span>
    <small>{p.icon} {p.text}</small>
    <span className={styles.badge}>⭐ Made by you</span>
  </div>
}
export default function CardDesigner() {
  const monsters = load('monster-builder-v1', [])
  const [spec, setSpec] = useState(() => monsters[0]?.spec || randomSpec()), [name, setName] = useState(() => monsters[0]?.name || randomName())
  const [atk, setAtk] = useState(2), [hp, setHp] = useState(3), [power, setPower] = useState('none')
  const [cards, setCards] = useState(() => load(CUSTOM_KEY, [])), [msg, setMsg] = useState(''), [editing, setEditing] = useState(null)
  const cost = costFor(atk, hp, power)
  const save = () => {
    if (!editing && cards.length >= 12) { setMsg('You can have 12 cards you designed. Delete one to make room!'); return }
    const p = byId[power], id = editing || 'custom_' + Date.now().toString(36)
    const card = { id, name: name.trim() || 'My monster', cost, atk, hp, kw: p.kw, play: p.play, text: p.text, spec, power }
    const next = [card, ...cards.filter(c => c.id !== id)]; setCards(next); store(CUSTOM_KEY, next); setEditing(id)
    setMsg(`${card.name} is in Glow Bug Galaxy now! Look for it in your 🃏 Deck menu.`); earn('card-designer-first', 10)
  }
  const open = (c) => { setSpec(c.spec); setName(c.name); setAtk(c.atk); setHp(c.hp); setPower(c.power || 'none'); setEditing(c.id); setMsg(''); window.scrollTo(0, 0) }
  const Stepper = ({ label, v, set, min, max }) => <div className={styles.stepper}><span>{label}</span><button className={kit.btn} disabled={v <= min} onClick={() => set(v - 1)}>−</button><b>{v}</b><button className={kit.btn} disabled={v >= max} onClick={() => set(v + 1)}>+</button></div>
  return <Page title="🃏 Card Designer" about="Invent your own little-monster card for Glow Bug Galaxy. Stronger cards cost more glow to play. When you save it, it's REALLY in the game!" theme={{ '--bg': '#0a2040', '--accent': '#3ad8d8' }}>
    <div className={styles.work}>
      <div className={styles.left}>
        <Preview name={name} spec={spec} atk={atk} hp={hp} power={power} cost={cost} />
        <p className={kit.small}>It costs <b>{cost}</b> glow to play. {cost >= 5 ? 'Super strong! Only play it late in a battle.' : cost <= 1 ? 'Cheap and quick!' : ''}</p>
        <div className={kit.row}><button className={kit.big} onClick={save}>💾 {editing ? 'Save changes' : 'Put it in the game!'}</button>{editing && <button className={kit.btn} onClick={() => { setEditing(null); setMsg(''); setSpec(randomSpec()); setName(randomName()) }}>➕ New card</button>}</div>
        {msg && <p className={kit.msg}>{msg}</p>}
      </div>
      <div className={`${kit.panel} ${styles.right}`}>
        <h2 className={kit.h2}>1. The picture</h2>
        <div className={styles.pics}>
          {monsters.map(m => <button key={m.id} className={`${styles.pic} ${JSON.stringify(m.spec) === JSON.stringify(spec) ? styles.picOn : ''}`} onClick={() => { setSpec(m.spec); setName(m.name) }} title={m.name}><img src={monsterUrl(m.spec)} alt={m.name} /></button>)}
          <button className={styles.pic} onClick={() => setSpec(randomSpec())} title="A surprise monster">🎲</button>
        </div>
        <p className={kit.small}>{monsters.length ? 'These are your monsters from the ' : 'Make your own monster pictures in the '}<Link to="/monster-builder" className={styles.link}>🧌 Monster Builder</Link>{monsters.length ? '.' : ', or press 🎲 for a surprise.'}</p>
        <h2 className={kit.h2}>2. The name</h2>
        <div className={kit.row}><input className={kit.input} value={name} maxLength={16} onChange={(e) => setName(e.target.value)} aria-label="Card name" /><button className={kit.btn} onClick={() => setName(randomName())}>🎲</button></div>
        <h2 className={kit.h2}>3. How strong?</h2>
        <div className={kit.row}><Stepper label="⚔️ Attack" v={atk} set={setAtk} min={0} max={8} /><Stepper label="❤️ Health" v={hp} set={setHp} min={1} max={10} /></div>
        <h2 className={kit.h2}>4. Special power</h2>
        <div className={styles.powers}>{POWERS.map(p => <button key={p.id} className={`${styles.power} ${power === p.id ? styles.powerOn : ''}`} onClick={() => setPower(p.id)}><span>{p.icon}</span><b>{p.name}</b><small>{p.text}</small></button>)}</div>
      </div>
    </div>
    {cards.length > 0 && <div className={`${kit.panel} ${styles.mine}`}>
      <h2 className={kit.h2}>⭐ Cards you designed ({cards.length} of 12)</h2>
      <div className={kit.row}>{cards.map(c => <div key={c.id} className={styles.mineCard}>
        <button className={styles.plain} onClick={() => open(c)}><Preview name={c.name} spec={c.spec} atk={c.atk} hp={c.hp} power={c.power || 'none'} cost={c.cost} /></button>
        <button className={kit.btn} onClick={() => { const next = cards.filter(x => x.id !== c.id); setCards(next); store(CUSTOM_KEY, next); if (editing === c.id) setEditing(null) }}>🗑️ Delete</button>
      </div>)}</div>
      <p className={kit.small}>Play them in <Link to="/glow-bug-galaxy" className={styles.link}>Glow Bug Galaxy</Link>: open the 🃏 Deck menu (Tab) and add them to your deck.</p>
    </div>}
  </Page>
}
