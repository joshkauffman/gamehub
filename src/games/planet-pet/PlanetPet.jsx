// ── Planet Pet ──
// A tiny planet with a FACE is your pet! Feed it meteors, grow trees and
// volcanoes on it, give it moons and rings, tickle it, clean up space junk,
// and watch tiny aliens build a civilization on it. Spin it in space, or land
// and walk on it as an astronaut. Look after it and it grows into a STAR.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './PlanetPet.module.css'
import * as SIM from './sim.js'
import { createWorld } from './world.js'
import { sfx, setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const SAVE = 'planet-pet-v1'
const loadPlanet = () => { try { const p = JSON.parse(localStorage.getItem(pkey(SAVE))); return p && p.v ? p : null } catch { return null } }
const storePlanet = (p) => { try { const { events, ...rest } = p; localStorage.setItem(pkey(SAVE), JSON.stringify(rest)) } catch { /* no storage */ } }
const hatcheryPets = () => { try { return JSON.parse(localStorage.getItem('pet-hatchery-v1'))?.pets || [] } catch { return [] } }
const NAMES = ['Pip', 'Bloop', 'Zorbo', 'Mimi', 'Gloop', 'Twinkle', 'Rocky', 'Squish', 'Nova', 'Bubbles']

export default function PlanetPet() {
  const [planet, setPlanet] = useState(loadPlanet)
  const [muted, setMute] = useState(isMuted())
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {!planet ? <Hatch onHatch={(name) => { const p = SIM.newPlanet(name); if (UNLOCK_ALL) p.dust = 5000; storePlanet(p); setPlanet(p) }} />
        : <Game key={planet.born} start={planet} onNew={(p) => { storePlanet(p); setPlanet(p) }} />}
    </div>
  )
}

function Hatch({ onHatch, star }) {
  const [name, setName] = useState(NAMES[Math.floor(Math.random() * NAMES.length)])
  return (
    <div className={styles.menu}>
      <div className={styles.bigPlanet}><span>😊</span></div>
      <div className={styles.logo}>PLANET <span>PET</span></div>
      <p className={styles.tag}>{star ? 'Your old planet is a STAR now and will be your new planet\'s sun! Time for a brand-new baby planet.' : 'A tiny baby planet floated into your telescope and it has a FACE! Feed it, grow trees and volcanoes on it, give it moons, keep it happy, and tiny aliens will build a whole civilization on it. Look after it and one day it will become a STAR!'}</p>
      <label className={styles.nameRow}>Name your planet: <input value={name} maxLength={14} onChange={e => setName(e.target.value)} /></label>
      <button className={styles.big} onClick={() => onHatch(name.trim() || 'Pip')}>🪐 Hello, {name.trim() || 'Pip'}!</button>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

const TABS = [['feed', '🍽️ Feed'], ['grow', '🌳 Grow'], ['sky', '🌕 Sky'], ['aliens', '👽 Aliens'], ['visit', '🪐 Visit'], ['walk', '🧑‍🚀 Walk']]
const WHY = { dust: 'Not enough stardust ✨', stage: 'Your planet needs to grow bigger first!', face: "Not on my FACE! 😆 Put it somewhere else.", full: 'Your planet is full!', moons: 'Grow bigger to hold more moons!', max: 'You already have the most!', wait: 'Wait a moment…', trade: 'Get this one by trading!' }

function Game({ start, onNew }) {
  const wrap = useRef(null)
  const P = useRef(start)
  const W = useRef(null)
  const [hud, setHud] = useState(null)
  const [tab, setTab] = useState('feed')
  const [tool, setToolS] = useState('hand')
  const [toast, setToast] = useState(null)
  const [nb, setNb] = useState(null)
  const [mode, setModeS] = useState('space')
  const [near, setNear] = useState(null)
  const [hatch, setHatch] = useState(false)
  const pets = useRef(hatcheryPets())
  const say = (txt, bad) => { const id = Math.random(); setToast({ txt, bad, id }); setTimeout(() => setToast(t => (t?.id === id ? null : t)), 2600) }
  const setTool = (t) => { setToolS(t); W.current?.setTool(t) }
  const setMode = (m) => { setModeS(m); W.current?.setMode(m); if (m === 'walk') setTool('hand') }
  useEffect(() => {
    const p = P.current
    const away = SIM.catchUp(p, Date.now(), { hatcheryPets: pets.current })
    if (away > 0) setTimeout(() => say(`While you were away, ${p.name} made ${away} ✨ stardust!`), 600)
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const w = createWorld(cv, {
      getPlanet: () => P.current, hatcheryPets: pets.current,
      onResult: (kind, res) => { if (!res?.ok && res?.why) { say(WHY[res.why] || 'Nope!', true); sfx.nope() } },
      onSelect: (what) => { if (what === 'neighbor') { setTab('visit'); setNb(P.current.visitor?.nb || null) } },
    })
    W.current = w
    let raf = 0, last = performance.now(), hudT = 0, saveT = 0, alive = true
    const frame = (now) => {
      if (!alive) return
      raf = requestAnimationFrame(frame)
      let dt = (now - last) / 1000; last = now
      if (!(dt >= 0)) dt = 0
      dt = Math.min(dt, 0.1)
      const p = P.current
      SIM.tick(p, dt, Math.random, { hatcheryPets: pets.current })
      p.last = Date.now()
      for (const e of SIM.takeEvents(p)) {
        w.event(e)
        if (sfx[e.type]) sfx[e.type]()
        if (e.type === 'grow') { earn(`planetpet-${SIM.STAGES[e.stage].id}`, e.stage === 1 ? 10 : 20) }
        if (e.type === 'readyStar') sfx.grow()
        if (e.type === 'star') earn('planetpet-star', 50)
      }
      w.render(dt)
      hudT -= dt
      if (hudT <= 0) { hudT = 0.2; setHud(snap(p)); setNear(w.nearby()) }
      saveT -= dt
      if (saveT <= 0) { saveT = 3; storePlanet(p) }
    }
    raf = requestAnimationFrame(frame)
    const save = () => storePlanet(P.current)
    window.addEventListener('beforeunload', save)
    if (import.meta.env?.DEV) window.__pp = { P, SIM, w }
    return () => { alive = false; cancelAnimationFrame(raf); save(); window.removeEventListener('beforeunload', save); w.dispose(); cv.remove() }
  }, [])
  useEffect(() => { W.current?.setNeighbor(tab === 'visit' ? nb : null) }, [tab, nb])
  const act = (fn) => { const r = fn(P.current); if (!r?.ok && r?.why) { say(WHY[r.why] || 'Nope!', true); sfx.nope() } setHud(snap(P.current)); return r }
  if (!hud) return <div className={styles.play} ref={wrap} />
  const p = P.current
  const st = hud.stage
  const nextXp = SIM.STAGES[st + 1]?.xp
  return (
    <div className={styles.play} ref={wrap}>
      <div className={styles.top}>
        <div className={styles.name}>{hud.isStar ? '🌟' : '🪐'} {p.name} <small>{SIM.STAGES[st].name} · {SIM.TYPES[hud.type].name} type{p.stars ? ` · ⭐×${p.stars}` : ''}</small></div>
        {!hud.isStar && nextXp && <div className={styles.xp}><i style={{ width: `${Math.min(100, ((hud.xp - SIM.STAGES[st].xp) / (nextXp - SIM.STAGES[st].xp)) * 100)}%` }} /><span>growing into a {SIM.STAGES[st + 1].name}…</span></div>}
      </div>
      <div className={styles.stats}>
        <Bar label="🍽️ Food" v={hud.food} />
        <Bar label="😄 Fun" v={hud.fun} />
        <Bar label="🧼 Clean" v={hud.clean} />
        <div className={styles.dust}>✨ {Math.floor(hud.dust)} stardust</div>
        <div className={styles.mood}>{{ happy: '😄 So happy!', ok: '🙂 Doing okay', sad: '😢 Feeling sad…', hungry: '😋 HUNGRY!', yucky: '🤢 Yucky! Clean me!', bored: '😑 Bored… tickle me!', scared: '😱 SCARED!', star: '🌟 SHINING!' }[hud.mood]}</div>
        {hud.towns > 0 && <div className={styles.civ}>{SIM.AGES[hud.age].emoji} {SIM.AGES[hud.age].name}<br /><small>{Math.round(hud.pop)} aliens in {hud.towns} town{hud.towns > 1 ? 's' : ''}</small></div>}
      </div>
      <div className={styles.log}>{hud.msgs.map((m, i) => <div key={m.t + ':' + i} className={m.kind === 'good' ? styles.good : m.kind === 'bad' ? styles.bad : ''}>{m.txt}</div>)}</div>
      {hud.danger && <div className={styles.danger}>{hud.danger === 'asteroids' ? '☄️ ASTEROID STORM! Click the asteroids!' : `🕳️ BLACK HOLE! Click it to push it away! (${hud.holeHp})`}</div>}
      {hud.visitor && hud.visitor !== 'trader' && <div className={styles.visitor}>{hud.visitor === 'pet' ? '🥚 A Pet Hatchery pet is visiting. Spin your planet and click them! ❗' : '🧑‍🚀 Humans landed! Spin your planet, find the rocket and click it! ❗'}</div>}
      {hud.visitor === 'trader' && tab !== 'visit' && <button className={styles.visitor} onClick={() => { setTab('visit'); setNb(p.visitor.nb) }}>🪐 A planet floated by. Click to TRADE!</button>}
      {near && <div className={styles.near}>{near}</div>}
      {toast && <div key={toast.id} className={`${styles.toast} ${toast.bad ? styles.bad : ''}`}>{toast.txt}</div>}
      {hud.readyStar && !hud.isStar && <button className={styles.starBtn} onClick={() => { act(SIM.becomeStar); sfx.star() }}>🌟 {p.name} is ready! BECOME A STAR! 🌟</button>}
      {hud.isStar && <button className={styles.starBtn} onClick={() => setHatch(true)}>🥚 Your star is shining! Start a NEW baby planet that orbits it →</button>}
      {tool !== 'hand' && <div className={styles.toolTip}>👆 Click on your planet to {tool === 'town' ? 'land the alien UFO' : `plant ${SIM.FEATURES[tool.slice(6)].emoji}`} <button onClick={() => setTool('hand')}>Done</button></div>}
      <div className={styles.dock}>
        <div className={styles.tabs}>{TABS.map(([id, label]) => <button key={id} className={tab === id ? styles.on : ''} onClick={() => { setTab(id); setTool('hand'); if (id === 'walk') setMode('walk'); else if (mode === 'walk') setMode('space') }}>{label}</button>)}</div>
        <div className={styles.panel}>
          {tab === 'feed' && Object.entries(SIM.FOODS).map(([k, F]) => {
            const cd = hud.cds[k] || 0
            const owned = k === 'stardust' && p.pantry.stardust > 0
            return <button key={k} className={styles.item} disabled={cd > 0 || hud.isStar} onClick={() => act(q => SIM.feed(q, k))}><b>{F.emoji}</b>{F.name}<small>{cd > 0 ? `${Math.ceil(cd)}s` : owned ? `${p.pantry.stardust} in pantry` : F.cost ? `${F.cost} ✨` : 'free'}</small></button>
          })}
          {tab === 'feed' && <span className={styles.hint}>Click the planet to TICKLE it! Click floating junk to clean it up.</span>}
          {tab === 'grow' && <>
            {Object.entries(SIM.FEATURES).filter(([, F]) => F.stage < 9).map(([k, F]) => {
              const locked = st < F.stage && !UNLOCK_ALL
              return <button key={k} className={`${styles.item} ${tool === 'plant:' + k ? styles.sel : ''}`} disabled={locked || hud.isStar} onClick={() => setTool('plant:' + k)}><b>{locked ? '🔒' : F.emoji}</b>{F.name}<small>{locked ? `${SIM.STAGES[F.stage].name}` : `${F.cost} ✨`}</small></button>
            })}
            {SIM.specials(p).map(([k, n]) => <button key={k} className={`${styles.item} ${styles.special} ${tool === 'plant:' + k ? styles.sel : ''}`} onClick={() => setTool('plant:' + k)}><b>{SIM.FEATURES[k].emoji}</b>{SIM.FEATURES[k].name}<small>×{n} from trading</small></button>)}
          </>}
          {tab === 'sky' && <>
            {Object.entries(SIM.SKY).map(([k, S]) => <button key={k} className={styles.item} disabled={hud.isStar} onClick={() => act(q => SIM.buySky(q, k))}><b>{S.emoji}</b>{S.name}<small>{S.cost} ✨ · {k === 'moon' ? `${p.moons.length}/${SIM.STAGES[st].moons}` : k === 'rings' ? `${p.rings}/3` : p.sun ? 'got it!' : ''}</small></button>)}
            <span className={styles.hint}>{p.moons.some(m => m.bunnies) ? `🐰 ${p.moons.reduce((a, m) => a + m.bunnies, 0)} moon bunnies live on your moons!` : 'Moon bunnies like to hop onto moons…'} {p.animals.whales ? `🐋×${p.animals.whales}` : ''} {p.animals.cats ? `🐱×${p.animals.cats}` : ''}</span>
          </>}
          {tab === 'aliens' && <>
            <button className={`${styles.item} ${tool === 'town' ? styles.sel : ''}`} disabled={(st < 1 && !UNLOCK_ALL) || hud.isStar} onClick={() => setTool('town')}><b>{st < 1 && !UNLOCK_ALL ? '🔒' : '🛸'}</b>Invite aliens<small>{st < 1 && !UNLOCK_ALL ? 'Kid Planet' : `${SIM.townCost(p)} ✨ · ${hud.towns}/${2 + st * 2} towns`}</small></button>
            <div className={styles.ages}>{SIM.AGES.map((a, i) => <span key={i} className={hud.towns && i <= hud.age ? styles.gotAge : ''}>{a.emoji}<small>{a.name.replace(' Aliens', '')}{i > 0 ? ` (${a.pop})` : ''}</small></span>)}</div>
            <span className={styles.hint}>Aliens grow their towns when your planet is happy and fed. More trees and oceans = more aliens! Space-Age aliens fly rockets and bring you presents.</span>
          </>}
          {tab === 'visit' && <Visit p={p} nb={nb} setNb={setNb} act={act} />}
          {tab === 'walk' && <span className={styles.hint}><kbd>W</kbd><kbd>S</kbd> walk · <kbd>A</kbd><kbd>D</kbd> turn · <kbd>Space</kbd> big low-gravity jump · grab the ✨ sparkles · walk on the face to tickle it! <button className={styles.ghost} onClick={() => { setTab('feed'); setMode('space') }}>🚀 Back to space</button></span>}
        </div>
      </div>
      <Link to="/" className={styles.home}>← GameHub</Link>
      {hatch && <div className={styles.over}><Hatch star onHatch={(name) => onNew(SIM.babyFromStar(P.current, name))} /></div>}
    </div>
  )
}

function Visit({ p, nb, setNb, act }) {
  const N = SIM.NEIGHBORS.find(x => x.id === nb)
  if (!N) return (
    <>
      {SIM.NEIGHBORS.map(n => <button key={n.id} className={styles.item} onClick={() => setNb(n.id)}><b className={styles.nbFace} style={{ background: n.color }}>{n.face}</b>{n.name}<small>fly over</small></button>)}
      <span className={styles.hint}>Visit other planets to TRADE for special things you can't buy!</span>
    </>
  )
  const label = (o) => {
    const give = o.give === 'dust' ? `${o.n} ✨` : o.give === 'feat' ? `1 ${SIM.FEATURES[o.what].emoji} ${SIM.FEATURES[o.what].name}` : `${o.n} 🗑️ junk you cleaned`
    const get = o.get === 'feat' ? (() => { const k = o.give === 'feat' ? o.what2 : o.what; return `${SIM.FEATURES[k].emoji} ${SIM.FEATURES[k].name}` })() : o.get === 'dust' ? `${o.n2 ?? o.n} ✨` : o.get === 'food' ? `${o.n2} ✨ Stardust Soups` : { bunnies: '🐰 2 moon bunnies', whales: '🐋 2 star whales', cats: '🐱 2 comet cats' }[o.what2]
    return [give, get]
  }
  return (
    <>
      <div className={styles.nbSays}><b className={styles.nbFace} style={{ background: N.color }}>{N.face}</b><span><b>{N.name}:</b> "{N.says}"</span></div>
      {N.offers.map((o, i) => { const [give, get] = label(o); const ok = SIM.canTrade(p, o); return <button key={i} className={styles.trade} disabled={!ok} onClick={() => { const r = act(q => SIM.trade(q, N.id, i)); if (r?.ok) sfx.trade() }}>Give <b>{give}</b> → get <b>{get}</b></button> })}
      <button className={styles.ghost} onClick={() => setNb(null)}>← other planets</button>
    </>
  )
}

function Bar({ label, v }) { return <div className={styles.bar}><span>{label}</span><div><i style={{ width: `${v}%`, background: v < 25 ? '#ff5a5a' : v < 50 ? '#ffd23f' : '#5ad88a' }} /></div></div> }

function snap(p) {
  return {
    stage: SIM.stageOf(p), xp: p.xp, type: SIM.typeOf(p), mood: SIM.mood(p), food: p.food, fun: p.fun, clean: p.clean, dust: p.dust,
    towns: p.towns.length, pop: p.pop, age: p.age, msgs: p.msgs.slice(-4), cds: { ...p.cds }, danger: p.danger?.kind, holeHp: p.danger?.hp,
    visitor: p.visitor && !p.visitor.greeted ? p.visitor.kind : null, readyStar: !!p.readyStar, isStar: !!p.isStar,
  }
}
