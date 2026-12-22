// ── Pixel Pets: pick the little buddy who follows you everywhere ──
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './PixelPets.module.css'
import { PIXEL_PETS, loadPixelPets, savePixelPets, petSprite, petPrice } from '../../hub/pixelPet.js'
import { loadWallet, spend } from '../../hub/coins.js'

function Bouncy({ id }) {
  const [f, setF] = useState(0)
  useEffect(() => { const iv = setInterval(() => setF(x => 1 - x), 380); return () => clearInterval(iv) }, [])
  return <img className={styles.sprite} src={petSprite(id, f)} alt="" />
}
const FILTERS = [
  ['all', '🐾 All', () => true],
  ['mine', '⭐ Mine', (id, P, s) => s.owned.includes(id)],
  ['coins', '🪙 Coins & presents', (id, P) => P.gift || P.finder],
  ['gbg', '🃏 Glow Bug Galaxy', (id, P) => P.gbg],
  ['fun', '✨ Sparkles, jokes & cheers', (id, P) => P.trail || P.jokes || P.cheer || P.tips || P.clock || id === 'frog'],
  ['legend', '🌟 Legendary', (id, P) => P.price >= 150],
]
export default function PixelPets() {
  const [s, setS] = useState(loadPixelPets), [coins, setCoins] = useState(() => loadWallet().balance), [msg, setMsg] = useState(''), [filter, setFilter] = useState('all')
  const put = (next) => { savePixelPets(next); setS(loadPixelPets()) }
  const adopt = (id) => {
    const price = petPrice(id)
    if (price > 0) { const w = spend(price); if (!w) { setMsg(`You need ${price} coins for ${PIXEL_PETS[id].name}. Play games to earn more!`); return } setCoins(w.balance) }
    put({ ...s, owned: [...new Set([...s.owned, id])], active: id, show: true }); setMsg(`🎉 You adopted ${PIXEL_PETS[id].name}! Move your mouse: they follow you everywhere.`)
  }
  const active = s.owned.includes(s.active) ? s.active : null
  return <div className={styles.page}>
    <header className={styles.head}>
      <h1>🐾 Pixel Pets</h1>
      <p>A little pixel buddy that follows your mouse around GameHub AND inside your games. Every pet helps in its own way!</p>
      <p className={styles.small}>🪙 You have {coins} coins</p>
      <label className={styles.toggle}><input type="checkbox" checked={s.show} onChange={(e) => put({ ...s, show: e.target.checked })} /> Show my pet</label>
      {msg && <p className={styles.msg}>{msg}</p>}
    </header>
    <p className={styles.small}>You have {s.owned.length} of {Object.keys(PIXEL_PETS).length} pets</p>
    <div className={styles.filters}>{FILTERS.map(([f, label]) => <button key={f} className={`${styles.btn} ${filter === f ? styles.fOn : ''}`} onClick={() => setFilter(f)}>{label}</button>)}</div>
    <div className={styles.grid}>{Object.entries(PIXEL_PETS).filter(([id, P]) => FILTERS.find(f => f[0] === filter)[2](id, P, s)).map(([id, P]) => { const own = s.owned.includes(id), on = active === id
      return <article key={id} className={`${styles.card} ${on ? styles.on : ''}`} style={{ '--c': P.color }}>
        <div className={styles.stage}><Bouncy id={id} /></div>
        <h2>{P.name}</h2><small className={styles.kind}>{P.kind}</small>
        <p className={styles.power}>✨ {P.power}</p>
        <div className={styles.tags}>{P.helps.map(h => <span key={h}>{h}</span>)}{P.move && P.move !== 'walk' && <span>{{ hop: '🐇 hops', fly: '🪽 flies', slow: '🐌 slow' }[P.move]}</span>}{P.price >= 150 && <span>🌟 legendary</span>}</div>
        {on ? <span className={styles.chosen}>⭐ Your buddy</span>
          : own ? <button className={styles.btn} onClick={() => { put({ ...s, active: id, show: true }); setMsg(`${P.name} is following you now!`) }}>Choose {P.name}</button>
          : <button className={styles.btn} onClick={() => adopt(id)}>Adopt for 🪙 {petPrice(id)}</button>}
      </article> })}</div>
    <Link className={styles.back} to="/">← Back to GameHub</Link>
  </div>
}
