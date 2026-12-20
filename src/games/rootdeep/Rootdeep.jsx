// ── Rootdeep ───────────────────────────────────────────────────────────
// An original 2D explore-and-fight platformer: Thistle, a root-spirit beetle
// knight, explores a glowing underground root kingdom: slashes, charged spin
// attacks, Seedbolt spells, Leafwings and the Rushroot super dash, four bosses.
// All art is drawn in code (papercut style).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Rootdeep.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { W, H, ROOMS, ABILITIES, SHOP, SAVE_KEY, SPELLS_HELP, newSave, createRootdeep, draw } from './game.js'
import { earn } from '../../hub/coins.js'
import { devPrice } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.room ? s : null } catch { return null } }

// tiny synth sounds
let actx = null
function beep(f, d = 0.1, type = 'square', vol = 0.05, slide = 0) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no audio */ }
}
const SFX = {
  jump: () => beep(300, 0.1, 'sine', 0.05, 250), puff: () => beep(500, 0.15, 'sine', 0.05, 400), swing: () => beep(900, 0.06, 'triangle', 0.03, -500),
  hit: () => beep(220, 0.08, 'square', 0.05, -80), pop: () => { beep(600, 0.1, 'triangle', 0.05, 300); beep(900, 0.1, 'triangle', 0.03, 300) },
  hurt: () => beep(160, 0.25, 'sawtooth', 0.07, -60), die: () => beep(300, 0.8, 'sawtooth', 0.06, -250), dash: () => beep(700, 0.15, 'sine', 0.04, -500),
  pollen: () => beep(1320, 0.06, 'triangle', 0.04), bloom: () => [660, 880, 1100].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'sine', 0.05), i * 60)),
  snap: () => beep(250, 0.08, 'square', 0.06, -100), spore: () => beep(400, 0.2, 'sine', 0.03, -200), roar: () => beep(90, 0.9, 'sawtooth', 0.08, -30),
  slam: () => beep(60, 0.4, 'sine', 0.12, -20), rumble: () => beep(70, 0.6, 'sawtooth', 0.05, 20), whoosh: () => beep(300, 0.4, 'sine', 0.04, 300), open: () => beep(500, 0.5, 'triangle', 0.05, 500),
  cast: () => { beep(500, 0.25, 'sine', 0.06, 700); beep(750, 0.2, 'triangle', 0.03, 500) }, charged: () => beep(1200, 0.12, 'sine', 0.05), spin: () => { beep(300, 0.3, 'sawtooth', 0.05, 600); beep(900, 0.2, 'triangle', 0.04, -400) },
  rush: () => { beep(200, 0.5, 'sawtooth', 0.06, 900) }, clink: () => beep(1800, 0.05, 'square', 0.04),
  bossDown: () => [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.06), i * 110)),
}

export default function Rootdeep() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} onWin={() => setScreen('win')} />
  if (screen === 'win') return <div className={styles.page}><div className={styles.center}>
    <h1 className={styles.logo}>The Deep Blooms</h1>
    <p className={styles.blurb}>Gnarlroot's heart slows… and opens like a flower. Warm light pours up through every root and tunnel. Far above, for the first time in a hundred years, a seed sprouts in the sunshine. It looks a lot like you.</p>
    <p className={styles.blurb}>Thanks for playing Rootdeep!</p>
    <div className={styles.row}><button className={styles.bigBtn} onClick={() => setScreen('play')}>Keep exploring</button><Link className={styles.back} to="/deep-trilogy">← The Deep Trilogy</Link></div>
  </div></div>
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.sprout}>🌱</div>
    <h1 className={styles.logo}>ROOTDEEP</h1>
    <p className={styles.blurb}>Deep under the old garden, the roots have gone dark and something at the bottom has stopped dreaming of spring. You're Thistle: a little beetle knight woven out of roots, with a glowing spirit inside and a thorn spear in hand. Slash, spin, cast, glide and rush your way down to the Heart of the Deep.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>({ROOMS[save.room].name} · ✿ {save.pollen} · {Object.keys(save.abilities).filter(a => a !== 'puff').length}/4 abilities)</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { const s = newSave(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New game' : 'Begin'}</button>
    <p className={styles.controls}>← → move · Space / Z jump (hold to glide) · X attack (↑/↓ to aim, ↓ in the air to bounce) · HOLD X then let go: spin slash · Q Seedbolt spell · C dash (hold on the ground: Rushroot) · hold F to heal · ↑ rest / shop · M map</p>
    <Link className={styles.back} to="/deep-trilogy">← Back to The Deep Trilogy</Link>
  </div></div>
}

function Play({ save, onQuit, onWin }) {
  const canvasRef = useRef(null), gameRef = useRef(null), keys = useRef(new Set()), prev = useRef(new Set()), tapped = useRef(new Set())
  const [modal, setModal] = useState(null) // 'shop' | 'map' | {ability} | 'dead' | 'pause'
  const [banner, setBanner] = useState(null)
  const [, force] = useState(0)
  const modalRef = useRef(null); modalRef.current = modal
  useEffect(() => {
    const ctx = setupCanvas(canvasRef.current, W, H)
    const game = createRootdeep(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'room') { setBanner(e.name); setTimeout(() => setBanner(b => b === e.name ? null : b), 2200) }
      else if (e.type === 'ability') setModal({ ability: e.id })
      else if (e.type === 'shop') setModal('shop')
      else if (e.type === 'rest') { setBanner('Rested. Your progress is saved.'); setTimeout(() => setBanner(null), 2000); SFX.bloom() }
      else if (e.type === 'die') setTimeout(() => setModal('dead'), 700)
      else if (e.type === 'boss') { setBanner(e.name); setTimeout(() => setBanner(null), 3000) }
      else if (e.type === 'win') { earn('rootdeep-win', 40); setTimeout(onWin, 2500) }
    })
    gameRef.current = game; if (import.meta.env.DEV) window.__rootdeep = game
    const down = (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault(); keys.current.add(e.code); if (!e.repeat) tapped.current.add(e.code); if (e.code === 'KeyM') setModal(m => m === 'map' ? null : m ? m : 'map'); if (e.code === 'Escape' || e.code === 'KeyP') setModal(m => m === 'pause' || m === 'map' || m === 'shop' ? null : m ? m : 'pause') }
    const up = (e) => keys.current.delete(e.code)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    let t = 0
    const stop = fixedLoop(() => {
      const k = keys.current, pk = prev.current, has = (...c) => c.some(x => k.has(x)), tp = tapped.current, pressed = (...c) => c.some(x => tp.has(x) || (k.has(x) && !pk.has(x)))
      const I = { left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), up: has('ArrowUp', 'KeyW'), down: has('ArrowDown', 'KeyS'), jump: has('Space', 'KeyZ', 'KeyK'),
        jumpPressed: pressed('Space', 'KeyZ', 'KeyK'), attack: has('KeyX', 'KeyJ'), attackPressed: pressed('KeyX', 'KeyJ'), dash: has('KeyC', 'ShiftLeft', 'ShiftRight', 'KeyL'), dashHeld: has('KeyC', 'ShiftLeft', 'ShiftRight', 'KeyL'),
        dashPressed: pressed('KeyC', 'ShiftLeft', 'ShiftRight', 'KeyL'), castPressed: pressed('KeyQ', 'KeyV', 'KeyU'), upPressed: pressed('ArrowUp', 'KeyW', 'KeyE'), bloom: has('KeyF') }
      prev.current = new Set(k); tapped.current = new Set()
      game.S.paused = !!modalRef.current
      game.step(I); t++
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__rootdeep === game) delete window.__rootdeep }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {banner && <div className={styles.banner}>{banner}</div>}
    <button className={styles.pauseBtn} onClick={() => setModal('pause')}>❚❚</button>
    {modal === 'pause' && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Paused</h2>
      <p className={styles.small}>← → move · Space/Z jump (hold while falling to glide, once you have Leafwings) · X attack (↑/↓ to aim, ↓ in the air to bounce off enemies and brambles) · HOLD X and let go for a SPIN SLASH · Q cast a Seedbolt · C dash · hold C on the ground then let go for RUSHROOT · hold F to heal · ↑ at a mushroom to rest and save · M map</p>
      <p className={styles.small}>{SPELLS_HELP}</p>
      <div className={styles.row}><button className={styles.bigBtn} onClick={() => setModal(null)}>Resume</button><button className={styles.btn} onClick={() => setModal('map')}>Map</button><button className={styles.btn} onClick={() => { g?.write(); onQuit() }}>Save &amp; quit</button></div>
    </div></div>}
    {modal === 'map' && g && <div className={styles.modalWrap} onClick={() => setModal(null)}><div className={styles.modal}>
      <h2>Map of the Deep</h2>
      <div className={styles.map}>{Object.entries(ROOMS).map(([id, r]) => <div key={id} className={`${styles.mapRoom} ${g.S.roomId === id ? styles.mapHere : ''} ${g.S.save.visited[id] ? '' : styles.mapUnknown}`} style={{ left: r.map[0] * 128 + 6, top: r.map[1] * 78 + 6 }}>{g.S.save.visited[id] ? r.name : '?'}</div>)}</div>
      <p className={styles.small}>Abilities: {Object.keys(ABILITIES).map(a => g.S.save.abilities[a] ? `✓ ${ABILITIES[a].name}` : '? ???').join(' · ')}</p>
    </div></div>}
    {modal === 'shop' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Old Burrow's Goods</h2>
      <p className={styles.small}>“Mm. Pollen, is it? I'll trade. Everything a small seed needs to get much, much deeper.”</p>
      <p>You have ✿ {g.S.save.pollen} pollen.</p>
      {SHOP.map(item => { const n = g.S.save.upgrades[item.id] || 0, price = devPrice(item.price); return <div key={item.id} className={styles.shopRow}><div><b>{item.name}</b> <small>({n}/{item.max})</small><br /><small>{item.desc}</small></div><button className={styles.btn} disabled={n >= item.max || g.S.save.pollen < price} onClick={() => { if (g.buy(item, price)) { SFX.bloom(); force(x => x + 1) } }}>{n >= item.max ? 'Sold out' : `✿ ${price}`}</button></div> })}
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Goodbye</button>
    </div></div>}
    {modal?.ability && <div className={styles.modalWrap}><div className={styles.modal}>
      <div className={styles.sprout}>✨</div><h2>{ABILITIES[modal.ability].name}</h2><p>{ABILITIES[modal.ability].desc}</p>
      <button className={styles.bigBtn} onClick={() => setModal(null)}>Got it!</button>
    </div></div>}
    {modal === 'dead' && g && <div className={styles.modalWrap}><div className={styles.modal}>
      <h2>Sprig wilted…</h2><p>You'll wake at the last mushroom you rested at.{g.S.save.drop ? ' Your pollen was left behind where you fell. Go back and pick it up!' : ''}</p>
      <button className={styles.bigBtn} onClick={() => { g.respawn(); setModal(null) }}>Wake up</button>
    </div></div>}
  </div>
}
