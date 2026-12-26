// ── Night of the Living Zombie Cats ───────────────────────────────────
// Designed by a very brave kid. Mr. Chubbs, a cat in a talking top hat,
// has to cure a whole town of zombie cats, one cardboard box at a time.
import { useEffect, useRef, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styles from './ZombieCats.module.css'
import { SAVE_KEY, DIFFICULTY, TRAPS, TRAP_ORDER, BUILDS, JUNK, CATS, HAT_ITEMS, QUESTS, QUESTS2, PLACES, TH_STAGES, DECOR, DECOR_ORDER, WALL_COLORS, ROOF_COLORS, PARTS, PART_SLOTS, PET_COLORS, PET_NAMES, MOUNT_COST, UPGRADES, UPGRADE_ORDER, QUESTS3, QUESTS4, QUESTS4_EXTRA, GADGETS, GADGET_ORDER, TWIST, UPSIDE_KEY, newSave } from './data.js'
import { createGame } from './game.js'
import { audio, sfx, setMuted, isMuted, stopMusic } from './sound.js'
import { earn } from '../../hub/coins.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.diff ? s : null } catch { return null } }

export default function ZombieCats() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [muted, setMute] = useState(isMuted())
  const [sure, setSure] = useState(false)
  useEffect(() => () => stopMusic(), [])
  const upsideOpen = UNLOCK_ALL || (() => { try { return localStorage.getItem(UPSIDE_KEY) === '1' } catch { return false } })()
  if (screen === 'setup' || screen === 'setupUpside') return <Setup upside={screen === 'setupUpside'} onDone={(s) => { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }} onBack={() => setScreen('title')} />
  if (screen === 'play' && save) return <Play save={save} onQuit={() => { stopMusic(); setSave(loadSave()); setScreen('title') }} />
  return (
    <div className={styles.page}>
      <div className={styles.moonBg} />
      <div className={styles.title}>
        <div className={styles.kicker}>NIGHT OF THE</div>
        <h1 className={styles.logo}><span>LIVING</span> ZOMBIE CATS</h1>
        <div className={styles.hatGuy}><HatFace big /></div>
        <p className={styles.tag}>One night, every cat in the town of Hollowbrook turned into a <b>zombie cat</b>. Nobody knows why. Only one cat is left: <b>Mr. Chubbs</b>, and his top hat, which talks, tells terrible jokes, and has a whole lot of stuff inside it.</p>
        <p className={styles.tag}>Build traps. Cure the zombie cats. Survive the night.</p>
        {save && <button className={styles.bigBtn} onClick={() => { audio(); setScreen('play') }}>Continue <small>({DIFFICULTY[save.diff].name} · Day {save.day} · {save.cured.length} cats cured)</small></button>}
        {!sure ? <button className={save ? styles.btn : styles.bigBtn} onClick={() => { audio(); sfx.click(); if (save) setSure(true); else setScreen('setup') }}>{save ? 'New game' : 'Start'}</button>
          : <div className={styles.row}><span>Start over? Your town will be gone.</span><button className={styles.btn} onClick={() => { setSure(false); setScreen('setup') }}>Yes</button><button className={styles.btn} onClick={() => setSure(false)}>No</button></div>}
        {upsideOpen && <button className={`${styles.btn} ${styles.upsideBtn}`} onClick={() => { audio(); sfx.click(); setScreen('setupUpside') }}>🙃 Play UPSIDE-DOWN TOWN <small>(a brand-new game, starts over)</small></button>}
        <div className={styles.row}><button className={styles.btn} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button><Link className={styles.back} to="/">← Back to GameHub</Link></div>
        <p className={styles.small}>All 4 parts! Traps and curing, Mix-a-pet helper monsters, the Monster Mount, the Ghost Hearse, the Headless Principal, CERBERUS up at the mansion… and in PART 4: a storm that rains cats and dogs, the sewers, Professor Nibbles' Gadget Belt, and the MEGA HAT. (Part 4 designed by pdawg &amp; hdawg.)</p>
      </div>
    </div>
  )
}

function Setup({ onDone, onBack, upside }) {
  const [diff, setDiff] = useState('normal')
  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <h2 className={styles.h2}>{upside ? '🙃 Upside-down Town: how brave are you?' : 'How brave are you?'}</h2>{upside && <p className={styles.tag}>The town hangs upside down in a purple sky, gravity is floaty, and the zombie cats GLITCH. Starting this replaces your current game.</p>}
        <div className={styles.diffs}>{Object.entries(DIFFICULTY).map(([k, d]) => <button key={k} className={`${styles.diff} ${diff === k ? styles.diffOn : ''}`} onClick={() => { sfx.click(); setDiff(k) }}><b>{d.name}</b><small>{d.desc}</small><span>{'❤️'.repeat(d.hearts)}</span></button>)}</div>
        <div className={styles.row}><button className={styles.bigBtn} onClick={() => { sfx.fanfare(); const s = newSave(diff); if (upside) s.upside = true; onDone(s) }}>🎩 Let's go, Mr. Chubbs!</button><button className={styles.btn} onClick={onBack}>Back</button></div>
      </div>
    </div>
  )
}

export function HatFace({ big, talking }) {
  return <div className={`${styles.hat} ${big ? styles.hatBig : ''} ${talking ? styles.talking : ''}`}><div className={styles.hatTop}><i /><i /><b /></div><div className={styles.hatBand} /><div className={styles.hatBrim} /></div>
}

function Play({ save, onQuit }) {
  const mountRef = useRef(null), gRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [locked, setLocked] = useState(false)
  const [msgs, setMsgs] = useState([])
  const [floats, setFloats] = useState([])
  const [speech, setSpeech] = useState(null)
  const [banner, setBanner] = useState(null)
  const [menu, setMenu] = useState(null)
  const [bench, setBench] = useState(false)
  const [lab, setLab] = useState(false)
  const [twist, setTwist] = useState(null)
  const [story, setStory] = useState(null)
  const [p4done, setP4done] = useState(false)
  const [hub, setHub] = useState(false)
  const navigate = useNavigate()
  const [faint, setFaint] = useState(null)
  const [hurtT, setHurtT] = useState(0)
  const [tutorial, setTutorial] = useState(save.tutorial)
  const g = gRef.current
  const overlay = !!(menu || bench || lab || faint || tutorial || twist != null || story || p4done || hub)
  const showBanner = useCallback((b, ms = 4500) => { setBanner(b); clearTimeout(showBanner.t); showBanner.t = setTimeout(() => setBanner(null), ms) }, [])

  useEffect(() => {
    const game = createGame(mountRef.current, save, (ev) => {
      if (ev.type === 'hud') setHud(ev.hud)
      else if (ev.type === 'lock') setLocked(ev.locked)
      else if (ev.type === 'msg') { const id = Math.random(); setMsgs(m => [...m.slice(-3), { id, text: ev.text }]); setTimeout(() => setMsgs(m => m.filter(x => x.id !== id)), 5000) }
      else if (ev.type === 'float') { const id = Math.random(); setFloats(f => [...f.slice(-4), { id, text: ev.text }]); setTimeout(() => setFloats(f => f.filter(x => x.id !== id)), 1400) }
      else if (ev.type === 'say') { setSpeech({ text: ev.text, who: ev.who, glitch: ev.glitch, id: Math.random() }); clearTimeout(window.__zcSay); window.__zcSay = setTimeout(() => setSpeech(null), Math.max(4500, ev.text.length * 70)) }
      else if (ev.type === 'menu') { if (document.pointerLockElement) document.exitPointerLock?.(); setMenu(ev.tab) }
      else if (ev.type === 'bench') setBench(true)
      else if (ev.type === 'story') { if (document.pointerLockElement) document.exitPointerLock?.(); setStory({ id: ev.id, lines: ev.lines, step: 0 }) }
      else if (ev.type === 'part4done') { if (document.pointerLockElement) document.exitPointerLock?.(); setP4done(true); earn('zcats-part4', 100) }
      else if (ev.type === 'gamehub') setHub(true)
      else if (ev.type === 'lab') setLab(true)
      else if (ev.type === 'twist') { if (document.pointerLockElement) document.exitPointerLock?.(); setTwist(0); earn('zcats-cerberus', 80); try { localStorage.setItem(UPSIDE_KEY, '1') } catch { /* no storage */ } }
      else if (ev.type === 'banner') showBanner({ big: ev.big, small: ev.small, gold: ev.gold, night: ev.night }, ev.ms || 4500)
      else if (ev.type === 'principal') { showBanner({ big: 'PRINCIPAL CURED!', small: 'You put his head back on! He\'s Principal Pawsley again. He gave you a big pile of junk and a rare Spring Tail. Talk to him!', gold: true }, 9000); earn('zcats-principal', 50) }
      else if (ev.type === 'part2') { showBanner({ big: 'PART 2 COMPLETE!', small: 'From the mansion on the hill… three heads howl at the moon. One breathes FIRE. One breathes ICE. One crackles with LIGHTNING. (Part 3 is coming!)', gold: true }, 12000); earn('zcats-part2', 60) }
      else if (ev.type === 'hurt') { setHurtT(Date.now()) }
      else if (ev.type === 'faint') setFaint(ev)
      else if (ev.type === 'night') showBanner({ big: `NIGHT ${ev.night}`, small: 'The zombie cats are waking up… Survive until morning!', night: true }, 5000)
      else if (ev.type === 'dawn') { showBanner({ big: 'MORNING!', small: `You survived night ${ev.night}! All the junk around town is back.` }, 5000); earn('zcats-night' + ev.night, ev.night <= 5 ? 10 : 0) }
      else if (ev.type === 'sleep') showBanner({ big: 'Zzzzz…', small: 'You curl up in your cat bed and sleep until morning.' }, 3500)
      else if (ev.type === 'cured') { showBanner({ big: `${ev.name}!`, small: `You cured a ${CATS[ev.kind].name}! It's a happy cat again, heading for the treehouse. (${ev.total} cured)`, cure: true }, 4000); if (ev.total === 1) earn('zcats-cure1', 10); if (ev.total === 10) earn('zcats-cure10', 25) }
      else if (ev.type === 'quest') { const q = [...QUESTS, ...QUESTS2, ...QUESTS3, ...QUESTS4, ...QUESTS4_EXTRA].find(q => q.id === ev.id); showBanner({ big: '✔ QUEST DONE', small: q?.text }, 3500) }
      else if (ev.type === 'secret') { showBanner({ big: `⭐ SECRET COIN! ${ev.n}/${ev.total}`, small: `${ev.name}! ${ev.canUpgrade ? 'You have enough secret coins to UPGRADE your treehouse! Go to the workbench.' : 'Find more to make your treehouse bigger and better!'}`, secret: true }, 5000); earn('zcats-secret' + ev.n, ev.n % 5 === 0 ? 10 : 0) }
      else if (ev.type === 'upgraded') { showBanner({ big: ev.name.toUpperCase() + '!', small: 'Your treehouse got a HUGE upgrade. Go and look!', gold: true }, 5000); if (ev.stage === 4) earn('zcats-castle', 40) }
      else if (ev.type === 'part1') { showBanner({ big: 'PART 1 COMPLETE!', small: 'Ding… dong… The school bell rings all by itself, at midnight. And from the mansion on the hill: three barks, at the exact same time. (Part 2 is coming!)', gold: true }, 12000); earn('zcats-part1', 50) }
    })
    gRef.current = game
    return () => game.destroy()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { g?.setPaused(!locked || overlay) }, [locked, overlay, g])
  const resume = () => { setMenu(null); setBench(false); setLab(false); setHub(false); g?.lock() }

  const H = hud
  const hurtNow = Date.now() - hurtT < 400
  return (
    <div className={`${styles.play} ${H?.night ? styles.isNight : ''}`}>
      <div ref={mountRef} className={styles.mount} />
      {hurtNow && <div className={styles.hurt} />}
      {H?.disguise > 0 && <div className={styles.disguise}><span>🥸</span><b>ZOMBIE DISGUISE · {H.disguise}s</b></div>}
      {H && <>
        <div className={styles.crosshair}>{H.hand ? '◎' : '+'}</div>
        <div className={styles.topLeft}>
          <div className={styles.hearts}>{Array.from({ length: H.maxHearts }, (_, i) => <span key={i} className={i < H.hearts ? '' : styles.heartGone}>❤️</span>)}</div>
          <div className={styles.clock}><span className={styles.sunMoon}>{H.night ? '🌙' : H.dusk ? '🌇' : '☀️'}</span> Day {H.day} · {H.night ? `morning in ${H.clock}` : `night in ${H.clock}`}</div>
          <div className={styles.junk}>{Object.entries(JUNK).map(([k, j]) => <span key={k} title={j.name}>{j.emoji}{H.junk[k] || 0}</span>)}</div>
          <div className={styles.coins}><span>🪙 {H.coins}</span><span className={styles.secretCount}>⭐ {H.secret}/{H.secretTotal}</span></div>
          <div className={styles.dim}>🐈 {H.cured} cured{H.chasing ? <b className={styles.chasing}> · {H.chasing} chasing you!</b> : ''}</div>
          {H.pet && <div className={styles.dim}>🐾 {H.pet.name} {H.pet.parts}</div>}
        </div>
        <div className={styles.topRight}>
          <div className={styles.place}>{H.upside ? '🙃 ' : ''}{PLACES[H.area]?.name}</div>
          {H.quest && <div className={styles.quest}><small>HAT'S TO-DO LIST</small>{H.quest}</div>}
        </div>
        <div className={styles.trapBar}>
          {TRAP_ORDER.map((k, i) => <div key={k} className={`${styles.slot} ${H.sel === k ? styles.slotOn : ''} ${H.traps[k] ? '' : styles.slotEmpty}`} title={TRAPS[k].name}><small>{i + 1}</small><span>{TRAPS[k].emoji}</span><b>{H.traps[k] || 0}</b></div>)}
          <div className={`${styles.slot} ${styles.handSlot} ${H.hatGone ? styles.slotEmpty : ''}`}><small>R</small><span>{H.hatGone ? '❌' : H.hand ? HAT_ITEMS[H.hand].emoji : '🎩'}</span><b>{H.hatGone ? 'no hat!' : H.hand ? 'click!' : H.hatOut ? 'flying' : 'pull'}</b></div>
          {H.gadget && <div className={`${styles.slot} ${styles.gadgetSlot} ${H.gadget.ready ? '' : styles.slotEmpty}`} title={`${H.gadget.name} (G to use, C to change)`}><small>G · C</small><span>{H.gadget.emoji}</span><b>{H.gadget.ready ? 'ready' : H.gadget.left + 's'}</b></div>}
        </div>
        <div className={styles.selName}>{TRAPS[H.sel].name} · T to place{H.ride ? ` · riding the ${({ bike: 'bike 🚲', skate: 'skateboard 🛹', hearse: 'Ghost Hearse 👻', mount: 'Monster Mount 🦖' })[H.ride]}` : ''}{H.flash ? ' · 🔦 on' : ''}{H.climbing ? ' · 🧗 climbing! (Space to wall-jump)' : ''}{H.gadget ? ` · ${H.gadget.emoji} ${H.gadget.name} (G use · C change)` : ''}</div>
        {H.prompt && <div className={styles.prompt}><b>E</b> {H.prompt}</div>}
        {H.boss && <div className={styles.bossBar}><b>{H.boss.name}</b><div className={styles.bossHp}>{Array.from({ length: H.boss.max }, (_, i) => <span key={i} className={i < H.boss.hp ? styles.bossOn : ''} />)}</div><small>{H.boss.text ? H.boss.text : H.boss.stunned ? '⭐ HE\'S STUCK! Throw your hat at the floating head! (Q)' : 'Walk quietly (no Shift). Put traps where he\'ll step!'}</small></div>}
      </>}
      <div className={styles.floats}>{floats.map(f => <div key={f.id} className={styles.float}>{f.text}</div>)}</div>
      <div className={styles.msgs}>{msgs.map(m => <div key={m.id} className={styles.msg}>{m.text}</div>)}</div>
      {speech && <div key={speech.id} className={`${styles.speech} ${speech.glitch ? styles.speechGlitch : ''}`}><HatFace talking /><div className={styles.bubble}><small>{speech.who === 'mega' ? 'THE MEGA HAT' : 'THE HAT'}</small>{speech.text}</div></div>}
      {banner && <div className={`${styles.banner} ${banner.night ? styles.bannerNight : ''} ${banner.gold ? styles.bannerGold : ''} ${banner.cure ? styles.bannerCure : ''} ${banner.secret ? styles.bannerSecret : ''}`}><b>{banner.big}</b><small>{banner.small}</small></div>}

      {tutorial && <div className={styles.modalWrap}><div className={styles.modal}>
        <HatFace big talking />
        <h2>Day 1 in Hollowbrook</h2>
        <p>The whole town turned into <b>zombie cats</b> overnight. You're <b>Mr. Chubbs</b>, the last normal cat, and this is your hat. It's alive! It's called Hat-dini, and it thinks it's VERY funny.</p>
        <div className={styles.controls}>
          <div><b>WASD</b> move · <b>Shift</b> run · <b>Space</b> jump · <b>mouse</b> look</div>
          <div><b>Walk into a wall</b> to CLIMB it · <b>Space</b> while climbing to wall-jump</div>
          <div><b>Q</b> or <b>right-click</b>: throw your hat like a boomerang (BONK!)</div>
          <div><b>R</b>: pull something out of your hat · <b>click</b>: use or throw it</div>
          <div><b>1-7</b> pick a trap · <b>T</b> place it · <b>E</b> cure a trapped cat / use things</div>
          <div><b>F</b> flashlight · <b>V</b> ride (skateboard, bike, Ghost Hearse, Monster Mount) · <b>Tab</b> to-do list · <b>M</b> map</div>
        </div>
        <p className={styles.dim}>Collect junk around town (📦🧶🐟🔋🔩🌿). Build traps at the <b>workbench</b> in your treehouse (climb the rope ladder). Zombie cats can't climb, so the treehouse is safe. During the day they're sleepy; at <b>night</b> they swarm!</p>
        <button className={styles.bigBtn} onClick={() => { setTutorial(false); g?.startDay(); g?.lock() }}>Start Day 1</button>
      </div></div>}

      {!locked && !overlay && <div className={styles.modalWrap} onClick={() => g?.lock()}><div className={styles.pause}>
        <HatFace big /><h2>Paused</h2><p>Click to keep playing</p>
        <div className={styles.row} onClick={e => e.stopPropagation()}><button className={styles.btn} onClick={() => setMenu('quests')}>📜 To-do list</button><button className={styles.btn} onClick={() => setMenu('map')}>🗺️ Map</button><button className={styles.btn} onClick={() => setMenu('cats')}>🐈 Your cats</button><button className={styles.btn} onClick={onQuit}>Quit to title</button></div>
      </div></div>}

      {bench && H && <Bench g={g} hud={H} onClose={resume} />}
      {lab && H && <Lab g={g} onClose={resume} />}
      {twist != null && <Twist step={twist} setStep={setTwist} save={g?.save} onDone={() => { setTwist(null); g?.twistDone(); g?.lock() }} onQuit={onQuit} />}
      {story && <Story story={story} setStory={setStory} onDone={(id) => { setStory(null); g?.p4?.storyDone(id); g?.lock() }} />}
      {p4done && <Part4End save={g?.save} onDone={() => { setP4done(false); g?.lock() }} onQuit={onQuit} />}
      {hub && <div className={`${styles.modalWrap} ${styles.glitchWrap}`}><div className={`${styles.modal} ${styles.endCard}`}>
        <div className={styles.glitchTitle} data-text="GAMEHUB">GAMEHUB</div>
        <p>Mr. Chubbs puts a coin in the arcade machine. The screen goes fuzzy… and starts to PULL him in! On the other side: the GameHub, with all the other games.</p>
        <p className={styles.dim}>Your Zombie Cats game is saved. Come back any time!</p>
        <div className={styles.row}><button className={styles.bigBtn} onClick={() => { stopMusic(); navigate('/') }}>🕹️ Jump in!</button><button className={styles.btn} onClick={resume}>Stay in Hollowbrook</button></div>
      </div></div>}
      {menu && <Menu tab={menu} setTab={setMenu} g={g} hud={H} onClose={resume} />}
      {faint && <div className={styles.modalWrap}><div className={styles.modal}>
        <div className={styles.bigEmoji}>😵</div><h2>You fainted!</h2>
        <p>The zombie cats got you. Your hat dragged you all the way back to the treehouse.</p>
        {Object.keys(faint.lost).length > 0 && <p className={styles.dim}>You dropped some junk: {Object.entries(faint.lost).map(([k, n]) => `${JUNK[k].emoji}${n}`).join(' ')}</p>}
        <button className={styles.bigBtn} onClick={() => { setFaint(null); g?.wakeUp(); g?.lock() }}>Wake up</button>
      </div></div>}
    </div>
  )
}

const hex = (c) => '#' + c.toString(16).padStart(6, '0')
function TreehouseTab({ g, onChange }) {
  const s = g.save, th = s.th, st = TH_STAGES[th.stage], next = TH_STAGES[th.stage + 1], have = g.secretCount()
  return <div className={styles.homeTab}>
    <div className={styles.stageRow}>{Object.entries(TH_STAGES).map(([k, S]) => <div key={k} className={`${styles.stage} ${+k === th.stage ? styles.stageOn : +k < th.stage ? styles.stageDone : ''}`}><b>{S.name}</b><small>{S.secret ? `⭐ ${S.secret} secret coins` : 'where you start'}</small></div>)}</div>
    <p><b>Your home: {st.name}.</b> {st.desc}</p>
    {next ? <div className={styles.upgrade}>
      <span>Next: <b>{next.name}</b>: {next.desc}</span>
      <span className={styles.secretCount}>⭐ {Math.min(have, next.secret)}/{next.secret} secret coins</span>
      <button className={styles.bigBtn} disabled={have < next.secret && !UNLOCK_ALL} onClick={() => { if (g.upgrade()) onChange() }}>{have < next.secret && !UNLOCK_ALL ? `Find ${next.secret - have} more secret coin${next.secret - have > 1 ? 's' : ''}` : `⬆ Upgrade to the ${next.name}!`}</button>
    </div> : <p className={styles.ok}>👑 You found EVERY secret coin. It's a castle!</p>}
    <h3>Decorate it <span className={styles.coins}>🪙 {s.coins} coins</span></h3>
    <div className={styles.grid}>{DECOR_ORDER.map(k => { const D = DECOR[k], own = !!th.deco[k]
      return <div key={k} className={`${styles.card} ${own ? styles.cardDone : ''}`}><div className={styles.cardEmoji}>{D.emoji}</div><b>{D.name}</b><small>{D.desc}</small>{own ? <span className={styles.ok}>✔ Yours!</span> : <button className={styles.btn} disabled={s.coins < devPrice(D.cost)} onClick={() => { if (g.buyDecor(k)) onChange() }}>{devPrice(D.cost) ? `🪙 ${D.cost}` : 'FREE'}</button>}</div> })}</div>
    {th.deco.paint && <div className={styles.paint}>
      <div><b>Walls:</b> {WALL_COLORS.map((c, i) => <button key={i} className={`${styles.swatchBtn} ${th.wall === i ? styles.swatchOn : ''}`} style={{ background: hex(c) }} onClick={() => { g.paint(i, null); onChange() }} />)}</div>
      <div><b>Roof &amp; towers:</b> {ROOF_COLORS.map((c, i) => <button key={i} className={`${styles.swatchBtn} ${th.roof === i ? styles.swatchOn : ''}`} style={{ background: hex(c) }} onClick={() => { g.paint(null, i); onChange() }} />)}</div>
    </div>}
    <p className={styles.dim}>🪙 Coins are all over town (on roofs too!) and come back every morning. ⭐ Secret coins are hidden in tricky places: check the riddles in the menu (Tab → Secret coins).</p>
  </div>
}

function Cost({ cost, junk }) { return <span className={styles.cost}>{Object.entries(cost).map(([k, n]) => <span key={k} className={(junk[k] || 0) >= n ? '' : styles.short}>{JUNK[k].emoji}{n}</span>)}</span> }

function Bench({ g, hud, onClose }) {
  const [tab, setTab] = useState('traps')
  const [, force] = useState(0)
  const save = g.save
  return <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.wide}`}>
    <h2>🔨 The Workbench</h2>
    <div className={styles.junkRow}>{Object.entries(JUNK).map(([k, j]) => <span key={k}>{j.emoji} {j.name}: <b>{save.junk[k] || 0}</b></span>)}</div>
    <div className={styles.tabs}><button className={tab === 'traps' ? styles.tabOn : ''} onClick={() => setTab('traps')}>Traps</button><button className={tab === 'build' ? styles.tabOn : ''} onClick={() => setTab('build')}>Build</button><button className={tab === 'base' ? styles.tabOn : ''} onClick={() => setTab('base')}>🧪 Base</button><button className={tab === 'home' ? styles.tabOn : ''} onClick={() => setTab('home')}>🏡 Treehouse</button></div>
    {tab === 'home' && <TreehouseTab g={g} onChange={() => force(x => x + 1)} />}
    {tab === 'base' && <div className={styles.grid}>{UPGRADE_ORDER.map(k => { const U = UPGRADES[k], done = !!save.base?.[k], ok = !done && g.p2?.afford(U.cost)
      return <div key={k} className={`${styles.card} ${done ? styles.cardDone : ''}`}><div className={styles.cardEmoji}>{U.emoji}</div><b>{U.name}</b><small>{U.desc}</small><div className={styles.cardFoot}>{done ? <span className={styles.ok}>✔ Built! (by the tree)</span> : <Cost cost={U.cost} junk={save.junk} />}</div>{!done && <button className={styles.btn} disabled={!ok} onClick={() => { if (g.p2.buildUpgrade(k)) force(x => x + 1) }}>Build</button>}</div> })}</div>}
    {tab !== 'home' && tab !== 'base' && <div className={styles.grid}>
      {tab === 'traps' ? TRAP_ORDER.map((k, i) => { const T = TRAPS[k], have = save.traps[k] || 0, full = have >= hud.cap, ok = g.afford(T.cost) && !full
        return <div key={k} className={styles.card}><div className={styles.cardEmoji}>{T.emoji}</div><b>{i + 1}. {T.name}</b><small>{T.desc}</small><div className={styles.cardFoot}><Cost cost={T.cost} junk={save.junk} /><span className={styles.dim}>have {have}/{hud.cap}</span></div><button className={styles.btn} disabled={!ok} onClick={() => { if (g.craftTrap(k)) force(x => x + 1) }}>{full ? 'Pockets full' : 'Build'}</button></div> })
        : Object.entries(BUILDS).map(([k, B]) => { const done = !!save.built[k], ok = !done && g.afford(B.cost)
          return <div key={k} className={`${styles.card} ${done ? styles.cardDone : ''}`}><div className={styles.cardEmoji}>{B.emoji}</div><b>{B.name}</b><small>{B.desc}</small><div className={styles.cardFoot}>{done ? <span className={styles.ok}>✔ Built!</span> : <Cost cost={B.cost} junk={save.junk} />}</div>{!done && <button className={styles.btn} disabled={!ok} onClick={() => { if (g.build(k)) force(x => x + 1) }}>Build</button>}</div> })}
    </div>}
    <p className={styles.dim}>Junk comes back every morning. Look on rooftops, in yards, at the fish market (🐟), the school (🔋) and the graveyard (🔩🌿).</p>
    <button className={styles.bigBtn} onClick={onClose}>Done</button>
  </div></div>
}

function Menu({ tab, setTab, g, hud, onClose }) {
  const save = g?.save
  return <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.wide}`}>
    <div className={styles.tabs}>{[['quests', '📜 To-do list'], ['map', '🗺️ Map'], ['secret', '⭐ Secret coins'], ['cats', '🐈 Your cats'], ['bestiary', '🧟 Zombie cats']].map(([k, l]) => <button key={k} className={tab === k ? styles.tabOn : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'secret' && g && <div className={styles.list}><p className={styles.dim}>Secret coins are hidden in tricky places all over Hollowbrook. They never come back once you find them. The hat has a riddle for each one!</p>{g.secretList().map((c, i) => <div key={c.id} className={c.found ? styles.done : ''}>{c.found ? `⭐ ${c.name}` : `${i + 1}. 🎩 "${c.hint}"`}</div>)}</div>}
    {tab === 'quests' && <div className={styles.list}>{save?.p4 && <><h3>Part 4: The Hat's Secret</h3>{[...QUESTS4, ...QUESTS4_EXTRA].map(q => <div key={q.id} className={save?.quests[q.id] ? styles.done : ''}>{save?.quests[q.id] ? '✔' : '○'} {q.text}</div>)}{save.p4.stage === 'clues' && <p className={styles.dim}>Clues found: {['sewer', 'light', 'crypt', 'clock'].map(k => `${save.p4.clues[k] ? '✔' : '○'} ${{ sewer: 'sewers', light: 'lighthouse top', crypt: 'crypt', clock: 'school clock tower' }[k]}`).join(' · ')}</p>}{save.p4.belt && <p className={styles.dim}>Gadget Belt: {GADGET_ORDER.map(k => `${GADGETS[k].emoji} ${GADGETS[k].name}`).join(' · ')}. G to use, C to change.</p>}</>}{save?.boss?.principal && <><h3>Part 3</h3>{QUESTS3.map(q => <div key={q.id} className={save?.quests[q.id] ? styles.done : ''}>{save?.quests[q.id] ? '✔' : '○'} {q.text}</div>)}</>}<h3>Part 2</h3>{QUESTS2.map(q => <div key={q.id} className={save?.quests[q.id] ? styles.done : ''}>{save?.quests[q.id] ? '✔' : '○'} {q.text}</div>)}<h3>Part 1</h3>{QUESTS.map(q => <div key={q.id} className={save?.quests[q.id] ? styles.done : ''}>{save?.quests[q.id] ? '✔' : '○'} {q.text}</div>)}<p className={styles.dim}>Nights survived: {save?.night} · Cats cured: {save?.cured.length}</p></div>}
    {tab === 'map' && g && <TownMap g={g} />}
    {tab === 'cats' && <div className={styles.catGrid}>{save?.cured.length ? save.cured.map((c, i) => <div key={i} className={styles.catCard}><span className={styles.swatch} style={{ background: '#' + c.color.toString(16).padStart(6, '0') }} /> <b>{c.name}</b><small>was a {CATS[c.kind].name} · cured on day {c.day}</small></div>) : <p>No cats cured yet. Trap a zombie cat, then press E next to it!</p>}<p className={styles.dim}>Every cat you cure gives you a part for Mix-a-pet: {Object.entries(save?.parts || {}).filter(([, n]) => n > 0).map(([k, n]) => `${PARTS[k].emoji}${PARTS[k].name} ×${n}`).join(' · ') || 'none yet'}</p></div>}
    {tab === 'bestiary' && <div className={styles.grid}>{Object.entries(CATS).map(([k, c]) => <div key={k} className={styles.card}><b>{c.name}</b><small>{c.desc}</small>{save?.kinds[k] ? <span className={styles.ok}>✔ cured one!</span> : <span className={styles.dim}>not cured yet</span>}</div>)}</div>}
    <button className={styles.bigBtn} onClick={onClose}>Back to the game</button>
  </div></div>
}

function TownMap({ g }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, x = cv.getContext('2d'), Wd = cv.width, Ht = cv.height, s = Wd / 210
    const P = (wx, wz) => [(wx + 105) * s, (wz + 105) * s]
    const { W, P: pl, cats, friends } = g.debug
    x.fillStyle = '#2a3a2a'; x.fillRect(0, 0, Wd, Ht)
    x.fillStyle = '#1a3a5a'; x.fillRect(0, P(0, 78)[1], Wd, Ht)
    x.fillStyle = '#4a4a54'; for (const r of [-40, 0, 40]) { const [a] = P(r - 4, 0); x.fillRect(a, 0, 8 * s, P(0, 52)[1]); const [, b] = P(0, r - 4); x.fillRect(0, b, Wd, 8 * s) }
    for (const b of W.boxes) { if (b.tag === 'bound') continue; const [a, c] = P(b.x0, b.z0); x.fillStyle = b.tag === 'deck' ? '#8a6a4a' : '#8a7a9a'; x.fillRect(a, c, (b.x1 - b.x0) * s, (b.z1 - b.z0) * s) }
    x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffe8a0'
    for (const [t, wx, wz] of [['🌳 Treehouse', -24, 14], ['⛲ Square', 0, -6], ['🪦 Graveyard', -72, -66], ['⛪ Church', -70, -36], ['🏫 School', 70, -90], ['🛝 Playground', 72, -48], ['🐟 Fish Market', 0, 56], ['⚓ Docks', 0, 86], ['🏚️ Mansion', 0, -96], ...(g.save.p4 && g.save.p4.stage !== 'storm' ? [['🕳️ Manhole', 11, 9]] : [])]) x.fillText(t, ...P(wx, wz))
    for (const f of friends) { x.fillStyle = '#ffd890'; x.beginPath(); x.arc(...P(f.x, f.z), 2, 0, 7); x.fill() }
    for (const c of cats) { x.fillStyle = c.state === 'chase' ? '#ff3a2a' : '#8adf4a'; x.beginPath(); x.arc(...P(c.x, c.z), 3, 0, 7); x.fill() }
    const [px, pz] = P(pl.x, pl.z); x.save(); x.translate(px, pz); x.rotate(-pl.yaw); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 6); x.lineTo(-6, 6); x.fill(); x.restore()
  }, [g])
  return <div><canvas ref={ref} width={620} height={580} className={styles.map} /><p className={styles.dim}>White arrow: you · green: zombie cats · red: chasing you · yellow: your cured cats</p></div>
}

const hexc = (c) => '#' + c.toString(16).padStart(6, '0')
function Lab({ g, onClose }) {
  const save = g.save, p2 = g.p2
  const [, force] = useState(0)
  const firstOwned = (slot) => PART_SLOTS[slot].find(p => save.parts[p] > 0) || null
  const [pick, setPick] = useState(() => ({ tail: firstOwned('tail'), ears: firstOwned('ears'), claws: firstOwned('claws') }))
  const [color, setColor] = useState(PET_COLORS[0])
  const [name, setName] = useState(() => PET_NAMES[Math.floor(Math.random() * PET_NAMES.length)])
  const can = pick.tail && pick.ears && pick.claws && ['tail', 'ears', 'claws'].every(s => save.parts[pick[s]] > 0)
  const active = save.pets[save.pet]
  const mountOk = !save.mount && active && p2.afford(MOUNT_COST)
  return <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.wide}`}>
    <h2>🧪 Mix-a-pet Lab</h2>
    <p className={styles.dim}>Every zombie cat you cure gives you one part. Pick a <b>tail</b>, <b>ears</b> and <b>claws</b>, drop them in the cauldron, and… IT'S ALIVE! Your pet follows you and helps fight zombie cats.</p>
    {['tail', 'ears', 'claws'].map(slot => <div key={slot} className={styles.partRow}>
      <b className={styles.partSlot}>{slot === 'tail' ? 'Tail' : slot === 'ears' ? 'Ears' : 'Claws'}</b>
      <div className={styles.parts}>{PART_SLOTS[slot].map(p => { const n = save.parts[p] || 0, P = PARTS[p]
        return <button key={p} disabled={!n} className={`${styles.part} ${pick[slot] === p ? styles.partOn : ''}`} onClick={() => setPick(x => ({ ...x, [slot]: p }))} title={P.desc}><span>{P.emoji}</span><b>{P.name}</b><small>×{n}</small></button> })}</div>
      {pick[slot] && <small className={styles.partDesc}>{PARTS[pick[slot]].desc}</small>}
    </div>)}
    <div className={styles.partRow}><b className={styles.partSlot}>Colour</b><div className={styles.parts}>{PET_COLORS.map(c => <button key={c} className={`${styles.swatchBtn} ${color === c ? styles.swatchOn : ''}`} style={{ background: hexc(c) }} onClick={() => setColor(c)} />)}</div></div>
    <div className={styles.partRow}><b className={styles.partSlot}>Name</b><input className={styles.nameInput} value={name} maxLength={18} onChange={e => setName(e.target.value)} /></div>
    <button className={styles.bigBtn} disabled={!can} onClick={() => { if (p2.mixPet({ ...pick, color, name: name.trim() || 'Gloop' })) { force(x => x + 1); setPick({ tail: firstOwned('tail'), ears: firstOwned('ears'), claws: firstOwned('claws') }); setName(PET_NAMES[Math.floor(Math.random() * PET_NAMES.length)]) } }}>{can ? '🧪 MIX IT!' : 'Cure more zombie cats to get parts!'}</button>
    {save.pets.length > 0 && <>
      <h3>Your pets</h3>
      <div className={styles.grid}>{save.pets.map((pt, i) => <div key={i} className={`${styles.card} ${i === save.pet ? styles.cardDone : ''}`}>
        <div className={styles.cardEmoji}>{PARTS[pt.tail].emoji}{PARTS[pt.ears].emoji}{PARTS[pt.claws].emoji}</div>
        <b style={{ color: hexc(pt.color) }}>{pt.name}</b><small>{PARTS[pt.tail].name} · {PARTS[pt.ears].name} · {PARTS[pt.claws].name}</small>
        {i === save.pet ? <span className={styles.ok}>✔ With you now</span> : <button className={styles.btn} onClick={() => { p2.setPet(i); force(x => x + 1) }}>Bring this one</button>}
      </div>)}</div>
      <div className={styles.upgrade}>
        <span>🦖 <b>Monster Mount:</b> grow your pet GIANT and ride it! (V to ride, Space = huge leap, land on zombie cats to STOMP them dizzy.)</span>
        {save.mount ? <span className={styles.ok}>✔ Your pet can grow big any time: press V to ride!</span> : <><Cost cost={MOUNT_COST} junk={save.junk} /><button className={styles.bigBtn} disabled={!mountOk} onClick={() => { if (p2.growMount()) force(x => x + 1) }}>Grow {active?.name || 'your pet'} GIANT!</button></>}
      </div>
    </>}
    <button className={styles.bigBtn} onClick={onClose}>Done</button>
  </div></div>
}

const WHO = { hat: 'THE HAT', narrator: '', pawsley: 'PRINCIPAL PAWSLEY', pup: 'THE PUPPY (all three heads)', chubbs: 'MR. CHUBBS', nibbles: 'PROFESSOR NIBBLES 🐀', mega: 'THE MEGA HAT' }
function Story({ story, setStory, onDone }) {
  const { id, lines, step } = story, line = lines[step]
  useEffect(() => { sfx.click() }, [step])
  const next = () => { if (step + 1 >= lines.length) onDone(id); else setStory({ ...story, step: step + 1 }) }
  const spooky = id === 'reveal' || line.who === 'mega'
  return <div className={`${styles.modalWrap} ${spooky ? styles.glitchWrap : ''}`} onClick={next}>
    <div className={`${styles.modal} ${styles.twistBox} ${spooky && step >= 5 ? styles.shakeBox : ''}`}>
      {(line.who === 'hat' || line.who === 'mega') && <div className={line.who === 'mega' ? styles.megaFace : ''}><HatFace big talking /></div>}
      {line.who === 'nibbles' && <div className={styles.bigEmoji}>🐀</div>}
      {line.who === 'chubbs' && <div className={styles.bigEmoji}>🐈</div>}
      {WHO[line.who] && <small className={styles.who}>{WHO[line.who]}</small>}
      <p className={line.who === 'narrator' ? styles.narrate : styles.twistLine}>{line.text}</p>
      <small className={styles.dim}>click to continue ({step + 1}/{lines.length})</small>
    </div>
  </div>
}
function Part4End({ save, onDone, onQuit }) {
  return <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.endCard}`}>
    <div className={styles.goldTitle}>PART 4 COMPLETE!</div>
    <p>The Mega Hat is just Hat-dini again, every cat in Hollowbrook is cured, and Mr. Chubbs can TALK. (He was just shy.)</p>
    <div className={styles.stats}>
      <span>📅 {save?.day} days</span><span>🐈 {save?.cured.length} cats cured</span><span>🔍 4 clues</span><span>🎩 1 hat, forgiven</span>
    </div>
    <p className={styles.credits}>PART 4: THE HAT'S SECRET<br />Story &amp; ideas: pdawg &amp; hdawg<br />Gadgets: Professor Nibbles<br />Jokes: Hat-dini (now 10% better)</p>
    <div className={styles.upsideUnlock}>📮 <b>A postcard from SPOOKYPORT-ON-SEA…</b><small>A haunted carnival. Cats turning into ROBOTS. To be continued in Part 5!</small></div>
    <div className={styles.row}><button className={styles.bigBtn} onClick={onDone}>Keep playing</button><button className={styles.btn} onClick={onQuit}>Title screen</button></div>
  </div></div>
}
function Twist({ step, setStep, save, onDone, onQuit }) {
  const last = step >= TWIST.length
  useEffect(() => { sfx.click() }, [step])
  if (last) return <div className={`${styles.modalWrap} ${styles.glitchWrap}`}><div className={`${styles.modal} ${styles.endCard}`}>
    <div className={styles.glitchTitle} data-text="THE END?">THE END?</div>
    <p>Hollowbrook is saved. Every zombie cat is a happy cat again, there's a three-headed puppy living in your treehouse… and you know the truth.</p>
    <div className={styles.stats}>
      <span>📅 {save?.day} days</span><span>🌙 {save?.night} nights survived</span><span>🐈 {save?.cured.length} cats cured</span>
      <span>🐾 {save?.pets?.length || 0} pets mixed</span><span>⭐ {Object.keys(save?.secret || {}).length} secret coins</span>
    </div>
    <p className={styles.credits}>NIGHT OF THE LIVING ZOMBIE CATS<br />Game design: a very brave kid<br />Jokes: Hat-dini (sorry)</p>
    <div className={styles.upsideUnlock}>🙃 <b>UPSIDE-DOWN TOWN UNLOCKED!</b><small>Start it from the title screen.</small></div>
    <div className={styles.row}><button className={styles.bigBtn} onClick={onDone}>Keep playing</button><button className={styles.btn} onClick={onQuit}>Title screen</button></div>
  </div></div>
  const line = TWIST[step]
  return <div className={`${styles.modalWrap} ${styles.glitchWrap} ${step >= 4 ? styles.glitchHard : ''}`} onClick={() => setStep(step + 1)}>
    {step >= 4 && <div className={styles.codeRain}>{'zombieCats.update(dt) · mrChubbs.hat.jokes[14] · DAY_LEN = 300 · cats.push(new Cat()) · if (night) spawn() · hat.throw() · '.repeat(12)}</div>}
    <div className={`${styles.modal} ${styles.twistBox}`}>
      {line.who === 'hat' && <HatFace big talking />}
      {WHO[line.who] && <small className={styles.who}>{WHO[line.who]}</small>}
      <p className={line.who === 'narrator' ? styles.narrate : styles.twistLine}>{line.text}</p>
      <small className={styles.dim}>click to continue ({step + 1}/{TWIST.length})</small>
    </div>
  </div>
}
