// ── Geardeep ──────────────────────────────────────────────────────────
// Game 3 of The Deep Trilogy, designed by a kid: Cog the mole knight explores
// a lost underground city with Flicker (Mothwick's daughter). Dig, grapple,
// build gadgets, and find out what's stealing all the light. Drawn in code.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Geardeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, POWERS, GADGETS, UPGRADES, SAVE_KEY, LIGHT_ROOMS, newSave, createGeardeep } from './game.js'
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
  jump: () => beep(340, 0.12, 'sine', 0.05, 300), swing: () => beep(900, 0.06, 'triangle', 0.03, -500), hit: () => beep(240, 0.08, 'square', 0.05, -90), pop: () => chime([600, 900], 0.05),
  hurt: () => beep(170, 0.25, 'sawtooth', 0.07, -70), die: () => beep(320, 0.8, 'sawtooth', 0.06, -260), gear: () => beep(1200 + Math.random() * 300, 0.06, 'square', 0.03), light: () => chime([660, 880, 1100, 1320], 0.06, 'sine'),
  unlock: () => chime([523, 659, 784, 1047, 1319], 0.09), clink: () => beep(2000, 0.05, 'square', 0.04), smash: () => { beep(90, 0.4, 'sawtooth', 0.08, -40); beep(1800, 0.1, 'square', 0.03, -1200) },
  dig: () => beep(120, 0.15, 'triangle', 0.07, -40), hook: () => beep(700, 0.12, 'square', 0.03, -300), clank: () => beep(300, 0.08, 'square', 0.05, 100), charged: () => beep(1300, 0.12, 'sine', 0.05),
  spin: () => { beep(300, 0.3, 'sawtooth', 0.05, 600); beep(900, 0.2, 'triangle', 0.04, -400) }, flash: () => { beep(1200, 0.3, 'sine', 0.06, 600); beep(1800, 0.2, 'triangle', 0.03, 400) },
  throw: () => beep(400, 0.1, 'triangle', 0.04, -150), boom: () => { beep(60, 0.6, 'sawtooth', 0.09, -30); beep(200, 0.3, 'square', 0.05, -150) }, rocket: () => { beep(150, 0.35, 'sawtooth', 0.06, 500) },
  zap: () => beep(1800, 0.08, 'sawtooth', 0.03, -900), roar: () => { beep(70, 0.9, 'sawtooth', 0.08, -20); beep(140, 0.6, 'square', 0.03, -40) }, talk: () => chime([500, 620], 0.05, 'sine'),
  bossDown: () => chime([392, 523, 659, 784, 1047, 1319], 0.11),
  magnet: () => { beep(200, 0.25, 'sawtooth', 0.04, 300); beep(90, 0.3, 'square', 0.03, 40) }, cannon: () => { beep(140, 0.5, 'sawtooth', 0.07, 900); beep(1500, 0.35, 'sine', 0.04, -600) },
  mech: () => { beep(110, 0.3, 'square', 0.06, 200); chime([392, 523, 784], 0.07, 'square') }, punch: () => beep(100, 0.15, 'square', 0.08, -40), steal: () => beep(900, 0.3, 'sawtooth', 0.05, -700),
  blink: () => beep(600, 0.15, 'sine', 0.04, -400), tongue: () => beep(500, 0.12, 'sine', 0.05, -250),
}

export default function Geardeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  const lit = save ? LIGHT_ROOMS.filter(r => save.lit[r]).length : 0
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.kicker}>The Deep Trilogy · Game 3</div>
    <div className={styles.mole}>⚙️⛏️</div>
    <h1 className={styles.logo}>GEARDEEP</h1>
    <p className={styles.blurb}>Under the roots of Rootdeep, under the crystals of Glimmerdeep, deeper than anyone has ever gone, lies a lost city of gears. Something down here is pulling all the light out of the world. You're <b>Cog</b>, a little mole knight with a helmet lamp. Dig, swing on your grappling hook, and build gadgets with <b>Flicker</b>, Mothwick's daughter, to find out what's stealing the light.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · 💡 {lit}/{LIGHT_ROOMS.length} · ⚙ {save.gears})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <Controls />
    <p className={styles.small}>All 3 parts! Part 2 starts on the rooftops past the Clockface. Part 3 starts through the Heart Gate, behind the Clockwork Knight.</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep Trilogy</Link>
  </div></div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump · <b>↓ + jump</b> drop through grating</span>
    <span><b>X</b> swing your pick (tap 3× for a combo · <b>HOLD</b> to spin · <b>↑</b>/<b>↓</b> to aim, ↓ digs down)</span>
    <span><b>Q</b> Lamp Flash / Light Cannon · <b>C</b> grappling hook · <b>V</b> bomb · <b>E</b> magnet · <b>B</b> battle mech · jump again in the air: rocket boots</span>
    <span><b>↑</b> rest at a light post / talk / workbench · <b>M</b> map · <b>Esc</b> pause</span>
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
    const game = createGeardeep(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') show({ big: e.name })
      else if (e.type === 'power') setModal({ power: e.id })
      else if (e.type === 'blueprint') setTimeout(() => setModal({ blueprint: e.id }), e.id === 'bombs' || e.id === 'cannon' ? 1800 : 0)
      else if (e.type === 'flicker') setModal('flicker')
      else if (e.type === 'bench') setModal('bench')
      else if (e.type === 'rest') { SFX.light(); setModal('rest') }
      else if (e.type === 'lit') show({ big: '💡 LIGHT RESTORED 💡', small: `${e.n} of ${e.total} light posts glowing again. Your game is saved here.` }, 2800)
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('geardeep-' + e.kind, 20)
      else if (e.type === 'part1') { earn('geardeep-part1', 30); setTimeout(() => setModal('part1'), 2600) }
      else if (e.type === 'part2') { earn('geardeep-part2', 40); setTimeout(() => setModal('part2'), 2600) }
      else if (e.type === 'fen') setModal('fen')
      else if (e.type === 'thistle') setModal('thistle')
      else if (e.type === 'part3') { earn('geardeep-part3', 60); earn('deep-trilogy-complete', 100); setTimeout(() => setModal('part3'), 3200) }
    }, { dev: UNLOCK_ALL, price: devPrice })
    gameRef.current = game; if (import.meta.env.DEV) window.__geardeep = game
    const down = (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); keys.current.add(e.code); if (!e.repeat) tapped.current.add(e.code); if (e.code === 'KeyM') setModal(m => m === 'map' ? null : m ? m : 'map'); if (e.code === 'Escape' || e.code === 'KeyP') setModal(m => m === 'pause' || m === 'map' || m === 'bench' ? null : m ? m : 'pause') }
    const up = (e) => keys.current.delete(e.code)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    let t = 0
    const stop = fixedLoop(() => {
      const k = keys.current, pk = prev.current, has = (...c) => c.some(x => k.has(x)), tp = tapped.current, pressed = (...c) => c.some(x => tp.has(x) || (k.has(x) && !pk.has(x)))
      const I = { left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), up: has('ArrowUp', 'KeyW'), down: has('ArrowDown', 'KeyS'), jump: has('Space', 'KeyZ', 'KeyK'),
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), hookPressed: pressed('KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'),
        castPressed: pressed('KeyQ', 'KeyU'), upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS'), bombPressed: pressed('KeyV', 'KeyI'), magnetPressed: pressed('KeyE', 'KeyO'), mechPressed: pressed('KeyB', 'KeyN') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__geardeep === game) delete window.__geardeep }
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
      <h2>Map of the Lost City</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${sv.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 66 + 4, top: r.map[1] * 74 + 6 }}>{sv.visited[id] ? <>{r.name}{LIGHT_ROOMS.includes(id) && <i>{sv.lit[id] ? ' 💡' : ' ·'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>💡 = light post lit · Powers: {Object.entries(POWERS).map(([k, p]) => sv.powers[k] ? p.icon + ' ' + p.name : '???').join(' · ')} · Gadgets: {Object.keys(GADGETS).map(k => sv.gadgets[k] ? GADGETS[k].icon + ' ' + GADGETS[k].name : '???').join(' · ')}</p>
    </div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>{POWERS[modal.power].icon}</div><h2>{POWERS[modal.power].name}</h2><p>{POWERS[modal.power].desc}</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Got it!</button>
    </div></div>}
    {modal?.blueprint && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>📜{GADGETS[modal.blueprint].icon}</div><h2>Blueprint: {GADGETS[modal.blueprint].name}</h2>
      <p>{GADGETS[modal.blueprint].desc}</p>
      <p className={styles.small}>Take it to Flicker's workbench (in her workshop) and build it with <b>⚙ {GADGETS[modal.blueprint].gears} gears</b>. You have ⚙ {sv?.gears}.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Got it!</button>
    </div></div>}
    {modal === 'flicker' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🦋🔧</div><h2>Flicker joins you!</h2>
      <p>"Oh! A real live mole knight! I'm <b>Flicker</b>. My dad is Mothwick, from Glimmerdeep. He used to eat light. Now he's a baby. Long story."</p>
      <p>"I came down here to find out where all the light is going. Bring me <b>blueprints</b> and <b>gears</b> ⚙ and I'll build you the best gadgets in the whole underground!"</p>
      <p className={styles.small}>Flicker follows you, lights up the dark and zaps enemies. Press ↑ at her workbench to build things.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Let's go, Flicker!</button>
    </div></div>}
    {modal === 'bench' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>🔧 Flicker's Workbench</h2>
      <p className={styles.small}>"What are we building today, Cog?" · You have <b>⚙ {sv.gears} gears</b></p>
      {Object.entries(GADGETS).map(([id, gd]) => { const has = sv.gadgets[id], bp = sv.blueprints[id], cost = devPrice(gd.gears)
        return <div key={id} className={styles.shopRow}><div><b>{gd.icon} {gd.name}</b><br /><small>{!bp ? 'Find the blueprint first.' : gd.desc}</small></div>
          <button className={styles.btn} disabled={has || !bp || sv.gears < cost} onClick={() => { if (g.build(id)) { SFX.unlock(); force(x => x + 1) } }}>{has ? 'Built ✔' : !bp ? '🔒' : `⚙ ${cost}`}</button></div> })}
      {UPGRADES.map(u => { const n = sv.upgrades[u.id] || 0, cost = devPrice(u.gears); return <div key={u.id} className={styles.shopRow}><div><b>{u.icon} {u.name}</b> <small>({n}/{u.max})</small><br /><small>{u.desc}</small></div><button className={styles.btn} disabled={n >= u.max || sv.gears < cost} onClick={() => { if (g.buyUpgrade(u)) { SFX.unlock(); force(x => x + 1) } }}>{n >= u.max ? 'Done ✔' : `⚙ ${cost}`}</button></div> })}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Thanks, Flicker!</button>
    </div></div>}
    {modal === 'rest' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>💡</div><h2>Rested</h2><p>Your hearts are full and your game is saved.</p>
      {LIGHT_ROOMS.some(id => id !== g.S.roomId && sv.lit[id]) && <><p className={styles.small}>Or ride the old light-rail to another post you've lit:</p>
        <div className={styles.row}>{LIGHT_ROOMS.filter(id => id !== g.S.roomId && sv.lit[id]).map(id => <button key={id} className={styles.btn} onClick={() => { g.warp(id); setModal(null) }}>💡 {ROOMS[id].name}</button>)}</div></>}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Stay here</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>💫</div><h2>Cog got bonked!</h2><p>You'll wake up at the last light post you lit. You keep all your gears.</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Try again</button>
    </div></div>}
    {modal === 'fen' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🐸⚔️</div><h2>Fen joins you!</h2>
      <p>"Cog! Flicker! It's me, <b>Fen</b>, the frog knight from Glimmerdeep! The crystals back home started fading AGAIN, so I followed the light all the way down here."</p>
      <p>"I found a blueprint in the Golden Cave. Flicker says it's for a <b>BATTLE MECH</b>! Ribbit!"</p>
      <p className={styles.small}>Fen hops along beside you and lashes enemies with his sticky tongue.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Welcome, Fen!</button>
    </div></div>}
    {modal === 'thistle' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🪲🌿</div><h2>Thistle joins you!</h2>
      <p>"Cog! Wait for me! Fen told me you got through the Heart Gate. I'm NOT missing this. Rootdeep's roots are counting on us."</p>
      <p className={styles.small}>Thistle glides along overhead on his Leafwings and throws Seedbolts at enemies. The whole team is here: Cog, Flicker, Fen and Thistle!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Let's fix this machine!</button>
    </div></div>}
    {modal === 'part3' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>💡🌳💎💗</div><h2>THE END</h2>
      <p>With a huge clank and a long, sleepy whirrr, the Light Machine winds down… and lets go. All the stolen light pours out of it in a glowing river and flows UP: through the lost city, up the clock tower, into the crystal caves of Glimmerdeep, and all the way up into the roots of Rootdeep.</p>
      <p>The Clockwork Knight creaks over. <i>"Long ago, the mole-folk built this city, and this machine, to keep the light safe through a long, long dark. Then everyone forgot it was here… and it just kept saving and saving."</i> He looks at Cog. <i>"You are a mole. You came home."</i></p>
      <p>Flicker hugs Cog. Fen does a happy frog hop. Thistle's spirit glows brighter than ever. Up above, the roots of Rootdeep are glowing again, the crystals of Glimmerdeep are sparkling, and the Heart Crystal shines bright.</p>
      <p className={styles.small}><b>You finished The Deep Trilogy!</b> Thanks for playing, mole knight.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'part2' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🛡️⚙️</div><h2>Part 2 complete!</h2>
      <p>The Clockwork Knight kneels, sets down his gear shield, and creaks: <i>"I guarded the Heart Gate for a thousand years… The machine behind it was built to KEEP the light safe. But it is broken now, and it cannot stop."</i></p>
      <p>Cog, Flicker and Fen stand in front of the giant round door. On the other side, something huge is humming… <b>the Light Machine</b>.</p>
      <p className={styles.small}>The Heart Gate swings open… Part 3 is through there: the Light Machine!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'part1' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.mole}>🕷️⚙️</div><h2>Part 1 complete!</h2>
      <p>The Clockwork Spider falls apart into a heap of springs. From the top of the clock tower, Cog and Flicker can see the WHOLE lost city… and far, far below, something huge, humming, and glowing with every bit of stolen light.</p>
      <p>"Cog," Flicker whispers, "that's not a monster. It's a <b>machine</b>. Somebody built a machine to keep the light safe… and it never stopped."</p>
      <p className={styles.small}>The spider dropped the blueprint for the <b>Magnet Glove</b>! The gate on the right side of the Clockface is open now: Part 2 starts out on the rooftops.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
  </div>
}
