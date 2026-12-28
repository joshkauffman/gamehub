// ── Ruin Your Life, Part 2: mini-games and menus ──
import { useEffect, useRef, useState } from 'react'
import styles from './RuinYourLife.module.css'
import { CROPS, RECIPES, MACHINES, PART_PRICE, ARCADE, PRIZES, fishInfo } from './data.js'
import { sfx } from './sound.js'

export function Modal({ title, children, onClose, wide }) {
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return <div className={styles.modalWrap} onClick={onClose}><div className={`${styles.modal} ${wide ? styles.wide : ''}`} onClick={e => e.stopPropagation()}><div className={styles.mhead}><h2>{title}</h2><button onClick={onClose} aria-label="Close">✕</button></div>{children}</div></div>
}
const useLoop = (fn, on = true) => { const r = useRef(fn); r.current = fn; useEffect(() => { if (!on) return; let raf = 0, last = performance.now(); const t = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; r.current(dt); raf = requestAnimationFrame(t) }; raf = requestAnimationFrame(t); return () => cancelAnimationFrame(raf) }, [on]) }

// ── fishing: wait for the bite, then keep the fish in the box ──
export function Fishing({ where, act, onClose }) {
  const [phase, setPhase] = useState('cast') // cast, wait, bite, reel, done
  const [got, setGot] = useState(null)
  const st = useRef({ t: 0, fish: 0.5, fv: 0, box: 0.3, hold: false, prog: 0.3, time: 0 })
  const [, setT] = useState(0)
  useEffect(() => { const d = (e) => { if (e.code === 'Space') { e.preventDefault(); press(true) } }; const u = (e) => { if (e.code === 'Space') st.current.hold = false }; window.addEventListener('keydown', d); window.addEventListener('keyup', u); return () => { window.removeEventListener('keydown', d); window.removeEventListener('keyup', u) } })
  function press(down) {
    const S = st.current
    if (phase === 'cast') { setPhase('wait'); S.t = 1.5 + Math.random() * 3; sfx.whoosh() }
    else if (phase === 'wait') { setPhase('cast'); setGot({ name: 'Too early! The fish swam off.', emoji: '💨' }) }
    else if (phase === 'bite') { setPhase('reel'); S.prog = 0.3; S.time = 0; sfx.click() }
    if (down && phase === 'reel') S.hold = true
  }
  useLoop((dt) => {
    const S = st.current
    if (phase === 'wait') { S.t -= dt; if (S.t <= 0) { setPhase('bite'); S.t = 0.9; sfx.splat() } }
    else if (phase === 'bite') { S.t -= dt; if (S.t <= 0) { setPhase('cast'); setGot({ name: 'Too slow. It got away!', emoji: '🐟💨' }) } }
    else if (phase === 'reel') {
      S.time += dt
      if (Math.random() < dt * 1.5) S.fv = (Math.random() - 0.5) * (where === 'sea' ? 1.6 : 1.1)
      S.fish = Math.max(0.03, Math.min(0.97, S.fish + S.fv * dt))
      S.box = Math.max(0, Math.min(0.72, S.box + (S.hold ? 0.9 : -0.8) * dt))
      const inside = S.fish > S.box && S.fish < S.box + 0.28
      S.prog = Math.max(0, Math.min(1, S.prog + (inside ? 0.32 : -0.22) * dt))
      if (S.prog >= 1) { const info = act('catch', where); setGot(info); setPhase('cast'); sfx.coin() }
      else if (S.prog <= 0) { setGot({ name: 'The line snapped! It got away.', emoji: '😩' }); setPhase('cast') }
      setT(x => x + 1)
    }
  }, phase === 'wait' || phase === 'bite' || phase === 'reel')
  const S = st.current
  return (
    <Modal title="🎣 Fishing" onClose={onClose}>
      {phase === 'reel' ? <>
        <p className={styles.muted}>Hold the mouse button or Space to lift the green box. Keep the fish inside it!</p>
        <div className={styles.reel} onPointerDown={() => { S.hold = true }} onPointerUp={() => { S.hold = false }} onPointerLeave={() => { S.hold = false }}>
          <div className={styles.reelBox} style={{ bottom: `${S.box * 100}%` }} />
          <div className={styles.reelFish} style={{ bottom: `${S.fish * 100}%` }}>🐟</div>
        </div>
        <div className={styles.bar}><i style={{ width: `${S.prog * 100}%`, background: '#5aff8a' }} /><span>reeling…</span></div>
      </> : <>
        <div className={styles.pond}>{phase === 'bite' ? <b className={styles.bite}>❗</b> : phase === 'wait' ? <span>🎣 …</span> : <span>🎣</span>}</div>
        {got && <p className={styles.quote}>{got.emoji} {got.value != null ? `You caught: ${got.name}!${got.value ? ` (worth $${got.value})` : ''}` : got.name}</p>}
        <button className={styles.bigBtn} onClick={() => press()}>{phase === 'cast' ? 'Cast the line' : phase === 'bite' ? 'REEL IT IN!' : 'Wait for a bite…'}</button>
        <p className={styles.muted}>{where === 'sea' ? 'Sea fish fight hard, but they\'re worth more.' : 'Cast, wait for the ❗, then click fast.'} Sell fish at Dog Gone Diner, or cook them.</p>
      </>}
    </Modal>
  )
}

// ── the farm at the cabin ──
export function Farm({ save, act, onClose }) {
  const now = save.day * 24 + save.time
  return (
    <Modal title="🌱 Your farm" onClose={onClose}>
      <p className={styles.muted}>Buy seeds right here (honor system). Crops grow while you play, even when you're far away.</p>
      <div className={styles.plots}>{save.farm.map((f, k) => {
        if (!f) return <div key={k} className={styles.plot}><b>Empty plot</b>{Object.entries(CROPS).map(([id, C]) => <button key={id} onClick={() => act('plant', { k, crop: id })}>{C.emoji} {C.name} ${C.seed}</button>)}</div>
        const C = CROPS[f.crop], p = Math.min(1, (now - f.at) / C.hours)
        return <div key={k} className={styles.plot}><b>{C.emoji} {C.name}</b>{p >= 1 ? <button className={styles.on} onClick={() => act('harvest', k)}>🧺 Harvest!</button> : <><div className={styles.bar}><i style={{ width: `${p * 100}%`, background: '#5aff8a' }} /><span>{Math.ceil((1 - p) * C.hours)} h left</span></div></>}</div>
      })}</div>
      <p className={styles.muted}>In your bag: {Object.entries(save.bag.crops).filter(([, n]) => n > 0).map(([id, n]) => `${CROPS[id].emoji}×${n}`).join(' ') || 'no crops yet'}. Clover the horse loves carrots!</p>
    </Modal>
  )
}

// ── cooking: stop the needle in the green, three times ──
export function Cook({ save, act, onClose }) {
  const [recipe, setRecipe] = useState(null)
  const [hits, setHits] = useState([])
  const st = useRef({ x: 0, v: 1 })
  const [, setT] = useState(0)
  const zone = [0.42, 0.62]
  useLoop((dt) => { const S = st.current; S.x += S.v * dt * (0.9 + hits.length * 0.35); if (S.x > 1) { S.x = 1; S.v = -1 } if (S.x < 0) { S.x = 0; S.v = 1 } setT(t => t + 1) }, !!recipe && hits.length < 3)
  const fishN = Object.values(save.bag.fish).reduce((a, b) => a + b, 0)
  const can = (R) => Object.entries(R.needs).every(([k, n]) => (k === 'fish' ? fishN : save.bag.crops[k] || 0) >= n)
  function stir() {
    const ok = st.current.x > zone[0] && st.current.x < zone[1]
    const h = [...hits, ok]; setHits(h); ok ? sfx.coin() : sfx.nope()
    if (h.length === 3) { const good = h.filter(Boolean).length >= 2; act('cook', { recipe, burnt: !good }); setTimeout(() => { setRecipe(null); setHits([]) }, 900) }
  }
  return (
    <Modal title="🍳 Cooking" onClose={onClose}>
      {!recipe ? <div className={styles.list}>{Object.entries(RECIPES).map(([id, R]) => <div key={id} className={styles.line}><span className={styles.big2}>{R.emoji}</span><div><b>{R.name}</b><small>Needs {Object.entries(R.needs).map(([k, n]) => `${n} ${k}`).join(' + ')} · heals {R.heal} · sells for ${R.value}</small></div><button disabled={!can(R)} onClick={() => { setRecipe(id); setHits([]); st.current.x = 0 }}>Cook</button></div>)}
        <p className={styles.muted}>You have {fishN} fish and {Object.entries(save.bag.crops).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`).join(', ') || 'no crops'}. Catch fish at the pond, lake or pier. Grow crops at the cabin.</p></div>
        : <>
          <p>{RECIPES[recipe].emoji} <b>{RECIPES[recipe].name}</b>: click STIR when the needle is in the green. Get 2 out of 3 or it burns!</p>
          <div className={styles.meter}><i className={styles.zone} style={{ left: `${zone[0] * 100}%`, width: `${(zone[1] - zone[0]) * 100}%` }} /><b style={{ left: `${st.current.x * 100}%` }} /></div>
          <div className={styles.row}>{[0, 1, 2].map(k => <span key={k} className={styles.big2}>{hits[k] == null ? '⚪' : hits[k] ? '✅' : '❌'}</span>)}</div>
          <button className={styles.bigBtn} disabled={hits.length >= 3} onClick={stir}>🥄 STIR</button>
        </>}
    </Modal>
  )
}

// ── piano: hit the notes as they reach the line (D F J K) ──
export function Piano({ act, onClose }) {
  const [state, setState] = useState('ready')
  const st = useRef({ notes: [], t: 0, spawn: 0, hits: 0, miss: 0, flash: [0, 0, 0, 0] })
  const [, setT] = useState(0)
  const KEYS = ['d', 'f', 'j', 'k']
  const hit = (lane) => {
    const S = st.current
    const n = S.notes.find(n => n.lane === lane && !n.done && Math.abs(n.y - 0.85) < 0.08)
    S.flash[lane] = 0.15
    if (n) { n.done = true; S.hits++; sfx.happy() } else { S.miss++; sfx.click() }
  }
  useEffect(() => { const d = (e) => { const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0 && state === 'play') hit(i) }; window.addEventListener('keydown', d); return () => window.removeEventListener('keydown', d) })
  useLoop((dt) => {
    const S = st.current
    S.t += dt; S.spawn -= dt
    if (S.spawn <= 0 && S.t < 20) { S.spawn = Math.max(0.28, 0.6 - S.t * 0.015); S.notes.push({ lane: Math.floor(Math.random() * 4), y: 0, done: false }) }
    for (const n of S.notes) n.y += dt * 0.55
    S.notes = S.notes.filter(n => { if (n.y > 1 && !n.done) { S.miss++; return false } return n.y <= 1 })
    S.flash = S.flash.map(f => Math.max(0, f - dt))
    if (S.t > 22) { setState('done'); act('tips', S.hits * 0.6) }
    setT(x => x + 1)
  }, state === 'play')
  const S = st.current
  return (
    <Modal title="🎹 The park piano" onClose={onClose}>
      {state === 'ready' && <><p>Press <kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd> (or tap the lanes) when a note reaches the line. The better you play, the more people tip.</p><button className={styles.bigBtn} onClick={() => { st.current = { notes: [], t: 0, spawn: 1, hits: 0, miss: 0, flash: [0, 0, 0, 0] }; setState('play') }}>🎵 Play a song</button></>}
      {state !== 'ready' && <div className={styles.lanes}>{[0, 1, 2, 3].map(l => <div key={l} className={styles.lane} style={{ background: S.flash[l] > 0 ? '#ff3ad844' : undefined }} onPointerDown={() => state === 'play' && hit(l)}>
        {S.notes.filter(n => n.lane === l && !n.done).map((n, i) => <i key={i} style={{ top: `${n.y * 100}%` }} />)}
        <b>{KEYS[l].toUpperCase()}</b></div>)}<div className={styles.hitLine} /></div>}
      {state === 'done' && <><p className={styles.quote}>🎶 {S.hits} notes hit, {S.miss} missed.</p><button onClick={() => setState('ready')}>Play again</button></>}
    </Modal>
  )
}

// ── the arcade ──
export function Arcade({ save, act, onClose }) {
  const [game, setGame] = useState(null)
  if (game === 'bonk') return <BotBonk act={act} onBack={() => setGame(null)} />
  if (game === 'dodge') return <NeonDodge act={act} onBack={() => setGame(null)} />
  if (game === 'cards') return <Glow21 save={save} act={act} onBack={() => setGame(null)} />
  return (
    <Modal title="🕹️ The Arcade" onClose={onClose}>
      <p className={styles.muted}>Win tickets, trade them for prizes. You have <b>🎟️ {save.tickets}</b> tickets.</p>
      <div className={styles.list}>{Object.entries(ARCADE).map(([id, A]) => <div key={id} className={styles.line}><span className={styles.big2}>{A.emoji}</span><div><b>{A.name}</b><small>{A.desc}</small></div><button onClick={() => { if (A.price && !act('arcadePay')) return; setGame(id) }}>{A.price ? `$${A.price}` : 'Sit down'}</button></div>)}</div>
      <h3>🎁 Prize counter</h3>
      <div className={styles.row}>{Object.entries(PRIZES).map(([k, P]) => <button key={k} disabled={!!save.owned[k]} onClick={() => act('prize', k)}>{P.name} · 🎟️ {P.tickets}{save.owned[k] ? ' ✓' : ''}</button>)}</div>
    </Modal>
  )
}
function BotBonk({ act, onBack }) {
  const [up, setUp] = useState(-1), [score, setScore] = useState(0), [left, setLeft] = useState(30), [over, setOver] = useState(false)
  const st = useRef({ t: 0, next: 0.6, life: 0, left: 30, score: 0 })
  useLoop((dt) => {
    const S = st.current
    S.left -= dt; S.next -= dt; S.life -= dt
    if (S.life <= 0 && up >= 0) setUp(-1)
    if (S.next <= 0) { S.next = Math.max(0.35, 0.8 - (30 - S.left) * 0.012); S.life = S.next * 0.95; setUp(Math.floor(Math.random() * 9)) }
    setLeft(Math.ceil(S.left))
    if (S.left <= 0) { setOver(true); act('tickets', S.score) }
  }, !over)
  return (
    <Modal title="🤖 Bot Bonk" onClose={onBack}>
      <div className={styles.row}><b>Score {score}</b><span>⏱ {left}s</span></div>
      <div className={styles.holes}>{Array.from({ length: 9 }, (_, i) => <button key={i} className={i === up ? styles.on : ''} onPointerDown={() => { if (i === up && !over) { sfx.bonk(); setUp(-1); st.current.score++; setScore(st.current.score) } }}>{i === up ? '🤖' : '🕳️'}</button>)}</div>
      {over && <><p className={styles.quote}>Time! You bonked {score} bots. +🎟️ {score}</p><button onClick={onBack}>Back to the arcade</button></>}
    </Modal>
  )
}
function NeonDodge({ act, onBack }) {
  const cv = useRef(null), [over, setOver] = useState(null)
  const st = useRef({ x: 0.5, blocks: [], t: 0, spawn: 0, l: false, r: false })
  useEffect(() => { const d = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') st.current.l = true; if (e.key === 'ArrowRight' || e.key === 'd') st.current.r = true }; const u = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') st.current.l = false; if (e.key === 'ArrowRight' || e.key === 'd') st.current.r = false }; window.addEventListener('keydown', d); window.addEventListener('keyup', u); return () => { window.removeEventListener('keydown', d); window.removeEventListener('keyup', u) } }, [])
  useLoop((dt) => {
    const S = st.current, c = cv.current; if (!c) return
    S.t += dt; S.spawn -= dt
    S.x = Math.max(0.05, Math.min(0.95, S.x + ((S.r ? 1 : 0) - (S.l ? 1 : 0)) * dt * 0.9))
    if (S.spawn <= 0) { S.spawn = Math.max(0.12, 0.5 - S.t * 0.012); S.blocks.push({ x: Math.random(), y: -0.05, w: 0.08 + Math.random() * 0.1, v: 0.35 + S.t * 0.02 }) }
    for (const b of S.blocks) b.y += b.v * dt
    S.blocks = S.blocks.filter(b => b.y < 1.1)
    const g = c.getContext('2d'), W = c.width, H = c.height
    g.fillStyle = '#0a0814'; g.fillRect(0, 0, W, H)
    g.fillStyle = '#ff3ad8'; for (const b of S.blocks) g.fillRect((b.x - b.w / 2) * W, b.y * H, b.w * W, 14)
    g.fillStyle = '#3af0ff'; g.fillRect(S.x * W - 12, H - 30, 24, 18)
    g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(`${S.t.toFixed(1)}s`, 8, 20)
    if (S.blocks.some(b => Math.abs(b.x - S.x) < b.w / 2 + 12 / W && b.y * H > H - 44 && b.y * H < H - 12)) { const n = Math.floor(S.t); setOver(n); sfx.crash(); act('tickets', n) }
  }, over == null)
  return (
    <Modal title="🟪 Neon Dodge" onClose={onBack}>
      <canvas ref={cv} width={320} height={380} className={styles.dodge} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); st.current.x = (e.clientX - r.left) / r.width }} />
      <p className={styles.muted}>Arrow keys (or move the mouse) to dodge.</p>
      {over != null && <><p className={styles.quote}>You lasted {over} seconds. +🎟️ {over}</p><button onClick={onBack}>Back to the arcade</button></>}
    </Modal>
  )
}
// Lucky Lou's card table: closer to 21 than Lou wins
const draw = () => { const v = Math.floor(Math.random() * 13) + 1; return { v, s: ['♠', '♥', '♦', '♣'][Math.floor(Math.random() * 4)] } }
const total = (h) => { let t = 0, aces = 0; for (const c of h) { const v = c.v > 10 ? 10 : c.v; t += v === 1 ? 11 : v; if (v === 1) aces++ } while (t > 21 && aces--) t -= 10; return t }
const face = (c) => `${{ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[c.v] || c.v}${c.s}`
function Glow21({ save, act, onBack }) {
  const [bet, setBet] = useState(5), [me, setMe] = useState(null), [lou, setLou] = useState([]), [msg, setMsg] = useState('"Sit down, sit down. Lucky Lou never loses."')
  const done = me && msg.startsWith('!')
  function deal() { if (save.money < bet) { setMsg('"You can\'t bet money you don\'t have, kid."'); return } setMe([draw(), draw()]); setLou([draw()]); setMsg('Hit or stand?') }
  function finish(hand, l) { let L = [...l]; while (total(L) < 17) L.push(draw()); setLou(L); const a = total(hand), b = total(L); let d = 0, m
    if (a > 21) { d = -bet; m = `Bust! You went over. -$${bet}` } else if (b > 21 || a > b) { d = bet; m = `You win! +$${bet} "…Lucky Lou is not so lucky today."` } else if (a === b) m = 'A tie. Nobody wins.'; else { d = -bet; m = `Lou wins. -$${bet} "Told you."` }
    act('bet', d); setMsg('!' + m); d > 0 ? sfx.coin() : d < 0 ? sfx.nope() : sfx.click() }
  function hit() { const h = [...me, draw()]; setMe(h); if (total(h) > 21) finish(h, lou) }
  return (
    <Modal title="🃏 Glow 21 with Lucky Lou" onClose={onBack}>
      <p className={styles.quote}>{msg.replace(/^!/, '')}</p>
      {me && <><p>Lou: {lou.map(face).join(' ')} {done ? `(${total(lou)})` : ''}</p><p>You: {me.map(face).join(' ')} ({total(me)})</p></>}
      {!me || done ? <div className={styles.row}><span>Bet:</span>{[5, 10, 25].map(b => <button key={b} className={bet === b ? styles.on : ''} onClick={() => setBet(b)}>${b}</button>)}<button className={styles.bigBtn} onClick={deal}>Deal</button></div>
        : <div className={styles.row}><button onClick={hit}>👆 Hit</button><button onClick={() => finish(me, lou)}>✋ Stand</button></div>}
      <p className={styles.muted}>Get closer to 21 than Lou without going over. Face cards are 10, aces are 1 or 11. You have ${save.money}.</p>
    </Modal>
  )
}

// ── the haunted lock ──
export function Keypad({ act, onClose }) {
  const [code, setCode] = useState('')
  return (
    <Modal title="🔢 Grandpa's lock" onClose={onClose}>
      <p className={styles.quote}>"How many windows, candles and pictures are in this room? Put the numbers in that order."</p>
      <div className={styles.keypad}><b>{code.padEnd(3, '_')}</b>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => <button key={n} onClick={() => { sfx.click(); setCode((code + n).slice(-3)) }}>{n}</button>)}<button onClick={() => setCode('')}>Clear</button><button className={styles.on} onClick={() => { if (act('keypad', code)) onClose(); else setCode('') }}>Open</button></div>
    </Modal>
  )
}

// ── Big Rocco ──
export function Rocco({ meals, act, onClose }) {
  return (
    <Modal title="😤 Big Rocco" onClose={onClose}>
      <p className={styles.quote}>"So YOU'RE the one in the mask. Everybody's talking about you. You know what I think? I think you're all talk."</p>
      <div className={styles.choices}>
        <button className={styles.bad} onClick={() => { act('rocco', 'fight'); onClose() }}>👊 "Wanna find out?" (fight him)</button>
        <button disabled={!meals} onClick={() => { act('rocco', 'meal'); onClose() }}>🍲 "You look hungry. Here." (give him a cooked meal{meals ? '' : ': you have none'})</button>
        <button className={styles.ghostBtn} onClick={() => { act('rocco', 'later'); onClose() }}>Walk away (for now)</button>
      </div>
    </Modal>
  )
}

// ── the memory you just found ──
export function Memory({ memory, onClose }) {
  return <Modal title={`${memory.emoji} A lost memory: ${memory.name}`} onClose={onClose}><p className={styles.quote}>{memory.text}</p><button className={styles.bigBtn} onClick={onClose}>…</button></Modal>
}
// ── the big reveal, and your choice ──
export function Reveal({ lines, act, onClose }) {
  const [i, setI] = useState(0)
  return (
    <div className={styles.modalWrap}><div className={styles.story}>
      <p>{lines[i]}</p>
      {i < lines.length - 1 ? <button className={styles.bigBtn} onClick={() => setI(i + 1)}>…</button> : <div className={styles.choices}>
        <button className={styles.bigBtn} onClick={() => { act('choose', 'off'); onClose() }}>🙂 Take off the mask</button>
        <button className={styles.bigBtn} onClick={() => { act('choose', 'keep'); onClose() }}>🎭 Keep the mask</button>
      </div>}
    </div></div>
  )
}

// ── the junkyard: build machines out of parts ──
export function Junk({ save, act, onClose }) {
  return (
    <Modal title="🔧 The Junkyard" onClose={onClose}>
      <p className={styles.quote}>"Bring me bolts and parts, I'll build you anything. You've got 🔩 {save.parts}."</p>
      <div className={styles.list}>{Object.entries(MACHINES).map(([id, M]) => <div key={id} className={styles.line}><span className={styles.big2}>{M.emoji}</span><div><b>{M.name}</b><small>{M.desc}</small><small>🔩 {M.parts} parts + ${M.price}</small></div><button disabled={!!save.machines[id]} onClick={() => act('build', id)}>{save.machines[id] ? 'Built ✓' : 'Build'}</button></div>)}</div>
      <div className={styles.row}><button onClick={() => act('buyPart')}>Buy 1 part (${PART_PRICE})</button><span className={styles.muted}>Glowing blue bolts are hidden all over: rooftops, the forest, the sea floor, the caves and the old house.</span></div>
    </Modal>
  )
}
// selling at the diner
export function SellList({ save, act }) {
  const rows = [
    ...Object.entries(save.bag.fish).filter(([, n]) => n > 0).map(([id, n]) => { const f = fishInfo(id); return { type: 'fish', id, n, name: f.name, emoji: f.emoji, v: f.value } }),
    ...Object.entries(save.bag.crops).filter(([, n]) => n > 0).map(([id, n]) => ({ type: 'crops', id, n, name: CROPS[id].name, emoji: CROPS[id].emoji, v: CROPS[id].value })),
    ...Object.entries(save.bag.meals).filter(([, n]) => n > 0).map(([id, n]) => ({ type: 'meals', id, n, name: RECIPES[id].name, emoji: RECIPES[id].emoji, v: RECIPES[id].value })),
  ]
  if (!rows.length) return null
  return <><h3>💵 Sell to the cook</h3><div className={styles.list}>{rows.map(r => <div key={r.type + r.id} className={styles.line}><span className={styles.big2}>{r.emoji}</span><div><b>{r.name} ×{r.n}</b></div><button onClick={() => act('sell', { type: r.type, id: r.id })}>Sell ${r.v}</button></div>)}</div></>
}
