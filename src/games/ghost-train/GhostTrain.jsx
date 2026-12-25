// ── Ghost Train Conductor ──
// Drive a haunted train from the cab and lay the track as you go! Pick up
// ghost passengers and drop them at spooky stops before the sun comes up.
// Keep the VIPs happy or the Ghostly Gazette will print a TERRIBLE review.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './GhostTrain.module.css'
import { NIGHTS, VIPS, NIGHT, N } from './sim.js'
import { startNight } from './game.js'
import { setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const SAVE = 'ghost-train-v1'
const load = () => { try { return { best: {}, ...JSON.parse(localStorage.getItem(pkey(SAVE))) } } catch { return { best: {} } } }
const store = (s) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(s)) } catch { /* no storage */ } }
const clock = (t) => { const mins = Math.floor((t / NIGHT) * 360); const h = Math.floor(mins / 60), m = mins % 60; return `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')} AM` }

export default function GhostTrain() {
  const [save, setSave] = useState(load)
  const [screen, setScreen] = useState('title')
  const [night, setNight] = useState(0)
  const [run, setRun] = useState(0)
  const [muted, setMute] = useState(isMuted())
  const play = (n) => { setNight(n); setScreen('play'); setRun(r => r + 1) }
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {screen === 'title' && (
        <div className={styles.menu}>
          <div className={styles.moon}>🌕🚂👻</div>
          <div className={styles.logo}>GHOST TRAIN<br /><span>CONDUCTOR</span></div>
          <p className={styles.tag}>All aboard the haunted express! Drive the train from the cab and LAY THE TRACK as you go: left, straight or right. Pick up ghosts and drop them at spooky stops before the sun comes up. Keep the VIPs happy, because a bad review in the Ghostly Gazette is the WORST thing that can happen!</p>
          <div className={styles.nights}>
            {NIGHTS.map((nt, i) => {
              const open = UNLOCK_ALL || i === 0 || save.best[i - 1]?.passed
              const b = save.best[i]
              const vip = VIPS.find(v => v.id === nt.vip)
              return (
                <button key={i} className={styles.nightBtn} disabled={!open} onClick={() => play(i)}>
                  <b>{open ? '🌙' : '🔒'} {nt.name}</b>
                  <small>VIP: {vip.emoji} {vip.name}{nt.hunter ? ' · 🧑‍🔬 Ghost Hunter' : ''}{nt.rival ? ' · 🚂 Phantom Express' : ''}</small>
                  {b && <em>{b.passed ? '✅' : '❌'} {'⭐'.repeat(Math.round(b.stars))} {b.delivered} delivered</em>}
                </button>
              )
            })}
          </div>
          <div className={styles.how}>
            <b>How to drive</b>
            <span><kbd>W</kbd>/<kbd>S</kbd> faster / slower · <kbd>Shift</kbd> BRAKE · <kbd>Space</kbd> WHISTLE (scares bats, spiders &amp; the Ghost Hunter)</span>
            <span><kbd>A</kbd>/<kbd>D</kbd> (or ←/→) choose the NEXT piece of track: left or right. The green arrow shows where it goes!</span>
            <span>Slow down in a station to stop. Ghosts hop on and off. Follow the 🧭 compass to where they want to go. <kbd>C</kbd> = outside view.</span>
          </div>
          <Link to="/" className={styles.back}>← Back to GameHub</Link>
        </div>
      )}
      {screen === 'play' && (
        <Play key={run} night={night}
          onDone={(r) => {
            const g = r.gazette
            setSave(s => { const n = { ...s, best: { ...s.best, [night]: { passed: r.passed || s.best[night]?.passed, stars: Math.max(g.stars, s.best[night]?.stars || 0), delivered: Math.max(g.delivered, s.best[night]?.delivered || 0) } } }; store(n); return n })
            if (r.passed) earn(`ghosttrain-night-${night}`, 30 + night * 10)
          }}
          onNext={() => (night + 1 < NIGHTS.length ? play(night + 1) : setScreen('title'))}
          onAgain={() => play(night)}
          onQuit={() => setScreen('title')} />
      )}
    </div>
  )
}

function Play({ night, onDone, onNext, onAgain, onQuit }) {
  const wrap = useRef(null)
  const [hud, setHud] = useState(null)
  const [feed, setFeed] = useState([])
  const [banner, setBanner] = useState(null)
  const [paper, setPaper] = useState(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const say = (txt, cls) => setFeed(f => [...f.slice(-4), { txt, cls, id: Math.random() }])
    const big = (b, ms = 3000) => { const id = Math.random(); setBanner({ ...b, id }); setTimeout(() => setBanner(x => (x?.id === id ? null : x)), ms) }
    const api = startNight({
      canvas: cv, night,
      onHud: setHud,
      onEvent: (e) => {
        if (e.type === 'board') say(`${e.vip ? '👑' : '👻'} ${e.name} got on → ${e.to}`)
        else if (e.type === 'deliver') say(`${e.emoji} ${e.name}: ${'⭐'.repeat(e.stars)} "${e.comment}"`, e.stars >= 4 ? styles.good : e.stars <= 2 ? styles.bad : '')
        else if (e.type === 'vipAppears') big({ big: `${e.name} is waiting!`, small: `At the ${e.at}. Wants ${VIPS.find(v => v.name === e.name)?.want}` }, 5000)
        else if (e.type === 'bump') say(`💥 ${e.why}`, styles.bad)
        else if (e.type === 'spook') say(e.kind === 'bats' ? '🦇 BATS! Passengers got scared! (Whistle next time!)' : '🕷️ A GIANT SPIDER! (Whistle to scare it!)', styles.bad)
        else if (e.type === 'scared') say(e.kind === 'bats' ? '🦇 Whistle scared the bats away!' : '🕷️ The spider ran off!', styles.good)
        else if (e.type === 'obstacle') say(e.kind === 'tombstone' ? '🪦 A tombstone fell on the track ahead! SLOW DOWN!' : e.kind === 'bridge' ? '🌉 Wobbly broken bridge ahead! Go SLOW!' : e.kind === 'bats' ? '🦇 Bats ahead! WHISTLE!' : '🕷️ Spider ahead! WHISTLE!')
        else if (e.type === 'hunter') big({ big: '🧑‍🔬 THE GHOST HUNTER!', small: 'He wants to vacuum up your passengers! WHISTLE when he gets close!' })
        else if (e.type === 'sucked') say(`🌀 The Ghost Hunter vacuumed up ${e.name}!`, styles.bad)
        else if (e.type === 'hunterScared') say('😱 The Ghost Hunter ran away!', styles.good)
        else if (e.type === 'rivalSteal') say(`🚂 The Phantom Express stole ${e.n} ghost${e.n > 1 ? 's' : ''} from the ${e.at}!`, styles.bad)
        else if (e.type === 'stop') say(`🚉 Stopped at the ${e.name}`)
        else if (e.type === 'sunrise') big({ big: '🌅 SUNRISE!', small: 'Time to go home…' })
      },
      onDone: (r) => { setPaper(r); doneRef.current(r) },
    })
    return () => { api.destroy(); cv.remove() }
  }, [night])
  return (
    <div className={styles.play} ref={wrap}>
      {hud && (
        <>
          <div className={styles.top}>
            <div className={styles.clock}>🕛 {clock(hud.t)} <small>sunrise at 6:00</small></div>
            {hud.compass && <div className={styles.compass}><span style={{ transform: `rotate(${-hud.compass.ang}rad)` }}>⬆</span> {hud.compass.emoji} {hud.compass.name} · {hud.compass.dist}m</div>}
          </div>
          <div className={styles.passengers}>
            <b>🎟️ Aboard ({hud.aboard.length}/6)</b>
            {hud.aboard.length === 0 && <small>Nobody yet. Stop at a station!</small>}
            {hud.aboard.map(g => <div key={g.id} className={g.vip ? styles.vipRow : ''}>{g.emoji} {g.name} → {g.toEmoji} <span>{['😡', '😠', '😐', '🙂', '😄'][g.mood - 1]}</span></div>)}
            <small>✅ Delivered: {hud.delivered}</small>
          </div>
          {hud.vip && (
            <div className={styles.vip}>
              <b>{hud.vip.emoji} VIP: {hud.vip.name}</b>
              <span>Wants {hud.vip.want}</span>
              <small>{hud.vip.aboard ? `On board → ${hud.vip.to}` : `Waiting at the ${hud.vip.where}`}</small>
            </div>
          )}
          <MiniMap map={hud.map} />
          <div className={styles.dash}>
            <div className={styles.speed}>{hud.speed}<small>km/h</small></div>
            <div className={styles.choice}>
              {[[-1, '⬅️'], [0, '⬆️'], [1, '➡️']].map(([c, e], k) => <div key={c} className={`${styles.chip} ${hud.choice === c ? styles.on : ''} ${hud.blocked[k] ? styles.blocked : ''}`}>{e}{hud.blocked[k] && <i>✖</i>}</div>)}
              <small>next track piece (A / D)</small>
            </div>
            <div className={styles.throttle}><i style={{ height: `${hud.throttle * 100}%` }} /><small>throttle</small></div>
          </div>
          {hud.atStation && <div className={styles.station}>{hud.doors ? `🚪 Doors open at the ${hud.atStation}…` : `🚉 ${hud.atStation}: slow down (S) to stop!`}</div>}
          {hud.hunterNear && <div className={styles.danger}>🌀 GHOST HUNTER! Press SPACE to whistle!</div>}
        </>
      )}
      <div className={styles.feed}>{feed.map(f => <div key={f.id} className={f.cls}>{f.txt}</div>)}</div>
      {banner && <div key={banner.id} className={styles.banner}><b>{banner.big}</b><span>{banner.small}</span></div>}
      <button className={styles.quit} onClick={onQuit}>✖ Quit</button>
      {paper && <Gazette r={paper} onNext={onNext} onAgain={onAgain} onQuit={onQuit} last={night + 1 >= NIGHTS.length} />}
    </div>
  )
}

function Gazette({ r, onNext, onAgain, onQuit, last }) {
  const g = r.gazette
  return (
    <div className={styles.over}>
      <div className={styles.paper} data-bad={g.vipBad ? 1 : 0}>
        <div className={styles.masthead}>👻 THE GHOSTLY GAZETTE 👻</div>
        <div className={styles.dateline}>Extra! Extra! · Night {r.night + 1} · Only 1 Boo-cent</div>
        <h1>{g.headline}</h1>
        {g.vip ? <blockquote>"{g.vip.comment}" <cite>— {g.vip.emoji} {g.vip.name}, {'⭐'.repeat(g.vip.stars)}{'☆'.repeat(5 - g.vip.stars)}</cite></blockquote> : <blockquote>The VIP waited all night and never got a ride. Shameful!</blockquote>}
        <div className={styles.cols}>
          <div><b>Ghosts delivered</b><span>{g.delivered}</span></div>
          <div><b>Average rating</b><span>{g.stars ? `${g.stars} ⭐` : '—'}</span></div>
          <div><b>Lost passengers</b><span>{g.lost}</span></div>
        </div>
        <div className={styles.reviews}>{g.reviews.filter(x => !x.vip).slice(-5).map((x, i) => <p key={i}>{x.emoji} <b>{x.name}</b> {'⭐'.repeat(x.stars)} "{x.comment}"</p>)}</div>
        <p className={styles.verdict}>{r.passed ? '✅ The night was a SUCCESS!' : g.vipBad ? '❌ A bad VIP review is the WORST! Try again!' : '❌ Deliver at least 3 ghosts to pass the night.'}</p>
        <div className={styles.row}>
          {r.passed && !last && <button className={styles.big} onClick={onNext}>Next night ▶</button>}
          {r.passed && last && <button className={styles.big} onClick={onQuit}>🏆 You're the best conductor ever!</button>}
          <button className={styles.ghost} onClick={onAgain}>🔁 Try again</button>
          <button className={styles.ghost} onClick={onQuit}>Menu</button>
        </div>
      </div>
    </div>
  )
}

const MAPPX = 150
function MiniMap({ map }) {
  const ref = useRef(null)
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    const sc = MAPPX / N
    g.fillStyle = '#1a1630'; g.fillRect(0, 0, MAPPX, MAPPX)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const t = map.t[j][i]; if (t === 'block') { g.fillStyle = '#3a2a3a'; g.fillRect(i * sc, j * sc, sc, sc) } else if (t === 'river') { g.fillStyle = '#2a8a8a'; g.fillRect(i * sc, j * sc, sc, sc) } }
    g.font = '11px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const st of map.stations) { g.fillText(st.emoji, (st.i + 0.5) * sc, (st.j + 0.5) * sc); if (st.waiting) { g.fillStyle = '#fff'; g.fillText('👻'.repeat(Math.min(3, st.waiting)).slice(0, 2), (st.i + 0.5) * sc, (st.j - 0.4) * sc) } }
    if (map.rival) { g.fillStyle = '#b07aff'; g.beginPath(); g.arc((map.rival.x + 0.5) * sc, (map.rival.z + 0.5) * sc, 3, 0, 7); g.fill() }
    if (map.hunter) { g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc((map.hunter.x + 0.5) * sc, (map.hunter.z + 0.5) * sc, 3, 0, 7); g.fill() }
    g.save(); g.translate((map.me.x + 0.5) * sc, (map.me.z + 0.5) * sc); g.rotate(Math.atan2(map.me.hx, -map.me.hz))
    g.fillStyle = '#7aff8a'; g.beginPath(); g.moveTo(0, -6); g.lineTo(4, 4); g.lineTo(-4, 4); g.closePath(); g.fill(); g.restore()
  })
  return <canvas ref={ref} width={MAPPX} height={MAPPX} className={styles.map} />
}
