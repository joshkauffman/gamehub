// ── Tidedeep ──────────────────────────────────────────────────────────
// Game 7 of the Deep series, designed by a kid: Rivet, the little robot Cog
// and Flicker built, dives under the sea after the Greedy Collector. A robot on
// land, a submarine in the water, with an arm cannon, a grabber arm, and MECHS.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Tidedeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, POWERS, PAINTS, UPGRADES, SAVE_KEY, BEACON_ROOMS, PEARL_IDS, NET_IDS, pearlCount, newSave, createTidedeep } from './game.js'
import { draw, drawRivet } from './draw.js'
import { earn } from '../../hub/coins.js'
import { devPrice, UNLOCK_ALL } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.room && ROOMS[s.room] ? s : null } catch { return null } }

let actx = null
function beep(f, d = 0.1, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no audio */ }
}
const chime = (fs, gap = 0.07, type = 'triangle') => fs.forEach((f, i) => beep(f, 0.25, type, 0.05, 0, i * gap))
const SFX = {
  jump: () => beep(380, 0.12, 'square', 0.04, 320), torp: () => { beep(200, 0.15, 'sine', 0.05, 300); beep(900, 0.08, 'sine', 0.02, -400) }, laser: () => beep(1400, 0.08, 'square', 0.03, -700),
  bigShot: () => { beep(150, 0.3, 'sawtooth', 0.05, 200); chime([660, 990], 0.04, 'square') }, charged: () => beep(1600, 0.12, 'sine', 0.05), toSub: () => { beep(300, 0.2, 'sine', 0.04, 300); beep(600, 0.1, 'square', 0.02, 200, 0.1) },
  toBot: () => { beep(600, 0.2, 'square', 0.03, -300) }, splash: () => beep(800, 0.25, 'sawtooth', 0.03, -600), hit: () => beep(260, 0.08, 'square', 0.05, -90), pop: () => chime([600, 900], 0.05, 'sine'),
  hurt: () => beep(170, 0.25, 'sawtooth', 0.07, -70), die: () => beep(320, 0.8, 'sawtooth', 0.06, -260), bolt: () => beep(1200 + Math.random() * 300, 0.06, 'square', 0.025), pearl: () => chime([1319, 1568, 2093, 2637], 0.06, 'sine'),
  beacon: () => chime([660, 880, 1100, 1320], 0.08, 'square'), unlock: () => chime([523, 659, 784, 1047, 1319], 0.09), talk: () => chime([500, 620], 0.06, 'sine'), free: () => chime([1047, 1319, 1568, 2093], 0.06, 'sine'),
  snip: () => beep(1800, 0.05, 'square', 0.03, -800), grab: () => beep(500, 0.12, 'square', 0.03, 500), clank: () => beep(900, 0.08, 'square', 0.04, -300), chomp: () => { beep(180, 0.1, 'square', 0.06, -60); beep(140, 0.1, 'square', 0.04, -40, 0.1) },
  mech: () => { chime([220, 330, 440, 660], 0.06, 'sawtooth'); beep(110, 0.5, 'square', 0.04, 60) }, crash: () => { beep(120, 0.3, 'sawtooth', 0.07, -60); beep(400, 0.15, 'square', 0.03, -200) },
  hiss: () => beep(1800, 0.2, 'sawtooth', 0.02, -900), pew: () => beep(900, 0.1, 'square', 0.03, -500), zap: () => beep(1700, 0.06, 'triangle', 0.02, 500), squeak: () => chime([1800, 2400, 2000], 0.04, 'sine'),
  roar: () => { beep(70, 0.9, 'sawtooth', 0.08, -20); beep(140, 0.6, 'square', 0.03, -40) }, whoosh: () => beep(300, 0.4, 'sawtooth', 0.03, 400), rumble: () => beep(60, 0.6, 'sawtooth', 0.06, -10),
  squirt: () => beep(400, 0.2, 'sawtooth', 0.04, -300), rev: () => { beep(80, 0.6, 'sawtooth', 0.06, 200) }, boom: () => { beep(60, 0.6, 'sawtooth', 0.09, -30); beep(200, 0.3, 'square', 0.05, -150) },
  bossDown: () => chime([523, 659, 784, 1047, 1319, 1568], 0.11), neigh: () => { beep(900, 0.3, 'sine', 0.04, 600); beep(1400, 0.2, 'sine', 0.02, -500, 0.15) },
  rocket: () => { beep(200, 0.2, 'sawtooth', 0.05, 400); beep(80, 0.3, 'square', 0.04, 40, 0.1) }, mega: () => { chime([262, 330, 392, 523, 659, 784, 1047], 0.06, 'square'); beep(65, 1.2, 'sawtooth', 0.06, 130) },
  shrink: () => beep(1200, 0.3, 'sine', 0.04, 1200), grow: () => beep(300, 0.4, 'sawtooth', 0.04, -200), boo: () => { beep(300, 0.6, 'sine', 0.05, -150); beep(450, 0.5, 'triangle', 0.02, -200, 0.1) }, swish: () => beep(600, 0.12, 'sawtooth', 0.03, -400),
}

export default function Tidedeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.kicker}>The Deep · Game 7</div>
    <div className={styles.mole}>🤖🌊</div>
    <h1 className={styles.logo}>TIDEDEEP</h1>
    <p className={styles.blurb}>The Greedy Collector escaped… to the bottom of the SEA, where he's stealing every pearl and shiny shell and catching baby sea creatures in nets. You're <b>Rivet</b>, the little robot Cog and Flicker built. On land you're a robot. In the water you're a <b>submarine</b>! Blast with your arm cannon, grab with your grabber arm, upgrade yourself, and build MECHS.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · 🦪 {pearlCount(save)}/{PEARL_IDS.length} · ⚙️ {save.bolts})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <Controls />
    <p className={styles.small}>All 3 parts are here: Flash, Sunny the seahorse, shrink and grow, the Giant Squid, Robo-Shark, Captain Bones, the Great Anglerfish, Finnigin the shark mutant, the SHARK, CRAB, OCTOPUS and ROBOT SUIT mechs, MEGA RIVET… and the Greedy Collector, for good this time.</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep</Link>
  </div></div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump · <b>in the water</b>: swim any way with the arrows (jump at the surface to hop out)</span>
    <span><b>X</b> arm cannon (<b>HOLD</b> and let go for a BIG shot, hold <b>↑ / ↓</b> to aim) · <b>C</b> grabber arm · <b>V</b> switch mechs</span>
    <span><b>Q</b> shrink · <b>E</b> grow · <b>F</b> ride Sunny the seahorse (jump at the surface to LEAP) · <b>G</b> MEGA RIVET</span>
    <span><b>↑</b> talk / beacon / shop · <b>M</b> map · <b>Esc</b> pause</span>
  </div>
}
function RivetPreview({ paint }) {
  const ref = useRef(null)
  useEffect(() => {
    let t = 0, raf
    const c = ref.current, g = c.getContext('2d'); c.width = 220; c.height = 120
    const loop = () => { t++; g.clearRect(0, 0, 220, 120); g.save(); g.translate(60, 112); g.scale(2, 2); drawRivet(g, 0, 0, 1, t, { paint: PAINTS[paint].hex }); g.restore(); g.save(); g.translate(160, 100); g.scale(2, 2); drawRivet(g, 0, 0, -1, t, { paint: PAINTS[paint].hex, sub: true }); g.restore(); raf = requestAnimationFrame(loop) }
    loop(); return () => cancelAnimationFrame(raf)
  }, [paint])
  return <canvas ref={ref} style={{ width: 220, height: 120 }} />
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
    const game = createTidedeep(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') show({ big: e.name })
      else if (e.type === 'power') setModal({ power: e.id })
      else if (e.type === 'flashJoins' || e.type === 'dolphin') setModal(e.type)
      else if (e.type === 'shop') setModal({ shop: e.line })
      else if (e.type === 'rest') { SFX.beacon(); setModal('rest') }
      else if (e.type === 'lit') show({ big: '🚨 BEACON ON 🚨', small: `${e.n} of ${e.total} beacons. Your game is saved here.` }, 2800)
      else if (e.type === 'pearl') show({ big: '🦪 A pearl! 🦪', small: `${e.n} of ${e.total} found. Flicker can paint you with pearls!` }, 2200)
      else if (e.type === 'net') show({ big: '🐠 Set free! 🐠', small: `${e.n} of ${e.total} baby sea creatures rescued.` }, 2600)
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('tidedeep-' + e.kind, 20)
      else if (e.type === 'part1') { earn('tidedeep-part1', 30); pending.current = 'part1' }
      else if (e.type === 'part2') { earn('tidedeep-part2', 40); pending.current = 'part2' }
      else if (e.type === 'seahorse' || e.type === 'stranger' || e.type === 'mega') setModal(e.type)
      else if (e.type === 'part3') { earn('tidedeep-part3', 50); setTimeout(() => setModal('part3'), 3600) }
    }, { dev: UNLOCK_ALL, price: devPrice })
    gameRef.current = game; if (import.meta.env.DEV) window.__tidedeep = game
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
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), grabPressed: pressed('KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'),
        mechPressed: pressed('KeyV', 'KeyO'), shrinkPressed: pressed('KeyQ', 'KeyU'), growPressed: pressed('KeyE', 'KeyI'), ridePressed: pressed('KeyF', 'KeyR'), megaPressed: pressed('KeyG', 'KeyH'), upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__tidedeep === game) delete window.__tidedeep }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current, sv = g?.S.save
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
    {modal === 'intro' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐉💰🌊</div><h2>Down to the sea</h2>
      <p>The stars are back in the sky… but the Greedy Collector got away. He flapped off with one last sack, yelling <i>"I'll find something even SHINIER… at the bottom of the SEA!"</i></p>
      <p>Now the fish are telling stories: a huge dragon in a wobbly crown, scooping up every pearl and shell on the sea floor. His robot fish are catching baby sea creatures in nets!</p>
      <p>Cog and Flicker have built a little sub base on the dock. Cog pats <b>Rivet</b> on the head. "Remember: in the water you're a SUBMARINE. On land you're a ROBOT. We built you for exactly this. Go get him!"</p>
      <button className={styles.bigBtn} onClick={close}>BEEP BOOP! Let's go!</button>
    </div></div>}
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2><Controls />
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of the Sea</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${sv.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 72 + 4, top: r.map[1] * 74 + 6 }}>{sv.visited[id] ? <>{r.name}{BEACON_ROOMS.includes(id) && <i>{sv.lit[id] ? ' 🚨' : ' ·'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>🦪 {pearlCount(sv)}/{PEARL_IDS.length} pearls · 🐠 {NET_IDS.filter(n => sv.freed[n]).length}/{NET_IDS.length} sea creatures rescued · 🚨 = beacon on</p>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>{modal.power === 'shark' ? 'The SHARK MECH!' : `New upgrade: ${POWERS[modal.power].name}!`}</h2>
      {modal.power === 'grabber' && <p>Inside the crate is a note in Flicker's handwriting: <i>"Thought you might need this! Love, Flicker. P.S. Don't grab any jellyfish."</i></p>}
      {modal.power === 'shark' && <p>Cog swims down in a little diving helmet with a toolbox, and gets to work. CLANG, BZZT, WHIRR! Robo-Shark's red eyes turn friendly blue, and there's a seat inside, just Rivet-sized. "Bad robot shark… GOOD robot shark now!"</p>}
      <p>{POWERS[modal.power].desc}</p>
      <button className={styles.bigBtn} onClick={close}>Got it!</button>
    </div></div>}
    {modal === 'flashJoins' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>⭐🤖</div><h2>Flash comes too!</h2>
      <p>"RIVET! Wait for me!" Flash, the littlest star, comes twinkling down the dock. "You helped me get ALL the stars back. Now I'm helping you!"</p>
      <p>"And it's going to be DARK down there. Stars are good at dark."</p>
      <p className={styles.small}>Flash floats along with you, lights up the deep water, and zaps enemies.</p>
      <button className={styles.bigBtn} onClick={close}>BEEP! Best friends!</button>
    </div></div>}
    {modal === 'dolphin' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐬💙</div><h2>A dolphin friend!</h2>
      <p>The dolphin the squid was holding does three happy flips and a loud <i>EEE-EEE-EEE!</i> Then it nuzzles Rivet's hull and won't stop swimming circles around him.</p>
      <p className={styles.small}>Your dolphin friend swims along and RAMS enemies!</p>
      <button className={styles.bigBtn} onClick={close}>Hello, dolphin!</button>
    </div></div>}
    {modal?.shop && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>⚙️ Cog &amp; Flicker's Sub Base</h2>
      <p>{modal.shop}</p>
      <p className={styles.small}>You have <b>⚙️ {sv.bolts} bolts</b> and <b>🦪 {g.pearlsLeft()} pearls</b></p>
      {UPGRADES.map(u => { const n = sv.upgrades[u.id] || 0, cost = devPrice(u.bolts); return <div key={u.id} className={styles.shopRow}><div><b>{u.icon} {u.name}</b> <small>({n}/{u.max})</small><br /><small>{u.desc}</small></div><button className={styles.btn} disabled={n >= u.max || sv.bolts < cost} onClick={() => { if (g.buyUpgrade(u)) { SFX.unlock(); force(x => x + 1) } }}>{n >= u.max ? 'Done ✔' : `⚙️ ${cost}`}</button></div> })}
      <div className={styles.row}><RivetPreview paint={sv.paint} /></div>
      <div className={styles.row}>{Object.entries(PAINTS).map(([id, c]) => <button key={id} title={c.name} className={`${styles.btn} ${sv.paint === id ? styles.picked : ''}`} disabled={!sv.paints[id] && g.pearlsLeft() < devPrice(c.cost)} onClick={() => { if (sv.paints[id]) g.setPaint(id); else if (g.buyPaint(id)) SFX.unlock(); force(x => x + 1) }}><span className={styles.swatch} style={{ background: c.hex }} /> {sv.paints[id] ? (sv.paint === id ? '✔' : '') : `🦪 ${devPrice(c.cost)}`}</button>)}</div>
      <p className={styles.small}>Paint jobs cost pearls. Buy one, then tap it any time to wear it.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Thanks, Cog and Flicker!</button>
    </div></div>}
    {modal === 'rest' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🚨</div><h2>Recharged</h2><p>Your hearts are full and your game is saved.</p>
      {BEACON_ROOMS.some(id => id !== g.S.roomId && sv.lit[id]) && <><p className={styles.small}>Or zoom to another beacon:</p>
        <div className={styles.row}>{BEACON_ROOMS.filter(id => id !== g.S.roomId && sv.lit[id]).map(id => <button key={id} className={styles.btn} onClick={() => { g.warp(id); setModal(null) }}>🚨 {ROOMS[id].name}</button>)}</div></>}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Stay here</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🔧</div><h2>Rivet needs a repair!</h2><p>BZZT… Cog's repair drone tows you back to the last beacon. You keep all your bolts and pearls.</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Try again</button>
    </div></div>}
    {modal === 'part1' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🦈🤖</div><h2>Part 1 complete!</h2>
      <p>Rivet zooms around the tank in his brand-new Shark Mech. Flash cheers. The dolphin does flips. Then the radio crackles, and it isn't Cog this time…</p>
      <p><i>"So. The little robot broke my robot shark. No matter! I have BIGGER toys down in the deep. Much bigger. And one of them… is HUNGRY."</i> It's the Collector! And behind his voice, something growls, like a shark… but wrong.</p>
      <p className={styles.small}>Part 2 starts now: the gate on the right is open. Past the coral wall there's a seahorse meadow, a sunken pirate ship… and something with a light in the dark.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Onward!</button>
    </div></div>}
    {modal === 'seahorse' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐴🌊</div><h2>Sunny the seahorse!</h2>
      <p>A little orange seahorse peeks out from the seagrass. <i>"Neigh? …You're not one of the Collector's robots, are you? You look NICE."</i> She does a happy twirl. <i>"I'm Sunny! I'm the best jumper in the whole sea. Want a ride?"</i></p>
      <p className={styles.small}>Press <b>F</b> in the water to ride Sunny. She swims fast, and if you JUMP at the surface she does a GIANT leap, right over walls!</p>
      <button className={styles.bigBtn} onClick={close}>Giddy-up!</button>
    </div></div>}
    {modal === 'part2' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐙⚙️</div><h2>Part 2 complete!</h2>
      <p>The little octopus is called <b>Inky</b>, and she has a LOT to say. "The anglerfish works for the Collector! He feeds it the fish that won't hand over their pearls!" Then she looks at Rivet's mechs. "Ooh. OOH. You need one with EIGHT arms. Trust me."</p>
      <p>Cog, Flicker and Inky draw on the sea floor with sticks for an hour. And then: the OCTOPUS MECH.</p>
      <p>But the dark water rumbles. Far below, something is swimming up, something with fins and teeth and the Collector's crown painted on its side. Inky goes pale. "That's… that's FINNIGIN. He used to be a normal shark."</p>
      <p className={styles.small}>Part 3 starts now: the anglerfish's gate is open. Somewhere past the giant clams is the Collector's lab…</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Let's end this!</button>
    </div></div>}
    {modal === 'stranger' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>❓🌊❓</div><h2>Someone is watching…</h2>
      <p>A figure in a dark hood floats out from behind the glass tanks. Two glowing eyes look Rivet up and down.</p>
      <p><i>"So you're the little robot who's been wrecking the Collector's plans. Good. I've been following him for a very long time."</i></p>
      <p>"Who ARE you?" asks Rivet. Flash hides behind his antenna.</p>
      <p><i>"Someone with a score to settle. Go. Beat him. We'll meet again, Rivet… sooner than you think."</i> And with a swirl of bubbles, the stranger is gone.</p>
      <p className={styles.small}>Who was that? Maybe you'll find out in Game 8…</p>
      <button className={styles.bigBtn} onClick={close}>…Whoa.</button>
    </div></div>}
    {modal === 'mega' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🦈⭐⚡</div><h2>MEGA RIVET!</h2>
      <p>Finnigin shrinks back into a normal, slightly confused shark. "Huh? Where am I? Why is everything so… small?" Then he sees Rivet. "You saved me! The Collector fed me STARS. It made me huge and grumpy. Thank you!"</p>
      <p>The stolen star power floats up in a glowing cloud… and Flash catches it. "Rivet! It's STAR power! Hold still!" Flash pours all the light into Rivet's mechs, and the shark, the crab, the octopus and the robot suit start to GLOW, and click together, piece by piece, into one HUGE robot…</p>
      <p><b>MEGA RIVET!</b></p>
      <p className={styles.small}>{POWERS.mega.desc} And Finnigin swims along with you now!</p>
      <button className={styles.bigBtn} onClick={close}>⚡ MEGA! ⚡</button>
    </div></div>}
    {modal === 'part3' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐉💧🏆</div><h2>THE END</h2>
      <p>The Collector's big golden helmet cracks open, and he just… sits down on his treasure pile and CRIES. Big, bubbly dragon tears.</p>
      <p>"I just… I like SHINY things," he sniffles. "And nobody ever came to visit me. But when I had ALL the treasure, everybody came! …Even if they were mostly yelling."</p>
      <p>Rivet rolls up next to him. "BEEP. You don't need to steal stuff to have friends. You could just… ASK people to come over." Flash nods. Inky nods. Even Finnigin nods.</p>
      <p>So the Collector gives EVERYTHING back. Every pearl goes home to its clam. Every shell, every coin, every baby sea creature. And the next day, he throws a party at Cog's Dock, and EVERYONE comes.</p>
      <p>Far away, on a rock above the waves, a figure in a dark hood watches the party… then turns, and disappears into the mist.</p>
      <p className={styles.small}>🏆 You finished TIDEDEEP! The Collector is beaten for good. But who was that stranger? Find out in Game 8! You can keep exploring to find every pearl and free every sea creature.</p>
      <button className={styles.bigBtn} onClick={() => { g.goHome(); setModal(null) }}>To the party!</button>
    </div></div>}
  </div>
}
