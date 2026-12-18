// ── Dragonspire ────────────────────────────────────────────────────────
// (It used to be called The Questing Kingdom.) A medieval adventure: make a
// hero (18 races — including the Truedragon — and 11 classes), then walk
// around the land doing quests, finding loot, leveling up, learning spells…
// Part 1: Brightwater and the lands around it. Part 2: dungeons, the
// blacksmith, weird mounts and the Grand Tournament.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './QuestingKingdom.module.css'
import { SAVE_KEY, RACES, CLASSES, BREATHS, QUESTS, NPCS, SHOP, HORSES, RIDDLES, RARITY, SKILL_LEVEL, WEAPONS, ZONES, WORLD_R, riverX, newHero, MATS, FORGE, upgradeCost, salvageOf, MAX_UPGRADE, MOUNTS, TOURNEY, MEDALS, TOURNEY_PRIZE, CASTLES, CASTLE_STAGES, BANNERS, TAX_CAP, EVENTS, MERCHANT } from './data.js'
import { dungeonLayout, N as DN, T as DT } from './dungeon.js'
import { createGame, derive } from './game.js'
import { makeHero, heroLook } from './models.js'
import { ROADS } from './world.js'
import { audio, sfx, setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const hex = (c) => '#' + c.toString(16).padStart(6, '0')
function loadHero() { try { const h = JSON.parse(localStorage.getItem(SAVE_KEY)); return h?.race ? h : null } catch { return null } }
const NAMES = ['Sir Wobbleton', 'Pip the Brave', 'Mossbeard', 'Lady Sparkle', 'Grumblefoot', 'Zippy', 'Thornwick', 'Big Steve', 'Fizzwhistle', 'Ember', 'Captain Crumb', 'Nibblesworth', 'Starla', 'Boulder', 'Quill']

export default function QuestingKingdom() {
  const [screen, setScreen] = useState('title')
  const [hero, setHero] = useState(loadHero)
  const [muted, setMute] = useState(isMuted())
  if (screen === 'create') return <Creator onDone={(h) => { localStorage.setItem(SAVE_KEY, JSON.stringify(h)); setHero(h); setScreen('play') }} onBack={() => setScreen('title')} />
  if (screen === 'play' && hero) return <Play hero={hero} onQuit={() => { setHero(loadHero()); setScreen('title') }} />
  return (
    <div className={styles.page}>
      <div className={styles.titleBg} />
      <div className={styles.title}>
        <div className={styles.crest}>🏰</div>
        <h1 className={styles.logo}>Dragonspire</h1>
        <p className={styles.tag}>Pick a race. Pick a class. Go on quests. Raid dungeons. Forge legendary gear. Ride a giant chicken. Win the tournament. Become a LEGEND.</p>
        {hero && <button className={styles.bigBtn} onClick={() => { audio(); setScreen('play') }}>Continue: {hero.name} <small>(level {hero.level} {RACES[hero.race].name} {CLASSES[hero.cls].name})</small></button>}
        <button className={hero ? styles.btn : styles.bigBtn} onClick={() => { audio(); if (!hero || confirmNew()) setScreen('create') }}>{hero ? 'Make a new hero' : 'Make your hero'}</button>
        <div className={styles.row}><button className={styles.btn} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button><Link className={styles.back} to="/">← Back to GameHub</Link></div>
        <p className={styles.small}>All 3 parts! Brightwater and its quests · dungeons, the forge, weird mounts &amp; the Grand Tournament · flying mounts, castles, world events… and Morgrath the Dread King.</p>
      </div>
    </div>
  )
}
const confirmNew = () => window.confirm?.('Start a new hero? Your current hero will be replaced.') ?? true

// ── character creation ──
function Creator({ onDone, onBack }) {
  const [race, setRace] = useState('human'), [cls, setCls] = useState('knight'), [skin, setSkin] = useState(RACES.human.skin[0]), [breath, setBreath] = useState('fire'), [name, setName] = useState(NAMES[Math.floor(Math.random() * NAMES.length)])
  const R0 = RACES[race], C0 = CLASSES[cls]
  const pickRace = (r) => { sfx.click(); setRace(r); setSkin(RACES[r].skin[0]) }
  const stats = newHero({ name, race, cls, skin, breath }).stats
  return (
    <div className={styles.page}>
      <div className={styles.titleBg} />
      <div className={styles.creator}>
        <div className={styles.creatorLeft}>
          <h2>1. Choose your race</h2>
          <div className={styles.cards}>{Object.entries(RACES).map(([id, r]) => <button key={id} className={`${styles.card} ${race === id ? styles.cardOn : ''}`} onClick={() => pickRace(id)}><span>{r.emoji}</span><b>{r.name}</b></button>)}</div>
          <div className={styles.info}><b>{R0.emoji} {R0.name}</b> — {R0.desc}<br /><span className={styles.abil}>F: {R0.ability.emoji} {R0.ability.name}</span> {R0.ability.desc}{R0.passive && <><br /><span className={styles.abil}>✨ {R0.passive}</span></>}</div>
          {race === 'truedragon' && <><h3>Your breath</h3><div className={styles.cards}>{Object.entries(BREATHS).map(([id, b]) => <button key={id} className={`${styles.card} ${breath === id ? styles.cardOn : ''}`} onClick={() => setBreath(id)}><span>{b.emoji}</span><b>{b.name}</b></button>)}</div></>}
          <h2>2. Choose your class</h2>
          <div className={styles.cards}>{Object.entries(CLASSES).map(([id, c]) => <button key={id} className={`${styles.card} ${cls === id ? styles.cardOn : ''}`} onClick={() => { sfx.click(); setCls(id) }}><span>{c.emoji}</span><b>{c.name}</b></button>)}</div>
          <div className={styles.info}><b>{C0.emoji} {C0.name}</b> — {C0.desc} <i>Weapon: {race === 'truedragon' ? 'claws and teeth!' : WEAPONS[C0.weapon].name}</i><br />{C0.skills.map(s => <span key={s.id} className={styles.skillChip}>{s.emoji} {s.name}</span>)}</div>
        </div>
        <div className={styles.creatorRight}>
          <Preview look={{ ...heroLook({ race, cls, skin, breath }) }} size={300} />
          <h3>3. Colour</h3>
          <div className={styles.swatches}>{R0.skin.map(c => <button key={c} style={{ background: hex(c) }} className={skin === c ? styles.swatchOn : ''} onClick={() => setSkin(c)} />)}</div>
          <h3>4. Name</h3>
          <div className={styles.row}><input className={styles.input} value={name} maxLength={20} onChange={e => setName(e.target.value)} /><button className={styles.btn} onClick={() => setName(NAMES[Math.floor(Math.random() * NAMES.length)])}>🎲</button></div>
          <div className={styles.statLine}>💪 STR {stats.str} · 🔮 MAG {stats.mag} · ❤️ VIT {stats.vit} · 🏃 AGI {stats.agi}</div>
          <button className={styles.bigBtn} onClick={() => { sfx.level(); onDone(newHero({ name: name.trim() || 'Hero', race, cls, skin, breath })) }}>Begin your adventure!</button>
          <button className={styles.btn} onClick={onBack}>Back</button>
        </div>
      </div>
    </div>
  )
}

function Preview({ look, size }) {
  const ref = useRef(null), three = useRef(null)
  // one renderer for the whole creator; only the character is swapped
  useEffect(() => {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio)); r.setSize(size, size); ref.current.appendChild(r.domElement)
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.3)); const d = new THREE.DirectionalLight(0xffffff, 1.2); d.position.set(3, 5, 4); scene.add(d)
    const T = three.current = { r, scene, cam, m: null }
    let raf = 0, t = 0
    const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; const m = T.m; if (m) { const quad = m.userData.quad; m.rotation.y = Math.sin(t * 0.7) * 0.8 + (quad ? 0.6 : 0); const u = m.userData; if (u.tail) u.tail.rotation.y = Math.sin(t * 3) * 0.4; u.body.position.y = Math.sin(t * 2) * 0.03 } r.render(scene, cam) }
    loop()
    const el = ref.current
    return () => { cancelAnimationFrame(raf); r.dispose(); r.forceContextLoss?.(); el?.removeChild(r.domElement); three.current = null }
  }, [size])
  useEffect(() => {
    const T = three.current; if (!T) return
    if (T.m) { T.scene.remove(T.m); T.m.traverse(o => o.geometry?.dispose()) }
    const m = makeHero(look); T.scene.add(m); T.m = m
    const quad = m.userData.quad; T.cam.position.set(quad ? 3 : 0, quad ? 2.2 : 1.8, quad ? 5.5 : 6.5); T.cam.lookAt(0, quad ? 1 : 1.1, 0)
  }, [JSON.stringify(look)]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className={styles.preview} style={{ width: size, height: size }} />
}

// ── playing ──
function Play({ hero, onQuit }) {
  const mountRef = useRef(null), gameRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [panel, setPanel] = useState(null) // 'char' | 'skills' | 'quests' | 'map' | 'pause' | {npc} | 'shop' | 'stable' | 'board' | {troll}
  const [toasts, setToasts] = useState([])
  const [banner, setBanner] = useState(null)
  const [started, setStarted] = useState(false)
  const [, force] = useState(0)
  const panelRef = useRef(null); panelRef.current = panel
  const startedRef = useRef(false); startedRef.current = started
  const toast = (text, color) => { const id = Math.random(); setToasts(t => [...t.slice(-4), { id, text, color }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800) }
  const showBanner = (b, ms = 2600) => { setBanner(b); clearTimeout(showBanner.t); showBanner.t = setTimeout(() => setBanner(null), ms) }
  useEffect(() => {
    const G = loadHero() || hero
    const g = createGame(mountRef.current, G, {
      debug: UNLOCK_ALL,
      onHud: setHud,
      onEvent: (ev) => {
        if (ev.type === 'lock') { if (!ev.locked && startedRef.current && !panelRef.current) setPanel('pause') }
        else if (ev.type === 'talk') { setPanel({ npc: ev.npc }) }
        else if (ev.type === 'toast' || ev.type === 'progress') toast(ev.text)
        else if (ev.type === 'quest') toast(ev.text, '#ffd27a')
        else if (ev.type === 'questDone') { showBanner({ big: 'QUEST COMPLETE!', small: `${ev.name} · +${ev.xp} XP · +${ev.gold || 0} gold${ev.item ? ` · ${ev.item.name}` : ''}`, gold: true }, 3200); if (ev.name === QUESTS.goblins.name) earn('questing-kingdom-goblins', 20) }
        else if (ev.type === 'level') { showBanner({ big: `LEVEL ${ev.level}!`, small: '+3 stat points (C) · +1 skill point (K)', gold: true }); if (ev.level === 10) earn('questing-kingdom-10', 25) }
        else if (ev.type === 'loot') toast(`🎒 ${ev.item.name}`, RARITY[ev.item.rarity].color)
        else if (ev.type === 'zone') showBanner({ big: ev.name, small: '' }, 1800)
        else if (ev.type === 'death') showBanner({ big: 'You fell!', small: `You'll wake up in Brightwater. (Lost ${ev.lost} gold.)`, bad: true }, 3000)
        else if (ev.type === 'dungeonDone') { showBanner({ big: 'DUNGEON CLEARED!', small: `${ev.name} · open the boss treasure, then take the portal home`, gold: true }, 4000); if (ev.first) earn('dragonspire-' + ev.id, 15) }
        else if (ev.type === 'tourStart' && ev.event === 'arena') showBanner({ big: '🏟️ THE ARENA', small: 'Survive 5 waves of monsters!' }, 3000)
        else if (ev.type === 'tourEnd' && ev.event === 'arena') showBanner(ev.win ? { big: '🏟️ ARENA CHAMPION!', small: `+${ev.prize.gold} gold · ${ev.prize.item.name}`, gold: true } : { big: 'Defeated in the arena!', small: `You reached wave ${ev.score}.`, bad: true }, 4000)
        else if (ev.type === 'tourStart') showBanner({ big: `${TOURNEY[ev.event].emoji} ${TOURNEY[ev.event].name}`, small: `${MEDALS[ev.round]} round · ${ev.event === 'archery' ? `hit ${TOURNEY.archery.rounds[ev.round].goal} targets!` : ev.event === 'duel' ? 'beat the champion in the ring!' : 'A/D to aim at their shield · SPACE to strike!'}` }, 3000)
        else if (ev.type === 'tourEnd') showBanner(ev.win ? { big: ev.first ? `${MEDALS[ev.round]} MEDAL!` : 'YOU WIN!', small: `${ev.prize?.gold ? `+${ev.prize.gold} gold` : ''}${ev.prize?.item ? ` · ${ev.prize.item.name}` : ''}`, gold: true } : { big: 'Not this time!', small: ev.event === 'archery' ? `${ev.score} targets. Try again!` : 'Talk to the Herald to try again.', bad: true }, 3600)
        else if (ev.type === 'champion') { showBanner({ big: '🏆 CHAMPION OF DRAGONSPIRE!', small: 'You won EVERY gold medal!', gold: true }, 5000); earn('dragonspire-champion', 30) }
        else if (ev.type === 'story') showBanner({ big: '👑 The story continues…', small: ev.text }, 8000)
        else if (ev.type === 'castle') setPanel({ castle: ev.id })
        else if (ev.type === 'merchant') setPanel('merchant')
        else if (ev.type === 'fran') setPanel('fran')
        else if (ev.type === 'castleWon') { showBanner({ big: `🏰 ${ev.name} IS YOURS!`, small: 'Talk to your steward (👑) inside to collect taxes, pick your banner and more.', gold: true }, 4500); earn('dragonspire-castle-' + ev.id, 15) }
        else if (ev.type === 'ruler') { showBanner({ big: '👑 RULER OF DRAGONSPIRE!', small: 'You own all three castles. Long live the ruler! (Nice crown.)', gold: true }, 6000); earn('dragonspire-ruler', 40) }
        else if (ev.type === 'legend') { showBanner({ big: '🐉 LEGEND OF DRAGONSPIRE!', small: 'Morgrath is defeated! Your new dragon is waiting (press R).', gold: true }, 6000); earn('dragonspire-legend', 50) }
        else if (ev.type === 'mount') toast(`${MOUNTS[ev.kind].emoji} You got a ${MOUNTS[ev.kind].name}!${MOUNTS[ev.kind].flies ? ' Press R to ride, then hold SPACE to FLY!' : ''}`, '#ffd27a')
        else if (ev.type === 'eventStart') showBanner({ big: `${EVENTS[ev.kind].emoji} ${EVENTS[ev.kind].name}`, small: EVENTS[ev.kind].desc }, 5000)
        else if (ev.type === 'eventEnd') toast(ev.kind === 'invasion' && !ev.won ? '⚔️ The Dread Legion retreated… for now.' : `${EVENTS[ev.kind].emoji} ${EVENTS[ev.kind].name} is over.`, '#ffd27a')
      },
    })
    gameRef.current = g
    const keys = (e) => {
      const k = e.key.toLowerCase()
      if (k === 'escape') { setPanel(p => p ? null : 'pause'); return }
      if (panelRef.current && typeof panelRef.current === 'object') return
      const map = { c: 'char', i: 'char', k: 'skills', j: 'quests', m: 'map', b: 'mats' }
      if (map[k]) setPanel(p => p === map[k] ? null : map[k])
    }
    window.addEventListener('keydown', keys)
    return () => { window.removeEventListener('keydown', keys); g.destroy() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { gameRef.current?.setPaused(!!panel || !started) }, [panel, started])
  const g = gameRef.current, G = g?.G, h = hud
  const close = () => { setPanel(null); gameRef.current?.lock() }
  const refresh = () => force(x => x + 1)
  return (
    <div className={styles.page}>
      <div ref={mountRef} className={styles.mount} />
      {h && G && <>
        <div className={styles.portrait}>
          <div className={styles.face}>{RACES[G.race].emoji}<i>{h.level}</i></div>
          <div className={styles.barsCol}>
            <b>{G.name} <small>{RACES[G.race].name} {CLASSES[G.cls].name}</small></b>
            <div className={styles.bar}><i style={{ width: `${h.hp / h.maxHp * 100}%`, background: '#e84a5a' }} /><span>❤️ {Math.ceil(h.hp)}/{h.maxHp}</span></div>
            <div className={styles.bar}><i style={{ width: `${h.mana / h.maxMana * 100}%`, background: '#4a7aff' }} /><span>🔮 {Math.floor(h.mana)}/{h.maxMana}</span></div>
            <div className={`${styles.bar} ${styles.xpBar}`}><i style={{ width: `${h.xp / h.xpNext * 100}%`, background: '#9a5aff' }} /><span>XP {h.xp}/{h.xpNext}</span></div>
            <div className={styles.gold}>🪙 {h.gold} {h.buffs.map(b => <span key={b.name} className={styles.buff} title={b.name}>{b.emoji}{Math.ceil(b.t)}</span>)}</div>
          </div>
        </div>
        {(h.statPts > 0 || h.skillPts > 0) && <div className={styles.points}>{h.statPts > 0 && <button onClick={() => setPanel('char')}>⬆️ {h.statPts} stat points (C)</button>}{h.skillPts > 0 && <button onClick={() => setPanel('skills')}>⭐ {h.skillPts} skill point{h.skillPts > 1 ? 's' : ''} (K)</button>}</div>}
        {h.tour && <TourHud t={h.tour} />}
        {h.event && !h.tour && <EventHud e={h.event} />}
        {h.flying != null && <div className={styles.flyTag}>🪽 Flying · {h.flying} m up · hold SPACE to rise, SHIFT to sink · R to get off (after landing)</div>}
        {h.dun && <div className={styles.dunTag}>{h.dun.cleared ? '✅ Cleared! Take the portal home' : `⚔️ ${h.dun.name}`}</div>}
        {h.boss && <div className={styles.bossBar}><b>{h.boss.name} · level {h.boss.lvl}</b><div><i style={{ width: `${h.boss.hp / h.boss.max * 100}%` }} /></div></div>}
        <Minimap m={h.map} />
        <div className={styles.tracker}>
          <b>📜 Quests (J)</b>
          {h.quests.length === 0 && <small>Look for villagers with ❗ over their heads, or the 📜 Quest Board in the square.</small>}
          {h.quests.slice(0, 6).map(q => <div key={q.id} className={q.ready ? styles.qReady : ''}><span>{q.story ? '👑 ' : ''}{q.name}</span><small>{q.ready ? '✅ ' : '• '}{q.text}</small></div>)}
        </div>
        <div className={styles.hotbar}>
          {h.bar.map((s, i) => <Slot key={s.id} k={i + 1} emoji={s.learned ? s.emoji : '🔒'} cd={s.cd} max={s.max} name={s.name} off={!s.learned || h.mana < s.cost} ult={s.ult} />)}
          <Slot k="F" emoji={h.racial.emoji} cd={h.racial.cd} max={h.racial.max} name={h.racial.name} racial />
          <Slot k="Q" emoji="🧪" count={h.potions.hp} name="Health potion" />
          <Slot k="Z" emoji="🔷" count={h.potions.mp} name="Mana potion" />
          {h.riding && <div className={styles.riding}>{h.riding.emoji} Riding your {h.riding.name.toLowerCase()} (R to get off){h.riding.jump ? ' · SPACE: big jump!' : h.riding.flap ? ' · SPACE in the air: flap!' : h.riding.ram ? ' · run into monsters to RAM them!' : ''}</div>}
        </div>
        {h.prompt && !panel && <div className={styles.prompt}><kbd>E</kbd> {h.prompt}</div>}
        <div className={styles.keysHint}>C character · K skills · J quests · B materials · M map · R ride · ESC menu</div>
        {h.hurt && <div className={styles.hurt} />}
        {h.dead && <div className={styles.deadFx}>You fell… waking up in {Math.ceil(h.deadT)}</div>}
      </>}
      {banner && <div className={`${styles.banner} ${banner.gold ? styles.bannerGold : ''} ${banner.bad ? styles.bannerBad : ''}`}><b>{banner.big}</b>{banner.small && <span>{banner.small}</span>}</div>}
      <div className={styles.toasts}>{toasts.map(t => <div key={t.id} style={{ color: t.color }}>{t.text}</div>)}</div>
      {!started && G && (
        <div className={styles.overlay} onClick={() => { setStarted(true); gameRef.current?.lock() }}><div className={styles.box}>
          <h2>⚔️ {G.name}</h2>
          <p>{G.level === 1 && G.quests.done.length === 0 ? 'You arrive in the village of Brightwater with nothing but your trusty gear and a big dream. Talk to Mayor Pumpernickel (the ❗ over his head) to begin!' : `Welcome back to the kingdom, ${G.name}!`}</p>
          <Controls />
          <button className={styles.bigBtn}>Click to play!</button>
        </div></div>
      )}
      {panel && g && <Panel panel={panel} setPanel={setPanel} close={close} g={g} h={h} refresh={refresh} onQuit={() => { g.save(); onQuit() }} toast={toast} />}
    </div>
  )
}

function Controls() {
  return (
    <div className={styles.controls}>
      <span><kbd>W A S D</kbd> walk · <kbd>mouse</kbd> look · <kbd>click</kbd> attack · <kbd>scroll</kbd> zoom</span>
      <span><kbd>1</kbd>–<kbd>4</kbd> skills · <kbd>F</kbd> race power · <kbd>SPACE</kbd> jump · <kbd>SHIFT</kbd> dodge</span>
      <span><kbd>E</kbd> talk / pick up · <kbd>Q</kbd> health potion · <kbd>Z</kbd> mana potion · <kbd>R</kbd> ride your mount</span>
      <span>Flying mount: hold <kbd>SPACE</kbd> to fly up, <kbd>SHIFT</kbd> to fly down · <kbd>B</kbd> materials</span>
      <span><kbd>C</kbd> character · <kbd>K</kbd> skills · <kbd>J</kbd> quests · <kbd>M</kbd> map · <kbd>ESC</kbd> menu</span>
    </div>
  )
}
function Slot({ k, emoji, cd = 0, max = 1, name, off, count, ult, racial }) {
  return <div className={`${styles.slot} ${off ? styles.slotOff : ''} ${ult ? styles.slotUlt : ''} ${racial ? styles.slotRacial : ''}`} title={name}><span>{emoji}</span><i>{k}</i>{cd > 0 && <div className={styles.cd} style={{ height: `${cd / max * 100}%` }}><b>{Math.ceil(cd)}</b></div>}{count != null && <em>{count}</em>}</div>
}

// ── menus and talking ──
function Panel({ panel, setPanel, close, g, h, refresh, onQuit, toast }) {
  const G = g.G
  const wrap = (title, body, wide) => <div className={styles.overlay} onMouseDown={e => { if (e.target === e.currentTarget) close() }}><div className={`${styles.box} ${wide ? styles.wide : ''}`}><div className={styles.boxHead}><h2>{title}</h2><button className={styles.x} onClick={close}>✕</button></div>{body}</div></div>
  if (panel === 'pause') return wrap('⏸ Paused', <><Controls /><div className={styles.row}><button className={styles.bigBtn} onClick={close}>Keep playing</button><button className={styles.btn} onClick={onQuit}>Save & quit</button></div></>)
  if (panel === 'char') return wrap(`${RACES[G.race].emoji} ${G.name}`, <CharPanel g={g} refresh={refresh} />, true)
  if (panel === 'skills') return wrap(`⭐ ${CLASSES[G.cls].name} skills`, <SkillPanel g={g} refresh={refresh} toast={toast} />, true)
  if (panel === 'quests') return wrap('📜 Quests', <QuestPanel g={g} refresh={refresh} />, true)
  if (panel === 'map') return wrap('🗺️ The Kingdom', <BigMap m={h?.map} />, true)
  if (panel === 'shop') return wrap('🧪 Gilda\'s Goods', <ShopPanel g={g} refresh={refresh} />, true)
  if (panel === 'stable') return wrap('🐴 Hal\'s Stable', <StablePanel g={g} refresh={refresh} toast={toast} />, true)
  if (panel === 'smith') return wrap('⚒️ Dunk\'s Forge', <SmithPanel g={g} refresh={refresh} toast={toast} />, true)
  if (panel === 'tourney') return wrap('🎺 The Grand Tournament', <TourneyPanel g={g} close={() => setPanel(null)} />, true)
  if (panel === 'mats') return wrap('🎒 Materials', <MatsList G={G} />)
  if (panel === 'merchant') return wrap('🐫 Zanzibar the Wanderer', <MerchantPanel g={g} refresh={refresh} toast={toast} />, true)
  if (panel === 'fran') return wrap('🎉 Festival Fran', <FranPanel g={g} close={close} toast={toast} />)
  if (panel.castle) return wrap(`${CASTLES[panel.castle].emoji} ${CASTLES[panel.castle].name}`, <CastlePanel id={panel.castle} g={g} h={h} refresh={refresh} toast={toast} />, true)
  if (panel === 'board') { const list = g.board(); return wrap('📜 The Quest Board', <div className={styles.list}><p>New notices go up whenever you finish one.</p>{list.map(q => <div key={q.id} className={styles.qCard}><b>{q.name}</b><small>{q.text}</small><span>Reward: {q.reward.xp} XP · {q.reward.gold} gold</span>{G.quests.active[q.id] ? (G.quests.active[q.id].ready ? <button className={styles.btn} onClick={() => { g.turnIn(q.id); refresh() }}>Claim reward</button> : <i>On it!</i>) : <button className={styles.btn} onClick={() => { g.takeBoard(q.id); refresh() }}>Take it</button>}</div>)}</div>) }
  if (panel.troll) return wrap('🧌 Grumbold the Troll', <Troll g={g} close={close} toast={toast} />)
  if (panel.quest) { const q = QUESTS[panel.quest]; return wrap(`📜 ${q.name}`, <div className={styles.list}><p className={styles.say}>{q.text}</p><span>Reward: {q.reward.xp} XP · {q.reward.gold} gold{q.reward.item ? ` · a ${q.reward.item} item` : ''}{q.reward.potions ? ` · ${q.reward.potions} potions` : ''}</span><div className={styles.row}><button className={styles.bigBtn} onClick={() => { g.accept(panel.quest); close() }}>Accept quest</button><button className={styles.btn} onClick={() => setPanel({ npc: q.giver })}>Not now</button></div></div>) }
  if (panel.npc) {
    const id = panel.npc, n = NPCS[id]
    if (id === 'board') { setTimeout(() => setPanel('board')); return null }
    if (id === 'troll') { setTimeout(() => setPanel({ troll: 1 })); return null }
    const offers = g.offers(id), ready = g.readyHere(id)
    const story = id === 'mayor' && G.quests.active.story2 && !G.quests.active.story2.ready ? QUESTS.story2.text : null
    return wrap(n.name, <div className={styles.list}>
      <p className={styles.say}>"{story || (id === 'mayor' && G.quests.active.story1 && !G.quests.done.length ? 'Welcome to Brightwater, hero! Well… future hero. Every hero starts by helping people. Talk to the folks with ❗ over their heads!' : n.greet)}"</p>
      {ready.map(q => <button key={q} className={styles.choice} onClick={() => { g.turnIn(q); refresh() }}>✅ Finish: {g.questDef(q).name}</button>)}
      {offers.map(q => <button key={q} className={styles.choice} onClick={() => setPanel({ quest: q })}>❗ {QUESTS[q].name}</button>)}
      {n.shop && <button className={styles.choice} onClick={() => setPanel('shop')}>🛒 Let's trade</button>}
      {n.inn && <button className={styles.choice} onClick={() => { g.rest(); toast('😴 You nap by the fire. All better!', '#7aff8a'); close() }}>🛏️ Rest (heal up, free!)</button>}
      {n.stable && <button className={styles.choice} onClick={() => setPanel('stable')}>🐴 Horses… and weirder mounts</button>}
      {n.smith && (G.quests.done.includes('forge1') || UNLOCK_ALL ? <button className={styles.choice} onClick={() => setPanel('smith')}>⚒️ Forge, upgrade & salvage</button> : !G.quests.active.forge1 && !offers.includes('forge1') ? null : <p className={styles.small}>(The forge opens once Dunk has his iron.)</p>)}
      {n.herald && <button className={styles.choice} onClick={() => setPanel('tourney')}>🎺 Enter the tournament</button>}
      {id === 'rolf' && <button className={styles.choice} onClick={() => toast(pickRumor(), '#ffd27a')}>👂 Heard any rumors?</button>}
      <button className={styles.choice} onClick={close}>👋 Goodbye</button>
    </div>)
  }
  return null
}
const RUMORS = ['They say a troll lives under the bridge east. He LOVES riddles.', 'Nibbles the goat was last seen deep in the Whispering Woods. Southwest of the big trees.', 'Bandits on the south road carry stolen gears. Miller Mo wants those back!', 'A Grumpy Bear lives in the woods. VERY grumpy. Bring snacks. Or a sword.', 'Never go to the old graveyard at night. Or the day. Just don\'t go.', 'I heard the King is looking for heroes. Real ones.']
const pickRumor = () => '🍺 Rolf: "' + RUMORS[Math.floor(Math.random() * RUMORS.length)] + '"'

function Troll({ g, close, toast }) {
  const [mode, setMode] = useState(null), [qs] = useState(() => [...RIDDLES].sort(() => Math.random() - 0.5).slice(0, 3)), [i, setI] = useState(0)
  if (mode === 'riddle') { const r = qs[i]; return <div className={styles.list}><p className={styles.say}>"RIDDLE {i + 1} OF 3! {r.q}"</p>{r.a.map((a, k) => <button key={k} className={styles.choice} onClick={() => { if (k === r.ok) { sfx.quest(); if (i === 2) { g.trollResolve('riddle'); toast('🧌 "HMPH! You are SMART. Fine. Cross my bridge."', '#ffd27a'); close() } else setI(i + 1) } else { sfx.hurt(); toast('🧌 "WRONG! HAHAHA! Come back when you are smarter."'); close() } }}>{a}</button>)}</div> }
  return <div className={styles.list}><p className={styles.say}>"NOBODY CROSSES GRUMBOLD'S BRIDGE! Unless… you pay the toll. Or answer my riddles. Or beat me. (You can't beat me.)"</p>
    <button className={styles.choice} onClick={() => { g.trollResolve('fight'); toast('🧌 "FINE! GRUMBOLD SMASH!"'); close() }}>⚔️ Fight him! (he's level 7)</button>
    <button className={styles.choice} onClick={() => { if (g.trollResolve('pay')) { toast('🧌 "Pleasure doing business! *counts coins*"', '#ffd27a'); close() } else toast('You need 50 gold!') }}>🪙 Pay the toll (50 gold)</button>
    <button className={styles.choice} onClick={() => setMode('riddle')}>❓ Answer his riddles</button>
    <button className={styles.choice} onClick={close}>👋 Back away slowly</button></div>
}

function ItemTip({ it, children }) { const r = RARITY[it.rarity]; return <div className={styles.item} style={{ borderColor: r.color }}><b style={{ color: r.color }}>{it.name}{it.up ? ` +${it.up}` : ''}</b><small>{r.name} {it.slot} · level {it.level}</small><small>{it.dmg ? `⚔️ ${it.dmg} damage` : `🛡️ ${it.armor} armor`}{Object.entries(it.bonus || {}).map(([k, v]) => ` · +${v}${k === 'crit' ? '% crit' : ' ' + k.toUpperCase()}`).join('')}</small>{children}</div> }
const SLOT_ICON = { weapon: '⚔️', armor: '👕', helm: '⛑️', ring: '💍' }
function CharPanel({ g, refresh }) {
  const G = g.G, d = derive(G)
  return <div className={styles.charGrid}>
    <div>
      <h3>Stats {G.statPts > 0 && <span className={styles.pts}>{G.statPts} points to spend!</span>}</h3>
      {[['str', '💪 Strength', 'weapon damage'], ['mag', '🔮 Magic', 'spell damage + mana'], ['vit', '❤️ Vitality', 'health'], ['agi', '🏃 Agility', 'speed + critical hits']].map(([k, n, why]) => <div key={k} className={styles.statRow}><span>{n} <small>({why})</small></span><b>{d.st[k]}</b>{G.statPts > 0 && <button onClick={() => { g.addStat(k); refresh() }}>+</button>}</div>)}
      <div className={styles.derived}>❤️ {d.maxHp} health · 🔮 {d.maxMana} mana · ⚔️ {Math.round(d.atk)} attack · 🎯 {Math.round(d.crit * 100)}% crit · 🛡️ {Math.round(d.dr * 100)}% armor · 🏃 {d.speed.toFixed(1)} speed</div>
      <h3>Equipped</h3>
      {['weapon', 'armor', 'helm', 'ring'].map(s => <div key={s} className={styles.eqRow}><span>{SLOT_ICON[s]}</span>{G.eq[s] ? <ItemTip it={G.eq[s]}><button className={styles.mini} onClick={() => { g.unequip(s); refresh() }}>Take off</button></ItemTip> : <i>nothing</i>}</div>)}
    </div>
    <div>
      <h3>🎒 Bag ({G.inv.length}/30) · 🧪 {G.potions.hp} · 🔷 {G.potions.mp}</h3>
      <div className={styles.inv}>{G.inv.length === 0 && <small>Empty! Monsters drop loot (look for glowing beams).</small>}{G.inv.map((it, i) => <ItemTip key={it.id} it={it}><div className={styles.row}><button className={styles.mini} onClick={() => { g.equip(i); refresh() }}>Equip</button><button className={styles.mini} onClick={() => { g.sell(i); refresh() }}>Sell {it.value}🪙</button></div></ItemTip>)}</div>
    </div>
  </div>
}
function SkillPanel({ g, refresh, toast }) {
  const G = g.G, C = CLASSES[G.cls], R0 = RACES[G.race]
  return <div>
    <p className={styles.small}>Skill points: <b>{G.skillPts}</b> (you get 1 every level). Learn new skills, or upgrade them (up to rank 3, +30% each).</p>
    <div className={styles.tree}>{C.skills.map((s, i) => { const r = G.skills[s.id] || 0, need = SKILL_LEVEL[i] + r * 2, can = G.skillPts > 0 && r < 3 && G.level >= need; return <div key={s.id} className={`${styles.node} ${r ? styles.nodeOn : ''} ${s.ult ? styles.nodeUlt : ''}`}><span>{s.emoji}</span><b>{i + 1}. {s.name}</b><small>{s.desc}</small><small>⏱ {s.cd}s · 🔮 {s.cost || 0} mana</small><div className={styles.pips}>{[1, 2, 3].map(k => <i key={k} className={k <= r ? styles.pipOn : ''} />)}</div>{r < 3 && <button className={styles.mini} disabled={!can} onClick={() => { if (g.learn(s.id)) { toast(`⭐ ${s.name} ${r ? 'upgraded' : 'learned'}!`, '#ffd27a'); refresh() } }}>{r ? 'Upgrade' : 'Learn'}{G.level < need ? ` (level ${need})` : ''}</button>}</div> })}</div>
    <h3>Passives</h3>
    <div className={styles.tree}>{C.passives.map((p, i) => { const need = i ? 6 : 3, on = G.passives[p.id]; return <div key={p.id} className={`${styles.node} ${on ? styles.nodeOn : ''}`}><b>{p.name}</b><small>{p.desc}</small>{!on && <button className={styles.mini} disabled={G.skillPts <= 0 || G.level < need} onClick={() => { if (g.learnPassive(p.id, need)) refresh() }}>Learn{G.level < need ? ` (level ${need})` : ''}</button>}</div> })}
      <div className={`${styles.node} ${styles.nodeOn}`}><span>{R0.ability.emoji}</span><b>F: {R0.ability.name}</b><small>{R0.ability.desc}</small>{R0.passive && <small>✨ {R0.passive}</small>}</div></div>
  </div>
}
function QuestPanel({ g, refresh }) {
  const G = g.G, act = Object.entries(G.quests.active)
  return <div className={styles.list}>
    {act.length === 0 && <p>No quests right now. Look for ❗ in the village!</p>}
    {act.map(([id, q]) => { const d = g.questDef(id); if (!d) return null; return <div key={id} className={styles.qCard}><b>{d.story ? '👑 ' : ''}{d.name}</b><small>{d.text}</small>{d.steps.map((s, i) => <span key={i} className={i < q.step || q.ready ? styles.stepDone : i === q.step ? styles.stepNow : styles.stepLater}>{i < q.step || q.ready ? '✅' : '▫️'} {s.label}{i === q.step && s.n && !q.ready && s.type !== 'level' ? ` (${Math.min(q.count, s.n)}/${s.n})` : ''}</span>)}{!d.story && <button className={styles.mini} onClick={() => { g.abandon(id); refresh() }}>Give up</button>}</div> })}
    {G.quests.done.length > 0 && <small>Finished: {G.quests.done.map(id => QUESTS[id]?.name).filter(Boolean).join(' · ')}</small>}
  </div>
}
function ShopPanel({ g, refresh }) {
  const G = g.G, disc = derive(G).shop
  return <div className={styles.charGrid}>
    <div><h3>Buy {disc > 0 && <small>(bard discount!)</small>}</h3>{SHOP.map(s => <div key={s.id} className={styles.shopRow}><span>{s.emoji}</span><div><b>{s.name}</b><small>{s.desc}</small></div><button className={styles.btn} onClick={() => { g.buy(s.id, s.price); refresh() }}>🪙 {UNLOCK_ALL ? 0 : Math.round(s.price * (1 - disc))}</button></div>)}<p className={styles.small}>You have 🪙 {G.gold}</p></div>
    <div><h3>Sell</h3><div className={styles.inv}>{G.inv.map((it, i) => <ItemTip key={it.id} it={it}><button className={styles.mini} onClick={() => { g.sell(i); refresh() }}>Sell {it.value}🪙</button></ItemTip>)}</div></div>
  </div>
}

// ── maps ──
const ZONE_COL = { roost: '#b8a888', ravenhold: '#6a6470', sunspire: '#e8d890', highcrest: '#d8d0c0', tourney: '#e8c87a', village: '#e8d8a8', farm: '#c8e07a', woods: '#2a7a3a', road: '#c8a870', graveyard: '#6a7a6a', hills: '#a8b85a', ruins: '#b8b098' }
function drawDungeon(x, S, m, zoom) {
  const L = dungeonLayout(m.dun), k = S / (DN * DT) * zoom, whole = zoom <= 1, cx = whole ? S / 2 : S / 2 - (m.px - L.ox) * k, cz = whole ? S / 2 : S / 2 - (m.pz - L.oz) * k
  x.fillStyle = '#0a0810'; x.fillRect(0, 0, S, S)
  for (let ty = 0; ty < DN; ty++) for (let tx = 0; tx < DN; tx++) if (L.open[ty * DN + tx]) { x.fillStyle = '#6a5a4a'; x.fillRect(cx + (tx - DN / 2) * DT * k, cz + (ty - DN / 2) * DT * k, DT * k + 0.5, DT * k + 0.5) }
  const P = (wx, wz) => [cx + (wx - L.ox) * k, cz + (wz - L.oz) * k]
  x.font = `${Math.max(10, 14 * zoom / 2)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'
  { const [a, b] = P(L.exit.x, L.exit.z); x.fillText('🌀', a, b) } { const [a, b] = P(L.bossSpot.x, L.bossSpot.z); x.fillText('💀', a, b) }
  for (const c of L.chests) { const [a, b] = P(c.x, c.z); x.fillText('📦', a, b) }
  for (const [ex, ez, t] of m.e) { const [a, b] = P(ex, ez); x.fillStyle = t === 2 ? '#ff2a2a' : '#ff6a4a'; x.beginPath(); x.arc(a, b, t === 2 ? 5 : 2.5, 0, 7); x.fill() }
  const [ppx, ppz] = whole ? P(m.px, m.pz) : [S / 2, S / 2]
  x.save(); x.translate(ppx, ppz); x.rotate(-m.yaw + Math.PI); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 6); x.lineTo(0, 3); x.lineTo(-5, 6); x.closePath(); x.fill(); x.stroke(); x.restore()
}
function drawMap(x, S, m, big, u = 1) {
  const k = (S / 2 - 4) / WORLD_R, P = (wx, wz) => [S / 2 + wx * k, S / 2 + wz * k]
  x.fillStyle = '#5aa84a'; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.fill()
  for (const [id, Z] of Object.entries(ZONES)) { const [a, b] = P(Z.x, Z.z); x.fillStyle = ZONE_COL[id]; x.globalAlpha = 0.55; x.beginPath(); x.arc(a, b, Z.r * k, 0, 7); x.fill(); x.globalAlpha = 1 }
  x.strokeStyle = '#3a8ad8'; x.lineWidth = Math.max(2 * u, 9 * k); x.beginPath(); for (let z = -WORLD_R; z <= WORLD_R; z += 6) { const [a, b] = P(riverX(z), z); z === -WORLD_R ? x.moveTo(a, b) : x.lineTo(a, b) } x.stroke()
  x.strokeStyle = '#d8b878'; x.lineWidth = Math.max(1.5 * u, 3 * k); for (const r of ROADS) { x.beginPath(); r.forEach(([wx, wz], i) => { const [a, b] = P(wx, wz); i ? x.lineTo(a, b) : x.moveTo(a, b) }); x.stroke() }
  if (big) { x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; for (const Z of Object.values(ZONES)) { const [a, b] = P(Z.x, Z.z); x.fillStyle = '#000'; x.fillText(Z.name, a + 1, b + 1); x.fillStyle = '#fff'; x.fillText(Z.name, a, b) } }
  if (!m) return
  for (const [ex, ez, t] of m.e) { const [a, b] = P(ex, ez); x.fillStyle = t === 2 ? '#ff2a2a' : t === 1 ? '#ff6a4a' : '#a84a3a'; x.beginPath(); x.arc(a, b, (t === 2 ? 5 : 2.5) * u, 0, 7); x.fill() }
  x.font = `${(big ? 18 : 13) * u}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'
  for (const [nx, nz, mk] of m.n) if (mk) { const [a, b] = P(nx, nz); x.fillText(mk, a, b) }
  for (const [tx, tz] of m.t) { const [a, b] = P(tx, tz); x.strokeStyle = '#ffd23a'; x.lineWidth = 2 * u; x.beginPath(); x.arc(a, b, (big ? 10 : 7) * u, 0, 7); x.stroke() }
  if (m.horse) { const [a, b] = P(...m.horse); x.fillText('🐴', a, b) }
  for (const [dx, dz, em] of m.doors || []) { const [a, b] = P(dx, dz); x.fillText(em, a, b) }
  for (const [cx2, cz2, em] of m.castles || []) { const [a, b] = P(cx2, cz2); x.fillText(em, a, b) }
  if (m.sky) { const [a, b] = P(m.sky[0], m.sky[1]); x.fillText('🌑', a, b) }
  const [pa, pb] = P(m.px, m.pz); x.save(); x.translate(pa, pb); x.scale(u, u); x.rotate(-m.yaw + Math.PI); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 6); x.lineTo(0, 3); x.lineTo(-5, 6); x.closePath(); x.fill(); x.stroke(); x.restore()
}
function Minimap({ m }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current; if (!c || !m) return
    const x = c.getContext('2d'), S = c.width, zoom = 3.2
    if (m.dun) { x.save(); x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.clip(); drawDungeon(x, S, m, 2.4); x.restore(); x.strokeStyle = '#e8d8a8'; x.lineWidth = 3; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.stroke(); return }
    x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.clip()
    // zoomed in around you
    x.setTransform(zoom, 0, 0, zoom, S / 2 - (S / 2 + m.px * (S / 2 - 4) / WORLD_R) * zoom, S / 2 - (S / 2 + m.pz * (S / 2 - 4) / WORLD_R) * zoom)
    drawMap(x, S, m, false, 1 / zoom)
    x.restore(); x.strokeStyle = '#e8d8a8'; x.lineWidth = 3; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.stroke()
  })
  return <canvas ref={ref} width={170} height={170} className={styles.minimap} />
}
function BigMap({ m }) {
  const ref = useRef(null)
  useEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); if (m?.dun) drawDungeon(x, c.width, m, 1); else drawMap(x, c.width, m, true) })
  return <canvas ref={ref} width={560} height={560} className={styles.bigMap} />
}

// ── part 2 panels ──
function MatsList({ G }) {
  return <div className={styles.mats}>{Object.entries(MATS).map(([k, m]) => <span key={k} className={m.trophy ? styles.trophy : ''}>{m.emoji} <b>{G.mats[k] || 0}</b> {m.name}</span>)}<small>Iron ore: mine ⛏️ rocks (E) in the Goblin Hills and Old Ruins. Leather: wolves, boars, bears. Bones: skeletons & ghosts. Gems: big monsters and treasure chests. Trophies: dungeon bosses!</small></div>
}
const needText = (need, G) => Object.entries(need).filter(([, n]) => n).map(([k, n]) => k === 'trophy' ? `🏆 1 boss trophy` : `${MATS[k].emoji}${G.mats[k] || 0}/${n}`).join(' · ')
function SmithPanel({ g, refresh, toast }) {
  const G = g.G, [slot, setSlot] = useState('weapon'), [tab, setTab] = useState('forge')
  return <div className={styles.list}>
    <div className={styles.tabs}>{[['forge', '🔨 Forge new gear'], ['upgrade', '⬆️ Upgrade'], ['salvage', '♻️ Salvage']].map(([k, n]) => <button key={k} className={tab === k ? styles.tabOn : ''} onClick={() => setTab(k)}>{n}</button>)}</div>
    <MatsList G={G} />
    {tab === 'forge' && <>
      <p className={styles.say}>"Pick what to make, and how fancy. Better gear needs better stuff!"</p>
      <div className={styles.tabs}>{['weapon', 'armor', 'helm', 'ring'].map(k => <button key={k} className={slot === k ? styles.tabOn : ''} onClick={() => setSlot(k)}>{SLOT_ICON[k]} {k}</button>)}</div>
      {FORGE.map(f => { const ok = g.hasMats(f.need) && (G.gold >= f.gold || UNLOCK_ALL); return <div key={f.id} className={styles.shopRow}><span style={{ color: RARITY[f.rarity].color }}>◆</span><div><b style={{ color: RARITY[f.rarity].color }}>{f.name} {slot} ({RARITY[f.rarity].name})</b><small>{f.desc} Needs {needText(f.need, G)} · 🪙{UNLOCK_ALL ? 0 : f.gold}</small></div><button className={styles.btn} disabled={!ok} onClick={() => { const it = g.forge(slot, f.id); if (it) { toast(`⚒️ CLANG! You got ${it.name}!`, RARITY[it.rarity].color); refresh() } }}>Forge</button></div> })}
    </>}
    {tab === 'upgrade' && <>
      <p className={styles.say}>"Bring me your gear and I'll make it stronger. Up to +{MAX_UPGRADE}!"</p>
      {['weapon', 'armor', 'helm', 'ring'].map(k => { const it = G.eq[k]; if (!it) return <div key={k} className={styles.eqRow}><span>{SLOT_ICON[k]}</span><i>nothing equipped</i></div>; const n = it.up || 0, c = upgradeCost(n), ok = n < MAX_UPGRADE && g.hasMats({ iron: c.iron, gem: c.gem }) && (G.gold >= c.gold || UNLOCK_ALL); return <div key={k} className={styles.eqRow}><span>{SLOT_ICON[k]}</span><ItemTip it={it}>{n < MAX_UPGRADE ? <div className={styles.row}><small>Next: +{n + 1} · ⛏️{c.iron}{c.gem ? ` 💎${c.gem}` : ''} · 🪙{UNLOCK_ALL ? 0 : c.gold}</small><button className={styles.mini} disabled={!ok} onClick={() => { if (g.upgrade(k)) { toast(`⬆️ ${it.name} is now +${it.up}!`, '#ffd27a'); refresh() } }}>Upgrade</button></div> : <small>MAXED OUT! ✨</small>}</ItemTip></div> })}
    </>}
    {tab === 'salvage' && <>
      <p className={styles.say}>"Got junk? I'll melt it down into materials."</p>
      <div className={styles.inv}>{G.inv.length === 0 && <small>Your bag is empty.</small>}{G.inv.map((it, i) => <ItemTip key={it.id} it={it}><button className={styles.mini} onClick={() => { const got = g.salvage(i); if (got) { toast(`♻️ Got ${Object.entries(got).map(([k, n]) => `${MATS[k].emoji}${n}`).join(' ')}`, '#ffd27a'); refresh() } }}>Salvage → {Object.entries(salvageOf(it)).map(([k, n]) => `${MATS[k].emoji}${n}`).join(' ')}</button></ItemTip>)}</div>
    </>}
  </div>
}
function StablePanel({ g, refresh, toast }) {
  const G = g.G, [color, setColor] = useState(Number(Object.keys(HORSES)[0]))
  return <div className={styles.list}>
    <p className={styles.say}>"Horses, boars, goats… and one VERY big chicken. Pick your ride! Press R to ride it."</p>
    {Object.entries(MOUNTS).map(([k, M0]) => { const own = !!G.mounts[k], active = G.mount === k, lock = G.level < M0.level && !UNLOCK_ALL; return <div key={k} className={styles.shopRow}><span>{M0.emoji}</span><div><b>{M0.name}{active ? ' ✅ (riding this one)' : ''}</b><small>{M0.desc} Speed ×{M0.speed}{lock ? ` · level ${M0.level}+` : ''}</small>{k === 'horse' && !own && <div className={styles.horses}>{Object.entries(HORSES).map(([c, n]) => <button key={c} className={`${styles.horseBtn} ${color === Number(c) ? styles.tabOn : ''}`} onClick={() => setColor(Number(c))}><i style={{ background: hex(Number(c)) }} />{n}</button>)}</div>}</div>{own ? <button className={styles.btn} disabled={active} onClick={() => { g.setMount(k); refresh() }}>{active ? 'Yours!' : 'Ride this one'}</button> : M0.price == null ? <small>Earn it on a quest!</small> : <button className={styles.btn} disabled={lock} onClick={() => { if (g.buyMount(k, k === 'horse' ? color : undefined)) { toast(`${M0.emoji} You got a ${M0.name}! Press R to ride.`, '#ffd27a'); refresh() } else toast('Not enough gold!') }}>🪙 {UNLOCK_ALL ? 0 : M0.price}</button>}</div> })}
  </div>
}
function TourneyPanel({ g, close }) {
  const G = g.G
  return <div className={styles.list}>
    <p className={styles.say}>"HEAR YE! Three contests, three rounds each. Win bronze to try silver, win silver to try GOLD. Win every gold and you'll be CHAMPION OF DRAGONSPIRE!"</p>
    {Object.entries(TOURNEY).map(([k, T]) => { const have = G.tourney[k] || 0; return <div key={k} className={styles.qCard}><b>{T.emoji} {T.name} <span className={styles.medals}>{[0, 1, 2].map(r => <i key={r} className={r < have ? styles.medalOn : ''}>{MEDALS[r].split(' ')[0]}</i>)}</span></b><small>{T.desc}</small><div className={styles.row}>{[0, 1, 2].map(r => <button key={r} className={styles.mini} disabled={r > have && !UNLOCK_ALL} onClick={() => { if (g.startTourney(k, r)) close() }}>{MEDALS[r]}{r < have ? ' ✓' : ''} · prize 🪙{TOURNEY_PRIZE[r].gold}</button>)}</div></div> })}
    {G.flags.champion && <p>🏆 You are the CHAMPION OF DRAGONSPIRE!</p>}
    <div className={styles.qCard}><b>🏟️ The Arena {g.state.ev?.kind === 'arena' ? '— OPEN NOW!' : '(only during Arena events)'}</b><small>Survive 5 waves of monsters inside the Tourney Field. Big prizes: epic or legendary gear!</small><button className={styles.mini} disabled={g.state.ev?.kind !== 'arena' && !UNLOCK_ALL} onClick={() => { if (g.startTourney('arena', 0)) close() }}>⚔️ Enter the Arena</button></div>
  </div>
}
function TourHud({ t }) {
  if (t.event === 'arena') return <div className={styles.tourHud}><b>🏟️ ARENA · wave {t.wave || 0} / 5</b><span>{t.left || 0} monsters left</span><small>If your health runs out, you lose (but you don't fall).</small></div>
  if (t.event === 'archery') return <div className={styles.tourHud}><b>🎯 {Math.max(0, Math.ceil(t.time))}s</b><span>Targets: {t.score} / {t.goal}</span><small>Click to shoot · aim with the mouse</small></div>
  if (t.event === 'duel') return <div className={styles.tourHud}><b>⚔️ Sword Fight</b>{t.foe && <><span>{t.foe.name}</span><div className={styles.tourBar}><i style={{ width: `${Math.max(0, t.foe.hp / t.foe.max * 100)}%` }} /></div></>}<small>Make them yield! (If your health runs out, you lose the round.)</small></div>
  const pos = (v) => `${50 + v * 40}%`
  return <div className={styles.tourHud}><b>🐴 Joust · pass {Math.min(3, (t.pass || 0) + 1)} · You {t.you >= 10 ? 'WIN' : t.you} – {t.them} Them</b>
    <div className={styles.aimBar}><i className={styles.shieldMark} style={{ left: pos(t.shield || 0), width: `${t.tol * 40}%` }} /><i className={styles.lanceMark} style={{ left: pos(t.aim || 0) }} /></div>
    <small>{t.strike ? '⚔️ LANCE DOWN!' : 'A/D: move your lance (gold) onto their shield (red) · SPACE to strike as you meet!'}</small></div>
}

// ── part 3 panels ──
function EventHud({ e }) {
  const E = EVENTS[e.kind]
  return <div className={styles.eventHud}><b>{E.emoji} {E.name} · {Math.max(0, Math.ceil(e.t))}s</b>
    {e.kind === 'invasion' && <small>Wave {e.wave}/{e.waves} · {e.left ?? 0} invaders left · defend Brightwater!</small>}
    {e.kind === 'merchant' && <small>Zanzibar is in the village square (🐫)</small>}
    {e.kind === 'festival' && <small>{e.chase ? `🐔 Chicken Chase: ${e.chase.caught}/${e.chase.n} · ${Math.ceil(e.chase.t)}s — run into them!` : '+25% XP! Talk to Festival Fran in the square'}</small>}
    {e.kind === 'arena' && <small>Talk to the Herald at the Tourney Field</small>}
  </div>
}
function MerchantPanel({ g, refresh, toast }) {
  const G = g.G
  return <div className={styles.list}>
    <p className={styles.say}>"Greetings, friend! Treasures from across the seven seas… but only while I'm in town!"</p>
    {MERCHANT.map(m => <div key={m.id} className={styles.shopRow}><span>{m.emoji}</span><div><b>{m.name}</b><small>{m.desc}</small></div><button className={styles.btn} onClick={() => { if (g.buyMerchant(m.id)) { toast(`${m.emoji} Bought: ${m.name}!`, '#ffd27a'); refresh() } else toast('Not enough gold!') }}>🪙 {UNLOCK_ALL ? 0 : m.price}</button></div>)}
    <p className={styles.small}>You have 🪙 {G.gold}</p>
  </div>
}
function FranPanel({ g, close, toast }) {
  const ev = g.state.ev
  return <div className={styles.list}>
    <p className={styles.say}>"HAPPY HARVEST FESTIVAL! Everyone gets extra XP today. Want a pie? And… the chickens escaped AGAIN. Catch all 10 in 60 seconds for a prize!"</p>
    {!ev?.treat && <button className={styles.choice} onClick={() => { if (g.festivalTreat()) toast('🥧 Yum! Fully healed, and 2 health potions for later.', '#7aff8a') }}>🥧 Have a festival pie</button>}
    {!ev?.chase && !ev?.chaseDone && <button className={styles.choice} onClick={() => { if (g.startChickenChase()) { toast('🐔 GO! Catch them by running into them!', '#ffd27a'); close() } }}>🐔 Start the Great Chicken Chase!</button>}
    {ev?.chaseDone && <p className={styles.small}>You already did the Chicken Chase this festival!</p>}
    <button className={styles.choice} onClick={close}>👋 Bye!</button>
  </div>
}
function CastlePanel({ id, g, h, refresh, toast }) {
  const G = g.G, C = CASTLES[id], owned = g.castleOwned(id), stage = g.castleStage(id), tax = h?.castles?.[id]?.tax || 0
  if (!owned && id === 'sunspire') {
    const st = CASTLE_STAGES[stage], ok = st && g.hasMats(st.need) && (G.gold >= st.gold || UNLOCK_ALL)
    return <div className={styles.list}><p className={styles.say}>{C.desc}</p>
      <div className={styles.stages}>{CASTLE_STAGES.map((s2, i) => <span key={i} className={i < stage ? styles.stepDone : i === stage ? styles.stepNow : styles.stepLater}>{i < stage ? '✅' : '▫️'} {s2.name}</span>)}</div>
      {st && <div className={styles.shopRow}><span>🔨</span><div><b>Build: {st.name}</b><small>Needs {Object.entries(st.need).map(([k, n]) => k === 'trophy' ? '🏆1 boss trophy' : `${MATS[k].emoji}${G.mats[k] || 0}/${n}`).join(' · ')} · 🪙{UNLOCK_ALL ? 0 : st.gold}</small></div><button className={styles.btn} disabled={!ok} onClick={() => { if (g.buildCastleStage()) { toast(`🔨 ${st.name} built!`, '#ffd27a'); refresh() } }}>Build!</button></div>}
      <MatsList G={G} /></div>
  }
  if (!owned) return <div className={styles.list}><p className={styles.say}>{C.desc}</p>{id === 'highcrest' && <p className={styles.small}>Beat Morgrath the Dread King OR win every gold medal at the tournament, and the King will give it to you.</p>}</div>
  return <div className={styles.list}>
    <p className={styles.say}>"Welcome home, my liege! What shall we do today?"</p>
    <div className={styles.shopRow}><span>🪙</span><div><b>Collect taxes</b><small>Your castle earns gold while you play (up to {TAX_CAP}). Waiting: {tax}</small></div><button className={styles.btn} disabled={tax < 1} onClick={() => { const n = g.collectTax(id); toast(`🪙 +${n} gold in taxes!`, '#ffd27a'); refresh() }}>Collect</button></div>
    <div className={styles.shopRow}><span>🍗</span><div><b>Throw a royal feast</b><small>Heal fully and +25% damage for 3 minutes. 🪙100</small></div><button className={styles.btn} onClick={() => { if (g.feast()) toast('🍗 What a feast! You feel MIGHTY.', '#7aff8a'); else toast('Not enough gold!'); refresh() }}>Feast!</button></div>
    <div className={styles.shopRow}><span>🛏️</span><div><b>{G.home === id ? 'This is your home ✅' : 'Make this your home'}</b><small>When you fall, you wake up here instead of the village.</small></div><button className={styles.btn} disabled={G.home === id} onClick={() => { g.setHome(id); toast('🛏️ Home sweet castle!', '#ffd27a'); refresh() }}>Set home</button></div>
    <h3>Your banner</h3>
    <div className={styles.horses}>{Object.entries(BANNERS).map(([c, n]) => <button key={c} className={`${styles.horseBtn} ${G.banner === Number(c) ? styles.tabOn : ''}`} onClick={() => { g.setBanner(Number(c)); refresh() }}><i style={{ background: hex(Number(c)) }} />{n}</button>)}</div>
    <p className={styles.small}>Every castle you own gives you +5% damage. Own all three to become RULER OF DRAGONSPIRE. ({Object.keys(CASTLES).filter(k => g.castleOwned(k)).length}/3)</p>
  </div>
}
