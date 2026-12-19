// ── Tailbound ──────────────────────────────────────────────────────────
// An original top-down open-world action RPG: Pip, a calico cat adventurer in
// a green hood, explores the Thistlewood Isles: three towns of animal
// townsfolk, quests, roaming monsters, spells, dungeons and bosses, and the
// Shadow Hound at the end. All art is drawn in code.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Tailbound.module.css'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'
import { VW, VH, SAVE_KEY, WEAPONS, ARMORS, SHOPS, SPELLS, QUESTS, newSave, createTailbound, draw, stats, xpNext } from './game.js'
import { TOWNS, DUNGEONS, MW, MH, TILE } from './world.js'
import { earn } from '../../hub/coins.js'
import { devPrice } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.level ? s : null } catch { return null } }

let actx = null
function beep(f, d = 0.1, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no audio */ }
}
const SFX = {
  swipe: () => beep(700, 0.07, 'triangle', 0.04, -400), big: () => beep(400, 0.15, 'sawtooth', 0.05, -250), hit: () => beep(200, 0.06, 'square', 0.05, -80), pop: () => beep(600, 0.12, 'triangle', 0.05, 400),
  hurt: () => beep(150, 0.25, 'sawtooth', 0.07, -60), roll: () => beep(300, 0.15, 'sine', 0.04, 200), spit: () => beep(500, 0.1, 'sine', 0.03, -300),
  mend: () => [523, 659, 784].forEach((f, i) => beep(f, 0.15, 'sine', 0.05, 0, i * 0.06)), firebolt: () => beep(300, 0.3, 'sawtooth', 0.05, 500), frost: () => [1500, 1800, 2100].forEach((f, i) => beep(f, 0.2, 'sine', 0.03, -400, i * 0.04)), thunder: () => { beep(80, 0.6, 'sawtooth', 0.08, -30); beep(2000, 0.1, 'square', 0.04, -1500) },
  level: () => [392, 523, 659, 784, 1047].forEach((f, i) => beep(f, 0.2, 'square', 0.05, 0, i * 0.08)), chest: () => [659, 784, 988, 1319].forEach((f, i) => beep(f, 0.15, 'triangle', 0.05, 0, i * 0.07)), pickup: () => beep(988, 0.1, 'triangle', 0.05, 300),
  roar: () => beep(90, 0.7, 'sawtooth', 0.08, -30), slam: () => beep(60, 0.4, 'sine', 0.12, -20), rumble: () => beep(70, 0.8, 'sawtooth', 0.05, 20),
  victory: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, 0.25, 'square', 0.05, 0, i * 0.12)),
}

export default function Tailbound() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'play') return <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} onWin={() => setScreen('win')} />
  if (screen === 'win') return <div className={styles.page}><div className={styles.center}>
    <div className={styles.big}>🏆</div><h1 className={styles.logo}>The Isles Are Saved!</h1>
    <p className={styles.blurb}>The Shadow Hound falls, and the gloom over Gloomfang Keep lifts like morning fog. All across the Thistlewood Isles, bells ring in Mossbrook, Dunetail and Frostpaw. Pip, the little calico in the green hood, is a hero.</p>
    <div className={styles.row}><button className={styles.bigBtn} onClick={() => setScreen('play')}>Keep adventuring</button><Link className={styles.back} to="/">← GameHub</Link></div>
  </div></div>
  return <div className={styles.page}><div className={styles.center}>
    <div className={styles.big}>🐈</div>
    <h1 className={styles.logo}>TAILBOUND</h1>
    <p className={styles.sub}>Adventures in the Thistlewood Isles</p>
    <p className={styles.blurb}>Pip is a small calico cat with a big green hood and an even bigger sense of adventure. Explore meadows, deserts, snowfields and swamps; help the townsfolk; learn spells; and face the Shadow Hound of Gloomfang Keep.</p>
    {save && <button className={styles.bigBtn} onClick={() => setScreen('play')}>Continue <small>(Level {save.level} · {save.gold} gold · {Object.keys(save.cleared).length}/4 dungeons)</small></button>}
    <button className={save ? styles.btn : styles.bigBtn} onClick={() => { const s = newSave('Pip'); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }}>{save ? 'New adventure' : 'Begin the adventure'}</button>
    <p className={styles.controls}>WASD / arrows move · J or left click attack (3-hit combo) · Space roll · 1-4 spells · R potion · E talk / open · Q quests · I gear · M map · the mouse aims</p>
    <Link className={styles.back} to="/">← Back to GameHub</Link>
  </div></div>
}

function Play({ save, onQuit, onWin }) {
  const canvasRef = useRef(null), gameRef = useRef(null), keys = useRef(new Set()), prev = useRef(new Set()), tapped = useRef(new Set()), mouse = useRef({ aim: false, down: false, tap: false })
  const [modal, setModal] = useState(null)
  const [banner, setBanner] = useState(null)
  const [hud, setHud] = useState(null)
  const [, force] = useState(0)
  const modalRef = useRef(null); modalRef.current = modal
  const showBanner = (b, ms = 2500) => { setBanner(b); setTimeout(() => setBanner(x => x === b ? null : x), ms) }
  useEffect(() => {
    const cv = canvasRef.current, ctx = setupCanvas(cv, VW, VH)
    const game = createTailbound(save, (e) => {
      if (e.type === 'sfx') SFX[e.s]?.()
      else if (e.type === 'area') showBanner({ big: e.name })
      else if (e.type === 'level') showBanner({ big: `LEVEL ${e.level}!`, small: 'Stronger, tougher, more magic!' }, 3000)
      else if (e.type === 'board' || e.type === 'elder' || e.type === 'shop') setModal({ kind: e.type, town: e.town })
      else if (e.type === 'loot') showBanner({ big: 'Treasure!', small: e.items.join(' · ') }, 3500)
      else if (e.type === 'dead') setTimeout(() => setModal({ kind: 'dead', lost: e.lost }), 500)
      else if (e.type === 'boss') showBanner({ big: e.name, boss: true }, 3000)
      else if (e.type === 'bossDown') { showBanner({ big: `${e.name} is defeated!`, small: 'Open the treasure chest, then take the glowing exit.' }, 4000); earn('tailbound-' + e.name.replace(/\W/g, ''), 15) }
      else if (e.type === 'win') { earn('tailbound-win', 50); setTimeout(onWin, 2500) }
    })
    gameRef.current = game; if (import.meta.env.DEV) window.__tailbound = game
    const down = (e) => {
      if (modalRef.current && e.code !== 'Escape') { if (e.code === 'KeyQ' && modalRef.current.kind === 'quests') setModal(null); if (e.code === 'KeyM' && modalRef.current.kind === 'map') setModal(null); if (e.code === 'KeyI' && modalRef.current.kind === 'gear') setModal(null); return }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault()
      keys.current.add(e.code); if (!e.repeat) tapped.current.add(e.code)
      if (e.code === 'KeyQ') setModal({ kind: 'quests' }); if (e.code === 'KeyM') setModal({ kind: 'map' }); if (e.code === 'KeyI') setModal({ kind: 'gear' }); if (e.code === 'Escape') setModal(m => m ? null : { kind: 'pause' })
    }
    const up = (e) => keys.current.delete(e.code)
    const mmove = (e) => { const r = cv.getBoundingClientRect(); const G = game.G; G.aim = { x: (e.clientX - r.left) / r.width * VW + G.cam.x, y: (e.clientY - r.top) / r.height * VH + G.cam.y }; mouse.current.aim = true }
    const mdown = (e) => { if (e.button === 0) mouse.current.tap = true }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); cv.addEventListener('mousemove', mmove); cv.addEventListener('mousedown', mdown)
    let t = 0
    const stop = fixedLoop(() => {
      const k = keys.current, pk = prev.current, tp = tapped.current, has = (...c) => c.some(x => k.has(x)), pressed = (...c) => c.some(x => tp.has(x) || (k.has(x) && !pk.has(x)))
      const I = { left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), up: has('ArrowUp', 'KeyW'), down: has('ArrowDown', 'KeyS'), attackPressed: pressed('KeyJ', 'KeyX') || mouse.current.tap, rollPressed: pressed('Space', 'ShiftLeft', 'KeyK'),
        interactPressed: pressed('KeyE', 'Enter'), potionPressed: pressed('KeyR'), mouseAim: mouse.current.aim, spell_mend: pressed('Digit1'), spell_firebolt: pressed('Digit2'), spell_frost: pressed('Digit3'), spell_thunder: pressed('Digit4') }
      prev.current = new Set(k); tapped.current = new Set(); mouse.current.tap = false
      if (I.left || I.right || I.up || I.down) mouse.current.aim = false
      game.G.paused = !!modalRef.current
      game.step(I); t++
      if (t % 6 === 0) { const s = game.S(), p = game.G.p; setHud({ hp: Math.ceil(p.hp), maxHp: s.maxHp, mp: Math.floor(p.mp), maxMp: s.maxMp, level: save.level, xp: save.xp, next: xpNext(save.level), gold: save.gold, potions: save.potions, spells: save.spells, boss: game.G.boss ? { name: game.G.boss.name, hp: game.G.boss.hp, max: game.G.boss.max } : null, msg: game.G.msgT > 0 ? game.G.msg : null }) }
    }, () => { ctx.resetFrame(); draw(ctx, game, t) })
    return () => { stop?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); game.write(); if (window.__tailbound === game) delete window.__tailbound }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = gameRef.current, close = () => setModal(null), rer = () => force(x => x + 1)
  const pct = (a, b) => `${Math.max(0, Math.min(100, a / b * 100))}%`
  return <div className={styles.play}>
    <canvas ref={canvasRef} className={styles.canvas} />
    {hud && <>
      <div className={styles.hud}>
        <div className={styles.lv}>Lv {hud.level}</div>
        <div className={styles.bar}><i className={styles.hp} style={{ width: pct(hud.hp, hud.maxHp) }} /><span>❤️ {hud.hp}/{hud.maxHp}</span></div>
        <div className={styles.bar}><i className={styles.mp} style={{ width: pct(hud.mp, hud.maxMp) }} /><span>✨ {hud.mp}/{hud.maxMp}</span></div>
        <div className={styles.xpbar}><i style={{ width: pct(hud.xp, hud.next) }} /></div>
        <div className={styles.gold}>🪙 {hud.gold} · 🧪 {hud.potions} (R)</div>
      </div>
      <div className={styles.spells}>{Object.entries(SPELLS).map(([id, s]) => <div key={id} className={`${styles.spell} ${hud.spells.includes(id) ? '' : styles.spellLocked}`} title={s.desc}><small>{s.key}</small><b style={{ color: s.color }}>{hud.spells.includes(id) ? s.name : '???'}</b><em>{s.mp} MP</em></div>)}</div>
      {hud.boss && <div className={styles.boss}><b>{hud.boss.name}</b><div><i style={{ width: pct(hud.boss.hp, hud.boss.max) }} /></div></div>}
      {hud.msg && <div className={styles.msg}>{hud.msg}</div>}
    </>}
    {banner && <div className={`${styles.banner} ${banner.boss ? styles.bannerBoss : ''}`}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    <div className={styles.menuBtns}><button onClick={() => setModal({ kind: 'quests' })}>📜 Quests</button><button onClick={() => setModal({ kind: 'gear' })}>🎒 Gear</button><button onClick={() => setModal({ kind: 'map' })}>🗺️ Map</button><button onClick={() => setModal({ kind: 'pause' })}>❚❚</button></div>
    {modal && g && <div className={styles.modalWrap} onClick={(e) => { if (e.target === e.currentTarget && modal.kind !== 'dead') close() }}><div className={styles.modal}>
      {modal.kind === 'board' && <Board g={g} town={modal.town} rer={rer} close={close} />}
      {modal.kind === 'elder' && <Elder g={g} town={modal.town} rer={rer} close={close} />}
      {modal.kind === 'shop' && <Shop g={g} town={modal.town} rer={rer} close={close} />}
      {modal.kind === 'quests' && <QuestLog g={g} close={close} />}
      {modal.kind === 'gear' && <Gear g={g} rer={rer} close={close} />}
      {modal.kind === 'map' && <WorldMap g={g} close={close} />}
      {modal.kind === 'pause' && <><h2>Paused</h2><p className={styles.small}>WASD / arrows move · J or left click to attack (third hit is a big one) · Space to roll through attacks · 1 Mend, 2 Firebolt, 3 Frost Ring, 4 Thunder · R drink a potion · E talk / open · the mouse aims your attacks</p><div className={styles.row}><button className={styles.bigBtn} onClick={close}>Resume</button><button className={styles.btn} onClick={() => { g.write(); onQuit() }}>Save &amp; quit</button></div></>}
      {modal.kind === 'dead' && <><h2>Pip fainted!</h2><p>You wake up at the inn in {TOWNS[g.G.save.lastTown].name}.{modal.lost ? ` You dropped ${modal.lost} gold.` : ''}</p><button className={styles.bigBtn} onClick={() => { g.respawn(); close() }}>Wake up</button></>}
    </div></div>}
  </div>
}

// the quest board: quests from this town
function Board({ g, town, rer, close }) {
  const save = g.G.save, list = Object.entries(QUESTS).filter(([, q]) => q.town === town && !q.needsAll)
  return <><h2>{TOWNS[town].name} Quest Board</h2>
    {list.map(([id, q]) => <QuestCard key={id} g={g} id={id} q={q} rer={rer} />)}
    {list.every(([id]) => save.quests[id] === 'done') && <p className={styles.small}>All done here! Try another town.</p>}
    <button className={styles.btn} onClick={close}>Close</button></>
}
function QuestCard({ g, id, q, rer }) {
  const save = g.G.save, st = save.quests[id], [got, setGot] = useState(null)
  const progress = q.kill ? `${save.quests[id + '#'] || 0}/${q.need}` : q.collect ? `${Object.keys(save.items).filter(x => x.startsWith('gg')).length}/${q.need}` : ''
  return <div className={styles.quest}>
    <b>{q.title}</b> <small>from {q.giver}</small>
    <p>“{q.text}”</p>
    {got ? <p className={styles.ok}>{q.rewardText ? q.rewardText + ' ' : ''}You got: {got.join(', ')}!</p>
      : !st ? <button className={styles.btn} onClick={() => { g.acceptQuest(id); rer() }}>Accept</button>
      : st === 'active' ? <span className={styles.small}>In progress {progress}</span>
      : st === 'ready' ? <button className={styles.bigBtn} onClick={() => { setGot(g.finishQuest(id)); rer() }}>Turn in ✓</button>
      : <span className={styles.ok}>✓ Done</span>}
  </div>
}
// the townsfolk: each town's elder has a word (and Frostpaw's has the final quest)
function Elder({ g, town, rer, close }) {
  const save = g.G.save, lines = { mossbrook: ['Mayor Bristle the hedgehog', 'Welcome to Mossbrook, little traveller! Check the quest board: there\'s always someone who needs a paw. Mrs. Hazel and Old Thistle the owl live just down the lane, too.'], dunetail: ['Trader Quill the fox', 'Dunetail! Finest market in the isles. Mind the scorpions out in the dunes, and whatever is rumbling under those old ruins.'], frostpaw: ['Elder Pebble the badger', 'Brr! Come in, come in. Things have been dark lately. Something in the far north-east is sending monsters our way.'] }[town]
  const all3 = save.cleared.ratcave && save.cleared.sunruins && save.cleared.frostcave
  const extra = town === 'mossbrook' ? ['kitten', 'soup'] : town === 'frostpaw' && all3 ? ['hound'] : []
  return <><h2>{lines[0]}</h2><p>“{lines[1]}”</p>
    {extra.map(id => <QuestCard key={id} g={g} id={id} q={QUESTS[id]} rer={rer} />)}
    {town === 'frostpaw' && !all3 && <p className={styles.small}>“Come back when you've beaten the monsters in the three dungeons. Then we'll talk about the Keep.”</p>}
    <button className={styles.btn} onClick={close}>Goodbye</button></>
}
function Shop({ g, town, rer, close }) {
  const save = g.G.save, sh = SHOPS[town]
  return <><h2>{TOWNS[town].name} Shop</h2><p>🪙 {save.gold} gold</p>
    <div className={styles.shopGrid}>
      {sh.weapons.map(id => { const w = WEAPONS.find(x => x.id === id), price = devPrice(w.price); return <div key={id} className={styles.item}><b>⚔️ {w.name}</b><small>Attack {w.atk}</small><button className={styles.btn} disabled={save.owned[id] || save.gold < price} onClick={() => { g.buy('w', id); rer() }}>{save.owned[id] ? 'Owned' : `${price} gold`}</button></div> })}
      {sh.armors.map(id => { const a = ARMORS.find(x => x.id === id), price = devPrice(a.price); return <div key={id} className={styles.item}><b>🛡️ {a.name}</b><small>Defence {a.def}</small><button className={styles.btn} disabled={save.owned[id] || save.gold < price} onClick={() => { g.buy('a', id); rer() }}>{save.owned[id] ? 'Owned' : `${price} gold`}</button></div> })}
      <div className={styles.item}><b>🧪 Potion</b><small>Heals half your health (R). You have {save.potions}.</small><button className={styles.btn} disabled={save.gold < 15} onClick={() => { g.buyPotion(); rer() }}>15 gold</button></div>
    </div>
    <button className={styles.btn} onClick={close}>Close</button></>
}
function QuestLog({ g, close }) {
  const save = g.G.save, list = Object.entries(QUESTS).filter(([id]) => save.quests[id])
  return <><h2>Quests</h2>
    {list.length === 0 && <p className={styles.small}>No quests yet. Visit the quest board in Mossbrook!</p>}
    {list.map(([id, q]) => { const st = save.quests[id], where = q.dungeon ? DUNGEONS[q.dungeon].name : TOWNS[q.town].name; return <div key={id} className={`${styles.quest} ${st === 'done' ? styles.done : ''}`}><b>{st === 'done' ? '✓ ' : st === 'ready' ? '⭐ ' : '• '}{q.title}</b><small>{st === 'ready' ? `Done! Go back to ${q.giver} in ${TOWNS[q.town].name}.` : st === 'done' ? 'Complete' : q.kill ? `Defeat ${q.need} (${save.quests[id + '#'] || 0} so far)` : q.dungeon ? `Defeat the boss of ${where}` : q.find ? 'Search the forest north of Mossbrook' : 'Find them in the swamp (south-west)'}</small></div> })}
    <button className={styles.btn} onClick={close}>Close</button></>
}
function Gear({ g, rer, close }) {
  const save = g.G.save, s = stats(save)
  return <><h2>Pip's Gear</h2>
    <p>❤️ {s.maxHp} health · ✨ {s.maxMp} magic · ⚔️ {s.atk} attack · 🛡️ {s.def} defence</p>
    <div className={styles.shopGrid}>
      {WEAPONS.filter(w => save.owned[w.id]).map(w => <div key={w.id} className={styles.item}><b>⚔️ {w.name}</b><small>Attack {w.atk}</small><button className={styles.btn} disabled={save.weapon === w.id} onClick={() => { g.equip('w', w.id); rer() }}>{save.weapon === w.id ? 'Equipped' : 'Equip'}</button></div>)}
      {ARMORS.filter(a => save.owned[a.id]).map(a => <div key={a.id} className={styles.item}><b>🛡️ {a.name}</b><small>Defence {a.def}</small><button className={styles.btn} disabled={save.armor === a.id} onClick={() => { g.equip('a', a.id); rer() }}>{save.armor === a.id ? 'Equipped' : 'Equip'}</button></div>)}
    </div>
    <p className={styles.small}>Spells: {save.spells.map(id => SPELLS[id].name).join(', ')}</p>
    <button className={styles.btn} onClick={close}>Close</button></>
}
function WorldMap({ g, close }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, x = c.getContext('2d'), s = 4, G = g.G
    const col = ['#3a8ac8', '#e8d49a', '#7ac25a', '#4a9a3a', '#eef4fa', '#6a8a5a', '#c8a878', '#e8c47a', '#d8c098', '#a07a4a']
    for (let y = 0; y < MH; y++) for (let xx = 0; xx < MW; xx++) { x.fillStyle = col[G.map[y * MW + xx]]; x.fillRect(xx * s, y * s, s, s) }
    x.font = 'bold 12px system-ui'; x.textAlign = 'center'
    for (const t of Object.values(TOWNS)) { x.fillStyle = '#c84a3a'; x.fillRect(t.x * s - 5, t.y * s - 5, 10, 10); x.fillStyle = '#000'; x.fillText(t.name, t.x * s + 1, t.y * s - 9); x.fillStyle = '#fff'; x.fillText(t.name, t.x * s, t.y * s - 10) }
    for (const [id, d] of Object.entries(DUNGEONS)) { x.fillStyle = G.save.cleared[id] ? '#7aff9a' : '#2a1a3a'; x.beginPath(); x.arc(d.x * s, d.y * s, 6, 0, 7); x.fill(); x.fillStyle = '#000'; x.fillText(d.name, d.x * s + 1, d.y * s + 19); x.fillStyle = '#fff'; x.fillText(d.name, d.x * s, d.y * s + 18) }
    if (G.mode === 'world') { x.fillStyle = '#ffd84a'; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.arc(G.p.x / TILE * s, G.p.y / TILE * s, 6, 0, 7); x.fill(); x.stroke() }
  }, [g])
  return <><h2>The Thistlewood Isles</h2><canvas ref={ref} width={MW * 4} height={MH * 4} className={styles.map} /><button className={styles.btn} onClick={close}>Close</button></>
}
