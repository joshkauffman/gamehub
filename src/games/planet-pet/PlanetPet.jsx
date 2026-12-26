// ── My Pocket Planet ── (folder still called planet-pet; save key kept)
// You land on a tiny bare planet as an astronaut. Mine trees, rocks and
// shiny ore into your backpack, then spend it on glowing pads to unlock
// little new places one by one, and to get better pickaxes and backpacks.
// Fill the whole planet! (Third person.)
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './PlanetPet.module.css'
import * as MINE from './mine.js'
import { createWorld } from './explore.js'
import { sfx, setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'

const SAVE = 'planet-pet-v2'
const loadGame = () => { try { const g = JSON.parse(localStorage.getItem(pkey(SAVE))); return g && g.v === 2 ? MINE.ensure(g) : null } catch { return null } }
// robots are remade when you come back, so they aren't saved
const storeGame = (g) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(g, (k, v) => (k === '_bots' ? undefined : v))) } catch { /* no storage */ } }
const NAMES = ['Pip', 'Bloop', 'Zorbo', 'Mimi', 'Gloop', 'Twinkle', 'Rocky', 'Squish', 'Nova', 'Bubbles']

export default function PlanetPet() {
  const [game, setGame] = useState(loadGame)
  const [muted, setMute] = useState(isMuted())
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {!game ? <Start onGo={(name) => { const g = MINE.newGame(name); storeGame(g); setGame(g) }} />
        : <Play key={game.seed} start={game} onNew={() => { localStorage.removeItem(pkey(SAVE)); setGame(null) }} />}
    </div>
  )
}

function Start({ onGo }) {
  const [name, setName] = useState(NAMES[Math.floor(Math.random() * NAMES.length)])
  return (
    <div className={styles.menu}>
      <div className={styles.bigPlanet}><span>🧑‍🚀</span></div>
      <div className={styles.logo}>MY POCKET <span>PLANET</span></div>
      <p className={styles.tag}>Your rocket landed on a tiny, bare planet, small enough to fit in your pocket, with just one little meadow on it. Mine trees, rocks and shiny ore, fill up your backpack, and spend it to unlock new little places one at a time: woods, quarries, frosty hills, crystal caves, golden dunes, all the way to the Star Crater. Can you fill the whole planet?</p>
      <label className={styles.nameRow}>Name your planet: <input value={name} maxLength={14} onChange={e => setName(e.target.value)} /></label>
      <button className={styles.big} onClick={() => onGo(name.trim() || 'Pip')}>🚀 Land on {name.trim() || 'Pip'}!</button>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function Play({ start, onNew }) {
  const wrap = useRef(null)
  const G = useRef(start)
  const [hud, setHud] = useState(null)
  const [near, setNear] = useState(null)
  const [toast, setToast] = useState(null)
  const [done, setDone] = useState(false)
  const W = useRef(null)
  const [, bump] = useState(0)
  const say = (txt) => { const id = Math.random(); setToast({ txt, id }); setTimeout(() => setToast(t => (t?.id === id ? null : t)), 2800) }
  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const w = createWorld(cv, {
      getGame: () => G.current,
      onEvent: (e) => {
        const g = G.current
        if (e.type === 'mine') sfx.mine()
        else if (e.type === 'pay') sfx.pay()
        else if (e.type === 'sell') sfx.coin()
        else if (e.type === 'built') { sfx.upgrade(); say(`${MINE.FACTORIES[e.fac].emoji} You built a ${MINE.FACTORIES[e.fac].name}! Bring it stuff to make things.`); storeGame(g) }
        else if (e.type === 'arrive') sfx.pay()
        else if (e.type === 'place') {
          sfx.land()
          say(`🗺️ You unlocked ${MINE.layout(g.seed).places[e.place].name}!`)
          const n = g.open.length
          if (n >= 10) earn('planetpet-places10', 10)
          if (n >= 25) earn('planetpet-places25', 20)
          if (e.all) { earn('planetpet-all', 50); setDone(true) }
          storeGame(g)
        } else if (e.type === 'upgrade') {
          sfx.upgrade()
          say(e.what === 'tool' ? `⛏️ You made a ${MINE.TOOLS[g.tool].name}! Now you can mine new things.` : `🎒 Bigger backpack! It holds ${MINE.bagCap(g)} now.`)
          if (e.what === 'tool' && g.tool === MINE.TOOLS.length - 1) earn('planetpet-best-pickaxe', 20)
          storeGame(g)
        }
      },
    })
    W.current = w
    let raf = 0, last = performance.now(), hudT = 0, saveT = 0, alive = true
    const frame = (now) => {
      if (!alive) return
      raf = requestAnimationFrame(frame)
      let dt = (now - last) / 1000; last = now
      if (!(dt >= 0)) dt = 0
      dt = Math.min(dt, 0.1)
      const evs = MINE.tick(G.current, dt)
      if (evs.length) w.simEvents(evs)
      w.render(dt)
      hudT -= dt
      if (hudT <= 0) { hudT = 0.15; setHud(snap(G.current, w)); setNear(w.nearby()) }
      saveT -= dt
      if (saveT <= 0) { saveT = 3; storeGame(G.current) }
    }
    raf = requestAnimationFrame(frame)
    const save = () => storeGame(G.current)
    window.addEventListener('beforeunload', save)
    if (import.meta.env?.DEV) window.__pp = { G, MINE, w }
    return () => { alive = false; cancelAnimationFrame(raf); save(); window.removeEventListener('beforeunload', save); w.dispose(); cv.remove() }
  }, [])
  if (!hud) return <div className={styles.play} ref={wrap} />
  return (
    <div className={styles.play} ref={wrap}>
      <div className={styles.top}>
        <div className={styles.name}>🪐 {hud.name} <small>{hud.place}</small></div>
        <div className={styles.xp}><i style={{ width: `${(hud.open / hud.total) * 100}%` }} /><span>🗺️ {hud.open} / {hud.total} places unlocked</span></div>
      </div>
      {near && <div className={styles.near}>{near}</div>}
      {toast && <div key={toast.id} className={styles.toast}>{toast.txt}</div>}
      <div className={styles.dock}>
        <div className={styles.panel}>
          <div className={styles.bag}>
            <b>🎒 {hud.count}/{hud.cap}</b>
            {Object.entries(MINE.RES).filter(([k]) => hud.bag[k] > 0).map(([k, R]) => <span key={k}>{R.emoji} {hud.bag[k]}</span>)}
            {!hud.count && <small>empty</small>}
          </div>
          <div className={styles.bag}><span>🪙 {hud.coins}</span><span>📦 {hud.chest}</span>{hud.robots > 0 && <span>🤖 ×{hud.robots}</span>}<span>⛏️ {MINE.TOOLS[hud.tool].name}</span></div>
          <span className={styles.hint}><kbd>W</kbd><kbd>S</kbd> walk · <kbd>A</kbd><kbd>D</kbd> turn (or drag the mouse) · <kbd>Space</kbd> jump · stop on a glowing pad to spend your stuff</span>
        </div>
      </div>
      {hud.pad === 'shop' && <Shop g={G.current} onBuy={(id, pet) => { const r = MINE.buy(G.current, id, pet); if (r.ok) { sfx.upgrade(); say({ robot: '🤖 A new robot helper is ready to work!', magnet: '🧲 Your block magnet got stronger!', pet: '🐾 Your helper pet is here!', belts: '➡️ Conveyor belts are running along your paths!', carts: '🛒 Mine carts are ready! Find the cart stops.' }[id]); storeGame(G.current) } else { sfx.nope?.(); if (r.why === 'coins') say(`🪙 You need ${r.cost} space coins. Sell some blocks!`) } bump(x => x + 1) }} />}
      {hud.pad === 'cart' && <Carts g={G.current} here={hud.padPlace} onRide={(to) => W.current?.ride(to)} />}
      <Link to="/" className={styles.home}>← GameHub</Link>
      {done && (
        <div className={styles.over}>
          <div className={styles.menu}>
            <div className={styles.bigPlanet}><span>🏆</span></div>
            <div className={styles.logo}>YOU DID IT!</div>
            <p className={styles.tag}>You unlocked every single place on {hud.name}! You mined {hud.mined} things to do it.</p>
            <button className={styles.big} onClick={() => setDone(false)}>Keep exploring</button>
            <button className={styles.ghost} onClick={onNew}>🚀 Fly to a brand-new planet</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Shop({ g, onBuy }) {
  return (
    <div className={styles.shop}>
      <h3>🤖 Helper Shop <small>🪙 {g.coins} space coins</small></h3>
      <div className={styles.shopRow}>
        {MINE.SHOP.map(it => {
          const have = it.have(g), cost = it.cost(g)
          if (it.id === 'pet' && g.pet) return (
            <div key={it.id} className={styles.shopItem}><b>{MINE.PETS.find(p => p.id === g.pet).emoji}</b><span>Your pet</span><small>Pick a different one (free):</small>
              <div className={styles.petRow}>{MINE.PETS.map(p => <button key={p.id} className={p.id === g.pet ? styles.on : ''} onClick={() => onBuy('pet', p.id)}>{p.emoji}</button>)}</div></div>
          )
          return (
            <button key={it.id} className={styles.shopItem} disabled={have || g.coins < cost} onClick={() => onBuy(it.id)}>
              <b>{it.emoji}</b><span>{it.name}</span><small>{it.desc}</small>
              <i>{have ? '✓ got it' : `🪙 ${cost}`}{it.count(g) && !have ? ` · ${it.count(g)}` : ''}</i>
            </button>
          )
        })}
      </div>
    </div>
  )
}
function Carts({ g, here, onRide }) {
  const L = MINE.layout(g.seed)
  if (here !== L.home) return <div className={styles.shop}><button className={styles.big} onClick={() => onRide(L.home)}>🛒 Ride home!</button></div>
  return (
    <div className={styles.shop}>
      <h3>🛒 Where to?</h3>
      <div className={styles.shopRow}>{g.open.filter(i => i !== L.home).map(i => <button key={i} className={styles.cartBtn} onClick={() => onRide(i)}>{L.places[i].name}</button>)}</div>
      {g.open.length === 1 && <small>Unlock some places first!</small>}
    </div>
  )
}

function snap(g, w) {
  const W = MINE.layout(g.seed)
  const pad = w.walkState().pad
  return {
    coins: g.coins, chest: MINE.chestCount(g), robots: g.robots, pad: !w.walkState().ride && pad && (pad.kind === 'shop' || pad.kind === 'cart') ? pad.kind : null, padPlace: pad?.place,
    name: g.name, bag: { ...g.bag }, count: MINE.bagCount(g), cap: MINE.bagCap(g), tool: g.tool, open: g.open.length, total: W.places.length, mined: g.mined,
    place: w.placeName(),
  }
}
