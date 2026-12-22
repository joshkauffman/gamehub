// ── Glow Bug Galaxy ────────────────────────────────────────────────────
// Designed by a kid in Game Maker's Quest: "You are a glow wizard who has to
// fight monsters by card-based battles." First-person pixel 3D, card battles,
// a big open world, an underground, room-code multiplayer. Very funny.
import { useEffect, useRef, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import styles from './GlowBugGalaxy.module.css'
import { SAVE_KEY, CARDS, PLAYER_CARDS, DIFFICULTY, BIOMES, MONSTERS, CAPTAINS, CARD_MASTER, POWERS, HATS, ROBES, WANDS, EFFECTS, VEHICLES, HOUSES, PETS, SKILLS, SHOP_CARDS, RIDDLES, CHEATS, PRESET_DECKS } from './data.js'
import { createGame, newSave, xpFor } from './game.js'
import { createView } from './view.js'
import { createBattle, play, endTurn, aiChoose, cardCost, canPlay, boardFull, bestLane } from './battle.js'
import { biomeAt, overH } from './world.js'
import { dataUrl, MONSTER_ART, cardArt } from './sprites.js'
import { audio, sfx, setMusic, stopMusic, setMuted, isMuted } from './sound.js'
import { hostRoom, joinRoom } from './net.js'
import { earn } from '../../hub/coins.js'
import { PIXEL_PETS, activePixelPet, pixelPetPower } from '../../hub/pixelPet.js'
import { devPrice, UNLOCK_ALL } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.diff ? s : null } catch { return null } }
const writeSave = (s) => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* full */ } }
const NAMES = ['Nova', 'Glimmer', 'Sparky', 'Lumi', 'Zap', 'Twinkle', 'Bolt', 'Wisp']

export default function GlowBugGalaxy() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [online, setOnline] = useState(null) // { mode: 'host' } or { mode: 'join', code }
  const [muted, setMute] = useState(isMuted())
  useEffect(() => () => stopMusic(), [])
  if (screen === 'setup') return <Setup onDone={(s) => { writeSave(s); setSave(s); setScreen('play') }} onBack={() => setScreen('title')} />
  if (screen === 'play' && save) return <Play save={save} online={online} onQuit={() => { stopMusic(); setSave(loadSave()); setOnline(null); setScreen('title') }} />
  return <div className={styles.page}><div className={styles.title}>
    <TitleArt name={save?.name || 'Nova'} />
    <div className={styles.titleBtns}>
      {save && <button className={styles.big} onClick={() => { audio(); setScreen('play') }}>▶ Continue <small>{save.name} · Level {save.level} · ⭐ {save.stars} · 🪙 {save.coins}</small></button>}
      <button className={save ? styles.btn : styles.big} onClick={() => { audio(); setScreen('setup') }}>{save ? 'New game' : '▶ Start'}</button>
      {save && <OnlineButtons onGo={(o) => { audio(); setOnline(o); setScreen('play') }} />}
      <button className={styles.btn} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
    </div>
    <p className={styles.blurb}>You are <b>{save?.name || 'Nova'}</b>, a little glow wizard made of light, with robes and horns. You wake up one morning and… your house is GONE. Just a big glowing footprint. Explore a whole galaxy of lands, fight monsters in <b>card battles</b>, collect cards, beat the four Card Captains, and become the BEST CARD HAVER of all time.</p>
    <Controls />
    <Link className={styles.back} to="/">← Back to GameHub</Link>
  </div></div>
}
function OnlineButtons({ onGo }) {
  const [code, setCode] = useState('')
  return <div className={styles.onlineRow}>
    <button className={styles.btn} onClick={() => onGo({ mode: 'host' })}>🌐 Host a room</button>
    <input className={styles.codeIn} value={code} maxLength={4} placeholder="CODE" onChange={(e) => setCode(e.target.value.toUpperCase())} aria-label="Room code" />
    <button className={styles.btn} disabled={code.length !== 4} onClick={() => onGo({ mode: 'join', code })}>Join</button>
  </div>
}
function Controls() {
  return <div className={styles.controls}>
    <span><b>W A S D</b> walk · <b>mouse</b> look (or <b>← →</b> turn) · <b>Space</b> jump (hold to fly or swim) · <b>Shift</b> run</span>
    <span><b>E</b> talk, open, use · <b>Tab</b> cards &amp; menu · <b>M</b> map · <b>P</b> pause</span>
    <span>In battles: <b>click a card</b> to play it, then <b>End turn</b>.</span>
  </div>
}
// the title screen: the hero standing on a hill at sunset, with the game's name in the sky
function TitleArt({ name }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'); g.imageSmoothingEnabled = false
    const nova = new Image(); nova.src = dataUrl('nova')
    let raf = 0, t = 0
    const loop = () => {
      t++
      const W = c.width, H = c.height
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0a2040'); sky.addColorStop(0.45, '#1a6a9a'); sky.addColorStop(0.75, '#ff7a6a'); sky.addColorStop(1, '#f8e8a8'); g.fillStyle = sky; g.fillRect(0, 0, W, H)
      for (let i = 0; i < 40; i++) { const x = (i * 53) % W, y = (i * 29) % (H * 0.4); if ((t / 20 + i) % 7 > 1) { g.fillStyle = '#f8e8a8'; g.fillRect(x, y, 1, 1) } }
      g.fillStyle = '#ffd07a'; g.beginPath(); g.arc(W * 0.72, H * 0.74, 14, 0, 7); g.fill()
      g.fillStyle = '#1a3a3a'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.82); g.quadraticCurveTo(W * 0.35, H * 0.62, W * 0.7, H * 0.86); g.lineTo(W, H * 0.8); g.lineTo(W, H); g.fill()
      g.fillStyle = '#0e2626'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.9); g.quadraticCurveTo(W * 0.6, H * 0.78, W, H * 0.92); g.lineTo(W, H); g.fill()
      if (nova.complete) { const bob = Math.round(Math.sin(t * 0.05)); g.drawImage(nova, W * 0.33 - 16, H * 0.69 - 30 + bob, 32, 32) }
      g.fillStyle = 'rgba(255,248,180,0.4)'; g.beginPath(); g.arc(W * 0.33 - 18, H * 0.69 - 18 + Math.sin(t * 0.07) * 3, 4, 0, 7); g.fill()
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])
  return <div className={styles.titleArt}>
    <canvas ref={ref} width={320} height={180} />
    <h1 className={styles.logo}><span>GLOW BUG</span><span>GALAXY</span></h1>
    <span className={styles.who}>starring {name}</span>
  </div>
}
function Setup({ onDone, onBack }) {
  const [name, setName] = useState('Nova'), [diff, setDiff] = useState('normal'), [preset, setPreset] = useState('glow')
  return <div className={styles.page}><div className={styles.panelWide}>
    <h2>Make your glow wizard</h2>
    <div className={styles.field}><label htmlFor="gbg-name">Your name</label><input id="gbg-name" className={styles.textIn} value={name} maxLength={14} onChange={(e) => setName(e.target.value)} />
      <div className={styles.row}>{NAMES.map(n => <button key={n} className={styles.chip} onClick={() => setName(n)}>{n}</button>)}</div></div>
    <h3>Pick how hard it is</h3>
    <div className={styles.grid}>{Object.entries(DIFFICULTY).map(([id, d]) => <button key={id} className={`${styles.pick} ${diff === id ? styles.on : ''}`} onClick={() => setDiff(id)}><span className={styles.picEm}>{d.icon}</span><b>{d.name}</b><small>{d.desc}</small><small>❤️ {d.hp} health</small></button>)}</div>
    <h3>Pick your starting deck</h3><p className={styles.small}>Your cards are little monsters that fight for you! (You can change decks any time in the 🃏 Deck menu.)</p>
    <PresetPicker value={preset} onPick={setPreset} />
    <div className={styles.row}><button className={styles.btn} onClick={onBack}>← Back</button><button className={styles.big} onClick={() => onDone(newSave(name.trim() || 'Nova', diff, preset))}>Let's GLOW!</button></div>
  </div></div>
}

// ── playing ──
function Play({ save, online, onQuit }) {
  const mountRef = useRef(null), gameRef = useRef(null), viewRef = useRef(null), netRef = useRef(null), timers = useRef([])
  const [modal, setModal] = useState(save.wins || save.coins ? null : { intro: true })
  const [locked, setLocked] = useState(false), [msgs, setMsgs] = useState([]), [banner, setBanner] = useState(null), [hint, setHint] = useState(null), [hurtT, setHurtT] = useState(0)
  const [netInfo, setNetInfo] = useState(online ? { status: 'Connecting…', code: online.code || '', players: 0 } : null)
  const [, force] = useState(0)
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  const addMsg = (text) => { const m = { id: Math.random(), text }; setMsgs(l => [...l.slice(-2), m]); later(() => setMsgs(l => l.filter(x => x !== m)), 6500) }
  const show = (b, ms = 2600) => { setBanner(b); later(() => setBanner(x => x === b ? null : x), ms) }
  const pending = useRef([])
  const queue = (m) => setModal(cur => { if (cur) { pending.current.push(m); return cur } return m })
  const close = () => { const next = pending.current.shift() || null; setModal(next); if (!next) viewRef.current?.lock() }
  useEffect(() => {
    const G = createGame(save, (e) => {
      if (e.type === 'sfx') sfx[e.s]?.()
      else if (e.type === 'msg') addMsg(e.text)
      else if (e.type === 'hurt') setHurtT(Date.now())
      else if (e.type === 'battle') setModal({ battle: e.foe })
      else if (e.type === 'captain') setModal({ preBattle: { kind: 'captain', id: e.id } })
      else if (e.type === 'master') setModal({ preBattle: { kind: 'master' } })
      else if (e.type === 'shop') setModal('shop')
      else if (e.type === 'home') setModal('home')
      else if (e.type === 'riddle') setModal('riddle')
      else if (e.type === 'rest') setModal({ rest: e.id })
      else if (e.type === 'knocked') later(() => setModal('knocked'), 400)
      else if (e.type === 'power') { queue({ power: e.id, captain: e.captain }); earn('glowbug-captain-' + e.captain, 25) }
      else if (e.type === 'reward') queue({ reward: e })
      else if (e.type === 'chest') queue({ chest: e.card })
      else if (e.type === 'levelup') show({ big: `LEVEL ${e.level}!`, small: '+3 max health' + (e.level % 2 === 0 ? ', +1 gem' : '') }, 2600)
      else if (e.type === 'star') { show({ big: '⭐ A STAR! ⭐', small: `${e.n} of ${e.total} found` }, 2400); if (e.n === e.total) earn('glowbug-allstars', 60) }
      else if (e.type === 'solved') show({ big: '🧩 PUZZLE SOLVED!', small: '' }, 2000)
      else if (e.type === 'zone') setMusic(e.zone === 'under' ? 10 : 0)
      else if (e.type === 'beatMaster') { earn('glowbug-cardmaster', 80); queue('ending') }
    }, { dev: UNLOCK_ALL })
    const V = createView(mountRef.current, G, { onLock: setLocked, onStep: () => onStep(G) })
    gameRef.current = G; viewRef.current = V; if (import.meta.env.DEV) window.__glowbug = G
    setMusic(G.S.p.zone === 'under' ? 10 : 0)
    const hud = setInterval(() => { force(x => x + 1); setHint(G.hint()); const b = biomeAt(G.S.p.zone, G.S.p.x, G.S.p.z); if (!modalRef.current?.battle) setMusic(G.S.p.y > 20 && G.S.p.zone === 'over' ? 9 : BIOMES[b].music) }, 200)
    // ── online ──
    if (online) {
      const onMessage = (m) => {
        if (m.t === 'pos') { G.S.others[m.from] = { ...m, at: Date.now() } }
        else if (m.t === 'gone') delete G.S.others[m.from]
        else if (m.t === 'duel') queue({ duelAsk: m })
        else if (m.t === 'duelOk') setModal({ battle: { kind: 'pvp' }, pvp: { seed: m.seed, side: 'a', other: m.from, a: m.yourSpec, b: m.spec, name: m.name } })
        else if (m.t === 'duelNo') addMsg(`${m.name || 'They'} said no to a duel. Maybe later!`)
        else if (m.t === 'duelMove') duelMoves.current.push(m)
        else if (m.t === 'hello') addMsg(`👋 ${m.name} joined the room!`)
      }
      const net = online.mode === 'host'
        ? hostRoom({ onReady: (code) => setNetInfo({ status: 'Room open', code, players: 0 }), onJoin: () => setNetInfo(n => ({ ...n, players: (n?.players || 0) + 1 })), onLeave: (id) => { delete G.S.others[id]; setNetInfo(n => ({ ...n, players: Math.max(0, (n?.players || 1) - 1) })) }, onMessage, onError: () => setNetInfo(n => ({ ...n, status: 'Online play isn\'t working right now' })) })
        : joinRoom(online.code, { onOpen: () => { setNetInfo({ status: 'Joined!', code: online.code, players: 1 }); net.send({ t: 'hello', name: save.name }) }, onMessage, onClose: () => setNetInfo(n => ({ ...n, status: 'The room closed' })), onError: () => setNetInfo({ status: 'Couldn\'t find that room. Check the code!', code: online.code, players: 0 }) })
      netRef.current = net
    }
    return () => { clearInterval(hud); timers.current.forEach(clearTimeout); V.destroy(); G.write(); netRef.current?.close(); if (window.__glowbug === G) delete window.__glowbug }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const modalRef = useRef(null); modalRef.current = modal
  const duelMoves = useRef([])
  const lastSend = useRef(0)
  const onStep = (G) => { const net = netRef.current; if (!net) return; const now = performance.now(); if (now - lastSend.current > 125) { lastSend.current = now; const p = G.S.p; net.send({ t: 'pos', name: save.name, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), zone: p.zone, robe: save.robe }) } for (const [id, o] of Object.entries(G.S.others)) if (Date.now() - o.at > 6000) delete G.S.others[id] }
  const paused = !!modal || !locked
  useEffect(() => { viewRef.current?.setPaused(paused); if (gameRef.current) gameRef.current.S.paused = paused || !!modal?.battle }, [paused, modal])
  useEffect(() => { const k = (e) => {
    if (e.code === 'Tab') { e.preventDefault(); if (!modal) setModal({ menu: 'deck' }); else if (modal?.menu) close() }
    else if (e.code === 'KeyM' && !modal) setModal({ menu: 'map' })
    else if ((e.code === 'KeyP' || e.code === 'Escape') && !modal && locked) setModal({ menu: 'help' })
    else if (e.code === 'Escape' && (modal?.menu || modal === 'shop' || modal === 'home')) close()
  }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  const G = gameRef.current, sv = save
  if (!G) return <div className={styles.play}><div ref={mountRef} className={styles.mount} /></div>
  const p = G.S.p, biome = biomeAt(p.zone, p.x, p.z), maxHp = G.maxHp()
  const startFoe = (foe) => setModal({ battle: foe })
  const finishBattle = (win, foe) => { if (foe.ranAway) { G.S.invuln = 240; G.S.paused = false; setModal(null); addMsg('You ran away! (Bloop ran away even faster.)'); later(() => viewRef.current?.lock(), 50); return } if (foe.kind === 'pvp') { if (win) { sv.coins += 10; G.write() } setModal(null); later(() => viewRef.current?.lock(), 50); return } G.battleDone(win, foe); setModal(m => m?.battle ? (pending.current.shift() || null) : m); later(() => viewRef.current?.lock(), 50) }
  return <div className={styles.play}>
    <div ref={mountRef} className={styles.mount} />
    {/* HUD */}
    <div className={styles.hud}>
      <div className={styles.hp}><b>❤️ {Math.max(0, sv.hp)}</b><small>/ {maxHp}</small></div>
      <div className={styles.stats}><span>🪙 {sv.coins}</span><span>💎 {sv.gems}</span><span>⭐ {sv.stars}/{G.W.starTotal}</span><span>🗝️ {sv.keys}</span><span>🧪 {sv.potions}</span>{sv.seeds > 0 && <span>🌱 {sv.seeds}</span>}{sv.eggs.length > 0 && <span>🥚 {sv.eggs.length}</span>}</div>
      <div className={styles.xp}><span>Lv {sv.level}</span><i><b style={{ width: `${Math.min(100, sv.xp / xpFor(sv.level) * 100)}%` }} /></i></div>
      <div className={styles.powers}>{Object.keys(POWERS).map(k => <span key={k} className={sv.powers[k] ? '' : styles.off} title={POWERS[k].name}>{POWERS[k].icon}</span>)}{sv.pet && <span title={PETS[sv.pet].name}>{PETS[sv.pet].icon}</span>}</div>
    </div>
    <div className={styles.place}><b>{BIOMES[p.y > 20 && p.zone === 'over' ? 'sky' : biome].icon} {BIOMES[p.y > 20 && p.zone === 'over' ? 'sky' : biome].name}</b><small>{timeName(G.S.time)} · {weatherName(G.S.weather)}{netInfo ? ` · 🌐 ${netInfo.code || '…'} (${Object.keys(G.S.others).length + 1} here)` : ''}</small></div>
    <MiniMap G={G} />
    {hint && !paused && <div className={styles.hint}>{hint}</div>}
    {!paused && <div className={styles.cross}>+</div>}
    {G.S.race && <div className={styles.timer}>⏱️ {Math.ceil(G.S.race.t / 60)}s · ring {G.S.race.next + 1} of 8</div>}
    {p.fly < 99 && sv.powers.fly && <div className={styles.flyBar}><i style={{ width: p.fly + '%' }} /></div>}
    <div key={hurtT} className={styles.hurt} />
    <div className={styles.msgs}>{msgs.map(m => <div key={m.id}>{m.text}</div>)}</div>
    {banner && <div className={styles.banner}><b>{banner.big}</b>{banner.small && <small>{banner.small}</small>}</div>}
    {!modal && !locked && <div className={styles.modalWrap} onClick={() => viewRef.current?.lock()}><div className={styles.panel}><h2>Paused</h2><p>Click to look around with the mouse.</p><Controls /><div className={styles.row}><button className={styles.big} onClick={(e) => { e.stopPropagation(); viewRef.current?.lock() }}>▶ Play</button><button className={styles.btn} onClick={(e) => { e.stopPropagation(); G.write(); onQuit() }}>Save &amp; quit</button></div></div></div>}
    {modal?.intro && <div className={styles.modalWrap}><div className={styles.panel}>
      <img className={styles.portrait} src={dataUrl('bloop')} alt="" /><h2>"BLOOP!"</h2>
      <p>{sv.name} wakes up in the middle of Glow Meadow… and the house is GONE. Just a big, glowing FOOTPRINT where it used to be.</p>
      <p>A little blob of light bounces up. It's <b>Bloop</b>, your best friend (Bloop decided this just now). "Bloop! Bloop bloop!" Which means: <i>"Something huge took your house. Let's go find it. Also, are there snacks?"</i></p>
      <p className={styles.small}>Bump into a monster to start a <b>card battle</b>: your cards are little monsters that fight for you! Visit <b>Shellby's Shop</b> next to you, light <b>lanterns</b> (E) to save, and find the four <b>Card Captains</b> out in the lands.</p>
      <button className={styles.big} onClick={close}>Let's go, Bloop!</button>
    </div></div>}
    {modal?.preBattle && <PreBattle foe={modal.preBattle} onGo={() => startFoe(modal.preBattle)} onNo={close} />}
    {modal?.battle && <Battle key={JSON.stringify(modal.battle) + (modal.pvp?.seed || '')} G={G} foe={modal.battle} pvp={modal.pvp} net={netRef.current} duelMoves={duelMoves} onDone={finishBattle} />}
    {modal?.reward && <div className={styles.modalWrap}><div className={styles.panel}><h2>You WIN!</h2><p>🪙 +{modal.reward.coins} coins · ✨ +{modal.reward.xp} XP</p>{modal.reward.card && <><p>The monster dropped a card!</p><Card id={modal.reward.card} /></>}<button className={styles.big} onClick={close}>Yay!</button></div></div>}
    {modal?.chest && <div className={styles.modalWrap}><div className={styles.panel}><h2>🎁 Treasure!</h2><p>Inside the chest: 15 coins and a card!</p><Card id={modal.chest} /><button className={styles.big} onClick={close}>Ooooh</button></div></div>}
    {modal?.power && <div className={styles.modalWrap}><div className={styles.panel}><img className={styles.portrait} src={dataUrl(modal.captain)} alt="" /><h2>{POWERS[modal.power].icon} New power: {POWERS[modal.power].name}!</h2><p>"{CAPTAINS[modal.captain].lines[1]}"</p><p>{POWERS[modal.power].desc}</p>{Object.keys(CAPTAINS).every(k => sv.badges[k]) && <p><b>All four Card Captains are beaten!</b> The Grumpy Volcano in the north is OPEN. The glowing footprints lead down into its crater…</p>}<button className={styles.big} onClick={close}>Got it!</button></div></div>}
    {modal === 'knocked' && <div className={styles.modalWrap}><div className={styles.panel}><img className={styles.portrait} src={dataUrl('bloop')} alt="" /><h2>Out of glow!</h2><p>Bloop scoops you up and bounces you all the way back to your last lantern. "Bloop." (That means "you'll get them next time".)</p><button className={styles.big} onClick={() => { G.respawn(); close() }}>Try again</button></div></div>}
    {modal?.rest && <Rest G={G} id={modal.rest} onClose={close} />}
    {modal === 'shop' && <Shop G={G} onClose={close} refresh={() => force(x => x + 1)} />}
    {modal === 'home' && <Home G={G} onClose={close} refresh={() => force(x => x + 1)} />}
    {modal === 'riddle' && <Riddle G={G} onClose={close} />}
    {modal?.menu && <Menu G={G} tab={modal.menu} setTab={(t) => setModal({ menu: t })} onClose={close} onQuit={() => { G.write(); onQuit() }} net={netRef.current} netInfo={netInfo} refresh={() => force(x => x + 1)} challenge={(id) => { const seed = Math.floor(Math.random() * 1e9), spec = { ...G.playerSpec(), hp: maxHp }; netRef.current.send({ t: 'duel', to: id, name: sv.name, spec, seed }); addMsg('Challenge sent! Waiting for them to say yes…'); close() }} />}
    {modal?.duelAsk && <div className={styles.modalWrap}><div className={styles.panel}><h2>⚔️ A card duel!</h2><p><b>{modal.duelAsk.name}</b> challenges you to a friendly card duel!</p><div className={styles.row}>
      <button className={styles.big} onClick={() => { const m = modal.duelAsk, mine = { ...G.playerSpec(), hp: maxHp }; netRef.current.send({ t: 'duelOk', to: m.from, seed: m.seed, spec: mine, yourSpec: m.spec, name: sv.name }); setModal({ battle: { kind: 'pvp' }, pvp: { seed: m.seed, side: 'b', other: m.from, a: m.spec, b: mine, name: m.name } }) }}>Let's duel!</button>
      <button className={styles.btn} onClick={() => { netRef.current.send({ t: 'duelNo', to: modal.duelAsk.from, name: sv.name }); close() }}>No thanks</button></div></div></div>}
    {modal === 'ending' && <Ending G={G} onClose={close} />}
  </div>
}
const timeName = (t) => t < 0.2 || t > 0.8 ? '🌙 night' : t < 0.3 ? '🌅 morning' : t > 0.7 ? '🌇 sunset' : '☀️ day'
const weatherName = (w) => ({ clear: 'clear', rain: '🌧️ rain', storm: '⛈️ storm', rainbow: '🌈 rainbow', tornado: '🌪️ TORNADO', frogs: '🐸 raining frogs', cards: '🃏 raining cards', snow: '🌨️ snow' })[w] || w

// ── the minimap ──
let mapImg = null
function MiniMap({ G, big }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), N = c.width, S = G.S, p = S.p
    if (!mapImg) { mapImg = document.createElement('canvas'); mapImg.width = mapImg.height = 150; const m = mapImg.getContext('2d'); for (let y = 0; y < 150; y++) for (let x = 0; x < 150; x++) { const wx = (x - 75) * 2, wz = (y - 75) * 2, h = overH(wx, wz), b = biomeAt('over', wx, wz); let col = BIOMES[b].ground; if (h < -1.2) col = [0.16, 0.54, 0.85]; if (Math.hypot(wx, wz) > 148) col = [0.3, 0.3, 0.34]; m.fillStyle = `rgb(${col.map(v => v * 255 | 0).join(',')})`; m.fillRect(x, y, 1, 1) } }
    g.imageSmoothingEnabled = false
    if (p.zone === 'over') g.drawImage(mapImg, 0, 0, N, N); else { g.fillStyle = '#3a2a2a'; g.fillRect(0, 0, N, N) }
    const k = N / 300, to = (x, z) => [N / 2 + x * k, N / 2 + z * k]
    for (const L of G.W.lanterns) if (L.zone === p.zone) { const [x, y] = to(L.x, L.z); g.fillStyle = G.save.lit[L.id] ? '#ffe066' : '#6a6a7a'; g.fillRect(x - 2, y - 2, 4, 4) }
    for (const n of G.W.npcs) if (n.zone === p.zone && (n.kind === 'captain' || n.kind === 'cardmaster' || n.kind === 'shop')) { const [x, y] = to(n.x, n.z); g.fillStyle = n.kind === 'shop' ? '#3ad8d8' : G.save.badges[n.id] ? '#5ad85a' : '#ff5a5a'; g.fillRect(x - 3, y - 3, 6, 6) }
    for (const o of Object.values(S.others)) if (o.zone === p.zone) { const [x, y] = to(o.x, o.z); g.fillStyle = '#ff7aff'; g.fillRect(x - 2, y - 2, 4, 4) }
    const [px, py] = to(p.x, p.z); g.save(); g.translate(px, py); g.rotate(-p.yaw); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -6); g.lineTo(4, 4); g.lineTo(-4, 4); g.fill(); g.restore()
  })
  return <canvas ref={ref} className={big ? styles.bigMap : styles.minimap} width={big ? 300 : 150} height={big ? 300 : 150} />
}

// ── a card: a little monster ──
function Card({ id, onClick, disabled, cost, small, picked }) {
  const c = CARDS[id]
  return <button className={`${styles.card} ${styles['r_' + c.rarity]} ${small ? styles.cardSmall : ''} ${picked ? styles.picked : ''}`} onClick={onClick} disabled={disabled || !onClick} title={c.text}>
    <span className={styles.cost}>{cost ?? c.cost}</span><img className={styles.cardArt} src={cardArt(id)} alt="" /><b>{c.name}</b>
    <span className={styles.stats2}><i>⚔️{c.atk}</i><i>❤️{c.hp}</i></span>
    {!small && <small>{c.text}</small>}
  </button>
}

// ── before a captain or the Card Master ──
function PreBattle({ foe, onGo, onNo }) {
  const C = foe.kind === 'captain' ? CAPTAINS[foe.id] : CARD_MASTER
  return <div className={styles.modalWrap}><div className={styles.panel}>
    <img className={styles.portrait} src={dataUrl(foe.kind === 'captain' ? foe.id : 'cardmaster')} alt="" /><h2>{C.name}</h2>
    <p>"{C.lines[0]}"</p>{foe.kind === 'master' && <p>"{C.lines[1]}"</p>}
    <p className={styles.small}>{foe.kind === 'captain' ? `A Card Captain! Win and you get the power: ${POWERS[C.power].icon} ${POWERS[C.power].name}.` : 'The FINAL BATTLE. He has ❤️ ' + C.hp + '. Bring your best deck!'}</p>
    <div className={styles.row}><button className={styles.big} onClick={onGo}>⚔️ BATTLE!</button><button className={styles.btn} onClick={onNo}>Not yet</button></div>
  </div></div>
}

// ── LITTLE-MONSTER CARD BATTLE ──
// a little monster standing on its spot
function Mon({ m, onClick, target, hint }) {
  if (!m) return <button className={`${styles.slot} ${target ? styles.slotTarget : ''}`} onClick={onClick} disabled={!onClick}>{target ? <small>{hint || 'put it here!'}</small> : null}</button>
  const tags = [m.kw.fly && '🪽', m.kw.shell && '🛡️', m.kw.thorns && '🌵', m.kw.twice && '✌️', m.kw.regen && '💗', m.dodge && '🌀', m.frozen && '🧊', m.slip && '🍌'].filter(Boolean)
  return <button key={m.uid + '-' + m.hitN} className={`${styles.slot} ${styles.mon} ${m.hitN ? styles.monHit : ''} ${target ? styles.slotTarget : ''}`} onClick={onClick} disabled={!onClick} title={CARDS[m.id]?.text}>
    <img className={styles.monArt} src={cardArt(m.art || m.id)} alt="" /><b>{m.name}</b>
    <span className={styles.stats2}><i>⚔️{m.atk}</i><i className={m.hp < m.maxHp ? styles.lowHp : ''}>❤️{m.hp}</i></span>
    {tags.length > 0 && <span className={styles.tags}>{tags.join('')}</span>}
    {target && <small className={styles.swap}>swap</small>}
  </button>
}
function Battle({ G, foe, pvp, net, duelMoves, onDone }) {
  const [, force] = useState(0)
  const [pick, setPick] = useState(-1)
  const ref = useRef(null)
  if (!ref.current) {
    if (pvp) ref.current = { B: createBattle({ seed: pvp.seed, a: { ...pvp.a, ai: false }, b: { ...pvp.b, ai: false } }), me: pvp.side, foeName: pvp.name }
    else ref.current = { B: createBattle({ seed: Math.floor(Math.random() * 1e9), a: G.playerSpec(), b: G.foeSpec(foe) }), me: 'a' }
    ref.current.bloopUsed = false; ref.current.potionTurn = -1
  }
  const st = ref.current, B = st.B, me = st.me, them = me === 'a' ? 'b' : 'a', F = B.f[me], E = B.f[them]
  const rerender = () => force(x => x + 1)
  useEffect(() => { setMusic(foe.kind === 'master' ? 12 : 11); return () => setMusic(null) }, [foe.kind])
  // the monster's turn (or the other player's moves, online): a steady clock, so screen refreshes can't interrupt it
  useEffect(() => {
    const iv = setInterval(() => {
      if (B.over || B.turn !== them) { st.wait = 1; return }
      if (pvp) { const m = duelMoves.current.shift(); if (!m) return; if (m.i < 0) { endTurn(B, them); sfx.hit() } else { play(B, them, m.i, m.lane); sfx.card() } rerender(); return }
      if (st.wait > 0) { st.wait--; return } // a little pause, so you can see what happens
      const i = aiChoose(B, them)
      if (i < 0) { endTurn(B, them); sfx.hit() } else { play(B, them, i); sfx.card() }
      rerender()
    }, pvp ? 120 : 750)
    return () => clearInterval(iv)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (B.over) sfx[B.winner === me ? 'win' : 'lose']?.() }, [B.over]) // eslint-disable-line react-hooks/exhaustive-deps
  const myTurn = B.turn === me && !B.over
  const full = boardFull(F)
  const place = (i, lane) => {
    if (!canPlay(B, me, i)) return
    const id = F.hand[i]
    if (play(B, me, i, lane)) { if (pvp) net?.send({ t: 'duelMove', to: pvp.other, i, lane }); sfx[CARDS[id].play?.heal ? 'heal' : 'card']?.(); setPick(-1); rerender() }
  }
  // tap a card to pick it up, then tap a spot. (Tap the card again and it finds a good spot by itself.)
  const tapCard = (i) => { if (!myTurn || !canPlay(B, me, i)) return; if (pick === i) place(i, bestLane(B, me)); else { setPick(i); sfx.card() } }
  const tapSpot = (lane) => { if (pick < 0) return; if (F.board[lane] && !full) return; place(pick, lane) }
  const end = () => { if (!myTurn) return; setPick(-1); endTurn(B, me); if (pvp) net?.send({ t: 'duelMove', to: pvp.other, i: -1 }); sfx.hit(); rerender() }
  const potion = () => { if (pvp || G.save.potions <= 0 || st.potionTurn === B.n || !myTurn) return; G.save.potions--; st.potionTurn = B.n; F.hp = Math.min(F.maxHp, F.hp + 12); B.log.push({ side: me, text: `🧪 ${F.name} drinks a potion. +12!` }); sfx.heal(); rerender() }
  const bloopHelp = () => { if (st.bloopUsed || !myTurn) return; st.bloopUsed = true; for (let k = 0; k < 2; k++) { if (!F.deck.length) { F.deck = F.discard; F.discard = [] } const c = F.deck.pop(); if (c) F.hand.push(c) } B.log.push({ side: me, text: '🫠 Bloop helps! Bloop finds you 2 more cards.' }); sfx.heal(); rerender() }
  const foeArt = pvp ? 'nova' : foe.kind === 'monster' ? MONSTER_ART[foe.id] : foe.kind === 'captain' ? foe.id : 'cardmaster'
  const wizTags = (W) => [W.block ? `🛡️ ${W.block}` : null, W.st.burn ? `🔥 ${W.st.burn}` : null, W.st.poison ? `🤢 ${W.st.poison}` : null, W.st.sticky ? '🟢 -glow' : null, W.st.glowup ? `🌟+${W.st.glowup}` : null].filter(Boolean)
  const line = foe.kind === 'monster' ? MONSTERS[foe.id].lines[(B.n + 1) % MONSTERS[foe.id].lines.length] : null
  const picked = pick >= 0 ? CARDS[F.hand[pick]] : null
  return <div className={styles.battle}>
    <div className={styles.foe}>
      <img key={'w' + (E.hitN || 0)} className={`${styles.foeArt} ${E.hp <= 0 ? styles.poof : E.hitN ? styles.wizHit : ''}`} src={dataUrl(foeArt)} alt="" />
      <div className={styles.foeInfo}><b>{E.name}</b><span className={styles.bigHp}>❤️ {E.hp} / {E.maxHp}</span><div className={styles.badges}>{wizTags(E).map(s => <span key={s}>{s}</span>)}</div>{line && <i>"{line}"</i>}</div>
    </div>
    <div className={styles.board}>{E.board.map((m, l) => <Mon key={l} m={m} />)}</div>
    <div className={styles.log}>{B.log.slice(-4).map((l, i) => <div key={B.log.length - 4 + i} className={l.side === me ? styles.logMe : styles.logThem}>{l.text}</div>)}</div>
    <div className={`${styles.board} ${styles.myBoard}`}>{F.board.map((m, l) => <Mon key={l} m={m} target={picked && (!m || full)} hint={l === bestLane(B, me) ? 'good spot!' : null} onClick={picked && (!m || full) ? () => tapSpot(l) : null} />)}</div>
    <div className={styles.me}>
      <div className={styles.meInfo}>
        <img key={'m' + (F.hitN || 0)} className={`${styles.meArt} ${F.hitN ? styles.wizHit : ''}`} src={dataUrl('nova', ROBES[G.save.robe]?.color)} alt="" />
        <b>{F.name}</b><span className={styles.bigHp}>❤️ {F.hp} / {F.maxHp}</span>
        <span className={styles.mana}>{Array.from({ length: Math.max(F.mana, 0) }, (_, i) => <i key={i}>✦</i>)}<small>{F.mana} glow</small></span>
        <div className={styles.badges}>{wizTags(F).map(s => <span key={s}>{s}</span>)}{!pvp && pixelPetPower('glow-bug-galaxy') && <span title={PIXEL_PETS[activePixelPet()].power}>🐾 {PIXEL_PETS[activePixelPet()].name} helps!</span>}</div>
      </div>
      <p className={styles.tip}>{B.over ? '' : !myTurn ? (pvp ? `${st.foeName} is thinking…` : `${E.name}'s turn…`) : picked ? `Now tap a spot for ${picked.icon} ${picked.name}${full ? ' (it swaps with the monster there)' : ''}. Or tap the card again!` : 'Tap a card to call a little monster. At the end of your turn, your monsters ATTACK!'}</p>
      <div className={styles.hand}>{F.hand.map((id, i) => <Card key={i + id + B.n} id={id} cost={cardCost(F, id)} picked={pick === i} disabled={!myTurn || !canPlay(B, me, i)} onClick={() => tapCard(i)} />)}</div>
      <div className={styles.row}>
        {B.over ? <button className={styles.big} onClick={() => onDone(B.winner === me, foe)}>{B.winner === me ? '🏆 You win! Continue' : '💫 Continue'}</button>
          : <><button className={styles.big} disabled={!myTurn} onClick={end}>{myTurn ? '⚔️ ATTACK! (end turn)' : pvp ? `${st.foeName}'s turn…` : 'Their turn…'}</button>
            {!pvp && <button className={styles.btn} disabled={G.save.potions <= 0 || st.potionTurn === B.n || !myTurn} onClick={potion}>🧪 Potion ({G.save.potions})</button>}
            <button className={styles.btn} disabled={st.bloopUsed || !myTurn} onClick={bloopHelp}>🫠 Bloop, help!</button>
            {!pvp && foe.kind === 'monster' && <button className={styles.btn} disabled={!myTurn} onClick={() => onDone(false, { ...foe, ranAway: true })}>🏃 Run away</button>}</>}
      </div>
    </div>
  </div>
}

// ── the lantern: rest, and travel (with the Teleport power) ──
function Rest({ G, id, onClose }) {
  const sv = G.save, L = G.W.lanterns.find(l => l.id === id), lit = G.W.lanterns.filter(l => sv.lit[l.id] && l.id !== id)
  const name = (l) => l.id === 'home' ? 'Glow Meadow' : l.zone === 'under' ? l.name : BIOMES[l.id]?.name || l.name
  return <div className={styles.modalWrap}><div className={styles.panel}>
    <h2>🏮 {name(L)}</h2><p>Your glow is full (❤️ {sv.hp}) and your game is saved here.</p>
    {sv.powers.teleport ? lit.length > 0 && <><p className={styles.small}>🌀 Teleport to another lantern:</p><div className={styles.travel}>{lit.map(l => <button key={l.id} className={styles.btn} onClick={() => { G.travel(l.id); onClose() }}>🏮 {name(l)}</button>)}</div></> : <p className={styles.small}>(Beat Ringmaster Rex in the theme park to learn TELEPORT, and travel between lanterns.)</p>}
    <button className={styles.big} onClick={onClose}>Back to exploring</button>
  </div></div>
}

// ── Shellby's Shop ──
function Shop({ G, onClose, refresh }) {
  const sv = G.save, [tab, setTab] = useState('cards')
  const buy = (kind, id, cost) => { if (G.buy(kind, id, devPrice(cost))) { sfx.buy(); refresh() } }
  const cosmetic = (kind, table, field) => Object.entries(table).map(([id, o]) => { const own = sv.owned[kind]?.includes(id), on = sv[field] === id
    return <div key={id} className={styles.shopRow}><span>{o.icon || (o.color ? <i className={styles.swatch} style={{ background: o.color === 'rainbow' ? 'linear-gradient(90deg,red,orange,yellow,lime,cyan,violet)' : o.color }} /> : '')} <b>{o.name}</b>{o.desc ? <small> · {o.desc}</small> : null}</span>
      {own ? <button className={`${styles.btn} ${on ? styles.on : ''}`} onClick={() => { sv[field] = id; G.write(); refresh() }}>{on ? 'Wearing ✔' : 'Use'}</button> : <button className={styles.btn} disabled={sv.coins < devPrice(o.cost)} onClick={() => buy(kind, id, o.cost)}>🪙 {devPrice(o.cost)}</button>}</div> })
  return <div className={styles.modalWrap}><div className={styles.panelWide}>
    <div className={styles.row}><img className={styles.portraitSm} src={dataUrl('shop')} alt="" /><div><h2>Shellby's Shop</h2><p className={styles.small}>"Welcome, welcome! I'm a snail, so everything here is VERY slowly made. With love." · You have 🪙 {sv.coins}</p></div></div>
    <div className={styles.tabs}>{[['cards', '🃏 Cards'], ['potions', '🧪 Potions'], ['hats', '🎩 Hats'], ['robes', '👘 Robes'], ['wands', '🪄 Wands'], ['effects', '✨ Effects'], ['rides', '🛹 Rides']].map(([id, label]) => <button key={id} className={`${styles.tab} ${tab === id ? styles.on : ''}`} onClick={() => setTab(id)}>{label}</button>)}</div>
    <div className={styles.shopList}>
      {tab === 'cards' && <div className={styles.cardGrid}>{Object.entries(SHOP_CARDS).map(([id, cost]) => <div key={id} className={styles.buyCard}><Card id={id} small /><button className={styles.btn} disabled={sv.coins < devPrice(cost)} onClick={() => buy('card', id, cost)}>🪙 {devPrice(cost)}</button><small>have {sv.cards[id] || 0}</small></div>)}</div>}
      {tab === 'potions' && <div className={styles.shopRow}><span>🧪 <b>Potion</b><small> · drink it in a battle to heal 12</small></span><button className={styles.btn} disabled={sv.coins < devPrice(10)} onClick={() => buy('potion', 'potion', 10)}>🪙 {devPrice(10)}</button></div>}
      {tab === 'hats' && cosmetic('hat', HATS, 'hat')}
      {tab === 'robes' && cosmetic('robe', ROBES, 'robe')}
      {tab === 'wands' && cosmetic('wand', WANDS, 'wand')}
      {tab === 'effects' && cosmetic('effect', EFFECTS, 'effect')}
      {tab === 'rides' && cosmetic('vehicle', VEHICLES, 'vehicle')}
    </div>
    <button className={styles.big} onClick={onClose}>Bye, Shellby!</button>
  </div></div>
}

// ── home: your house, your garden, your eggs ──
function Home({ G, onClose, refresh }) {
  const sv = G.save, [msg, setMsg] = useState('')
  return <div className={styles.modalWrap}><div className={styles.panelWide}>
    <h2>🏡 Home sweet home</h2>
    <h3>Your house</h3><p className={styles.small}>{sv.house === 'ruins' ? 'Something took your house! Build a new one (you can change it any time).' : 'Pick a house style:'}</p>
    <div className={styles.grid}>{Object.entries(HOUSES).map(([id, h]) => { const own = sv.owned.house.includes(id); return <button key={id} className={`${styles.pick} ${sv.house === id ? styles.on : ''}`} disabled={!own && sv.coins < devPrice(h.cost)} onClick={() => { if (!own) { if (!G.buy('house', id, devPrice(h.cost))) return } sv.house = id; G.write(); refresh() }}><b>{h.name}</b><small>{own ? (sv.house === id ? 'Your house ✔' : 'Move in') : `🪙 ${devPrice(h.cost)}`}</small></button> })}</div>
    <h3>🌱 The garden</h3><p className={styles.small}>Plant a glow seed and wait 3 minutes: it grows into a MAGIC ORB (+2 max health). Growing: {sv.garden.filter(g => !g.ready).length} · Ready: {sv.garden.filter(g => g.ready).length}</p>
    <div className={styles.row}><button className={styles.btn} disabled={sv.seeds <= 0} onClick={() => { G.plant(); setMsg('Planted! Come back in 3 minutes.'); refresh() }}>🌱 Plant a seed ({sv.seeds})</button><button className={styles.btn} disabled={!sv.garden.some(g => g.ready)} onClick={() => { G.harvest(); setMsg('A magic orb! +2 max health.'); refresh() }}>🔮 Pick an orb</button></div>
    <h3>🥚 Eggs and pets</h3>
    <div className={styles.row}><button className={styles.btn} disabled={!sv.eggs.length} onClick={() => { const pet = G.hatch(); setMsg(`CRACK! It's a ${PETS[pet].name}!`); refresh() }}>🥚 Hatch an egg ({sv.eggs.length})</button>{sv.pets.map(pid => <button key={pid} className={`${styles.btn} ${sv.pet === pid ? styles.on : ''}`} onClick={() => { sv.pet = pid; G.write(); refresh() }}>{PETS[pid].icon} {PETS[pid].name}</button>)}</div>
    {sv.pet && <p className={styles.small}>{PETS[sv.pet].icon} {PETS[sv.pet].name}: {PETS[sv.pet].perk}</p>}
    {msg && <p><b>{msg}</b></p>}
    <button className={styles.big} onClick={onClose}>Back outside</button>
  </div></div>
}

function Riddle({ G, onClose }) {
  const [R] = useState(() => RIDDLES[Math.floor(Math.random() * RIDDLES.length)]), [ans, setAns] = useState(null)
  return <div className={styles.modalWrap}><div className={styles.panel}>
    <img className={styles.portrait} src={dataUrl('sphinx')} alt="" /><h2>The Sphinx</h2><p>"Answer my riddle, little light, and win a STAR."</p><p><b>{R.q}</b></p>
    <div className={styles.grid}>{R.a.map((a, i) => <button key={a} className={`${styles.pick} ${ans === i ? (i === R.right ? styles.on : styles.wrong) : ''}`} disabled={ans != null} onClick={() => { setAns(i); G.answerRiddle(i === R.right) }}>{a}</button>)}</div>
    <button className={styles.big} onClick={onClose}>{ans == null ? 'Maybe later' : 'OK'}</button>
  </div></div>
}

// ── the menu (Tab) ──
function Menu({ G, tab, setTab, onClose, onQuit, net, netInfo, refresh, challenge }) {
  const sv = G.save
  const TABS = [['deck', '🃏 Deck'], ['skills', '🌳 Skills'], ['me', '🧙 Me'], ['map', '🗺️ Map'], ['online', '🌐 Online'], ['secrets', '🔐 Secrets'], ['help', '❓ Help']]
  return <div className={styles.modalWrap}><div className={styles.panelWide}>
    <div className={styles.tabs}>{TABS.map(([id, label]) => <button key={id} className={`${styles.tab} ${tab === id ? styles.on : ''}`} onClick={() => setTab(id)}>{label}</button>)}</div>
    <div className={styles.menuBody}>
      {tab === 'deck' && <DeckTab G={G} refresh={refresh} />}
      {tab === 'skills' && <><h2>🌳 Skill tree</h2><p className={styles.small}>Spend gems 💎 (you have {sv.gems}). Some skills need another one first.</p><div className={styles.grid}>{SKILLS.map(s => { const have = sv.skills[s.id], ready = !s.needs || sv.skills[s.needs]; return <button key={s.id} className={`${styles.pick} ${have ? styles.on : ''}`} disabled={have || !ready || sv.gems < s.cost} onClick={() => { if (G.learn(s.id)) refresh() }}><span className={styles.picEm}>{s.icon}</span><b>{s.name}</b><small>{s.desc}</small><small>{have ? 'Learned ✔' : ready ? `💎 ${s.cost}` : `needs ${SKILLS.find(x => x.id === s.needs).name}`}</small></button> })}</div></>}
      {tab === 'me' && <><h2>🧙 {sv.name}</h2><img className={styles.portrait} src={dataUrl('nova', ROBES[sv.robe]?.color)} alt="" />
        <p>Level {sv.level} · ❤️ {G.maxHp()} max · {sv.wins} battles won · {Object.values(sv.cards).reduce((a, b) => a + b, 0)} cards</p>
        <p>🎩 {HATS[sv.hat].name} · 👘 {ROBES[sv.robe].name} · 🪄 {WANDS[sv.wand].name} · ✨ {EFFECTS[sv.effect].name} · {VEHICLES[sv.vehicle].icon} {VEHICLES[sv.vehicle].name}{sv.pet ? ` · ${PETS[sv.pet].icon} ${PETS[sv.pet].name}` : ''}</p>
        <p className={styles.small}>Buy new stuff at Shellby's Shop (in the meadow), and change your house at home.</p>
        <h3>Powers</h3><div className={styles.grid}>{Object.entries(POWERS).map(([k, pw]) => <div key={k} className={`${styles.pick} ${sv.powers[k] ? styles.on : styles.locked}`}><span className={styles.picEm}>{pw.icon}</span><b>{pw.name}</b><small>{sv.powers[k] ? pw.desc : '🔒 Beat a Card Captain to learn this.'}</small></div>)}</div>
        <h3>Card Captains</h3><div className={styles.row}>{Object.entries(CAPTAINS).map(([k, c]) => <span key={k} className={styles.chip}>{sv.badges[k] ? '🏅' : '❔'} {c.name} ({BIOMES[c.biome].name})</span>)}</div></>}
      {tab === 'map' && <><h2>🗺️ Map</h2><div className={styles.mapWrap}><MiniMap G={G} big /><div className={styles.legend}><span>⬜ you</span><span style={{ color: '#ffe066' }}>■ lit lanterns</span><span style={{ color: '#ff5a5a' }}>■ Card Captains</span><span style={{ color: '#3ad8d8' }}>■ shop</span>{BIOMES && Object.entries(BIOMES).filter(([k]) => !['sky', 'under'].includes(k)).map(([k, b]) => <span key={k}>{b.icon} {b.name}</span>)}</div></div>
        {sv.powers.teleport && <><h3>🌀 Teleport</h3><div className={styles.travel}>{G.W.lanterns.filter(l => sv.lit[l.id]).map(l => <button key={l.id} className={styles.btn} onClick={() => { G.travel(l.id); onClose() }}>🏮 {l.id === 'home' ? 'Glow Meadow' : l.zone === 'under' ? l.name : BIOMES[l.id]?.name}</button>)}</div></>}</>}
      {tab === 'online' && <><h2>🌐 Online</h2>{!net ? <p>You're playing alone. To play with friends, go back to the title screen and <b>Host a room</b>, or type a friend's 4-letter code and <b>Join</b>.</p> : <>
        <p>Room code: <b className={styles.code}>{netInfo?.code || '…'}</b> · {netInfo?.status}</p><p className={styles.small}>Tell your friends the code! Everyone explores their own world, but you can see each other and have card DUELS.</p>
        <h3>Players here</h3>{Object.entries(G.S.others).length === 0 ? <p className={styles.small}>Nobody else yet…</p> : Object.entries(G.S.others).map(([id, o]) => <div key={id} className={styles.shopRow}><span>🧙 <b>{o.name}</b> <small>({o.zone === G.S.p.zone ? Math.round(Math.hypot(o.x - G.S.p.x, o.z - G.S.p.z)) + ' m away' : 'in the other zone'})</small></span><button className={styles.btn} onClick={() => challenge(id)}>⚔️ Duel</button></div>)}</>}</>}
      {tab === 'secrets' && <SecretsTab G={G} refresh={refresh} />}
      {tab === 'help' && <><h2>❓ How to play</h2><Controls />
        <p className={styles.small}>Bump into monsters to battle them. Your cards are LITTLE MONSTERS that fight for you! Each turn you get glow ✦ (more every turn). Tap a card, then tap one of your 4 spots. When you press ATTACK, each of your monsters attacks the monster across from it (and gets hit back). If the spot across is empty, it bonks the other wizard! 🪽 Flyers zoom over monsters, 🛡️ shells take less damage, 🌵 spikes hurt back. Win new little monsters from battles, chests and the shop, and build your deck in the 🃏 Deck tab, or pick a ready-made deck.</p>
        <p className={styles.small}>Find the four Card Captains (in the Desert, the Beach, the Snow and the Theme Park) to learn DIG, SWIM, FLY and TELEPORT. Beat all four and the Grumpy Volcano opens…</p></>}
    </div>
    <div className={styles.row}><button className={styles.big} onClick={onClose}>Back to the game</button><button className={styles.btn} onClick={onQuit}>Save &amp; quit</button></div>
  </div></div>
}
function PresetPicker({ value, onPick }) {
  return <div className={styles.grid}>{Object.entries(PRESET_DECKS).map(([id, P]) => <button key={id} className={`${styles.pick} ${value === id ? styles.on : ''}`} onClick={() => onPick(id)}>
    <img className={styles.presetArt} src={cardArt(P.deck[0])} alt="" /><b>{P.name}</b><small>{P.desc}</small>
    <span className={styles.presetIcons}>{[...new Set(P.deck)].map(c => <img key={c} src={cardArt(c)} alt={CARDS[c].name} title={CARDS[c].name} />)}</span></button>)}</div>
}
function DeckTab({ G, refresh }) {
  const sv = G.save, counts = {}; for (const id of sv.deck) counts[id] = (counts[id] || 0) + 1
  const owned = PLAYER_CARDS.filter(id => sv.cards[id])
  const [msg, setMsg] = useState('')
  return <><h2>🃏 Your deck ({sv.deck.length} cards)</h2>
    <h3>Ready-made decks</h3><p className={styles.small}>Tap one to use it right away. Or build your own below!</p>
    <PresetPicker value={sv.deck.join() === PRESET_DECKS[sv.preset]?.deck.join() ? sv.preset : null} onPick={(id) => { G.usePreset(id); setMsg(`You're using the ${PRESET_DECKS[id].name} deck!`); refresh() }} />
    {msg && <p><b>{msg}</b></p>}
    <h3>Your deck</h3><p className={styles.small}>Your deck needs 8 to 20 cards. Tap a card in your collection to add it, or in your deck to take it out.</p>
    <div className={styles.cardGrid}>{Object.keys(counts).map(id => <div key={id} className={styles.buyCard}><Card id={id} small onClick={() => { if (sv.deck.length <= 8) return; sv.deck.splice(sv.deck.indexOf(id), 1); G.write(); refresh() }} /><small>×{counts[id]} in deck</small></div>)}</div>
    <h3>Your collection</h3><div className={styles.cardGrid}>{owned.map(id => { const left = (sv.cards[id] || 0) - (counts[id] || 0); return <div key={id} className={styles.buyCard}><Card id={id} small disabled={left <= 0 || sv.deck.length >= 20} onClick={() => { sv.deck.push(id); G.write(); refresh() }} /><small>{left} spare</small></div> })}</div>
    <p className={styles.small}>Cards found: {owned.length} of {PLAYER_CARDS.length}. Rarer cards: 🔵 rare · 🟣 epic · 🟡 legendary.</p></>
}
function SecretsTab({ G, refresh }) {
  const [code, setCode] = useState(''), [msg, setMsg] = useState(''), sv = G.save
  const found = Object.keys(sv.solved).filter(k => ['temple', 'tomb', 'simon', 'race', 'lair', 'riddle'].includes(k))
  return <><h2>🔐 Secrets</h2><p>⭐ Stars found: <b>{sv.stars} of {G.W.starTotal}</b>{sv.stars >= G.W.starTotal ? ' · ALL OF THEM!' : ''}</p><p className={styles.small}>Stars hide everywhere: in puzzles, behind waterfalls, on sky islands, in buried treasure, and in one very silly duck.</p>
    <p>🧩 Puzzles solved: {found.length} of 6</p>
    <h3>Cheat codes</h3><p className={styles.small}>Psst. Some secret words do secret things. (Hint: one of them is GLOWUP.)</p>
    <div className={styles.row}><input className={styles.textIn} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Type a code" aria-label="Cheat code" /><button className={styles.btn} onClick={() => { const c = code.toUpperCase().replace(/\s/g, ''); setMsg(G.cheat(c) ? '✨ ' + CHEATS[c] : 'Nothing happened. Hmm.'); setCode(''); refresh() }}>Try it</button></div>{msg && <p><b>{msg}</b></p>}</>
}
function Ending({ G, onClose }) {
  const sv = G.save, all = sv.stars >= G.W.starTotal
  return <div className={styles.modalWrap}><div className={styles.panel}>
    <img className={styles.portrait} src={dataUrl('cardmaster')} alt="" /><h2>YOU BEAT THE CARD MASTER!</h2>
    <p>The Card Master drops all his cards. "Fine! FINE. You're the best card haver. I just… I needed somewhere to keep my cards. And your house was the perfect box."</p>
    <p>He gives your house back. (It's full of cards now. That's okay.) {sv.name} is officially <b>THE BEST CARD HAVER IN THE WHOLE GALAXY</b>.</p>
    {all ? <p><b>🌟 SECRET ENDING!</b> You found every single star. The stars all fly up and spell your name across the sky, and the Card Master starts crying happy tears. "Can… can I be your friend?" And now he lives in Shellby's shop, building card towers. Forever.</p> : <p className={styles.small}>(There's a secret ending if you find all {G.W.starTotal} stars…)</p>}
    <p className={styles.small}>But the galaxy never ends! Keep exploring, collecting cards, and dueling your friends.</p>
    <button className={styles.big} onClick={onClose}>Keep playing!</button>
  </div></div>
}
