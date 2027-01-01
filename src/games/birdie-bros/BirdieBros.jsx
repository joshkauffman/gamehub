// ── Birdie Bros: fling the birds, knock down the sneaky goblins' towers! ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './BirdieBros.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { BIRDS, BIRD_ORDER, WORLDS, LEVELS_PER_WORLD, unlockedBirds, totalStars } from './data.js'
import { makeLevel } from './levels.js'
import { createGame, step, draw, aimFrom, launch, usePower, toWorld, toScreen, drawBird, drawTitleScene, text, W, H, SLING } from './game.js'

const KEY = () => pkey('birdie-bros')
const load = () => { try { return { stars: {}, best: {}, bossBeaten: {}, ...(JSON.parse(localStorage.getItem(KEY())) || {}) } } catch { return { stars: {}, best: {}, bossBeaten: {} } } }
const DPR = Math.min(1.5, window.devicePixelRatio || 1)
const lid = (w, l) => `${w}-${l}`
const worldOpen = (S, w) => UNLOCK_ALL || w === 0 || S.bossBeaten[w - 1]
const levelOpen = (S, w, l) => UNLOCK_ALL || l === 0 || (S.stars[lid(w, l - 1)] || 0) > 0
const worldStars = (S, w) => Array.from({ length: LEVELS_PER_WORLD + 1 }, (_, l) => S.stars[lid(w, l)] || 0).reduce((a, b) => a + b, 0)

export default function BirdieBros() {
  const [S, setS] = useState(load)
  const [screen, setScreen] = useState('title')
  const [world, setWorld] = useState(0)
  const [level, setLevel] = useState(null)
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
            <button className={styles.big} onClick={() => { unlockAudio(); sfx('click'); setScreen('worlds') }}>Play!</button>
            <button className={styles.alt} onClick={() => { sfx('click'); setScreen('roster') }}>The Birdie Bros</button>
          </div>
          <Link to="/" className={styles.link}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'worlds' && (
        <div className={styles.panel}>
          <h2>Pick a world</h2>
          <div className={styles.worlds}>{WORLDS.map((Wd, w) => { const open = worldOpen(S, w); return (
            <button key={w} className={styles.world} disabled={!open} style={{ background: `linear-gradient(${Wd.sky[0]}, ${Wd.sky[1]} 55%, ${Wd.hills[0]} 56%, ${Wd.hills[1]})` }} onClick={() => { sfx('click'); setWorld(w); setScreen('levels') }}>
              <b>{w + 1}. {Wd.name}</b><span>{open ? `${worldStars(S, w)} / ${(LEVELS_PER_WORLD + 1) * 3} stars` : 'Locked'}</span>{S.bossBeaten[w] && <em>Boss beaten!</em>}
            </button>) })}</div>
          <button className={styles.alt} onClick={() => setScreen('title')}>Back</button>
        </div>
      )}
      {screen === 'levels' && (
        <div className={styles.panel}>
          <h2>{WORLDS[world].name}</h2>
          <p className={styles.small}>New Birdie Bro here: <b>{BIRDS[WORLDS[world].newBird].name}</b> ({BIRDS[WORLDS[world].newBird].kind}). The boss: <b>{WORLDS[world].boss}</b>.</p>
          <div className={styles.levels}>{Array.from({ length: LEVELS_PER_WORLD + 1 }, (_, l) => { const open = levelOpen(S, world, l), st = S.stars[lid(world, l)] || 0, boss = l === LEVELS_PER_WORLD; return (
            <button key={l} className={boss ? `${styles.level} ${styles.bossLevel}` : styles.level} disabled={!open} onClick={() => { sfx('click'); setLevel({ w: world, l, n: Math.random() }); setScreen('play') }}>
              <b>{boss ? 'BOSS' : l + 1}</b><span className={styles.stars}>{[0, 1, 2].map(k => <i key={k} className={k < st ? styles.starOn : ''} />)}</span>
            </button>) })}</div>
          <button className={styles.alt} onClick={() => setScreen('worlds')}>Worlds</button>
        </div>
      )}
      {screen === 'roster' && <Roster S={S} onBack={() => setScreen('title')} />}
      {screen === 'play' && level && <Play key={level.n} S={S} level={level} save={save}
        onNext={() => { const l = level.l + 1; if (l > LEVELS_PER_WORLD) { setScreen('worlds') } else setLevel({ w: level.w, l, n: Math.random() }) }}
        onRetry={() => setLevel({ ...level, n: Math.random() })} onMenu={() => setScreen('levels')} />}
    </div>
  )
}
function TitleScene() {
  const ref = useRef(null)
  useEffect(() => { const c = ref.current, g = c.getContext('2d'); let raf, t = 0, last = performance.now(); g.setTransform(DPR, 0, 0, DPR, 0, 0); const line = BIRD_ORDER
    const loop = (now) => { raf = requestAnimationFrame(loop); t += Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; drawTitleScene(g, Math.floor(t / 12) % WORLDS.length, t); line.forEach((k, i) => { const x = 40 + i * 64, hop = Math.abs(Math.sin(t * 3 + i * 0.7)) * 14; drawBird(g, k, x, H - 80 - hop, 17, 0, t + i, null) }) }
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
function Roster({ S, onBack }) {
  const have = unlockedBirds(S)
  return (
    <div className={styles.panel}>
      <h2>The Birdie Bros</h2>
      <div className={styles.roster}>{BIRD_ORDER.map(k => { const got = UNLOCK_ALL || have.includes(k), B = BIRDS[k], w = WORLDS.findIndex(Wd => Wd.newBird === k); return (
        <div key={k} className={styles.bird}><BirdPic kind={k} locked={!got} /><b>{got ? B.name : '???'}</b><small>{got ? `${B.kind}. ${B.desc}` : B.stars ? `Collect ${B.stars} stars to meet this Bro! (You have ${totalStars(S)})` : k === 'boomer' ? 'Beat the last boss to meet this Bro!' : `Unlocks in world ${w + 1}: ${WORLDS[w].name}`}</small></div>) })}</div>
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
    // the birds for this level: the world's new bird first (if you have it), then a mix of the ones you have
    const have = UNLOCK_ALL ? BIRD_ORDER : unlockedBirds(S)
    const star = WORLDS[level.w].newBird, list = []
    if (have.includes(star)) list.push(star)
    let k = level.l * 3 + level.w
    while (list.length < L.current.birds) { const b = have[k % have.length]; if (!list.includes(b) || list.length >= have.length) list.push(b); k += 5 }
    L.current.queue = list
  }
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0)
    G.current = createGame(L.current, L.current.queue); window.__birdie = G.current
    let raf, last = performance.now(), hud = 0, ended = false
    const toGame = (e) => { const r = c.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return toWorld(G.current, (p.clientX - r.left) / r.width * W, (p.clientY - r.top) / r.height * H) }
    const down = (e) => {
      const g2 = G.current, m = toGame(e)
      if (g2.state === 'aim' && g2.current && Math.hypot(m.x - SLING.x, m.y - SLING.y) < 3) { dragging.current = true; aim.current = aimFrom(g2, m.x, m.y); e.preventDefault() }
      else if (g2.state === 'fly') { if (usePower(g2)) sfx('boom') }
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
        const first = g2.won && level.l === LEVELS_PER_WORLD && !S.bossBeaten[level.w]
        if (g2.won) { save(n => { n.stars[id] = Math.max(n.stars[id] || 0, stars); n.best[id] = Math.max(n.best[id] || 0, g2.score); if (level.l === LEVELS_PER_WORLD) n.bossBeaten[level.w] = true }); earn(`birdie:${id}`, stars * 2 + (level.l === LEVELS_PER_WORLD ? 10 : 0)); sfx('win') } else sfx('boom')
        const newBird = first ? (WORLDS[level.w + 1]?.newBird || (level.w === WORLDS.length - 1 ? 'boomer' : null)) : null
        setTimeout(() => setResult({ won: g2.won, stars, score: g2.score, best: Math.max(S.best[id] || 0, g2.score), newBird }), 500)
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
        <span><button className={styles.mini} onClick={onRetry}>Restart</button><button className={styles.mini} onClick={onMenu}>Levels</button></span>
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
          {result.newBird && <div className={styles.unlock}><BirdPic kind={result.newBird} size={80} /><span><div>New Birdie Bro unlocked: <b>{BIRDS[result.newBird].name}</b>!</div><small>{BIRDS[result.newBird].desc}</small></span></div>}
          <div className={styles.row}>
            {result.won && <button className={styles.big} onClick={onNext}>{level.l === LEVELS_PER_WORLD ? 'Worlds' : 'Next level'}</button>}
            <button className={result.won ? styles.alt : styles.big} onClick={onRetry}>Try again</button>
            <button className={styles.alt} onClick={onMenu}>Levels</button>
          </div>
        </div></div>
      )}
    </div>
  )
}
