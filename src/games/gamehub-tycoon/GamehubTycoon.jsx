// ── GameHub Tycoon (designed by pdawg): run your own shop on Maple Street ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './GamehubTycoon.module.css'
import { createGame, unlocked, priceOf } from './game.js'
import { LOT_TYPES } from './world.js'
import { PRODUCTS, PROD, FURNITURE, DECOR, WALLS, FLOORS, SIGN_COLORS, SIZES, STAFF, UPPER, FLOOR_TYPES, RECIPES, SEEDS, FLAVORS, CONES, UPGRADES, SHOP2, PET_TYPES, MY_CARS, CAR_PAINTS, BLANKETS, POSTERS, COOK, HOLIDAYS, WEATHER, GOAL, RAISE, MAX_RAISES, TITLES, WHERE, ROBOT, TRAIN_COST, UNIFORMS, WOTM_DAYS, wageOf, newSave, money } from './data.js'
import { audio, sfx, setMuted } from './sound.js'
import { pkey } from '../../hub/profiles.js'
import { earn } from '../../hub/coins.js'
import { hostRoom, joinRoom } from './net.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const KEY = () => pkey('gamehub-tycoon-v1')
const load = () => { try { return JSON.parse(localStorage.getItem(KEY())) } catch { return null } }
const store = (s) => { try { localStorage.setItem(KEY(), JSON.stringify(s)) } catch { /* full */ } }
const hex = (n) => '#' + n.toString(16).padStart(6, '0')
const TUT = [
  '🖥️ Walk to the computer on the counter (it\'s on the right inside the shop) and press E. Order a box of Chips and a box of Soda.',
  '🚚 The delivery truck is coming! When the boxes are outside the front door, walk to one and press E to pick it up.',
  '🗄️ Carry the box inside. Click a shelf to put items on it (hold the mouse button to go faster). Soda goes in the fridge.',
  '🪧 Flip the sign on the front door to OPEN (look at it and press E).',
  '🧾 When a customer comes to the counter, stand behind it and click each item to scan it. Then they pay!',
]

export default function GamehubTycoon() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(load)
  const [name, setName] = useState(save?.name || '')
  const [shopName, setShopName] = useState('')
  const [sure, setSure] = useState(false)
  const start = (s) => { audio(); store(s); setSave(s); setScreen('play') }
  if (screen === 'play' && save) return <Play save={save} onExit={() => { setSave(load()); setScreen('title') }} />
  if (screen === 'online') return <Online save={save} onExit={() => { setSave(load()); setScreen('title') }} />
  return (
    <div className={styles.title}>
      <Link to="/" className={styles.back}>← GameHub</Link>
      <div className={styles.titleBox}>
        <p className={styles.kicker}>A cozy shop game · designed by pdawg</p>
        <h1>GameHub <span>Tycoon</span></h1>
        <p className={styles.lede}>Open your own little shop on Maple Street. Order stock, fill the shelves, set your prices, ring up customers and make <b>monaaayyy</b>. Then make the shop yours: paint it, decorate it, and make it bigger.</p>
        {save && <button className={styles.big} onClick={() => start(save)}>▶ Keep running <b>{save.shop}</b> <small>Day {save.day} · {money(save.money)} · level {save.lvl}</small></button>}
        <div className={styles.newShop}>
          <h3>{save ? 'Or start a brand new shop' : 'Start your shop'}</h3>
          <label>Your name <input id="ty-name" maxLength={14} value={name} onChange={e => setName(e.target.value)} placeholder="Boss" /></label>
          <label>Shop name <input id="ty-shop" maxLength={22} value={shopName} onChange={e => setShopName(e.target.value)} placeholder={`${name || 'My'}'s Shop`} /></label>
          <button className={save ? styles.ghost : styles.big} onClick={() => { if (save && !sure) { setSure(true); return } start(newSave(name.trim() || 'Boss', shopName.trim() || `${name.trim() || 'My'}'s Shop`)) }}>{save && sure ? '⚠️ Tap again: your old shop will be gone' : '🏪 Open a new shop'}</button>
        </div>
        <button className={styles.ghost} onClick={() => { audio(); setScreen('online') }}>🌐 Play online with friends</button>
        <p className={styles.keys}><kbd>W A S D</kbd> walk · <kbd>Shift</kbd> run · mouse to look · <kbd>E</kbd> or click to use · <kbd>G</kbd> put a box down · <kbd>Tab</kbd> your phone</p>
        {UNLOCK_ALL && <p className={styles.dev}>🔓 Localhost: every product unlocked and all furniture, decorations and shop upgrades are free.</p>}
      </div>
    </div>
  )
}

function Play({ save, onExit, net, onLayout, roomCode }) {
  const guest = net?.role === 'guest'
  const keep = (s2) => { if (!guest) store(s2) }
  const mount = useRef(null), game = useRef(null)
  const [hud, setHud] = useState(null)
  const [panel, setPanel] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [floaty, setFloaty] = useState([])
  const [change, setChange] = useState(null)
  const [report, setReport] = useState(null)
  const [level, setLevel] = useState(null)
  const [fade, setFade] = useState(false)
  const [panelArg, setPanelArg] = useState(null)
  const [, force] = useState(0)
  const S = save
  useEffect(() => {
    setMuted(!!S.muted)
    const g = createGame(mount.current, S, (e) => {
      if (e.type === 'hud') setHud(e.hud)
      else if (e.type === 'save') keep(S)
      else if (e.type === 'layout') onLayout?.(e.save)
      else if (e.type === 'msg') { const id = Math.random(); setMsgs(m => [...m.slice(-3), { id, text: e.text }]); setTimeout(() => setMsgs(m => m.filter(x => x.id !== id)), 5000) }
      else if (e.type === 'float') { const id = Math.random(); setFloaty(f => [...f, { id, text: e.text }]); setTimeout(() => setFloaty(f => f.filter(x => x.id !== id)), 1400); if (earn('gamehub-tycoon-first-sale', 5)) setMsgs(m => [...m, { id: 'c', text: '🪙 +5 GameHub coins for your first sale!' }]) }
      else if (e.type === 'panel') { setPanelArg(e); open(e.panel) }
      else if (e.type === 'fade') { setFade(true); setTimeout(() => setFade(false), 450) }
      else if (e.type === 'sleep') { g.setPanel(true); setReport({ today: { ...S.today }, rent: g.rent(), wages: g.wages(), day: S.day, early: true }) }
      else if (e.type === 'change') { g.setPanel(true); setChange({ total: e.total, given: e.given, back: [], wrong: null, hint: false }) }
      else if (e.type === 'report') { g.setPanel(true); setReport(e) }
      else if (e.type === 'level') { setLevel(e); earn('gamehub-tycoon-level-' + e.lvl, 3); setTimeout(() => setLevel(l => (l === e ? null : l)), 6500) }
    }, { net })
    game.current = g
    if (import.meta.env.DEV) window.__tycoon = g
    return () => { g.dispose(); keep(S) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function open(p) { game.current?.setPanel(true); setPanel(p); sfx.click() }
  function close() { setPanel(null); game.current?.setPanel(false); game.current?.lock(); force(n => n + 1) }
  useEffect(() => {
    const kd = (e) => { if ((e.code === 'Escape' || e.code === 'Tab') && panel) { e.preventDefault(); close() } }
    window.addEventListener('keydown', kd); return () => window.removeEventListener('keydown', kd)
  })
  const h = hud
  const busy = panel || change || report
  return (
    <div className={styles.play}>
      <div ref={mount} className={styles.mount} />
      {h && <>
        <div className={styles.topL}>
          <div className={styles.money}>💰 {money(h.money)}</div>
          <div className={styles.clock}>📅 Day {h.day} · 🕒 {h.time} · <span className={h.openNow ? styles.isOpen : styles.isClosed}>{h.openNow ? 'OPEN' : h.night ? 'CLOSED for the night' : 'CLOSED'}</span></div>
          {h.floor > 0 && <div className={styles.today}>⬆️ Floor {h.floor + 1} · {h.floorName}</div>}
          <div className={styles.today}>Today: {money(h.today.sales)} sold · {h.today.customers} customers{h.queue ? ` · 🧍 ${h.queue} in line` : ''}</div>
        </div>
        <div className={styles.topR}>
          <div className={styles.lvl}>⭐ Level {h.lvl}<div className={styles.bar}><i style={{ width: `${Math.min(100, (h.xp - h.xpPrev) / (h.xpNext - h.xpPrev) * 100)}%` }} /></div></div>
          <div className={styles.rep} title="Reputation: happy customers make it go up">{[1, 2, 3, 4, 5].map(k => <span key={k} className={h.rep >= k - 0.25 ? styles.starOn : ''}>★</span>)}</div>
          <button className={styles.phoneBtn} onClick={() => open('phone')}>📱 Phone <kbd>Tab</kbd></button>
        </div>
        {h.ev && <div className={styles.dayBanner}>{WEATHER[h.ev.weather]?.emoji} {WEATHER[h.ev.weather]?.name}{h.ev.holiday ? ` · ${HOLIDAYS[h.ev.holiday].emoji} ${HOLIDAYS[h.ev.holiday].name}` : ''}{h.ev.sale ? ' · 🛍️ BIG SALE DAY' : ''}{h.party ? ' · 🎂 Birthday party!' : ''}{h.friends ? ' · 🧑‍🤝‍🧑 Friends over' : ''}</div>}
        {!h.power && <div className={styles.powerOut}>⚡ POWER OUT! Flip the breaker box on the back wall</div>}
        {h.buff > 0 && <div className={styles.buff}>😋 Full belly: super speedy for {h.buff}s</div>}
        {h.driving !== null && h.driving !== undefined && <div className={styles.buildBar}>🚗 {h.driving} km/h · <kbd>W</kbd><kbd>S</kbd> drive · <kbd>A</kbd><kbd>D</kbd> steer · <kbd>H</kbd> honk · <kbd>E</kbd> get out</div>}
        {h.swim && <div className={styles.swimTint} />}
        {!h.power && h.floor === 0 && <div className={styles.darkTint} />}
        {!busy && h.driving == null && <div className={`${styles.cross} ${h.crosshair ? styles.crossOn : ''}`} />}
        {!busy && h.driving == null && h.prompt && <div className={styles.prompt}>{h.prompt}</div>}
        {h.carry && !busy && <div className={styles.carry}>📦 Carrying {PROD[h.carry.p].emoji} {PROD[h.carry.p].name} × {h.carry.n} · <kbd>G</kbd> put down</div>}
        {h.build && !busy && <div className={styles.buildBar}>{h.build.mode === 'place' ? <>🛠️ {h.build.moving ? 'Moving' : 'Placing'} {(FURNITURE[h.build.type] || DECOR[h.build.type]).name} · {h.build.ok ? '✅ click to put it here' : '❌ not here'} · <kbd>R</kbd> turn · <kbd>Esc</kbd> cancel</> : h.build.mode === 'move' ? <>✋ Look at something in your shop and click to move it · <kbd>Esc</kbd> cancel</> : <>💲 Look at something and click to sell it for half price · <kbd>Esc</kbd> cancel</>}</div>}
        {h.net && <div className={styles.netChip}>🌐 {h.net.role === 'host' ? `Room ${roomCode || ''} · ` : ''}{h.net.players} player{h.net.players > 1 ? 's' : ''}{h.net.role === 'guest' ? ` · ${h.net.mode === 'shop' ? `🛒 shopping · 💵 ${money(h.net.wallet)} · bag: ${h.net.bag.map(p => PROD[p].emoji).join('') || 'empty'}` : '🧑‍🔧 helping'}` : ''}</div>}
        {!guest && h.tut < TUT.length && !busy && <div className={styles.tut}><b>To do</b>{TUT[h.tut]}</div>}
        {!h.locked && !busy && <div className={styles.lockHint}>🖱️ Click to look around · <kbd>W A S D</kbd> walk · <kbd>E</kbd> use · <kbd>Tab</kbd> phone</div>}
        {h.truck === 'coming' && !busy && <div className={styles.truck}>🚚 Delivery on the way…</div>}
      </>}
      <div className={styles.msgs}>{msgs.map(m => <div key={m.id}>{m.text}</div>)}</div>
      <div className={styles.floats}>{floaty.map(f => <div key={f.id}>{f.text}</div>)}</div>
      {level && <div className={styles.level}><b>⭐ Level {level.lvl}!</b>{level.news.length ? <span>New: {level.news.join(' · ')}</span> : <span>More customers will come to your shop.</span>}</div>}
      {fade && <div className={styles.fade} />}
      {panel === 'elevator' && <Elevator S={S} game={game} close={close} />}
      {panel === 'oven' && <Oven S={S} game={game} close={close} id={panelArg?.id} />}
      {panel === 'scoop' && <Scoop game={game} close={close} />}
      {panel === 'cook' && <Cook game={game} close={close} />}
      {['prop', 'bank', 'cityhall', 'rival', 'lot'].includes(panel) && <CityPanel kind={panel} id={panelArg?.id} S={S} game={game} close={close} />}
      {panel === 'garden' && <Garden S={S} game={game} close={close} plot={panelArg?.plot} />}
      {panel === 'computer' && <Computer S={S} game={game} close={close} />}
      {panel === 'phone' && guest && <GuestPhone S={S} game={game} close={close} onExit={onExit} />}
      {panel === 'phone' && !guest && <Phone S={S} game={game} close={close} hud={h} onExit={onExit} openReport={() => { setPanel(null); setReport({ today: { ...S.today }, rent: game.current.rent(), wages: game.current.wages(), day: S.day, early: true }) }} />}
      {change && <Change c={change} set={setChange} done={(ok) => { if (ok) { setChange(null); game.current.finishChange(true); game.current.setPanel(false); game.current.lock() } }} />}
      {report && <Report r={report} S={S} close={() => { setReport(null); game.current.setPanel(false); game.current.lock() }} sleep={() => { if (S.rentPaid !== S.day) { S.money -= game.current.bills(); S.rentPaid = S.day } setReport(null); game.current.nextDay(); game.current.setPanel(false); game.current.lock() }} />}
    </div>
  )
}

// ── the counter computer: order stock, set prices, see how you're doing ──
function Computer({ S, game, close }) {
  const [tab, setTab] = useState('order')
  return (
    <div className={styles.wrap}><div className={styles.panel}>
      <div className={styles.panelHead}><h2>🖥️ Shop computer</h2><button className={styles.x} onClick={close}>✕</button></div>
      <div className={styles.tabs}>{[['order', '🛒 Order stock'], ['prices', '🏷️ Prices'], ['stats', '📊 How it\'s going']].map(([k, l]) => <button key={k} className={tab === k ? styles.on : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'order' && <Order S={S} game={game} close={close} />}
      {tab === 'prices' && <Prices S={S} />}
      {tab === 'stats' && <Stats S={S} />}
    </div></div>
  )
}
function haveCount(S, p) {
  let n = 0
  for (const f of S.furn) for (const s of f.slots) if (s && s.p === p) n += s.n
  for (const b of S.boxes) if (b.p === p) n += b.n
  if (S.carry?.p === p) n += S.carry.n
  return n
}
function Order({ S, game, close }) {
  const [cart, setCart] = useState({})
  const [msg, setMsg] = useState('')
  const total = Object.entries(cart).reduce((s, [p, n]) => s + n * PROD[p].box * PROD[p].cost, 0)
  return (<>
    <p className={styles.small}>Each box is delivered by truck to your front door. You have <b>{money(S.money)}</b>.</p>
    <div className={styles.list}>
      {PRODUCTS.map(p => {
        const ok = unlocked(S, p), n = cart[p.id] || 0
        return <div key={p.id} className={`${styles.row} ${ok ? '' : styles.locked}`}>
          <span className={styles.em}>{p.emoji}</span>
          <div className={styles.grow}><b>{p.name}</b><small>{ok ? `Box of ${p.box} for ${money(p.box * p.cost)} · goes ${WHERE[p.where]} · you have ${haveCount(S, p.id)}` : `🔒 Level ${p.lvl}`}</small></div>
          {ok && <div className={styles.step}><button onClick={() => setCart({ ...cart, [p.id]: Math.max(0, n - 1) })}>−</button><b>{n}</b><button onClick={() => { setCart({ ...cart, [p.id]: Math.min(9, n + 1) }); sfx.click() }}>+</button></div>}
        </div>
      })}
    </div>
    <div className={styles.foot}>
      <span>Total: <b>{money(total)}</b>{total > S.money ? ' (not enough money!)' : ''}</span>
      <button className={styles.big} disabled={!total || total > S.money} onClick={() => { const r = game.current.order(cart); if (r.ok) { sfx.buy(); setCart({}); close() } else setMsg(r.why) }}>🚚 Order</button>
    </div>
    {msg && <p className={styles.warn}>{msg}</p>}
  </>)
}
export function priceMood(f) { return f <= 0.85 ? ['😍', 'A bargain! People buy two'] : f <= 1.12 ? ['🙂', 'Fair price'] : f <= 1.4 ? ['🤔', 'Some people will say it\'s too much'] : ['😠', 'Way too expensive'] }
function Prices({ S }) {
  const [, f] = useState(0)
  const step = (p) => (p.price >= 40 ? 2 : p.price >= 10 ? 0.5 : 0.25)
  const set = (p, v) => { S.prices[p.id] = Math.max(step(p), Math.round(v * 100) / 100); f(n => n + 1); sfx.click() }
  return (<>
    <p className={styles.small}>You pay the cost. Customers pay your price. The difference is your profit! Too high and people won't buy.</p>
    <div className={styles.list}>
      {PRODUCTS.filter(p => unlocked(S, p)).map(p => {
        const pr = S.prices[p.id], [face, words] = priceMood(pr / p.price)
        return <div key={p.id} className={styles.row}>
          <span className={styles.em}>{p.emoji}</span>
          <div className={styles.grow}><b>{p.name}</b><small>Costs you {money(p.cost)} · normal price {money(p.price)} · profit <b className={pr - p.cost > 0 ? styles.good : styles.bad}>{money(pr - p.cost)}</b> each</small><small>{face} {words}</small></div>
          <div className={styles.step}><button onClick={() => set(p, pr - step(p))}>−</button><b>{money(pr)}</b><button onClick={() => set(p, pr + step(p))}>+</button></div>
        </div>
      })}
    </div>
    <div className={styles.foot}><button className={styles.ghost} onClick={() => { for (const p of PRODUCTS) S.prices[p.id] = p.price; f(n => n + 1) }}>↺ Normal prices for everything</button></div>
  </>)
}
function Stats({ S }) {
  const st = S.stats
  return (<div className={styles.stats}>
    <div><b>{money(st.earned)}</b><small>money from sales, ever</small></div>
    <div><b>{st.customers}</b><small>customers served</small></div>
    <div><b>{st.sold}</b><small>things sold</small></div>
    <div><b>{money(st.bestDay || 0)}</b><small>best day's profit</small></div>
    <div><b>{'★'.repeat(Math.round(S.rep))}{'☆'.repeat(5 - Math.round(S.rep))}</b><small>reputation (happy customers raise it, grumpy ones lower it)</small></div>
    <div><b>{S.decor.length}</b><small>decorations (they bring more customers and make them more patient)</small></div>
  </div>)
}

// ── your phone: build, decorate, expand, settings ──
function Phone({ S, game, close, hud, onExit, openReport }) {
  const [tab, setTab] = useState('build')
  const [, f] = useState(0)
  const [nm, setNm] = useState(S.shop)
  const [lookLv, setLookLv] = useState(game.current?.floor() || 0)
  const L = lookLv ? S.upper[lookLv - 1] : S
  const [msg, setMsg] = useState('')
  const pay = (cost, fn) => { const c = priceOf(cost); if (S.money < c) { sfx.no(); setMsg("💸 You don't have enough money"); return } S.money -= c; fn(); game.current.redecorate(); sfx.buy(); setMsg(''); f(n => n + 1) }
  const placeBtn = (kind, type, def) => { const ok = unlocked(S, def); return <button key={type} disabled={!ok} className={styles.card} onClick={() => { if (S.money < priceOf(def.cost)) { setMsg("💸 You don't have enough money"); return } game.current.startBuild({ mode: 'place', kind, type }); close() }}><span className={styles.em}>{def.emoji}</span><b>{def.name}</b><small>{ok ? (priceOf(def.cost) ? money(def.cost) : 'free') : `🔒 Level ${def.lvl}`}</small></button> }
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.phone}`}>
      <div className={styles.panelHead}><h2>📱 {S.shop}</h2><button className={styles.x} onClick={close}>✕</button></div>
      <div className={styles.tabs}>{[['build', '🛠️ Build'], ['staff', '🧑‍🤝‍🧑 Staff'], ['home', '🏠 Home'], ['city', '🗺️ City'], ['look', '🎨 Look'], ['grow', '📐 Upgrades'], ['order', '🛒 Order'], ['more', '⚙️ More']].map(([k, l]) => <button key={k} className={tab === k ? styles.on : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {UNLOCK_ALL && <p className={styles.dev}>🔓 Everything here is free on localhost</p>}
      {tab === 'build' && <>
        <h3>Shelves and storage <small>(📦 the stock shelf holds anything, but customers don't shop from it)</small></h3>
        <div className={styles.cards}>{Object.entries(FURNITURE).map(([k, d]) => placeBtn('furn', k, d))}</div>
        <h3>Decorations <small>(in the shop they bring more customers, and people wait longer)</small></h3>
        <div className={styles.cards}>{Object.entries(DECOR).filter(([, d]) => !d.home && !d.station).map(([k, d]) => placeBtn('decor', k, d))}</div>
        <h3>⭐ Stations <small>(extra checkout counters, café, bakery oven and scoop counter)</small></h3>
        <div className={styles.cards}>{Object.entries(DECOR).filter(([, d]) => d.station).map(([k, d]) => placeBtn('decor', k, d))}</div>
        <h3>🏠 Home stuff <small>(for upstairs, but you can put it anywhere)</small></h3>
        <div className={styles.cards}>{Object.entries(DECOR).filter(([, d]) => d.home).map(([k, d]) => placeBtn('decor', k, d))}</div>
        <p className={styles.small}>Things go on the floor you're standing on.</p>
        <div className={styles.row2}><button className={styles.ghost} onClick={() => { game.current.startBuild({ mode: 'move' }); close() }}>✋ Move something</button><button className={styles.ghost} onClick={() => { game.current.startBuild({ mode: 'sell' }); close() }}>💲 Sell something</button></div>
      </>}
      {tab === 'staff' && <Staff S={S} game={game} />}
      {tab === 'home' && <Home S={S} game={game} close={close} />}
      {tab === 'city' && <City S={S} game={game} close={close} />}
      {tab === 'look' && <>
        {(S.upper || []).length > 0 && <div className={styles.tabs}>{[0, ...S.upper.map((_, k) => k + 1)].map(k => <button key={k} className={lookLv === k ? styles.on : ''} onClick={() => setLookLv(k)}>{k ? `${FLOOR_TYPES[S.upper[k - 1].type].emoji} Floor ${k + 1}` : '🏪 Shop'}</button>)}</div>}
        <h3>Wall paint</h3>
        <div className={styles.swatches}>{WALLS.map(w => <button key={w.id} className={L.wall === w.id ? styles.on : ''} onClick={() => L.wall !== w.id && pay(w.cost, () => { L.wall = w.id })}><i style={{ background: w.tex === 'brick' ? '#a8503a' : w.tex === 'panel' ? '#966a40' : hex(w.color) }} />{w.name}<small>{L.wall === w.id ? 'yours' : priceOf(w.cost) ? money(w.cost) : 'free'}</small></button>)}</div>
        <h3>Floor</h3>
        <div className={styles.swatches}>{FLOORS.map(w => <button key={w.id} className={L.floor === w.id ? styles.on : ''} onClick={() => L.floor !== w.id && pay(w.cost, () => { L.floor = w.id })}><i className={styles['fl_' + w.id]} />{w.name}<small>{L.floor === w.id ? 'yours' : priceOf(w.cost) ? money(w.cost) : 'free'}</small></button>)}</div>
        <h3>Sign and awning color <small>{priceOf(30) ? '$30' : 'free'}</small></h3>
        <div className={styles.swatches}>{SIGN_COLORS.map(c => <button key={c} className={S.signColor === c ? styles.on : ''} onClick={() => S.signColor !== c && pay(30, () => { S.signColor = c })}><i style={{ background: hex(c) }} /></button>)}</div>
        <h3>Shop name</h3>
        <div className={styles.row2}><input id="ty-rename" className={styles.input} maxLength={22} value={nm} onChange={e => setNm(e.target.value)} /><button disabled={!nm.trim() || nm.trim() === S.shop} onClick={() => pay(0, () => { S.shop = nm.trim() })}>✏️ New sign</button></div>
      </>}
      {tab === 'grow' && <>
        <p className={styles.small}>A bigger shop fits more shelves, more decorations and more customers at once.</p>
        <div className={styles.cards}>{SIZES.map((z, k) => <button key={k} disabled={k !== S.size + 1} className={`${styles.card} ${k === S.size ? styles.on : ''}`} onClick={() => pay(z.cost, () => { S.size = k })}><span className={styles.em}>{['🏪', '🏬', '🏢'][k]}</span><b>{z.w} × {z.d} m</b><small>{k <= S.size ? (k === S.size ? 'your shop now' : 'done') : priceOf(z.cost) ? money(z.cost) : 'free'}</small></button>)}</div>
        <h3>🛠️ Shop upgrades</h3>
        <div className={styles.cards}>{Object.entries(UPGRADES).map(([k, U]) => { const ok = unlocked(S, U), have = !!S[k]; return <button key={k} disabled={have || !ok} className={`${styles.card} ${have ? styles.on : ''}`} onClick={() => { const r = game.current.buyUpgrade(k); if (r.ok) { sfx.buy(); setMsg('') } else setMsg(r.why); f(n => n + 1) }}><span className={styles.em}>{U.emoji}</span><b>{U.name}</b><small>{have ? '✅ yours' : !ok ? `🔒 Level ${U.lvl}` : priceOf(U.cost) ? money(U.cost) : 'free'}</small><small className={styles.cardDesc}>{U.does}</small></button> })}</div>
        <h3>🏬 A second shop</h3>
        {!S.shop2 ? <><p className={styles.small}>Open another shop next door. It has its own manager and makes money every day, even while you're busy. {unlocked(S, SHOP2) ? `Costs ${priceOf(SHOP2.cost) ? money(SHOP2.cost) : 'nothing (localhost)'}.` : `🔒 Level ${SHOP2.lvl}`}</p>
          <div className={styles.cards}>{Object.entries(SHOP2.types).map(([k, T]) => <button key={k} disabled={!unlocked(S, SHOP2)} className={styles.card} onClick={() => { const r = game.current.buyShop2(k); setMsg(r.ok ? '' : r.why); if (r.ok) sfx.buy(); f(n => n + 1) }}><span className={styles.em}>{T.emoji}</span><b>{T.name}</b></button>)}</div></>
          : <div className={styles.row}><span className={styles.em}>{SHOP2.types[S.shop2.type].emoji}</span><div className={styles.grow}><b>{S.shop2.name}</b><small>Level {S.shop2.lvl} · makes about {money(SHOP2.income(S.shop2.lvl))} a day</small></div>{S.shop2.lvl < 5 ? <button onClick={() => { const r = game.current.upShop2(); setMsg(r.ok ? '🎉 Your second shop got bigger!' : r.why); f(n => n + 1) }}>⬆️ Upgrade {priceOf(SHOP2.upCost(S.shop2.lvl)) ? `(${money(SHOP2.upCost(S.shop2.lvl))})` : ''}</button> : <small>🌟 Max level</small>}</div>}
        <h3>⬆️ More floors</h3>
        <p className={styles.small}>Build on top of your shop. An elevator 🛗 takes you up and down. Customers and workers stay downstairs.</p>
        {(S.upper || []).map((u, k) => <div key={k} className={styles.row}><span className={styles.em}>{FLOOR_TYPES[u.type].emoji}</span><div className={styles.grow}><b>Floor {k + 2}: {FLOOR_TYPES[u.type].name}</b><small>Built!</small></div></div>)}
        {(S.upper || []).length < UPPER.length && <><p className={styles.small}>Floor {(S.upper || []).length + 2} costs <b>{priceOf(UPPER[(S.upper || []).length].cost) ? money(UPPER[(S.upper || []).length].cost) : 'nothing (localhost)'}</b>. What should it be?</p>
          <div className={styles.cards}>{Object.entries(FLOOR_TYPES).map(([k, T]) => <button key={k} className={styles.card} onClick={() => { const r = game.current.buyFloor(k); if (r.ok) { sfx.buy(); setMsg('') } else setMsg(r.why); f(n => n + 1) }}><span className={styles.em}>{T.emoji}</span><b>{T.name}</b><small className={styles.cardDesc}>{T.does}</small></button>)}</div></>}
      </>}
      {tab === 'order' && <Order S={S} game={game} close={close} />}
      {tab === 'more' && <>
        <div className={styles.row2}>
          <button className={S.easyChange ? styles.on : ''} onClick={() => { S.easyChange = !S.easyChange; f(n => n + 1) }}>🪙 Easy change: {S.easyChange ? 'ON (cash is counted for you)' : 'OFF (you count the change)'}</button>
          <button onClick={() => { const m = !S.muted; S.muted = m; setMuted(m); f(n => n + 1) }}>{S.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
        </div>
        {hud?.night && <button className={styles.big} onClick={openReport}>🛏️ Go home and sleep</button>}
        {!hud?.night && <p className={styles.small}>🛏️ You can go home and sleep after 8 PM.</p>}
        <p className={styles.keys}><kbd>W A S D</kbd> walk · <kbd>Shift</kbd> run · mouse to look · <kbd>E</kbd> / click use · hold click to stock fast · <kbd>G</kbd> put a box down · <kbd>Tab</kbd> phone</p>
        <button className={styles.ghost} onClick={() => { store(S); onExit() }}>💾 Save and go to the menu</button>
      </>}
      {msg && <p className={styles.warn}>{msg}</p>}
    </div></div>
  )
}

// ── counting change for cash ──
const COINS = [[0.25, '25¢', '🪙'], [1, '$1', '💵'], [5, '$5', '💵'], [10, '$10', '💵'], [20, '$20', '💵']]
function bestChange(n) { const out = []; let left = Math.round(n * 100); for (const [v, l] of [...COINS].reverse()) { while (left >= Math.round(v * 100)) { out.push(l); left -= Math.round(v * 100) } } return out }
function Change({ c, set, done }) {
  const need = Math.round((c.given - c.total) * 100) / 100
  const gave = Math.round(c.back.reduce((s, v) => s + v, 0) * 100) / 100
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.change}`}>
      <h2>💵 Cash!</h2>
      <p className={styles.bigLine}>The total is <b>{money(c.total)}</b>. They gave you <b>{money(c.given)}</b>.</p>
      <p className={styles.bigLine}>Give back: <b className={styles.need}>{money(need)}</b></p>
      <div className={styles.coins}>{COINS.map(([v, l, e]) => <button key={l} onClick={() => { sfx.click(); set({ ...c, back: [...c.back, v], wrong: null }) }}><span>{e}</span>{l}</button>)}</div>
      <p className={styles.tray}>In your hand: <b>{money(gave)}</b> {c.back.map((v, k) => <span key={k}>{COINS.find(q => q[0] === v)[1]}</span>)}</p>
      {c.hint && <p className={styles.small}>💡 Try: {bestChange(need).join(' + ') || 'nothing! It was exact.'}</p>}
      {c.wrong && <p className={styles.warn}>{c.wrong}</p>}
      <div className={styles.row2}>
        <button className={styles.ghost} onClick={() => set({ ...c, back: c.back.slice(0, -1) })}>↶ Undo</button>
        <button className={styles.ghost} onClick={() => set({ ...c, hint: true })}>💡 Help</button>
        <button className={styles.big} onClick={() => { if (Math.abs(gave - need) < 0.001) { sfx.happy(); done(true) } else { sfx.no(); set({ ...c, wrong: gave > need ? `Too much! That's ${money(gave)} but they only need ${money(need)}.` : `Not enough yet. That's ${money(gave)}, they need ${money(need)}.` }) } }}>🤝 Give change</button>
      </div>
    </div></div>
  )
}

function Report({ r, S, close, sleep }) {
  const t = r.today, profit = t.sales - t.spent - r.rent - (r.wages || 0) + (t.shop2 || 0) + (t.city?.total || 0)
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.report}`}>
      <h2>🌙 End of day {r.day}</h2>
      <div className={styles.stats}>
        <div><b>{money(t.sales)}</b><small>sales</small></div>
        <div><b>−{money(t.spent)}</b><small>spent on stock</small></div>
        <div><b>−{money(r.rent)}</b><small>rent and lights</small></div>
        {r.wages > 0 && <div><b>−{money(r.wages)}</b><small>paying your staff</small></div>}
        {t.shop2 > 0 && <div><b className={styles.good}>+{money(t.shop2)}</b><small>from your second shop</small></div>}
        {t.city?.rent > 0 && <div><b className={styles.good}>+{money(t.city.rent)}</b><small>rent from your buildings</small></div>}
        {t.city?.places > 0 && <div><b className={styles.good}>+{money(t.city.places)}</b><small>from places you built</small></div>}
        {t.city?.rival > 0 && <div><b className={styles.good}>+{money(t.city.rival)}</b><small>from your MegaMart</small></div>}
        {t.city?.taxes > 0 && <div><b className={styles.good}>+{money(t.city.taxes)}</b><small>🎖️ taxes (you're the mayor!)</small></div>}
        {t.city?.interest > 0 && <div><b className={styles.good}>+{money(t.city.interest)}</b><small>bank interest on your savings</small></div>}
        {t.city?.loan < 0 && <div><b className={styles.bad}>−{money(-t.city.loan)}</b><small>paying back your loan</small></div>}
        {t.city?.rivalSales > 0 && <div><b>{money(t.city.rivalSales)}</b><small>🛒 MegaMart sold today (you sold {money(t.sales)})</small></div>}
        <div><b className={profit >= 0 ? styles.good : styles.bad}>{profit >= 0 ? '+' : '−'}{money(Math.abs(profit))}</b><small>profit today</small></div>
        <div><b>{t.customers}</b><small>happy customers served</small></div>
        <div><b>{t.mad}</b><small>got grumpy and left</small></div>
      </div>
      <p className={styles.small}>{profit > 0 ? '🎉 Nice work, boss!' : t.spent > t.sales ? '📦 You spent a lot on stock today. That stock will sell tomorrow!' : 'Tomorrow is a new day.'} You have {money(S.money - (S.rentPaid !== S.day ? r.rent + (r.wages || 0) : 0))}.</p>
      <div className={styles.row2}><button className={styles.big} onClick={sleep}>🛏️ Sleep until morning</button>{!r.early && <button className={styles.ghost} onClick={close}>🔦 Keep working tonight</button>}{r.early && <button className={styles.ghost} onClick={close}>Not yet</button>}</div>
    </div></div>
  )
}

// ── hiring ──
function Staff({ S, game }) {
  const [, f] = useState(0)
  const [msg, setMsg] = useState('')
  const staff = S.staff || []
  const [robot, setRobot] = useState(false)
  const [dress, setDress] = useState(null)
  const robotOk = unlocked(S, ROBOT)
  const act = (r, good) => { setMsg(r.ok ? good : r.why); f(q => q + 1) }
  return (<>
    <p className={styles.small}>Workers get paid at the end of every day. They get tired as they work (⚡), so a ☕ break room corner (in Build) helps them rest. Robots never get tired.</p>
    <div className={styles.row2}><button className={!robot ? styles.on : ''} onClick={() => setRobot(false)}>🧑 Hire people</button><button disabled={!robotOk} className={robot ? styles.on : ''} onClick={() => setRobot(true)}>🤖 Hire robots {robotOk ? `(${priceOf(ROBOT.cost) ? money(ROBOT.cost) + ' each, half pay' : 'free'})` : `(🔒 level ${ROBOT.lvl})`}</button></div>
    <div className={styles.cards}>{Object.entries(STAFF).map(([role, R]) => {
      const max = role === 'cashier' ? 1 + S.decor.filter(d => d.type === 'checkout' && !d.lv).length : R.max
      const n = staff.filter(w => w.role === role).length, ok = unlocked(S, R), full = n >= max
      return <button key={role} disabled={full || !ok} className={styles.card} onClick={() => { const r = game.current.hire(role, robot); setMsg(r.ok ? `🎉 You hired ${r.name}!` : r.why); f(q => q + 1) }}><span className={styles.em}>{robot ? '🤖' : R.emoji}</span><b>{robot ? 'Robot ' + R.name.toLowerCase() : R.name}</b><small>{!ok ? `🔒 Level ${R.lvl}` : full ? (max > 1 ? `you have ${n}` : 'hired!') : priceOf(R.wage) ? `${money(R.wage)} a day` : 'free'}</small><small className={styles.cardDesc}>{R.does}</small></button>
    })}</div>
    {staff.length > 0 && <><h3>Your team</h3><div className={styles.list}>{staff.map(w => { const [goal, what] = GOAL[w.role], today = w.today || 0, r = w.raises || 0, great = today >= goal
      const en = w.robot ? 100 : Math.round(w.energy ?? 100), sk = w.skill || 0, star = S.wotm === w.id
      return <div key={w.id} className={`${styles.row} ${great ? styles.starRow : ''}`}><span className={styles.em}>{w.robot ? '🤖' : STAFF[w.role].emoji}</span>
        <div className={styles.grow}><b>{w.name} <span className={styles.badge}>{TITLES[r]}{r ? ' ' + '💖'.repeat(r) : ''}</span>{sk > 0 && <span className={styles.badge}>{'🎓'.repeat(sk)}</span>}{star && <span className={styles.badge}>🏆 Worker of the Month</span>}</b>
          <small>{w.robot ? '⚡ never gets tired' : `⚡ energy ${en}%${en < 30 ? ' · tired! 🥱' : ''}`}</small>
          {dress === w.id && <div className={styles.swatches}>{UNIFORMS.map(c => <button key={c} className={(w.shirt ?? STAFF[w.role].shirt) === c ? styles.on : ''} onClick={() => { game.current.uniform(w.id, c); f(q => q + 1) }}><i style={{ background: '#' + c.toString(16).padStart(6, '0') }} /></button>)}</div>}
          <small>{STAFF[w.role].name} · {priceOf(wageOf(w)) ? money(wageOf(w)) + ' a day' : 'free'}{r ? ` · works ${r * 20}% faster` : ''}</small>
          <small>Today: {today} {what} {great ? '· ⭐ doing really great!' : `· a great day is ${goal}`}</small>
          <div className={styles.workBar}><i style={{ width: `${Math.min(100, today / goal * 100)}%` }} /></div></div>
        <div className={styles.col}>{r < MAX_RAISES ? <button className={great ? styles.raiseHot : ''} onClick={() => { const q = game.current.raise(w.id); setMsg(q.ok ? `💖 ${w.name} is so happy!` : q.why); f(n => n + 1) }}>💖 Raise {priceOf(RAISE) ? `(+${money(RAISE)}/day)` : ''}</button> : <small>🌟 Top pay</small>}
          {sk < 3 ? <button onClick={() => act(game.current.train(w.id), `🎓 ${w.name} learned new skills!`)}>🎓 Train {priceOf(TRAIN_COST(sk)) ? `(${money(TRAIN_COST(sk))})` : ''}</button> : <small>🎓 Fully trained</small>}
          <button onClick={() => setDress(dress === w.id ? null : w.id)}>👕 Uniform</button>
          {!star && <button onClick={() => act(game.current.wotm(w.id), `🏆 ${w.name} is Worker of the Month!`)}>🏆 Worker of the Month</button>}
          <button className={styles.ghost} onClick={() => { game.current.fire(w.id); f(q => q + 1) }}>Say goodbye</button></div></div> })}
    {S.wotm && <p className={styles.small}>🏆 You can pick a new Worker of the Month every {WOTM_DAYS} days.</p>}</div></>}
    {staff.some(w => w.role === 'stocker') && <div className={styles.row2}><button className={S.autoOrder ? styles.on : ''} onClick={() => { S.autoOrder = !S.autoOrder; f(q => q + 1) }}>📱 Stockers re-order things that run low: {S.autoOrder ? 'ON' : 'OFF'}</button></div>}
    {msg && <p className={styles.small}>{msg}</p>}
  </>)
}

function Elevator({ S, game, close }) {
  const here = game.current?.floor() || 0
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.elev}`}>
      <div className={styles.panelHead}><h2>🛗 Elevator</h2><button className={styles.x} onClick={close}>✕</button></div>
      <div className={styles.list}>{[...(S.garden ? [{ k: 3, label: '🌻 Rooftop garden', n: 'R' }] : []), ...[...(S.upper || [])].map((u, k) => ({ k: k + 1, label: `${FLOOR_TYPES[u.type].emoji} ${FLOOR_TYPES[u.type].name}` })).reverse(), { k: 0, label: `🏪 ${S.shop}` }].map(F => <button key={F.k} disabled={F.k === here} className={styles.elevBtn} onClick={() => { game.current.goFloor(F.k); close() }}><b>{F.n || F.k + 1}</b>{F.label}{F.k === here ? ' (you are here)' : ''}</button>)}</div>
    </div></div>
  )
}

function Oven({ S, game, close, id }) {
  const [msg, setMsg] = useState('')
  const d = S.decor.find(q => q.id === id)
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.elev}`}>
      <div className={styles.panelHead}><h2>🧁 Bakery oven</h2><button className={styles.x} onClick={close}>✕</button></div>
      {d?.bake ? <p className={styles.bigLine}>Baking {PROD[d.bake.p].emoji} {PROD[d.bake.p].name}… {Math.ceil(d.bake.t)} seconds left</p> : <>
        <p className={styles.small}>Baking is cheaper than ordering! When it's done, a box appears next to the oven (stockers will carry it to the shelves).</p>
        <div className={styles.list}>{RECIPES.map((R, k) => <button key={R.p} className={styles.elevBtn} onClick={() => { const r = game.current.bake(id, k); if (r.ok) close(); else setMsg(r.why) }}><b>{PROD[R.p].emoji}</b>{R.n} {PROD[R.p].name.toLowerCase()} · {priceOf(R.cost) ? money(R.cost) : 'free'} · {R.time}s</button>)}</div></>}
      {msg && <p className={styles.warn}>{msg}</p>}
    </div></div>
  )
}
function Scoop({ game, close }) {
  const want = game.current?.scoopOrder()
  const [cone, setCone] = useState(null)
  const [scoops, setScoops] = useState([])
  const [msg, setMsg] = useState('')
  if (!want) return <div className={styles.wrap}><div className={styles.panel}><p>Nobody's waiting.</p><button onClick={close}>OK</button></div></div>
  const fl = (id) => FLAVORS.find(q => q.id === id)
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.change}`}>
      <div className={styles.panelHead}><h2>🍦 Make the ice cream!</h2><button className={styles.x} onClick={close}>✕</button></div>
      <p className={styles.bigLine}>They want: {want.scoops.map((f, i) => <span key={i}>{fl(f).emoji} {fl(f).name}{i < want.scoops.length - 1 ? ', then ' : ''}</span>)} in a <b>{want.cone}</b></p>
      <div className={styles.coneShow}>{[...scoops].reverse().map((f, i) => <div key={i} className={styles.scoopBall} style={{ background: '#' + fl(f).color.toString(16).padStart(6, '0') }} />)}<div className={cone === 'cup' ? styles.cupShape : cone ? styles.coneShape : styles.noCone} /></div>
      <h3>1. Cone or cup</h3>
      <div className={styles.coins}>{CONES.map(C => <button key={C.id} className={cone === C.id ? styles.on : ''} onClick={() => { setCone(C.id); setMsg('') }}><span>{C.emoji}</span>{C.name}</button>)}</div>
      <h3>2. Add scoops (bottom first)</h3>
      <div className={styles.coins}>{FLAVORS.map(F => <button key={F.id} disabled={!cone || scoops.length >= 3} onClick={() => { setScoops([...scoops, F.id]); setMsg('') }}><span>{F.emoji}</span>{F.name}</button>)}</div>
      {msg && <p className={styles.warn}>{msg}</p>}
      <div className={styles.row2}><button className={styles.ghost} onClick={() => { setScoops([]); setCone(null) }}>🗑️ Start over</button><button className={styles.big} disabled={!cone || !scoops.length} onClick={() => { const r = game.current.serveCone({ cone, scoops }); if (r.ok) close(); else setMsg(r.why) }}>🤝 Hand it over</button></div>
    </div></div>
  )
}
function Garden({ S, game, close, plot }) {
  const [msg, setMsg] = useState('')
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.elev}`}>
      <div className={styles.panelHead}><h2>🌱 Plant seeds</h2><button className={styles.x} onClick={close}>✕</button></div>
      <p className={styles.small}>Seeds grow while time passes. Pick them when they're ready and sell them in your shop!</p>
      <div className={styles.list}>{SEEDS.map((Sd, k) => <button key={Sd.p} className={styles.elevBtn} onClick={() => { const r = game.current.plant(plot, k); if (r.ok) close(); else setMsg(r.why) }}><b>{PROD[Sd.p].emoji}</b>{PROD[Sd.p].name} · makes {Sd.n} · {priceOf(Sd.cost) ? money(Sd.cost) : 'free'} · {Sd.time}s</button>)}</div>
      {msg && <p className={styles.warn}>{msg}</p>}
      <p className={styles.small}>You have {money(S.money)}.</p>
    </div></div>
  )
}

// ── home life: pets, bedroom, your car, friends, parties ──
function Home({ S, game, close }) {
  const [, f] = useState(0)
  const [msg, setMsg] = useState('')
  const [petName, setPetName] = useState('')
  const [paint, setPaint] = useState(S.car?.color ?? CAR_PAINTS[0])
  const r = (x, good) => { setMsg(x.ok ? good || '' : x.why); f(n => n + 1) }
  const hasHome = (S.upper || []).some(u => u.type === 'home')
  return (<>
    <h3>🐾 Pets <small>(they follow you everywhere, and customers love them)</small></h3>
    {(S.pets || []).length > 0 && <div className={styles.list}>{S.pets.map(p => <div key={p.id} className={styles.row}><span className={styles.em}>{PET_TYPES[p.type].emoji}</span><div className={styles.grow}><b>{p.name}</b><small>Your {PET_TYPES[p.type].name.toLowerCase()} · look at them and press E for a pat</small></div></div>)}</div>}
    {(S.pets || []).length < 2 && <div className={styles.row2}><input id="ty-pet" className={styles.input} maxLength={12} placeholder="Pet's name" value={petName} onChange={e => setPetName(e.target.value)} />{Object.entries(PET_TYPES).map(([k, T]) => <button key={k} onClick={() => { r(game.current.adopt(k, petName), `${T.emoji} Welcome home!`); setPetName('') }}>{T.emoji} Adopt a {T.name.toLowerCase()} {priceOf(T.cost) ? `(${money(T.cost)})` : ''}</button>)}</div>}
    <h3>🛏️ Your bedroom</h3>
    <p className={styles.small}>Blanket color (for every bed):</p>
    <div className={styles.swatches}>{BLANKETS.map(c => <button key={c} className={(S.blanket ?? BLANKETS[0]) === c ? styles.on : ''} onClick={() => { game.current.setBlanket(c); f(n => n + 1) }}><i style={{ background: '#' + c.toString(16).padStart(6, '0') }} /></button>)}</div>
    <p className={styles.small}>Poster picture (buy posters in 🛠️ Build → Home stuff):</p>
    <div className={styles.swatches}>{POSTERS.map(e => <button key={e} className={(S.poster || '🚀') === e ? styles.on : ''} onClick={() => { game.current.setPoster(e); f(n => n + 1) }}><span style={{ fontSize: 26 }}>{e}</span></button>)}</div>
    <p className={styles.small}>Want more? Build → 🏠 Home stuff has bunk beds, beanbags, a toy box, a wardrobe, plushies and more.</p>
    <h3>🚗 Your car</h3>
    {S.car && <p className={styles.small}>Your {MY_CARS.find(m => m.model === S.car.model)?.name.toLowerCase()} is parked on the street. Walk up and press E to drive!</p>}
    <div className={styles.swatches}>{CAR_PAINTS.map(c => <button key={c} className={paint === c ? styles.on : ''} onClick={() => { setPaint(c); if (S.car) { game.current.paintCar(c); f(n => n + 1) } }}><i style={{ background: '#' + c.toString(16).padStart(6, '0') }} /></button>)}</div>
    <div className={styles.cards}>{MY_CARS.map(M => <button key={M.model} className={`${styles.card} ${S.car?.model === M.model ? styles.on : ''}`} onClick={() => r(game.current.buyCar(M.model, paint), '🚗 Enjoy your new ride!')}><span className={styles.em}>🚗</span><b>{M.name}</b><small>{S.car?.model === M.model ? 'yours!' : priceOf(M.cost) ? money(M.cost) : 'free'}</small></button>)}</div>
    <h3>🧑‍🤝‍🧑 Friends</h3>
    <div className={styles.row2}><button disabled={!hasHome} onClick={() => r(game.current.inviteFriends(), '📞 They\'re on their way!')}>📞 Invite friends over</button><button onClick={() => { game.current.byeFriends(); f(n => n + 1) }}>👋 Say bye</button>{!hasHome && <small>Needs a 🏠 home floor (Upgrades → More floors)</small>}</div>
    <h3>🎂 Birthday parties</h3>
    <div className={styles.row2}><button onClick={() => { const x = game.current.hostParty(); r(x, '🎈 The party is on its way!'); if (x.ok) close() }}>🎈 Host a birthday party in the shop</button><small>Kids come and celebrate, and the parents pay $275!</small></div>
    {msg && <p className={styles.small}>{msg}</p>}
  </>)
}
// ── cooking: do the steps in the right order ──
function Cook({ game, close }) {
  const [dish, setDish] = useState(null)
  const [done, setDone] = useState(0)
  const [oops, setOops] = useState('')
  const [order] = useState(() => Object.fromEntries(Object.entries(COOK).map(([k, R]) => [k, [...R.steps].sort(() => Math.random() - 0.5)])))
  const R = dish && COOK[dish]
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.change}`}>
      <div className={styles.panelHead}><h2>🍳 Let's cook!</h2><button className={styles.x} onClick={close}>✕</button></div>
      {!R ? <><p className={styles.bigLine}>What do you want to make?</p>
        <div className={styles.coins}>{Object.entries(COOK).map(([k, C]) => <button key={k} onClick={() => { setDish(k); setDone(0); setOops('') }}><span>{C.emoji}</span>{C.name}</button>)}</div></>
      : done >= R.steps.length ? <><p className={styles.bigLine} style={{ fontSize: 60 }}>{R.emoji}</p><p className={styles.bigLine}>You made {R.name.toLowerCase()}!</p><button className={styles.big} onClick={() => { game.current.ate(dish); close() }}>😋 Eat it!</button></>
      : <><p className={styles.bigLine}>{R.emoji} {R.name}: step {done + 1} of {R.steps.length}</p>
        <div className={styles.tray}>{R.steps.slice(0, done).map(s2 => <span key={s2}>✅ {s2}</span>)}</div>
        <p className={styles.small}>What comes next?</p>
        <div className={styles.list}>{order[dish].filter(s2 => !R.steps.slice(0, done).includes(s2)).map(s2 => <button key={s2} className={styles.elevBtn} onClick={() => { if (s2 === R.steps[done]) { setDone(done + 1); setOops('') } else setOops(`Hmm, not yet! Think about what comes before "${s2.slice(2).trim()}".`) }}>{s2}</button>)}</div>
        {oops && <p className={styles.warn}>{oops}</p>}</>}
    </div></div>
  )
}

// ── the city: map, buildings for sale, bank, mayor ──
function City({ S, game, close }) {
  const [, f] = useState(0)
  const [msg, setMsg] = useState('')
  const info = game.current?.cityInfo()
  if (!info) return null
  const C = S.city
  const r = (x, good) => { setMsg(x.ok ? good || '' : x.why); f(n => n + 1) }
  return (<>
    <h3>🗺️ Go somewhere</h3>
    <div className={styles.row2}>{Object.entries(info.places).map(([k, l]) => <button key={k} onClick={() => { game.current.travel(k); close() }}>{l}</button>)}</div>
    <div className={styles.stats}>
      <div><b>{C.mayor ? '🎖️ Mayor!' : '—'}</b><small>{C.mayor ? `taxes: ${C.tax}%` : C.campaign ? '🗳️ the vote is tomorrow' : 'run for mayor at City Hall'}</small></div>
      <div><b>{Math.round(C.happy)}%</b><small>😊 how happy the city is</small></div>
      <div><b>{money(C.savings)}</b><small>🏦 in your savings (2% a day)</small></div>
      <div><b>{money(C.loan)}</b><small>🏦 you owe the bank</small></div>
      <div><b>{info.owned}</b><small>🏠 buildings and places you own</small></div>
    </div>
    <h3>🏷️ Buildings for sale <small>(they pay you rent every day)</small></h3>
    <div className={styles.list}>{info.props.filter(p => !p.owned).sort((a, b) => a.price - b.price).slice(0, 12).map(p => <div key={p.id} className={styles.row}><span className={styles.em}>🏢</span><div className={styles.grow}><b>{p.name}</b><small>{p.side === 1 ? 'your side of the street' : 'across the street'} · rent {money(p.rent)} a day</small></div><button onClick={() => r(game.current.buyProp(p.id), '🏠 It\'s yours!')}>Buy {priceOf(p.price) ? money(p.price) : 'free'}</button></div>)}</div>
    {info.props.some(p => p.owned) && <p className={styles.small}>You own: {info.props.filter(p => p.owned).map(p => p.name).join(', ')}</p>}
    {msg && <p className={styles.small}>{msg}</p>}
  </>)
}
function CityPanel({ kind, id, S, game, close }) {
  const [, f] = useState(0)
  const [msg, setMsg] = useState('')
  const info = game.current?.cityInfo()
  const C = S.city
  const r = (x, good) => { setMsg(x.ok ? good || '' : x.why); f(n => n + 1) }
  const head = { prop: '🏷️ For sale', bank: '🏦 Maple Street Bank', cityhall: C.mayor ? '🏛️ The Mayor\'s Office' : '🏛️ City Hall', rival: C.rival ? '🛒 Your MegaMart' : '🛒 MegaMart', lot: '🏗️ Build something new' }[kind]
  return (
    <div className={styles.wrap}><div className={styles.panel}>
      <div className={styles.panelHead}><h2>{head}</h2><button className={styles.x} onClick={close}>✕</button></div>
      <p className={styles.small}>You have {money(S.money)}.</p>
      {kind === 'prop' && (() => { const p = info.props.find(q => q.id === id); if (!p) return null; return <><p className={styles.bigLine}>{p.name}</p><p className={styles.small}>Buy this building and the shop inside pays you <b>{money(p.rent)}</b> rent every day.</p><button className={styles.big} onClick={() => { const x = game.current.buyProp(id); r(x); if (x.ok) close() }}>🏠 Buy it for {priceOf(p.price) ? money(p.price) : 'free'}</button></> })()}
      {kind === 'bank' && <>
        <div className={styles.stats}><div><b>{money(C.savings)}</b><small>savings (grows 2% every day)</small></div><div><b>{money(C.loan)}</b><small>loan (you can borrow up to {money(info.loanMax)})</small></div></div>
        <h3>💰 Savings</h3>
        <div className={styles.row2}>{[100, 1000].map(a => <button key={a} onClick={() => r(game.current.bankDo('deposit', a), 'Saved!')}>Put in {money(a)}</button>)}<button onClick={() => r(game.current.bankDo('deposit', S.money), 'Saved!')}>Put in everything</button>{[100, 1000].map(a => <button key={'w' + a} onClick={() => r(game.current.bankDo('withdraw', a))}>Take out {money(a)}</button>)}<button onClick={() => r(game.current.bankDo('withdraw', C.savings))}>Take out all</button></div>
        <h3>📝 Loans</h3>
        <p className={styles.small}>Borrow money to buy something big now. Every night 10% gets paid back automatically, plus a little extra for the bank.</p>
        <div className={styles.row2}>{[1000, 5000].map(a => <button key={a} onClick={() => r(game.current.bankDo('borrow', a), '💵 Here you go!')}>Borrow {money(a)}</button>)}<button onClick={() => r(game.current.bankDo('repay', C.loan), '✅ All paid back!')}>Pay it all back</button></div>
      </>}
      {kind === 'cityhall' && (!C.mayor ? <>
        <p className={styles.bigLine}>🗳️ Run for mayor!</p>
        <p className={styles.small}>The mayor runs Maple Street and collects taxes from all the other shops. {C.campaign ? 'Your campaign is running. The city votes tomorrow morning!' : info.mayorWhy.length ? `First you need to ${info.mayorWhy.join(', ')}.` : 'You can run! A campaign costs $1,000. The better your shop (stars) and the more you own, the more votes you get.'}</p>
        {!C.campaign && <button className={styles.big} disabled={info.mayorWhy.length > 0} onClick={() => r(game.current.runForMayor(), '🗳️ Vote for you!')}>🗳️ Start my campaign {priceOf(1000) ? '($1,000)' : ''}</button>}
      </> : <>
        <p className={styles.bigLine}>Hello, Mayor {S.name}! 🎖️</p>
        <p className={styles.small}>City happiness: <b>{Math.round(C.happy)}%</b>. Higher taxes = more money for you, but the city gets grumpier. If happiness drops below 30%, they'll vote you out!</p>
        <div className={styles.row2}><button onClick={() => { game.current.setTax(C.tax - 1); f(n => n + 1) }}>−</button><b>Taxes: {C.tax}%</b><button onClick={() => { game.current.setTax(C.tax + 1); f(n => n + 1) }}>+</button><small>about {money(info.taxPreview)} a day</small></div>
        <button className={styles.big} onClick={() => r(game.current.festival(), '🎪 Party time!')}>🎪 Throw a city festival {priceOf(500) ? '($500)' : ''}</button>
        <p className={styles.small}>Playgrounds and fire stations (on the building lots) make the city happier too.</p>
      </>)}
      {kind === 'rival' && (C.rival ? <p className={styles.bigLine}>MegaMart is yours! It makes you $600 every day. 🎉</p> : <>
        <p className={styles.small}>MegaMart is your big rival. Sometimes it has sales, and then customers are pickier about your prices. Keep your shop great to win!</p>
        <p className={styles.small}>Or… buy them out. 😎</p>
        <button className={styles.big} onClick={() => { const x = game.current.buyRival(); r(x); if (x.ok) close() }}>💼 Buy MegaMart {priceOf(30000) ? '($30,000)' : '(free)'}</button>
      </>)}
      {kind === 'lot' && <div className={styles.cards}>{Object.entries(LOT_TYPES).map(([k, T]) => <button key={k} className={styles.card} onClick={() => { const x = game.current.buildLot(id, k); r(x); if (x.ok) close() }}><span className={styles.em}>{T.emoji}</span><b>{T.name}</b><small>{priceOf(T.cost) ? money(T.cost) : 'free'}</small><small className={styles.cardDesc}>{T.income ? `makes ${money(T.income)} a day` : T.does}</small></button>)}</div>}
      {msg && <p className={styles.warn}>{msg}</p>}
    </div></div>
  )
}

// ── online: host your shop, or join a friend's ──
function Online({ save, onExit }) {
  const [role, setRole] = useState(null)
  const [code, setCode] = useState('')
  const [name, setName] = useState(save?.name || '')
  const [mode, setMode] = useState('help')
  const [shopName, setShopName] = useState(save?.shop || '')
  const [status, setStatus] = useState('')
  const [net, setNet] = useState(null)
  const [gsave, setGsave] = useState(null)
  const [gkey, setGkey] = useState(0)
  const link = useRef(null)
  useEffect(() => () => link.current?.close(), [])
  function host() {
    if (!save) { setStatus('Start a shop first (on the main screen), then you can host it.'); return }
    setRole('host'); setStatus('Making a room…')
    link.current = hostRoom({ onReady: (c) => { setCode(c); setStatus(''); setNet({ role: 'host', link: link.current }) }, onError: () => setStatus("Couldn't make a room. Check the internet and try again.") })
  }
  function join() {
    setRole('guest'); setStatus('Joining…')
    let started = false
    link.current = joinRoom(code, {
      onOpen: () => { link.current.send({ t: 'hello', to: 'host', name: name.trim() || 'Friend', mode, shop: shopName.trim() }); setStatus('Walking over to the shop…') },
      onMessage: (m) => { if (m.t === 'welcome' && !started) { started = true; setGsave(m.save); setNet({ role: 'guest', link: link.current, myId: link.current.id, mode: m.mode }) } },
      onClose: () => { setStatus('The room closed (the host left).'); setNet(null); setGsave(null); setRole(null) },
      onError: () => { setStatus("Couldn't find that room. Check the code."); setRole(null) },
    })
  }
  if (net && net.role === 'host') return <Play save={save} net={net} roomCode={code} onExit={() => { link.current?.close(); onExit() }} />
  if (net && net.role === 'guest' && gsave) return <Play key={gkey} save={gsave} net={net} onLayout={(s2) => { setGsave(s2); setGkey(k => k + 1) }} onExit={() => { link.current?.close(); onExit() }} />
  return (
    <div className={styles.title}>
      <div className={styles.titleBox}>
        <button className={styles.ghost} onClick={() => { link.current?.close(); onExit() }}>← Back</button>
        <h1>Play <span>online</span></h1>
        {!role && <>
          <p className={styles.lede}>One person hosts their shop and gets a 4-letter code. Friends type the code to come in!</p>
          <button className={styles.big} disabled={!save} onClick={host}>🏠 Host my shop {save ? <small>{save.shop}</small> : <small>start a shop first</small>}</button>
          <div className={styles.newShop}>
            <h3>Join a friend</h3>
            <label>Your name <input id="ty-oname" maxLength={14} value={name} onChange={e => setName(e.target.value)} placeholder="Friend" /></label>
            <label>Room code <input id="ty-code" maxLength={4} value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="ABCD" /></label>
            <div className={styles.row2}>{[['help', '🧑‍🔧 Help in their shop'], ['shop', '🛒 Shop at their store'], ['next', '🏪 My shop next door']].map(([k, l]) => <button key={k} className={mode === k ? styles.on : ''} onClick={() => setMode(k)}>{l}</button>)}</div>
            {mode === 'next' && <label>Your shop's name <input id="ty-oshop" maxLength={22} value={shopName} onChange={e => setShopName(e.target.value)} placeholder="My Shop" /></label>}
            <p className={styles.small}>{mode === 'help' ? 'Carry boxes, stock shelves, scan at the register and clean up. All the money goes to the shop owner.' : mode === 'shop' ? 'You get $200 of pocket money. Take things off the shelves, then pay at the counter!' : "Your shop's name goes up on the building next door, and you can walk around and help."}</p>
            <button className={styles.big} disabled={code.length < 4} onClick={join}>🚪 Join</button>
          </div>
        </>}
        {role === 'host' && <p className={styles.lede}>Room code: <b>{code || '…'}</b></p>}
        {status && <p className={styles.warn}>{status}</p>}
      </div>
    </div>
  )
}
function GuestPhone({ S, game, close, onExit }) {
  const [, f] = useState(0)
  const me = game.current?.net.me() || { bag: [], wallet: 0, mode: 'help' }
  return (
    <div className={styles.wrap}><div className={`${styles.panel} ${styles.elev}`}>
      <div className={styles.panelHead}><h2>📱 Visiting {S.shop}</h2><button className={styles.x} onClick={close}>✕</button></div>
      {me.mode === 'shop' ? <>
        <p className={styles.bigLine}>💵 Pocket money: {money(me.wallet)}</p>
        <p className={styles.small}>In your bag: {me.bag.map(b => PROD[b.p].emoji).join(' ') || 'nothing yet'} · total {money(me.bag.reduce((a, b) => a + b.price, 0))}</p>
        <p className={styles.small}>Look at a shelf and press E to take something. Then go to the counter and press E on the register to pay.</p>
        {me.bag.length > 0 && <button className={styles.ghost} onClick={() => { game.current.net.putBack(); setTimeout(() => f(n => n + 1), 300) }}>↩️ Put the last thing back</button>}
      </> : <p className={styles.small}>🧑‍🔧 You're helping! Pick up boxes (E), stock shelves (click), scan things at the register, clean up messes, and flip the OPEN sign. Press G to put a box down.</p>}
      <button className={styles.ghost} onClick={onExit}>🚪 Leave the room</button>
    </div></div>
  )
}
