// ── Hollowstar ─────────────────────────────────────────────────────────
// A curse has fallen on the town, and its islands float apart in a starry
// void. Pick a hero, light your lantern, fly between the islands, solve the
// puzzle bosses and break the five seals. (Part 1: Hearthstone, Gloomwick,
// Whisperwood and two secret islands.)
import { useEffect, useRef, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import styles from './Hollowstar.module.css'
import { SAVE_KEY, DIFFICULTY, HEROES, PETS, MONSTERS, BOSSES, INGREDIENTS, ITEMS, RECIPES, CHARMS, SHOP, SPELLS, SKILLS, ISLANDS, MAIN_ISLANDS, SEAL_NAMES, SPIRITS, SECRETS_TOTAL, DECOR, ENDINGS, REKINDLE_SECRETS, sealsOpen, deepOpen, newSave } from './data.js'
import { createGame } from './game.js'
import { audio, sfx, setMuted, isMuted, stopMusic } from './sound.js'
import { earn } from '../../hub/coins.js'
import { devPrice } from '../../shared/devUnlock.js'

function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.hero && HEROES[s.hero] ? s : null } catch { return null } }
const NAMES = ['Wren', 'Pip', 'Moth', 'Ash', 'Juniper', 'Rook', 'Sable', 'Fen', 'Tuck', 'Nell', 'Bram', 'Ivy', 'Corvin', 'Lark', 'Ozzie']

export default function Hollowstar() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [muted, setMute] = useState(isMuted())
  const [confirmNew, setConfirmNew] = useState(false)
  useEffect(() => () => stopMusic(), [])
  if (screen === 'setup') return <Setup onDone={(s) => { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); setSave(s); setScreen('play') }} onBack={() => setScreen('title')} />
  if (screen === 'play' && save) return <Play save={save} onQuit={() => { stopMusic(); setSave(loadSave()); setScreen('title') }} />
  const H = save && HEROES[save.hero]
  return (
    <div className={styles.page}>
      <div className={styles.starsBg} />
      <div className={styles.title}>
        <div className={styles.logoStar}>✦</div>
        <h1 className={styles.logo}>HOLLOWSTAR</h1>
        <p className={styles.tag}>The night the stars went out, a curse tore the town apart. Now its islands float in a starry void, full of things that shouldn't be. Light your lantern. Break the five seals.</p>
        {save && <button className={styles.bigBtn} onClick={() => { audio(); setScreen('play') }}>Continue: {save.name} <small>({H.emoji} level {save.level} {H.name} · {DIFFICULTY[save.diff].name} · {save.seals.filter(Boolean).length}/5 seals{save.endings && Object.keys(save.endings).length ? ` · endings ${Object.keys(save.endings).length}/3` : ''})</small></button>}
        {!confirmNew ? <button className={save ? styles.btn : styles.bigBtn} onClick={() => { audio(); sfx.click(); if (save) setConfirmNew(true); else setScreen('setup') }}>{save ? 'Start a new game' : 'Begin'}</button>
          : <div className={styles.row}><span>Start over? Your current game will be replaced.</span><button className={styles.btn} onClick={() => { setConfirmNew(false); setScreen('setup') }}>Yes, start over</button><button className={styles.btn} onClick={() => setConfirmNew(false)}>No, keep it</button></div>}
        <div className={styles.row}>
          <button className={styles.btn} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
          <Link className={styles.back} to="/">← Back to GameHub</Link>
        </div>
        <p className={styles.small}>The complete adventure: nine islands, eight heroes, a buddy, nine secrets, the Dreamer… and three different endings. ⚠️ This game is pretty scary!</p>
      </div>
    </div>
  )
}

// ── new game: difficulty → hero → pet → name ──
function Setup({ onDone, onBack }) {
  const [step, setStep] = useState(0)
  const [diff, setDiff] = useState('normal'), [hero, setHero] = useState('hunter'), [pet, setPet] = useState('dog'), [name, setName] = useState(NAMES[Math.floor(Math.random() * NAMES.length)])
  const H = HEROES[hero]
  const steps = ['How brave are you?', 'Choose your hero', 'Choose your pet', 'What\'s your name?']
  return (
    <div className={styles.page}>
      <div className={styles.starsBg} />
      <div className={styles.setup}>
        <div className={styles.stepDots}>{steps.map((s, i) => <span key={s} className={i === step ? styles.dotOn : i < step ? styles.dotDone : ''}>{i + 1}</span>)}</div>
        <h2 className={styles.h2}>{steps[step]}</h2>
        {step === 0 && <div className={styles.cards3}>{Object.entries(DIFFICULTY).map(([id, d]) => <button key={id} className={`${styles.card} ${diff === id ? styles.cardOn : ''}`} onClick={() => { sfx.click(); setDiff(id) }}><span className={styles.cardEmoji}>{d.emoji}</span><b>{d.name}</b><small>{d.desc}</small></button>)}</div>}
        {step === 1 && <>
          <div className={styles.cards4}>{Object.entries(HEROES).map(([id, h]) => <button key={id} disabled={h.locked} className={`${styles.card} ${hero === id ? styles.cardOn : ''} ${h.locked ? styles.cardLocked : ''}`} onClick={() => { sfx.click(); setHero(id) }}><span className={styles.cardEmoji}>{h.emoji}</span><b>{h.name}</b><small>{h.locked ? `🔒 Coming in Part 2. ${h.desc}` : h.desc}</small></button>)}</div>
          {!H.locked && <div className={styles.info}>
            <div><b>❤️ {H.hp} health · 💙 {H.mana} mana</b></div>
            <div>🖱️ Left click: <b>{H.melee.name}</b> · Right click: <b>{H.shot.name}</b>{H.shot.cost ? ` (${H.shot.cost} mana)` : ''}</div>
            <div>Q: <b>{H.special.name}</b>: {H.special.desc}</div>
            <div>✨ {H.perk}</div>
          </div>}
        </>}
        {step === 2 && <div className={styles.cards3}>{Object.entries(PETS).map(([id, p]) => <button key={id} className={`${styles.card} ${pet === id ? styles.cardOn : ''}`} onClick={() => { sfx.click(); setPet(id) }}><span className={styles.cardEmoji}>{p.emoji}</span><b>{p.name}</b><small>{p.desc}</small></button>)}
          <div className={`${styles.card} ${styles.cardLocked}`}><span className={styles.cardEmoji}>🧑‍🤝‍🧑</span><b>Hero buddy</b><small>Later, call a second hero at the Hero Hall on your home island. They fight with you, and you can SWAP to play as them (B).</small></div></div>}
        {step === 3 && <div className={styles.row}>
          <input className={styles.input} value={name} maxLength={16} onChange={e => setName(e.target.value)} aria-label="Your name" />
          <button className={styles.btn} onClick={() => setName(NAMES[Math.floor(Math.random() * NAMES.length)])}>🎲</button>
        </div>}
        <div className={styles.row}>
          <button className={styles.btn} onClick={() => step ? setStep(step - 1) : onBack()}>← Back</button>
          {step < 3 ? <button className={styles.bigBtn} disabled={step === 1 && H.locked} onClick={() => { sfx.click(); setStep(step + 1) }}>Next →</button>
            : <button className={styles.bigBtn} onClick={() => { sfx.level(); onDone(newSave({ hero, pet, diff, name: name.trim() || 'Wren' })) }}>Light your lantern ✦</button>}
        </div>
      </div>
    </div>
  )
}

// ── playing ──
const KEYS_HELP = [['WASD', 'walk · fly'], ['Mouse', 'look'], ['Left click', 'attack'], ['Right click', 'shoot / magic'], ['F', 'lantern on/off'], ['Q', 'special ability'], ['E', 'talk · open · use'], ['C', 'crouch (sneak / hide) · fly down'], ['Space', 'jump · fly up'], ['Shift', 'run · fly fast'], ['1–4', 'potion, oil, tea, mana'], ['G', 'throw a Light Bomb'], ['Z X V', 'spells (find spell books!)'], ['B', 'swap with your buddy'], ['T', 'spring trap (Inventor)'], ['R', 'turn a decoration'], ['Tab', 'bag'], ['K', 'skills'], ['J', 'monster journal'], ['M', 'star map']]

function Play({ save, onQuit }) {
  const mountRef = useRef(null), gameRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [locked, setLocked] = useState(false)
  const [menu, setMenu] = useState(null) // 'bag' | 'skills' | 'journal' | 'map' | 'craft' | 'shop' | 'help'
  const [talk, setTalk] = useState(null)
  const [dead, setDead] = useState(null)
  const [sleep, setSleep] = useState(null)
  const [finale, setFinale] = useState(null)
  const [ending, setEnding] = useState(null)
  const [altar, setAltar] = useState(false)
  const [msgs, setMsgs] = useState([])
  const [banner, setBanner] = useState(null)
  const [floats, setFloats] = useState([])
  const [loot, setLoot] = useState(null)
  const [petMsg, setPetMsg] = useState(null)
  const [fx, setFx] = useState({ hurt: 0, flash: 0, scare: 0, shake: 0 })
  const [pixel, setPixel] = useState(() => +(localStorage.getItem('hollowstar-pixel') || 3))
  const [, force] = useState(0)
  const rerender = useCallback(() => force(n => n + 1), [])
  const overlay = !!(menu || talk || dead || sleep || finale || ending || altar)
  const timers = useRef([])
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.current.push(t) }

  const showBanner = (b, ms = 3500) => { setBanner(b); later(() => setBanner(x => x === b ? null : x), ms) }
  const addMsg = (text) => { const m = { id: Math.random(), text }; setMsgs(l => [...l.slice(-3), m]); later(() => setMsgs(l => l.filter(x => x !== m)), 6000) }

  useEffect(() => {
    const g = createGame(mountRef.current, save, (ev) => {
      if (ev.type === 'hud') setHud(ev.hud)
      else if (ev.type === 'lock') setLocked(ev.locked)
      else if (ev.type === 'msg') addMsg(ev.text)
      else if (ev.type === 'menu') { setMenu(ev.tab) }
      else if (ev.type === 'talk') setTalk({ id: ev.id, line: 0 })
      else if (ev.type === 'dead') setDead({ lost: ev.lost })
      else if (ev.type === 'sleep') setSleep({ night: ev.night })
      else if (ev.type === 'float') { const f = { id: Math.random(), text: ev.text }; setFloats(l => [...l, f]); later(() => setFloats(l => l.filter(x => x !== f)), 1600) }
      else if (ev.type === 'loot') { setLoot(ev.items); later(() => setLoot(x => x === ev.items ? null : x), 4500) }
      else if (ev.type === 'pet') { setPetMsg(ev.text); later(() => setPetMsg(x => x === ev.text ? null : x), 3000) }
      else if (ev.type === 'hurt') setFx(f => ({ ...f, hurt: Date.now() }))
      else if (ev.type === 'flash') setFx(f => ({ ...f, flash: Date.now() }))
      else if (ev.type === 'scare') setFx(f => ({ ...f, scare: Date.now() }))
      else if (ev.type === 'shake') setFx(f => ({ ...f, shake: Date.now() }))
      else if (ev.type === 'level') showBanner({ big: `LEVEL ${ev.level}!`, small: '+1 skill point: press K to spend it', gold: true })
      else if (ev.type === 'discover') { const d = ISLANDS[ev.id]; showBanner({ big: d.name, small: d.secret ? '✦ A secret island! ✦' : `Discovered: ${d.sub}` }, 4000) }
      else if (ev.type === 'zone') { if (ev.id !== 'void') { const d = ISLANDS[ev.id]; showBanner({ big: d.name, small: d.sub, quiet: true }, 2500) } }
      else if (ev.type === 'secret') { showBanner({ big: '✦ SECRET FOUND ✦', small: `${ev.text} (${ev.count} of ${ev.total})`, gold: true }, 4500); earn('hollowstar-secret-' + ev.id, 10) }
      else if (ev.type === 'spell') showBanner({ big: `NEW SPELL: ${SPELLS[ev.id].name.toUpperCase()}`, small: `Press ${SPELLS[ev.id].key} to cast it`, gold: true })
      else if (ev.type === 'journal') addMsg(`📖 New monster in your journal: ${(MONSTERS[ev.id] || BOSSES[ev.id]).name}. (J)`)
      else if (ev.type === 'bossStart') showBanner({ big: ev.name, small: ev.hint, boss: true }, 6000)
      else if (ev.type === 'boss') { showBanner({ big: `${ev.name} IS DEFEATED!`, small: `The seal of ${SEAL_NAMES[BOSSES[ev.id].seal]} is broken! +300 XP · +150 gold`, gold: true }, 6000); earn('hollowstar-' + ev.id, 25) }
      else if (ev.type === 'part1') { showBanner({ big: 'TWO SEALS BROKEN!', small: 'The curse barriers around Grimhold Castle, the Emberdeep and the Under-Vault SHATTER! Fly there and break the last three seals.', gold: true }, 9000); earn('hollowstar-part1', 40) }
      else if (ev.type === 'time') addMsg(ev.night ? '🌙 Night has fallen.' : '🌅 Morning.')
      else if (ev.type === 'finale') setFinale({ secrets: ev.secrets, need: ev.need, line: 0 })
      else if (ev.type === 'altar') setAltar(true)
      else if (ev.type === 'swap') showBanner({ big: `${HEROES[ev.hero].emoji} ${HEROES[ev.hero].name.toUpperCase()}`, small: 'You swapped! Press B to swap back.', quiet: true }, 2500)
      else if (ev.type === 'allSeals') { showBanner({ big: 'ALL FIVE SEALS ARE BROKEN!', small: 'The ground shakes. Far below and beyond the Under-Vault, a new island rises out of the dark: THE DREAMING DEEP. Something there is dreaming…', gold: true }, 10000); earn('hollowstar-part2', 60) }
    })
    g.setPixel(pixel)
    gameRef.current = g; window.__hollowstar = g
    return () => { timers.current.forEach(clearTimeout); g.destroy(); if (window.__hollowstar === g) delete window.__hollowstar }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // pause whenever something is on top, or the mouse isn't locked
  useEffect(() => { gameRef.current?.setPaused(overlay || !locked) }, [overlay, locked])
  useEffect(() => {
    const k = (e) => {
      const key = e.key.toLowerCase()
      if (!overlay) return
      if (key === 'escape' || ((key === 'tab' || key === 'i') && menu === 'bag') || (key === 'm' && menu === 'map') || (key === 'j' && menu === 'journal') || (key === 'k' && menu === 'skills')) { e.preventDefault(); closeAll() }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  const closeAll = () => { setMenu(null); setTalk(null); setSleep(null); setAltar(false); gameRef.current?.lock() }
  const g = gameRef.current, S = save
  const pct = (a, b) => `${Math.max(0, Math.min(100, a / b * 100))}%`

  return (
    <div className={`${styles.play} ${fx.shake && Date.now() - fx.shake < 400 ? styles.shake : ''}`}>
      <div ref={mountRef} className={styles.mount} />
      {hud && <>
        {/* fear + darkness */}
        <div className={styles.vignette} style={{ opacity: Math.max(0, 1 - hud.san / 45) * 0.95 }} />
        {hud.san < 20 && <div className={styles.wobble} />}
        <div key={"h" + fx.hurt} className={styles.hurtFlash} />
        <div key={'f' + fx.flash} className={styles.whiteFlash} />
        {fx.scare > 0 && Date.now() - fx.scare < 900 && <ScareFace key={"s" + fx.scare} />}
        {/* crosshair */}
        {!overlay && locked && <div className={styles.cross}>+</div>}
        {/* island labels in the void */}
        {hud.labels.map(l => <div key={l.id} className={`${styles.islandLabel} ${l.locked ? styles.islandLocked : ''}`} style={{ left: l.x + '%', top: l.y + '%' }}>{l.locked ? '🔒 ' : ''}{l.name}<small>{l.dist}m</small></div>)}
        {/* top left: bars */}
        <div className={styles.bars}>
          <div className={styles.who}>{S.name} · Lv {hud.level} {HEROES[hud.hero].emoji} {HEROES[hud.hero].name}</div>
          <Bar label="❤️" v={hud.hp} max={hud.maxHp} cls={styles.hpFill} />
          <Bar label="💙" v={hud.mana} max={hud.maxMana} cls={styles.manaFill} />
          <Bar label="💜" v={hud.san} max={hud.maxSan} cls={styles.sanFill} title="Courage: drops in the dark" />
          <Bar label={hud.lanternOn ? '🏮' : '⚫'} v={hud.fuel} max={100} cls={styles.fuelFill} title="Lantern oil" />
          {hud.buddy && <Bar label={HEROES[hud.buddy.hero].emoji} v={hud.buddy.hp} max={hud.buddy.max} cls={hud.buddy.down ? styles.downFill : styles.buddyFill} title={`Your buddy: ${HEROES[hud.buddy.hero].name} (B to swap)`} />}
          {hud.buddy?.down > 0 && <div className={styles.small2}>💫 {HEROES[hud.buddy.hero].name} is knocked out ({hud.buddy.down}s)</div>}
          <div className={styles.xp}><i style={{ width: pct(hud.xp, hud.xpNext) }} /></div>
          <div className={styles.small2}>🪙 {hud.gold} · {hud.night ? '🌙 Night' : '☁️ Day'}{hud.sp > 0 ? ` · ⭐ ${hud.sp} skill point${hud.sp > 1 ? 's' : ''} (K)` : ''}</div>
        </div>
        {/* top right: place */}
        <div className={styles.place}><b>{hud.zoneName}</b>{hud.mode === 'void' && <small>Floating · Space up · C down · Shift fast</small>}{hud.crouch && hud.mode === 'ground' && <small>{hud.hidden ? '🌿 Hidden in a bush' : '🤫 Sneaking'}</small>}{hud.buff.vanish > 0 && <small>🌫️ Invisible {Math.ceil(hud.buff.vanish)}s</small>}{hud.buff.phase > 0 && <small>👻 Phased {Math.ceil(hud.buff.phase)}s</small>}{hud.wolf && <small>🐺 WOLF FORM{hud.buff.wolf > 0 && !hud.night ? ` ${Math.ceil(hud.buff.wolf)}s` : ''} · right click: pounce</small>}{hud.blocking && <small>🛡️ Blocking</small>}</div>
        {/* boss */}
        {hud.boss && <div className={styles.boss}><b>{hud.boss.name}</b><div className={styles.bossBar}><i style={{ width: pct(hud.boss.hp, hud.boss.max) }} /></div><small>{hud.boss.note}{hud.boss.eye ? ` · Eye: ${hud.boss.eye === 'open' ? '👁️ OPEN' : '😑 shut'}` : ''}</small></div>}
        {/* bottom: quickbar */}
        <div className={styles.quick}>
          {['potion', 'oil', 'tea', 'mana', 'bomb'].map(id => <div key={id} className={`${styles.slot} ${!(hud.items[id] > 0) ? styles.slotEmpty : ''}`} title={ITEMS[id].name}><span>{ITEMS[id].emoji}</span><small>{ITEMS[id].key}</small><b>{hud.items[id] || 0}</b></div>)}
          <div className={styles.slotGap} />
          <div className={styles.slot} title={hud.special.name}><span>{HEROES[hud.hero].emoji}</span><small>Q</small>{hud.special.cd > 0 && <i className={styles.cdOver} style={{ height: pct(hud.special.cd, hud.special.max) }} />}</div>
          {hud.trapCd != null && <div className={styles.slot} title="Spring trap"><span>🪤</span><small>T</small>{hud.trapCd > 0 && <i className={styles.cdOver} style={{ height: pct(hud.trapCd, 8) }} />}</div>}
          {hud.spells.map(s => <div key={s.id} className={styles.slot} title={SPELLS[s.id].name}><span>{s.emoji}</span><small>{s.key}</small>{s.cd > 0 && <i className={styles.cdOver} style={{ height: '100%' }} />}</div>)}
        </div>
        {hud.prompt && !overlay && !hud.placing && <div className={styles.prompt}>{hud.prompt}</div>}
        {hud.placing && <div className={styles.prompt}>{hud.placing.ok ? '✅' : '❌'} Placing: {hud.placing.name} (×{hud.placing.left}) · Left click: put it down · R: turn · Right click: stop</div>}
        {petMsg && <div className={styles.pet}>{petMsg}</div>}
        <div className={styles.msgs}>{msgs.map(m => <div key={m.id} className={styles.msg}>{m.text}</div>)}</div>
        <div className={styles.floats}>{floats.map(f => <div key={f.id} className={styles.float}>{f.text}</div>)}</div>
        {loot && <div className={styles.loot}><b>Treasure!</b>{loot.map((t, i) => <div key={i}>{t}</div>)}</div>}
        {banner && <div className={`${styles.banner} ${banner.gold ? styles.bannerGold : ''} ${banner.boss ? styles.bannerBoss : ''} ${banner.quiet ? styles.bannerQuiet : ''}`}><b>{banner.big}</b><small>{banner.small}</small></div>}
      </>}

      {!locked && !overlay && <div className={styles.clickToPlay} onClick={() => { audio(); gameRef.current?.lock() }}>
        <div className={styles.ctpBox}>
          <h2>Hollowstar</h2>
          <button className={styles.bigBtn}>Click to play</button>
          <div className={styles.keys}>{KEYS_HELP.map(([k, v]) => <div key={k}><kbd>{k}</kbd> {v}</div>)}</div>
          <div className={styles.row} onClick={e => e.stopPropagation()}>
            <button className={styles.btn} onClick={() => setMenu('bag')}>🎒 Bag</button>
            <button className={styles.btn} onClick={() => setMenu('map')}>🗺️ Map</button>
            <button className={styles.btn} onClick={() => { const p = pixel === 3 ? 2 : pixel === 2 ? 4 : 3; setPixel(p); localStorage.setItem('hollowstar-pixel', p); g?.setPixel(p) }}>Pixels: {pixel === 2 ? 'small' : pixel === 3 ? 'chunky' : 'CHUNKIEST'}</button>
            <button className={styles.btn} onClick={() => { g?.writeSave(); onQuit() }}>💾 Save &amp; quit</button>
          </div>
        </div>
      </div>}

      {menu && g && <Menu tab={menu} setTab={setMenu} g={g} save={S} hud={hud} close={closeAll} rerender={rerender} />}
      {talk && g && <Talk talk={talk} setTalk={setTalk} g={g} save={S} close={closeAll} openShop={() => { setTalk(null); setMenu('shop') }} rerender={rerender} />}
      {sleep && <div className={styles.modalWrap}><div className={styles.modal}>
        <h2>Your bed</h2><p>{sleep.night ? 'Sleep until morning? The night monsters will go back to hiding.' : 'Sleep until night? Night is scarier… but scarecrows walk, and some secrets only happen at night.'}</p>
        <div className={styles.row}><button className={styles.bigBtn} onClick={() => { g.sleep(); setSleep(null); gameRef.current?.lock() }}>💤 Sleep</button><button className={styles.btn} onClick={closeAll}>Not now</button></div>
      </div></div>}
      {finale && g && <Finale finale={finale} setFinale={setFinale} onChoose={(id) => { if (g.chooseEnding(id)) { setFinale(null); setEnding({ id, page: 0 }); earn('hollowstar-ending-' + id, 50) } }} />}
      {ending && g && <EndingScreen ending={ending} setEnding={setEnding} save={S} onDone={() => { setEnding(null); gameRef.current?.lock() }} />}
      {altar && g && <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.talk}`}>
        <h3>The Dream Altar</h3>
        <p className={styles.speech}>The altar hums. If you close your eyes here, the Dreamer will dream again… and you can face it one more time and choose a different ending.</p>
        <p className={styles.dim}>Endings found: {Object.keys(S.endings || {}).length} / 3 {Object.keys(ENDINGS).map(id => S.endings?.[id] ? ENDINGS[id].emoji : '❔').join(' ')}</p>
        <div className={styles.row}><button className={styles.bigBtn} onClick={() => { g.dreamAgain(); setAltar(false); gameRef.current?.lock() }}>💤 Dream again</button><button className={styles.btn} onClick={closeAll}>Not now</button></div>
      </div></div>}
      {dead && <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.deadBox}`}>
        <h2>The darkness got you…</h2><p>{dead.lost || 'Nothing was lost.'}</p><p className={styles.dim}>You wake up by your last lantern post.</p>
        <button className={styles.bigBtn} onClick={() => { g.respawn(); setDead(null); gameRef.current?.lock() }}>🏮 Wake up</button>
      </div></div>}
    </div>
  )
}

// ── the finale: the Dreamer speaks, and you choose ──
const DREAMER_LINES = ['…ow…', 'Why… why do you hurt me? I was only dreaming.', 'It is so dark down here. So cold. Nobody looks up any more. Nobody remembers me.', 'I dreamed I was back in the sky… and the dreams went wrong. I am sorry. I am so sorry.', 'What will you do with me, little light?']
function Finale({ finale, setFinale, onChoose }) {
  const atEnd = finale.line >= DREAMER_LINES.length - 1, canRekindle = finale.secrets >= finale.need
  return <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.finale}`}>
    <h3>✦ The Dreamer ✦</h3>
    <p className={styles.speech}>“{DREAMER_LINES[finale.line]}”</p>
    {!atEnd ? <div className={styles.row}><button className={styles.bigBtn} onClick={() => { sfx.click(); setFinale({ ...finale, line: finale.line + 1 }) }}>Next…</button></div>
      : <div className={styles.choices}>{Object.entries(ENDINGS).map(([id, e]) => {
        const locked = id === 'rekindled' && !canRekindle
        return <button key={id} className={`${styles.card} ${locked ? styles.cardLocked : ''}`} disabled={locked} onClick={() => onChoose(id)}>
          <span className={styles.cardEmoji}>{locked ? '🔒' : e.emoji}</span><b>{e.choice}</b>
          {locked && <small>You don't know the whole story yet. Find at least {finale.need} secrets (you have {finale.secrets}). You can come back and dream again!</small>}
        </button>
      })}</div>}
  </div></div>
}
function EndingScreen({ ending, setEnding, save, onDone }) {
  const E = ENDINGS[ending.id], last = ending.page >= E.pages.length
  const found = Object.keys(save.endings || {}).length
  return <div className={`${styles.ending} ${styles['end_' + ending.id]}`}>
    <div className={styles.endSky}><div className={styles.starsBg} />
      {ending.id === 'daybreak' && <div className={styles.endSun} />}
      {ending.id === 'sleep' && <div className={styles.endMoon} />}
      {ending.id === 'rekindled' && <div className={styles.endStar}>✦</div>}
      <div className={styles.endIslands}><i /><i /><i /><i /><i /></div>
    </div>
    <div className={styles.endText}>
      <div className={styles.endTitle}>{E.emoji} {E.name}</div>
      {!last ? <><p>{E.pages[ending.page]}</p><button className={styles.bigBtn} onClick={() => setEnding({ ...ending, page: ending.page + 1 })}>{ending.page === E.pages.length - 1 ? 'The End…' : 'Next…'}</button></>
        : <>
          <div className={styles.endTheEnd}>THE END</div>
          <p>You found ending {found} of 3: {Object.keys(ENDINGS).map(id => save.endings?.[id] ? ENDINGS[id].emoji : '❔').join(' ')}</p>
          <p className={styles.dim}>Secrets: {Object.keys(save.secrets).length} / {SECRETS_TOTAL} · Level {save.level} · Fell {save.deaths} time{save.deaths === 1 ? '' : 's'} · Played {Math.round((save.played || 0) / 60)} minutes</p>
          {found < 3 && <p>Want to see a different ending? Go back to the Dream Altar in the Dreaming Deep and dream again.</p>}
          <p className={styles.credits}>HOLLOWSTAR<br />designed by a very brave kid game designer<br />built with Claude</p>
          <button className={styles.bigBtn} onClick={onDone}>Keep exploring Hollowstar ✦</button>
        </>}
    </div>
  </div>
}

function Bar({ label, v, max, cls, title }) {
  return <div className={styles.bar} title={title}><span>{label}</span><div className={styles.barTrack}><i className={cls} style={{ width: `${Math.max(0, Math.min(100, v / max * 100))}%` }} /></div><small>{v}</small></div>
}

function ScareFace() {
  return <div className={styles.scare}><div className={styles.scareFace}><i /><i /><b /><span /></div></div>
}

// ── menus ──
function Menu({ tab, setTab, g, save, close, rerender }) {
  const tabs = [['bag', '🎒 Bag'], ['skills', '⭐ Skills'], ['journal', '📖 Journal'], ['map', '🗺️ Map'], ['craft', '⚗️ Craft'], ['home', '🏡 Decorate'], ['buddy', '🧑‍🤝‍🧑 Buddy']]
  if (tab === 'shop') tabs.push(['shop', '🛒 Old Wisp'])
  const atHome = g.debug.zone === 'home'
  return (
    <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.menu}`}>
      <div className={styles.tabs}>{tabs.map(([id, n]) => <button key={id} className={tab === id ? styles.tabOn : ''} onClick={() => setTab(id)}>{n}</button>)}<button className={styles.closeX} onClick={close}>✕ Back to game</button></div>
      <div className={styles.menuBody}>
        {tab === 'bag' && <Bag g={g} save={save} rerender={rerender} />}
        {tab === 'skills' && <Skills g={g} save={save} rerender={rerender} />}
        {tab === 'journal' && <Journal save={save} />}
        {tab === 'map' && <StarMap save={save} g={g} />}
        {tab === 'craft' && <Craft g={g} save={save} rerender={rerender} atHome={atHome} />}
        {tab === 'shop' && <Shop g={g} save={save} rerender={rerender} />}
        {tab === 'home' && <Decorate g={g} save={save} atHome={atHome} close={close} />}
        {tab === 'buddy' && <Buddy g={g} save={save} rerender={rerender} atHome={atHome} />}
      </div>
    </div></div>
  )
}
function Bag({ g, save, rerender }) {
  const st = g.stat
  return <div className={styles.cols}>
    <div>
      <h3>Potions &amp; things</h3>
      {Object.entries(ITEMS).map(([id, it]) => <div key={id} className={styles.lineItem}><span>{it.emoji} {it.name} ×{save.items[id] || 0}</span><small>{it.desc}</small>{id !== 'bomb' && <button className={styles.btnSm} disabled={!(save.items[id] > 0)} onClick={() => { g.useItem(id); rerender() }}>Use ({it.key})</button>}</div>)}
      <h3>Ingredients</h3>
      <div className={styles.chips}>{Object.entries(INGREDIENTS).map(([id, it]) => <span key={id} className={styles.chip}>{it.emoji} {it.name} ×{save.bag[id] || 0}</span>)}</div>
      <p className={styles.dim}>Mix ingredients at the cauldron on Hearthstone, your home island.</p>
    </div>
    <div>
      <h3>Charms <small className={styles.dim}>(wear 2)</small></h3>
      {save.charms.length === 0 && <p className={styles.dim}>No charms yet. Find them in chests, help spirits, or buy them from Old Wisp.</p>}
      {save.charms.map(id => <div key={id} className={styles.lineItem}><span>{CHARMS[id].emoji} {CHARMS[id].name}</span><small>{CHARMS[id].desc}</small><button className={`${styles.btnSm} ${save.equipped.includes(id) ? styles.btnOn : ''}`} onClick={() => { g.equip(id); rerender() }}>{save.equipped.includes(id) ? 'Wearing ✓' : 'Wear'}</button></div>)}
      <h3>You</h3>
      <div className={styles.statGrid}>
        <span>❤️ Max health</span><b>{st.maxHp}</b><span>💜 Max courage</span><b>{st.maxSan}</b>
        <span>⚔️ {HEROES[save.hero].melee.name}</span><b>{Math.round((HEROES[save.hero].melee.dmg + save.sharpen * 2) * st.meleeMul)} dmg</b>
        <span>🏹 {HEROES[save.hero].shot.name}</span><b>{Math.round((HEROES[save.hero].shot.dmg + save.sharpen) * st.shotMul)} dmg</b>
        <span>🏮 Light reach</span><b>{Math.round(st.lightR)}m</b><span>✦ Secrets</span><b>{Object.keys(save.secrets).length} / {SECRETS_TOTAL}</b>
        <span>🔮 Seals broken</span><b>{save.seals.filter(Boolean).length} / 5</b><span>✦ Endings</span><b>{Object.keys(save.endings || {}).length} / 3</b><span>💀 Times fallen</span><b>{save.deaths}</b>
      </div>
      {save.spells.length > 0 && <><h3>Spells</h3>{save.spells.map(id => <div key={id} className={styles.lineItem}><span>{SPELLS[id].emoji} {SPELLS[id].name} ({SPELLS[id].key})</span><small>{SPELLS[id].desc} {SPELLS[id].cost} mana.</small></div>)}</>}
    </div>
  </div>
}
function Skills({ g, save, rerender }) {
  return <div>
    <p className={styles.skillTop}>⭐ Skill points: <b>{save.sp}</b> <span className={styles.dim}>(you get one every level)</span></p>
    <div className={styles.cols3}>{Object.entries(SKILLS).map(([bid, b]) => <div key={bid} className={styles.branch}>
      <h3>{b.emoji} {b.name}</h3>
      {b.list.map(s => { const r = save.skills[s.id] || 0; return <div key={s.id} className={styles.skill}>
        <div><b>{s.emoji} {s.name}</b> <span className={styles.pips}>{Array.from({ length: s.max }, (_, i) => <i key={i} className={i < r ? styles.pipOn : ''} />)}</span></div>
        <small>{s.desc}</small>
        <button className={styles.btnSm} disabled={save.sp <= 0 || r >= s.max} onClick={() => { g.learn(s.id, s.max); rerender() }}>{r >= s.max ? 'Maxed' : 'Learn'}</button>
      </div> })}
    </div>)}</div>
  </div>
}
function Journal({ save }) {
  const [sel, setSel] = useState(null)
  const all = [...Object.keys(MONSTERS), ...Object.keys(BOSSES)]
  const seen = all.filter(id => save.journal[id])
  const cur = sel && save.journal[sel] ? sel : seen[0]
  const def = cur && (MONSTERS[cur] || BOSSES[cur])
  return <div className={styles.journal}>
    <div className={styles.jList}>{all.map(id => { const s = save.journal[id], d = MONSTERS[id] || BOSSES[id]; return <button key={id} disabled={!s} className={cur === id ? styles.tabOn : ''} onClick={() => setSel(id)}>{s ? `${d.emoji || '👑'} ${d.name}` : '❓ ???'}</button> })}</div>
    <div className={styles.jPage}>
      {!def ? <p className={styles.dim}>Your monster journal is empty. Every monster you meet gets a page here, with its weakness.</p> : <>
        <h3>{def.emoji || '👑'} {def.name}</h3>
        {def.lore && <p><i>{def.lore}</i></p>}
        <p><b>Weakness:</b> {def.weak}</p>
        {MONSTERS[cur] && <p className={styles.dim}>❤️ {def.hp} · 💥 hits for {def.dmg}{def.night ? ' · only at night' : ''}{def.fly ? ' · flies' : ''}</p>}
        <p>Defeated: <b>{save.journal[cur].kills}</b></p>
      </>}
      <p className={styles.dim}>{seen.length} of {all.length} pages filled.</p>
    </div>
  </div>
}
function StarMap({ save, g }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, x = c.getContext("2d"), W = c.width, Hh = c.height, s = 0.48, ox = W / 2 + 20, oz = Hh / 2 - 10
    x.fillStyle = '#07060f'; x.fillRect(0, 0, W, Hh)
    for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(200,200,255,${(i * 37 % 10) / 14})`; x.fillRect((i * 173) % W, (i * 97) % Hh, 1.5, 1.5) }
    for (const id in ISLANDS) {
      const d = ISLANDS[id], found = save.found[id]
      if (!found && d.secret) continue
      if (d.dream && !deepOpen(save)) continue
      const px = ox + d.x * s, py = oz + d.z * s
      x.beginPath(); x.arc(px, py, Math.max(4, d.r * s), 0, 7)
      const locked = d.sealed && !sealsOpen(save)
      x.fillStyle = !found ? 'rgba(120,110,160,0.15)' : locked ? 'rgba(140,40,255,0.35)' : d.secret ? 'rgba(255,220,120,0.5)' : '#3a3a5a'; x.fill()
      x.strokeStyle = found ? '#' + (d.beacon || 0xffe080).toString(16).padStart(6, '0') : 'rgba(160,150,200,0.4)'; x.lineWidth = 2; x.stroke()
      x.fillStyle = found ? '#e8e0ff' : '#8a80aa'; x.font = 'bold 12px monospace'; x.textAlign = 'center'
      x.fillText(found ? d.name : '???', px, py - Math.max(4, d.r * s) - 6)
      if (found && MAIN_ISLANDS.includes(id)) { const i = MAIN_ISLANDS.indexOf(id); x.fillText(save.seals[i] ? '✦ seal broken' : locked ? '🔒 sealed' : '', px, py + Math.max(4, d.r * s) + 14) }
    }
    const p = g.debug.P, px = ox + p.x * s, py = oz + p.z * s
    x.save(); x.translate(px, py); x.rotate(-p.yaw); x.fillStyle = '#ffd84a'; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 6); x.lineTo(-6, 6); x.closePath(); x.fill(); x.restore()
  }, [save, g])
  return <div className={styles.mapWrap}><canvas ref={ref} width={560} height={500} className={styles.mapCanvas} /><p className={styles.dim}>The yellow arrow is you. Islands light up on your map when you get close to them. Some islands aren't on any map… you'll have to explore the void to find them.</p></div>
}
function Craft({ g, save, rerender, atHome }) {
  const [last, setLast] = useState(null)
  return <div>
    {!atHome && <p className={styles.warn}>⚗️ You can only brew at the cauldron on Hearthstone, your home island. Here's what you could make:</p>}
    <div className={styles.recipes}>{RECIPES.map(r => { const it = ITEMS[r.id], can = Object.entries(r.needs).every(([k, n]) => (save.bag[k] || 0) >= n); return <div key={r.id} className={styles.recipe}>
      <b>{it.emoji} {it.name}</b><small>{it.desc}</small>
      <div className={styles.chips}>{Object.entries(r.needs).map(([k, n]) => <span key={k} className={`${styles.chip} ${(save.bag[k] || 0) >= n ? '' : styles.chipMissing}`}>{INGREDIENTS[k].emoji} {n} {INGREDIENTS[k].name} ({save.bag[k] || 0})</span>)}</div>
      <button className={styles.btnSm} disabled={!atHome || !can} onClick={() => { if (g.craft(r.id, r.needs)) { setLast(r.id); rerender() } }}>Brew (you have {save.items[r.id] || 0})</button>
    </div> })}</div>
    {last && <p className={styles.ok}>Bubble bubble… you made a {ITEMS[last].name}!</p>}
  </div>
}
function Shop({ g, save, rerender }) {
  const [note, setNote] = useState('')
  return <div>
    <p>🪙 You have <b>{save.gold}</b> gold. <i className={styles.dim}>“Everything a lantern-carrier needs,”</i> says Old Wisp.</p>
    <div className={styles.recipes}>{SHOP.map((e, i) => {
      const it = e.kind === 'item' ? ITEMS[e.id] : e.kind === 'charm' ? CHARMS[e.id] : e, price = devPrice(e.price ?? ITEMS[e.id]?.price), owned = e.kind === 'charm' && save.charms.includes(e.id)
      return <div key={i} className={styles.recipe}><b>{it.emoji} {it.name}</b><small>{it.desc}</small>
        <button className={styles.btnSm} disabled={owned || save.gold < price} onClick={() => { if (g.buy(e, price)) { setNote(`Bought ${it.name}!`); g.refresh(); rerender() } }}>{owned ? 'Owned' : `Buy: ${price} gold`}</button></div>
    })}</div>
    <h3>🏡 Decorations for your home</h3>
    <div className={styles.recipes}>{Object.entries(DECOR).filter(([, d]) => !d.found).map(([id, d]) => { const price = devPrice(d.price); return <div key={id} className={styles.recipe}><b>{d.emoji} {d.name}</b><small>You have {save.decorOwned[id] || 0}{d.glow ? ' · it glows!' : ''}</small>
      <button className={styles.btnSm} disabled={save.gold < price} onClick={() => { if (g.buy({ kind: 'decor', id }, price)) { setNote(`Bought a ${d.name}! Place it from 🏡 Decorate.`); rerender() } }}>Buy: {price} gold</button></div> })}</div>
    {note && <p className={styles.ok}>{note}</p>}
  </div>
}
function Decorate({ g, save, atHome, close }) {
  const owned = Object.entries(save.decorOwned).filter(([, n]) => n > 0)
  return <div>
    <p>Make Hearthstone YOURS. Pick a decoration, then walk around and left-click to put it down (R turns it). Walk up to a decoration and press E to pick it back up.</p>
    {!atHome && <p className={styles.warn}>🏡 You can only decorate when you're standing on Hearthstone, your home island.</p>}
    {owned.length === 0 && <p className={styles.dim}>You don't have any decorations to place. Buy them from Old Wisp, or find them in chests!</p>}
    <div className={styles.recipes}>{owned.map(([id, n]) => <div key={id} className={styles.recipe}><b>{DECOR[id].emoji} {DECOR[id].name} ×{n}</b>
      <button className={styles.btnSm} disabled={!atHome} onClick={() => { if (g.startPlacing(id)) close() }}>Place it</button></div>)}</div>
    <p className={styles.dim}>Placed on your island: {save.decor.length}</p>
  </div>
}
function Buddy({ g, save, rerender, atHome }) {
  return <div>
    <p>A buddy is a second hero who follows you, fights with you, and lights things up with their own lantern. Press <kbd>B</kbd> to SWAP and play as them!</p>
    {!atHome && <p className={styles.warn}>🧑‍🤝‍🧑 Call or change your buddy at the Hero Hall on Hearthstone. (You can still swap with B anywhere.)</p>}
    <div className={styles.cards4}>{Object.entries(HEROES).filter(([id]) => id !== save.hero).map(([id, h]) => <button key={id} disabled={!atHome} className={`${styles.card} ${save.buddy === id ? styles.cardOn : ''}`} onClick={() => { g.setBuddy(id); rerender() }}><span className={styles.cardEmoji}>{h.emoji}</span><b>{h.name}</b><small>{save.buddy === id ? '✓ Your buddy!' : h.desc}</small></button>)}</div>
    {save.buddy && <div className={styles.row}><button className={styles.btn} disabled={!atHome} onClick={() => { g.setBuddy(null); rerender() }}>Send your buddy home</button></div>}
  </div>
}

// ── talking to spirits ──
function Talk({ talk, setTalk, g, save, close, openShop, rerender }) {
  const sp = SPIRITS[talk.id], q = sp.quest, qs = save.quests[talk.id], have = q && save.quests[q.item + '-got']
  const lines = [...sp.lines]; if (save.hero === 'ghostkid' && sp.ghostKid) lines.push('👻 ' + sp.ghostKid)
  const atEnd = talk.line >= lines.length - 1
  const [done, setDone] = useState(null)
  return <div className={styles.modalWrap}><div className={`${styles.modal} ${styles.talk}`}>
    <h3>{sp.name}</h3>
    <p className={styles.speech}>“{done || lines[Math.min(talk.line, lines.length - 1)]}”</p>
    {save.hero === 'ghostkid' && sp.ghostKid && talk.line === lines.length - 1 && <p className={styles.dim}>(Only a ghost could hear that part.)</p>}
    <div className={styles.row}>
      {!atEnd && !done && <button className={styles.bigBtn} onClick={() => { sfx.click(); setTalk({ ...talk, line: talk.line + 1 }) }}>Next…</button>}
      {atEnd && !done && <>
        {q && !qs && <button className={styles.bigBtn} onClick={() => { g.questAccept(talk.id); setDone(q.ask + (have ? ' …Oh! You already have it?' : '')); rerender() }}>Can I help?</button>}
        {q && qs !== 'done' && have && qs && <button className={styles.bigBtn} onClick={() => { if (g.questTurnIn(talk.id)) { setDone(q.thanks + ` (+${q.reward.xp} XP, +${q.reward.gold} gold, ${CHARMS[q.reward.charm].emoji} ${CHARMS[q.reward.charm].name})`); rerender() } }}>Give {q.emoji} {q.name}</button>}
        {q && qs === 'active' && !have && <span className={styles.dim}>Quest: find {q.emoji} {q.name}.</span>}
        {sp.shop && <button className={styles.bigBtn} onClick={openShop}>🛒 Let me see your wares</button>}
        {sp.book && !save.spells.includes(sp.book) && <button className={styles.bigBtn} onClick={() => { g.learnSpell(sp.book); setDone('There. Now you know Blink. Press V to vanish a few steps forward.'); rerender() }}>📖 Take the spell book</button>}
        {sp.key && !save.keys.cell && <button className={styles.bigBtn} onClick={() => { g.takeKey(); setDone('Take it. The cell is outside the walls, to the west. Whatever you find in there… it\'s yours now.'); rerender() }}>🗝️ Take the rusty key</button>}
        {sp.tea && <button className={styles.bigBtn} onClick={() => { g.granny(); setDone('There we are. All warm and brave again. Come back any time, dearie.'); rerender() }}>🍵 Have some tea</button>}
      </>}
      <button className={styles.btn} onClick={close}>Goodbye</button>
    </div>
  </div></div>
}
