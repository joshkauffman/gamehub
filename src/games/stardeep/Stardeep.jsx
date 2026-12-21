// ── Stardeep ──────────────────────────────────────────────────────────
// Game 6 of the Deep series, designed by a kid: Flash, the littlest star,
// falls into a volcano chasing the Greedy Collector, a dragon who stole every
// star in the sky. Put the stars back, one by one.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Stardeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, POWERS, COLORS, UPGRADES, SAVE_KEY, LANTERN_ROOMS, STAR_IDS, CAGE_IDS, skyCount, newSave, createStardeep } from './game.js'
import { draw, drawFlash } from './draw.js'
import { earn } from '../../hub/coins.js'
import { devPrice, UNLOCK_ALL } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.room && ROOMS[s.room] ? s : null } catch { return null } }

let actx = null
function beep(f, d = 0.1, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no audio */ }
}
const chime = (fs, gap = 0.07, type = 'triangle') => fs.forEach((f, i) => beep(f, 0.25, type, 0.05, 0, i * gap))
const SFX = {
  jump: () => beep(380, 0.12, 'sine', 0.05, 320), hop: () => chime([880, 1320], 0.04, 'sine'), shot: () => beep(1200, 0.08, 'triangle', 0.03, 400), bigShot: () => chime([660, 990, 1320], 0.04, 'triangle'),
  charged: () => beep(1600, 0.12, 'sine', 0.05), dash: () => { beep(400, 0.25, 'sawtooth', 0.03, 900); beep(1800, 0.2, 'sine', 0.02, -800) }, flash: () => { chime([1047, 1319, 1568, 2093], 0.03, 'sine'); beep(200, 0.5, 'sine', 0.04, 1200) },
  hit: () => beep(260, 0.08, 'square', 0.05, -90), pop: () => chime([700, 1000], 0.05), hurt: () => beep(170, 0.25, 'sawtooth', 0.07, -70), die: () => beep(320, 0.8, 'sawtooth', 0.06, -260),
  gem: () => beep(1800 + Math.random() * 400, 0.08, 'sine', 0.035), star: () => chime([1319, 1568, 2093, 2637], 0.06, 'sine'), lantern: () => chime([784, 988, 1175, 1568], 0.09, 'sine'), unlock: () => chime([523, 659, 784, 1047, 1319], 0.09),
  talk: () => chime([500, 620], 0.06, 'sine'), meow: () => { beep(700, 0.18, 'sine', 0.04, 300); beep(900, 0.2, 'sine', 0.03, -400, 0.15) }, free: () => chime([1047, 1319, 1568, 2093, 2637], 0.06, 'sine'),
  clank: () => beep(900, 0.08, 'square', 0.03, -300), crash: () => { beep(120, 0.3, 'sawtooth', 0.07, -60); beep(400, 0.15, 'square', 0.03, -200) }, door: () => chime([392, 523, 659, 784], 0.1, 'triangle'),
  sizzle: () => beep(2000, 0.2, 'sawtooth', 0.02, -1500), blub: () => beep(200, 0.15, 'sine', 0.05, 300), swish: () => beep(600, 0.12, 'sawtooth', 0.03, -400), fire: () => beep(150, 0.12, 'sawtooth', 0.03, 60),
  throw: () => beep(300, 0.1, 'triangle', 0.04, -150), boom: () => { beep(60, 0.6, 'sawtooth', 0.09, -30); beep(200, 0.3, 'square', 0.05, -150) }, roar: () => { beep(70, 0.9, 'sawtooth', 0.08, -20); beep(140, 0.6, 'square', 0.03, -40) },
  bite: () => beep(300, 0.1, 'square', 0.05, -150), howl: () => { beep(400, 0.7, 'sine', 0.05, 300); beep(600, 0.5, 'triangle', 0.02, 200, 0.2) }, unwolf: () => beep(800, 0.2, 'sine', 0.03, -400),
  zap: () => beep(1700, 0.06, 'triangle', 0.02, 500), swipe: () => { beep(160, 0.25, 'sawtooth', 0.07, -80); beep(90, 0.3, 'square', 0.04) }, wing: () => beep(220, 0.12, 'triangle', 0.03, 120),
  blink: () => { beep(2400, 0.08, 'sine', 0.04, -1800); beep(600, 0.1, 'sine', 0.03, 1800, 0.05) }, god: () => { chime([523, 659, 784, 1047, 1319, 1568, 2093], 0.06, 'sine'); beep(130, 1.2, 'sawtooth', 0.04, 260) },
  gulp: () => beep(500, 0.15, 'sine', 0.06, -380), spit: () => { beep(200, 0.12, 'square', 0.05, 500); beep(900, 0.1, 'sine', 0.03, -300) }, caw: () => { beep(700, 0.18, 'sawtooth', 0.04, -300); beep(500, 0.15, 'square', 0.02, -200, 0.12) }, chomp: () => { beep(180, 0.08, 'square', 0.05, -60); beep(140, 0.08, 'square', 0.04, -40, 0.1) },
  tweet: () => chime([1800, 2200, 2000], 0.05, 'sine'), boot: () => { chime([330, 440, 660, 880], 0.08, 'square'); beep(1200, 0.3, 'sine', 0.02, 600, 0.35) }, whoosh: () => beep(300, 0.5, 'sawtooth', 0.03, 500), bossDown: () => chime([523, 659, 784, 1047, 1319, 1568], 0.11),
}

export default function Stardeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  const n = save ? skyCount(save) : 0
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.kicker}>The Deep · Game 6</div>
    <div className={styles.mole}>⭐🌋</div>
    <h1 className={styles.logo}>STARDEEP</h1>
    <p className={styles.blurb}>One night, a huge, greedy dragon called <b>the Collector</b> flew up into the sky and stuffed EVERY star into his sack. The littlest star, <b>Flash</b>, grabbed on… and fell all the way down into a volcano. Now the sky is dark. Throw star shots, dash like a shooting star, rescue your star friends, and put the stars back in the sky, one by one.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · ⭐ {n}/{STAR_IDS.length} · 💎 {save.gems})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <Controls />
    <p className={styles.small}>All 3 parts are here: the moon kitten, the Star Wolf, Bear, Whale and Dragon, Rivet the robot, the STAR GOD, the raven constellations, the BLACK HOLE, all your old friends from the Deep… and the Greedy Collector himself.</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep</Link>
  </div></div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump · <b>jump again in the air</b> for a STAR HOP · <b>↓ + jump</b> drop through a ledge</span>
    <span><b>X</b> star shot (<b>HOLD</b> and let go for a BIG star, hold <b>↑</b> to aim up) · <b>C</b> shooting-star dash · <b>F</b> super flash</span>
    <span><b>V</b> next star animal (or <b>1-6</b>) · <b>Q</b> star blink · <b>G</b> STAR GOD (when the gold meter is full)</span>
    <span><b>↑</b> talk / lantern / shop · <b>M</b> map · <b>Esc</b> pause</span>
  </div>
}
function FlashPreview({ color }) {
  const ref = useRef(null)
  useEffect(() => {
    let t = 0, raf
    const c = ref.current, g = c.getContext('2d'); c.width = 160; c.height = 120
    const loop = () => { t++; g.clearRect(0, 0, 160, 120); g.save(); g.translate(80, 112); g.scale(2.2, 2.2); drawFlash(g, 0, 0, 1, t, { color: color === 'rainbow' ? 'rainbow' : COLORS[color].hex }); g.restore(); raf = requestAnimationFrame(loop) }
    loop(); return () => cancelAnimationFrame(raf)
  }, [color])
  return <canvas ref={ref} style={{ width: 160, height: 120 }} />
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
    const game = createStardeep(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') show({ big: e.name })
      else if (e.type === 'power') setModal({ power: e.id })
      else if (e.type === 'kitten') setModal('kitten')
      else if (e.type === 'shop') setModal({ shop: e.line })
      else if (e.type === 'rest') { SFX.lantern(); setModal('rest') }
      else if (e.type === 'lit') show({ big: '🏮 STAR LANTERN 🏮', small: `${e.n} of ${e.total} lanterns lit. Your game is saved here.` }, 2800)
      else if (e.type === 'star') show({ big: '⭐ A star goes home! ⭐', small: `${e.n} of ${e.total} stars are back in the sky.` }, 2200)
      else if (e.type === 'starling') show({ big: '✨ Star friend rescued! ✨', small: `It floats along with you and zaps enemies. (${e.n} of ${e.total} found)` }, 3000)
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('stardeep-' + e.kind, 20)
      else if (e.type === 'part1') { earn('stardeep-part1', 30); pending.current = 'part1' }
      else if (e.type === 'part2') { earn('stardeep-part2', 40); setTimeout(() => setModal('part2'), 2800) }
      else if (e.type === 'rivet' || e.type === 'god' || e.type === 'friends') setModal(e.type)
      else if (e.type === 'part3') { earn('stardeep-part3', 50); setTimeout(() => setModal('part3'), 4200) }
    }, { dev: UNLOCK_ALL, price: devPrice })
    gameRef.current = game; if (import.meta.env.DEV) window.__stardeep = game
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
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), dashPressed: pressed('KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'),
        flashPressed: pressed('KeyF', 'KeyI'), wolfPressed: pressed('KeyV', 'KeyO'), blinkPressed: pressed('KeyQ', 'KeyU'), godPressed: pressed('KeyG', 'KeyH'),
        formSel: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].findIndex(c => tp.has(c)) + 1, upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__stardeep === game) delete window.__stardeep }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current, sv = g?.S.save
  const swatch = (c) => ({ background: c.hex === 'rainbow' ? 'conic-gradient(red, orange, yellow, lime, cyan, blue, violet, red)' : c.hex })
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
    {modal === 'intro' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐉💰✨</div><h2>The night the stars went missing</h2>
      <p>Every night, the littlest star in the sky, <b>Flash</b>, twinkles right at the very top.</p>
      <p>But tonight, a HUGE dragon flew up through the clouds. He wore a wobbly gold crown and dragged a big lumpy sack. <i>"MINE! Mine, mine, ALL MINE!"</i> It was <b>the Greedy Collector</b>, and he scooped up EVERY star in the sky.</p>
      <p>Flash was so little he could only grab the edge of the sack… and when the dragon dove into the big volcano, Flash slipped off and fell all the way down, down, DOWN.</p>
      <p>Now the sky is dark. Somewhere in this volcano are all the stars. And only Flash can bring them home.</p>
      <button className={styles.bigBtn} onClick={close}>Let's go!</button>
    </div></div>}
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2><Controls />
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of the Volcano</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${sv.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 72 + 4, top: r.map[1] * 74 + 6 }}>{sv.visited[id] ? <>{r.name}{LANTERN_ROOMS.includes(id) && <i>{sv.lit[id] ? ' 🏮' : ' ·'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>⭐ {skyCount(sv)}/{STAR_IDS.length} stars back in the sky · ✨ {CAGE_IDS.filter(c => sv.freed[c]).length}/{CAGE_IDS.length} star friends rescued · 🏮 = lantern lit</p>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>A BIG star! {POWERS[modal.power].name}</h2><p>{POWERS[modal.power].desc}</p>
      {modal.power === 'wolf' && <p>The big star was hiding inside the Magma Golem all along. It bursts into a shape made of stars and lines of light: a <b>WOLF</b>! It's a constellation, and now Flash can BECOME it.</p>}
      <button className={styles.bigBtn} onClick={close}>Got it!</button>
    </div></div>}
    {modal === 'kitten' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐈🌙</div><h2>A moon kitten!</h2>
      <p>A tiny kitten with a glowing crescent moon on her forehead was sleeping on the warm rocks. She wakes up, blinks her big blue eyes at Flash… and purrs.</p>
      <p>She must have fallen out of the sky too, when the Collector grabbed the stars! She's coming with you.</p>
      <p className={styles.small}>The moon kitten can SMELL stars. When she looks somewhere with a ⭐ over her head, there's a hidden star close by!</p>
      <button className={styles.bigBtn} onClick={close}>Hello, kitty!</button>
    </div></div>}
    {modal?.shop && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>🦎 Sizzle's Shop</h2>
      <p>{modal.shop}</p>
      <p className={styles.small}>You have <b>💎 {sv.gems} gems</b></p>
      <div className={styles.row}><FlashPreview color={sv.color} /></div>
      <div className={styles.row}>{Object.entries(COLORS).map(([id, c]) => <button key={id} title={c.name} className={`${styles.btn} ${sv.color === id ? styles.picked : ''}`} disabled={!sv.colors[id] && sv.gems < devPrice(c.cost)} onClick={() => { if (sv.colors[id]) g.setColor(id); else if (g.buyColor(id)) SFX.unlock(); force(x => x + 1) }}><span className={styles.swatch} style={swatch(c)} /> {sv.colors[id] ? (sv.color === id ? '✔' : '') : `💎 ${devPrice(c.cost)}`}</button>)}</div>
      <p className={styles.small}>Glow colours: buy one, then tap it any time to wear it.</p>
      {UPGRADES.map(u => { const n = sv.upgrades[u.id] || 0, cost = devPrice(u.gems); return <div key={u.id} className={styles.shopRow}><div><b>{u.icon} {u.name}</b> <small>({n}/{u.max})</small><br /><small>{u.desc}</small></div><button className={styles.btn} disabled={n >= u.max || sv.gems < cost} onClick={() => { if (g.buyUpgrade(u)) { SFX.unlock(); force(x => x + 1) } }}>{n >= u.max ? 'Done ✔' : `💎 ${cost}`}</button></div> })}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Thanks, Sizzle!</button>
    </div></div>}
    {modal === 'rest' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🏮</div><h2>Rested</h2><p>Your hearts are full and your game is saved.</p>
      {LANTERN_ROOMS.some(id => id !== g.S.roomId && sv.lit[id]) && <><p className={styles.small}>Or twinkle over to another lantern you've lit:</p>
        <div className={styles.row}>{LANTERN_ROOMS.filter(id => id !== g.S.roomId && sv.lit[id]).map(id => <button key={id} className={styles.btn} onClick={() => { g.warp(id); setModal(null) }}>🏮 {ROOMS[id].name}</button>)}</div></>}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Stay here</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>💫</div><h2>Flash's light went out!</h2><p>…but stars always shine again. You're back at the last lantern you lit, and you keep all your gems.</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Try again</button>
    </div></div>}
    {modal === 'part1' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐺⭐</div><h2>Part 1 complete!</h2>
      <p>Flash and the Star Wolf stand together in the glow of the lava. Then the whole volcano RUMBLES. Rocks fall. And a voice booms up from far, far below:</p>
      <p><i>"WHO is taking back MY STARS?! They're MINE! I COLLECTED them!"</i></p>
      <p>The moon kitten's fur stands straight up. Back in Cinder Hollow, Elder Mossback shakes his head. "That's the Collector, all right. His hoard is at the very bottom of the volcano, past the lava sea and the smoke. You'll need more than one constellation to get there, little star."</p>
      <p className={styles.small}>Part 2 starts now: the gate on the right is open. Out there is the Lava Sea… and more BIG stars.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Onward!</button>
    </div></div>}
    {modal === 'rivet' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🤖⚙️</div><h2>Rivet wakes up!</h2>
      <p>The flash hits the little robot's solar panel. <i>Bzzzt… whirrr… BEEP!</i> Its screen face lights up with two square eyes and a smile.</p>
      <p>"SYSTEMS ONLINE! Hello! I am RIVET! Cog and Flicker built me in Geardeep. They sent me to find out why all the stars went out. But this volcano is SO hot my battery went flat." Rivet's antenna wiggles. "A REAL STAR! You are the best battery charger EVER!"</p>
      <p>"My sensors say the stars are all going DOWN. Down, down, down. I will come with you!"</p>
      <p className={styles.small}>Rivet rolls along behind you and fires little bolts at enemies.</p>
      <button className={styles.bigBtn} onClick={close}>Welcome, Rivet!</button>
    </div></div>}
    {modal === 'god' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌞⭐🌞</div><h2>The Star Shrine</h2>
      <p>The giant star on the shrine starts to hum. Then it speaks, in a voice like a hundred twinkles: <i>"Little star… you have been so brave. You fell all the way into the fire, and you did not go out."</i></p>
      <p><i>"Every star you saved, every friend you freed, made your light bigger. Now it is big enough."</i> The giant star pours its light into Flash, and Flash grows… and grows… and GLOWS.</p>
      <p><b>Flash can become the STAR GOD!</b></p>
      <p className={styles.small}>{POWERS.god.desc}</p>
      <button className={styles.bigBtn} onClick={close}>🌞 SHINE! 🌞</button>
    </div></div>}
    {modal === 'part2' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🧙‍♀️💨</div><h2>Part 2 complete!</h2>
      <p>The last puff of the Smoke Witch drifts away… and the thick smoke over the volcano starts to clear. Far, far above, through the crater, Flash can see a few stars twinkling again.</p>
      <p>Then Rivet's antenna starts flashing red. "BEEP! BEEP! Big signal detected! The stars are all in ONE place: under the Lava Sea, at the very bottom of the volcano. That is where the Collector keeps his hoard!"</p>
      <p>The moon kitten hisses at the dark. Something up in the shadows is watching: birds made of stars and lines, like Flash's animals… but with cold, black eyes.</p>
      <p className={styles.small}>Part 3 starts now: the smoke wall on the right is gone. Go find the Collector's hoard!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>To the hoard!</button>
    </div></div>}
    {modal === 'friends' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🪲🐸⚙️❄️🪽</div><h2>Old friends from the Deep!</h2>
      <p>Clank, hop, buzz, WHOOSH! Down the stairs come <b>Thistle</b> the beetle knight, <b>Fen</b> the frog knight, <b>Cog</b> and <b>Flicker</b>, <b>Flurry</b> the ice spirit and <b>Zephyr</b> the sky kid!</p>
      <p>Rivet waves his little arm. "BEEP! I sent a message to my makers! I said: a REAL STAR needs help!" Cog grins. "And when we heard the Collector stole the WHOLE sky… well. We've beaten a Light Machine and a fire elemental and Gnarlroot's big brother. One greedy dragon? Easy."</p>
      <p>Zephyr points at the dark crack in the floor. "Your hoard's down there, star kid. And we're coming with you."</p>
      <p className={styles.small}>All your friends follow you now and help fight!</p>
      <button className={styles.bigBtn} onClick={close}>Team Deep!</button>
    </div></div>}
    {modal === 'part3' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>✨🌌✨</div><h2>The stars are home!</h2>
      <p>The giant jar SHATTERS, and every stolen star bursts out like fireworks. They zoom up through the treasure vault, up past the Lava Sea, up through the crater… and right back into the night sky where they belong. Way up high, the sky is FULL again.</p>
      <p>But in all the sparkle, the Collector grabs one last sack, flaps his big wings, and bursts out through the side of the volcano. <i>"This isn't OVER, little star! You took my stars… so I'll find something even SHINIER. At the bottom of the SEA!"</i></p>
      <p>Rivet's antenna spins. "BEEP! The SEA? My makers built me with a submarine mode for EXACTLY this!" Cog and Flicker look at each other and grin.</p>
      <p>The moon kitten curls up on Flash's shoulder. "Mrrp." Tonight, at least, every star is shining.</p>
      <p className={styles.small}>🏆 You finished STARDEEP! The adventure continues under the sea, in Game 7… with Rivet! You can keep exploring to find every star, gem and star friend.</p>
      <button className={styles.bigBtn} onClick={() => { g.goHome(); setModal(null) }}>Look at the sky!</button>
    </div></div>}
  </div>
}
