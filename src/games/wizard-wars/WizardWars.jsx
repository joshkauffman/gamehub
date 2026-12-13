// ── Wizard Wars ────────────────────────────────────────────────────────
// Designed by a 6-year-old: you're a wizard in a fantasy world, and you
// fight monsters, evil wizards and giant bosses in real time by MIXING
// magic. Any two magics make a spell. Learn new magic, find every mix,
// pick a pet at the wizard school… and beat GRUKK, THE ORC GOD.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './WizardWars.module.css'
import { SAVE_KEY, ELEMENTS, ELEMENT_IDS, LANDS, TRAINING, BOSSES, PETS, UPGRADES, HATS, ROBES, ROBE_COST, SPECIALS, ALL_MIXES, makeSpell, describeSpell, mixKey, newSave } from './data.js'
import { createBattle } from './battle.js'
import { makeWizard, makePet } from './models.js'
import { audio, sfx, setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) return { ...newSave(), ...s, up: { ...newSave().up, ...s.up } } } catch { /* ignore */ } return newSave() }
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }
const learnedOf = (save) => UNLOCK_ALL ? ELEMENT_IDS : save.learned
const statsOf = (save) => ({ maxHp: 100 + 20 * save.up.hp, maxMana: 100 + 20 * save.up.mana, regen: 18 + 6 * save.up.regen, power: 1 + 0.15 * save.up.power, speed: 1 })
const landOpen = (save, i) => UNLOCK_ALL || i === 0 || save.beaten[LANDS[i - 1].id]
const petOpen = (save, id) => UNLOCK_ALL || Object.keys(save.beaten).length >= PETS[id].need
const E = (id) => ELEMENTS[id]

const INTRO = [
  ['🧙‍♂️ Headmaster Bramblebeard', 'Welcome to Mixwell Academy of Magic! Most wizards only use one kind of magic at a time. Boring!'],
  ['🧙‍♂️ Headmaster Bramblebeard', 'Here, we learn the SECRET: mix two magics together, and you get a brand-new spell. Fire and ice? STEAM! Fire and wind? A FIRE TORNADO!'],
  ['🧙‍♂️ Headmaster Bramblebeard', 'Now, the bad news. GRUKK, THE ORC GOD has woken up on Orc Mountain. His monsters are taking over all six lands.'],
  ['🧙‍♂️ Headmaster Bramblebeard', 'You are our newest student… and our only hope. No pressure! Pick a pet, learn your magic, and go save the world.'],
]
const ENDING = [
  ['⛰️ GRUKK, THE ORC GOD', 'GRUKK… IS… DEFEATED?! *CRASH* (The whole mountain shakes.)'],
  ['⛰️ GRUKK, THE ORC GOD', '…okay. OKAY. You win, little wizard. That was very good magic. …Can Grukk come to wizard school too?'],
  ['🧙‍♂️ Headmaster Bramblebeard', 'Hmm. Fine. But he sits at the back. And no smashing the desks.'],
  ['✨ THE END ✨', 'You saved all six lands! You also learned ⚙️ Metal and ⏳ Time magic. There are still more mixes to find…'],
]

export default function WizardWars() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [land, setLand] = useState(null)
  const [result, setResult] = useState(null)
  const [tab, setTab] = useState('map')
  const [muted, setMute] = useState(isMuted())
  const [runId, setRunId] = useState(0)
  const update = (f) => setSave(s => { const n = typeof f === 'function' ? f(s) : { ...s, ...f }; writeSave(n); return n })

  const go = (l) => { audio(); setLand(l); setRunId(n => n + 1); setScreen('battle') }
  const finish = (r) => {
    setResult(r)
    update(s => {
      const n = { ...s, gold: s.gold + r.gold + (r.win && land.boss ? 40 + LANDS.indexOf(land) * 20 : 0), beaten: { ...s.beaten } }
      if (r.win && land.boss) { n.beaten[land.id] = true; n.bossKills = (s.bossKills || 0) + 1; earn(`wizard-wars-${land.id}`, land.id === 'orc' ? 50 : 10) }
      return n
    })
    setScreen(r.win && land.id === 'orc' && !save.beaten.orc ? 'ending' : 'result')
  }

  if (screen === 'title') return (
    <div className={styles.page}>
      <div className={styles.stars} />
      <div className={styles.title}>
        <div className={styles.titleArt}>🧙‍♂️<span>⚡</span><span>🔥</span>🐉</div>
        <h1 className={styles.logo}>WIZARD WARS</h1>
        <p className={styles.tag}>Mix two magics. Make a brand-new spell. Beat the Orc God.</p>
        <button className={styles.bigBtn} onClick={() => { audio(); setScreen(save.seenIntro ? 'school' : 'intro') }}>{save.seenIntro ? 'Go to Wizard School' : 'Start'}</button>
        <Controls />
        {Object.keys(save.found).length > 0 && <p className={styles.small}>Spells found: {Object.keys(save.found).length}/{ALL_MIXES.length} · Lands saved: {Object.keys(save.beaten).length}/{LANDS.length}</p>}
        <Link className={styles.back} to="/">← Back to GameHub</Link>
      </div>
    </div>
  )
  if (screen === 'intro' || screen === 'ending') return <Story lines={screen === 'intro' ? INTRO : ENDING} onDone={() => { if (screen === 'intro') update({ seenIntro: true }); setScreen(screen === 'intro' ? 'school' : 'result') }} />
  if (screen === 'battle') return <Battle key={runId} land={land} save={save} update={update} onDone={finish} onQuit={() => setScreen('school')} />
  if (screen === 'result') return <Result r={result} land={land} onSchool={() => setScreen('school')} onAgain={() => go(land)} />
  return (
    <div className={styles.page}>
      <div className={styles.stars} />
      <div className={styles.school}>
        <header className={styles.schoolHead}>
          <h2>🏰 Mixwell Academy of Magic</h2>
          <span className={styles.gold}>🪙 {save.gold}</span>
          <button className={styles.iconBtn} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
          <button className={styles.iconBtn} onClick={() => setScreen('title')}>✕</button>
        </header>
        <nav className={styles.tabs}>
          {[['map', '🗺️ Adventure'], ['magic', '🔮 Your Magic'], ['book', '📖 Spell Book'], ['pet', '🐾 Pet'], ['shop', '🎩 Shop']].map(([id, label]) => <button key={id} className={tab === id ? styles.tabOn : styles.tab} onClick={() => { sfx.pick(); setTab(id) }}>{label}</button>)}
        </nav>
        <div className={styles.tabBody}>
          {tab === 'map' && <MapTab save={save} go={go} />}
          {tab === 'magic' && <MagicTab save={save} update={update} />}
          {tab === 'book' && <BookTab save={save} />}
          {tab === 'pet' && <PetTab save={save} update={update} />}
          {tab === 'shop' && <ShopTab save={save} update={update} />}
        </div>
      </div>
    </div>
  )
}

function Controls() {
  return (
    <div className={styles.controls}>
      <b>How to play</b>
      <span><kbd>W A S D</kbd> walk · <kbd>mouse</kbd> look around · <kbd>click</kbd> cast</span>
      <span><kbd>1</kbd>–<kbd>8</kbd> pick a magic. <b>Press two to MIX them!</b> (the same one twice = MEGA)</span>
      <span><kbd>SPACE</kbd> jump · <kbd>SHIFT</kbd> dodge · <kbd>right click</kbd> shield · <kbd>ESC</kbd> pause</span>
    </div>
  )
}

function Story({ lines, onDone }) {
  const [i, setI] = useState(0)
  const next = () => { sfx.pick(); if (i + 1 < lines.length) setI(i + 1); else onDone() }
  useEffect(() => { const k = (e) => { if (e.key === ' ' || e.key === 'Enter') next() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  return (
    <div className={styles.page} onClick={next}>
      <div className={styles.stars} />
      <div className={styles.story}>
        <div className={styles.storyWho}>{lines[i][0]}</div>
        <p>{lines[i][1]}</p>
        <small>(click to continue · {i + 1}/{lines.length})</small>
      </div>
    </div>
  )
}

// ── the wizard school tabs ──
function MapTab({ save, go }) {
  return (
    <div className={styles.lands}>
      {LANDS.map((l, i) => {
        const open = landOpen(save, i), done = save.beaten[l.id]
        return (
          <div key={l.id} className={`${styles.land} ${open ? '' : styles.locked}`} style={{ '--sky': '#' + l.sky.toString(16).padStart(6, '0'), '--gr': '#' + l.ground.toString(16).padStart(6, '0') }}>
            <div className={styles.landPic}>{open ? l.emoji : '🔒'}</div>
            <div className={styles.landInfo}>
              <b>{i + 1}. {l.name} {done && '✅'}</b>
              <small>{open ? l.story : 'Save the land before this one first!'}</small>
              {open && <span className={styles.landBoss}>Boss: {BOSSES[l.boss].name}</span>}
              {open && <span>Find: {l.reward.map(r => `${E(r).emoji} ${E(r).name}`).join(' + ')} magic</span>}
            </div>
            <button className={styles.btn} disabled={!open} onClick={() => go(l)}>{done ? 'Play again' : 'Go!'}</button>
          </div>
        )
      })}
      <div className={styles.land} style={{ '--sky': '#2a2240', '--gr': '#8a7aa8' }}>
        <div className={styles.landPic}>🎯</div>
        <div className={styles.landInfo}><b>Training Room</b><small>Practice dummies. Try out every mix! (They don't fight back. They're dummies.)</small></div>
        <button className={styles.btn} onClick={() => go(TRAINING)}>Practice</button>
      </div>
    </div>
  )
}

function MagicTab({ save, update }) {
  const learned = learnedOf(save), eq = save.equipped
  const [a, setA] = useState(eq[0]), [b, setB] = useState(eq[1] || eq[0])
  const toggle = (id) => update(s => { const has = s.equipped.includes(id); if (has && s.equipped.length <= 2) return s; const n = has ? s.equipped.filter(x => x !== id) : s.equipped.length >= 8 ? s.equipped : [...s.equipped, id]; return { ...s, equipped: n } })
  const sp = makeSpell(a, b), known = save.found[sp.key]
  return (
    <div className={styles.magic}>
      <p className={styles.small}>Pick up to <b>8 magics</b> to take into battle (keys 1–8). You know {learned.length} of {ELEMENT_IDS.length} magics. Beat bosses to learn more!</p>
      <div className={styles.elGrid}>
        {ELEMENT_IDS.map(id => { const have = learned.includes(id), on = eq.includes(id); return (
          <button key={id} className={`${styles.el} ${on ? styles.elOn : ''}`} disabled={!have} onClick={() => { sfx.pick(); toggle(id) }} style={{ '--c': '#' + E(id).color.toString(16).padStart(6, '0') }}>
            <span>{have ? E(id).emoji : '❔'}</span><small>{have ? E(id).name : '???'}</small>{on && <i>{eq.indexOf(id) + 1}</i>}
          </button>) })}
      </div>
      <div className={styles.lab}>
        <h3>🧪 Mixing Lab</h3>
        <div className={styles.labRow}>
          <select value={a} onChange={e => setA(e.target.value)}>{learned.map(id => <option key={id} value={id}>{E(id).emoji} {E(id).name}</option>)}</select>
          <b>+</b>
          <select value={b} onChange={e => setB(e.target.value)}>{learned.map(id => <option key={id} value={id}>{E(id).emoji} {E(id).name}</option>)}</select>
          <b>=</b>
          <div className={styles.labOut}><b>{known ? sp.name : '??? (cast it to find its name!)'}</b><small>{describeSpell(sp)} · {sp.dmg} damage · {sp.mana} mana</small></div>
        </div>
      </div>
    </div>
  )
}

function BookTab({ save }) {
  const found = Object.keys(save.found)
  const specialsFound = found.filter(k => SPECIALS[k]).length
  return (
    <div className={styles.book}>
      <p className={styles.small}>You've found <b>{found.length}</b> of {ALL_MIXES.length} mixes · special named spells: <b>{specialsFound}</b> of {Object.keys(SPECIALS).length}. Every new mix you cast in battle goes in here (and gives you 5 gold).</p>
      <div className={styles.bookGrid}>
        {ALL_MIXES.map(k => {
          const [a, b] = k.split('+'), got = save.found[k], sp = got ? makeSpell(a, b) : null
          return <div key={k} className={`${styles.page2} ${got ? '' : styles.unknown} ${SPECIALS[k] ? styles.special : ''}`} title={got ? describeSpell(sp) : '???'}><span>{E(a).emoji}{a === b ? E(a).emoji : E(b).emoji}</span><small>{got ? sp.name : SPECIALS[k] ? '★ ???' : '???'}</small></div>
        })}
      </div>
    </div>
  )
}

function PetTab({ save, update }) {
  return (
    <div className={styles.pets}>
      {Object.entries(PETS).map(([id, p]) => { const open = petOpen(save, id), on = save.pet === id; return (
        <div key={id} className={`${styles.petCard} ${on ? styles.petOn : ''} ${open ? '' : styles.locked}`}>
          <Preview kind="pet" pet={id} size={150} />
          <b>{p.emoji} {p.name}</b><small>{open ? p.desc : `Save ${p.need} lands to meet this pet!`}</small>
          <button className={styles.btn} disabled={!open || on} onClick={() => { sfx.pick(); update({ pet: id }) }}>{on ? 'Your pet ✓' : 'Choose'}</button>
        </div>) })}
    </div>
  )
}

function ShopTab({ save, update }) {
  const buy = (cost, f) => { const c = devPrice(cost); if (save.gold < c) { sfx.nomana(); return } sfx.coin(); update(s => ({ ...f(s), gold: s.gold - c })) }
  return (
    <div className={styles.shop}>
      <div className={styles.shopPreview}><Preview kind="wizard" look={save} size={220} /><small>This is you!</small></div>
      <div className={styles.shopLists}>
        <h3>📈 Get stronger</h3>
        <div className={styles.shopRow}>{Object.entries(UPGRADES).map(([id, u]) => { const lvl = save.up[id], max = lvl >= u.cost.length; return (
          <div key={id} className={styles.item}><span>{u.emoji}</span><b>{u.name}</b><small>{u.desc} · level {lvl}/{u.cost.length}</small><button className={styles.btn} disabled={max} onClick={() => buy(u.cost[lvl], s => ({ ...s, up: { ...s.up, [id]: lvl + 1 } }))}>{max ? 'MAX' : `🪙 ${devPrice(u.cost[lvl])}`}</button></div>) })}</div>
        <h3>🎩 Hats</h3>
        <div className={styles.shopRow}>{Object.entries(HATS).map(([id, h]) => { const own = UNLOCK_ALL || save.owned.includes(id), on = save.hat === id; return (
          <div key={id} className={`${styles.item} ${on ? styles.itemOn : ''}`}><b>{h.name}</b><button className={styles.btn} disabled={on} onClick={() => own ? update({ hat: id }) : buy(h.cost, s => ({ ...s, owned: [...s.owned, id], hat: id }))}>{on ? 'Wearing ✓' : own ? 'Wear' : `🪙 ${devPrice(h.cost)}`}</button></div>) })}</div>
        <h3>👘 Robes</h3>
        <div className={styles.shopRow}>{Object.entries(ROBES).map(([c, name]) => { const col = Number(c), own = UNLOCK_ALL || save.owned.includes(col), on = save.robe === col; return (
          <button key={c} className={`${styles.robe} ${on ? styles.itemOn : ''}`} style={{ background: '#' + col.toString(16).padStart(6, '0') }} onClick={() => own ? update({ robe: col }) : buy(ROBE_COST, s => ({ ...s, owned: [...s.owned, col], robe: col }))}><span>{name}</span><small>{on ? '✓' : own ? '' : `🪙 ${devPrice(ROBE_COST)}`}</small></button>) })}</div>
      </div>
    </div>
  )
}

// a little spinning 3D picture of your wizard (or a pet)
function Preview({ kind, look, pet, size }) {
  const ref = useRef(null)
  useEffect(() => {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio)); r.setSize(size, size); ref.current.appendChild(r.domElement)
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.3)); const d = new THREE.DirectionalLight(0xffffff, 1.2); d.position.set(3, 5, 4); scene.add(d)
    const m = kind === 'wizard' ? makeWizard({ robe: look.robe, hat: look.hat }) : makePet(pet)
    scene.add(m)
    if (kind === 'wizard') { cam.position.set(0, 2, 7); cam.lookAt(0, 1.4, 0) } else { cam.position.set(0, 0.6, 2.6); cam.lookAt(0, 0.1, 0) }
    let raf = 0, t = 0
    const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; m.rotation.y = Math.sin(t * 0.8) * 0.7; m.position.y = kind === 'pet' ? Math.sin(t * 2) * 0.05 : 0; m.userData.body?.children.forEach(c => { if (c.userData.wing) c.rotation.z = c.userData.wing * (0.4 + Math.sin(t * 14) * 0.4) }); r.render(scene, cam) }
    loop()
    const el = ref.current
    return () => { cancelAnimationFrame(raf); r.dispose(); r.forceContextLoss?.(); el?.removeChild(r.domElement) }
  }, [kind, look?.robe, look?.hat, pet, size])
  return <div ref={ref} style={{ width: size, height: size }} />
}

// ── a battle ──
function Battle({ land, save, update, onDone, onQuit }) {
  const mountRef = useRef(null), battleRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [banner, setBanner] = useState(null)
  const [toast, setToast] = useState(null)
  const [say, setSay] = useState(null)
  const [paused, setPaused] = useState(false)
  const [started, setStarted] = useState(false)
  const startedRef = useRef(false); startedRef.current = started
  const overRef = useRef(false)
  const training = land.id === 'training'
  const equipped = useMemo(() => save.equipped.filter(id => learnedOf(save).includes(id)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const timers = useRef({})
  const show = (setter, v, ms) => { const k = setter === setBanner ? 'b' : setter === setToast ? 't' : 's'; setter(v); clearTimeout(timers.current[k]); timers.current[k] = setTimeout(() => setter(null), ms) }
  useEffect(() => {
    const b = createBattle(mountRef.current, {
      land, training, stats: statsOf(save), equipped, pet: save.pet, look: { robe: save.robe, hat: save.hat }, found: Object.keys(save.found), debug: UNLOCK_ALL,
      onHud: setHud,
      onEvent: (ev) => {
        if (ev.type === 'lock') { if (!ev.locked && startedRef.current && !overRef.current) setPaused(true) }
        else if (ev.type === 'chest') show(setToast, { title: '💰 Treasure chest!', name: `${ev.n} of ${ev.of} found`, sub: 'Gold for the shop at school.' }, 2200)
        else if (ev.type === 'wave') show(setBanner, { big: `Wave ${ev.n}`, small: ev.n === 1 ? land.name : `of ${ev.of}` }, 2000)
        else if (ev.type === 'bossComing') show(setBanner, { big: '⚠️ Something BIG is coming…', small: '' }, 1600)
        else if (ev.type === 'boss') show(setBanner, { big: ev.name, small: 'BOSS FIGHT!', boss: true }, 2800)
        else if (ev.type === 'bossDown') show(setBanner, { big: 'BOSS DEFEATED!', small: ev.name, win: true }, 2600)
        else if (ev.type === 'discover') { update(s => ({ ...s, found: { ...s.found, [ev.spell.key]: Date.now() }, gold: s.gold + 5 })); show(setToast, { title: ev.spell.special ? '★ NEW SPECIAL SPELL! ★' : '✨ New spell found!', name: ev.spell.name, sub: `${E(ev.spell.a).emoji} + ${E(ev.spell.b).emoji} · +5 gold` }, 2600) }
        else if (ev.type === 'mixed') { /* the HUD shows it */ }
        else if (ev.type === 'say') show(setSay, ev, 4200)
        else if (ev.type === 'book') { update(s => s.learned.includes(ev.el) ? { ...s, gold: s.gold + 20 } : { ...s, learned: [...s.learned, ev.el], equipped: s.equipped.length < 8 ? [...s.equipped, ev.el] : s.equipped }); show(setToast, { title: '📖 A SPELL BOOK!', name: `You learned ${E(ev.el).emoji} ${E(ev.el).name} magic!`, sub: 'Try mixing it with everything.' }, 3000) }
        else if (ev.type === 'win') overRef.current = true, onDone({ win: true, gold: ev.gold, kills: ev.kills, learned: ev.learned })
        else if (ev.type === 'lose') overRef.current = true, onDone({ win: false, gold: ev.gold, kills: ev.kills })
      },
    })
    battleRef.current = b
    const esc = (e) => { if (e.key === 'Escape') setPaused(p => !p) }
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); b.destroy() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { battleRef.current?.setPaused(paused || !started) }, [paused, started])
  const h = hud
  return (
    <div className={styles.page}>
      <div ref={mountRef} className={styles.mount} />
      {h && <>
        <div className={styles.bars}>
          <div className={styles.bar}><i style={{ width: `${h.hp / h.maxHp * 100}%`, background: h.hp < h.maxHp * 0.3 ? '#ff3a3a' : '#ff5a7a' }} /><span>💖 {Math.ceil(h.hp)}/{h.maxHp}</span></div>
          <div className={styles.bar}><i style={{ width: `${h.mana / h.maxMana * 100}%`, background: '#5a8aff' }} /><span>🔮 {Math.floor(h.mana)}/{h.maxMana}</span></div>
          <div className={styles.goldHud}>🪙 {h.gold} {!h.dash && <small>(dodge recharging)</small>}</div>
        </div>
        <div className={styles.topMid}>
          {h.boss ? <div className={styles.bossBar}><b>{h.boss.name}</b><div><i style={{ width: `${h.boss.hp / h.boss.max * 100}%` }} /></div></div>
            : training ? <div className={styles.waveTag}>🎯 Training Room — try every mix!</div>
            : <div className={styles.waveTag}>{h.bossDone ? '📖 Grab the spell book!' : '☠️ Find the boss lair — follow the red beam of light'}<small>💰 chests {h.chests}/{h.chestsOf} · {h.book ? `📖 hidden spell book: ${E(h.bookEl).emoji} ${E(h.bookEl).name} (look for the glowing beam)` : '📖 spell book found ✓'}</small></div>}
        </div>
        <div className={styles.spellBar}>
          <div className={styles.current} style={{ '--c': '#' + h.spell.color.toString(16).padStart(6, '0') }}>
            {h.pending ? <><b>{E(h.pending).emoji} + ❔</b><small>Press another magic to mix! (or wait for MEGA {E(h.pending).name})</small></>
              : <><b>{E(h.spell.a).emoji} + {E(h.spell.b).emoji} = {h.spell.name}</b><small>{describeSpell(h.spell)} · {h.spell.mana} mana</small></>}
          </div>
          <div className={styles.slots}>
            {equipped.map((id, i) => <button key={id} className={`${styles.slot} ${h.pending === id ? styles.slotPending : ''} ${!h.pending && (h.spell.a === id || h.spell.b === id) ? styles.slotOn : ''}`} style={{ '--c': '#' + E(id).color.toString(16).padStart(6, '0') }} onMouseDown={(e) => { e.stopPropagation(); battleRef.current?.choose(id) }}><span>{E(id).emoji}</span><i>{i + 1}</i></button>)}
          </div>
        </div>
        <button className={styles.pauseBtn} onClick={() => setPaused(true)}>⏸</button>
        {!training && <Minimap m={h.map} />}
        <div className={styles.cross} style={{ '--c': '#' + h.spell.color.toString(16).padStart(6, '0') }} />
        {h.hurt && <div className={styles.hurt} />}
        {h.shield && <div className={styles.shieldFx} />}
      </>}
      {!started && (
        <div className={styles.pause} onClick={() => { setStarted(true); battleRef.current?.lock() }}><div className={styles.pauseBox}>
          <h2>{land.emoji} {land.name}</h2>
          <p className={styles.tag}>{training ? 'Practice your mixes on the dummies!' : land.story}</p>
          {!training && <p className={styles.small}>Explore the land. Beat monster camps, open treasure chests, find the hidden spell book… then find the <b>boss lair</b> (the red beam of light) and save the day!</p>}
          <Controls />
          <button className={styles.bigBtn}>Click to start!</button>
        </div></div>
      )}
      {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''} ${banner.win ? styles.bannerWin : ''}`}><b>{banner.big}</b><span>{banner.small}</span></div>}
      {toast && <div className={styles.toast}><small>{toast.title}</small><b>{toast.name}</b><span>{toast.sub}</span></div>}
      {say && <div className={styles.say}><b>{say.who}</b>{say.text}</div>}
      {paused && (
        <div className={styles.pause}><div className={styles.pauseBox}>
          <h2>⏸ Paused</h2>
          <Controls />
          <button className={styles.bigBtn} onClick={() => { setPaused(false); battleRef.current?.lock() }}>Keep going</button>
          <button className={styles.btn} onClick={onQuit}>Back to school {training ? '' : '(you keep your gold)'}</button>
        </div></div>
      )}
    </div>
  )
}

// a little map of the land (north is up)
function Minimap({ m }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current; if (!c || !m) return
    const x = c.getContext('2d'), S = c.width, k = (S / 2 - 6) / m.r, P = (wx, wz) => [S / 2 + wx * k, S / 2 + wz * k]
    x.clearRect(0, 0, S, S)
    x.fillStyle = 'rgba(10,6,24,0.7)'; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.fill(); x.strokeStyle = '#b8a8ff'; x.lineWidth = 2; x.stroke()
    for (const [ex, ez] of m.c) { const [a, b] = P(ex, ez); x.fillStyle = '#ffd23a'; x.fillRect(a - 3, b - 3, 6, 6) }
    if (m.b) { const [a, b] = P(...m.b); x.fillStyle = '#7ad8ff'; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '10px sans-serif'; x.fillText('📖', a - 6, b - 6) }
    for (const [ex, ez, t] of m.e) { const [a, b] = P(ex, ez); x.fillStyle = t === 2 ? '#ff2a2a' : t === 1 ? '#ff6a4a' : '#c86a5a'; x.beginPath(); x.arc(a, b, t === 2 ? 6 : 2.5, 0, 7); x.fill() }
    if (m.lair) { const [a, b] = P(...m.lair); x.font = '16px sans-serif'; x.fillText('☠️', a - 9, b + 6) }
    const [pa, pb] = P(m.px, m.pz), f = -m.yaw
    x.save(); x.translate(pa, pb); x.rotate(f); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -8); x.lineTo(5, 6); x.lineTo(0, 3); x.lineTo(-5, 6); x.closePath(); x.fill(); x.restore()
  })
  return <canvas ref={ref} width={170} height={170} className={styles.minimap} />
}

function Result({ r, land, onSchool, onAgain }) {
  useEffect(() => { if (r?.win) sfx.win() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (!r) return null
  return (
    <div className={styles.page}>
      <div className={styles.stars} />
      <div className={styles.title}>
        <div className={styles.titleArt}>{r.win ? '🏆' : '😵'}</div>
        <h1 className={styles.logo} style={{ fontSize: 'clamp(40px, 7vw, 80px)' }}>{r.win ? 'VICTORY!' : 'You fainted!'}</h1>
        <p className={styles.tag}>{r.win ? `${land.name} is saved!` : 'The monsters won this time. The school nurse patched you up. Try a different mix?'}</p>
        <p className={styles.small}>🪙 {r.gold} gold collected{r.win && land.boss ? ` + ${40 + LANDS.indexOf(land) * 20} victory bonus` : ''} · 💥 {r.kills} monsters beaten</p>
        {r.learned?.length > 0 && <p className={styles.tag}>New magic: {r.learned.map(el => `${E(el).emoji} ${E(el).name}`).join(' + ')}!</p>}
        <div className={styles.row}><button className={styles.bigBtn} onClick={onSchool}>Back to school</button><button className={styles.btn} onClick={onAgain}>{r.win ? 'Play it again' : 'Try again'}</button></div>
      </div>
    </div>
  )
}
