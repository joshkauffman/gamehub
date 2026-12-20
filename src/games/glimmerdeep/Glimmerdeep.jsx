// ── Glimmerdeep ───────────────────────────────────────────────────────
// An original 2D explore-and-fight game, designed by a kid: Fen the frog
// knight relights the crystal caves. Swim, dive, tongue-grapple, shape-shift
// (Tiny, Crystal Golem, Mushroom Guardian, Fast Bat, Slime Blob), flip
// gravity, sword / spear / hammer / bow, the Root Crown, and Jelly the
// jellyfish. All art is drawn in code.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Glimmerdeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, FORMS, FORM_ORDER, WEAPONS, UNLOCKS, SHOP, SAVE_KEY, CRYSTAL_ROOMS, newSave, createGlimmer } from './game.js'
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
  jump: () => beep(340, 0.12, 'sine', 0.05, 300), boing: () => beep(180, 0.35, 'triangle', 0.08, 700), swing: () => beep(1000, 0.06, 'triangle', 0.03, -600), thud: () => beep(140, 0.12, 'square', 0.06, -60),
  hit: () => beep(240, 0.08, 'square', 0.05, -90), pop: () => chime([700, 1050], 0.05), hurt: () => beep(170, 0.25, 'sawtooth', 0.07, -70), die: () => beep(320, 0.8, 'sawtooth', 0.06, -260),
  shard: () => beep(1400 + Math.random() * 300, 0.07, 'triangle', 0.04), light: () => chime([660, 880, 1100, 1320, 1760], 0.06, 'sine'), unlock: () => chime([523, 659, 784, 1047, 1319], 0.09),
  clink: () => beep(2000, 0.05, 'square', 0.04), smash: () => { beep(90, 0.4, 'sawtooth', 0.08, -40); beep(1800, 0.1, 'square', 0.03, -1200) }, punch: () => beep(120, 0.12, 'square', 0.07, -50),
  tongue: () => beep(500, 0.12, 'sine', 0.05, -250), stick: () => beep(260, 0.08, 'square', 0.05, 80), morph: () => { beep(400, 0.25, 'sine', 0.05, 500); beep(600, 0.25, 'triangle', 0.03, -300) },
  spore: () => beep(300, 0.25, 'sine', 0.03, -150), grow: () => beep(200, 0.4, 'triangle', 0.05, 400), heal: () => chime([880, 1100], 0.08, 'sine'), splash: () => beep(600, 0.2, 'sine', 0.04, -400),
  cast: () => { beep(600, 0.25, 'sine', 0.06, 700); beep(900, 0.2, 'triangle', 0.03, 500) }, charged: () => beep(1300, 0.12, 'sine', 0.05), spin: () => { beep(300, 0.3, 'sawtooth', 0.05, 600); beep(900, 0.2, 'triangle', 0.04, -400) },
  zap: () => beep(1800, 0.08, 'sawtooth', 0.03, -900), swap: () => beep(800, 0.06, 'square', 0.04), nope: () => beep(150, 0.15, 'square', 0.04), roar: () => beep(80, 0.9, 'sawtooth', 0.08, -20),
  bossDown: () => chime([392, 523, 659, 784, 1047, 1319], 0.11),
  flap: () => beep(220, 0.08, 'triangle', 0.04, 160), screech: () => { beep(1500, 0.25, 'sawtooth', 0.03, 900); beep(1900, 0.2, 'square', 0.02, -700) }, echo: () => { beep(900, 0.5, 'sine', 0.05, -500); beep(1350, 0.5, 'sine', 0.025, -700, 0.15) },
  flip: () => { beep(300, 0.2, 'sine', 0.05, 600); beep(900, 0.2, 'triangle', 0.03, -600, 0.08) }, goo: () => beep(260, 0.18, 'sine', 0.05, -160), slurp: () => beep(140, 0.35, 'sine', 0.08, 260),
  fire: () => { beep(160, 0.3, 'sawtooth', 0.05, -60); beep(500, 0.25, 'triangle', 0.02, -300) },
  arrow: () => beep(1200, 0.08, 'triangle', 0.04, -700), ding: () => chime([1319, 1760], 0.06, 'sine'), roots: () => { beep(110, 0.35, 'sawtooth', 0.05, 80); beep(220, 0.2, 'triangle', 0.03, 120) }, summon: () => chime([392, 523, 659], 0.06, 'sine'),
}

export default function Glimmerdeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  const lit = save ? CRYSTAL_ROOMS.filter(r => save.lit[r]).length : 0
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.frog}>🐸</div>
    <h1 className={styles.logo}>GLIMMERDEEP</h1>
    <p className={styles.blurb}>Deep under the world, the crystal caves are going dark, one glow at a time. You're <b>Fen</b>, a little frog knight with a big sword and an even bigger tongue. Swim, dive and zip around on your tongue, shape-shift into a teeny frog, a huge Crystal Golem, the Mushroom Guardian, a Fast Bat, a Slime Blob, a Fire Salamander, a Shadow Frog and a Crystal Dragon, flip gravity upside-down, and light the crystals back up.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · ✦ {lit}/{CRYSTAL_ROOMS.length} crystals · ◆ {save.shards})</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { if (save && !window.confirm('Start a new game? Your old one will be gone.')) return; const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <Controls />
    <p className={styles.small}>All 3 parts! Part 2 starts behind the Heart Crystal door in Gloomcap's throne room; Part 3 starts through the glowing hole in the Heart Chamber floor. (Light EVERY crystal for a secret…)</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep Trilogy</Link>
  </div></div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>← →</b> move · <b>Space / Z</b> jump (hold to swim up) · <b>↓</b> dive · <b>↓ + jump</b> drop through a ledge</span>
    <span><b>X</b> attack (tap 3× for a combo · <b>HOLD</b> and let go to spin · <b>↑</b>/<b>↓</b> to aim)</span>
    <span><b>C</b> tongue (Mushroom: roots) · <b>V</b> mushroom friends · <b>Q</b> spell · <b>F</b> flip gravity</span>
    <span><b>1-9</b> change shape (or <b>R</b>) · <b>E</b> swap weapon · <b>↑</b> rest at a lit crystal (and travel) / shop</span>
    <span><b>M</b> map · <b>Esc</b> pause</span>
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
    const game = createGlimmer(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') show({ big: e.name })
      else if (e.type === 'unlock') setModal({ unlock: e.id })
      else if (e.type === 'shop') setModal('shop')
      else if (e.type === 'rest') { SFX.heal(); setModal('rest') }
      else if (e.type === 'lit') { show({ big: '✦ CRYSTAL RELIT ✦', small: `${e.n} of ${e.total} crystals glowing again. Your game is saved here.` }, 2800); if (e.n === e.total) earn('glimmer-allcrystals', 30) }
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') show({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') earn('glimmer-' + e.kind, 20)
      else if (e.type === 'part1') setTimeout(() => setModal('part1'), 2500)
      else if (e.type === 'part2') { earn('glimmer-part2', 40); setTimeout(() => setModal('part2'), 1800) }
      else if (e.type === 'part3') { earn('glimmer-part3', 60); setTimeout(() => setModal('part3'), 2200) }
      else if (e.type === 'secret') { earn('glimmer-secret', 100); setTimeout(() => setModal('secret'), 2200) }
    }, { dev: UNLOCK_ALL })
    gameRef.current = game; if (import.meta.env.DEV) window.__glimmer = game
    const down = (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); keys.current.add(e.code); if (!e.repeat) tapped.current.add(e.code); if (e.code === 'KeyM') setModal(m => m === 'map' ? null : m ? m : 'map'); if (e.code === 'Escape' || e.code === 'KeyP') setModal(m => m === 'pause' || m === 'map' || m === 'shop' ? null : m ? m : 'pause') }
    const up = (e) => keys.current.delete(e.code)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    let t = 0
    const stop = fixedLoop(() => {
      const k = keys.current, pk = prev.current, has = (...c) => c.some(x => k.has(x)), tp = tapped.current, pressed = (...c) => c.some(x => tp.has(x) || (k.has(x) && !pk.has(x)))
      const I = { left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), up: has('ArrowUp', 'KeyW'), down: has('ArrowDown', 'KeyS'), jump: has('Space', 'KeyZ', 'KeyK'),
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), tonguePressed: pressed('KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'),
        castPressed: pressed('KeyQ', 'KeyU'), upPressed: pressed('ArrowUp', 'KeyW'), downPressed: pressed('ArrowDown', 'KeyS'), cyclePressed: pressed('KeyR'), weaponPressed: pressed('KeyE', 'Tab'),
        flipPressed: pressed('KeyF', 'KeyG'), summonPressed: pressed('KeyV', 'KeyI'),
        form_frog: pressed('Digit1'), form_tiny: pressed('Digit2'), form_golem: pressed('Digit3'), form_mushroom: pressed('Digit4'), form_bat: pressed('Digit5'), form_slime: pressed('Digit6'), form_salamander: pressed('Digit7'), form_shadow: pressed('Digit8'), form_dragon: pressed('Digit9') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__glimmer === game) delete window.__glimmer }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current
  const U = modal?.unlock && UNLOCKS[modal.unlock]
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2><Controls />
      {g && <div className={styles.forms}>{FORM_ORDER.map(k => <div key={k} className={g.S.save.forms[k] ? '' : styles.locked}><b>{FORMS[k].key}. {g.S.save.forms[k] ? FORMS[k].icon + ' ' + FORMS[k].name : '???'}</b><small>{g.S.save.forms[k] ? FORMS[k].desc : 'Not found yet.'}</small></div>)}</div>}
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of Glimmerdeep</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${g.S.save.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 66 + 2, top: r.map[1] * 70 + 4 }}>{g.S.save.visited[id] ? <>{r.name}{CRYSTAL_ROOMS.includes(id) && <i>{g.S.save.lit[id] ? ' ✦' : ' ✧'}</i>}</> : '?'}</div>)}</div>
      <p className={styles.small}>✦ = crystal relit · ✧ = still dark · Weapons: {Object.keys(WEAPONS).map(w => g.S.save.weapons[w] ? WEAPONS[w].icon + ' ' + WEAPONS[w].name : '???').join(' · ')} · Tongue: {g.S.save.tongue ? '👅 yes' : '???'} · Jelly: {g.S.save.jelly ? '🪼 yes' : '???'} · Gravity flip: {g.S.save.flip ? '🙃 yes' : '???'} · Root Crown: {g.S.save.roots ? '🌿 yes' : '???'}</p>
    </div></div>}
    {modal === 'shop' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>🏮 Mothwick's Lantern Shop</h2>
      <p className={styles.small}>{g.S.save.part3 ? '"Squeak! I\'m so sorry I ate all the light. I\'ll keep the shop open to make up for it, dear!" (says a very small moth)' : '"Ooh, a frog! A shiny, sparkly frog. I\'ll trade you for your glimmer shards, dear."'}</p>
      <p>You have ◆ {g.S.save.shards} shards.</p>
      {SHOP.map(item => { const n = g.S.save.upgrades[item.id] || 0, price = devPrice(item.price); return <div key={item.id} className={styles.shopRow}><div><b>{item.name}</b> <small>({n}/{item.max})</small><br /><small>{item.desc}</small></div><button className={styles.btn} disabled={n >= item.max || g.S.save.shards < price} onClick={() => { if (g.buy(item, price)) { SFX.unlock(); force(x => x + 1) } }}>{n >= item.max ? 'Sold out' : `◆ ${price}`}</button></div> })}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Goodbye, Mothwick</button>
    </div></div>}
    {U && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.frog}>{U.icon}</div><h2>{U.name}</h2><p>{U.desc}</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Got it!</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.frog}>💫</div><h2>Fen got bonked!</h2><p>You'll wake up at the last crystal you lit. You keep all your shards.</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Try again</button>
    </div></div>}
    {modal === 'part1' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.frog}>🍄👑</div><h2>Part 1 complete!</h2>
      <p>Gloomcap the Dark Mushroom King crumbles into a pile of glowing spores… and on the wall of his throne room, the great round door with the <b>Heart Crystal</b> in it swings open.</p>
      <p className={styles.small}>Part 2 starts through that door: the Heart Chamber, the Bat and Slime forms, flipping gravity, a bow, and the Root Crown.</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Through the door!</button>
    </div></div>}
    {modal === 'part2' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.frog}>💗</div><h2>Part 2 complete!</h2>
      <p>You fit the two Heart Shards back into the Heart Crystal, and it glows pink and warm. All over Glimmerdeep, crystals flicker a little brighter.</p>
      <p>But one piece is still dark. Mothwick whispers: <i>"The last shard fell all the way down… into the Deepest Dark, where even the crystals are afraid to glow."</i></p>
      <p className={styles.small}>Part 3 starts through the glowing hole in the Heart Chamber floor. (↓ + jump to drop in!)</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'part3' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.frog}>🦋💗</div><h2>You beat the Moth Monster!</h2>
      <p>All the stolen light pours out of Mothwick… and he shrinks, and shrinks, until he's a teeny tiny <b>baby moth</b>. "Squeak! I'm sorry! The light was so SHINY!" He's going to follow you around from now on.</p>
      <p>The last Heart Shard is back. The Heart Crystal is <b>whole again</b>, and every crystal in Glimmerdeep glows. <b>THE END!</b></p>
      <p className={styles.small}>{g.allLit() ? 'Every crystal is lit… somewhere in the Upside-Down Abyss, a GOLDEN DOOR just clicked open.' : `…or is it? Light EVERY crystal in Glimmerdeep (you have ${CRYSTAL_ROOMS.filter(r => g.S.save.lit[r]).length} of ${CRYSTAL_ROOMS.length}) and something golden might open.`}</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Keep exploring</button>
    </div></div>}
    {modal === 'secret' && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.frog}>👑</div><h2>SECRET ENDING!</h2>
      <p>The Crystal Hydra crumbles into a mountain of gold crystals, and in the middle of it sits the <b>Golden Crown</b> of Glimmerdeep. It fits Fen perfectly.</p>
      <p>The Heart Crystal turns GOLD, and the caves are brighter than they've ever been. All hail Fen, the frog knight who found EVERYTHING!</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Wear the crown</button>
    </div></div>}
    {modal === 'rest' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.frog}>✦</div><h2>Rested</h2><p>Your hearts are full and your game is saved.</p>
      {CRYSTAL_ROOMS.some(id => id !== g.S.roomId && g.S.save.lit[id]) && <><p className={styles.small}>Or hop through the crystals to another one you've lit:</p>
        <div className={styles.row}>{CRYSTAL_ROOMS.filter(id => id !== g.S.roomId && g.S.save.lit[id]).map(id => <button key={id} className={styles.btn} onClick={() => { g.warp(id); setModal(null) }}>✦ {ROOMS[id].name}</button>)}</div></>}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Stay here</button>
    </div></div>}
  </div>
}
