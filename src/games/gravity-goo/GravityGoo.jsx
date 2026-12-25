// ── Gravity Goo ──
// You're a goo that EATS stuff. Grow big, turn into what you eat, stick to
// ceilings, split in two and fling yourself. Escape Dr. Gloop, rescue the
// goo friends in jars… and at the very end, grow GIANT.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './GravityGoo.module.css'
import { LEVELS, WORLDS } from './levels.js'
import { POWERS, SKINS, HINTS } from './sim.js'
import { startLevel } from './game.js'
import { setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const SAVE = 'gravity-goo-v1'
const blank = () => ({ beat: [], jars: {}, skin: 'green', seen: [] })
const load = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(pkey(SAVE))) } } catch { return blank() } }
const store = (s) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(s)) } catch { /* no storage */ } }
const totalJars = (sv) => Object.values(sv.jars).reduce((a, b) => a + b, 0)

export default function GravityGoo() {
  const [save, setSave] = useState(load)
  const [screen, setScreen] = useState('title')
  const [level, setLevel] = useState(0)
  const [run, setRun] = useState(0)
  const [muted, setMute] = useState(isMuted())
  const update = (f) => setSave(s => { const n = f(s); store(n); return n })
  const play = (i) => {
    setLevel(i)
    const w = LEVELS[i].world
    if (!save.seen.includes(w) && !LEVELS[i].giant) { update(s => ({ ...s, seen: [...s.seen, w] })); setScreen('story') }
    else setScreen('play')
    setRun(r => r + 1)
  }
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {screen === 'title' && <Title save={save} onPlay={() => setScreen('map')} onSkins={() => setScreen('skins')} />}
      {screen === 'map' && <WorldMap save={save} onPlay={play} onBack={() => setScreen('title')} />}
      {screen === 'skins' && <Skins save={save} onPick={(id) => update(s => ({ ...s, skin: id }))} onBack={() => setScreen('title')} />}
      {screen === 'story' && <Story world={WORLDS[LEVELS[level].world]} onGo={() => setScreen('play')} />}
      {screen === 'play' && (
        <Play key={run} index={level} skin={save.skin}
          onQuit={() => setScreen('map')}
          onRetry={() => setRun(r => r + 1)}
          onWin={(res) => {
            const id = LEVELS[level].id
            update(s => ({ ...s, beat: [...new Set([...s.beat, id])], jars: { ...s.jars, [id]: Math.max(s.jars[id] || 0, res.jars) } }))
            earn(`goo-${id}`, LEVELS[level].arena ? 30 : LEVELS[level].giant ? 80 : 15)
          }}
          onNext={() => (level + 1 < LEVELS.length ? play(level + 1) : setScreen('map'))}
        />
      )}
    </div>
  )
}

function Title({ save, onPlay, onSkins }) {
  return (
    <div className={styles.menu}>
      <div className={styles.blob}>
        <div className={styles.eye} /><div className={styles.eye} />
      </div>
      <div className={styles.logo}>GRAVITY<br /><span>GOO</span></div>
      <p className={styles.tag}>You're a goo that EATS stuff! Eat food to grow big. Eat a spring and bounce, a magnet and stick, a pepper and breathe fire. Stick to ceilings, split into two tiny goos, and fling yourself across slime pits. Escape Dr. Gloop, rescue your goo friends from their jars… and grow GIANT!</p>
      <div className={styles.btnCol}>
        <button className={styles.big} onClick={onPlay}>▶ Play <small>{save.beat.length}/{LEVELS.length}</small></button>
        <button className={styles.big} onClick={onSkins}>🎨 Goo colors <small>🫙 {totalJars(save)}</small></button>
      </div>
      <div className={styles.how}>
        <b>Controls</b>
        <span><kbd>A</kbd><kbd>D</kbd> / arrows move · <kbd>Space</kbd> jump (jump at walls to stick & wall-jump)</span>
        <span><kbd>G</kbd> flip GRAVITY · <kbd>X</kbd> split / join · <kbd>Tab</kbd> switch goo</span>
        <span>Hold <kbd>Shift</kbd> to STRETCH, aim with arrows, let go to FLING · <kbd>F</kbd> breathe fire (pepper power)</span>
        <span>Eat 6 snacks to grow. Getting hit makes you smaller. Big goo smashes crates and eats bad guys!</span>
      </div>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function WorldMap({ save, onPlay, onBack }) {
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🗺️ Escape Dr. Gloop!</h2>
      <div className={styles.worlds}>
        {WORLDS.map((w, wi) => (
          <div key={w.id} className={styles.world} style={{ '--c': '#' + w.accent.toString(16).padStart(6, '0') }}>
            <h3>{w.emoji} {w.name}</h3>
            <div className={styles.nodes}>
              {LEVELS.map((L, i) => ({ L, i })).filter(({ L }) => L.world === wi && !L.giant).map(({ L, i }) => {
                const open = UNLOCK_ALL || i === 0 || save.beat.includes(LEVELS[i - 1].id)
                const done = save.beat.includes(L.id)
                return (
                  <button key={L.id} className={`${styles.node} ${L.arena ? styles.bossNode : ''}`} disabled={!open} onClick={() => onPlay(i)}>
                    <span>{!open ? '🔒' : L.arena ? '👨‍🔬' : done ? '⭐' : L.id.split('-')[1]}</span>
                    <small>{L.arena ? 'BOSS' : `🫙 ${save.jars[L.id] || 0}`}</small>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        {(() => {
          const i = LEVELS.length - 1
          const open = UNLOCK_ALL || save.beat.includes(LEVELS[i - 1].id)
          return <button className={`${styles.big} ${styles.giantBtn}`} disabled={!open} onClick={() => onPlay(i)}>{open ? '🟢 FINALE: GIANT GOO!' : '🔒 FINALE: ???'}</button>
        })()}
      </div>
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Skins({ save, onPick, onBack }) {
  const jars = totalJars(save)
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🎨 Goo colors</h2>
      <p className={styles.tag}>Rescue goo friends from jars 🫙 to unlock new colors. You've saved <b>{jars}</b>!</p>
      <div className={styles.skins}>
        {SKINS.map(k => {
          const open = UNLOCK_ALL || jars >= k.need
          return (
            <button key={k.id} disabled={!open} className={`${styles.skin} ${save.skin === k.id ? styles.on : ''}`} onClick={() => onPick(k.id)}>
              <span className={styles.swatch} style={{ background: k.rainbow ? 'linear-gradient(90deg,#f55,#fd3,#5e5,#5af,#a6f)' : '#' + k.color.toString(16).padStart(6, '0') }} />
              <b>{k.name}</b>
              <small>{open ? (save.skin === k.id ? 'Wearing!' : 'Pick') : `🔒 ${k.need} jars`}</small>
            </button>
          )
        })}
      </div>
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Story({ world, onGo }) {
  useEffect(() => { const k = (e) => { if (e.code === 'Space' || e.code === 'Enter') onGo() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onGo])
  return (
    <div className={styles.menu}>
      <div className={styles.storyBox}>
        <h2>{world.emoji} {world.name}</h2>
        <p>{world.story}</p>
        <button className={styles.big} onClick={onGo}>Let's goo! ▶</button>
      </div>
    </div>
  )
}

function Play({ index, skin, onQuit, onRetry, onWin, onNext }) {
  const wrap = useRef(null)
  const [hud, setHud] = useState(null)
  const [hint, setHint] = useState(null)
  const [toast, setToast] = useState(null)
  const [done, setDone] = useState(null)
  const L = LEVELS[index]
  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const say = (txt, ms = 2600) => { const id = Math.random(); setToast({ txt, id }); setTimeout(() => setToast(t => (t?.id === id ? null : t)), ms) }
    const api = startLevel({
      canvas: cv, index, skin, dev: UNLOCK_ALL,
      onHud: setHud,
      onEvent: (e) => {
        if (e.type === 'chunk' && HINTS[e.chunk]) { const id = Math.random(); setHint({ txt: HINTS[e.chunk], id }); setTimeout(() => setHint(h => (h?.id === id ? null : h)), 7000) }
        else if (e.type === 'power') say(`${POWERS[e.power].emoji} ${POWERS[e.power].name}! ${POWERS[e.power].desc}`, 4000)
        else if (e.type === 'grow') say(e.size === 3 ? '💪 BIG GOO! Smash crates and gobble bad guys!' : '⬆️ You grew!')
        else if (e.type === 'jar') say('🫙 You rescued a goo friend!')
        else if (e.type === 'nope' || e.type === 'bossTell') say(e.txt)
        else if (e.type === 'pop') say('💥 SPLAT! Back to the last flag.')
        else if (e.type === 'bossDown') say(`🎉 You beat ${e.name}! Jump into the green pipe!`, 5000)
        else if (e.type === 'chomp') say(`😋 CHOMP! You ate the ${e.kind === 'gloop' ? 'DR. GLOOP!' : e.kind}!`)
      },
      onDone: (res) => { setDone(res); onWin(res) },
    })
    if (L.giant) setHint({ txt: 'You ate SO much you grew GIANT! Eat EVERYTHING in the house… and catch Dr. Gloop!', id: 1 })
    else if (L.arena) setHint({ txt: 'Dodge Dr. Gloop\'s machine, then jump on it when the yellow ring shows!', id: 1 })
    return () => { api.destroy(); cv.remove() }
  }, [index, skin])
  const sizeName = hud ? (hud.size === 'giant' ? 'GIANT' : hud.size === 'mini' ? 'Tiny ×2' : ['', 'Small', 'Medium', 'BIG'][hud.size]) : ''
  return (
    <div className={styles.play} ref={wrap}>
      {hud && (
        <>
          <div className={styles.tl}>
            <div className={styles.pill}><b>{L.name}</b></div>
            <div className={styles.pill}>🟢 {sizeName} {hud.power && <span>· {POWERS[hud.power].emoji} {POWERS[hud.power].name}</span>}</div>
            {!hud.giant && <div className={styles.pill}>🍪 {hud.food}/{hud.foodTotal} · 🫙 {hud.jars}/{hud.jarTotal}</div>}
            {hud.giant && <div className={styles.pill}>🏠 Things left to eat: {hud.left}</div>}
            {hud.flipped && <div className={styles.flip}>🙃 Gravity flipped! (G)</div>}
          </div>
          {hud.boss && (
            <div className={styles.bossBar}><b>👨‍🔬 Dr. Gloop: {hud.boss.name}</b><div className={styles.hp}>{Array.from({ length: hud.boss.maxHp }, (_, i) => <span key={i}>{i < hud.boss.hp ? '❤️' : '🖤'}</span>)}</div></div>
          )}
        </>
      )}
      {hint && <div key={hint.id} className={styles.hint}>💡 {hint.txt}</div>}
      {toast && <div key={toast.id} className={styles.toast}>{toast.txt}</div>}
      <div className={styles.topRight}>
        <button className={styles.ghost} onClick={onRetry}>↺ Restart</button>
        <button className={styles.ghost} onClick={onQuit}>🗺️ Map</button>
      </div>
      {done && (
        <div className={styles.over}>
          <div className={styles.box}>
            {done.finale ? (
              <>
                <h2>🟢 THE END! 🟢</h2>
                <p>You ate the whole house… and even Dr. Gloop! Now HE's a little goo in a jar. All your goo friends are free, and you're the biggest, happiest goo in the world.</p>
              </>
            ) : <h2>{L.arena ? '🎉 Dr. Gloop escaped… for now!' : '🎉 Level complete!'}</h2>}
            <div className={styles.stats}>
              <span>🍪 {done.food}{done.foodTotal ? `/${done.foodTotal}` : ''}</span>
              {!done.finale && <span>🫙 {done.jars}/{done.jarTotal}</span>}
              <span>💥 {done.pops} splats</span>
              <span>⏱️ {Math.round(done.time)}s</span>
            </div>
            <div className={styles.row}>
              {!done.finale && <button className={styles.big} onClick={onNext}>Next ▶</button>}
              <button className={styles.ghost} onClick={onRetry}>↺ Again</button>
              <button className={styles.ghost} onClick={onQuit}>🗺️ Map</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
