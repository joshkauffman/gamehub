// ── Lights Out at Funland ──────────────────────────────────────────────
// Funland closed on its opening night in 1975, when every light in the park
// went out. You're a firefly, lost inside. Light the park back up… and
// don't let them see you glow.
import { useEffect, useRef, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import styles from './LightsOut.module.css'
import { SAVE_KEY, DIFFICULTY, AREAS, OPEN_AREAS, HUNTERS, UPGRADES, CLUES, JARS, ENDINGS, newSave } from './data.js'
import { createGame } from './game.js'
import { audio, sfx, setMuted, isMuted, stopMusic } from './sound.js'
import { earn } from '../../hub/coins.js'
import { devPrice } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.diff ? s : null } catch { return null } }
const NAMES = ['Flicker', 'Blink', 'Sparky', 'Glim', 'Lumi', 'Pip', 'Twinkle', 'Ember', 'Wisp', 'Dot']

export default function LightsOut() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [muted, setMute] = useState(isMuted())
  const [sure, setSure] = useState(false)
  useEffect(() => () => stopMusic(), [])
  if (screen === 'setup') return <Setup onDone={(s) => { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }} onBack={() => setScreen('title')} />
  if (screen === 'play' && save) return <Play save={save} onQuit={() => { stopMusic(); setSave(loadSave()); setScreen('title') }} />
  const lit = save ? OPEN_AREAS.filter(a => save.areasLit[a]).length : 0
  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div className={styles.sign}>{'LIGHTS OUT AT'.split('').map((c, i) => <span key={i} className={i % 5 === 2 ? styles.dead : ''}>{c}</span>)}</div>
        <h1 className={styles.logo}>{'FUNLAND'.split('').map((c, i) => <span key={i} className={i === 3 ? styles.flick : ''}>{c}</span>)}</h1>
        <p className={styles.tag}>Funland closed on its opening night in 1975, when every light in the park went out at once. Nobody ever found out why. You're a firefly, lost inside. Your glow lets you see… and lets <b>them</b> see you.</p>
        {save && <button className={styles.bigBtn} onClick={() => { audio(); setScreen('play') }}>Continue: {save.name} <small>({DIFFICULTY[save.diff].name} · {lit}/9 areas lit · {Object.keys(save.jars).length} fireflies rescued)</small></button>}
        {!sure ? <button className={save ? styles.btn : styles.bigBtn} onClick={() => { audio(); sfx.click(); if (save) setSure(true); else setScreen('setup') }}>{save ? 'New game' : 'Enter the park'}</button>
          : <div className={styles.row}><span>Start over? Your current game will be gone.</span><button className={styles.btn} onClick={() => { setSure(false); setScreen('setup') }}>Yes</button><button className={styles.btn} onClick={() => setSure(false)}>No</button></div>}
        <div className={styles.row}><button className={styles.btn} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button><Link className={styles.back} to="/">← Back to GameHub</Link></div>
        <p className={styles.warn}>⚠️ This game is REALLY scary. Jump scares! Play with the lights on (or don't).</p>
        <p className={styles.small}>The whole park: nine areas, nine hunters, 26 lost fireflies, a mystery… and one way out.</p>
      </div>
    </div>
  )
}

function Setup({ onDone, onBack }) {
  const [diff, setDiff] = useState('normal'), [name, setName] = useState(NAMES[Math.floor(Math.random() * NAMES.length)])
  return <div className={styles.page}><div className={styles.setup}>
    <h2>How brave are you?</h2>
    <div className={styles.cards}>{Object.entries(DIFFICULTY).map(([id, d]) => <button key={id} className={`${styles.card} ${diff === id ? styles.cardOn : ''}`} onClick={() => { sfx.click(); setDiff(id) }}><span className={styles.cardEmoji}>{d.emoji}</span><b>{d.name}</b><small>{d.desc}</small></button>)}</div>
    <h2>Name your firefly</h2>
    <div className={styles.row}><input className={styles.input} value={name} maxLength={14} onChange={e => setName(e.target.value)} aria-label="Firefly name" /><button className={styles.btn} onClick={() => setName(NAMES[Math.floor(Math.random() * NAMES.length)])}>🎲</button></div>
    <div className={styles.row}><button className={styles.btn} onClick={onBack}>← Back</button><button className={styles.bigBtn} onClick={() => { sfx.flash(); onDone(newSave({ diff, name: name.trim() || 'Flicker' })) }}>✦ Light up and go in</button></div>
  </div></div>
}

const KEYS = [['WASD', 'crawl'], ['Shift', 'scurry (tiring)'], ['Space (hold)', 'fly up (tiring)'], ['Mouse', 'look'], ['1 2 3 / wheel', 'dim · glow · BRIGHT'], ['Left click / F', 'FLASH (stuns, but they hear it)'], ['Right click', 'quick dim'], ['E', 'hide · light lamps (hold) · open jars'], ['Tab', 'notebook'], ['M', 'map']]

function Play({ save, onQuit }) {
  const mountRef = useRef(null), gameRef = useRef(null), timers = useRef([])
  const [hud, setHud] = useState(null), [locked, setLocked] = useState(false)
  const [scare, setScare] = useState(null)
  const [ask, setAsk] = useState(null)
  const [ending, setEnding] = useState(null)
  const [menu, setMenu] = useState(null), [clue, setClue] = useState(null), [caught, setCaught] = useState(null), [meet, setMeet] = useState(null), [tutorial, setTutorial] = useState(false)
  const [msgs, setMsgs] = useState([]), [banner, setBanner] = useState(null), [floats, setFloats] = useState([]), [flash, setFlash] = useState(0)
  const [pixel, setPixel] = useState(() => +(localStorage.getItem('funland-pixel') || 3))
  const [bright, setBright] = useState(() => +(localStorage.getItem('funland-bright') ?? 2))
  const [, force] = useState(0); const rerender = useCallback(() => force(n => n + 1), [])
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.current.push(t) }
  const overlay = !!(menu || clue || caught || tutorial || ask || ending)
  const addMsg = (text) => { const m = { id: Math.random(), text }; setMsgs(l => [...l.slice(-3), m]); later(() => setMsgs(l => l.filter(x => x !== m)), 6000) }
  const showBanner = (b, ms = 4000) => { setBanner(b); later(() => setBanner(x => x === b ? null : x), ms) }
  useEffect(() => {
    const g = createGame(mountRef.current, save, (ev) => {
      if (ev.type === 'hud') setHud(ev.hud)
      else if (ev.type === 'lock') setLocked(ev.locked)
      else if (ev.type === 'msg') addMsg(ev.text)
      else if (ev.type === 'menu') setMenu(ev.tab)
      else if (ev.type === 'clue') setClue(ev.id)
      else if (ev.type === 'caught') { setCaught({ hunter: ev.hunter, lost: ev.lost }); setScare(ev.hunter); later(() => setScare(null), 1400) }
      else if (ev.type === 'meet') { setMeet(ev.hunter); later(() => setMeet(m => m === ev.hunter ? null : m), 9000) }
      else if (ev.type === 'tutorial') setTutorial(true)
      else if (ev.type === 'flash') setFlash(Date.now())
      else if (ev.type === 'float') { const f = { id: Math.random(), text: ev.text }; setFloats(l => [...l, f]); later(() => setFloats(l => l.filter(x => x !== f)), 1600) }
      else if (ev.type === 'jar') { showBanner({ big: '✦ A LOST FIREFLY! ✦', small: `It joins your swarm and glows with you. (${ev.count} of ${JARS} rescued · +3 tickets)` }, 3000); earn('funland-jar-' + ev.count, 3) }
      else if (ev.type === 'areaLit') { showBanner({ big: `${AREAS[ev.id].name.toUpperCase()} IS LIT!`, small: { midway: 'Grinny stops smiling… and shuffles off through the STAFF ONLY door. The gate to the Carousel swings open!', carousel: 'The carousel spins and the music plays. Gallop climbs back on its pole. The Big Top tent flap opens…', storybook: 'The statues freeze forever, mid-step. The last page of the giant storybook turns: THE END… or is it? The Aquarium\'s doors open…', aquarium: 'The tanks glow blue and the thing inside swims away down the pipes, out of the park, forever. Somewhere behind the prize wall, a lock clicks…', mascots: 'Backstage lights up. The costumes slump down, empty at last.', bigtop: 'The Big Top blazes with light! The Ringmaster takes a bow… and is gone. Over by the Funhouse, a giant clown face lights up…', funhouse: 'Every mirror lights up at once, and your Reflection SHATTERS into a million sparkles. The Dark Ride\'s doors creak open…', darkride: 'Light floods the tunnel. Somewhere in the dark, the breathing stops. The Roller Coaster gate rattles open…', coaster: 'The coaster lights up from end to end and the Runaway Car rolls into the station… and finally stops.' }[ev.id], gold: true }, 7000); earn('funland-' + ev.id, 15) }
      else if (ev.type === 'allLit') { showBanner({ big: 'ALL OF FUNLAND IS LIT!', small: 'Every area is glowing… except the Everlight in the middle of Main Street. Go and see it.', gold: true }, 9000); earn('funland-alllit', 40) }
      else if (ev.type === 'everlightAsk') setAsk({ jars: ev.jars })
      else if (ev.type === 'escape') showBanner({ big: 'RUN!', small: 'The darkness won\'t let you go! It\'s coming from the north. Get to the EXIT gate in the south!', gold: false }, 5000)
      else if (ev.type === 'ending') { setEnding({ kind: ev.kind, jars: ev.jars, page: 0 }); earn('funland-escaped', 80) }
      else if (ev.type === 'part2') { showBanner({ big: '6 OF 9 AREAS LIT', small: 'Far away, behind the prize wall, the STAFF ONLY door swings wide open. The Everlight statue flickers, brighter than ever. Something backstage has noticed you. Light Storybook Land, the Aquarium and the backstage costumes to finish the park!', gold: true }, 11000); earn('funland-part2', 50) }
      else if (ev.type === 'part1') { showBanner({ big: '3 OF 9 AREAS LIT', small: 'Deep inside the park, the STAFF ONLY door behind the prize wall creaks open, just a crack. And across the plaza, the Funhouse gate swings open…', gold: true }, 10000); earn('funland-part1', 40) }
      else if (ev.type === 'spotted') { /* handled by HUD threat */ }
    })
    g.setPixel(pixel); g.setBright(bright); gameRef.current = g; window.__funland = g
    return () => { timers.current.forEach(clearTimeout); g.destroy(); if (window.__funland === g) delete window.__funland }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { gameRef.current?.setPaused(overlay || !locked) }, [overlay, locked])
  useEffect(() => { const k = (e) => { if (!overlay || caught) return; const key = e.key.toLowerCase(); if (key === 'escape' || (key === 'tab' && menu === 'notebook') || (key === 'm' && menu === 'map')) { e.preventDefault(); closeAll() } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  const closeAll = () => { setMenu(null); setClue(null); setMeet(null); setTutorial(false); gameRef.current?.lock() }
  const g = gameRef.current, pct = (a, b) => `${Math.max(0, Math.min(100, a / b * 100))}%`
  const scaring = !!(caught && scare)

  return <div className={styles.play}>
    <div ref={mountRef} className={styles.mount} />
    {hud && <>
      <div className={styles.dark} style={{ opacity: (hud.glow === 1 ? 0.35 : hud.glow === 2 ? 0.15 : 0.05) * [1.4, 0.45, 0.15, 0][bright] }} />
      {hud.threat?.lvl === 2 && <div className={styles.danger} />}
      {hud.hidden && <div className={styles.hiding}><div className={styles.slit} /><span>Hiding in the {({ can: 'trash can', cart: 'popcorn cart', bench: 'bench shadows', trunk: 'costume trunk', cannon: 'circus cannon', car: 'ride car (it carries you along the track)' })[hud.hidden]}… shh. (E to come out)</span></div>}
      <div key={flash} className={styles.flash} />
      {!overlay && locked && !hud.hidden && <div className={styles.cross}>·</div>}
      <div className={styles.bars}>
        <div className={styles.who}>✦ {save.name}</div>
        <div className={styles.glowRow}>{[1, 2, 3].map(l => <i key={l} className={hud.glow >= l ? styles.glowOn : ''} />)}<span>{hud.glowName}</span></div>
        <Bar label="⚡" v={hud.energy} max={hud.maxEnergy} cls={styles.energy} title="Glow energy (Flash uses 30)" />
        <Bar label="🪽" v={hud.wings} max={hud.maxWings} cls={styles.wings} title="Wings" />
        <div className={styles.counts}>🎟️ {hud.tickets} · ✦ {hud.jars}/{JARS} · 📜 {hud.clues}/{Object.keys(CLUES).length} · 💡 {hud.areasLit}/9</div>
      </div>
      <div className={styles.place}><b>{hud.areaName}</b>{hud.safe && <small>💡 Safe in the light</small>}{hud.flying && <small>Fluttering…</small>}</div>
      {hud.threat && <div className={`${styles.threat} ${hud.threat.lvl === 2 ? styles.threatHunt : ''}`}>{hud.threat.emoji} {hud.threat.lvl === 2 ? `${hud.threat.name} ${/s$/.test(hud.threat.name) ? "SEE" : "SEES"} YOU! RUN, HIDE OR FLASH!` : `${hud.threat.name} is searching…`}</div>}
      {hud.prompt && !overlay && <div className={styles.prompt}>{hud.prompt}</div>}
      <div className={styles.msgs}>{msgs.map(m => <div key={m.id} className={styles.msg}>{m.text}</div>)}</div>
      <div className={styles.floats}>{floats.map(f => <div key={f.id} className={styles.float}>{f.text}</div>)}</div>
      {banner && <div className={`${styles.banner} ${banner.gold ? styles.bannerGold : ''}`}><b>{banner.big}</b><small>{banner.small}</small></div>}
    </>}
    {!locked && !overlay && <div className={styles.ctp} onClick={() => { audio(); g?.lock() }}><div className={styles.ctpBox}>
      <h2>Lights Out at Funland</h2>
      <button className={styles.bigBtn}>Click to play</button>
      <div className={styles.keys}>{KEYS.map(([k, v]) => <div key={k}><kbd>{k}</kbd> {v}</div>)}</div>
      <div className={styles.row} onClick={e => e.stopPropagation()}>
        <button className={styles.btn} onClick={() => setMenu('notebook')}>📓 Notebook</button><button className={styles.btn} onClick={() => setMenu('map')}>🗺️ Map</button>
        <button className={styles.btn} onClick={() => { const p = pixel === 3 ? 2 : pixel === 2 ? 4 : 3; setPixel(p); localStorage.setItem('funland-pixel', p); g?.setPixel(p) }}>Pixels: {pixel === 2 ? 'small' : pixel === 3 ? 'chunky' : 'CHUNKIEST'}</button>
        <button className={styles.btn} onClick={() => { const b = (bright + 1) % 4; setBright(b); localStorage.setItem('funland-bright', b); g?.setBright(b) }}>Brightness: {['🌑 dark', '🌗 normal', '🌕 bright', '☀️ super bright'][bright]}</button>
        <button className={styles.btn} onClick={() => { g?.writeSave(); onQuit() }}>💾 Save &amp; quit</button>
      </div>
    </div></div>}
    {ask && <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.paper}`}>
      <div className={styles.meetEmoji}>✦</div><h2>The Everlight</h2>
      <p className={styles.clueText}>The great glass firefly is cold and dark. Its belly has a little round door, just big enough for a firefly. Mr. Lumen's letter said: <i>"A light can't be KEPT. It has to be GIVEN."</i></p>
      <p>Will you fly inside and give your light{ask.jars ? `, together with your ${ask.jars} firefly friend${ask.jars > 1 ? 's' : ''}` : ''}?</p>
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => { setAsk(null); g.giveLight(); g.lock() }}>✦ Give your light</button><button className={styles.btn} onClick={() => { setAsk(null); g.lock() }}>Not yet</button></div>
    </div></div>}
    {ending && <EndingScreen ending={ending} setEnding={setEnding} onDone={() => { setEnding(null); g?.lock() }} />}
    {scaring && caught.hunter !== 'darkness' && <Scare hunter={caught.hunter} />}
    {caught && !scaring && <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.caughtBox}`}>
      <h2>CAUGHT!</h2><p>{caught.hunter === 'darkness' ? 'The darkness swallowed you up!' : `${HUNTERS[caught.hunter].name} got you.`}{caught.lost ? ` You dropped ${caught.lost} ticket${caught.lost > 1 ? 's' : ''}.` : ''}</p>
      <p className={styles.dim}>💡 {caught.hunter === 'darkness' ? 'Scurry (Shift) and save your wings for when you need them. Head straight south to the EXIT gate! It starts again from the Everlight.' : HUNTERS[caught.hunter].tip}</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setCaught(null); g.lock() }}>✦ Back to the last light</button>
    </div></div>}
    {tutorial && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>You're a firefly.</h2>
      <p>Your glow is the only light in the park. Press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> to glow dim, normal or BRIGHT. Bright lets you see far, but the hunters can see YOU from far away too. Glowing uses energy; staying dim refills it.</p>
      <p>Find the dead lamps and <b>hold E</b> to pour your light into them. Lit lamps are SAFE: hunters won't come near them, and if you're caught you come back to the last one you lit. Light every lamp in an area to light up the whole area!</p>
      <p>Hold <kbd>Space</kbd> to fly up onto things. <kbd>F</kbd> or left click to FLASH. Hide in trash cans and popcorn carts with <kbd>E</kbd>. Tilly the Ticket Taker, near the big statue, will trade upgrades for tickets.</p>
      <button className={styles.bigBtn} onClick={closeAll}>Okay… 😨</button>
    </div></div>}
    {meet && !caught && <div className={styles.meetCard}><b>{HUNTERS[meet].emoji} {HUNTERS[meet].name}</b><p>{HUNTERS[meet].desc}</p><p className={styles.dim}>💡 {HUNTERS[meet].tip}</p></div>}
    {clue && <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.paper}`}>
      <div className={styles.meetEmoji}>{CLUES[clue].emoji}</div><h3>{CLUES[clue].title}</h3><p className={styles.clueText}>{CLUES[clue].text}</p>
      <p className={styles.dim}>Clue {Object.keys(save.clues).length} of {Object.keys(CLUES).length} found. They're all in your notebook (Tab).</p>
      <button className={styles.bigBtn} onClick={closeAll}>Close</button>
    </div></div>}
    {menu && g && <Menu tab={menu} setTab={setMenu} g={g} save={save} close={closeAll} rerender={rerender} hud={hud} />}
  </div>
}
function EndingScreen({ ending, setEnding, onDone }) {
  const E = ENDINGS[ending.kind], last = ending.page >= E.pages.length
  return <div className={styles.ending}>
    <div className={styles.endSky}>{Array.from({ length: Math.min(40, ending.jars + 6) }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${20 + (i * 53) % 60}%`, animationDelay: `${(i % 7) * 0.4}s` }} />)}<div className={styles.endSun} /></div>
    <div className={styles.endText}>
      <h2>{E.title}</h2>
      {!last ? <><p>{E.pages[ending.page]}</p><button className={styles.bigBtn} onClick={() => setEnding({ ...ending, page: ending.page + 1 })}>{ending.page === E.pages.length - 1 ? 'The End…' : 'Next…'}</button></>
        : <><div className={styles.theEnd}>THE END</div><p>You rescued {ending.jars} of {JARS} lost fireflies.{ending.jars < JARS ? ' Find them all for a different ending!' : ' Every single one!'}</p><p className={styles.dim}>LIGHTS OUT AT FUNLAND · a game designed by a very brave kid</p><button className={styles.bigBtn} onClick={onDone}>Keep exploring the lit-up park</button></>}
    </div>
  </div>
}

function Bar({ label, v, max, cls, title }) { return <div className={styles.bar} title={title}><span>{label}</span><div className={styles.track}><i className={cls} style={{ width: `${Math.max(0, Math.min(100, v / max * 100))}%` }} /></div></div> }

// the jump scare: a face, too close
function Scare({ hunter }) {
  return <div className={styles.scare}><div className={`${styles.face} ${styles['face_' + hunter]}`}><i /><i /><b /><em /></div></div>
}

function Menu({ tab, setTab, g, save, close, rerender, hud }) {
  const tabs = [['notebook', '📓 Notebook'], ['map', '🗺️ Map']]; if (tab === 'shop') tabs.push(['shop', '🎟️ Tilly'])
  return <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.menu}`}>
    <div className={styles.tabs}>{tabs.map(([id, n]) => <button key={id} className={tab === id ? styles.tabOn : ''} onClick={() => setTab(id)}>{n}</button>)}<button className={styles.closeX} onClick={close}>✕ Back</button></div>
    <div className={styles.menuBody}>
      {tab === 'notebook' && <Notebook save={save} />}
      {tab === 'map' && <ParkMap save={save} hud={hud} />}
      {tab === 'shop' && <Shop g={g} save={save} rerender={rerender} />}
    </div>
  </div></div>
}
function Notebook({ save }) {
  const found = Object.keys(CLUES).filter(id => save.clues[id])
  return <div className={styles.cols}>
    <div><h3>📜 Clues</h3>
      {found.length === 0 && <p className={styles.dim}>No clues yet. Look for glowing papers around the park.</p>}
      {found.map(id => <div key={id} className={styles.clueCard}><b>{CLUES[id].emoji} {CLUES[id].title}</b><p>{CLUES[id].text}</p></div>)}
      {found.length > 0 && found.length < Object.keys(CLUES).length && <p className={styles.dim}>{Object.keys(CLUES).length - found.length} more clues are hidden in this part of the park.</p>}
    </div>
    <div><h3>👀 Hunters</h3>
      {Object.entries(HUNTERS).map(([id, h]) => save.seen[id] ? <div key={id} className={styles.clueCard}><b>{h.emoji} {h.name}</b><p>{h.desc}</p><p className={styles.dim}>💡 {h.tip}</p></div> : <div key={id} className={styles.clueCard}><b>❓ ???</b><p className={styles.dim}>Something in {AREAS[h.area].name}…</p></div>)}
      <h3>💡 The park</h3>
      {Object.entries(AREAS).filter(([id]) => id !== 'plaza').map(([id, a]) => <div key={id} className={styles.areaLine}>{save.areasLit[id] ? '💡' : a.closed ? '🔒' : '⚫'} {a.name} <span className={styles.dim}>{save.areasLit[id] ? 'lit!' : a.sub}</span></div>)}
    </div>
  </div>
}
function ParkMap({ save, hud }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, x = c.getContext('2d'), s = 3, ox = 300, oz = 310
    x.fillStyle = '#07060c'; x.fillRect(0, 0, c.width, c.height)
    const P = (px, pz) => [ox + px * s, oz + pz * s]
    x.strokeStyle = '#2a2a3a'; x.lineWidth = 2; const [a0, b0] = P(-86, -96), [a1, b1] = P(86, 52); x.strokeRect(a0, b0, a1 - a0, b1 - b0)
    const area = (id, draw, lx, lz) => { const lit = save.areasLit[id], closed = AREAS[id].closed; x.fillStyle = lit ? 'rgba(255,210,120,0.35)' : closed ? 'rgba(60,50,70,0.35)' : 'rgba(120,140,90,0.18)'; x.strokeStyle = lit ? '#ffd890' : closed ? '#3a3448' : '#8aa060'; draw(); x.fill(); x.stroke(); x.fillStyle = lit ? '#ffe0a0' : closed ? '#6a6080' : '#c8d8a8'; x.font = 'bold 12px monospace'; x.textAlign = 'center'; x.fillText((closed ? '🔒 ' : lit ? '💡 ' : '') + AREAS[id].name, ...P(lx, lz)) }
    area('midway', () => { x.beginPath(); const [p0, q0] = P(-12, -92), [p1, q1] = P(12, -21); x.rect(p0, q0, p1 - p0, q1 - q0) }, 0, -56)
    area('carousel', () => { x.beginPath(); x.arc(...P(52, -10), 21 * s, 0, 7) }, 52, -34)
    area('bigtop', () => { x.beginPath(); x.arc(...P(-55, -10), 22 * s, 0, 7) }, -55, -35)
    area('funhouse', () => { x.beginPath(); const [p0, q0] = P(22, 24), [p1, q1] = P(58, 52); x.rect(p0, q0, p1 - p0, q1 - q0) }, 40, 40)
    area('darkride', () => { x.beginPath(); const [p0, q0] = P(-58, 24), [p1, q1] = P(-22, 52); x.rect(p0, q0, p1 - p0, q1 - q0) }, -40, 40)
    area('coaster', () => { x.beginPath(); x.ellipse(...P(52, -66), 27 * s, 23 * s, 0, 0, 7) }, 52, -66)
    area('storybook', () => { x.beginPath(); const [p0, q0] = P(60, 14), [p1, q1] = P(86, 52); x.rect(p0, q0, p1 - p0, q1 - q0) }, 73, 34)
    area('aquarium', () => { x.beginPath(); const [p0, q0] = P(-86, 14), [p1, q1] = P(-60, 52); x.rect(p0, q0, p1 - p0, q1 - q0) }, -73, 34)
    x.fillStyle = '#c8d8a8'; x.fillText(save.areasLit.aquarium ? '🎭 STAFF ONLY (open)' : '🔒 STAFF ONLY', ...P(0, -84))
    x.fillStyle = '#d8ff7a'; x.beginPath(); x.arc(...P(0, 0), 8, 0, 7); x.fill(); x.fillStyle = '#c8d8a8'; x.fillText('the Everlight', ...P(0, 6))
    if (hud?.pos) { const [px, pz] = P(hud.pos.x, hud.pos.z); x.save(); x.translate(px, pz); x.rotate(-hud.pos.yaw); x.fillStyle = '#ffd84a'; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 6); x.lineTo(-6, 6); x.closePath(); x.fill(); x.restore() }
  }, [save, hud])
  return <div className={styles.mapWrap}><canvas ref={ref} width={600} height={500} className={styles.mapCanvas} /><p className={styles.dim}>The yellow arrow is you. Light every lamp in an area to light it up. Each lit area opens the next gate.</p></div>
}
function Shop({ g, save, rerender }) {
  const [say, setSay] = useState('*ding ding* Welcome, little light! Tickets for treasures! Treasures for tickets! Everything you need to stay… un-caught.')
  return <div>
    <div className={styles.tilly}><span>🎟️</span><p>“{say}”</p></div>
    <p>You have <b>🎟️ {save.tickets}</b> tickets.</p>
    <div className={styles.shopGrid}>{Object.entries(UPGRADES).map(([id, u]) => { const cost = devPrice(u.cost), owned = !!save.upgrades[id]; return <div key={id} className={styles.shopItem}>
      <b>{u.emoji} {u.name}</b><small>{u.desc}</small>
      <button className={styles.btnSm} disabled={owned || save.tickets < cost} onClick={() => { if (g.buy(id, cost)) { setSay(['A wonderful choice!', 'Ooh, sparkly!', 'Use it well. They\'re watching.', 'Thank you, come again! …Please come again.'][Math.floor(Math.random() * 4)]); rerender() } }}>{owned ? 'Yours ✓' : `🎟️ ${cost}`}</button>
    </div> })}</div>
  </div>
}
