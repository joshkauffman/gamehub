// ── Skydeep ───────────────────────────────────────────────────────────
// Game 5 of the Deep series, designed by a kid: Zephyr the winged sky kid
// flaps, glides, gusts and makes clouds across the floating islands, while
// giant roots from the crack in the mountain reach up to grab the sky.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Skydeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, POWERS, WINGS, COLORS, UPGRADES, SAVE_KEY, CHIME_ROOMS, newSave, createSkydeep } from './game.js'
import { draw, drawZephyr } from './draw.js'
import { earn } from '../../hub/coins.js'
import { devPrice, UNLOCK_ALL } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.room && ROOMS[s.room] ? s : null } catch { return null } }

let actx = null
function beep(f, d = 0.1, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no audio */ }
}
const chime = (fs, gap = 0.07, type = 'triangle') => fs.forEach((f, i) => beep(f, 0.25, type, 0.05, 0, i * gap))
const SFX = {
  jump: () => beep(380, 0.12, 'sine', 0.05, 320), flap: () => { beep(240, 0.1, 'triangle', 0.05, 180); beep(1200, 0.06, 'sine', 0.01, 400) }, gust: () => beep(500, 0.18, 'sawtooth', 0.02, -300),
  bigGust: () => { beep(200, 0.5, 'sawtooth', 0.035, 600); beep(900, 0.4, 'sine', 0.02, -500) }, whoosh: () => beep(300, 0.5, 'sawtooth', 0.03, 500), charged: () => beep(1400, 0.12, 'sine', 0.05),
  hit: () => beep(260, 0.08, 'square', 0.05, -90), pop: () => chime([700, 1000], 0.05), hurt: () => beep(170, 0.25, 'sawtooth', 0.07, -70), die: () => beep(320, 0.8, 'sawtooth', 0.06, -260),
  feather: () => beep(1600 + Math.random() * 400, 0.08, 'sine', 0.035), chime: () => chime([1047, 1319, 1568, 2093], 0.09, 'sine'), unlock: () => chime([523, 659, 784, 1047, 1319], 0.09),
  cloud: () => chime([784, 988, 1175], 0.04, 'sine'), baa: () => { beep(500, 0.3, 'sawtooth', 0.03, -120); beep(250, 0.3, 'square', 0.01, -60) }, ring: () => chime([1319, 1760], 0.05, 'sine'),
  beep: () => beep(660, 0.15, 'square', 0.04), go: () => chime([880, 1320], 0.05, 'square'), aww: () => beep(400, 0.5, 'triangle', 0.05, -200), talk: () => chime([500, 620], 0.06, 'sine'),
  throw: () => beep(300, 0.1, 'triangle', 0.04, -150), boom: () => { beep(60, 0.6, 'sawtooth', 0.09, -30); beep(200, 0.3, 'square', 0.05, -150) }, bang: () => { beep(120, 0.2, 'square', 0.07, -60); beep(1800, 0.05, 'square', 0.02) },
  roar: () => { beep(70, 0.9, 'sawtooth', 0.08, -20); beep(140, 0.6, 'square', 0.03, -40) }, arr: () => { beep(180, 0.4, 'sawtooth', 0.06, -60); beep(140, 0.4, 'square', 0.03, 40, 0.2) },
  rustle: () => beep(120, 0.2, 'sawtooth', 0.04, 60), shard: () => beep(1700, 0.07, 'triangle', 0.03, 600), bossDown: () => chime([523, 659, 784, 1047, 1319, 1568], 0.11),
  whale: () => { beep(110, 1.1, 'sine', 0.08, 60); beep(165, 1.0, 'triangle', 0.03, 40, 0.15) }, cheep: () => chime([2093, 2637, 2349], 0.06, 'sine'),
  zap: () => { beep(1800, 0.08, 'square', 0.03, -1200); beep(900, 0.06, 'sawtooth', 0.02, 600, 0.04) }, spin: () => beep(300, 0.6, 'sawtooth', 0.03, 900),
  thunder: () => { beep(50, 0.9, 'sawtooth', 0.1, -20); beep(2000, 0.08, 'square', 0.03, -1500) }, clap: () => { beep(80, 0.5, 'square', 0.09, -40); beep(40, 0.9, 'sawtooth', 0.06) },
  spirit: () => { chime([523, 784, 1047, 1568, 2093], 0.07, 'sine'); beep(200, 0.8, 'sine', 0.04, 800) }, unspirit: () => beep(900, 0.4, 'sine', 0.03, -600),
  rip: () => { beep(140, 0.3, 'sawtooth', 0.06, -60); beep(220, 0.25, 'square', 0.03, -100, 0.08) }, clank: () => { beep(200, 0.3, 'square', 0.06, -80); chime([440, 330], 0.1, 'square') },
}

export default function Skydeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  const lit = save ? CHIME_ROOMS.filter(r => save.lit[r]).length : 0
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.kicker}>The Deep · Game 5</div>
    <div className={styles.mole}>🪽☁️</div>
    <h1 className={styles.logo}>SKYDEEP</h1>
    <p className={styles.blurb}>When the frozen mountain cracked open, something far below woke up. Now <b>giant roots</b> are growing up out of the crack, up past the snow, up through the clouds… and they're grabbing the floating islands of the sky! You're <b>Zephyr</b>, a winged sky kid. Flap, glide, blow wind gusts, make clouds to stand on, customize your wings, and find out what's at the bottom of the roots.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · 🎐 {lit}/{CHIME_ROOMS.length} · 🪶 {save.feathers})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <Controls />
    <p className={styles.small}>All 3 parts are here: the Smoke Guardian, Captain Cumulus the sky pirate, a wind whale to ride, a baby thunderbird, tornado spin, the Smog Serpent, the Storm Giant… and then all the way down the roots, where Zephyr becomes a SKY SPIRIT and faces Gnarlroot's big brother.</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep</Link>
  </div></div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump · <b>jump again in the air</b> to FLAP · <b>hold jump</b> to glide · <b>↓ + jump</b> drop through a cloud</span>
    <span><b>X</b> wind gust (<b>HOLD</b> and let go for a BIG gust) · <b>C</b> make a cloud · <b>V</b> change your wings</span>
    <span><b>Q</b> tornado spin · <b>E</b> lightning · <b>F</b> hop on / off the wind whale (then <b>↑ ↓</b> or jump to fly) · <b>G</b> become a SKY SPIRIT</span>
    <span><b>↑</b> talk / chime / shop · <b>M</b> map · <b>Esc</b> pause</span>
  </div>
}
function WingPreview({ shape, color }) {
  const ref = useRef(null)
  useEffect(() => {
    let t = 0, raf
    const c = ref.current, g = c.getContext('2d'); c.width = 220; c.height = 120
    const loop = () => { t++; g.clearRect(0, 0, 220, 120); g.save(); g.translate(110, 114); g.scale(2.4, 2.4); drawZephyr(g, 0, 0, 1, t, { shape, color, spread: 0.5 + Math.sin(t * 0.08) * 0.5 }); g.restore(); raf = requestAnimationFrame(loop) }
    loop(); return () => cancelAnimationFrame(raf)
  }, [shape, color])
  return <canvas ref={ref} className={styles.wingPreview} />
}

function Play({ save, onQuit }) {
  const canvasRef = useRef(null), gameRef = useRef(null), keys = useRef(new Set()), prev = useRef(new Set()), tapped = useRef(new Set())
  const [modal, setModal] = useState(null)
  const [banner, setBanner] = useState(null)
  const [, force] = useState(0)
  const modalRef = useRef(null); modalRef.current = modal
  const show = (b, ms = 2400) => { setBanner(b); clearTimeout(show.t); show.t = setTimeout(() => setBanner(null), ms) }
  useEffect(() => {
    const ctx = setupCanvas(canvasRef.current, W, H)
    const game = createSkydeep(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') show({ big: e.name })
      else if (e.type === 'power') setModal({ power: e.id })
      else if (e.type === 'wings') setTimeout(() => setModal({ wings: e.id }), e.id === 'butterfly' || e.id === 'dragon' ? 1800 : 0)
      else if (e.type === 'flurry') setModal('flurry')
      else if (e.type === 'shop') setModal({ shop: e.line })
      else if (e.type === 'rest') { SFX.chime(); setModal('rest') }
      else if (e.type === 'lit') show({ big: '🎐 WIND CHIME 🎐', small: `${e.n} of ${e.total} chimes ringing. Your game is saved here.` }, 2800)
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('skydeep-' + e.kind, 20)
      else if (e.type === 'part1') { earn('skydeep-part1', 30); setTimeout(() => setModal('part1'), 2600) }
      else if (e.type === 'part2') { earn('skydeep-part2', 40); setTimeout(() => setModal('part2'), 2600) }
      else if (e.type === 'whale' || e.type === 'cog' || e.type === 'fen' || e.type === 'spirit' || e.type === 'farewell') setModal(e.type)
      else if (e.type === 'family') show({ big: '💗 The whole family is here! 💗' }, 2600)
      else if (e.type === 'part3') { earn('skydeep-part3', 50); setTimeout(() => setModal('part3'), 3000) }
    }, { dev: UNLOCK_ALL, price: devPrice })
    gameRef.current = game; if (import.meta.env.DEV) window.__skydeep = game
    const down = (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); keys.current.add(e.code); if (!e.repeat) tapped.current.add(e.code)
      if (e.code === 'KeyM') setModal(m => m === 'map' ? null : m ? m : 'map')
      if (e.code === 'KeyV') setModal(m => m === 'wardrobe' ? null : m ? m : 'wardrobe')
      if (e.code === 'Escape' || e.code === 'KeyP') setModal(m => m === 'pause' || m === 'map' || m === 'wardrobe' || m?.shop ? null : m ? m : 'pause') }
    const up = (e) => keys.current.delete(e.code)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    let t = 0
    const stop = fixedLoop(() => {
      const k = keys.current, pk = prev.current, has = (...c) => c.some(x => k.has(x)), tp = tapped.current, pressed = (...c) => c.some(x => tp.has(x) || (k.has(x) && !pk.has(x)))
      const I = { left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), up: has('ArrowUp', 'KeyW'), down: has('ArrowDown', 'KeyS'), jump: has('Space', 'KeyZ', 'KeyK'),
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), cloudPressed: pressed('KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'),
        upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS'), spinPressed: pressed('KeyQ', 'KeyI'), boltPressed: pressed('KeyE', 'KeyO'), ridePressed: pressed('KeyF', 'KeyR'), spiritPressed: pressed('KeyG', 'KeyU') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__skydeep === game) delete window.__skydeep }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current, sv = g?.S.save
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2><Controls />
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('wardrobe')}>Wings</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of the Sky</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} ref={g.S.roomId === id ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'center' }) : undefined} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${sv.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 72 + 4, top: r.map[1] * 74 + 6 }}>{sv.visited[id] ? <>{r.name}{CHIME_ROOMS.includes(id) && <i>{sv.lit[id] ? ' 🎐' : ' ·'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>🎐 = wind chime rung · Wings: {Object.keys(WINGS).map(k => sv.wings[k] ? WINGS[k].icon + ' ' + WINGS[k].name : '???').join(' · ')}</p>
    </div></div>}
    {modal === 'wardrobe' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>🪽 Your Wings</h2>
      <WingPreview shape={sv.wing} color={sv.color} />
      <div className={styles.wingGrid}>{Object.entries(WINGS).map(([id, w]) => <button key={id} disabled={!sv.wings[id]} className={sv.wing === id ? styles.picked : ''} onClick={() => { g.setWings(id); force(x => x + 1) }}><span>{sv.wings[id] ? w.icon : '❓'}</span>{sv.wings[id] ? w.name : 'Not found yet'}<small>{sv.wings[id] ? w.desc : 'Hidden somewhere in the sky…'}</small></button>)}</div>
      <div className={styles.row}>{Object.entries(COLORS).map(([id, c]) => <button key={id} title={c.name} className={`${styles.btn} ${sv.color === id ? styles.picked : ''}`} disabled={!sv.colors[id]} onClick={() => { g.setColor(id); force(x => x + 1) }}><span className={styles.swatch} style={{ background: c.hex === 'rainbow' ? 'conic-gradient(red, orange, yellow, lime, cyan, blue, violet, red)' : c.hex }} /></button>)}</div>
      <p className={styles.small}>Find new wings hidden around the sky. Grandma Nimbus can dye them new colours for feathers.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Looking good!</button>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>{POWERS[modal.power].name}</h2><p>{POWERS[modal.power].desc}</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Got it!</button>
    </div></div>}
    {modal?.wings && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{WINGS[modal.wings].icon}</div><h2>New wings: {WINGS[modal.wings].name}!</h2>
      <WingPreview shape={modal.wings} color={sv?.color || 'white'} />
      <p>{WINGS[modal.wings].desc}</p>
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => { g.setWings(modal.wings); setModal(null) }}>Put them on!</button><button className={styles.btn} onClick={() => setModal(null)}>Maybe later</button></div>
      <p className={styles.small}>Press <b>V</b> anytime to swap wings.</p>
    </div></div>}
    {modal?.shop && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>☁️ Grandma Nimbus's Cloud Cart</h2>
      <p>"{modal.shop}"</p>
      <p className={styles.small}>You have <b>🪶 {sv.feathers} feathers</b></p>
      {Object.entries(COLORS).filter(([, c]) => c.cost > 0).map(([id, c]) => { const cost = devPrice(c.cost); return <div key={id} className={styles.shopRow}><div><span className={styles.swatch} style={{ background: c.hex === 'rainbow' ? 'conic-gradient(red, orange, yellow, lime, cyan, blue, violet, red)' : c.hex, verticalAlign: 'middle', marginRight: 8 }} /><b>{c.name} wing dye</b></div><button className={styles.btn} disabled={sv.colors[id] || sv.feathers < cost} onClick={() => { if (g.buyColor(id)) { SFX.unlock(); force(x => x + 1) } }}>{sv.colors[id] ? 'Got it ✔' : `🪶 ${cost}`}</button></div> })}
      {UPGRADES.map(u => { const n = sv.upgrades[u.id] || 0, cost = devPrice(u.feathers); return <div key={u.id} className={styles.shopRow}><div><b>{u.icon} {u.name}</b> <small>({n}/{u.max})</small><br /><small>{u.desc}</small></div><button className={styles.btn} disabled={n >= u.max || sv.feathers < cost} onClick={() => { if (g.buyUpgrade(u)) { SFX.unlock(); force(x => x + 1) } }}>{n >= u.max ? 'Done ✔' : `🪶 ${cost}`}</button></div> })}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Thanks, Grandma!</button>
    </div></div>}
    {modal === 'rest' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🎐</div><h2>Rested</h2><p>Your hearts are full and your game is saved.</p>
      {CHIME_ROOMS.some(id => id !== g.S.roomId && sv.lit[id]) && <><p className={styles.small}>Or ride the wind to another chime you've rung:</p>
        <div className={styles.row}>{CHIME_ROOMS.filter(id => id !== g.S.roomId && sv.lit[id]).map(id => <button key={id} className={styles.btn} onClick={() => { g.warp(id); setModal(null) }}>🎐 {ROOMS[id].name}</button>)}</div></>}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Stay here</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>💫</div><h2>Zephyr got blown away!</h2><p>The wind carries you back to the last chime you rang. You keep all your feathers.</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Try again</button>
    </div></div>}
    {modal === 'flurry' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>❄️🪽</div><h2>Flurry joins you!</h2>
      <p>"Zephyr! You found me! When the mountain cracked, these roots shot up out of it like ROCKETS. I grabbed on to see where they were going… and they went all the way up to the SKY!"</p>
      <p>"Something down at the bottom of the crack is pushing them. Something BIG. Let's find out what. Together!"</p>
      <p className={styles.small}>Flurry floats along and throws ice shards at anything that gets close.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Let's go, Flurry!</button>
    </div></div>}
    {modal === 'part1' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🏴‍☠️🐉</div><h2>Part 1 complete!</h2>
      <p>Captain Cumulus drops his cutlass and sits down on a barrel with a big sigh. "Alright, alright, ye win, wind-kid. But we weren't STEALIN' those islands. We were SAVIN' 'em!"</p>
      <p>"Them roots grab an island and pull it DOWN, into the dark. So we tow 'em away before the roots can get 'em. Every day there's more roots… and every day they're BIGGER." He points his hook down through the clouds. "Down there, at the bottom of it all, somethin' is wakin' up. Somethin' with a grudge."</p>
      <p>He hands Zephyr a dusty old chest. "Found these on a sky-dragon's island, long ago. Reckon ye'll need 'em more than me." Inside: a pair of <b>Dragon Wings</b>!</p>
      <p className={styles.small}>Part 2 starts now: fly off the far end of the ship, into the storm. A wind whale, a baby thunderbird, tornado spin, the Smog Serpent and the Storm Giant are waiting!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Into the storm!</button>
    </div></div>}
    {modal === 'whale' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐋🏝️</div><h2>The wind whale is free!</h2>
      <p>The giant whale gives a happy, rumbly <b>WHOOOOOM</b> and scoops you up onto the little island on its back. It even has a tree!</p>
      <p>It's slow and BIG, but no wind in the whole sky can push it around. And when you press <b>X</b>, it blows a BIG gust out of its blowhole!</p>
      <p className={styles.small}>Press <b>F</b> to hop on or off. On the whale: <b>← →</b> to swim, <b>↑ / jump</b> to go up, <b>↓</b> to go down.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Let's ride!</button>
    </div></div>}
    {modal === 'cog' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>⚙️🦋</div><h2>Cog and Flicker join you!</h2>
      <p>"ZEPHYR! You got through the smog! Flicker and I built balloons to come up and see where these roots go. Flurry said they came all the way from the crack!"</p>
      <p>Flicker buzzes around your head. "We think there's something at the BOTTOM of them. Something that wants the light. Same as before… only bigger."</p>
      <p className={styles.small}>Cog throws bombs and Flicker zaps anything that gets close.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>The more the merrier!</button>
    </div></div>}
    {modal === 'fen' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐸🪲</div><h2>Fen and Thistle join you!</h2>
      <p>"A kid with WINGS! Thistle, look! I told you we'd find someone up here." Fen grins. "We climbed the roots. ALL of them. It took FOREVER."</p>
      <p>Thistle puts down his sword and looks back down the roots. "These roots feel like Gnarlroot's. But bigger. MUCH bigger. I don't like it."</p>
      <p className={styles.small}>Fen lashes enemies with his tongue and Thistle flies above you, throwing seeds.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Team Deep!</button>
    </div></div>}
    {modal === 'part2' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>⛈️👑</div><h2>Part 2 complete!</h2>
      <p>The Storm Giant falls to one knee, and the dark clouds around him turn soft and white. "Little wind-kid… I was not angry at YOU. Those roots have been tickling my feet for a hundred days. It made me SO grumpy."</p>
      <p>He reaches down and gently pulls one of the roots up out of the clouds. It keeps going down, and down, and down. "These roots go all the way to the bottom of the crack. And at the bottom, someone is pulling them. Someone who calls himself… <b>Gnarlroot's big brother</b>."</p>
      <p>Thistle gasps. Fen grabs his arm. The giant looks at all of you. "To beat him, you will need more than wings, little one. You will need to become the <b>sky itself</b>."</p>
      <p className={styles.small}>Part 3 starts now: the smoke wall on the right is gone. Fly through it, and follow the roots all the way DOWN.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Down the roots!</button>
    </div></div>}
    {modal === 'farewell' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🪽💗🪽</div><h2>Your family came to see you off</h2>
      <p>Mom hugs you so tight your wings squish. "Down there? ALL the way down? …Okay. But you take your friends, and you come home for dinner."</p>
      <p>Grandma Nimbus tucks a feather behind your ear. "Wind-kids are braver than anyone, dear. And remember: the sky isn't just around you. It's IN you."</p>
      <p>Breeze crosses her arms. "I'm only saying this once. …Be careful, okay? Who else am I gonna beat at racing?"</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>I'll be back!</button>
    </div></div>}
    {modal === 'spirit' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>✨🪽✨</div><h2>Zephyr becomes the sky</h2>
      <p>The roots pull tighter. It's dark. So dark. Zephyr can't move his wings at all.</p>
      <p>Then he hears voices. Flurry: <i>"Zephyr! You're not just a kid with wings!"</i> Thistle: <i>"Don't let them win!"</i> And from far, far away, up in the sky… Mom: <i>"You were born in the sky, sweetie. The sky is IN you."</i></p>
      <p>Zephyr remembers what the Storm Giant said. <b>Become the sky itself.</b> He takes a deep, deep breath… and the wind rushes INTO him. He starts to GLOW.</p>
      <p><b>Zephyr is a SKY SPIRIT!</b> Made of wind and light. He can fly anywhere, and his wind is strong enough to break the dark roots.</p>
      <p className={styles.small}>Press <b>G</b> to become a Sky Spirit anytime. Watch the glow meter under the ✨: when it runs out you turn back, and it fills up again.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>✨ WHOOSH! ✨</button>
    </div></div>}
    {modal === 'part3' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌱🏆</div><h2>THE END</h2>
      <p>Gnarlroot's big brother gives one last enormous GROAN… and then he starts to shrink. And shrink. And SHRINK. Until he's just a grumpy little sapling, no bigger than Zephyr's hand.</p>
      <p>"I just wanted to see the sky," he mumbles. "It's dark down here. All the time. Gnarlroot always said the light was nice…" Thistle kneels down next to him. "It IS nice. You could've just asked."</p>
      <p>Zephyr scoops him up. "Then come UP. There's lots of sky. Enough for everybody."</p>
      <p>All across the sky, the giant roots let go. The floating islands drift back up into the sunshine, and Captain Cumulus's pirates cheer from their ship. Back at the nest, Grandma Nimbus plants the little sapling in a pot, right where the sun shines most. They name him <b>Little Gnarl</b>.</p>
      <p>And that night, everybody comes over for dinner: Mom, Grandma, Breeze, Flurry, Cog and Flicker, Fen and Thistle… and a very big, very happy wind whale, floating just outside the window.</p>
      <p className={styles.small}>🏆 You finished SKYDEEP! Keep exploring to find every feather, every pair of wings and every wind chime.</p>
      <button className={styles.bigBtn} onClick={() => { g.goHome(); setModal(null) }}>Fly home!</button>
    </div></div>}
  </div>
}
