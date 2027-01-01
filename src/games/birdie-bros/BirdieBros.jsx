// ── Birdie Bros: fling the birds, knock down the sneaky goblins' towers! ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './BirdieBros.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { BIRDS, BIRD_ORDER, WORLDS, LEVELS_PER_WORLD, unlockedBirds, KEY_LEVELS, keysEarned, keysLeft } from './data.js'
import { makeLevel } from './levels.js'
import { createGame, step, draw, aimFrom, launch, usePower, toWorld, toScreen, drawBird, drawTitleScene, text, W, H, SLING } from './game.js'

const KEY = () => pkey('birdie-bros')
const load = () => { try { return { stars: {}, best: {}, bossBeaten: {}, bought: [], ...(JSON.parse(localStorage.getItem(KEY())) || {}) } } catch { return { stars: {}, best: {}, bossBeaten: {}, bought: [] } } }
const DPR = Math.min(1.5, window.devicePixelRatio || 1)
const lid = (w, l) => `${w}-${l}`
const worldOpen = (S, w) => UNLOCK_ALL || w === 0 || S.bossBeaten[w - 1]
const levelOpen = (S, w, l) => UNLOCK_ALL || l === 0 || (S.stars[lid(w, l - 1)] || 0) > 0

export default function BirdieBros() {
  const [S, setS] = useState(load)
  const [screen, setScreen] = useState('title')
  const [world, setWorld] = useState(0)
  const [level, setLevel] = useState(null), [prep, setPrep] = useState(null)
  const save = (fn) => setS(old => { const n = JSON.parse(JSON.stringify(old)); fn(n); try { localStorage.setItem(KEY(), JSON.stringify(n)) } catch { /* ignore */ } return n })
  useEffect(() => { window.__birdieGo = (w, l) => { setWorld(w); setLevel({ w, l, n: Math.random() }); setScreen('play') } }, [])
  return (
    <div className={styles.page}>
      {screen !== 'play' && <TitleScene />}
      {screen === 'title' && (
        <div className={styles.title}>
          <Logo />
          <p>The sneaky goblins stole the Birdie Bros' shiny eggs and hid in their towers. Fling the birds and knock them all down!</p>
          <div className={styles.row}>
            <button className={styles.big} onClick={() => { unlockAudio(); sfx('click'); setScreen('map') }}>Play!</button>
            <button className={styles.alt} onClick={() => { sfx('click'); setScreen('roster') }}>The Birdie Bros</button>
          </div>
          <Link to="/" className={styles.link}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'map' && <LevelMap S={S} onPlay={(w, l) => { sfx('click'); setWorld(w); setPrep({ w, l }); setScreen('prep') }} onBack={() => setScreen('title')} onBirds={() => setScreen('roster')} />}
      {screen === 'prep' && prep && <Flock S={S} w={prep.w} l={prep.l} onBack={() => setScreen('map')} onGo={(team) => { save(n => { n.team = team }); setLevel({ w: prep.w, l: prep.l, n: Math.random(), team }); setScreen('play') }} />}
      {screen === 'roster' && <Roster S={S} save={save} onBack={() => setScreen('map')} />}
      {screen === 'play' && level && <Play key={level.n} S={S} level={level} save={save}
        onNext={() => { const l = level.l + 1; if (l > LEVELS_PER_WORLD) { setScreen('map') } else setLevel({ w: level.w, l, n: Math.random() }) }}
        onRetry={() => setLevel({ ...level, n: Math.random() })} onMenu={() => setScreen('map')} />}
    </div>
  )
}
function TitleScene() {
  const ref = useRef(null)
  useEffect(() => { const c = ref.current, g = c.getContext('2d'); let raf, t = 0, last = performance.now(); g.setTransform(DPR, 0, 0, DPR, 0, 0); const line = BIRD_ORDER
    const loop = (now) => { raf = requestAnimationFrame(loop); t += Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; drawTitleScene(g, Math.floor(t / 12) % WORLDS.length, t); line.slice((Math.floor(t / 12) * 7) % line.length).concat(line).slice(0, 14).forEach((k, i) => { const x = 40 + i * 64, hop = Math.abs(Math.sin(t * 3 + i * 0.7)) * 14; drawBird(g, k, x, H - 80 - hop, 17, 0, t + i, null) }) }
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf) }, [])
  return <canvas ref={ref} width={W * DPR} height={H * DPR} className={styles.scene} />
}
function Logo() {
  return <h1 className={styles.logo}><span>BIRDIE</span><span>BROS</span></h1>
}
function BirdPic({ kind, size = 90, locked }) {
  const ref = useRef(null)
  useEffect(() => { const c = ref.current, g = c.getContext('2d'); let raf, t = 0; const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; g.clearRect(0, 0, size, size); g.save(); if (locked) g.filter = 'brightness(0) opacity(0.35)'; drawBird(g, kind, size / 2, size / 2 + Math.sin(t * 3) * 3, size * 0.27, 0, t, null); g.restore() }; loop(); return () => cancelAnimationFrame(raf) }, [kind, size, locked])
  return <canvas ref={ref} width={size} height={size} />
}
function Roster({ S, save, onBack }) {
  const have = unlockedBirds(S), left = keysLeft(S)
  return (
    <div className={styles.panel}>
      <h2>The Bird House</h2>
      <p className={styles.keyBar}><KeyIcon size={26} /> {left} {left === 1 ? 'key' : 'keys'} to spend. Find keys on the level map, and get one for every level you finish with three stars!</p>
      {[['', BIRD_ORDER.filter(k => !BIRDS[k].special)], ['Special Friends: eagles and goblins on your side!', BIRD_ORDER.filter(k => BIRDS[k].special)]].map(([head, list]) => <div key={head}>{head && <h3 className={styles.specialHead}>{head}</h3>}<div className={styles.roster}>{list.map(k => { const got = UNLOCK_ALL || have.includes(k), B = BIRDS[k], w = WORLDS.findIndex(Wd => Wd.newBird === k); return (
        <div key={k} className={B.special ? `${styles.bird} ${styles.specialBird}` : styles.bird}><BirdPic kind={k} locked={!got} /><b>{got ? B.name : '???'}</b>{!got && B.keys && <button className={styles.buy} disabled={left < B.keys} onClick={() => { sfx('secret'); save(n => { n.bought = [...(n.bought || []), k] }) }}><KeyIcon size={18} /> Unlock for {B.keys}</button>}<small>{got ? `${B.kind}. ${B.desc}` : B.keys ? `Open the cage with ${B.keys} keys!` : k === 'boomer' ? 'Beat the last boss to meet this Bro!' : `Unlocks in world ${w + 1}: ${WORLDS[w].name}`}</small></div>) })}</div></div>)}
      <button className={styles.alt} onClick={onBack}>Back</button>
    </div>
  )
}

function Play({ S, level, save, onNext, onRetry, onMenu }) {
  const ref = useRef(null), G = useRef(null), aim = useRef(null), dragging = useRef(false)
  const [, setTick] = useState(0), [result, setResult] = useState(null)
  const L = useRef(null)
  if (!L.current) {
    L.current = makeLevel(level.w, level.l)
    if (level.team?.length) { const q = []; while (q.length < L.current.birds) q.push(level.team[q.length % level.team.length]); L.current.queue = q } else {
    // the birds for this level: the world's new bird first (if you have it), then a mix of the ones you have
    const have = UNLOCK_ALL ? BIRD_ORDER : unlockedBirds(S)
    const star = WORLDS[level.w].newBird, list = []
    if (have.includes(star)) list.push(star)
    let k = level.l * 3 + level.w
    for (let tries = 0; list.length < L.current.birds && tries < 200; tries++) { const b = have[k % have.length]; if (!list.includes(b) || tries > have.length * 2) list.push(b); k += 7 } // (7 steps through every bird, and the try limit means it can never get stuck)
    L.current.queue = list
  } }
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0)
    G.current = createGame(L.current, L.current.queue); window.__birdie = G.current
    let raf, last = performance.now(), hud = 0, ended = false
    const toGame = (e) => { const r = c.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return toWorld(G.current, (p.clientX - r.left) / r.width * W, (p.clientY - r.top) / r.height * H) }
    const down = (e) => {
      const g2 = G.current, m = toGame(e)
      if (g2.state === 'aim' && g2.current && Math.hypot(m.x - SLING.x, m.y - SLING.y) < 3) { dragging.current = true; aim.current = aimFrom(g2, m.x, m.y); e.preventDefault() }
      else if (g2.state === 'fly') { if (usePower(g2, g2.active, m)) sfx('boom') }
    }
    const move = (e) => { if (!dragging.current) return; const m = toGame(e); aim.current = aimFrom(G.current, m.x, m.y); e.preventDefault() }
    const up = () => { if (!dragging.current) return; dragging.current = false; if (launch(G.current, aim.current)) sfx('click'); aim.current = null }
    const key = (e) => { if (e.code === 'Space') { e.preventDefault(); if (G.current.state === 'fly' && usePower(G.current)) sfx('boom') } }
    c.addEventListener('mousedown', down); window.addEventListener('mousemove', move); window.addEventListener('mouseup', up)
    c.addEventListener('touchstart', down, { passive: false }); window.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', up)
    window.addEventListener('keydown', key)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(1 / 30, (now - last) / 1000); last = now
      const g2 = G.current
      g2.dragging = dragging.current
      step(g2, dt)
      draw(g, g2, dragging.current ? aim.current : null)
      if (g2.state === 'aim' && !dragging.current && g2.current && g2.intro <= 0) { const sp = toScreen(g2, SLING.x + 2.5, SLING.y + 4.5); g.save(); g.globalAlpha = 0.6 + Math.sin(now / 250) * 0.3; text(g, 'Pull back the bird!', sp.x, sp.y, 20, '#ffe03a'); g.restore() }
      hud -= dt; if (hud <= 0) { hud = 0.15; setTick(x => x + 1) }
      if (g2.final && !ended) {
        ended = true
        const id = lid(level.w, level.l), left = g2.queue.length, stars = g2.won ? (left >= 2 ? 3 : left === 1 ? 2 : 1) : 0
        const keysBefore = keysEarned(S), after = JSON.parse(JSON.stringify(S)); if (g2.won) { after.stars[id] = Math.max(after.stars[id] || 0, stars); if (level.l === LEVELS_PER_WORLD) after.bossBeaten[level.w] = true }
        const newKeys = keysEarned(after) - keysBefore
        const first = g2.won && level.l === LEVELS_PER_WORLD && !S.bossBeaten[level.w]
        if (g2.won) { save(n => { n.stars[id] = Math.max(n.stars[id] || 0, stars); n.best[id] = Math.max(n.best[id] || 0, g2.score); if (level.l === LEVELS_PER_WORLD) n.bossBeaten[level.w] = true }); earn(`birdie:${id}`, stars * 2 + (level.l === LEVELS_PER_WORLD ? 10 : 0)); sfx('win') } else sfx('boom')
        const before = unlockedBirds(S), newBirds = first ? unlockedBirds(after).filter(k => !before.includes(k)) : [], newBird = newBirds[0] || null
        setTimeout(() => setResult({ newBirds, newKeys, won: g2.won, stars, score: g2.score, best: Math.max(S.best[id] || 0, g2.score), newBird }), 500)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); c.removeEventListener('mousedown', down); window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); c.removeEventListener('touchstart', down); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', up); window.removeEventListener('keydown', key) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g2 = G.current, Wd = WORLDS[level.w], boss = level.l === LEVELS_PER_WORLD
  const bossGob = g2?.gobs.find(u => u.kind === 'boss')
  return (
    <div className={styles.gameWrap}>
      <canvas ref={ref} width={W * DPR} height={H * DPR} className={styles.canvas} />
      <div className={styles.hud}>
        <span className={styles.lvl}>{Wd.name} · {boss ? `BOSS: ${Wd.boss}` : `Level ${level.l + 1}`}</span>
        <span className={styles.score}>{(g2?.score || 0).toLocaleString()}</span>
        <span><button className={styles.mini} onClick={onRetry}>Restart</button><button className={styles.mini} onClick={onMenu}>Map</button></span>
      </div>
      {boss && bossGob && <div className={styles.bossBar}><b>{Wd.boss}</b><div><span style={{ width: `${bossGob.hp / bossGob.maxHp * 100}%` }} /></div></div>}
      {g2?.state === 'aim' && g2.current && g2.queue.length > 0 && <div className={styles.cards}>
        {[g2.current.kind, ...g2.queue].map((k, i) => <button key={i + k} className={i === 0 ? `${styles.card} ${styles.cardOn}` : styles.card} title={BIRDS[k].desc} onClick={() => { if (i === 0) return; sfx('click'); const q = g2.queue, old = g2.current.kind; g2.current = { kind: q[i - 1], r: BIRDS[q[i - 1]].r }; q[i - 1] = old; setTick(x => x + 1) }}><BirdPic kind={k} size={52} /><span>{BIRDS[k].name}</span></button>)}
      </div>}
      {g2?.state === 'fly' && g2.active && !g2.active.used && BIRDS[g2.active.kind]?.power !== 'none' && <div className={styles.tip}>Click (or press Space) for {BIRDS[g2.active.kind].name}'s power!</div>}
      {result && (
        <div className={styles.overlay}><div className={styles.result}>
          <h2>{result.won ? (boss ? `You beat ${Wd.boss}!` : 'Level complete!') : 'The goblins got away!'}</h2>
          <div className={styles.bigStars}>{[0, 1, 2].map(k => <i key={k} className={k < result.stars ? styles.starOn : ''} style={{ animationDelay: `${k * 0.25}s` }} />)}</div>
          <p className={styles.points}>{result.score.toLocaleString()} points</p>
          <p className={styles.small}>Best: {result.best.toLocaleString()}{result.won && result.stars < 3 ? ' · Finish with birds left over for more stars!' : ''}</p>
          {result.newKeys > 0 && <div className={styles.unlock}><KeyIcon size={54} /><span><div>You found {result.newKeys === 1 ? 'a key' : `${result.newKeys} keys`}!</div><small>Spend keys in the Bird House to free new Birdie Bros.</small></span></div>}
          {(result.newBirds || []).map(k => <div key={k} className={styles.unlock}><BirdPic kind={k} size={80} /><span><div>New Birdie Bro unlocked: <b>{BIRDS[k].name}</b>!</div><small>{BIRDS[k].desc}</small></span></div>)}
          <div className={styles.row}>
            {result.won && <button className={styles.big} onClick={onNext}>{level.l === LEVELS_PER_WORLD ? 'Map' : 'Next level'}</button>}
            <button className={result.won ? styles.alt : styles.big} onClick={onRetry}>Try again</button>
            <button className={styles.alt} onClick={onMenu}>Map</button>
          </div>
        </div></div>
      )}
    </div>
  )
}

// ── the level map: one long winding trail through all six worlds ──
const MW = 960, MH = 540
const nodePos = (w, l) => ({ x: w * MW + 90 + l * 98, y: 320 + Math.sin(l * 0.95 + w * 1.7) * 95 })
function KeyIcon({ size = 24, dim }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ opacity: dim ? 0.35 : 1, flex: 'none' }}><defs><linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6a0" /><stop offset="1" stopColor="#e8a01a" /></linearGradient></defs><g stroke="#6a3a0a" strokeWidth="1.6" fill="url(#kg)"><circle cx="7" cy="12" r="5" /><path d="M11 10.5 H21 V13.5 H19 V16 H16.5 V13.5 H11 Z" /></g><circle cx="7" cy="12" r="2" fill="#6a3a0a" /><circle cx="5.4" cy="10.2" r="1.1" fill="#fff" opacity="0.8" /></svg>
}
function MapRegion({ w }) {
  const ref = useRef(null)
  useEffect(() => { const c = ref.current, g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); drawTitleScene(g, w, 6 + w) }, [w])
  return <canvas ref={ref} width={MW * DPR} height={MH * DPR} className={styles.region} style={{ left: w * MW }} />
}
function trailPath(pts) { // a smooth curve through every level
  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6}, ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}` }
  return d
}
function LevelMap({ S, onPlay, onBack, onBirds }) {
  const scroller = useRef(null)
  const nodes = [], pts = []
  WORLDS.forEach((_, w) => { for (let l = 0; l <= LEVELS_PER_WORLD; l++) { const p = nodePos(w, l); pts.push(p); nodes.push({ w, l, ...p, open: worldOpen(S, w) && levelOpen(S, w, l), stars: S.stars[lid(w, l)] || 0, boss: l === LEVELS_PER_WORLD }) } })
  const next = nodes.find(n => n.open && !n.stars) || [...nodes].reverse().find(n => n.open) || nodes[0]
  const total = Object.values(S.stars).reduce((a, b) => a + b, 0), keys = keysLeft(S)
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = Math.max(0, next.x - el.clientWidth / 2) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const d = trailPath(pts)
  return (
    <div className={styles.mapWrap}>
      <div className={styles.mapTop}>
        <button className={styles.alt} onClick={onBack}>Back</button>
        <span className={styles.mapStat}><i className={styles.starOn} /> {total} / {nodes.length * 3}</span>
        <button className={styles.houseBtn} onClick={() => { sfx('click'); onBirds() }}><KeyIcon size={24} /> {keys} · Bird House</button>
      </div>
      <div className={styles.mapScroll} ref={scroller} onWheel={(e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) scroller.current.scrollLeft += e.deltaY }}>
        <div className={styles.map} style={{ width: WORLDS.length * MW, height: MH }}>
          {WORLDS.map((_, w) => <MapRegion key={w} w={w} />)}
          <svg className={styles.trail} width={WORLDS.length * MW} height={MH}>
            <path d={d} fill="none" stroke="#5a3a1a" strokeWidth="30" strokeLinecap="round" opacity="0.5" />
            <path d={d} fill="none" stroke="#f4d8a0" strokeWidth="22" strokeLinecap="round" />
            <path d={d} fill="none" stroke="#ffffff" strokeWidth="4" strokeDasharray="4 14" strokeLinecap="round" opacity="0.8" />
          </svg>
          {WORLDS.map((Wd, w) => <div key={w} className={styles.banner} style={{ left: w * MW + 30 }}><b>{w + 1}. {Wd.name}</b>{!worldOpen(S, w) && <small>Beat {WORLDS[w - 1].boss} to open!</small>}</div>)}
          {nodes.map(n => {
            const key = KEY_LEVELS.includes(n.l) || n.boss, gotKey = n.stars > 0
            return (
              <div key={`${n.w}-${n.l}`} className={styles.nodeBox} style={{ left: n.x, top: n.y }}>
                {key && <span className={styles.nodeKey}><KeyIcon size={n.boss ? 30 : 24} dim={gotKey} />{n.boss && <KeyIcon size={30} dim={gotKey} />}</span>}
                {n === next && <span className={styles.here}><BirdPic kind="rocco" size={64} /></span>}
                <button className={`${styles.node} ${n.boss ? styles.bossNode : ''} ${n.stars ? styles.doneNode : ''} ${n === next ? styles.nextNode : ''}`} disabled={!n.open} onClick={() => onPlay(n.w, n.l)}>
                  {n.open ? <b>{n.boss ? 'BOSS' : n.l + 1}</b> : <span className={styles.lock} />}
                </button>
                {n.open && <span className={styles.nodeStars}>{[0, 1, 2].map(k => <i key={k} className={k < n.stars ? styles.starOn : ''} />)}</span>}
              </div>)
          })}
        </div>
      </div>
    </div>
  )
}

// ── pick your flock: choose which birds you bring to a level ──
function Flock({ S, w, l, onBack, onGo }) {
  const need = makeLevel(w, l).birds, have = UNLOCK_ALL ? BIRD_ORDER : unlockedBirds(S)
  const [picks, setPicks] = useState(() => { const t = (S.team || []).filter(k => have.includes(k)).slice(0, need); return t.length ? t : have.slice(0, need) })
  const boss = l === LEVELS_PER_WORLD, Wd = WORLDS[w]
  const toggle = (k) => { sfx('click'); setPicks(p => p.includes(k) ? p.filter(x => x !== k) : p.length < need ? [...p, k] : [...p.slice(1), k]) }
  return (
    <div className={styles.panel}>
      <h2>Pick your flock!</h2>
      <p className={styles.small}>{Wd.name} · {boss ? `BOSS: ${Wd.boss}` : `Level ${l + 1}`}. This level lets you bring <b>{need} birds</b>. Tap birds to add or take them out. The first one flies first.</p>
      <div className={styles.slots}>{Array.from({ length: need }, (_, i) => <button key={i} className={picks[i] ? `${styles.slot} ${styles.slotOn}` : styles.slot} onClick={() => picks[i] && toggle(picks[i])}>{picks[i] ? <><BirdPic kind={picks[i]} size={62} /><span>{BIRDS[picks[i]].name}</span></> : <span className={styles.emptySlot}>{i + 1}</span>}</button>)}</div>
      <div className={styles.flockGrid}>{have.map(k => { const B = BIRDS[k], on = picks.includes(k); return (
        <button key={k} className={`${styles.flockBird} ${on ? styles.flockOn : ''} ${B.special ? styles.flockSpecial : ''}`} onClick={() => toggle(k)} title={B.desc}>
          <BirdPic kind={k} size={56} /><b>{B.name}</b>{on && <em>{picks.indexOf(k) + 1}</em>}
        </button>) })}</div>
      <div className={styles.row}>
        <button className={styles.alt} onClick={onBack}>Map</button>
        <button className={styles.alt} onClick={() => { sfx('click'); const sh = [...have].sort(() => Math.random() - 0.5); setPicks(sh.slice(0, need)) }}>Surprise me!</button>
        <button className={styles.big} disabled={!picks.length} onClick={() => { sfx('click'); onGo(picks) }}>Let's go!</button>
      </div>
      {picks.length < need && picks.length > 0 && <p className={styles.small}>You picked {picks.length}. Your birds will take extra turns to fill the other {need - picks.length} {need - picks.length === 1 ? 'spot' : 'spots'}.</p>}
    </div>
  )
}
