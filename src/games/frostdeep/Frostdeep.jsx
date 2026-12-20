// ── Frostdeep ─────────────────────────────────────────────────────────
// Game 4 of the Deep series, designed by a kid: Flurry the ice spirit
// shoots ice shards, freezes enemies, makes ice bridges, and tames snow
// creatures to ride, while a fire elemental melts the frozen lands.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Frostdeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, POWERS, CREATURES, UPGRADES, SAVE_KEY, SHRINE_ROOMS, TOBOGGAN_LINES, newSave, createFrostdeep } from './game.js'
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
  jump: () => beep(380, 0.12, 'sine', 0.05, 320), shard: () => beep(1700, 0.07, 'triangle', 0.035, 600), bigShard: () => { beep(900, 0.2, 'triangle', 0.05, 900); beep(2200, 0.15, 'sine', 0.03, -800) },
  hit: () => beep(260, 0.08, 'square', 0.05, -90), pop: () => chime([700, 1000], 0.05), hurt: () => beep(170, 0.25, 'sawtooth', 0.07, -70), die: () => beep(320, 0.8, 'sawtooth', 0.06, -260),
  flake: () => beep(1800 + Math.random() * 400, 0.08, 'sine', 0.035), light: () => chime([880, 1175, 1397, 1760], 0.06, 'sine'), unlock: () => chime([523, 659, 784, 1047, 1319], 0.09),
  charged: () => beep(1500, 0.12, 'sine', 0.05), freeze: () => { beep(2400, 0.25, 'sine', 0.04, -1400); beep(1200, 0.3, 'triangle', 0.03, 500) }, freezeShot: () => beep(1100, 0.15, 'sine', 0.04, 700),
  crack: () => { beep(2600, 0.06, 'square', 0.04, -1500); beep(140, 0.25, 'triangle', 0.06, -60) }, hiss: () => beep(4000, 0.25, 'sawtooth', 0.012, -2500), smash: () => { beep(90, 0.4, 'sawtooth', 0.08, -40); beep(2400, 0.15, 'square', 0.03, -1600) },
  bridge: () => chime([1319, 1568, 1760, 2093], 0.04, 'sine'), slide: () => beep(1400, 0.3, 'sine', 0.03, -900), storm: () => { beep(300, 0.7, 'sawtooth', 0.03, 900); beep(1800, 0.6, 'sine', 0.02, -1200) },
  fwoosh: () => beep(200, 0.3, 'sawtooth', 0.04, 300), throw: () => beep(300, 0.1, 'triangle', 0.04, -150), boom: () => { beep(60, 0.6, 'sawtooth', 0.09, -30); beep(200, 0.3, 'square', 0.05, -150) },
  roar: () => { beep(70, 0.9, 'sawtooth', 0.08, -20); beep(140, 0.6, 'square', 0.03, -40) }, howl: () => { beep(300, 0.9, 'sine', 0.06, 300); beep(600, 0.9, 'triangle', 0.02, 200, 0.1) },
  screech: () => beep(1800, 0.2, 'sawtooth', 0.03, 800), talk: () => chime([400, 300], 0.08, 'sine'), bossDown: () => chime([523, 659, 784, 1047, 1319, 1568], 0.11),
  poof: () => beep(800, 0.15, 'sine', 0.04, -500), growl: () => beep(90, 0.35, 'sawtooth', 0.06, 30), yip: () => beep(1100, 0.08, 'square', 0.03, 500), flap: () => beep(260, 0.1, 'triangle', 0.04, -100),
  swipe: () => beep(150, 0.15, 'sawtooth', 0.06, -60), tame: () => chime([659, 784, 988, 1319, 1568, 1976], 0.08, 'sine'),
  splash: () => { beep(300, 0.25, 'sine', 0.05, -200); beep(2400, 0.2, 'sawtooth', 0.01, -1800) }, breath: () => { beep(2000, 0.4, 'sawtooth', 0.015, -1200); beep(900, 0.35, 'sine', 0.03, 500) },
  echo: () => { beep(2600, 0.08, 'sine', 0.05); beep(2600, 0.08, 'sine', 0.03, 0, 0.15); beep(2600, 0.08, 'sine', 0.015, 0, 0.3) }, zap: () => beep(1800, 0.08, 'sawtooth', 0.03, -900),
}

export default function Frostdeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  const lit = save ? SHRINE_ROOMS.filter(r => save.lit[r]).length : 0
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.kicker}>The Deep · Game 4</div>
    <div className={styles.mole}>❄️🦊</div>
    <h1 className={styles.logo}>FROSTDEEP</h1>
    <p className={styles.blurb}>When Cog and his friends brought the light back to the deep, a little warmth floated all the way up to the frozen lands on top. And the warmth woke something up: a <b>fire elemental</b>, and all its fire creatures. Now the snow is melting. You're <b>Flurry</b>, a little ice spirit. Shoot ice shards, freeze enemies solid, build ice bridges, and make friends with snow creatures you can <b>ride</b>.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · ❄ {lit}/{SHRINE_ROOMS.length} · ✻ {save.flakes})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <Controls />
    <p className={styles.small}>All 3 parts! Part 2 starts under the Frozen Lake (play catch with the seal). Part 3 starts in the Crab King's palace: ride the hot air UP to the frozen mountain.</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep</Link>
  </div></div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump · <b>↓ + jump</b> drop through a ledge</span>
    <span><b>X</b> ice shard (<b>HOLD</b> and let go for a BIG one · <b>↑</b> to aim up) · <b>Q</b> freeze an enemy (then stand on it!)</span>
    <span><b>C</b> ice bridge · <b>E</b> snow storm · <b>↓</b> while running: frost slide</span>
    <span><b>R</b> ride / hop off · <b>1–9</b> pick your creature · <b>↑</b> shrine / shop · <b>M</b> map · <b>Esc</b> pause</span>
    <span>🦭 swim: <b>↑/jump</b> up, <b>↓</b> down · 🦇 hold <b>jump</b> to fly, <b>X</b> frost breath, <b>C</b> echo · 🐧 <b>↓</b> belly-slide · ⛄ <b>X</b> giant snowball · 🐆 hold <b>↑</b> on a wall to climb, <b>X</b> pounce · 🦣 walk into snowdrifts, <b>X</b> stomp</span>
  </div>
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
    const game = createFrostdeep(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') show({ big: e.name })
      else if (e.type === 'power') setTimeout(() => setModal({ power: e.id }), e.id === 'storm' ? 1600 : 0)
      else if (e.type === 'tame') setTimeout(() => setModal({ tame: e.id }), 500)
      else if (e.type === 'shop') setModal({ shop: TOBOGGAN_LINES[(save.talked++) % TOBOGGAN_LINES.length] })
      else if (e.type === 'rest') { SFX.light(); setModal('rest') }
      else if (e.type === 'lit') show({ big: '❄ SHRINE LIT ❄', small: `${e.n} of ${e.total} frost shrines glowing. Your game is saved here.` }, 2800)
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('frostdeep-' + e.kind, 20)
      else if (e.type === 'cog') setModal('cog')
      else if (e.type === 'zephyr') setModal('zephyr')
      else if (e.type === 'fen') setModal('fen')
      else if (e.type === 'heart') show({ big: '💙 THE HEART OF WINTER 💙', small: 'Your ice can hurt blue fire now!' }, 3200)
      else if (e.type === 'part3') { earn('frostdeep-part3', 60); setTimeout(() => setModal('part3'), 3000) }
      else if (e.type === 'part2') { earn('frostdeep-part2', 40); setTimeout(() => setModal('part2'), 2600) }
      else if (e.type === 'part1') { earn('frostdeep-part1', 30); setTimeout(() => setModal('part1'), 2600) }
    }, { dev: UNLOCK_ALL, price: devPrice })
    gameRef.current = game; if (import.meta.env.DEV) window.__frostdeep = game
    const down = (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); keys.current.add(e.code); if (!e.repeat) tapped.current.add(e.code); if (e.code === 'KeyM') setModal(m => m === 'map' ? null : m ? m : 'map'); if (e.code === 'Escape' || e.code === 'KeyP') setModal(m => m === 'pause' || m === 'map' || m?.shop ? null : m ? m : 'pause') }
    const up = (e) => keys.current.delete(e.code)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    let t = 0
    const stop = fixedLoop(() => {
      const k = keys.current, pk = prev.current, has = (...c) => c.some(x => k.has(x)), tp = tapped.current, pressed = (...c) => c.some(x => tp.has(x) || (k.has(x) && !pk.has(x)))
      const I = { left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), up: has('ArrowUp', 'KeyW'), down: has('ArrowDown', 'KeyS'), jump: has('Space', 'KeyZ', 'KeyK'),
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), castPressed: pressed('KeyQ', 'KeyU'),
        bridgePressed: pressed('KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'), stormPressed: pressed('KeyE', 'KeyO'), ridePressed: pressed('KeyR', 'KeyI'),
        pick: ['fox', 'bear', 'owl', 'seal', 'bat', 'penguin', 'yeti', 'leopard', 'mammoth'].find((id, i) => pressed('Digit' + (i + 1), 'Numpad' + (i + 1))) || null,
        upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__frostdeep === game) delete window.__frostdeep }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current, sv = g?.S.save
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2><Controls />
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of the Frozen Lands</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${sv.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 72 + 4, top: r.map[1] * 74 + 6 }}>{sv.visited[id] ? <>{r.name}{SHRINE_ROOMS.includes(id) && <i>{sv.lit[id] ? ' ❄' : ' ·'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>❄ = shrine lit · Powers: {Object.entries(POWERS).map(([k, p]) => sv.powers[k] ? p.icon + ' ' + p.name : '???').join(' · ')} · Friends: {Object.keys(CREATURES).map(k => sv.creatures[k] ? CREATURES[k].icon + ' ' + CREATURES[k].name : '???').join(' · ')}</p>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>{POWERS[modal.power].name}</h2><p>{POWERS[modal.power].desc}</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Got it!</button>
    </div></div>}
    {modal?.tame && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{CREATURES[modal.tame].icon}💙</div><h2>The {CREATURES[modal.tame].name} is your friend!</h2>
      <p>{{ fox: 'Three catches, and the snow fox finally sits down, wags its big fluffy tail, and lets you hop on its back.', bear: 'The polar bear shakes the soot off its fur, sniffs you, and gives you a big, warm, slightly smelly bear hug.', owl: 'The owl tucks her egg into the nest… CRACK! A fluffy baby owlet pops out! The happy owl spreads her wings: "Hoo! Hop on, little spirit!"', seal: 'Three catches! The seal flops over, claps its flippers and barks "ARF ARF!" It wants to show you its favourite place: the bottom of the lake.', bat: 'The ice bat stops shivering, crawls onto your hand and squeaks happily. It can see in the dark with its ECHO!', penguin: 'The penguin waddles over your bridge and hugs your leg. "You saved me! I can slide REALLY fast, wanna see?"', leopard: 'The snow leopard watches you for a long time… then pads over and bumps its head on your hand. Purrrrr.', mammoth: 'The last rock crumbles and the mammoth stretches its HUGE woolly legs. It lifts you up with its trunk and plops you right on its back. TOOOOOT!', yeti: '"I\'m Snowball! Grandpa Toboggan\'s grandkid! That snake locked me up!" He climbs right onto… no wait, YOU climb onto HIM. He\'s pretty big for a baby.' }[modal.tame]}</p>
      <p><b>{CREATURES[modal.tame].desc}</b></p>
      <p className={styles.small}>You're riding it now. Press <b>R</b> to hop off or switch, or <b>{CREATURES[modal.tame].key}</b> to call it anytime.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Let's go!</button>
    </div></div>}
    {modal?.shop && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>🏔️ Old Toboggan's Hut</h2>
      <p>"{modal.shop}"</p>
      <p className={styles.small}>You have <b>✻ {sv.flakes} snowflakes</b></p>
      {UPGRADES.map(u => { const n = sv.upgrades[u.id] || 0, cost = devPrice(u.flakes); return <div key={u.id} className={styles.shopRow}><div><b>{u.icon} {u.name}</b> <small>({n}/{u.max})</small><br /><small>{u.desc}</small></div><button className={styles.btn} disabled={n >= u.max || sv.flakes < cost} onClick={() => { if (g.buyUpgrade(u)) { SFX.unlock(); force(x => x + 1) } }}>{n >= u.max ? 'Done ✔' : `✻ ${cost}`}</button></div> })}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Thanks, Toboggan!</button>
    </div></div>}
    {modal === 'rest' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>❄️</div><h2>Rested</h2><p>Your hearts are full and your game is saved.</p>
      {SHRINE_ROOMS.some(id => id !== g.S.roomId && sv.lit[id]) && <><p className={styles.small}>Or ride the snow wind to another shrine you've lit:</p>
        <div className={styles.row}>{SHRINE_ROOMS.filter(id => id !== g.S.roomId && sv.lit[id]).map(id => <button key={id} className={styles.btn} onClick={() => { g.warp(id); setModal(null) }}>❄ {ROOMS[id].name}</button>)}</div></>}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Stay here</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>💧</div><h2>Flurry melted a little!</h2><p>Don't worry, ice spirits always freeze back together. You'll wake up at the last shrine you lit, with all your snowflakes.</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Try again</button>
    </div></div>}
    {modal === 'cog' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>⛏️🦋</div><h2>Cog and Flicker join you!</h2>
      <p>"Flurry! It's us, <b>Cog</b> and <b>Flicker</b>, from down in Geardeep! When the light came back, we felt the warmth go all the way UP… and then the whole underground started getting hot."</p>
      <p>"A fire elemental? Under a lake? That's the most exciting thing ever! I mean… the most dangerous thing ever. We're coming with you!"</p>
      <p className={styles.small}>Flicker flutters along, lights up the dark and zaps enemies. Cog lobs little bombs at anything that gets close.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Team Flurry!</button>
    </div></div>}
    {modal === 'zephyr' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🪽🌬️</div><h2>Zephyr joins you!</h2>
      <p>"Hi! I'm <b>Zephyr</b>! I live WAY up in the sky, above the clouds. There's a whole world up there: floating islands, wind whales, cloud castles…"</p>
      <p>"I flew down because the sky got all smoky and hot. Something on this mountain is burning! Want a lift? My wings make the BEST winds."</p>
      <p className={styles.small}>Zephyr flies along and blows enemies away. And now his winds swirl up in places on the mountain: stand in them and they carry you up high!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Let's fly!</button>
    </div></div>}
    {modal === 'fen' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐸🪲</div><h2>Fen and Thistle join you!</h2>
      <p>"Ribbit! <b>Fen</b> here, from Glimmerdeep! And this is <b>Thistle</b>, from Rootdeep! Cog sent us a message on a moth: 'Come up to the mountain, there's a FIRE ELEMENTAL.' So, obviously, we came."</p>
      <p>Thistle nods. "The roots can feel the heat all the way down. If the Heart of Winter melts, everything changes. We're with you, little snowflake."</p>
      <p className={styles.small}>Fen hops along and lashes enemies with his sticky tongue. Thistle glides overhead and throws Seedbolts. The WHOLE team is here!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>To the summit!</button>
    </div></div>}
    {modal === 'part3' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>💙❄️🏔️</div><h2>THE END…?</h2>
      <p>The blue flames flicker… shrink… and go out with a tiny <i>pfff</i>. Where the Fire Elemental stood, there's just a little flame, no bigger than a candle. Kindle runs over and scoops it up. "Dad? Are you okay?" The little flame grumbles, "I just wanted to be WARM…"</p>
      <p>Flurry holds up the Heart of Winter, and it shines so bright the whole sky turns white. Snow starts to fall. The lake freezes over. The meadow is soft and deep again. Cog cheers, Flicker spins, Fen does a backflip, Thistle smiles, Zephyr whoops, and every single creature friend piles into one giant fluffy hug.</p>
      <p>Then… <b>RUMBLE</b>. The mountain shakes. A HUGE crack splits the summit wide open, down, and down, and down, deeper than the roots, deeper than the crystals, deeper than the lost city of gears. Something far, far below is <b>glowing</b>.</p>
      <p>Zephyr peeks over the edge. "Whoa. That's not the bottom of the world… there's MORE down there."</p>
      <p className={styles.small}><b>You finished Frostdeep!</b> Thanks for playing, little ice spirit. To be continued…</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'part2' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🦀👑❄️</div><h2>Part 2 complete!</h2>
      <p>The Lava Crab King topples over with a huge CLANG, and his crown rolls across the floor. "Fine! FINE! You win, little snowflake," he grumbles. "But you're too late. The Fire Elemental isn't down here anymore."</p>
      <p>"He took his son, the one made of <b>white-hot fire</b>, and went UP. All the way to the top of the tallest frozen mountain. He's going to melt the <b>Heart of Winter</b>… and then there'll be no more snow. Anywhere. Ever."</p>
      <p>Flicker gulps. Cog grips his pick. Snowball the yeti baby whispers, "Grandpa told me about the Heart of Winter. It's what keeps the whole world cold…"</p>
      <p className={styles.small}>Part 3 is coming: climb the frozen mountain with a snow leopard and a woolly mammoth, meet a winged sky kid called Zephyr, and face the Fire Elemental… and its BLUE fire.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'part1' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🌋❄️🔥</div><h2>Part 1 complete!</h2>
      <p>The Magma Golem cracks, cools, and crumbles into a pile of plain old rocks. But something tiny floats out of the rubble: a little flame with two bright eyes.</p>
      <p><i>"Ha! You think you can freeze ME? I've been asleep under the ice for a THOUSAND years. Now that I'm awake, I'm going to melt it ALL!"</i> It zips away over the frozen lake, laughing, and dives under the ice with a big <b>HISSSS</b>.</p>
      <p>The fox, the bear and the owl gather around Flurry. Out on the lake, the ice is bubbling… and getting <b>hotter</b>.</p>
      <p className={styles.small}>Part 2 is coming: swim with an ice seal, fly with an ice bat, and chase the fire elemental under the lake!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
  </div>
}
