// ── Pebble Valley: an 8-bit farming life in a cozy valley town ──
// Part 1: the farm and the town, crops and seasons, tools, selling, the market, townspeople, energy and the clock.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './PebbleValley.module.css'
import { pkey } from '../../hub/profiles.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { SEASONS, DAYS_PER_SEASON, DAY_START, DAY_END, MINUTES_PER_SECOND, CROPS, ITEMS, VILLAGERS, storeStock, itemName } from './data.js'
import { TS, MW, MH, BUILDINGS, BIN, makeWorld, solidTile, nearWater, isFarm, tileAt, T, rng } from './world.js'
import { drawTile, drawObj, drawBuilding, drawBin, drawTilled, drawCrop, drawPerson, drawIconAt, icon, px } from './pixel.js'

const VW = 384, VH = 216, SCALE = 2.5
const KEY = () => pkey('pebble-valley')
const SLOTS = 24, MAX_ENERGY = 270, CAN_MAX = 40
const SHIRTS = ['#e8503a', '#3a7ae8', '#3aa84a', '#f4c82a', '#c85aff', '#ff8ab8', '#3ac8c8', '#f0f0f0']
const HAIRS = ['#3a2a1a', '#8a5a2a', '#f0d070', '#c83a2a', '#1a1a2a', '#e8e8f0', '#5a3ab8', '#3a8a5a']
const SKINS = ['#f8d8b8', '#f0c8a0', '#d8a878', '#b88050', '#8a5a3a', '#5a3a2a']
const timeText = (m) => { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60 / 10) * 10; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }
const hearts = (pts) => Math.min(10, Math.floor(pts / 100))

function freshSave(look, name) {
  const W = makeWorld()
  const inv = Array(SLOTS).fill(null)
  ;['hoe', 'can', 'axe', 'pick', 'scythe'].forEach((id, k) => { inv[k] = { id, n: 1 } })
  inv[5] = { id: 'turnip_seed', n: 15 }
  return { v: 1, name, look, day: 1, season: 0, year: 1, money: 500, energy: MAX_ENERGY, inv, sel: 0, water: CAN_MAX, farm: {}, objs: [...W.objs.entries()].map(([k, o]) => [k, o.kind, o.hp]), friends: {}, weather: 'sun', time: DAY_START, x: 5.5 * TS, y: 8.5 * TS, dir: 0, totalEarned: 0 }
}
const loadSave = () => { try { return JSON.parse(localStorage.getItem(KEY())) } catch { return null } }
const writeSave = (S) => { try { localStorage.setItem(KEY(), JSON.stringify(S)) } catch { /* ignore */ } }

export default function PebbleValley() {
  const [save, setSave] = useState(loadSave)
  const [screen, setScreen] = useState('title')
  return (
    <div className={styles.page}>
      {screen === 'title' && <Title save={save} onContinue={() => { unlockAudio(); setScreen('game') }} onNew={() => { unlockAudio(); setScreen('create') }} />}
      {screen === 'create' && <Create onDone={(look, name) => { const S = freshSave(look, name); writeSave(S); setSave(S); setScreen('game') }} onBack={() => setScreen('title')} />}
      {screen === 'game' && save && <Game initial={save} onQuit={(S) => { writeSave(S); setSave(S); setScreen('title') }} />}
    </div>
  )
}

function Title({ save, onContinue, onNew }) {
  return (
    <div className={styles.panel}>
      <h1 className={styles.logo}>PEBBLE VALLEY</h1>
      <p>Your grandpa left you his old farm in a cozy little valley town. Clear the land, grow crops through the seasons, sell your harvest, and make friends with everyone in town!</p>
      <div className={styles.row}>
        {save && <button className={styles.big} onClick={onContinue}>Continue ({SEASONS[save.season]} {save.day}, year {save.year})</button>}
        <button className={save ? styles.ghost : styles.big} onClick={() => { if (!save || window.confirm('Start a brand new farm? Your old farm will be replaced.')) onNew() }}>New farm</button>
      </div>
      <p className={styles.small}>Walk: WASD or arrows · Use your tool / talk / open: Space · Pick a tool: 1-9 or click · Inventory: I · Sleep in your bed to save</p>
      <p className={styles.small}>Coming next: animals, fishing, the mine, crafting and cooking (Part 2), then festivals, building and weddings (Part 3).</p>
      <Link to="/" className={styles.ghost}>Back to GameHub</Link>
    </div>
  )
}
function Create({ onDone, onBack }) {
  const [look, setLook] = useState({ shirt: SHIRTS[0], hair: HAIRS[0], skin: SKINS[1], pants: '#3a4a8a', long: false }), [name, setName] = useState('Farmer')
  const ref = useRef(null)
  useEffect(() => { const g = ref.current.getContext('2d'); g.imageSmoothingEnabled = false; let f = 0; const iv = setInterval(() => { f++; g.clearRect(0, 0, 32, 32); drawPerson(g, 16, 28, look, 0, Math.floor(f / 3) % 2) }, 120); return () => clearInterval(iv) }, [look])
  const row = (label, list, k) => <div className={styles.pickRow}><span>{label}</span>{list.map(c => <button key={c} className={look[k] === c ? styles.on : ''} style={{ background: c }} onClick={() => setLook({ ...look, [k]: c })} />)}</div>
  return (
    <div className={styles.panel}>
      <h2>Make your farmer</h2>
      <canvas ref={ref} width="32" height="32" className={styles.preview} />
      <label className={styles.name}>Name <input value={name} maxLength={12} onChange={e => setName(e.target.value)} /></label>
      {row('Shirt', SHIRTS, 'shirt')}{row('Hair', HAIRS, 'hair')}{row('Skin', SKINS, 'skin')}
      <div className={styles.row}><button className={look.long ? styles.big : styles.ghost} onClick={() => setLook({ ...look, long: !look.long })}>Long hair</button></div>
      <div className={styles.row}><button className={styles.ghost} onClick={onBack}>Back</button><button className={styles.big} onClick={() => onDone(look, name.trim() || 'Farmer')}>Start farming!</button></div>
    </div>
  )
}

function Game({ initial, onQuit }) {
  const ref = useRef(null)
  const S = useRef(null)
  const [, setTick] = useState(0) // re-render the HUD now and then
  const [ui, setUi] = useState(null) // { kind: 'talk' | 'shop' | 'sleep' | 'night' | 'inv' | 'msg', ... }
  const uiRef = useRef(null); uiRef.current = ui
  const [toast, setToast] = useState(null)
  const say = (text) => { setToast({ text, k: Math.random() }) }
  useEffect(() => { if (!toast) return; const tm = setTimeout(() => setToast(null), 2200); return () => clearTimeout(tm) }, [toast])
  // ── set up the world from the save ──
  if (!S.current) {
    const s = JSON.parse(JSON.stringify(initial))
    const W = makeWorld(); W.objs = new Map(s.objs.map(([k, kind, hp, item]) => [k, { kind, hp, item }]))
    const vill = VILLAGERS.map(V => ({ ...V, x: (V.home[0] + 0.5) * TS, y: (V.home[1] + 0.5) * TS, tx: null, ty: null, wait: Math.random() * 3, dir: 0, frame: 0 }))
    S.current = { s, W, vill, keys: {}, frame: 0, anim: 0, swing: 0, rain: [] }
  }
  const st = () => S.current.s
  const inv = () => st().inv
  const held = () => inv()[st().sel]
  const addItem = (id, n = 1) => { const I = inv(); const slot = I.findIndex(x => x && x.id === id && !ITEMS[id]?.tool); if (slot >= 0) { I[slot].n += n; return true } const e = I.findIndex(x => !x); if (e >= 0) { I[e] = { id, n }; return true } say('Your bag is full!'); return false }
  const takeHeld = (n = 1) => { const h = held(); if (!h) return; h.n -= n; if (h.n <= 0) inv()[st().sel] = null }
  const tired = (n) => { const s = st(); s.energy = Math.max(0, s.energy - n); if (s.energy === 0) say('You are SO tired... go to bed!') }

  // ── a new day ──
  const newDay = (passedOut) => {
    const s = st(), W = S.current.W
    let earned = 0; const sold = []
    for (const it of s.binItems || []) { const v = (ITEMS[it.id]?.sell || 0) * it.n; earned += v; sold.push(`${it.n} ${itemName(it.id)}`) }
    s.binItems = []; s.money += earned; s.totalEarned += earned
    if (earned) earn('pebble-valley:sell', Math.min(10, Math.floor(earned / 100)))
    // crops grow if they were watered
    for (const t of Object.values(s.farm)) { if (t.crop && !t.crop.dead && t.water) { t.crop.age++ } t.water = false }
    // the calendar
    s.day++; let newSeason = false
    if (s.day > DAYS_PER_SEASON) { s.day = 1; s.season = (s.season + 1) % 4; newSeason = true; if (s.season === 0) s.year++ }
    if (newSeason) for (const t of Object.values(s.farm)) if (t.crop && CROPS[t.crop.id].season !== s.season) t.crop.dead = true
    // tomorrow's weather (rain waters your crops for you)
    const R = rng(s.year * 1000 + s.season * 50 + s.day)
    s.weather = s.season === 3 ? (R() < 0.35 ? 'snow' : 'sun') : (R() < 0.22 && s.day !== 1 ? 'rain' : 'sun')
    if (s.weather === 'rain') for (const t of Object.values(s.farm)) if (t.tilled) t.water = true
    // weeds grow back a little, and fresh things to forage appear
    for (const [k, o] of W.objs) if (o.kind === 'forage') W.objs.delete(k)
    for (let n = 0; n < 8; n++) { const x = 2 + Math.floor(R() * 31), y = 9 + Math.floor(R() * 34), k = x + ',' + y; if (!solidTile(W, x, y) && !s.farm[k]?.tilled && tileAt(W, x, y) === T.GRASS) W.objs.set(k, { kind: 'weed', hp: 1 }) }
    const forage = Object.entries(ITEMS).filter(([, I]) => I.forage === s.season).map(([id]) => id)
    for (let n = 0; n < 7; n++) { const x = 38 + Math.floor(R() * 30), y = 4 + Math.floor(R() * 34), k = x + ',' + y; if (!solidTile(W, x, y) && tileAt(W, x, y) === T.GRASS) W.objs.set(k, { kind: 'forage', hp: 1, item: forage[Math.floor(R() * forage.length)] }) }
    s.energy = passedOut ? Math.floor(MAX_ENERGY / 2) : MAX_ENERGY
    s.time = DAY_START; s.x = 5.5 * TS; s.y = 8.5 * TS; s.dir = 0
    for (const V of S.current.vill) { V.x = (V.home[0] + 0.5) * TS; V.y = (V.home[1] + 0.5) * TS }
    s.objs = [...W.objs.entries()].map(([k, o]) => [k, o.kind, o.hp, o.item])
    writeSave(s)
    setUi({ kind: 'night', earned, sold, passedOut, newSeason })
  }

  // ── pressing Space: talk, open doors, ship, harvest, or use what you're holding ──
  const use = () => {
    const s = st(), W = S.current.W
    const fx = [0, 0, -1, 1][s.dir], fy = [1, -1, 0, 0][s.dir]
    const tx = Math.floor(s.x / TS) + fx, ty = Math.floor((s.y - 4) / TS) + fy, k = tx + ',' + ty
    const ptx = Math.floor(s.x / TS), pty = Math.floor((s.y - 4) / TS)
    const h = held()
    // a townsperson in front of you
    const V = S.current.vill.find(v => !v.hidden && Math.hypot(v.x - (s.x + fx * 12), v.y - (s.y + fy * 12)) < 16)
    if (V) { V.dir = [1, 0, 3, 2][s.dir]; talk(V); return }
    // doors
    const B = BUILDINGS.find(b => (b.door[0] === tx && b.door[1] - 1 === ty) || (b.door[0] === ptx && b.door[1] === pty && fy === -1))
    if (B) { door(B); return }
    // the shipping bin
    if (tx === BIN.x && ty === BIN.y) { if (h && !ITEMS[h.id]?.tool) { (s.binItems ||= []).push({ id: h.id, n: h.n }); say(`Put ${h.n} ${itemName(h.id)} in the bin. You'll get paid in the morning!`); inv()[s.sel] = null; sfx('click') } else say('The shipping bin: put your harvest in here to sell it.'); return }
    if (s.energy <= 0 && h && ITEMS[h.id]?.tool) { say('Too tired! Go to bed.'); return }
    const tile = s.farm[k], o = W.objs.get(k)
    // harvest a ripe crop with any tool
    if (tile?.crop && !tile.crop.dead && tile.crop.age >= CROPS[tile.crop.id].days) {
      const C = CROPS[tile.crop.id]
      if (addItem(tile.crop.id, tile.crop.id === 'blueberry' || tile.crop.id === 'cranberry' ? 3 : 1)) { sfx('win'); if (C.regrow) tile.crop.age = C.days - C.regrow; else tile.crop = null }
      return
    }
    if (o?.kind === 'forage') { if (addItem(o.item)) { W.objs.delete(k); sfx('click'); say(`Found a ${itemName(o.item)}!`) } return }
    if (!h) return
    S.current.swing = 0.25
    const id = h.id
    if (id === 'hoe') { if (isFarm(tx, ty) && !o && !tile?.tilled && tileAt(W, tx, ty) === T.GRASS) { s.farm[k] = { tilled: true, water: s.weather === 'rain' }; tired(2); sfx('tick') } else if (tile?.crop?.dead) { tile.crop = null; tired(1) } }
    else if (id === 'can') { if (nearWater(W, tx, ty) || nearWater(W, ptx, pty)) { s.water = CAN_MAX; say('Filled up your watering can!'); sfx('click') } else if (tile?.tilled && !tile.water) { if (s.water > 0) { tile.water = true; s.water--; tired(1); sfx('tick') } else say('Your watering can is empty. Fill it at the river!') } }
    else if (id === 'axe') { if (o && (o.kind === 'tree' || o.kind === 'log')) { o.hp--; tired(3); sfx('tick'); if (o.hp <= 0) { W.objs.delete(k); addItem('wood', o.kind === 'tree' ? 6 : 4); sfx('boom') } } else if (tile?.crop) { tile.crop = null; tired(1) } }
    else if (id === 'pick') { if (o?.kind === 'rock') { o.hp--; tired(3); sfx('tick'); if (o.hp <= 0) { W.objs.delete(k); addItem('stone', 2); sfx('boom') } } else if (tile?.tilled && !tile.crop) { delete s.farm[k]; tired(1) } }
    else if (id === 'scythe') { if (o?.kind === 'weed') { W.objs.delete(k); addItem('fiber', 1); tired(1); sfx('tick') } }
    else if (ITEMS[id]?.seed) { const cid = ITEMS[id].seed; if (tile?.tilled && !tile.crop) { if (CROPS[cid].season !== s.season) say(`${CROPS[cid].name} only grows in ${SEASONS[CROPS[cid].season]}!`); else { tile.crop = { id: cid, age: 0 }; takeHeld(); sfx('click') } } else if (!tile?.tilled) say('Dig the ground with your hoe first!') }
    else if (ITEMS[id]?.food) { s.energy = Math.min(MAX_ENERGY, s.energy + ITEMS[id].food); takeHeld(); say(`Yum! +${ITEMS[id].food} energy`); sfx('win') }
    setTick(x => x + 1)
  }
  const talk = (V) => {
    const s = st(), F = (s.friends[V.id] ||= { pts: 0, talk: -1, gift: -1 }), today = s.year * 1000 + s.season * 50 + s.day
    const h = held()
    if (h && !ITEMS[h.id]?.tool) { // a gift!
      if (F.gift === today) { setUi({ kind: 'talk', who: V, text: 'You already gave me something today. Thank you!' }); return }
      const love = V.love.includes(h.id), like = V.like.includes(h.id)
      F.pts += love ? 80 : like ? 45 : 20; F.gift = today; takeHeld(); V.heart = 2
      setUi({ kind: 'talk', who: V, text: love ? `A ${itemName(h.id)}?! I LOVE these! You're the best!` : like ? `Ooh, a ${itemName(h.id)}. Thank you so much!` : `Oh, a ${itemName(h.id)}. That's nice of you, thanks!` }); sfx('win'); return
    }
    if (F.talk !== today) { F.pts += 20; F.talk = today }
    const hh = hearts(F.pts), set = V.lines[hh < 2 ? 0 : hh < 5 ? 1 : 2]
    setUi({ kind: 'talk', who: V, text: set[Math.floor(Math.random() * set.length)] })
  }
  const door = (B) => {
    const s = st()
    if (B.id === 'house') { setUi({ kind: 'sleep' }); return }
    if (B.id === 'market') { if (s.time > 20 * 60 || s.time < 9 * 60) say('Rosa\'s Market is open from 9 am to 8 pm.'); else setUi({ kind: 'shop' }); return }
    setUi({ kind: 'talk', who: null, text: `${B.name}: the door is locked. (More of town opens up in Part 2 and Part 3!)` })
  }
  // ── the game loop ──
  useEffect(() => {
    const g = ref.current.getContext('2d'); g.imageSmoothingEnabled = false
    let raf, last = performance.now(), hudT = 0
    const kd = (e) => {
      const K = S.current.keys; K[e.code] = true
      if (uiRef.current) { if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') && (uiRef.current.kind === 'talk' || uiRef.current.kind === 'msg')) { setUi(null); e.preventDefault() } if (e.code === 'KeyI' || e.code === 'Escape') { if (uiRef.current.kind === 'inv' || uiRef.current.kind === 'shop') setUi(null) } return }
      if (e.code === 'Space' || e.code === 'KeyC') { e.preventDefault(); use() }
      if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); setUi({ kind: 'inv' }) }
      const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8, Digit0: 9 }[e.code]
      if (n !== undefined) { st().sel = n; setTick(x => x + 1) }
      if (e.code.startsWith('Arrow')) e.preventDefault()
    }
    const ku = (e) => { S.current.keys[e.code] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    const wheel = (e) => { const s = st(); s.sel = (s.sel + (e.deltaY > 0 ? 1 : 9)) % 10; setTick(x => x + 1) }
    const cv = ref.current; cv.addEventListener('wheel', wheel, { passive: true })
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const s = st(), W = S.current.W, K = S.current.keys, paused = !!uiRef.current
      S.current.anim += dt
      if (!paused) {
        // the clock
        s.time += dt * MINUTES_PER_SECOND
        if (s.time >= DAY_END) { newDay(true); return }
        // walking
        const dx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), dy = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0)
        const sp = (s.energy > 0 ? 70 : 40) * dt, l = Math.hypot(dx, dy) || 1
        if (dx || dy) {
          s.dir = dy > 0 ? 0 : dy < 0 ? 1 : dx < 0 ? 2 : 3
          if (dx && dy) s.dir = dx < 0 ? 2 : 3
          const nx = s.x + dx / l * sp, ny = s.y + dy / l * sp
          const blocked = (x, y) => [[-5, -3], [5, -3], [-5, 1], [5, 1]].some(([a, b]) => solidTile(W, Math.floor((x + a) / TS), Math.floor((y + b) / TS)))
          if (!blocked(nx, s.y)) s.x = nx; if (!blocked(s.x, ny)) s.y = ny
          S.current.frame += dt * 8
        }
        if (S.current.swing > 0) S.current.swing -= dt
        // the townspeople wander near their homes (and go inside at night)
        for (const V of S.current.vill) {
          V.hidden = s.time > 21 * 60 || s.time < 7 * 60
          if (V.heart > 0) V.heart -= dt
          if (V.tx === null) { V.wait -= dt; if (V.wait <= 0) { const R = Math.random; const x = V.home[0] + Math.floor(R() * 7) - 3, y = V.home[1] + Math.floor(R() * 5) - 2; if (!solidTile(W, x, y)) { V.tx = (x + 0.5) * TS; V.ty = (y + 0.5) * TS } V.wait = 2 + R() * 4 } }
          else { const ddx = V.tx - V.x, ddy = V.ty - V.y, d = Math.hypot(ddx, ddy); if (d < 2 || Math.hypot(V.x - s.x, V.y - s.y) < 14) { if (d < 2) V.tx = null } else { const mx = V.x + ddx / d * 28 * dt, my = V.y + ddy / d * 28 * dt; if (solidTile(W, Math.floor(mx / TS), Math.floor((my - 2) / TS))) V.tx = null; else { V.x = mx; V.y = my; V.frame += dt * 6; V.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx < 0 ? 2 : 3) : (ddy < 0 ? 1 : 0) } } }
        }
        // rain and snow
        if (s.weather !== 'sun' && S.current.rain.length < 120) S.current.rain.push({ x: Math.random() * VW, y: -5, v: s.weather === 'rain' ? 220 : 30 })
        for (const r of S.current.rain) { r.y += r.v * dt; r.x += (s.weather === 'snow' ? Math.sin(r.y * 0.05) * 10 : -40) * dt }
        S.current.rain = S.current.rain.filter(r => r.y < VH)
        if (s.weather === 'sun') S.current.rain = []
      }
      draw(g, S.current)
      hudT -= dt; if (hudT <= 0) { hudT = 0.25; setTick(x => x + 1) }
    }
    raf = requestAnimationFrame(loop)
    window.__pebble = S.current
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); cv.removeEventListener('wheel', wheel) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const s = st()
  const buy = (it) => { if (s.money < it.price) { say('Not enough money!'); return } if (addItem(it.id, 1)) { s.money -= it.price; sfx('click'); setTick(x => x + 1) } }
  const slot = (it, k, sel) => <button key={k} className={`${styles.slot} ${sel ? styles.sel : ''}`} onClick={() => { s.sel = k; setTick(x => x + 1) }} title={it ? itemName(it.id) : ''}>{it && <><img src={icon(it.id)} alt="" />{!ITEMS[it.id]?.tool && <b>{it.n}</b>}</>}{k < 10 && <i>{(k + 1) % 10}</i>}</button>
  const h = held()
  return (
    <div className={styles.gameWrap}>
      <canvas ref={ref} width={VW} height={VH} className={styles.canvas} />
      <div className={styles.clock}><b>{SEASONS[s.season]} {s.day}</b> <span>Year {s.year}</span><span>{timeText(s.time)}</span><span>{s.weather === 'rain' ? 'Rainy' : s.weather === 'snow' ? 'Snowy' : 'Sunny'}</span><b className={styles.gold}>{s.money}g</b></div>
      <div className={styles.energy}><div style={{ height: `${s.energy / MAX_ENERGY * 100}%`, background: s.energy < 60 ? '#e8503a' : '#5ac84a' }} /><small>E</small></div>
      <div className={styles.hotbar}>{inv().slice(0, 10).map((it, k) => slot(it, k, s.sel === k))}</div>
      <div className={styles.helper}>{h ? `${itemName(h.id)}${h.id === 'can' ? ` (${s.water}/${CAN_MAX} water)` : ''}` : 'Empty hands'}</div>
      {toast && <div key={toast.k} className={styles.toast}>{toast.text}</div>}
      {ui?.kind === 'talk' && <div className={styles.dialog} onClick={() => setUi(null)}>{ui.who && <b>{ui.who.name} {'♥'.repeat(hearts(s.friends[ui.who.id]?.pts || 0)) || ''}</b>}<p>{ui.text}</p><small>Space to close</small></div>}
      {ui?.kind === 'sleep' && <div className={styles.overlay}><div className={styles.panel}><h3>Go to bed?</h3><p>Sleep to end the day. Your game saves, your crops grow, and you get paid for what's in the shipping bin.</p><div className={styles.row}><button className={styles.big} onClick={() => newDay(false)}>Sleep</button><button className={styles.ghost} onClick={() => setUi(null)}>Not yet</button></div></div></div>}
      {ui?.kind === 'night' && <div className={styles.overlay}><div className={styles.panel}>
        <h3>{ui.passedOut ? 'You stayed up too late and fell asleep!' : 'Good night!'}</h3>
        {ui.newSeason && <p className={styles.big2}>It's the first day of {SEASONS[s.season]}!{s.season === 3 ? ' Nothing grows in winter, so explore and forage!' : ' New seeds are at the market.'}</p>}
        <p>{ui.earned ? <>You earned <b className={styles.gold}>{ui.earned}g</b> from: {ui.sold.join(', ')}.</> : 'Nothing was shipped today.'}</p>
        <p>{SEASONS[s.season]} {s.day}, year {s.year} · {s.weather === 'rain' ? 'It\'s raining, so your crops are watered!' : s.weather === 'snow' ? 'It\'s snowing!' : 'It\'s a sunny day.'}</p>
        <button className={styles.big} onClick={() => setUi(null)}>Start the day</button>
      </div></div>}
      {ui?.kind === 'shop' && <div className={styles.overlay}><div className={styles.panel}>
        <h3>Rosa's Market <span className={styles.gold}>{s.money}g</span></h3>
        <p className={styles.small}>Seeds for {SEASONS[s.season]}. Click to buy one (click again for more).</p>
        <div className={styles.shop}>{storeStock(s.season).map(it => <button key={it.id} onClick={() => buy(it)}><img src={icon(it.id)} alt="" /><span>{itemName(it.id)}</span><b>{it.price}g</b>{ITEMS[it.id].seed && <small>{CROPS[ITEMS[it.id].seed].days} days{CROPS[ITEMS[it.id].seed].regrow ? ', keeps growing' : ''}, sells for {CROPS[ITEMS[it.id].seed].sell}g</small>}</button>)}</div>
        {s.season === 3 && <p>No seeds in winter! Come back in spring.</p>}
        <button className={styles.ghost} onClick={() => setUi(null)}>Leave</button>
      </div></div>}
      {ui?.kind === 'inv' && <div className={styles.overlay}><div className={styles.panel}>
        <h3>{s.name}'s bag</h3>
        <div className={styles.bag}>{inv().map((it, k) => slot(it, k, s.sel === k))}</div>
        <p className={styles.small}>Click a slot to hold it. Friends: {VILLAGERS.map(V => `${V.name} ${'♥'.repeat(hearts(s.friends[V.id]?.pts || 0))}${'♡'.repeat(10 - hearts(s.friends[V.id]?.pts || 0))}`).join(' · ')}</p>
        <div className={styles.row}><button className={styles.big} onClick={() => setUi(null)}>Close</button><button className={styles.ghost} onClick={() => { const sv = st(); sv.objs = [...S.current.W.objs.entries()].map(([k, o]) => [k, o.kind, o.hp, o.item]); onQuit(sv) }}>Save and quit</button></div>
      </div></div>}
    </div>
  )
}

// ── drawing the world ──
function draw(g, C) {
  const s = C.s, W = C.W, t = C.anim
  const cx = Math.max(0, Math.min(MW * TS - VW, Math.round(s.x - VW / 2))), cy = Math.max(0, Math.min(MH * TS - VH, Math.round(s.y - VH / 2)))
  g.save(); g.translate(-cx, -cy)
  const x0 = Math.floor(cx / TS), y0 = Math.floor(cy / TS), x1 = x0 + Math.ceil(VW / TS) + 1, y1 = y0 + Math.ceil(VH / TS) + 2
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) drawTile(g, W, x, y, s.season, t)
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const F = s.farm[x + ',' + y]; if (F?.tilled) { drawTilled(g, x, y, F.water); if (F.crop) { const Cd = CROPS[F.crop.id], st2 = F.crop.age >= Cd.days ? 3 : Math.min(2, Math.floor(F.crop.age / Cd.days * 3)); drawCrop(g, x, y, F.crop.id, st2, F.crop.dead) } } }
  // things that stand up get drawn from top to bottom, so nearer things cover farther ones
  const list = []
  for (let y = y0 - 1; y < y1 + 2; y++) for (let x = x0 - 1; x < x1 + 1; x++) { const o = W.objs.get(x + ',' + y); if (o) list.push([y * TS + 15, () => drawObj(g, o, x, y, s.season)]) }
  const night = s.time > 19 * 60
  for (const B of BUILDINGS) if (B.x * TS < cx + VW + 40 && (B.x + B.w) * TS > cx - 40 && B.y * TS < cy + VH + 40 && (B.y + B.h) * TS > cy - 60) list.push([(B.y + B.h) * TS, () => drawBuilding(g, B, s.season, night)])
  list.push([BIN.y * TS + 15, () => drawBin(g)])
  for (const V of C.vill) if (!V.hidden) list.push([V.y, () => drawPerson(g, V.x, V.y, { shirt: V.shirt, hair: V.hair, skin: V.skin, long: V.id === 'rosa' || V.id === 'ivy' || V.id === 'luna' }, V.dir, Math.floor(V.frame), { heart: V.heart > 0, hat: V.id === 'bram' ? '#3a3a48' : null })])
  list.push([s.y, () => {
    drawPerson(g, s.x, s.y, s.look, s.dir, Math.floor(C.frame))
    if (C.swing > 0) { const h = s.inv[s.sel]; if (h) { const fx = [0, 0, -1, 1][s.dir], fy = [1, -1, 0, 0][s.dir]; g.save(); g.translate(Math.round(s.x + fx * 10 - 8), Math.round(s.y - 14 + fy * 8)); g.drawImage(iconCanvas(h.id), 0, 0); g.restore() } }
  }])
  list.sort((a, b) => a[0] - b[0]); for (const [, f] of list) f()
  // the tile you're facing
  const fx = [0, 0, -1, 1][s.dir], fy = [1, -1, 0, 0][s.dir], tx = Math.floor(s.x / TS) + fx, ty = Math.floor((s.y - 4) / TS) + fy
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.strokeRect(tx * TS + 0.5, ty * TS + 0.5, TS - 1, TS - 1)
  g.restore()
  // rain or snow
  for (const r of C.rain) { if (s.weather === 'rain') px(g, r.x, r.y, 1, 4, 'rgba(180,210,255,0.8)'); else px(g, r.x, r.y, 2, 2, '#ffffff') }
  if (s.weather === 'rain') { g.fillStyle = 'rgba(40,60,90,0.18)'; g.fillRect(0, 0, VW, VH) }
  // evening and night
  if (s.time > 17 * 60) { const k = Math.min(1, (s.time - 17 * 60) / (4 * 60)); g.fillStyle = `rgba(20,20,60,${k * 0.55})`; g.fillRect(0, 0, VW, VH) }
}
const ICON_C = {}
function iconCanvas(id) { if (ICON_C[id]) return ICON_C[id]; const c = document.createElement('canvas'); c.width = 16; c.height = 16; drawIconAt(c.getContext('2d'), id, 0, 0); return (ICON_C[id] = c) }
export { SCALE }
