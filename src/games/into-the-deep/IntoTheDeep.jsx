// ── Into the Deep ─────────────────────────────────────────────────────
// The LAST game of the Deep series, designed by a kid: Shade (who used to be
// Little Gnarl) and a buddy go down through every Deep world, twisted
// upside-down by Umbra, Shade's own shadow come alive.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './IntoTheDeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, POWERS, HEROES, UPGRADES, SAVE_KEY, SEEDLING_ROOMS, SEED_IDS, seedCount, newSave, createIntoTheDeep, TOBOGGAN_LINES, seedlingSpot, ROOM_PART } from './game.js'
import { createMountain, MOUNTAIN_ROOM, MOUNTAIN_NAME, OLD_PART3_ROOMS, MOUNTAIN_CHECKPOINTS } from './mountain.js'
import { createMountainView } from './mountainView.js'
import { LOOK_OPTIONS, LOOK_3D, PART_NAMES, DEFAULT_LOOKS, getLooks, saveLooks } from './looks.js'
import { draw } from './draw.js'
import { earn } from '../../hub/coins.js'
import { devPrice, UNLOCK_ALL } from '../../shared/devUnlock.js'

// Part 3 used to be 2D rooms; now it's the 3D mountain. Old saves in those rooms move into the mountain.
function migrate(s) {
  if (OLD_PART3_ROOMS[s.room]) { s.mtn = { cp: OLD_PART3_ROOMS[s.room] }; s.room = MOUNTAIN_ROOM }
  if (s.spawn && !ROOMS[s.spawn.room]) s.spawn = null
  return s
}
const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.room && (ROOMS[s.room] || s.room === MOUNTAIN_ROOM || OLD_PART3_ROOMS[s.room]) ? migrate(s) : null } catch { return null } }
// GOD MODE: localhost only. Press G (or use the pause menu). It stays on until you turn it off.
const GOD_KEY = 'intothedeep-god'
const godOn = () => UNLOCK_ALL && localStorage.getItem(GOD_KEY) === '1'
function useGod(gameRef) {
  const [god, setGod] = useState(godOn)
  const toggle = () => { if (!UNLOCK_ALL) return; const v = !godOn(); localStorage.setItem(GOD_KEY, v ? '1' : '0'); setGod(v); if (gameRef.current) gameRef.current.S.god = v; SFX[v ? 'unlock' : 'door']?.() }
  useEffect(() => { const k = (e) => { if (e.code === 'KeyG' && !e.repeat) toggle() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  return [god, toggle]
}
function GodBadge({ god }) { return god ? <div className={styles.god}>😇 GOD MODE</div> : null }
function GodButton({ god, toggle }) { return UNLOCK_ALL ? <button className={`${styles.btn} ${god ? styles.picked : ''}`} onClick={toggle}>😇 God mode: {god ? 'ON' : 'off'} (G)</button> : null }
const roomName = (id) => id === MOUNTAIN_ROOM ? MOUNTAIN_NAME : ROOMS[id]?.name

let actx = null
function beep(f, d = 0.1, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no audio */ }
}
const chime = (fs, gap = 0.07, type = 'triangle') => fs.forEach((f, i) => beep(f, 0.25, type, 0.05, 0, i * gap))
const SFX = {
  jump: () => beep(380, 0.12, 'sine', 0.05, 320), croak: () => { beep(160, 0.15, 'square', 0.05, 80); beep(240, 0.1, 'square', 0.03, -60, 0.1) }, whip: () => beep(1400, 0.1, 'sawtooth', 0.03, -1100), tongue: () => beep(700, 0.12, 'sine', 0.05, 500),
  slash: () => beep(900, 0.1, 'sawtooth', 0.03, -600), clank: () => beep(500, 0.08, 'square', 0.03, -200), tag: () => chime([523, 784, 1047], 0.04, 'sine'), grow: () => { beep(200, 0.5, 'sine', 0.05, 600); chime([660, 880, 1100], 0.08, 'sine') },
  hit: () => beep(260, 0.08, 'square', 0.05, -90), pop: () => chime([600, 900], 0.05, 'sine'), hurt: () => beep(170, 0.25, 'sawtooth', 0.07, -70), ouch: () => beep(1200, 0.1, 'square', 0.03, -500), die: () => beep(320, 0.8, 'sawtooth', 0.06, -260),
  acorn: () => beep(1100 + Math.random() * 300, 0.06, 'triangle', 0.03), seed: () => chime([784, 988, 1175, 1568], 0.06, 'sine'), seedling: () => chime([523, 659, 784, 1047], 0.09, 'sine'), unlock: () => chime([523, 659, 784, 1047, 1319], 0.09),
  talk: () => chime([500, 620], 0.06, 'sine'), splash: () => beep(800, 0.25, 'sawtooth', 0.03, -600), blub: () => beep(200, 0.15, 'sine', 0.05, 300), boo: () => { beep(200, 0.8, 'sine', 0.05, -100); beep(300, 0.6, 'triangle', 0.02, -150, 0.1) },
  door: () => chime([392, 330, 262], 0.12, 'triangle'), boom: () => { beep(60, 0.6, 'sawtooth', 0.09, -30); beep(200, 0.3, 'square', 0.05, -150) }, whoosh: () => beep(300, 0.4, 'sawtooth', 0.03, 400), rumble: () => beep(60, 0.6, 'sawtooth', 0.06, -10),
  bossDown: () => chime([523, 659, 784, 1047, 1319, 1568], 0.11),
  step: () => { beep(500, 0.25, 'sine', 0.05, -380); beep(160, 0.3, 'triangle', 0.03, -60) }, pick: () => beep(700, 0.08, 'square', 0.03, -400), dig: () => { beep(120, 0.15, 'sawtooth', 0.05, -50); beep(300, 0.08, 'square', 0.02, -150, 0.05) },
  armor: () => { beep(300, 0.2, 'sawtooth', 0.04, 500); chime([660, 990], 0.05, 'square') }, poke: () => beep(1300, 0.08, 'square', 0.04, -700), shard: () => beep(1800, 0.08, 'triangle', 0.03, -900),
  flap: () => beep(260, 0.12, 'sine', 0.04, 200), gust: () => beep(500, 0.25, 'sawtooth', 0.025, -380), wind: () => beep(180, 1.2, 'sawtooth', 0.025, 140), freeze: () => chime([1568, 1319, 1760, 2093], 0.04, 'sine'),
  cannon: () => { beep(160, 0.15, 'square', 0.05, -80); beep(700, 0.06, 'sawtooth', 0.02, -500) }, flash: () => { chime([1047, 1319, 1568, 2093], 0.03, 'sine'); beep(2400, 0.4, 'triangle', 0.03, -1800) },
  crack: () => { beep(1500, 0.06, 'square', 0.04, -900); beep(400, 0.1, 'sawtooth', 0.03, -200, 0.04) }, bomb: () => { beep(90, 0.4, 'sawtooth', 0.07, -50); beep(500, 0.15, 'square', 0.03, -400) }, gear: () => beep(240, 0.3, 'square', 0.03, -120), charge: () => beep(200, 0.5, 'sine', 0.04, 500),
}

export default function IntoTheDeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [showLooks, setShowLooks] = useState(false)
  const quit = () => { setSave(loadSave()); setScreen('title') }
  // Part 3 is first-person 3D; everything else is 2D. Falling in or out switches between them.
  if (screen === 'play') return save.room === MOUNTAIN_ROOM ? <MountainPlay key="3d" save={save} onQuit={quit} onExit={() => setSave(loadSave())} /> : <Play key="2d" save={save} onQuit={quit} onEnter3d={() => setSave(loadSave())} />
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.kicker}>The Deep · Game 8 · The last one</div>
    <div className={styles.mole}>🌿🌑</div>
    <h1 className={styles.logo}>INTO THE DEEP</h1>
    <p className={styles.blurb}>Remember Little Gnarl, the grumpy sapling in a flowerpot? All grown up now, and called <b>Shade</b>. Long ago, the Collector stole Shade's magic seed: the last seed of the very first tree, the one that grew every Deep world. And now Shade's own SHADOW, <b>Umbra</b>, has come alive, planted that seed at the very bottom of everything, and twisted every world upside-down. Go in with a buddy and tag in and out!</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({roomName(save.room)} · 🌱 {seedCount(save)}/{SEED_IDS.length} · 🌰 {save.acorns})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <button className={styles.btn} onClick={() => setShowLooks(v => !v)}>🎨 Choose the looks</button>
    {showLooks && <LooksPicker />}
    <Controls />
    <p className={styles.small}>All 5 parts are here: the Twisted Garden and Crystal Caves, the backwards Gear City, the Twisted Mountain and Sky (in 3D!), the Volcano and the burning Sea, and the finale: the Twisted Stars, Umbra, the Dark Tree, and the GNARL KING.</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep</Link>
  </div></div>
}
// ── stories shared by the 2D parts and the 3D mountain ──
function PowerStory({ id }) {
  return <>
  {id === 'grow' && <p>A seed glowing on an old stone shrine. When Shade touches it, it whispers: <i>"You came from a seed too, little one. Make things GROW."</i></p>}
  {id === 'armor' && <p>The seed on this shrine is frozen inside a ball of ice, all covered in frost-thorns. When Shade touches it, the ice cracks… and sharp green thorns sprout all over Shade's bark! <i>"Gnarlroot was all thorns and anger,"</i> it whispers. <i>"Your thorns are for keeping your friends safe."</i></p>}
  {id === 'step' && <p>This seed on the shrine is BLACK, and it glows dark purple. When Shade touches it, Shade's whole body goes cold… and melts into a shadow on the floor. Then pops back up. <i>"Umbra isn't the only one who knows how to be a shadow,"</i> it whispers.</p>}
  </>
}
function BuddyStory({ who }) {
  return <>
  {who === 'thistle' && <p>The thorn cocoon cracks open and out tumbles THISTLE, the beetle knight! "Ugh. My own SHADOW stuck me in there. It had my sword and everything!" He squints at Shade. "Wait… Little Gnarl?! You got TALL!"</p>}
  {who === 'flash' && <p>The cocoon cracks and FLASH tumbles out, glowing so bright the whole crater lights up. "Whoa. My shadow was SO grumpy. Shadows don't like light, you know." Flash looks Shade up and down. "You're the hooded stranger! From the bottom of the sea! Rivet told me all about you. You never said you were a TREE."</p>}
  {who === 'rivet' && <p>BEEP. BEEP-BOOP. The cocoon pops and RIVET stands up, rebooting. "System check… all parts present. Hello, Shade! Hello, Flash! Hello… everybody?" Rivet's screen-face shows a big smile. "Mom and Dad (that's Cog and Flicker) told me about the bottom of everything. Let's go there. I'm WATERPROOF. And now I'm fireproof too!"</p>}
  {who === 'flurry' && <p>Out of the frozen cocoon floats FLURRY, the ice spirit, shaking off black slush. "Ugh, that shadow made the snow DIRTY. Snow is supposed to be WHITE!" Flurry spins around Shade. "A tree! Up here! Hey, you smell like springtime. I like you. Let's go clean up my mountain."</p>}
  {who === 'zephyr' && <p>The cocoon pops and ZEPHYR bursts out flapping, feathers everywhere. "FINALLY! My shadow kept me wrapped up so long my wings fell asleep!" Zephyr looks at Shade, squints… and then laughs. "Little Gnarl?! I used to give you water in your flowerpot! And now you're rescuing ME!"</p>}
  {who === 'cog' && <p>Out of the cocoon rolls COG, the mole knight, blinking. "Flicker? Is that… no. You're a TREE. A friendly tree?" Shade nods. "Little Gnarl?! Ha! My shadow locked me in my own workshop and made all the gears go BACKWARDS. Let's go fix it. I'll dig, you whip."</p>}
  {who === 'fen' && <p>Out of the cocoon flops FEN, the frog knight. "Brrr. My shadow did a lot more swimming than me." He looks at Shade, then at Thistle. "Shade, huh? Cool name. Count me in!"</p>}
  </>
}
function Part3Story() {
  return <>
  <div className={styles.mole}>🌿❄️🪽</div><h2>Part 3 complete!</h2>
  <p>Zephyr flaps up high, Flurry swirls around, and wherever they go the black snow turns WHITE again. Up above, the mountain gives a great big creak… and slowly turns the right way up.</p>
  <p>Then Flurry shivers. "That's weird. I'm an ice spirit and I feel… WARM." Far below the sky, something is glowing red and blue. The volcano. And the sea next to it is… on fire?</p>
  <p>Umbra's voice drifts up on the wind: <i>"Four heroes, Shade. Four friends. Do you know what you're going to find down here? Two more shadows… and they're HOT."</i></p>
  <p className={styles.small}>Part 4 is here! Now that Shadow Zephyr is beaten, jump off his island: the wind lets you fall all the way down to the volcano.</p>
  </>
}
// ── Travel & Team: pick your buddy, and teleport to any glowing seedling (2D rooms AND the 3D mountain) ──
const PART_ICON = { 1: '🌿', 2: '⚙️', 4: '🌋' }
function TravelMenu({ save, here, onBuddy, onTravel }) {
  const buddies = Object.keys(HEROES).filter(h => h !== 'shade' && save.buddies?.[h])
  const places = [
    ...SEEDLING_ROOMS.filter(id => save.lit?.[id] && ROOM_PART[id] < 3).map(id => ({ kind: '2d', id, name: ROOMS[id].name, icon: PART_ICON[ROOM_PART[id]] })),
    ...MOUNTAIN_CHECKPOINTS.filter(c => save.lit?.['mtn-' + c.id]).map(c => ({ kind: '3d', id: c.id, name: c.name, icon: '⛰️' })),
    ...SEEDLING_ROOMS.filter(id => (save.lit?.[id] || (id === 'rim' && save.part3)) && ROOM_PART[id] >= 3).map(id => ({ kind: '2d', id, name: ROOMS[id].name, icon: PART_ICON[ROOM_PART[id]] })),
  ]
  return <>
    {buddies.length > 0 && <><p className={styles.small}>Your buddy (press <b>T</b> to tag them in):</p>
      <div className={styles.row}>{buddies.map(id => <button key={id} className={`${styles.btn} ${save.buddy === id ? styles.picked : ''}`} onClick={() => onBuddy(id)}>{HEROES[id].icon} {HEROES[id].name}</button>)}</div></>}
    {places.length > 1 && <><p className={styles.small}>Travel to a glowing seedling:</p>
      <div className={styles.travel}>{places.map(pl => { const at = pl.kind + ':' + pl.id === here; return <button key={pl.kind + pl.id} className={`${styles.btn} ${at ? styles.picked : ''}`} disabled={at} onClick={() => onTravel(pl)}>{pl.icon} {pl.name}{at ? ' (here)' : ''}</button> })}</div></>}
  </>
}
// ── 🎨 Choose the looks: pick how each part is drawn ──
function LooksPicker({ live3d }) {
  const [looks, setLooks] = useState(getLooks)
  const set = (part, v) => { const l = { ...looks, [part]: v }; setLooks(l); saveLooks(l) }
  const setAll = (v) => { const l = { ...looks }; for (const k of [1, 2, 4, 5]) l[k] = v; setLooks(l); saveLooks(l) }
  return <div className={styles.looks}>
    {[1, 2, 3, 4, 5].map(part => { const opts = part === 3 ? LOOK_3D : LOOK_OPTIONS; return <div key={part} className={styles.lookRow}>
      <b>{PART_NAMES[part]}</b>
      <div className={styles.row}>{Object.entries(opts).map(([id, o]) => <button key={id} className={`${styles.btn} ${looks[part] === id ? styles.picked : ''}`} onClick={() => set(part, id)}>{o.icon} {o.name}</button>)}</div>
    </div> })}
    <div className={styles.row}><span className={styles.small}>Set all the flat parts to:</span>{Object.entries(LOOK_OPTIONS).map(([id, o]) => <button key={id} className={styles.btn} onClick={() => setAll(id)}>{o.icon} {o.name}</button>)}<button className={styles.btn} onClick={() => { setLooks({ ...DEFAULT_LOOKS }); saveLooks({ ...DEFAULT_LOOKS }) }}>↺ The way they were made</button></div>
    {live3d && <p className={styles.small}>(The 3D change happens next time you go into the mountain.)</p>}
  </div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump · <b>in the water</b>: swim any way with the arrows · <b>↓ + jump</b> drop through a ledge</span>
    <span><b>X</b> attack (Shade's root whip grabs HOOKS) · <b>C</b> grow plants (Shade) · <b>V</b> shadow step (Shade) · <b>Q</b> thorn armor (Shade) · <b>B</b> the Gnarl King · <b>T</b> tag in your buddy</span>
    <span><b>↑</b> talk / seedling / shop · <b>M</b> map · <b>Esc</b> pause</span>
  </div>
}

function Play({ save, onQuit, onEnter3d }) {
  const canvasRef = useRef(null), gameRef = useRef(null), keys = useRef(new Set()), prev = useRef(new Set()), tapped = useRef(new Set())
  const [modal, setModal] = useState(save && !save.intro ? 'intro' : null)
  const [banner, setBanner] = useState(null)
  const [, force] = useState(0)
  const modalRef = useRef(null); modalRef.current = modal
  const pending = useRef(null)
  const close = () => { const next = pending.current; pending.current = null; setModal(next) }
  const show = (b, ms = 2400) => { setBanner(b); clearTimeout(show.t); show.t = setTimeout(() => setBanner(null), ms) }
  useEffect(() => {
    const ctx = setupCanvas(canvasRef.current, W, H)
    const game = createIntoTheDeep(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') show({ big: e.name })
      else if (e.type === 'enter3d') setTimeout(onEnter3d, 0)
      else if (e.type === 'power') setModal({ power: e.id })
      else if (e.type === 'buddy') setModal({ buddy: e.who })
      else if (e.type === 'umbra') setModal('umbra')
      else if (e.type === 'shop') setModal({ shop: e.line, keeper: e.keeper })
      else if (e.type === 'rest') { SFX.seedling(); setModal('rest') }
      else if (e.type === 'lit') show({ big: '🌿 A SEEDLING GLOWS 🌿', small: `${e.n} of ${e.total} seedlings. Your game is saved here.` }, 2800)
      else if (e.type === 'seed') show({ big: '🌱 A light seed! 🌱', small: `${e.n} of ${e.total} found. The twist loosens a little…` }, 2200)
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('intothedeep-' + e.kind, 20)
      else if (e.type === 'part1') { earn('intothedeep-part1', 30); pending.current = 'part1' }
      else if (e.type === 'starbeam') show({ big: '✨ THE TWISTED STARS ✨', small: 'The starlight carries you up, up, up… Part 5: the finale!' }, 3400)
      else if (e.type === 'kingtime') setTimeout(() => setModal('kingtime'), 900)
      else if (e.type === 'ending') { earn('intothedeep-part5', 60); setTimeout(() => setModal({ ending: 0 }), 1600) }
      else if (e.type === 'part4') { earn('intothedeep-part4', 30); pending.current = 'part4' }
      else if (e.type === 'part3') { earn('intothedeep-part3', 30); pending.current = 'part3' }
      else if (e.type === 'part2') { earn('intothedeep-part2', 30); setTimeout(() => setModal('part2'), 1800) }
    }, { dev: UNLOCK_ALL, price: devPrice })
    game.S.god = godOn(); gameRef.current = game; if (import.meta.env.DEV) window.__intothedeep = game
    if (!save.intro) { save.intro = true; game.write() }
    const down = (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); keys.current.add(e.code); if (!e.repeat) tapped.current.add(e.code)
      if (e.code === 'KeyM') setModal(m => m === 'map' ? null : m ? m : 'map')
      if (e.code === 'Escape' || e.code === 'KeyP') setModal(m => m === 'pause' || m === 'map' || m?.shop ? null : m ? m : 'pause') }
    const up = (e) => keys.current.delete(e.code)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    let t = 0
    const stop = fixedLoop(() => {
      const k = keys.current, pk = prev.current, has = (...c) => c.some(x => k.has(x)), tp = tapped.current, pressed = (...c) => c.some(x => tp.has(x) || (k.has(x) && !pk.has(x)))
      const I = { left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), up: has('ArrowUp', 'KeyW'), down: has('ArrowDown', 'KeyS'), jump: has('Space', 'KeyZ', 'KeyK'),
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), growPressed: pressed('KeyC', 'KeyL'), stepPressed: pressed('KeyV', 'KeyE'), armorPressed: pressed('KeyQ', 'KeyR'), kingPressed: pressed('KeyB'), tagPressed: pressed('KeyT', 'Tab', 'ShiftLeft', 'ShiftRight'),
        upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__intothedeep === game) delete window.__intothedeep }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [god, toggleGod] = useGod(gameRef)
  const g = gameRef.current, sv = g?.S.save
  const buddy2d = (id) => { g.setBuddy(id); force(x => x + 1) }
  // travelling into the mountain switches to 3D
  const travel2d = (pl) => { if (pl.kind === '2d') { g.warp(pl.id); setModal(null); return } sv.room = MOUNTAIN_ROOM; sv.mtn = { ...(sv.mtn || {}), cp: pl.id, fresh: false }; g.S.over = true; g.write(); setModal(null); onEnter3d() }
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
    <GodBadge god={god} />
    {modal === 'intro' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🪴➡️🌿</div><h2>The shadow that walked away</h2>
      <p>Remember Little Gnarl, the grumpy sapling who lived in a flowerpot by Zephyr's nest? Little Gnarl grew up. Tall and strong, with a hood and a root whip, and a new name: <b>Shade</b>.</p>
      <p>Shade always knew something was missing. Long ago, the Greedy Collector stole Shade's <b>magic seed</b>: the last seed of the very first tree, the tree that grew every Deep world. Shade followed the Collector for years, all the way to the bottom of the sea, to get it back.</p>
      <p>But tonight, on Gnarl's Hill, Shade's own SHADOW peeled up off the grass. It stood up. It had purple eyes. It <i>laughed</i>. <i>"I'm UMBRA. And I've got your seed now."</i> Then it dove into the crack… and every Deep world started to TWIST.</p>
      <p>Shade pulls up the hood. Time to go Into the Deep.</p>
      <button className={styles.bigBtn} onClick={close}>Let's go!</button>
    </div></div>}
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2><Controls />
      <details className={styles.lookDetails}><summary>🎨 Choose the looks</summary><LooksPicker /></details>
      <GodButton god={god} toggle={toggleGod} />
      {g && <TravelMenu save={sv} here={'2d:' + g.S.roomId} onBuddy={buddy2d} onTravel={travel2d} />}
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of the Twisted Deep</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${sv.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 72 + 4, top: r.map[1] * 74 + 6 }}>{sv.visited[id] ? <>{r.name}{SEEDLING_ROOMS.includes(id) && <i>{sv.lit[id] ? ' 🌿' : ' ·'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>🌱 {seedCount(sv)}/{SEED_IDS.length} light seeds · 🌿 = seedling glowing</p>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>{POWERS[modal.power].name}!</h2>
      <PowerStory id={modal.power} />
      <p>{POWERS[modal.power].desc}</p>
      <button className={styles.bigBtn} onClick={close}>Got it!</button>
    </div></div>}
    {modal?.buddy && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{HEROES[modal.buddy].icon}✨</div><h2>{HEROES[modal.buddy].name} is free!</h2>
      <BuddyStory who={modal.buddy} />
      <p className={styles.small}>{HEROES[modal.buddy].desc} Press <b>T</b> to tag {HEROES[modal.buddy].name} in and out. You can switch buddies at any glowing seedling.</p>
      <button className={styles.bigBtn} onClick={close}>Team up!</button>
    </div></div>}
    {modal === 'umbra' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌑👀</div><h2>Umbra!</h2>
      <p>On the far side of the pool, a dark shape is standing perfectly still. It looks exactly like Shade… but made of shadow, with glowing purple eyes.</p>
      <p><i>"Hello, ME,"</i> says Umbra. <i>"Want to play a game? I do whatever you do. Exactly. Backwards!"</i></p>
      <p className={styles.small}>Umbra copies your every move, like a mirror. You'll need BOTH plates pressed at the same time to open the shadow door…</p>
      <button className={styles.bigBtn} onClick={close}>…Creepy.</button>
    </div></div>}
    {modal?.shop && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>{{ flicker: '🔧 Flicker\'s workbench', toboggan: '🛷 Old Toboggan\'s hut', collector: '🐉 The Collector\'s Give-Back Shop' }[modal.keeper] || '🧶 Grandma Nimbus'}</h2>
      <p>{modal.shop}</p>
      <p className={styles.small}>You have <b>🌰 {sv.acorns} acorns</b></p>
      {UPGRADES.map(u => { const n = sv.upgrades[u.id] || 0, cost = devPrice(u.acorns); return <div key={u.id} className={styles.shopRow}><div><b>{u.icon} {u.name}</b> <small>({n}/{u.max})</small><br /><small>{u.desc}</small></div><button className={styles.btn} disabled={n >= u.max || sv.acorns < cost} onClick={() => { if (g.buyUpgrade(u)) { SFX.unlock(); force(x => x + 1) } }}>{n >= u.max ? 'Done ✔' : `🌰 ${cost}`}</button></div> })}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>{{ flicker: 'Thanks, Flicker!', toboggan: 'Thanks, Toboggan!', collector: 'Thanks… Collector!' }[modal.keeper] || 'Thanks, Grandma!'}</button>
    </div></div>}
    {modal === 'rest' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿</div><h2>Rested</h2><p>Your hearts are full and your game is saved.</p>
      <TravelMenu save={sv} here={'2d:' + g.S.roomId} onBuddy={buddy2d} onTravel={travel2d} />
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Stay here</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🍂</div><h2>Knocked down!</h2><p>…but roots always grow back. You're back at the last seedling, and you keep all your acorns.</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Try again</button>
    </div></div>}
    {modal === 'part1' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿🪲🐸</div><h2>Part 1 complete!</h2>
      <p>Shade, Thistle and Fen stand together at the edge of the Shadow Pool. Then the water goes very still… and in its reflection, Umbra is standing right behind them, grinning.</p>
      <p><i>"Two down. Five to go. Every hero has a shadow, Shade. And I've woken up ALL of them."</i> Then the reflection ripples, and Umbra is gone.</p>
      <p>Far away, deeper down, something goes <i>CLANK… CLANK… CLANK…</i> backwards.</p>
      <p className={styles.small}>Part 2 is here! The shadow gate on the right side of the pool is open now. Swim through it, into the Twisted Gear City.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'kingtime' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌑➡️👑</div><h2>THE GNARL KING</h2>
      <p>Umbra falls to his knees… and then the whole floor SHAKES. Behind him, the Dark Tree opens a giant purple eye in its trunk. Its roots burst out of the ground and grab Shade, squeezing tight, pulling down into the dark.</p>
      <p>And then, far up above, a light. Then another. Thistle, Fen, Cog, Flurry, Zephyr, Flash and Rivet, all glowing. Grandma Nimbus. Flicker. Old Toboggan. Even the Collector. Every friend from every world, shining down into the deep.</p>
      <p><i>"You came from a seed too, little one,"</i> says a voice. <i>"And every root in every world grew from that same first tree. They're YOUR roots."</i></p>
      <p>Shade's bark cracks… and GROWS. Bigger. And bigger. A crown of roots. Shade is the <b>GNARL KING</b>, and every root in every world listens.</p>
      <p className={styles.small}>X: ROOT WAVE along the ground · C: ROOT LAUNCH, up into the air · V: ROOT GRAB and SLAM. Only the Gnarl King's roots can crack the Dark Tree's heart!</p>
      <button className={styles.bigBtn} onClick={() => { setModal(null); gameRef.current?.startTree() }}>RISE, GNARL KING!</button>
    </div></div>}
    {typeof modal?.ending === 'number' && <div className={styles.modalWrap}><div className={styles.modal}>
      {modal.ending === 0 && <><div className={styles.mole}>🌳💥🌱</div><h2>The Dark Tree falls</h2>
        <p>The Gnarl King's roots wrap all the way around the Dark Tree's heart… and SQUEEZE. With a sound like a thousand branches snapping at once, the heart cracks open. Out pours light. So much light.</p>
        <p>And falling out of it, spinning slowly, glowing green: the magic seed. The last seed of the very first tree. Shade catches it.</p></>}
      {modal.ending === 1 && <><div className={styles.mole}>🌑🤝🌿</div><h2>Umbra</h2>
        <p>Umbra is just a little shadow again, lying on the ground. Shade kneels down next to it. "You were me, weren't you? The grumpy part. The part that wanted to keep everything for itself."</p>
        <p>The shadow nods. Then it slides over… and joins Shade's own shadow again, right where a shadow belongs. It doesn't feel heavy any more. It just feels like being whole.</p></>}
      {modal.ending === 2 && <><div className={styles.mole}>🌱🌳🌍</div><h2>A NEW BEGINNING</h2>
        <p>Shade plants the seed right there, at the very bottom of everything. A sprout pokes out. Then a stem. Then a trunk, and branches, and leaves, growing faster than anyone has ever seen anything grow…</p>
        <p>…and the tree grows a WORLD. A brand-new one, green and bright and full of places nobody has ever explored. Every Deep world untwists. And all the heroes are standing together at the edge of somewhere completely new.</p>
        <p><b>THE END</b> of the Deep. And the beginning of everything after it.</p></>}
      {modal.ending < 2 ? <button className={styles.bigBtn} onClick={() => setModal({ ending: modal.ending + 1 })}>Next ➜</button>
        : <button className={styles.bigBtn} onClick={() => { setModal(null); gameRef.current?.loadRoom('newworld') }}>Go explore the new world!</button>}
    </div></div>}
    {modal === 'part4' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿⭐🤖</div><h2>Part 4 complete!</h2>
      <p>The fire on the sea goes out with a big <i>FSSSSH</i>, and the volcano glows warm and orange again. The Collector peeks out of his cave and says, very quietly, "…thank you."</p>
      <p>Now Shade has SIX friends: Thistle, Fen, Cog, Flurry, Zephyr, Flash and Rivet. Seven! Flash counts on his star points. Seven friends.</p>
      <p>Then Flash looks UP. "Um. Guys? The stars. They're… falling. And they're BLACK." Up in the sky, dark stars are tumbling down, and everything they touch turns to shadow. Up there, the constellations are moving… and they look angry.</p>
      <p><i>"Last stop, little sprout,"</i> whispers Umbra. <i>"The stars, and then the very bottom. My tree is almost grown."</i></p>
      <p className={styles.small}>Part 5, the FINALE, is here! A beam of starlight has come down in the lagoon. Step into it…</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'part3' && <div className={styles.modalWrap}><div className={styles.modal}><Part3Story /><button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button></div></div>}
    {modal === 'part2' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿⛏️⚙️</div><h2>Part 2 complete!</h2>
      <p>The Twisted Engine coughs out one last puff of shadow smoke… and every gear in the city stops, shivers, and starts turning the RIGHT way. Flicker zooms in and gives Cog the biggest hug a moth can give.</p>
      <p>But stuck in the engine's core, there's something that wasn't there before: a long dark ROOT, cold as ice. It goes down, down, down… and at the bottom of it, far away, Shade can hear Umbra laughing.</p>
      <p><i>"Cold, isn't it? Wait till you see the MOUNTAIN. The snow is black now, Shade. And the sky is underneath."</i></p>
      <p className={styles.small}>Part 3 is here! Look for a new hole in the floor of the engine room. It goes all the way down to the Twisted Mountain.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
  </div>
}

// ── Part 3: the Twisted Mountain, in first-person 3D ──
function MountainPlay({ save, onQuit, onExit }) {
  const mountRef = useRef(null), gameRef = useRef(null), viewRef = useRef(null), timers = useRef([])
  const [modal, setModal] = useState(save.mtn?.seen3d ? null : 'intro3d')
  const [locked, setLocked] = useState(false), [msgs, setMsgs] = useState([]), [banner, setBanner] = useState(null), [hurtT, setHurtT] = useState(0)
  const [, force] = useState(0)
  const pending = useRef(null)
  const close = () => { const next = pending.current; pending.current = null; setModal(next); if (!next) viewRef.current?.lock() }
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  const addMsg = (text) => { const m = { id: Math.random(), text }; setMsgs(l => [...l.slice(-2), m]); later(() => setMsgs(l => l.filter(x => x !== m)), 6000) }
  const show = (b, ms = 2600) => { setBanner(b); later(() => setBanner(x => x === b ? null : x), ms) }
  useEffect(() => {
    const G = createMountain(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'msg') addMsg(e.text)
      else if (e.type === 'hurt') setHurtT(Date.now())
      else if (e.type === 'power') setModal({ power: e.id })
      else if (e.type === 'buddy') setModal({ buddy: e.who })
      else if (e.type === 'rest') setModal('travel')
      else if (e.type === 'shop') setModal({ shop: TOBOGGAN_LINES[(save.talked = (save.talked || 0) + 1) % TOBOGGAN_LINES.length] })
      else if (e.type === 'lit') show({ big: '🌿 A SEEDLING GLOWS 🌿', small: `${e.name}: your game is saved here.` })
      else if (e.type === 'seed') show({ big: '🌱 A light seed! 🌱', small: `${seedCount(save)} of ${SEED_IDS.length} found.` }, 2200)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('intothedeep-' + e.kind, 20)
      else if (e.type === 'die') later(() => setModal('dead'), 700)
      else if (e.type === 'part3') { earn('intothedeep-part3', 30); pending.current = 'part3' }
      else if (e.type === 'exit3d') { show({ big: 'Down, down, DOWN…', small: 'all the way to the volcano' }, 2000); later(onExit, 1400) }
    }, { dev: UNLOCK_ALL, saveKey: SAVE_KEY })
    const V = createMountainView(mountRef.current, G, { onLock: setLocked, pixel: getLooks()[3] === 'smooth' ? 1 : 2 })
    G.S.god = godOn(); gameRef.current = G; viewRef.current = V; if (import.meta.env.DEV) window.__mountain = G
    const hud = setInterval(() => force(x => x + 1), 100)
    return () => { clearInterval(hud); timers.current.forEach(clearTimeout); V.destroy(); G.write(); if (window.__mountain === G) delete window.__mountain }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [god, toggleGod] = useGod(gameRef)
  const paused = !!modal || !locked
  useEffect(() => { viewRef.current?.setPaused(paused); if (gameRef.current) gameRef.current.S.paused = paused }, [paused])
  useEffect(() => { const k = (e) => { if (e.code === 'Escape' && (modal === 'pause' || modal === 'travel')) close(); else if (e.code === 'KeyP' && !modal) setModal('pause'); else if (e.code === 'KeyM' && !modal) setModal('travel'); else if (e.code === 'KeyM' && modal === 'travel') close() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  const buddy3d = (id) => { gameRef.current.setBuddy(id); force(x => x + 1) }
  const travel3d = (pl) => {
    const G3 = gameRef.current
    if (pl.kind === '3d') { G3.travel(pl.id); close(); return }
    // back out into a 2D room
    save.room = pl.id; save.spawn = { room: pl.id, ...seedlingSpot(pl.id) }; G3.S.over = true; G3.write(); setModal(null); onExit()
  }
  const G = gameRef.current, p = G?.S.p, sv = save, b = G?.S.boss
  return <div className={styles.play}>
    <div ref={mountRef} className={styles.mount3d} />
    <GodBadge god={god} />
    {p && <div className={styles.hud3d}>
      <div className={styles.hearts}>{Array.from({ length: G.maxHp() }, (_, i) => <span key={i} style={{ opacity: i < p.hp ? 1 : 0.25 }}>❤️</span>)}</div>
      <div>🌰 {sv.acorns || 0} · 🌱 {seedCount(sv)}/{SEED_IDS.length}</div>
      <div className={styles.slots}>
        <span className={styles.slotOn}>X {HEROES[p.who].icon}</span>
        <span className={p.who === 'flurry' || sv.powers.grow ? '' : styles.slotOff}>C {p.who === 'flurry' ? '🧊' : '🌱'}</span>
        <span className={sv.powers.step ? '' : styles.slotOff}>V 🌑</span>
        <span className={`${sv.powers.armor ? '' : styles.slotOff} ${p.armor > 0 ? styles.slotOn : ''}`}>Q 🌵</span>
        <span className={sv.buddy ? '' : styles.slotOff}>T {sv.buddy ? HEROES[p.who === 'shade' ? sv.buddy : 'shade'].icon : '?'}</span>
      </div>
      <div className={styles.small}>Team: 🌿 Shade{sv.buddy ? ` + ${HEROES[sv.buddy].icon} ${HEROES[sv.buddy].name}` : ''}</div>
    </div>}
    {p && !b && <div className={styles.goal}>{mountainGoal(sv)}</div>}
    {b && <div className={styles.bossBar}><b>{b.name}</b><div><i style={{ width: `${Math.max(0, b.hp / b.max) * 100}%`, background: b.dizzy > 0 ? '#ffe066' : '#c86aff' }} /></div></div>}
    {!paused && <div className={styles.cross}>+</div>}
    <div key={hurtT} className={styles.hurt3d} />
    {p?.ghost > 0 && <div className={styles.ghost3d} />}
    {p?.armor > 0 && <div className={styles.armor3d} />}
    <div className={styles.msgs3d}>{msgs.map(m => <div key={m.id}>{m.text}</div>)}</div>
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    {!modal && !locked && <div className={styles.modalWrap} onClick={() => viewRef.current?.lock()}><div className={styles.modal}>
      <h2>⛰️ {MOUNTAIN_NAME}</h2><p>Click to look around with the mouse.</p><Controls3d />
      <div className={styles.row}><button className={styles.bigBtn} onClick={(e) => { e.stopPropagation(); viewRef.current?.lock() }}>Play</button><button className={styles.btn} onClick={(e) => { e.stopPropagation(); G?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'intro3d' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿⛰️</div><h2>Whoa… everything is 3D!</h2>
      <p>Shade falls out of the bottom of the Twisted Engine, down and down… and lands in deep black snow. When Shade stands up, the world doesn't look flat any more. It goes on and on in every direction: a whole mountain, upside-down mountains hanging from the sky, black snow falling everywhere.</p>
      <p>Somewhere up ahead are Shadow Flurry and Shadow Zephyr. And beyond the edge of the mountain… the sky.</p>
      <Controls3d />
      <button className={styles.bigBtn} onClick={() => { save.mtn = { ...save.mtn, seen3d: true }; G?.write(); close() }}>Let's go!</button>
    </div></div>}
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2><Controls3d />
      <details className={styles.lookDetails}><summary>🎨 Choose the looks</summary><LooksPicker live3d /></details>
      <GodButton god={god} toggle={toggleGod} />
      <TravelMenu save={sv} here={'3d:' + sv.mtn?.cp} onBuddy={buddy3d} onTravel={travel3d} />
      <div className={styles.row}><button className={styles.bigBtn} onClick={close}>Resume</button><button className={styles.btn} onClick={() => { G?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>{POWERS[modal.power].name}!</h2><PowerStory id={modal.power} /><p>{POWERS[modal.power].desc}</p>
      <button className={styles.bigBtn} onClick={close}>Got it!</button>
    </div></div>}
    {modal?.buddy && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{HEROES[modal.buddy].icon}✨</div><h2>{HEROES[modal.buddy].name} is free!</h2><BuddyStory who={modal.buddy} />
      <p className={styles.small}>{HEROES[modal.buddy].desc} Press <b>T</b> to tag {HEROES[modal.buddy].name} in and out. (Press M any time to pick a different buddy, or to travel.)</p>
      <button className={styles.bigBtn} onClick={close}>Team up!</button>
    </div></div>}
    {modal?.shop && G && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>🛷 Old Toboggan's hut</h2><p>{modal.shop}</p><p className={styles.small}>You have <b>🌰 {sv.acorns || 0} acorns</b></p>
      {UPGRADES.map(u => { const n = sv.upgrades[u.id] || 0, cost = devPrice(u.acorns); return <div key={u.id} className={styles.shopRow}><div><b>{u.icon} {u.name}</b> <small>({n}/{u.max})</small><br /><small>{u.desc}</small></div><button className={styles.btn} disabled={n >= u.max || (sv.acorns || 0) < cost} onClick={() => { if (G.buyUpgrade(u, devPrice)) { SFX.unlock(); force(x => x + 1) } }}>{n >= u.max ? 'Done ✔' : `🌰 ${cost}`}</button></div> })}
      <button className={styles.bigBtn} onClick={close}>Thanks, Toboggan!</button>
    </div></div>}
    {modal === 'travel' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿</div><h2>Travel &amp; Team</h2><p className={styles.small}>Rest at a glowing seedling (E) to fill your hearts and save. Press M anywhere to open this menu.</p>
      <TravelMenu save={sv} here={'3d:' + sv.mtn?.cp} onBuddy={buddy3d} onTravel={travel3d} />
      <button className={styles.bigBtn} onClick={close}>Stay here</button>
    </div></div>}
    {modal === 'dead' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🍂</div><h2>Knocked down!</h2><p>…but roots always grow back. You're back at the last glowing seedling, and you keep all your acorns.</p>
      <button className={styles.bigBtn} onClick={() => { G.respawn(); close() }}>Try again</button>
    </div></div>}
    {modal === 'part3' && <div className={styles.modalWrap}><div className={styles.modal}><Part3Story /><button className={styles.bigBtn} onClick={close}>Keep exploring</button></div></div>}
  </div>
}
// what to do next in the mountain
function mountainGoal(sv) {
  if (!sv.powers?.armor) return '⭐ Goal: find the Frozen Thorn Shrine. Go NORTH, up the hill past the village.'
  if (!sv.bosses?.sflurry) return '⭐ Goal: go through the frozen-thorn canyon behind the shrine (Q for Thorn Armor!) and beat Shadow Flurry.'
  if (!sv.bosses?.szephyr) return '⭐ Goal: go past Shadow Flurry\'s gate to the edge of the world, jump off, and find Shadow Zephyr in the sky.'
  if (!sv.part3) return '⭐ Goal: free Zephyr from the thorn cocoon in the middle of the big island!'
  return '⭐ Part 3 done! JUMP OFF any island and fall all the way down to the VOLCANO for Part 4. (Or press M and travel there.)'
}
function Controls3d() {
  return <div className={styles.controls}>
    <span><b>W A S D</b> walk · <b>mouse</b> look around (or <b>← →</b> to turn) · <b>Space</b> jump</span>
    <span><b>X</b> or <b>click</b> attack · <b>C</b> grow (Shade) / ice bridge (Flurry) · <b>V</b> shadow step · <b>Q</b> thorn armor · <b>T</b> tag your buddy</span>
    <span><b>E</b> talk / rest at a seedling · <b>M</b> travel &amp; pick your buddy · <b>P</b> pause</span>
  </div>
}
