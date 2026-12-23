// ── Rabbit Hole ────────────────────────────────────────────────────────
// Designed by a 6-year-old: you start playing a little mini-game (random
// every time) — then an ad pops up. Ignore it and more ads keep popping up
// until you HAVE to click one. When you do, you go where the ad says: a
// (very silly, completely pretend) store that sells whatever super random
// thing the ad was for. Then the ads start again. Down, and down, and down…

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './RabbitHole.module.css'
import { SAVE_KEY, TEMPLATES, makeGame, pickProduct, AD_STYLES, AD_TEXT, BOTTOM_DEPTH, makeStore, START_BUCKS, VISIT_BONUS } from './stuff.js'
import { earn } from '../../hub/coins.js'
import { devPrice } from '../../shared/devUnlock.js'

const START_THINGS = [
  { name: 'Balloons', emoji: '🎈', color: '#ff6a8a' }, { name: 'Apples', emoji: '🍎', color: '#ff5a4a' }, { name: 'Stars', emoji: '⭐', color: '#ffe14a' },
  { name: 'Fish', emoji: '🐟', color: '#6ac8ff' }, { name: 'Cupcakes', emoji: '🧁', color: '#ffb8d8' }, { name: 'Frogs', emoji: '🐸', color: '#8ae06a' },
]
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const R = (a, b) => a + Math.random() * (b - a)
function loadSave() { const d = { best: 0, clicked: 0, seen: [], bucks: START_BUCKS, stuff: [] }; try { return { ...d, ...JSON.parse(localStorage.getItem(SAVE_KEY)) } } catch { return d } }
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

// ── tiny sounds ──
let actx = null
const beep = (f, d = 0.1, type = 'square', vol = 0.06, slide = 0, delay = 0) => {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (actx.state === 'suspended') actx.resume()
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02)
  } catch { /* no sound */ }
}
const SFX = {
  pop: () => beep(800, 0.08, 'triangle', 0.08, 600), good: () => beep(880, 0.08, 'triangle', 0.07, 300), bad: () => beep(180, 0.25, 'sawtooth', 0.07, -80), cart: () => [660, 880].forEach((f, i) => beep(f, 0.07, 'triangle', 0.07, 0, i * 0.07)), cash: () => [1047, 1319, 1568, 2093].forEach((f, i) => beep(f, 0.09, 'triangle', 0.07, 0, i * 0.07)), bonk: () => beep(220, 0.1, 'square', 0.08, -100),
  flap: () => beep(500, 0.06, 'triangle', 0.05, 200), beep0: () => beep(330, 0.3, 'sine', 0.1), beep1: () => beep(440, 0.3, 'sine', 0.1), beep2: () => beep(550, 0.3, 'sine', 0.1), beep3: () => beep(660, 0.3, 'sine', 0.1),
  ad: () => { beep(1200, 0.05, 'square', 0.05); beep(1500, 0.05, 'square', 0.05, 0, 0.06) }, close: () => beep(600, 0.05, 'square', 0.04),
  multiply: () => [0, 0.06, 0.12].forEach(d => beep(900 + d * 2000, 0.05, 'square', 0.05, 0, d)),
  fall: () => beep(900, 2.2, 'sine', 0.08, -800), land: () => [523, 659, 784].forEach((f, i) => beep(f, 0.12, 'triangle', 0.08, 0, i * 0.08)),
}

export default function RabbitHole() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [depth, setDepth] = useState(0)
  const [trail, setTrail] = useState([])
  const [game, setGame] = useState(null) // { kind, thing, key }
  const [ads, setAds] = useState([])
  const [going, setGoing] = useState(null) // the product you're falling towards
  const [store, setStore] = useState(null)
  const [showStuff, setShowStuff] = useState(false)
  const adsRef = useRef([]); adsRef.current = ads
  const timer = useRef({ next: 8, every: 2.4 })

  const startGame = useCallback((thing, d, prevKind) => {
    const kind = pick(TEMPLATES.filter(k => k !== prevKind))
    setGame({ kind, thing, key: Math.random() })
    setAds([])
    timer.current = { next: Math.max(3.5, R(6, 10) - d * 0.3), every: Math.max(0.7, 1.9 - d * 0.07) }
    setScreen('play')
  }, [])
  const begin = () => { setDepth(0); setTrail([]); startGame(pick(START_THINGS), 0) }
  const openStore = useCallback((product, d) => {
    setStore(makeStore(product)); setAds([])
    timer.current = { next: Math.max(6, R(11, 15) - d * 0.3), every: Math.max(0.7, 1.9 - d * 0.07) }
    setSave(sv => { const n = { ...sv, bucks: sv.bucks + VISIT_BONUS }; writeSave(n); return n }) // a little welcome bonus at every store
    setScreen('store')
  }, [])

  // ── ads keep coming ──
  const spawnAd = useCallback((d) => {
    const product = pickProduct(d, adsRef.current[adsRef.current.length - 1]?.product.name)
    const style = pick(AD_STYLES)
    const w = style === 'banner' || style === 'scroll' ? R(420, 620) : style === 'tiny' ? 170 : R(250, 330)
    const h = style === 'banner' || style === 'scroll' ? 96 : style === 'tiny' ? 110 : R(200, 260)
    const vw = window.innerWidth, vh = window.innerHeight
    const ad = { id: Math.random(), product, style, x: R(10, Math.max(20, vw - w - 10)), y: R(60, Math.max(70, vh - h - 10)), w, h, text: pick(AD_TEXT[style]), xMode: pick(['normal', 'multiply', 'multiply', 'runs', 'fake']), xMoves: 0, xPos: 'tr', wobble: d >= 5 }
    SFX.ad()
    setAds(a => [...a, ad])
  }, [])
  useEffect(() => {
    if (screen !== 'play' && screen !== 'store') return
    const id = setInterval(() => {
      const T = timer.current
      T.next -= 0.1
      if (T.next <= 0) { T.next = adsRef.current.length ? T.every : T.every * 2; if (adsRef.current.length < 16) spawnAd(depth); T.every = Math.max(0.5, T.every * 0.9) }
    }, 100)
    return () => clearInterval(id)
  }, [screen, depth, spawnAd])

  const closeAd = (ad, e) => {
    e.stopPropagation()
    if (ad.xMode === 'fake') { clickAd(ad); return } // the X was part of the ad!
    if (ad.xMode === 'runs' && ad.xMoves < 3) { SFX.close(); setAds(a => a.map(x => (x.id === ad.id ? { ...x, xMoves: x.xMoves + 1, xPos: pick(['tl', 'bl', 'br', 'mid', 'tr'].filter(p => p !== x.xPos)) } : x))); return } // the X runs away
    SFX.close()
    setAds(a => a.filter(x => x.id !== ad.id))
    if (ad.xMode === 'multiply' || ad.xMode === 'runs') { SFX.multiply(); setTimeout(() => { spawnAd(depth); spawnAd(depth) }, 150) } // closing it makes MORE
    timer.current.next = Math.min(timer.current.next, 0.7) // closing one just makes the next one come sooner
  }
  const clickAd = (ad) => {
    // down the rabbit hole you go
    SFX.fall()
    const d = depth + 1
    setGoing(ad.product); setAds([]); setScreen('fall')
    setSave(s => { const n = { ...s, clicked: s.clicked + 1, best: Math.max(s.best, d), seen: [...new Set([...s.seen, ad.product.name])] }; writeSave(n); return n })
    if (d === 10) earn('rabbit-hole-10', 25)
    if (d === BOTTOM_DEPTH) earn('rabbit-hole-bottom', 50)
    setTimeout(() => {
      setDepth(d); setTrail(t => [...t, ad.product])
      SFX.land()
      if (d === BOTTOM_DEPTH) setScreen('bottom')
      else openStore(ad.product, d)
    }, 2900)
  }

  if (screen === 'title') return (
    <div className={styles.page}><div className={styles.title}>
      <div className={styles.rabbit}>🐇</div>
      <h1 className={styles.logo}>RABBIT HOLE</h1>
      <p className={styles.tag}>Play a little game. Just a little one. What could go wrong?</p>
      <button className={styles.bigBtn} onClick={begin}>Play</button>
      {save.best > 0 && <p className={styles.small}>Deepest you've fallen: {save.best} ads deep · ads clicked: {save.clicked} · weird stores visited: {save.seen.length}</p>}
      {save.stuff.length > 0 && <button className={styles.btn} onClick={() => setShowStuff(true)}>🛍️ Your Stuff ({save.stuff.length})</button>}
      {showStuff && <StuffBox stuff={save.stuff} onClose={() => setShowStuff(false)} />}
      <Link className={styles.back} to="/">← Back to GameHub</Link>
    </div></div>
  )
  if (screen === 'fall') return <Falling product={going} depth={depth + 1} />
  if (screen === 'bottom') return (
    <div className={styles.page + ' ' + styles.bottomPage}><div className={styles.title}>
      <div className={styles.rabbit}>🐇</div>
      <h1 className={styles.logo}>THE BOTTOM</h1>
      <p className={styles.tag}>You fell {BOTTOM_DEPTH} ads deep and reached the bottom of the rabbit hole. Down here it's… just more rabbit hole.</p>
      <Trail trail={trail} />
      <p className={styles.small}>+50 GameHub coins!</p>
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => openStore(pick(trail), depth)}>Keep falling</button><button className={styles.btn} onClick={() => setScreen('title')}>Climb out</button></div>
    </div></div>
  )
  const blocked = ads.length >= 6
  const buy = (items) => { const cost = devPrice(items.reduce((a, i) => a + i.price, 0)); if (cost > save.bucks) return false; setSave(sv => { const n = { ...sv, bucks: sv.bucks - cost, stuff: [...sv.stuff, ...items.map(i => ({ name: i.name, emoji: i.emoji, badge: i.badge || null }))] }; writeSave(n); return n }); SFX.cash(); return true }
  if (screen === 'store') return (
    <div className={styles.page} style={{ filter: depth >= 8 ? `hue-rotate(${(depth - 7) * 25}deg)` : undefined }}>
      <div className={styles.hud}>
        <span className={styles.depth}>🕳️ {depth} ad{depth > 1 ? 's' : ''} deep</span>
        <span className={styles.where}>🐰 Rabbit Bucks: <b className={styles.bucks}>{save.bucks}</b></span>
        <button className={styles.btn} onClick={() => setShowStuff(true)}>🛍️ Your Stuff ({save.stuff.length})</button>
        <button className={styles.btn} onClick={() => setScreen('title')}>Quit</button>
      </div>
      <Store key={store.url} store={store} bucks={save.bucks} onBuy={buy} />
      {blocked && <div className={styles.blocked}>So… many… ads. You can't even see the store anymore!<br />(You're going to have to click one.)</div>}
      {ads.map(ad => <Ad key={ad.id} ad={ad} onClick={() => clickAd(ad)} onClose={(e) => closeAd(ad, e)} />)}
      {trail.length > 0 && <Trail trail={trail} small />}
      {showStuff && <StuffBox stuff={save.stuff} onClose={() => setShowStuff(false)} />}
    </div>
  )
  return (
    <div className={styles.page} style={{ filter: depth >= 8 ? `hue-rotate(${(depth - 7) * 25}deg)` : undefined }}>
      <div className={styles.hud}>
        <span className={styles.depth}>🕳️ {depth === 0 ? 'Not down the rabbit hole (yet)' : `${depth} ad${depth > 1 ? 's' : ''} deep`}</span>
        <span className={styles.where}>{game.thing.emoji} {game.thing.name}</span>
        <button className={styles.btn} onClick={() => setScreen('title')}>Quit</button>
      </div>
      <Game key={game.key} game={game} paused={blocked} />
      {blocked && <div className={styles.blocked}>So… many… ads. You can't see the game anymore!<br />(You're going to have to click one.)</div>}
      {ads.map(ad => <Ad key={ad.id} ad={ad} onClick={() => clickAd(ad)} onClose={(e) => closeAd(ad, e)} />)}
      {trail.length > 0 && <Trail trail={trail} small />}
    </div>
  )
}

function Trail({ trail, small }) {
  return <div className={small ? styles.trailSmall : styles.trail}>{trail.map((p, i) => <span key={i}>{i > 0 && ' → '}{p.emoji}{!small && ` ${p.name}`}</span>)}</div>
}

// ── one ad ──
function Ad({ ad, onClick, onClose }) {
  const P = ad.product
  return (
    <div className={`${styles.ad} ${styles['ad_' + ad.style]} ${ad.wobble ? styles.wobble : ''}`} style={{ left: ad.x, top: ad.y, width: ad.w, height: ad.h, '--c': P.color }} onClick={onClick}>
      <button className={`${styles.adX} ${styles['x_' + ad.xPos]} ${ad.xMode === 'fake' ? styles.adXFake : ''}`} onClick={onClose} aria-label="close ad">✕</button>
      {ad.style === 'winner' && <div className={styles.adSmall}>{ad.text}</div>}
      {(ad.style === 'popup' || ad.style === 'flash') && <div className={styles.adHead}>{ad.text}</div>}
      {ad.style === 'spin' && <div className={styles.wheel}>🎡</div>}
      <div className={styles.adBody}>
        <span className={styles.adEmoji}>{P.emoji}</span>
        <div><b>{P.name}</b>{ad.style !== 'tiny' && <small>{P.tag}</small>}</div>
      </div>
      {ad.style === 'tiny' ? <small>{ad.text}</small> : <div className={styles.adCta}>{ad.style === 'spin' ? ad.text : ad.style === 'banner' || ad.style === 'scroll' ? ad.text : 'CLICK HERE ➜'}</div>}
    </div>
  )
}

// ── falling down the rabbit hole ──
function Falling({ product, depth }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, x = c.getContext('2d'); let raf = 0, t = 0, last = performance.now()
    const bits = Array.from({ length: 40 }, () => ({ a: Math.random() * 6.28, r: Math.random(), z: Math.random(), e: Math.random() < 0.6 ? product.emoji : pick(['🕳️', '🐇', '⏰', '🎩', '🃏', '🔑']) }))
    const frame = (now) => {
      raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
      const W = c.width = c.clientWidth, H = c.height = c.clientHeight, cx = W / 2, cy = H / 2
      x.fillStyle = '#0c0814'; x.fillRect(0, 0, W, H)
      for (let i = 12; i > 0; i--) { const k = ((i - t * 3) % 12 + 12) % 12; const r = (12 - k) * Math.max(W, H) / 10; x.strokeStyle = `hsl(${(k * 30 + t * 120) % 360},70%,${30 + k * 3}%)`; x.lineWidth = 6; x.beginPath(); x.ellipse(cx, cy, r, r * 0.8, t * 0.3, 0, 7); x.stroke() }
      for (const b of bits) { b.z += dt * 0.6; if (b.z > 1) b.z -= 1; const r = b.z * b.z * Math.max(W, H) * 0.7; x.font = `${10 + b.z * 60}px serif`; x.textAlign = 'center'; x.globalAlpha = Math.min(1, b.z * 2); x.fillText(b.e, cx + Math.cos(b.a + t * 0.5) * r, cy + Math.sin(b.a + t * 0.5) * r); x.globalAlpha = 1 }
      x.save(); x.translate(cx, cy); x.rotate(t * 4); x.font = `${60 + Math.sin(t * 5) * 8}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🐇', 0, 0); x.restore()
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [product])
  return (
    <div className={styles.page}>
      <canvas ref={ref} className={styles.fallCanvas} />
      <div className={styles.fallText}>
        <div>Taking you to…</div>
        <b>{product.emoji} {product.name}</b>
        <div className={styles.loadBar}><i /></div>
        <small>{depth} ad{depth > 1 ? 's' : ''} deep</small>
      </div>
    </div>
  )
}

// ── the little game you're playing ──
function Game({ game, paused }) {
  const ref = useRef(null), pausedRef = useRef(paused); pausedRef.current = paused
  const [score, setScore] = useState(0)
  useEffect(() => {
    const c = ref.current, x = c.getContext('2d'), W = c.width, H = c.height
    const g = makeGame(game.kind, game.thing, W, H)
    const inp = { mx: W / 2, my: H / 2, click: false, flap: false, left: false, right: false }
    const pos = (e) => { const r = c.getBoundingClientRect(); inp.mx = (e.clientX - r.left) * W / r.width; inp.my = (e.clientY - r.top) * H / r.height }
    const move = (e) => pos(e)
    const down = (e) => { pos(e); inp.click = true }
    const kd = (e) => { const k = e.key.toLowerCase(); if (k === ' ' || k === 'arrowup' || k === 'w') { inp.flap = true; e.preventDefault() } if (k === 'arrowleft' || k === 'a') inp.left = true; if (k === 'arrowright' || k === 'd') inp.right = true }
    const ku = (e) => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') inp.left = false; if (k === 'arrowright' || k === 'd') inp.right = false }
    c.addEventListener('mousemove', move); c.addEventListener('mousedown', down); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    let raf = 0, last = performance.now(), tick = 0
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const grad = x.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, game.thing.color); grad.addColorStop(1, '#2a1a4a'); x.fillStyle = grad; x.fillRect(0, 0, W, H)
      if (!pausedRef.current) g.update(dt, inp)
      g.draw(x, dt)
      if (g.sound) { (SFX[g.sound] || (() => {}))(); g.sound = null }
      inp.click = false; inp.flap = false
      tick += dt; if (tick > 0.1) { tick = 0; setScore(g.showScore()) }
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); c.removeEventListener('mousemove', move); c.removeEventListener('mousedown', down); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [game])
  const g0 = makeGame(game.kind, game.thing, 1, 1)
  return (
    <div className={styles.gameWrap}>
      <div className={styles.gameTitle}><b>{g0.title}</b><span>{g0.hint}</span><span className={styles.score}>Score: {score}</span></div>
      <canvas ref={ref} width={640} height={440} className={styles.canvas} />
    </div>
  )
}

// ── a store that sells exactly the thing from the ad ──
function Store({ store, bucks, onBuy }) {
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [msg, setMsg] = useState(null)
  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(null), 1800) }
  const add = (it) => { if (it.silly) { SFX.bad(); flash(`You don't have ${it.silly}!`); return } setCart(c => [...c, it]); SFX.cart(); flash(`🛒 Added ${it.name}!`) }
  const total = cart.reduce((a, i) => a + i.price, 0)
  const checkout = () => { if (!cart.length) return; if (!onBuy(cart)) { SFX.bad(); flash('Not enough Rabbit Bucks! (Every new store gives you a welcome bonus.)'); return } setReceipt(cart); setCart([]); setCartOpen(false) }
  const P = store.product, M = store.main
  const card = (it, big) => (
    <div key={it.id} className={big ? styles.mainCard : styles.itemCard}>
      <div className={styles.itemPic} style={{ background: P.color }}><span>{it.emoji}</span>{it.badge && <i>{it.badge}</i>}{M.sale && big && <em>SALE!</em>}</div>
      <div className={styles.itemInfo}>
        <b>{it.name}</b>
        <small>{it.desc}</small>
        <span className={styles.stars}>{'★'.repeat(3 + (it.name.length % 3))}{'☆'.repeat(2 - (it.name.length % 3))} <small>({(it.name.length * 137) % 9000 + 12} reviews)</small></span>
        <span className={styles.price}>{it.silly ? it.silly : <>🐰 {it.price}{big && M.sale && <s>🐰 {it.price * 3}</s>}</>}</span>
        <button className={styles.addBtn} onClick={() => add(it)}>{big ? 'ADD TO CART' : 'Add to cart'}</button>
      </div>
    </div>
  )
  return (
    <div className={styles.browser}>
      <div className={styles.chrome}><span className={styles.dots}><i /><i /><i /></span><div className={styles.urlBar}>🔒 {store.url}</div><button className={styles.cartBtn} onClick={() => setCartOpen(o => !o)}>🛒 {cart.length}</button></div>
      <div className={styles.site}>
        <div className={styles.siteBanner}>{store.banner}</div>
        <header className={styles.siteHead} style={{ background: P.color }}><span>{P.emoji}</span><h1>{store.name}</h1><small>"{P.tag}"</small></header>
        {card(M, true)}
        <h2>You might also like</h2>
        <div className={styles.itemGrid}>{store.items.map(it => card(it, false))}</div>
        <h2>Customer reviews</h2>
        <div className={styles.reviews}>{store.reviews.map((r, i) => <div key={i} className={styles.review}><b>{r.who}</b> <span className={styles.stars}>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span><p>{r.text}</p></div>)}</div>
        <footer className={styles.siteFoot}>© {store.name}. All rights reserved. Some wrongs reserved too. This is a pretend store: nothing here is real, and Rabbit Bucks aren't real money. (Probably.)</footer>
      </div>
      {cartOpen && (
        <div className={styles.cart}>
          <h3>🛒 Your cart</h3>
          {cart.length === 0 ? <p>It's empty. Like a sock with no foot.</p> : cart.map((it, i) => <div key={i} className={styles.cartRow}><span>{it.emoji}{it.badge}</span><span>{it.name}</span><b>🐰 {it.price}</b><button onClick={() => setCart(c => c.filter((_, j) => j !== i))}>✕</button></div>)}
          <div className={styles.cartTotal}>Total: 🐰 {total} <small>(you have 🐰 {bucks})</small></div>
          <button className={styles.addBtn} disabled={!cart.length} onClick={checkout}>CHECK OUT</button>
        </div>
      )}
      {msg && <div className={styles.toast}>{msg}</div>}
      {receipt && (
        <div className={styles.receiptWrap} onClick={() => setReceipt(null)}><div className={styles.receipt}>
          <h3>🧾 THANK YOU FOR YOUR ORDER!</h3>
          {receipt.map((it, i) => <div key={i}>{it.emoji} {it.name} …… 🐰 {it.price}</div>)}
          <p>Estimated delivery: {DELIVERY[(receipt.length + receipt[0].name.length) % DELIVERY.length]}</p>
          <small>Your new stuff is in 🛍️ Your Stuff. (Click to close.)</small>
        </div></div>
      )}
    </div>
  )
}
const DELIVERY = ['next Tuesday (in the year 3024)', 'whenever the goose feels like it', 'yesterday', 'in 4 to 6 business centuries', "it's already behind you"]
function StuffBox({ stuff, onClose }) {
  return (
    <div className={styles.receiptWrap} onClick={onClose}><div className={styles.stuffBox} onClick={e => e.stopPropagation()}>
      <h3>🛍️ Your Stuff ({stuff.length})</h3>
      {stuff.length === 0 ? <p>Nothing yet. Go buy something weird!</p> : <div className={styles.stuffGrid}>{stuff.map((it, i) => <div key={i} title={it.name}><span>{it.emoji}{it.badge && <i>{it.badge}</i>}</span><small>{it.name}</small></div>)}</div>}
      <button className={styles.bigBtn} onClick={onClose}>Close</button>
    </div></div>
  )
}
