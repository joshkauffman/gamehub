import { devPrice } from '../../shared/devUnlock.js'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './SoggySock.module.css'
import { pkey } from '../../hub/profiles.js'
import {
  SAVE_KEY, ELEMENTS, EL_INFO, BEATS, BEAT_WHY, EVOLVE_LV, xpNeeded, FORMS, EVOLUTIONS, MONSTERS,
  FOODS, food, GEAR, gear, SLOTS, PLACES, ADVENTURE_STEPS,
} from './constants.js'
import * as E from './engine.js'
import { drawCreature, drawBackground, drawBurst } from './draw.js'
import { sfx } from './sound.js'

// ── Soggy Sock: The Ugliest Pet Ever ─────────────────────────────────────
// Designed by a 6-year-old. Your pet starts as a stinky soggy sock. Feed
// it, dress it in armor, take it on adventures and battle monsters, and
// it evolves (Lv 5, 12, 20) into a new animal — WHICH one depends on what
// it ate and what it's wearing.

const W = 900
const H = 520
const STAGE_SCALE = [0.95, 1.0, 1.12, 1.28]

const specOf = (id) => ({ ...(FORMS[id] || MONSTERS[id]), id })

function loadSave() {
  try { const s = localStorage.getItem(pkey(SAVE_KEY)); return s ? JSON.parse(s) : null } catch { return null }
}
function writeSave(s) {
  try { localStorage.setItem(pkey(SAVE_KEY), JSON.stringify(s)) } catch { /* ignore */ }
}

// A canvas that redraws every frame from drawRef.current(ctx, t).
function Scene({ drawRef, onClick, className }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = W * dpr; c.height = H * dpr
    const ctx = c.getContext('2d')
    let raf
    const t0 = performance.now()
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      drawRef.current?.(ctx, (now - t0) / 1000)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [drawRef])
  const click = (e) => {
    if (!onClick) return
    const r = ref.current.getBoundingClientRect()
    onClick((e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height))
  }
  return <canvas ref={ref} className={className || styles.scene} onPointerDown={click} />
}

function MiniCreature({ id, hidden, size = 130, gearSet }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    c.width = size * 2; c.height = size * 2
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.clearRect(0, 0, size, size)
    const sp = specOf(id)
    drawCreature(ctx, sp, size / 2, size * 0.92, { t: 0.4, scale: size / 260, silhouette: hidden, gear: gearSet })
  }, [id, hidden, size, gearSet])
  return <canvas ref={ref} style={{ width: size, height: size }} />
}

function Bar({ value, max, color, label }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={styles.bar}>
      <div className={styles.barFill} style={{ width: `${pct}%`, background: color }} />
      <span className={styles.barText}>{label}</span>
    </div>
  )
}

export default function SoggySock() {
  const [save, setSave] = useState(loadSave)
  const [, setTick] = useState(0)
  const [screen, setScreen] = useState(save ? 'home' : 'title')
  const [panel, setPanel] = useState(null) // feed | gear | shop
  const [shopTab, setShopTab] = useState('food')
  const [toast, setToast] = useState(null)
  const [adv, setAdv] = useState(null)
  const [event, setEvent] = useState(null)
  const [battle, setBattle] = useState(null)
  const [snackPick, setSnackPick] = useState(false)
  const [evo, setEvo] = useState(null) // {from,to,t0}
  const [nameDraft, setNameDraft] = useState('Soggy')
  const floatersRef = useRef([])
  const animRef = useRef({ walkT: -10, fx: [], evoT0: 0 })
  const drawRef = useRef(null)
  const sRef = useRef(save)
  sRef.current = save

  const commit = () => { if (sRef.current) writeSave(sRef.current); setTick(n => n + 1) }
  const say = (text) => { setToast(text); clearTimeout(say.t); say.t = setTimeout(() => setToast(null), 2600) }
  const floatText = (text, x, y, color = '#fff') => floatersRef.current.push({ text, x, y, color, t0: performance.now() })

  useEffect(() => {
    window.__sock = {
      get save() { return sRef.current },
      set(patch) { Object.assign(sRef.current, patch); commit() },
      screen: () => screen,
    }
  })

  // ── drawing ──
  const s = save
  drawRef.current = (ctx, t) => {
    const now = performance.now()
    if (screen === 'title') {
      drawBackground(ctx, W, H, PLACES[0], t)
      drawCreature(ctx, specOf('sock'), W / 2, H * 0.8, { t, scale: 1.3 })
      return
    }
    if (!s) return
    const pet = specOf(s.form)
    const pg = { hat: s.gear.hat, body: s.gear.body, weapon: s.gear.weapon }
    const psc = STAGE_SCALE[s.stage]
    if (screen === 'home' || screen === 'dex') {
      const gy = drawBackground(ctx, W, H, null, t)
      drawCreature(ctx, pet, W * 0.45, gy + 14, { t, gear: pg, scale: psc })
    } else if (screen === 'adventure' && adv) {
      const place = PLACES.find(p => p.id === adv.place)
      const gy = drawBackground(ctx, W, H, place, t)
      const a = animRef.current
      const wt = (now - a.walkT) / 1000
      let px = W * 0.25, py = gy + 14
      if (wt >= 0 && wt < 0.8) { px += Math.sin(wt / 0.8 * Math.PI) * 30; py -= Math.abs(Math.sin(wt * 12)) * 16 }
      let ex = W * 0.74
      let pFlash = 0, eFlash = 0
      for (const f of a.fx) {
        const ft = (now - f.t0) / 1000
        if (ft < 0 || ft > 1.2) continue
        if (f.who === 'enemy') { if (ft < 0.25) px += Math.sin(ft / 0.25 * Math.PI) * 90; if (ft > 0.15 && ft < 0.45) { eFlash = 0.7; ex += Math.sin(ft * 80) * 6 } }
        else { if (ft < 0.25) ex -= Math.sin(ft / 0.25 * Math.PI) * 90; if (ft > 0.15 && ft < 0.45) { pFlash = 0.7; px += Math.sin(ft * 80) * 6 } }
      }
      drawCreature(ctx, pet, px, py, { t, gear: pg, scale: psc * 0.85, flash: pFlash })
      if (battle) {
        const en = specOf(battle.enemy.id)
        const dead = battle.over === 'win'
        if (!dead) drawCreature(ctx, en, ex, gy + 14, { t: t + 1.3, flip: true, scale: battle.enemy.boss ? 1.15 : 0.85, flash: eFlash })
        for (const f of a.fx) {
          const ft = (now - f.t0) / 1000
          if (f.type === 'special' && ft > 0.1 && ft < 0.9) drawBurst(ctx, f.who === 'enemy' ? ex : px, gy - 90, f.el || 'sock', (ft - 0.1) / 0.8)
        }
      }
    } else if (screen === 'evolve' && evo) {
      const et = (now - animRef.current.evoT0) / 1000
      ctx.fillStyle = '#1a1030'; ctx.fillRect(0, 0, W, H)
      const g = ctx.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, 400)
      g.addColorStop(0, `rgba(255,255,255,${Math.min(0.9, et * 0.25)})`); g.addColorStop(1, 'rgba(120,80,255,0)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2 + t
        ctx.fillStyle = `hsl(${(i * 15 + t * 100) % 360},90%,70%)`
        ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * (120 + Math.sin(t * 3 + i) * 30), H * 0.55 + Math.sin(a) * (120 + Math.sin(t * 3 + i) * 30), 5, 0, Math.PI * 2); ctx.fill()
      }
      const done = et > 4
      if (!done) {
        // flicker between old and new, faster and faster
        const rate = 2 + et * et * 2
        const showNew = Math.floor(et * rate) % 2 === 1 && et > 1
        drawCreature(ctx, specOf(showNew ? evo.to : evo.from), W / 2, H * 0.85, { t, silhouette: et > 0.6, scale: STAGE_SCALE[showNew ? s.stage : s.stage - 1], flash: 0 })
      } else {
        if (et < 4.8) drawBurst(ctx, W / 2, H * 0.55, FORMS[evo.to].el || 'rainbow', (et - 4) / 0.8)
        drawCreature(ctx, pet, W / 2, H * 0.85, { t, gear: pg, scale: psc })
      }
    } else if (screen === 'ending') {
      const gy = drawBackground(ctx, W, H, PLACES[PLACES.length - 1], t)
      drawCreature(ctx, pet, W / 2, gy + 14, { t, gear: { ...pg, hat: 'champcrown' }, scale: psc })
      ctx.font = '28px sans-serif'
      for (let i = 0; i < 30; i++) {
        const x = (i * 137) % W, y = ((t * 80 + i * 53) % (H + 40)) - 20
        ctx.fillText(['🎉', '🎊', '⭐', '🌟', '🏆'][i % 5], x, y)
      }
    }
    // floating text (hearts, +points)
    floatersRef.current = floatersRef.current.filter(f => now - f.t0 < 1400)
    for (const f of floatersRef.current) {
      const p = (now - f.t0) / 1400
      ctx.globalAlpha = 1 - p
      ctx.font = 'bold 30px Fredoka, Nunito, sans-serif'
      ctx.textAlign = 'center'
      ctx.lineWidth = 5; ctx.strokeStyle = '#2a1e2e'
      ctx.strokeText(f.text, f.x, f.y - p * 80)
      ctx.fillStyle = f.color
      ctx.fillText(f.text, f.x, f.y - p * 80)
      ctx.globalAlpha = 1
    }
  }

  // ── actions ──
  function startNew() {
    const ns = E.newSave(nameDraft.trim().slice(0, 14) || 'Soggy')
    writeSave(ns)
    setSave(ns)
    setScreen('home')
    say(`You found ${ns.name}, a soggy old sock behind the dryer. Ew. But it's YOURS now!`)
  }

  function onHomeClick(x, y) {
    if (!s) return
    if (Math.abs(x - W * 0.45) < 110 && y > H * 0.3) {
      E.petIt(s)
      floatText('💖', x + (Math.random() - 0.5) * 40, y - 40)
      sfx('pet')
      commit()
    }
  }

  function doFeed(id) {
    const r = E.feed(s, id)
    if (!r) return
    sfx('eat')
    const bits = Object.entries(r.food.el).map(([k, v]) => `+${v}${EL_INFO[k].icon}`).join(' ')
    floatText(`${r.food.emoji} ${bits || 'Yum!'}`, W * 0.45, H * 0.45)
    if (r.ups) { floatText(`LEVEL UP! Lv ${s.level}`, W * 0.45, H * 0.3, '#ffe46a'); sfx('level') }
    commit()
  }

  function doEvolve() {
    const r = E.evolve(s)
    if (!r) return
    setPanel(null)
    animRef.current.evoT0 = performance.now()
    setEvo(r)
    setScreen('evolve')
    sfx('evolve')
    commit()
  }

  function goAdventure(place) {
    if (s.hp < E.maxHp(s) * 0.25) { say(`${s.name} is too tired! Take a nap first. 💤`); return }
    const a = E.startAdventure(s, place.id)
    setAdv(a)
    setBattle(null)
    setEvent({ type: 'intro', text: place.intro })
    setScreen('adventure')
  }

  function walkOn() {
    animRef.current.walkT = performance.now()
    sfx('step')
    const ev = E.advStep(s, adv)
    setAdv({ ...adv })
    if (ev.type === 'battle') {
      const b = E.startBattle(s, ev.enemy)
      animRef.current.fx = []
      setBattle(b)
      setEvent(null)
      sfx(ev.enemy.boss ? 'boss' : 'battle')
    } else {
      setEvent(ev)
      if (ev.type === 'chest') sfx('coin')
    }
    commit()
  }

  function act(action, arg) {
    const b = E.battleAct(s, battle, action, Math.random, arg)
    const now = performance.now()
    animRef.current.fx = b.fx.map((f, i) => ({ ...f, t0: now + i * 450 }))
    b.fx.forEach((f, i) => setTimeout(() => {
      const x = f.who === 'enemy' ? W * 0.74 : W * 0.25
      if (f.type === 'heal') floatText(`+${f.amount}`, x, H * 0.4, '#7aff8a')
      else floatText(`-${f.amount}${f.crit || f.sup ? '!' : ''}`, x, H * 0.38, f.who === 'enemy' ? '#ffe46a' : '#ff7a7a')
      sfx(f.type === 'special' ? 'special' : f.type === 'heal' ? 'eat' : 'hit')
    }, i * 450 + 150))
    setSnackPick(false)
    setBattle({ ...b })
    if (b.over === 'win') setTimeout(() => sfx(b.enemy.boss ? 'evolve' : 'level'), 600)
    commit()
  }

  function afterBattle() {
    const b = battle
    if (b.over === 'win' && b.enemy.id === 'poodle') { setBattle(null); setAdv(null); setScreen('ending'); return }
    if (b.over === 'lose') { setBattle(null); setAdv(null); setScreen('home'); say(`${s.name} ran home to rest. Feed it, nap, and try again!`); return }
    setBattle(null)
    if (adv.step >= ADVENTURE_STEPS) { setEvent({ type: 'done' }); return }
    setEvent({ type: 'continue' })
  }

  // ── screens ──
  if (screen === 'title' || !s) {
    return (
      <div className={styles.page}>
        <div className={styles.titleWrap}>
          <h1 className={styles.title}>🧦 Soggy Sock</h1>
          <p className={styles.sub}>The Ugliest Pet Ever</p>
          <div className={styles.stage}><Scene drawRef={drawRef} /></div>
          <p className={styles.blurb}>
            Nobody wanted this stinky, soggy old sock. Feed it, give it armor, take it on adventures and
            battles, and it will <b>EVOLVE</b> into amazing animals. What it eats and wears decides what it becomes!
          </p>
          <div className={styles.row}>
            <label className={styles.nameLabel}>Name your sock:
              <input className={styles.nameInput} value={nameDraft} maxLength={14} onChange={e => setNameDraft(e.target.value)} />
            </label>
            <button className={styles.bigBtn} onClick={startNew}>🧦 Adopt the Sock</button>
          </div>
          <Link to="/" className={styles.back}>← Back to GameHub</Link>
        </div>
      </div>
    )
  }

  const els = E.elements(s)
  const dom = E.dominant(s)
  const maxHp = E.maxHp(s)
  const form = FORMS[s.form]
  const canEvo = E.canEvolve(s)
  const nextId = E.nextFormId(s)
  const nextKnown = nextId && s.dex.includes(nextId)
  const elMax = Math.max(20, ...ELEMENTS.map(k => els[k] || 0))

  const header = (
    <div className={styles.topbar}>
      <Link to="/" className={styles.back}>← GameHub</Link>
      <span className={styles.petName}>{s.name} the {form.name}</span>
      <span className={styles.coins}>🪙 {s.coins}</span>
    </div>
  )

  if (screen === 'evolve' && evo) {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.stage}>
          <Scene drawRef={drawRef} />
        </div>
        <EvoCaption evo={evo} name={s.name} onDone={() => { setEvo(null); setScreen('home') }} />
      </div>
    )
  }

  if (screen === 'ending') {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.stage}>
          <Scene drawRef={drawRef} />
          <div className={styles.overlayCard}>
            <h2>🏆 CHAMPION! 🏆</h2>
            <p>Everyone at the Royal Pet Show laughed at a soggy, stinky sock. Now the whole crowd is cheering for <b>{s.name} the {form.name}</b>!</p>
            <p>Thank you for loving the ugliest pet ever. 💖 (You got the 🏆 Champion Crown!)</p>
            <button className={styles.bigBtn} onClick={() => setScreen('home')}>🏠 Go Home</button>
          </div>
        </div>
      </div>
    )
  }

  if (screen === 'map') {
    return (
      <div className={styles.page}>
        {header}
        <h2 className={styles.h2}>🗺️ Where should {s.name} go?</h2>
        <div className={styles.mapGrid}>
          {PLACES.map((p, i) => {
            const open = E.placeUnlocked(s, i)
            const beaten = !!s.bosses[p.boss]
            return (
              <button key={p.id} className={`${styles.placeCard} ${open ? '' : styles.locked}`} disabled={!open} onClick={() => goAdventure(p)}
                style={{ background: open ? `linear-gradient(${p.sky[0]}, ${p.sky[1]})` : undefined }}>
                <span className={styles.placeIcon}>{open ? p.icon : '🔒'}</span>
                <span className={styles.placeName}>{p.name}</span>
                <span className={styles.placeLv}>{p.final ? `Final boss · Lv ${p.bossLv}` : `Lv ${p.lv[0]}–${p.lv[1]} · Boss Lv ${p.bossLv}`}</span>
                {p.el && <span className={styles.placeLv}>Monsters: {EL_INFO[p.el].icon} {EL_INFO[p.el].name}</span>}
                <span className={styles.placeBoss}>{beaten ? `✅ Beat ${MONSTERS[p.boss].name}` : open ? `Boss: ${MONSTERS[p.boss].name}` : p.final ? 'Beat every other boss first' : 'Beat the boss before this'}</span>
              </button>
            )
          })}
        </div>
        <button className={styles.btn} onClick={() => setScreen('home')}>🏠 Back home</button>
      </div>
    )
  }

  if (screen === 'dex') {
    const all = ['sock', ...[1, 2, 3].flatMap(st => ELEMENTS.map(k => EVOLUTIONS[st][k])), 'rainbow']
    return (
      <div className={styles.page}>
        {header}
        <h2 className={styles.h2}>📖 Pet Book — {s.dex.length} / {all.length} forms discovered</h2>
        <p className={styles.blurb}>Want to find them all? Start a new sock and feed it different things!</p>
        <div className={styles.dexGrid}>
          {all.map(id => {
            const known = s.dex.includes(id)
            const f = FORMS[id]
            return (
              <div key={id} className={styles.dexCard}>
                <MiniCreature id={id} hidden={!known} />
                <b>{known ? f.name : '???'}</b>
                <small>{known ? f.blurb : id === 'rainbow' ? 'A secret… eat a little bit of EVERYTHING.' : `Stage ${f.stage} · ${EL_INFO[f.el].icon} ${EL_INFO[f.el].name}`}</small>
              </div>
            )
          })}
        </div>
        <div className={styles.row}>
          <button className={styles.btn} onClick={() => setScreen('home')}>🏠 Back home</button>
          <button className={styles.btnDanger} onClick={() => {
            if (!window.confirm || window.confirm(`Start over with a brand new sock? ${s.name} will go back to being a sock (your Pet Book is kept).`)) {
              const ns = E.newSave(s.name)
              ns.dex = [...s.dex]
              writeSave(ns); setSave(ns); setScreen('home')
            }
          }}>🧦 New sock (keep Pet Book)</button>
        </div>
      </div>
    )
  }

  if (screen === 'adventure' && adv) {
    const place = PLACES.find(p => p.id === adv.place)
    const b = battle
    const mv = E.petMove(s)
    const pel = E.petElement(s)
    const snacks = FOODS.filter(f => s.inv[f.id] > 0)
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.stage}>
          <Scene drawRef={drawRef} />
          <div className={styles.steps}>
            {Array.from({ length: ADVENTURE_STEPS }, (_, i) => (
              <span key={i} className={`${styles.stepDot} ${i < adv.step ? styles.stepDone : ''}`}>{i === ADVENTURE_STEPS - 1 ? '👑' : i < adv.step ? '✓' : i + 1}</span>
            ))}
          </div>
          <div className={styles.hpBox} style={{ left: 12 }}>
            <b>{s.name}</b> Lv {s.level}
            <Bar value={s.hp} max={maxHp} color="#5ad16a" label={`❤️ ${s.hp}/${maxHp}`} />
            {b && <div className={styles.energy}>{'⚡'.repeat(b.energy)}{'·'.repeat(3 - b.energy)} energy</div>}
          </div>
          {b && (
            <div className={styles.hpBox} style={{ right: 12 }}>
              <b>{b.enemy.boss ? '👑 ' : ''}{b.enemy.name}</b> Lv {b.enemy.lv} {b.enemy.el && EL_INFO[b.enemy.el].icon}
              <Bar value={b.enemy.hp} max={b.enemy.maxHp} color="#ff5a5a" label={`${Math.max(0, b.enemy.hp)}/${b.enemy.maxHp}`} />
              {b.enemy.burn > 0 && <span>🔥</span>}{b.enemy.weak > 0 && <span>💦</span>}{b.enemy.stun > 0 && <span>💫</span>}
            </div>
          )}
          {!b && event && (
            <div className={styles.overlayCard}>
              {event.type === 'intro' && <><h2>{place.icon} {place.name}</h2><p>{event.text}</p></>}
              {event.type === 'chest' && <><h2>🎁 Treasure chest!</h2><p>+🪙 {event.coins} coins and {event.n > 1 ? `${event.n}× ` : ''}{food(event.item).emoji} {food(event.item).name}!</p></>}
              {event.type === 'food' && <><h2>{food(event.item).emoji} Found a snack!</h2><p>{food(event.item).name} — it's in your bag.</p></>}
              {event.type === 'nothing' && <><h2>👀</h2><p>{event.text}</p></>}
              {event.type === 'continue' && <><h2>Phew!</h2><p>The path keeps going…</p></>}
              {event.type === 'done' && <><h2>🎉 Adventure complete!</h2><p>{s.name} is a hero. Time to head home.</p></>}
              <div className={styles.row}>
                {event.type !== 'done' && <button className={styles.bigBtn} onClick={walkOn}>{adv.step === ADVENTURE_STEPS - 1 ? '👑 Face the boss!' : 'Walk on ➜'}</button>}
                <button className={styles.btn} onClick={() => { setAdv(null); setScreen('home') }}>🏠 Go home</button>
              </div>
              <small className={styles.hint}>❤️ {s.hp}/{maxHp} · 🍗 hunger {s.hunger}%{s.hunger <= 0 ? ' — TOO HUNGRY, attacks are weaker!' : ''}</small>
            </div>
          )}
          {b && b.over && (
            <div className={styles.overlayCard}>
              {b.over === 'win' && <>
                <h2>{b.enemy.boss ? '👑 BOSS BEATEN!' : '⭐ You won!'}</h2>
                <p>+{b.reward.xp} XP · +🪙 {b.reward.coins}</p>
                {b.reward.ups > 0 && <p className={styles.big}>⬆️ LEVEL UP! Now Lv {s.level}</p>}
                {b.reward.drop && <p className={styles.big}>{gear(b.reward.drop).emoji} You got the {gear(b.reward.drop).name}!</p>}
                {b.reward.firstBoss && !PLACES.find(p => p.boss === b.enemy.id)?.final && <p>A new place opened on the map! New stuff in the shop!</p>}
                {E.canEvolve(s) && <p className={styles.big}>✨ {s.name} is ready to EVOLVE! Go home to evolve.</p>}
              </>}
              {b.over === 'lose' && <><h2>😵 Oh no!</h2><p>{s.name} fainted and ran home crying. Feed it and nap, then try again!</p></>}
              {b.over === 'run' && <><h2>💨 Got away!</h2></>}
              <button className={styles.bigBtn} onClick={afterBattle}>{b.over === 'lose' ? '🏠 Go home' : 'OK!'}</button>
            </div>
          )}
        </div>
        {b && !b.over && (
          <div className={styles.battlePanel}>
            <div className={styles.log}>{b.log.slice(-3).map((l, i) => <div key={b.log.length - 3 + i}>{l}</div>)}</div>
            {snackPick ? (
              <div className={styles.row}>
                {snacks.length ? snacks.map(f => <button key={f.id} className={styles.btn} onClick={() => act('snack', f.id)}>{f.emoji} {f.name} ×{s.inv[f.id]}</button>) : <span>No snacks in your bag!</span>}
                <button className={styles.btn} onClick={() => setSnackPick(false)}>✖</button>
              </div>
            ) : (
              <div className={styles.row}>
                <button className={styles.actBtn} onClick={() => act('attack')}>⚔️ Bonk!</button>
                <button className={`${styles.actBtn} ${styles.special}`} disabled={b.energy < E.SPECIAL_COST} onClick={() => act('special')}
                  title={pel && pel !== 'rainbow' ? `Super effective vs ${EL_INFO[BEATS[pel]].name} (${BEAT_WHY[pel]})` : ''}>
                  {mv.icon} {mv.name} <small>⚡⚡</small>
                </button>
                <button className={styles.actBtn} onClick={() => act('defend')}>🛡️ Defend</button>
                <button className={styles.actBtn} onClick={() => setSnackPick(true)}>🍔 Snack</button>
                {!b.enemy.boss && <button className={styles.actBtn} onClick={() => act('run')}>🏃 Run</button>}
              </div>
            )}
            {pel && pel !== 'rainbow' && b.enemy.el === BEATS[pel] && <div className={styles.hint}>💡 {mv.name} is SUPER EFFECTIVE here — {BEAT_WHY[pel]}!</div>}
          </div>
        )}
      </div>
    )
  }

  // ── home ──
  const bossCount = E.bossesBeaten(s)
  return (
    <div className={styles.page}>
      {header}
      <div className={styles.homeLayout}>
        <div className={styles.stage}>
          <Scene drawRef={drawRef} onClick={onHomeClick} />
          {toast && <div className={styles.toast}>{toast}</div>}
          {canEvo && <button className={styles.evolveBtn} onClick={doEvolve}>✨ EVOLVE! ✨</button>}
        </div>
        <div className={styles.side}>
          <div className={styles.card}>
            <div className={styles.lvRow}><b>Lv {s.level}</b> <span>Stage {s.stage}/3</span></div>
            <Bar value={s.xp} max={xpNeeded(s.level)} color="#a05aff" label={`XP ${s.xp}/${xpNeeded(s.level)}`} />
            <Bar value={s.hp} max={maxHp} color="#5ad16a" label={`❤️ ${s.hp}/${maxHp}`} />
            <Bar value={s.hunger} max={100} color="#ffb03a" label={`🍗 Full ${s.hunger}%`} />
            <Bar value={s.happy} max={100} color="#ff6ab0" label={`💖 Happy ${s.happy}%`} />
            <div className={styles.statRow}>⚔️ {Math.round(E.attack(s))} · 🛡️ {Math.round(E.defense(s))}</div>
          </div>
          <div className={styles.card}>
            <b>Element points</b>
            {ELEMENTS.map(k => (
              <div key={k} className={styles.elRow}>
                <span>{EL_INFO[k].icon}</span>
                <div className={styles.elBar}><div style={{ width: `${((els[k] || 0) / elMax) * 100}%`, background: EL_INFO[k].color }} /></div>
                <span className={styles.elNum}>{els[k] || 0}</span>
              </div>
            ))}
            {s.stage < 3 ? (
              <p className={styles.hint}>
                {canEvo ? '✨ Ready to evolve into: ' : `At Lv ${EVOLVE_LV[s.stage + 1]} it evolves into: `}
                <b>{nextKnown ? FORMS[nextId].name : '???'}</b>
                {nextId && <> ({EL_INFO[FORMS[nextId].el].icon})</>}
                {!dom && ' — feed it to choose!'}
              </p>
            ) : <p className={styles.hint}>⭐ Fully evolved!</p>}
          </div>
          <div className={styles.actions}>
            <button className={styles.actBtn} onClick={() => setPanel(panel === 'feed' ? null : 'feed')}>🍔 Feed</button>
            <button className={styles.actBtn} onClick={() => setPanel(panel === 'gear' ? null : 'gear')}>🛡️ Gear</button>
            <button className={styles.actBtn} onClick={() => setPanel(panel === 'shop' ? null : 'shop')}>🛒 Shop</button>
            <button className={styles.actBtn} onClick={() => { E.nap(s); sfx('nap'); floatText('💤 Zzz…', W * 0.45, H * 0.35, '#bcd8ff'); commit() }}>💤 Nap</button>
            <button className={`${styles.actBtn} ${styles.go}`} onClick={() => setScreen('map')}>🗺️ Adventure!</button>
            <button className={styles.actBtn} onClick={() => setScreen('dex')}>📖 Pet Book</button>
          </div>
          <small className={styles.hint}>Tap {s.name} to pet it · 👑 {bossCount}/7 bosses{s.champion ? ' · 🏆 CHAMPION' : ''}</small>
        </div>
      </div>

      {panel && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <b>{panel === 'feed' ? '🍔 Your snack bag' : panel === 'gear' ? '🛡️ Your gear' : '🛒 Shop'}</b>
            {panel === 'shop' && (
              <span className={styles.tabs}>
                <button className={shopTab === 'food' ? styles.tabOn : styles.tab} onClick={() => setShopTab('food')}>Food</button>
                <button className={shopTab === 'gear' ? styles.tabOn : styles.tab} onClick={() => setShopTab('gear')}>Gear</button>
              </span>
            )}
            <button className={styles.close} onClick={() => setPanel(null)}>✖</button>
          </div>
          {panel === 'feed' && (
            <div className={styles.itemGrid}>
              {FOODS.filter(f => s.inv[f.id] > 0).map(f => (
                <button key={f.id} className={styles.item} onClick={() => doFeed(f.id)}>
                  <span className={styles.itemEmoji}>{f.emoji}</span>
                  <span>{f.name} ×{s.inv[f.id]}</span>
                  <small>{Object.entries(f.el).map(([k, v]) => `+${v}${EL_INFO[k].icon}`).join(' ') || `+${f.heal}❤️`}{f.xp >= 10 ? ` +${f.xp}XP` : ''}</small>
                </button>
              ))}
              {!FOODS.some(f => s.inv[f.id] > 0) && <p>Your bag is empty! Buy food at the 🛒 Shop or find it on adventures.</p>}
            </div>
          )}
          {panel === 'gear' && (
            <div>
              {SLOTS.map(sl => (
                <div key={sl.id} className={styles.slotRow}>
                  <b>{sl.icon} {sl.name}:</b>
                  {GEAR.filter(g => g.slot === sl.id && s.gear.owned.includes(g.id)).map(g => (
                    <button key={g.id} className={`${styles.item} ${s.gear[sl.id] === g.id ? styles.equipped : ''}`} onClick={() => { E.equip(s, g.id); sfx('equip'); commit() }}>
                      <span className={styles.itemEmoji}>{g.emoji}</span>
                      <span>{g.name}</span>
                      <small>{gearStats(g)}</small>
                    </button>
                  ))}
                  {!GEAR.some(g => g.slot === sl.id && s.gear.owned.includes(g.id)) && <span className={styles.hint}>nothing yet</span>}
                </div>
              ))}
              <p className={styles.hint}>💡 Gear counts toward element points too! Tap to put on / take off.</p>
            </div>
          )}
          {panel === 'shop' && shopTab === 'food' && (
            <div className={styles.itemGrid}>
              {FOODS.map(f => {
                const open = E.shopUnlocked(s, f)
                return (
                  <button key={f.id} className={styles.item} disabled={!open || s.coins < devPrice(f.price)} onClick={() => { if (E.buyFood(s, f.id)) { sfx('coin'); commit() } }}>
                    <span className={styles.itemEmoji}>{open ? f.emoji : '🔒'}</span>
                    <span>{f.name}</span>
                    <small>{open ? `🪙 ${f.price} · ${Object.entries(f.el).map(([k, v]) => `+${v}${EL_INFO[k].icon}`).join(' ') || `+${f.heal}❤️`}${f.xp >= 10 ? ` +${f.xp}XP` : ''}` : `Beat ${f.need} boss${f.need > 1 ? 'es' : ''}`}</small>
                    {s.inv[f.id] > 0 && <small>you have {s.inv[f.id]}</small>}
                  </button>
                )
              })}
            </div>
          )}
          {panel === 'shop' && shopTab === 'gear' && (
            <div className={styles.itemGrid}>
              {GEAR.filter(g => g.shop !== false && g.price > 0).map(g => {
                const open = E.shopUnlocked(s, g)
                const owned = s.gear.owned.includes(g.id)
                return (
                  <button key={g.id} className={styles.item} disabled={owned || !open || s.coins < devPrice(g.price)} onClick={() => { if (E.buyGear(s, g.id)) { sfx('equip'); say(`${s.name} put on the ${g.name}!`); commit() } }}>
                    <span className={styles.itemEmoji}>{open ? g.emoji : '🔒'}</span>
                    <span>{g.name}</span>
                    <small>{owned ? '✅ owned' : open ? `🪙 ${g.price} · ${gearStats(g)}` : `Beat ${g.need} boss${g.need > 1 ? 'es' : ''}`}</small>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function gearStats(g) {
  return [g.atk && `+${g.atk}⚔️`, g.def && `+${g.def}🛡️`, g.hp && `+${g.hp}❤️`, ...Object.entries(g.el || {}).map(([k, v]) => `+${v}${EL_INFO[k].icon}`)].filter(Boolean).join(' ')
}

function EvoCaption({ evo, name, onDone }) {
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    const a = setTimeout(() => setPhase(1), 4000)
    return () => clearTimeout(a)
  }, [])
  const to = FORMS[evo.to]
  return phase === 0
    ? <div className={styles.evoCard}><h2>What? {name} is evolving!</h2></div>
    : (
      <div className={styles.evoCard}>
        <h2>✨ {name} evolved into {to.name.toUpperCase()}! ✨</h2>
        <p>{to.blurb}</p>
        <p>New special move: <b>{(to.el === 'rainbow' ? '🌈 RAINBOW BLAST' : ({ fire: '🔥 Fire Breath', water: '🌊 Tidal Splash', leaf: '🍃 Leaf Storm', metal: '🛡️ Iron Bash', sky: '⚡ Thunder Zap' })[to.el])}</b></p>
        <button className={styles.bigBtn} onClick={onDone}>AWESOME!</button>
      </div>
    )
}
