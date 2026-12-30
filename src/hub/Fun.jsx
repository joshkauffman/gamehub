// ── Just-for-fun hub features: the UI ────────────────────────────────────
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import styles from './Fun.module.css'
import hub from './Hub.module.css'
import './fun.css'
import { Modal } from './HubWidgets.jsx'
import CatchGame from './CatchGame.jsx'
import { loadWallet, earn } from './coins.js'
import { dayKey } from './playStats.js'
import { sfx } from './sound.js'
import { GameArt, Token, Piece, Floaty, floatClass, BOSS_GAME, CameoArt } from './Art.jsx'
import {
  BOSS_HP, NEW_GAME_HIT, POKES_PER_DAY, bossOfWeek, loadBoss, hitBoss, pokeBoss, markBossSeen, claimBoss, daysLeftInWeek, BOSSES,
  CAMEOS, loadCameos, catchCameo, cameoFor, TWISTS, MYSTERY_SECONDS, MYSTERY_COINS, loadMystery, openMystery, saveMystery,
  loadBests, saveBest,
} from './fun.js'

// ══ The weekly Hub Boss ══════════════════════════════════════════════════
export function BossCard({ onReward }) {
  const [s, setS] = useState(loadBoss)
  const [pops, setPops] = useState([])
  const [shake, setShake] = useState(0)
  const boss = bossOfWeek(s.week)
  const fresh = useRef(s.dmg - s.seen)
  useEffect(() => { if (fresh.current > 0) { setShake(n => n + 1); sfx('boom') } const t = setTimeout(() => setS(markBossSeen()), 2500); return () => clearTimeout(t) }, [])
  const hp = Math.max(0, BOSS_HP - s.dmg), dead = hp <= 0
  function poke(e) {
    const n = pokeBoss()
    if (!n) { sfx('tick'); return }
    setS(n); setShake(k => k + 1); sfx('click')
    const r = e.currentTarget.getBoundingClientRect()
    const p = { id: Math.random(), x: e.clientX - r.left, y: e.clientY - r.top }
    setPops(ps => [...ps.slice(-6), p])
    setTimeout(() => setPops(ps => ps.filter(q => q !== p)), 900)
  }
  const pokesLeft = POKES_PER_DAY - (s.pokes.day === dayKey() ? s.pokes.n : 0)
  return (
    <div className={`${styles.bossCard} ${dead ? styles.bossDead : ''}`} style={{ '--c': boss.color }} data-fall>
      <div className={styles.bossBadge}>HUB BOSS OF THE WEEK</div>
      <button key={shake} className={`${styles.bossArt} ${shake ? styles.bossHit : ''}`} onClick={poke} title={dead ? 'Defeated!' : 'Poke it!'} aria-label={`Poke ${boss.name}`}>
        {dead ? <Piece e="dizzy" size={90} /> : <GameArt id={BOSS_GAME[boss.id]} title={boss.name} size={110} round />}
        {pops.map(p => <span key={p.id} className={styles.dmgPop} style={{ left: p.x, top: p.y }}>-1</span>)}
      </button>
      <div className={styles.bossBody}>
        <div className={styles.bossName}>{boss.name}</div>
        {!dead && <div className={styles.bossTaunt}>“{boss.taunt}”</div>}
        <div className={styles.hpBar}><span style={{ width: `${(hp / BOSS_HP) * 100}%` }} /><b>{dead ? 'DEFEATED!' : `${hp} / ${BOSS_HP} HP`}</b></div>
        {fresh.current > 0 && !dead && <div className={styles.bossNews}>You did <b>{fresh.current}</b> damage while you were playing! {boss.hit}</div>}
        {dead ? (
          s.claimed ? <div className={styles.bossNews}>You beat {boss.name}! A new boss shows up in {daysLeftInWeek()} day{daysLeftInWeek() === 1 ? '' : 's'}.</div>
            : <button className={hub.primary} onClick={() => { setS(claimBoss()); onReward?.([[`boss:${s.week}`, 75, `beating ${boss.name}`]]); sfx('win') }}>Claim your 75 reward!</button>
        ) : (
          <div className={styles.bossHow}>
            Every minute you play <b>any</b> game hurts it, and each <b>different</b> game this week is a {NEW_GAME_HIT}-damage combo ({s.games.length} so far). Poke it for extra hits ({Math.max(0, pokesLeft)} pokes left today). {daysLeftInWeek()} day{daysLeftInWeek() === 1 ? '' : 's'} left!
          </div>
        )}
        {s.lastWeek && <div className={styles.bossLast}>Last week: {BOSSES.find(b => b.id === s.lastWeek.boss)?.name} {s.lastWeek.won ? 'was defeated!' : 'got away…'}</div>}
      </div>
    </div>
  )
}

// ══ Mystery Box of the Day ═══════════════════════════════════════════════
export function MysteryCard({ games, catalog, onPlay }) {
  const [s, setS] = useState(loadMystery)
  const [spinning, setSpinning] = useState(false)
  const [face, setFace] = useState(null)
  function open() {
    if (spinning) return
    setSpinning(true); sfx('click')
    let k = 0
    const iv = setInterval(() => { setFace(games[Math.floor(Math.random() * games.length)].id); if (++k % 3 === 0) sfx('tick') }, 80)
    setTimeout(() => { clearInterval(iv); setS(openMystery(games)); setSpinning(false); sfx('secret') }, 1500)
  }
  const game = s.opened && catalog[s.game], twist = TWISTS.find(t => t.id === s.twist)
  return (
    <div className={styles.mysteryCard} data-fall>
      <div className={styles.bossBadge} style={{ background: '#8a5cff' }}>MYSTERY BOX OF THE DAY</div>
      {!s.opened || !game ? (
        <button className={`${styles.mysteryBox} ${spinning ? styles.mysterySpin : ''}`} onClick={open} disabled={spinning}>
          <span className={styles.mysteryFace}>{spinning && face ? <GameArt id={face} size={72} /> : <Floaty e="gift" size={72} />}</span>
          <span>{spinning ? 'Opening…' : 'Open today\'s Mystery Box!'}</span>
          <small>A random game… with a SILLY twist. Play it for 2 minutes to win {MYSTERY_COINS}</small>
        </button>
      ) : (
        <div className={styles.mysteryOpen}>
          <span className={styles.mysteryFace}><GameArt id={game.id} title={game.title} size={72} /></span>
          <div>
            <b>{game.title}</b>
            <div className={styles.twistTag}>Twist: {twist.name}</div>
            <small>{twist.desc}</small>
            {s.done ? <div className={styles.bossNews}>✓ Done! You got {MYSTERY_COINS}. A new box tomorrow!</div>
              : <>
                <div className={styles.hpBar} style={{ '--c': '#8a5cff' }}><span style={{ width: `${Math.min(1, (s.played || 0) / MYSTERY_SECONDS) * 100}%` }} /><b>{Math.floor((s.played || 0) / 60)}:{String(Math.floor((s.played || 0) % 60)).padStart(2, '0')} / 2:00</b></div>
                <Link to={game.path} className={hub.primary} onClick={() => { saveMystery({ ...s, on: true }); onPlay?.(game) }}>▶ Play it with the twist!</Link>
              </>}
          </div>
        </div>
      )}
    </div>
  )
}

// ══ Cameo album ══════════════════════════════════════════════════════════
export function CameoAlbum({ onClose, catalog }) {
  const got = loadCameos()
  const n = CAMEOS.filter(c => got[c.id]).length
  return (
    <Modal title={`Cameo Album: ${n}/${CAMEOS.length}`} onClose={onClose} wide>
      <p className={hub.small}>While you play a game, characters from <b>other</b> games sometimes sneak in and peek at you. Click them before they hide! Each new one is worth 10.</p>
      <div className={styles.cameoGrid}>
        {CAMEOS.map(c => got[c.id] ? (
          <div key={c.id} className={styles.cameoTile}><span><CameoArt c={c} size={56} /></span><b>{c.name}</b><small>caught in {catalog[got[c.id].game]?.title || 'a game'}</small></div>
        ) : (
          <div key={c.id} className={`${styles.cameoTile} ${styles.cameoMissing}`}><span><Token label="?" size={56} round color={250} /></span><b>???</b><small>{c.from ? `from ${catalog[c.from]?.title || 'somewhere'}` : 'from… everywhere?'}</small></div>
        ))}
      </div>
    </Modal>
  )
}

// ══ Secret mini-games ════════════════════════════════════════════════════
export const MINI_GAMES = {
  bubble: { title: 'Secret: Bubble Pop', how: 'Pop as many bubbles as you can in 30 seconds! golden bubbles are worth 5. Don\'t pop the ones!' },
  moles: { title: 'Secret: Bonk-a-Buddy', how: 'Characters pop out of the holes: bonk them! Don\'t bonk the hedgehog, he\'s spiky!' },
  rocket: { title: 'Secret: Rocket Dodge', how: 'Steer your rocket, grab stars and dodge the space rocks!' },
  pizza: { title: 'Secret: Pizza Tower', how: 'Click (or press Space) to drop each slice. Stack them as high as you can. Only the part that lands on the tower stays!' },
}
export function MiniGameModal({ id, onClose, onReward }) {
  const [bests, setBests] = useState(loadBests)
  const best = bests[id] || 0
  const done = (score) => {
    if (saveBest(id, score)) setBests(loadBests())
    const list = [[`mini:${id}:played`, 10, `playing a secret game`]]
    if (score >= { bubble: 40, moles: 25, rocket: 30, pizza: 15 }[id]) list.push([`mini:${id}:great`, 25, 'a great score'])
    onReward?.(list)
  }
  if (id === 'rocket') {
    const cfg = { name: 'Rocket Dodge', hero: '', good: ['', '', ''], bad: ['', '', ''], mode: 'fall', speed: 'fast', goal: { type: 'endless' }, bg: 'space' }
    return <CatchGame title={MINI_GAMES.rocket.title} cfg={cfg} best={best} onScore={(n) => done(n)} onClose={onClose} />
  }
  return (
    <Modal title={MINI_GAMES[id].title} onClose={onClose} wide>
      {id === 'bubble' && <BubblePop best={best} onDone={done} onClose={onClose} />}
      {id === 'moles' && <BonkABuddy best={best} onDone={done} onClose={onClose} />}
      {id === 'pizza' && <PizzaTower best={best} onDone={done} onClose={onClose} />}
      <p className={hub.small}>{MINI_GAMES[id].how}</p>
    </Modal>
  )
}
function Over({ score, best, onAgain, onClose, label = 'Score' }) {
  return (
    <div className={hub.catchOver}>
      <div className={hub.slotTitle}>{label}: {score} {score > best ? 'New best!' : ''}</div>
      <div className={hub.row}><button className={hub.primary} onClick={onAgain}>Play again</button><button className={hub.ghost} onClick={onClose}>Done</button></div>
    </div>
  )
}
function useLoop(fn, deps) {
  useEffect(() => {
    let raf, last = performance.now()
    const tick = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (fn(dt) !== false) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}
function BubblePop({ best, onDone, onClose }) {
  const [run, setRun] = useState(0)
  const st = useRef(null)
  const [, force] = useState(0)
  if (!st.current || st.current.run !== run) st.current = { run, t: 30, score: 0, items: [], spawn: 0, over: false }
  useLoop((dt) => {
    const s = st.current
    if (s.over) return false
    s.t -= dt; s.spawn -= dt
    if (s.spawn <= 0) { s.spawn = 0.32; const r = Math.random(); s.items.push({ id: Math.random(), x: 0.08 + Math.random() * 0.84, y: 1.1, size: 40 + Math.random() * 40, v: 0.18 + Math.random() * 0.16, ph: Math.random() * 6, kind: r < 0.08 ? 'gold' : r < 0.2 ? 'bomb' : 'plain' }) }
    for (const b of s.items) { b.y -= b.v * dt; b.ph += dt * 2 }
    s.items = s.items.filter(b => b.y > -0.15 && !b.dead)
    if (s.t <= 0) { s.t = 0; s.over = true; onDone(s.score); sfx('win') }
    force(n => n + 1)
  }, [run])
  const s = st.current
  const pop = (b) => { if (s.over || b.dead) return; b.dead = true; if (b.kind === 'bomb') { s.score = Math.max(0, s.score - 3); sfx('boom') } else { s.score += b.kind === 'gold' ? 5 : 1; sfx(b.kind === 'gold' ? 'heart' : 'tick') } }
  return (
    <>
      <div className={hub.catchHud}><span><b>{Math.ceil(s.t)}</b>s</span><span>Score <b>{s.score}</b></span><span>Best <b>{Math.max(best, s.over ? s.score : 0)}</b></span></div>
      <div className={`${hub.catchBox} ${styles.bubbleBox}`}>
        {s.items.map(b => <button key={b.id} className={`${styles.bubble} ${styles['b_' + b.kind]}`} style={{ left: `${(b.x + Math.sin(b.ph) * 0.02) * 100}%`, top: `${b.y * 100}%`, width: b.size, height: b.size }} onPointerDown={() => pop(b)}>{b.kind === 'gold' ? '' : b.kind === 'bomb' ? '' : ''}</button>)}
        {s.over && <Over score={s.score} best={best} onAgain={() => setRun(r => r + 1)} onClose={onClose} />}
      </div>
    </>
  )
}
function BonkABuddy({ best, onDone, onClose }) {
  const [run, setRun] = useState(0)
  const st = useRef(null)
  const [, force] = useState(0)
  if (!st.current || st.current.run !== run) st.current = { run, t: 30, score: 0, holes: Array(9).fill(null), spawn: 0.6, over: false, bonk: null }
  useLoop((dt) => {
    const s = st.current
    if (s.over) return false
    s.t -= dt; s.spawn -= dt
    const elapsed = 30 - s.t
    for (let k = 0; k < 9; k++) { const h = s.holes[k]; if (h) { h.left -= dt; if (h.left <= 0) s.holes[k] = null } }
    if (s.spawn <= 0) {
      s.spawn = Math.max(0.32, 0.8 - elapsed / 50)
      const free = s.holes.map((h, k) => (h ? -1 : k)).filter(k => k >= 0)
      if (free.length) { const k = free[Math.floor(Math.random() * free.length)], bad = Math.random() < 0.16; s.holes[k] = { e: bad ? 'spiky' : CAMEOS[Math.floor(Math.random() * CAMEOS.length)], bad, left: Math.max(0.55, 1.1 - elapsed / 45), id: Math.random() } }
    }
    if (s.t <= 0) { s.t = 0; s.over = true; onDone(s.score); sfx('win') }
    force(n => n + 1)
  }, [run])
  const s = st.current
  const bonk = (k) => { const h = s.holes[k]; if (s.over || !h || h.hit) return; h.hit = true; h.left = 0.25; if (h.bad) { s.score = Math.max(0, s.score - 2); sfx('boom') } else { s.score++; sfx('click') } }
  return (
    <>
      <div className={hub.catchHud}><span><b>{Math.ceil(s.t)}</b>s</span><span>Bonks <b>{s.score}</b></span><span>Best <b>{Math.max(best, s.over ? s.score : 0)}</b></span></div>
      <div className={`${hub.catchBox} ${styles.moleBox}`}>
        {s.holes.map((h, k) => (
          <button key={k} className={styles.hole} onPointerDown={() => bonk(k)}>
            {h && <span key={h.id} className={`${styles.moleUp} ${h.hit ? styles.moleHit : ''}`}>{h.hit ? <Piece e="dizzy" size={48} /> : h.bad ? <Piece e="spiky" size={56} /> : <CameoArt c={h.e} size={60} />}</span>}
          </button>
        ))}
        {s.over && <Over score={s.score} best={best} label="Bonks" onAgain={() => setRun(r => r + 1)} onClose={onClose} />}
      </div>
    </>
  )
}
const TOPPINGS = ['pepperoni', 'mushroom', 'pepper', 'cheese']
function PizzaTower({ best, onDone, onClose }) {
  const [run, setRun] = useState(0)
  const st = useRef(null)
  const [, force] = useState(0)
  if (!st.current || st.current.run !== run) st.current = { run, stack: [{ x: 0.3, w: 0.4 }], cur: { x: 0, w: 0.4, dir: 1 }, speed: 0.45, over: false, msg: '', msgT: 0, fall: null }
  useLoop((dt) => {
    const s = st.current
    if (s.over) return false
    const c = s.cur
    c.x += c.dir * s.speed * dt
    if (c.x + c.w > 1) { c.x = 1 - c.w; c.dir = -1 } if (c.x < 0) { c.x = 0; c.dir = 1 }
    s.msgT -= dt
    if (s.fall) { s.fall.y += dt * 2.5; if (s.fall.y > 1.4) s.fall = null }
    force(n => n + 1)
  }, [run])
  const s = st.current
  function drop() {
    if (s.over) return
    const top = s.stack[s.stack.length - 1], c = s.cur
    const l = Math.max(c.x, top.x), r = Math.min(c.x + c.w, top.x + top.w)
    if (r - l <= 0.005) { s.over = true; s.fall = { x: c.x, w: c.w, y: 0 }; sfx('boom'); onDone(s.stack.length - 1); return }
    const perfect = Math.abs(c.x - top.x) < 0.012
    const slab = perfect ? { x: top.x, w: top.w } : { x: l, w: r - l }
    if (!perfect) s.fall = { x: c.x < top.x ? c.x : r, w: c.w - (r - l), y: 0 }
    s.stack.push(slab)
    s.msg = perfect ? 'PERFECT!' : ''; s.msgT = 1
    s.cur = { x: Math.random() < 0.5 ? 0 : 1 - slab.w, w: slab.w, dir: Math.random() < 0.5 ? 1 : -1 }
    s.speed = Math.min(1.4, s.speed + 0.04)
    sfx(perfect ? 'heart' : 'tick')
  }
  useEffect(() => { const k = (e) => { if (e.code === 'Space') { e.preventDefault(); drop() } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  const H = 26, shown = s.stack.slice(-11), base = s.stack.length - shown.length
  return (
    <>
      <div className={hub.catchHud}><span>Height <b>{s.stack.length - 1}</b></span><span>{s.msgT > 0 ? s.msg : ''}</span><span>Best <b>{Math.max(best, s.over ? s.stack.length - 1 : 0)}</b></span></div>
      <div className={`${hub.catchBox} ${styles.pizzaBox}`} onPointerDown={drop}>
        {shown.map((p, k) => <div key={base + k} className={styles.slab} style={{ left: `${p.x * 100}%`, width: `${p.w * 100}%`, bottom: k * H, }}><Piece e={TOPPINGS[(base + k) % TOPPINGS.length]} size={22} /></div>)}
        {!s.over && <div className={`${styles.slab} ${styles.slabLive}`} style={{ left: `${s.cur.x * 100}%`, width: `${s.cur.w * 100}%`, bottom: shown.length * H + 40 }}><Piece e={TOPPINGS[s.stack.length % TOPPINGS.length]} size={22} /></div>}
        {s.fall && <div className={styles.slab} style={{ left: `${s.fall.x * 100}%`, width: `${s.fall.w * 100}%`, bottom: shown.length * H + 40 - s.fall.y * 300, opacity: 0.7 }} />}
        {s.over && <Over score={s.stack.length - 1} best={best} label="Height" onAgain={() => setRun(r => r + 1)} onClose={onClose} />}
      </div>
    </>
  )
}

// ══ April-Fools Mode ═════════════════════════════════════════════════════
const JOKES = [
  'All your games have been replaced with broccoli.', 'A chicken is now in charge of the GameHub.', 'Coins are now worth 0.0001 bananas.',
  'The buttons are feeling shy today.', 'Quack.', 'Your computer just ordered 400 pizzas.', 'Is it just me, or is everything upside down?',
  'Somebody stole your left sock.', 'Aliens have borrowed the Surprise Me button.', 'Loading… loading… still loading… (just kidding)',
  'You are visitor number 1,000,000! (not really)', 'A dinosaur is reading over your shoulder.',
]
export function FoolsLayer({ onOff }) {
  const [joke, setJoke] = useState(null)
  const [runs, setRuns] = useState(0)
  useEffect(() => {
    let t
    const next = () => { t = setTimeout(() => { setJoke(JOKES[Math.floor(Math.random() * JOKES.length)]); sfx('tick'); t = setTimeout(() => { setJoke(null); next() }, 4500) }, 9000 + Math.random() * 9000) }
    next()
    return () => clearTimeout(t)
  }, [])
  // buttons dodge your mouse (three times each, then they give up)
  useEffect(() => {
    let last = 0
    const move = (e) => {
      const now = performance.now(); if (now - last < 70) return; last = now
      for (const el of document.querySelectorAll('main a, main button, header button')) {
        if (el.dataset.noRun != null) continue
        const n = Number(el.dataset.dodges || 0); if (n >= 3) continue
        const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = cx - e.clientX, dy = cy - e.clientY, d = Math.hypot(dx, dy)
        if (d > Math.max(r.width, r.height) / 2 + 30) continue
        const ox = Number(el.dataset.ox || 0) + dx / (d || 1) * 70, oy = Number(el.dataset.oy || 0) + dy / (d || 1) * 50
        el.dataset.ox = ox; el.dataset.oy = oy; el.dataset.dodges = n + 1
        el.style.transition = 'transform 0.18s'; el.style.transform = `translate(${ox}px, ${oy}px)`
      }
    }
    window.addEventListener('pointermove', move)
    return () => {
      window.removeEventListener('pointermove', move)
      for (const el of document.querySelectorAll('[data-dodges]')) { el.style.transform = ''; delete el.dataset.dodges; delete el.dataset.ox; delete el.dataset.oy }
    }
  }, [])
  const offPos = [[50, 92], [12, 70], [86, 30], [50, 92]][Math.min(runs, 3)]
  return createPortal(
    <div className={styles.foolsLayer}>
      {joke && <div className={styles.foolsJoke}>{joke}</div>}
      <button data-no-run className={styles.foolsOff} style={{ left: `${offPos[0]}%`, top: `${offPos[1]}%` }}
        onPointerEnter={() => { if (runs < 3) { setRuns(r => r + 1); sfx('tick') } }}
        onClick={() => { if (runs >= 3) { sfx('win'); onOff() } }}>
        {runs < 3 ? 'APRIL FOOLS! Click to turn it off' : 'OK OK, you got me. Click to turn it off'}
      </button>
    </div>,
    document.body,
  )
}

// ══ Cursor trails (Hub Shop) ═════════════════════════════════════════════
const TRAILS = { 'trail:stars': ['star', 'sparkle'], 'trail:hearts': ['heart'], 'trail:fire': ['fire'], 'trail:bubbles': ['bubble'], 'trail:snow': ['snow'], 'trail:coins': ['coin'], 'trail:slime': ['slime'], 'trail:rainbow': null }
export function CursorTrail() {
  const [trail, setTrail] = useState(() => loadWallet().trail)
  const layer = useRef(null)
  useEffect(() => { const iv = setInterval(() => setTrail(loadWallet().trail), 1500); return () => clearInterval(iv) }, [])
  useEffect(() => {
    if (!trail) return
    let last = 0, hue = 0
    const kind = trail.split(':')[1]
    const move = (e) => {
      if (document.pointerLockElement) return
      const now = performance.now(); if (now - last < 35) return; last = now
      const el = layer.current; if (!el || el.childElementCount > 40) return
      const p = document.createElement('span')
      p.className = `${styles.trail} ${styles['trail_' + kind] || ''}`
      const set = TRAILS[trail]
      if (set) { const f = document.createElement('span'); f.className = floatClass(set[Math.floor(Math.random() * set.length)]); p.appendChild(f) }
      else { hue = (hue + 24) % 360; p.style.background = `hsl(${hue} 100% 60%)` }
      p.style.left = `${e.clientX + (Math.random() - 0.5) * 10}px`; p.style.top = `${e.clientY + (Math.random() - 0.5) * 10}px`
      p.style.setProperty('--dx', `${(Math.random() - 0.5) * 40}px`)
      p.addEventListener('animationend', () => p.remove())
      el.appendChild(p)
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [trail])
  if (!trail) return null
  return createPortal(<div ref={layer} className={styles.trailLayer} aria-hidden="true" />, document.body)
}

// ══ The fun layer on top of every game ═══════════════════════════════════
// Boss damage while you play, the Mystery Box twist, and cameo visitors.
export function FunOverlay({ game, say }) {
  // ── boss damage: 5 HP every 5 seconds you're actually playing ──
  useEffect(() => {
    const first = loadBoss()
    const isNew = !first.games.includes(game) && first.dmg < BOSS_HP
    const iv = setInterval(() => {
      if (document.hidden) return
      const before = loadBoss()
      const s = hitBoss(5, game)
      if (before.dmg < BOSS_HP && s.dmg >= BOSS_HP) say(`You defeated ${bossOfWeek(s.week).name}! Go to the home page for your reward!`, 7000)
    }, 5000)
    if (isNew) { const t = setTimeout(() => say(`COMBO! First time playing this game this week: ${NEW_GAME_HIT} damage to ${bossOfWeek().name}!`, 5000), 6000); return () => { clearInterval(iv); clearTimeout(t) } }
    return () => clearInterval(iv)
  }, [game]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── the Mystery Box twist ──
  const [m, setM] = useState(loadMystery)
  const twistOn = m.opened && m.game === game && m.on && !m.done
  const twist = TWISTS.find(t => t.id === m.twist)
  useEffect(() => {
    if (!twistOn) return
    const cls = 'twist-' + m.twist
    document.documentElement.classList.add(cls, 'twisted')
    const iv = setInterval(() => {
      if (document.hidden) return
      const s = loadMystery(); if (s.done || s.game !== game) return
      s.played = (s.played || 0) + 1
      if (s.played >= MYSTERY_SECONDS) { s.done = true; if (earn(`mystery:${s.day}`, MYSTERY_COINS)) say(`Mystery Box complete! +${MYSTERY_COINS}`, 6000); sfx('win') }
      saveMystery(s); setM(s)
    }, 1000)
    return () => { clearInterval(iv); document.documentElement.classList.remove(cls, 'twisted') }
  }, [twistOn, game]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── cameos: someone from another game peeks in now and then ──
  const [cameo, setCameo] = useState(null)
  useEffect(() => {
    let t
    const show = () => {
      const c = cameoFor(game), side = ['left', 'right', 'bottom'][Math.floor(Math.random() * 3)]
      setCameo({ ...c, side, at: 15 + Math.random() * 65 })
      t = setTimeout(() => { setCameo(null); t = setTimeout(show, 110000 + Math.random() * 90000) }, 7000)
    }
    t = setTimeout(show, 45000 + Math.random() * 60000)
    return () => clearTimeout(t)
  }, [game])
  function grab(e) {
    e.preventDefault(); e.stopPropagation()
    const c = cameo; setCameo(null)
    const first = catchCameo(c.id, game)
    const n = Object.keys(loadCameos()).length
    if (first && earn(`cameo:${c.id}`, 10)) say(`You caught ${c.name}! +10 (${n}/${CAMEOS.length} in your Cameo Album)`, 6000)
    else say(`${c.name} says hi again!`, 3000)
    sfx('secret')
  }
  return createPortal(
    <div data-hub-overlay className={styles.funOverlay}>
      {twistOn && twist && (
        <div className={styles.twistBadge}>
          Mystery twist: {twist.name} · {Math.max(0, MYSTERY_SECONDS - (m.played || 0))}s to go
          <button onClick={() => { const s = { ...loadMystery(), on: false }; saveMystery(s); setM(s) }}>turn off</button>
        </div>
      )}
      {cameo && (
        <button className={`${styles.cameo} ${styles['cameo_' + cameo.side]}`} style={cameo.side === 'bottom' ? { left: `${cameo.at}%` } : { top: `${cameo.at}%` }}
          onPointerDown={grab} onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()} aria-label={`${cameo.name} is peeking in! Click to catch them`}>
          <span className={styles.cameoFace}><CameoArt c={cameo} size={64} /></span>
          <span className={styles.cameoSay}>{cameo.line}</span>
        </button>
      )}
    </div>,
    document.body,
  )
}
