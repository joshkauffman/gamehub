// ── Into the Deep ─────────────────────────────────────────────────────
// The LAST game of the Deep series, designed by a kid: Shade (who used to be
// Little Gnarl) and a buddy go down through every Deep world, twisted
// upside-down by Umbra, Shade's own shadow come alive.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './IntoTheDeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, POWERS, HEROES, UPGRADES, SAVE_KEY, SEEDLING_ROOMS, SEED_IDS, seedCount, newSave, createIntoTheDeep } from './game.js'
import { draw } from './draw.js'
import { earn } from '../../hub/coins.js'
import { devPrice, UNLOCK_ALL } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.room && ROOMS[s.room] ? s : null } catch { return null } }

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
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.kicker}>The Deep · Game 8 · The last one</div>
    <div className={styles.mole}>🌿🌑</div>
    <h1 className={styles.logo}>INTO THE DEEP</h1>
    <p className={styles.blurb}>Remember Little Gnarl, the grumpy sapling in a flowerpot? All grown up now, and called <b>Shade</b>. Long ago, the Collector stole Shade's magic seed: the last seed of the very first tree, the one that grew every Deep world. And now Shade's own SHADOW, <b>Umbra</b>, has come alive, planted that seed at the very bottom of everything, and twisted every world upside-down. Go in with a buddy and tag in and out!</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · 🌱 {seedCount(save)}/{SEED_IDS.length} · 🌰 {save.acorns})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <Controls />
    <p className={styles.small}>Parts 1 to 4 of 5 are here: the Twisted Garden and Crystal Caves (Shadow Thistle, Umbra, Shadow Fen), the Twisted Gear City (Shadow Step, Shadow Cog, the Twisted Engine), the Twisted Mountain and Sky (Thorn Armor, Shadow Flurry, Shadow Zephyr), and the Twisted Volcano and Sea (Shadow Flash, Shadow Rivet). Part 5 (the Twisted Stars, and the very bottom of everything) is coming!</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep</Link>
  </div></div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump · <b>in the water</b>: swim any way with the arrows · <b>↓ + jump</b> drop through a ledge</span>
    <span><b>X</b> attack (Shade's root whip grabs HOOKS) · <b>C</b> grow plants (Shade) · <b>V</b> shadow step (Shade) · <b>Q</b> thorn armor (Shade) · <b>T</b> tag in your buddy</span>
    <span><b>↑</b> talk / seedling / shop · <b>M</b> map · <b>Esc</b> pause</span>
  </div>
}

function Play({ save, onQuit }) {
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
      else if (e.type === 'part4') { earn('intothedeep-part4', 30); pending.current = 'part4' }
      else if (e.type === 'part3') { earn('intothedeep-part3', 30); pending.current = 'part3' }
      else if (e.type === 'part2') { earn('intothedeep-part2', 30); setTimeout(() => setModal('part2'), 1800) }
    }, { dev: UNLOCK_ALL, price: devPrice })
    gameRef.current = game; if (import.meta.env.DEV) window.__intothedeep = game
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
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), growPressed: pressed('KeyC', 'KeyL'), stepPressed: pressed('KeyV', 'KeyE'), armorPressed: pressed('KeyQ', 'KeyR'), tagPressed: pressed('KeyT', 'Tab', 'ShiftLeft', 'ShiftRight'),
        upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__intothedeep === game) delete window.__intothedeep }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current, sv = g?.S.save
  const buddies = sv ? Object.keys(HEROES).filter(h => h !== 'shade' && sv.buddies[h]) : []
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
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
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of the Twisted Deep</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${sv.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 72 + 4, top: r.map[1] * 74 + 6 }}>{sv.visited[id] ? <>{r.name}{SEEDLING_ROOMS.includes(id) && <i>{sv.lit[id] ? ' 🌿' : ' ·'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>🌱 {seedCount(sv)}/{SEED_IDS.length} light seeds · 🌿 = seedling glowing</p>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>{POWERS[modal.power].name}!</h2>
      {modal.power === 'grow' && <p>A seed glowing on an old stone shrine. When Shade touches it, it whispers: <i>"You came from a seed too, little one. Make things GROW."</i></p>}
      {modal.power === 'armor' && <p>The seed on this shrine is frozen inside a ball of ice, all covered in frost-thorns. When Shade touches it, the ice cracks… and sharp green thorns sprout all over Shade's bark! <i>"Gnarlroot was all thorns and anger,"</i> it whispers. <i>"Your thorns are for keeping your friends safe."</i></p>}
      {modal.power === 'step' && <p>This seed on the shrine is BLACK, and it glows dark purple. When Shade touches it, Shade's whole body goes cold… and melts into a shadow on the floor. Then pops back up. <i>"Umbra isn't the only one who knows how to be a shadow,"</i> it whispers.</p>}
      <p>{POWERS[modal.power].desc}</p>
      <button className={styles.bigBtn} onClick={close}>Got it!</button>
    </div></div>}
    {modal?.buddy && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{HEROES[modal.buddy].icon}✨</div><h2>{HEROES[modal.buddy].name} is free!</h2>
      {modal.buddy === 'thistle' && <p>The thorn cocoon cracks open and out tumbles THISTLE, the beetle knight! "Ugh. My own SHADOW stuck me in there. It had my sword and everything!" He squints at Shade. "Wait… Little Gnarl?! You got TALL!"</p>}
      {modal.buddy === 'flash' && <p>The cocoon cracks and FLASH tumbles out, glowing so bright the whole crater lights up. "Whoa. My shadow was SO grumpy. Shadows don't like light, you know." Flash looks Shade up and down. "You're the hooded stranger! From the bottom of the sea! Rivet told me all about you. You never said you were a TREE."</p>}
      {modal.buddy === 'rivet' && <p>BEEP. BEEP-BOOP. The cocoon pops and RIVET stands up, rebooting. "System check… all parts present. Hello, Shade! Hello, Flash! Hello… everybody?" Rivet's screen-face shows a big smile. "Mom and Dad (that's Cog and Flicker) told me about the bottom of everything. Let's go there. I'm WATERPROOF. And now I'm fireproof too!"</p>}
      {modal.buddy === 'flurry' && <p>Out of the frozen cocoon floats FLURRY, the ice spirit, shaking off black slush. "Ugh, that shadow made the snow DIRTY. Snow is supposed to be WHITE!" Flurry spins around Shade. "A tree! Up here! Hey, you smell like springtime. I like you. Let's go clean up my mountain."</p>}
      {modal.buddy === 'zephyr' && <p>The cocoon pops and ZEPHYR bursts out flapping, feathers everywhere. "FINALLY! My shadow kept me wrapped up so long my wings fell asleep!" Zephyr looks at Shade, squints… and then laughs. "Little Gnarl?! I used to give you water in your flowerpot! And now you're rescuing ME!"</p>}
      {modal.buddy === 'cog' && <p>Out of the cocoon rolls COG, the mole knight, blinking. "Flicker? Is that… no. You're a TREE. A friendly tree?" Shade nods. "Little Gnarl?! Ha! My shadow locked me in my own workshop and made all the gears go BACKWARDS. Let's go fix it. I'll dig, you whip."</p>}
      {modal.buddy === 'fen' && <p>Out of the cocoon flops FEN, the frog knight. "Brrr. My shadow did a lot more swimming than me." He looks at Shade, then at Thistle. "Shade, huh? Cool name. Count me in!"</p>}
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
      {buddies.length > 0 && <><p className={styles.small}>Pick your buddy:</p>
        <div className={styles.row}>{buddies.map(id => <button key={id} className={`${styles.btn} ${sv.buddy === id ? styles.picked : ''}`} onClick={() => { g.setBuddy(id); force(x => x + 1) }}>{HEROES[id].icon} {HEROES[id].name}</button>)}</div></>}
      {SEEDLING_ROOMS.some(id => id !== g.S.roomId && sv.lit[id]) && <><p className={styles.small}>Or travel to another seedling:</p>
        <div className={styles.row}>{SEEDLING_ROOMS.filter(id => id !== g.S.roomId && sv.lit[id]).map(id => <button key={id} className={styles.btn} onClick={() => { g.warp(id); setModal(null) }}>🌿 {ROOMS[id].name}</button>)}</div></>}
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
    {modal === 'part4' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿⭐🤖</div><h2>Part 4 complete!</h2>
      <p>The fire on the sea goes out with a big <i>FSSSSH</i>, and the volcano glows warm and orange again. The Collector peeks out of his cave and says, very quietly, "…thank you."</p>
      <p>Now Shade has SIX friends: Thistle, Fen, Cog, Flurry, Zephyr, Flash and Rivet. Seven! Flash counts on his star points. Seven friends.</p>
      <p>Then Flash looks UP. "Um. Guys? The stars. They're… falling. And they're BLACK." Up in the sky, dark stars are tumbling down, and everything they touch turns to shadow. Up there, the constellations are moving… and they look angry.</p>
      <p><i>"Last stop, little sprout,"</i> whispers Umbra. <i>"The stars, and then the very bottom. My tree is almost grown."</i></p>
      <p className={styles.small}>Part 5, the FINALE, is coming: the Twisted Stars, Umbra, the dark tree… and the GNARL KING!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'part3' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌿❄️🪽</div><h2>Part 3 complete!</h2>
      <p>Zephyr flaps up high, Flurry swirls around, and wherever they go the black snow turns WHITE again. Up above, the mountain gives a great big creak… and slowly turns the right way up.</p>
      <p>Then Flurry shivers. "That's weird. I'm an ice spirit and I feel… WARM." Far below the sky, something is glowing red and blue. The volcano. And the sea next to it is… on fire?</p>
      <p>Umbra's voice drifts up on the wind: <i>"Four heroes, Shade. Four friends. Do you know what you're going to find down here? Two more shadows… and they're HOT."</i></p>
      <p className={styles.small}>Part 4 is here! Now that Shadow Zephyr is beaten, jump off his island: the wind lets you fall all the way down to the volcano.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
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
