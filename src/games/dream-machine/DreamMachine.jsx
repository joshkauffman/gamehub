// ── Dream Machine ──
// Build crazy chain-reaction machines in a 3D workshop: dominoes, ramps,
// seesaws, sneezing cats, toast-launching toasters, TNT, rockets, portals,
// lasers and gravity switches. Puzzles, silly jobs, free build, share codes.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './DreamMachine.module.css'
import { PARTS, CATS, PALETTE_ORDER, TILTS } from './parts.js'
import { LEVELS, UNLOCKS } from './levels.js'
import { encodeMachine, decodeMachine } from './sim.js'
import { createApp } from './app.js'
import { setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const SAVE = 'dream-machine-v1'
const blank = () => ({ stars: {}, free: [] })
const load = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(pkey(SAVE))) } } catch { return blank() } }
const store = (s) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(s)) } catch { /* no storage */ } }
const GOAL_PARTS = ['cup', 'balloon', 'bell', 'button', 'plate', 'bowl', 'bone', 'toast', 'dino', 'brush', 'dog', 'grandpa'].filter(t => PARTS[t] && PARTS[t].cat !== 'spawn')
const beaten = (sv) => Object.keys(sv.stars).length
const catOpen = (sv, cat) => UNLOCK_ALL || beaten(sv) >= (UNLOCKS[cat] ?? 0)

export default function DreamMachine() {
  const [save, setSave] = useState(load)
  const [screen, setScreen] = useState('title')
  const [level, setLevel] = useState(null)
  const [shared, setShared] = useState(null)
  const [muted, setMute] = useState(isMuted())
  const [run, setRun] = useState(0)
  const update = (f) => setSave(s => { const n = f(s); store(n); return n })
  const open = (L) => { setLevel(L); setShared(null); setScreen('play'); setRun(r => r + 1) }
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {screen === 'title' && <Title save={save} go={setScreen} onFree={() => { setLevel(null); setShared(null); setScreen('play'); setRun(r => r + 1) }} />}
      {screen === 'levels' && <LevelPick save={save} jobs={false} onPick={open} onBack={() => setScreen('title')} />}
      {screen === 'jobs' && <LevelPick save={save} jobs onPick={open} onBack={() => setScreen('title')} />}
      {screen === 'load' && <LoadCode onBack={() => setScreen('title')} onLoad={(parts) => { setLevel(null); setShared(parts); setScreen('play'); setRun(r => r + 1) }} />}
      {screen === 'play' && (
        <Workshop key={run} level={level} save={save} shared={shared}
          onFreeSave={(parts) => update(s => ({ ...s, free: parts }))}
          onWin={(stars) => {
            if (!level) return
            update(s => ({ ...s, stars: { ...s.stars, [level.id]: Math.max(s.stars[level.id] || 0, stars) } }))
            earn(`dream-${level.id}`, 15 + stars * 5)
          }}
          onNext={() => { const i = LEVELS.indexOf(level); const next = LEVELS.slice(i + 1).find(l => !!l.job === !!level.job) || LEVELS[i + 1]; if (next) open(next); else setScreen('title') }}
          onBack={() => setScreen(level ? (level.job ? 'jobs' : 'levels') : 'title')} />
      )}
    </div>
  )
}

function Title({ save, go, onFree }) {
  const n = beaten(save)
  return (
    <div className={styles.menu}>
      <div className={styles.cog}>⚙️</div>
      <div className={styles.logo}>DREAM<br /><span>MACHINE</span></div>
      <p className={styles.tag}>Build crazy chain-reaction machines! Line up dominoes, roll balls down ramps, fling things with seesaws, bonk a sneezing cat, launch toast from a toaster, blow stuff up with TNT, and zap through portals. Gizmo the robot is watching. Don't bonk him!</p>
      <div className={styles.btnCol}>
        <button className={styles.big} onClick={() => go('levels')}>🧩 Puzzles <small>⭐ {Object.values(save.stars).reduce((a, b) => a + b, 0)}</small></button>
        <button className={styles.big} onClick={() => go('jobs')}>🍞 Silly Jobs</button>
        <button className={styles.big} onClick={onFree}>🛠️ Free Build</button>
        <button className={styles.big} onClick={() => go('load')}>📬 Play a friend's machine</button>
      </div>
      <div className={styles.unlocks}>{CATS.map(c => <span key={c.id} className={catOpen(save, c.id) ? '' : styles.locked}>{c.emoji} {c.name}{!catOpen(save, c.id) && ` 🔒 beat ${UNLOCKS[c.id] - n} more`}</span>)}</div>
      <div className={styles.how}>
        <b>How to build</b>
        <span>Pick a part, then <b>click</b> to put it down. <kbd>R</kbd> turns it, <kbd>T</kbd> tilts ramps, <kbd>Q</kbd>/<kbd>E</kbd> move it down/up.</span>
        <span>Right-drag to spin the camera, scroll to zoom. <kbd>X</kbd> removes the part you're pointing at.</span>
        <span>Press <b>▶ GO!</b> (or <kbd>Space</kbd>) to start the machine. <kbd>S</kbd> = SLOW MOTION!</span>
      </div>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function LevelPick({ save, jobs, onPick, onBack }) {
  const list = LEVELS.filter(l => !!l.job === jobs)
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>{jobs ? '🍞 Silly Jobs' : '🧩 Puzzles'}</h2>
      <div className={styles.levels}>
        {list.map(L => {
          const i = LEVELS.indexOf(L)
          const open = UNLOCK_ALL || i === 0 || save.stars[LEVELS[i - 1].id] || save.stars[L.id] || (jobs && i <= beaten(save) + 1)
          const st = save.stars[L.id] || 0
          return (
            <button key={L.id} className={styles.level} disabled={!open} onClick={() => onPick(L)}>
              <span className={styles.lvEmoji}>{open ? L.emoji : '🔒'}</span>
              <b>{L.name}</b>
              <small>{[1, 2, 3].map(k => (k <= st ? '⭐' : '☆')).join('')}</small>
            </button>
          )
        })}
      </div>
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function LoadCode({ onBack, onLoad }) {
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const go = async () => {
    const c = code.trim()
    if (c.startsWith('DM1.')) { const parts = decodeMachine(c); if (parts) onLoad(parts); else setMsg('Hmm, that code looks broken.'); return }
    setMsg('Looking it up…')
    try {
      const r = await fetch('/api/machines?code=' + encodeURIComponent(c))
      if (!r.ok) throw new Error('nope')
      const j = await r.json()
      onLoad(j.machine.parts)
    } catch { setMsg('Could not find that machine. Check the code!') }
  }
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>📬 Play a friend's machine</h2>
      <p className={styles.tag}>Type the code your friend gave you.</p>
      <input className={styles.codeIn} value={code} onChange={e => setCode(e.target.value)} placeholder="ABCDE" />
      <div className={styles.row}>
        <button className={styles.ghost} onClick={onBack}>← Back</button>
        <button className={styles.big} disabled={!code.trim()} onClick={go}>Load it!</button>
      </div>
      <p className={styles.status}>{msg}</p>
    </div>
  )
}

function Workshop({ level, save, shared, onWin, onNext, onBack, onFreeSave }) {
  const wrap = useRef(null)
  const app = useRef(null)
  const [st, setSt] = useState(null)
  const [win, setWin] = useState(null)
  const [share, setShare] = useState(null)
  const [cat, setCat] = useState('classic')
  const free = !level
  const winRef = useRef(onWin)
  winRef.current = onWin
  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    app.current = createApp(cv, {
      level, free, placed: free ? (shared || save.free || []) : [],
      onState: setSt,
      onChange: (parts) => { if (free && !shared) onFreeSave(parts) },
      onWin: ({ parts }) => {
        if (!level) { setWin({ stars: 0, free: true }); return }
        const stars = parts <= level.stars[0] ? 3 : parts <= level.stars[1] ? 2 : 1
        setWin({ stars, parts })
        winRef.current(stars)
      },
    })
    return () => { app.current?.destroy(); app.current = null; cv.remove() }
  }, [])
  const palette = free
    ? [...PALETTE_ORDER.filter(t => catOpen(save, PARTS[t].cat)), ...GOAL_PARTS]
    : PALETTE_ORDER.filter(t => level.palette[t])
  const shown = free ? palette.filter(t => (cat === 'goal' ? ['goal', 'deco'].includes(PARTS[t].cat) : PARTS[t].cat === cat)) : palette
  const playing = st?.mode === 'play'
  const doShare = async () => {
    const parts = app.current.getPlaced()
    setShare({ msg: 'Making a code…' })
    try {
      const r = await fetch('/api/machines', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ machine: { parts } }) })
      if (!r.ok) throw new Error('no api')
      const j = await r.json()
      setShare({ code: j.code })
    } catch { setShare({ code: encodeMachine(parts), long: true }) }
  }
  return (
    <div className={styles.play} ref={wrap}>
      <div className={styles.topBar}>
        <button className={styles.ghost} onClick={onBack}>← Back</button>
        <div className={styles.title}>{level ? <><b>{level.emoji} {level.name}</b><span>{level.desc}</span></> : <><b>🛠️ Free Build</b><span>Build anything! Add a cup, balloon, bell or button and your machine becomes a puzzle.</span></>}</div>
      </div>
      {st && (
        <>
          <div className={styles.controls}>
            {!playing ? <button className={styles.go} onClick={() => app.current.play()}>▶ GO!</button> : <button className={styles.go} data-reset onClick={() => app.current.reset()}>↺ Reset</button>}
            <button className={`${styles.chip} ${st.slow ? styles.on : ''}`} disabled={!playing} onClick={() => app.current.toggleSlow()}>🐢 Slow-mo</button>
            {!playing && <button className={styles.chip} onClick={() => app.current.undo()}>↶ Undo</button>}
            {!playing && level && <button className={styles.chip} onClick={() => app.current.hint()}>💡 Hint</button>}
            {!playing && free && <button className={styles.chip} onClick={() => app.current.clear()}>🗑️ Clear</button>}
            {!playing && free && <button className={styles.chip} onClick={doShare}>📤 Share</button>}
          </div>
          {!playing && (
            <div className={styles.palette}>
              {free && (
                <div className={styles.cats}>
                  {[...CATS.filter(c => catOpen(save, c.id)), { id: 'goal', name: 'Goals', emoji: '🎯' }].map(c => <button key={c.id} className={`${styles.chip} ${cat === c.id ? styles.on : ''}`} onClick={() => setCat(c.id)}>{c.emoji} {c.name}</button>)}
                </div>
              )}
              <div className={styles.parts}>
                <button className={`${styles.part} ${!st.tool ? styles.partOn : ''}`} onClick={() => app.current.setTool(null)} title="Look around"><span>🖐️</span><small>Look</small></button>
                {shown.map(t => {
                  const leftN = free ? null : level.palette[t] - (st.counts[t] || 0)
                  return (
                    <button key={t} className={`${styles.part} ${st.tool === t ? styles.partOn : ''}`} disabled={leftN === 0 && st.tool !== t} onClick={() => app.current.setTool(t)} title={PARTS[t].tip}>
                      <span>{PARTS[t].emoji}</span><small>{PARTS[t].name}</small>{leftN != null && <em>×{leftN}</em>}
                    </button>
                  )
                })}
                <button className={`${styles.part} ${st.tool === 'erase' ? styles.partOn : ''}`} onClick={() => app.current.setTool('erase')} title="Click a part to remove it"><span>🧽</span><small>Remove</small></button>
              </div>
              {st.tool && st.tool !== 'erase' && (
                <div className={styles.knobs}>
                  <button className={styles.chip} onClick={() => app.current.rotate()}>🔄 Turn (R) {st.rot * 45}°</button>
                  {PARTS[st.tool]?.tilt && <button className={styles.chip} onClick={() => app.current.tilt()}>📐 Tilt (T) {TILTS[st.tilt]}°</button>}
                  <button className={styles.chip} onClick={() => app.current.raise(-0.25)}>⬇ (Q)</button>
                  <span className={styles.lift}>height +{st.lift.toFixed(2)}</span>
                  <button className={styles.chip} onClick={() => app.current.raise(0.25)}>⬆ (E)</button>
                  <span className={styles.tip}>{PARTS[st.tool]?.tip}</span>
                </div>
              )}
            </div>
          )}
          {level && <div className={styles.count}>Parts used: <b>{st.placed}</b> · ⭐⭐⭐ ≤ {level.stars[0]}</div>}
          {st.hover && !playing && <div className={styles.hover}>Pointing at: {PARTS[st.hover].emoji} {PARTS[st.hover].name} (X to remove)</div>}
        </>
      )}
      {share && (
        <div className={styles.over} onClick={() => setShare(null)}>
          <div className={styles.box} onClick={e => e.stopPropagation()}>
            <h2>📤 Share your machine</h2>
            {share.code ? <><p>Give this code to a friend. They pick "Play a friend's machine" and type it in:</p><input className={styles.shareCode} readOnly value={share.code} onFocus={e => e.target.select()} data-long={share.long ? 1 : 0} /><button className={styles.big} onClick={() => navigator.clipboard?.writeText(share.code)}>📋 Copy</button></> : <p>{share.msg}</p>}
            <button className={styles.ghost} onClick={() => setShare(null)}>Close</button>
          </div>
        </div>
      )}
      {win && (
        <div className={styles.over}>
          <div className={styles.box}>
            <h2>🎉 IT WORKED! 🎉</h2>
            {!win.free && <div className={styles.stars}>{[1, 2, 3].map(k => <span key={k} className={k <= win.stars ? '' : styles.dim}>⭐</span>)}</div>}
            {!win.free && <p>You used {win.parts} part{win.parts === 1 ? '' : 's'}. {win.stars < 3 ? `Try it with ${level.stars[0]} or fewer for 3 stars!` : 'PERFECT machine!'}</p>}
            <div className={styles.row}>
              {level && <button className={styles.big} onClick={onNext}>Next ▶</button>}
              <button className={styles.ghost} onClick={() => { setWin(null); app.current.reset() }}>🔧 Keep tinkering</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
