// ── Pet Hatchery ── warm an egg until it hatches into a random pixel pet,
// then feed it, play with it, bathe it and put it to bed. It grows from a
// baby into a kid into a grown-up, and HOW you look after it changes what it
// grows into (lots of play = wings, lots of food = horns, baths = a crown, naps = a top hat).
import { useEffect, useState } from 'react'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { randomSpec, randomName, monsterUrl } from '../monster-builder/parts.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { earn } from '../../hub/coins.js'
import styles from './PetHatchery.module.css'

const KEY = 'pet-hatchery-v1'
const EGGS = [['#ff8fc8', '#fff0f8'], ['#73eff7', '#e8ffff'], ['#a7f070', '#f0ffe0'], ['#ffcd75', '#fff8e0'], ['#8a6ad8', '#f0e8ff']]
const STATS = [['hunger', '🍎', 'Full'], ['fun', '🎾', 'Fun'], ['clean', '🛁', 'Clean'], ['energy', '😴', 'Energy']]
const FOODS = [['🍎', 'an apple'], ['🍪', 'a cookie'], ['🍕', 'pizza'], ['🐛', 'a bug'], ['🥦', 'broccoli']]
const GROW = [0, 20, 60] // growth points to reach baby, kid, grown-up
const STAGES = ['Baby', 'Kid', 'Grown-up']
const EXTRA_FOR = { hunger: 'horns', fun: 'wings', clean: 'crown', energy: 'hat' }
const blank = () => ({ pets: [], eggs: 1, egg: null, active: null })
const now = () => Date.now()
// pets get hungry, bored, dirty and sleepy over time (but never sicker than "a bit sad")
function decay(p) { const mins = Math.min(600, (now() - (p.last || now())) / 60000); const n = { ...p, stats: { ...p.stats }, last: now() }; for (const [k] of STATS) n.stats[k] = Math.max(10, n.stats[k] - mins * 0.6); return n }
const stageOf = (p) => (p.growth >= GROW[2] ? 2 : p.growth >= GROW[1] ? 1 : 0)
function look(p) { const st = stageOf(p); if (st < 2) return p.spec; const fav = Object.entries(p.care).sort((a, b) => b[1] - a[1])[0][0]; return { ...p.spec, extra: EXTRA_FOR[fav] } }
const mood = (p) => { const m = Math.min(...STATS.map(([k]) => p.stats[k])); return m > 60 ? ['😄', 'Super happy!'] : m > 35 ? ['🙂', 'Pretty good'] : p.stats.energy <= m ? ['🥱', 'Sleepy…'] : p.stats.hunger <= m ? ['😋', 'Hungry!'] : p.stats.fun <= m ? ['😐', 'Bored…'] : ['😖', 'Stinky!'] }

export default function PetHatchery() {
  const [S, setS] = useState(() => { const s = { ...blank(), ...load(KEY, {}) }; s.pets = s.pets.map(decay); return s })
  const [fx, setFx] = useState(null), [msg, setMsg] = useState(''), [naming, setNaming] = useState(null)
  const put = (s) => { setS(s); store(KEY, s) }
  useEffect(() => { const iv = setInterval(() => setS(s => ({ ...s, pets: s.pets.map(decay) })), 60000); return () => clearInterval(iv) }, [])
  const pet = S.pets.find(p => p.id === S.active)
  const pop = (emoji) => { setFx({ emoji, k: Math.random() }); setTimeout(() => setFx(null), 900) }
  // eggs
  const pickEgg = (i) => { if (S.eggs <= 0 && !UNLOCK_ALL) return; put({ ...S, egg: { color: i, warm: 0 }, eggs: Math.max(0, S.eggs - 1) }) }
  const warm = () => {
    const e = { ...S.egg, warm: S.egg.warm + 1 }
    if (e.warm < 10) { put({ ...S, egg: e }); return }
    const p = { id: 'p' + now().toString(36), name: randomName(), spec: { ...randomSpec(), color: EGGS[S.egg.color][0] }, growth: 0, care: { hunger: 0, fun: 0, clean: 0, energy: 0 }, stats: { hunger: 70, fun: 70, clean: 90, energy: 80 }, last: now(), born: now() }
    put({ ...S, egg: null, pets: [...S.pets, p], active: p.id }); setNaming(p.name); setMsg('CRACK! 🐣 Your egg hatched!'); earn('pet-hatchery-first', 10)
  }
  // looking after your pet
  const care = (k, emoji, line) => {
    if (!pet) return
    const before = stageOf(pet), p = { ...pet, stats: { ...pet.stats }, care: { ...pet.care } }
    const helped = p.stats[k] < 95
    p.stats[k] = Math.min(100, p.stats[k] + 30)
    if (k === 'fun') p.stats.energy = Math.max(10, p.stats.energy - 8) // playing is tiring!
    if (k === 'hunger') p.stats.clean = Math.max(10, p.stats.clean - 5) // and eating is messy
    if (helped) { p.growth += 2; p.care[k]++ }
    const after = stageOf(p)
    let eggs = S.eggs
    if (after > before) { eggs++; setMsg(after === 2 ? `🎉 ${p.name} is all GROWN UP! And look what it grew… You got a new egg!` : `🎉 ${p.name} grew into a kid! You got a new egg!`); if (after === 2) earn('pet-hatchery-grown', 25) }
    else setMsg(helped ? line : `${p.name} doesn't need that right now!`)
    pop(emoji)
    put({ ...S, eggs, pets: S.pets.map(x => x.id === p.id ? p : x) })
  }
  const rename = (name) => put({ ...S, pets: S.pets.map(x => x.id === pet.id ? { ...x, name } : x) })
  return <Page title="🥚 Pet Hatchery" about="Warm an egg until it hatches, then look after your pet so it grows up. How you look after it changes what it grows into!" theme={{ '--bg': '#3a2a1a', '--accent': '#ffcd75' }}>
    {S.pets.length > 0 && <div className={styles.nursery}>{S.pets.map(p => { const [face] = mood(p); return <button key={p.id} className={`${styles.cot} ${p.id === S.active ? styles.cotOn : ''}`} onClick={() => { put({ ...S, active: p.id, egg: S.egg }); setMsg(''); setNaming(null) }}>
      <img src={monsterUrl(look(p), stageOf(p))} alt="" /><small>{p.name} {face}</small></button> })}
      {(S.eggs > 0 || UNLOCK_ALL) && !S.egg && S.pets.length < 8 && <button className={styles.cot} onClick={() => put({ ...S, active: null })}><span className={styles.eggIcon}>🥚</span><small>New egg!</small></button>}
    </div>}
    {S.egg ? <div className={`${kit.panel} ${styles.room}`}>
      <p>Tap the egg to keep it warm! ({S.egg.warm} of 10)</p>
      <button className={`${styles.egg} ${S.egg.warm > 6 ? styles.wobble : ''}`} onClick={warm} style={{ '--e1': EGGS[S.egg.color][0], '--e2': EGGS[S.egg.color][1] }} aria-label="Warm the egg">{S.egg.warm > 3 && <i className={styles.crack} />}{S.egg.warm > 7 && <i className={styles.crack2} />}</button>
      <div className={styles.warmBar}><i style={{ width: S.egg.warm * 10 + '%' }} /></div>
    </div> : !pet ? <div className={`${kit.panel} ${styles.room}`}>
      {S.eggs > 0 || UNLOCK_ALL ? <><p>Pick an egg! Who knows what's inside…</p><div className={kit.row}>{EGGS.map((e, i) => <button key={i} className={styles.eggPick} style={{ '--e1': e[0], '--e2': e[1] }} onClick={() => pickEgg(i)} aria-label="Pick this egg" />)}</div></>
        : <p>No eggs right now. Look after your pets: every time one grows up, you get a new egg!</p>}
    </div> : <div className={`${kit.panel} ${styles.room}`}>
      <div className={styles.petBox}>
        <img className={`${styles.pet} ${stageOf(pet) === 0 ? styles.baby : ''}`} src={monsterUrl(look(pet), stageOf(pet))} alt={pet.name} />
        {fx && <span key={fx.k} className={styles.fx}>{fx.emoji}</span>}
        {pet.stats.energy < 25 && <span className={styles.zzz}>💤</span>}
      </div>
      <div className={kit.row}>{naming != null ? <><input className={kit.input} value={pet.name} maxLength={14} onChange={(e) => rename(e.target.value)} aria-label="Pet name" autoFocus /><button className={kit.btn} onClick={() => setNaming(null)}>✔ That's its name</button></>
        : <><b className={styles.name}>{pet.name}</b><button className={kit.btn} onClick={() => setNaming(pet.name)}>✏️</button></>}</div>
      <p className={kit.small}>{STAGES[stageOf(pet)]} · {mood(pet).join(' ')}</p>
      <div className={styles.grow}><span>🌱</span><div className={styles.growBar}><i style={{ width: Math.min(100, pet.growth / GROW[2] * 100) + '%' }} /><b style={{ left: GROW[1] / GROW[2] * 100 + '%' }} /></div><span>🌳</span></div>
      <div className={styles.stats}>{STATS.map(([k, ic, label]) => <div key={k} className={styles.stat}><span>{ic} {label}</span><div className={styles.bar}><i style={{ width: pet.stats[k] + '%', background: pet.stats[k] > 50 ? '#a7f070' : pet.stats[k] > 25 ? '#ffcd75' : '#ff5a5a' }} /></div></div>)}</div>
      <div className={kit.row}>{FOODS.map(([f, what]) => <button key={f} className={styles.act} onClick={() => care('hunger', f, `${pet.name} ate ${what}. Yum!`)}>{f}</button>)}</div>
      <div className={kit.row}>
        <button className={kit.big} onClick={() => care('fun', '🎾', `${pet.name} chased the ball! Wheee!`)}>🎾 Play</button>
        <button className={kit.big} onClick={() => care('clean', '🫧', `Scrub scrub! ${pet.name} is sparkly clean.`)}>🛁 Bath</button>
        <button className={kit.big} onClick={() => care('energy', '💤', `${pet.name} had a nice nap. Zzz…`)}>😴 Nap</button>
      </div>
      {stageOf(pet) < 2 && <p className={kit.small}>💡 What you do the most changes what {pet.name} grows: 🎾 play → wings, 🍎 food → horns, 🛁 baths → a crown, 😴 naps → a top hat.</p>}
    </div>}
    {msg && <p className={kit.msg}>{msg}</p>}
  </Page>
}
