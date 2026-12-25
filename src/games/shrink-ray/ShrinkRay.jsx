// ── Shrink Ray Backyard ──
// You zapped yourself with your own shrink ray! Now you're ant-sized in your
// own backyard. Find the 5 lost pieces, help the bugs, beat Queen Wasp and
// the Spider King… then grow big again (or keep exploring).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './ShrinkRay.module.css'
import { HEROES, PIECES, SHOP, newSave, heroDef } from './sim.js'
import * as W from './world.js'
import { startGame } from './game.js'
import { hostRoom, joinRoom } from './net.js'
import { setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

const SAVE = 'shrink-ray-v1'
const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(pkey(SAVE))); return s ? { ...newSave(), ...s } : null } catch { return null } }
const writeSave = (s) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(s)) } catch { /* no storage */ } }

export default function ShrinkRay() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const [hero, setHero] = useState(save?.hero || 'bunny')
  const [name, setName] = useState('Me')
  const [game, setGame] = useState(null)
  const [muted, setMute] = useState(isMuted())
  const netRef = useRef(null)
  const start = (g) => { setGame(g); setScreen('play') }
  const quit = () => { netRef.current?.close(); netRef.current = null; setGame(null); setSave(loadSave()); setScreen('title') }
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {screen === 'title' && <Title save={save} onNew={() => setScreen('pick')} onContinue={() => start({ mode: 'solo', save: { ...save }, hero: save.hero })} onOnline={() => setScreen('online')} />}
      {screen === 'pick' && <Pick hero={hero} setHero={setHero} name={name} setName={setName} onBack={() => setScreen('title')} onGo={() => { const sv = save ? { ...save, hero } : { ...newSave(), hero }; writeSave(sv); setSave(sv); start({ mode: 'solo', save: sv, hero, intro: !save }) }} hasSave={!!save} />}
      {screen === 'online' && <Online hero={hero} setHero={setHero} name={name} setName={setName} save={save} netRef={netRef} onBack={() => { netRef.current?.close(); netRef.current = null; setScreen('title') }} onStart={start} />}
      {screen === 'play' && game && <Play game={game} name={name} onQuit={quit} />}
    </div>
  )
}

function Title({ save, onNew, onContinue, onOnline }) {
  return (
    <div className={styles.menu}>
      <div className={styles.logo}><span>SHRINK RAY</span>Backyard</div>
      <p className={styles.tag}>ZAP! Oops. You shrank yourself with your own shrink ray! Now you're as small as an ant and your backyard is a GIANT jungle. Ride bugs, throw mud bombs, help the bug village, beat Queen Wasp and the Spider King, and find the 5 lost pieces of your shrink ray.</p>
      <div className={styles.btnCol}>
        {save && <button className={styles.big} onClick={onContinue}>▶ Keep playing <small>{heroDef(save.hero).emoji} {save.pieces.length}/5 pieces</small></button>}
        <button className={styles.big} onClick={onNew}>{save ? '🐾 Change hero' : '🔬 New adventure'}</button>
        <button className={styles.big} onClick={onOnline}>🌐 Play online with friends</button>
      </div>
      <div className={styles.how}>
        <b>How to play</b>
        <span><kbd>WASD</kbd> move · mouse to look (click the game first) · <kbd>Space</kbd> jump</span>
        <span>🗡️ <b>Click</b> pin sword · 🪃 <b>Right-click</b> slingshot · 🟫 <kbd>Q</kbd> MUD BOMB (obliterates everything!)</span>
        <span>🤫 Hold <kbd>Shift</kbd> to sneak. In tall grass, bugs can't see you, and sneak attacks do triple damage!</span>
        <span>💬 <kbd>E</kbd> talk to bugs, ride beetles, ants, grasshoppers, flies and leaf boats</span>
      </div>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function HeroGrid({ hero, setHero }) {
  return (
    <div className={styles.heroes}>
      {HEROES.map(h => (
        <button key={h.id} className={`${styles.hero} ${hero === h.id ? styles.on : ''}`} onClick={() => setHero(h.id)}>
          <span>{h.emoji}</span><b>{h.name}</b><small>{h.desc}</small>
        </button>
      ))}
    </div>
  )
}
function Pick({ hero, setHero, name, setName, onBack, onGo, hasSave }) {
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>Who are you?</h2>
      <input className={styles.nameIn} value={name} maxLength={12} onChange={e => setName(e.target.value)} />
      <HeroGrid hero={hero} setHero={setHero} />
      {hasSave && <p className={styles.tag}>Your adventure is saved: you keep your pieces, quests and berries.</p>}
      <div className={styles.row}>
        <button className={styles.ghost} onClick={onBack}>← Back</button>
        <button className={styles.big} onClick={onGo}>🔬 Into the backyard!</button>
      </div>
    </div>
  )
}

function Online({ hero, setHero, name, setName, save, netRef, onBack, onStart }) {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const host = () => {
    setStatus('Making a room…')
    const net = hostRoom({
      onReady: (c) => { setStatus(''); onStart({ mode: 'host', net, code: c, save: save ? { ...save, hero } : { ...newSave(), hero }, hero }) },
      onError: (e) => setStatus('Could not make a room (' + (e?.type || 'error') + ')'),
    })
    netRef.current = net
  }
  const join = () => {
    setStatus('Joining…')
    const net = joinRoom(code, {
      onOpen: () => onStart({ mode: 'guest', net, save: newSave(), hero, code }),
      onClose: () => setStatus('The room closed.'),
      onError: (e) => setStatus('Could not join (' + (e?.type || 'error') + '). Check the code!'),
    })
    netRef.current = net
  }
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🌐 Play together</h2>
      <p className={styles.tag}>One person makes a room and plays their own adventure. Friends join with the code and help! (Up to 4 bugs.)</p>
      <input className={styles.nameIn} value={name} maxLength={12} onChange={e => setName(e.target.value)} />
      <HeroGrid hero={hero} setHero={setHero} />
      <div className={styles.row}>
        <button className={styles.big} onClick={host}>🏠 Make a room</button>
        <span>or</span>
        <input className={styles.codeIn} placeholder="CODE" maxLength={4} value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
        <button className={styles.big} disabled={code.length !== 4} onClick={join}>Join</button>
      </div>
      <p className={styles.status}>{status}</p>
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Play({ game, name, onQuit }) {
  const wrap = useRef(null)
  const api = useRef(null)
  const [hud, setHud] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [line, setLine] = useState(0)
  const [shop, setShop] = useState(false)
  const [toast, setToast] = useState(null)
  const [banner, setBanner] = useState(null)
  const [ending, setEnding] = useState(null) // choose | growing | end
  const [intro, setIntro] = useState(!!game.intro)
  const [left, setLeft] = useState(false)

  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const tip = (txt, ms = 3500) => { const id = Math.random(); setToast({ txt, id }); setTimeout(() => setToast(t => (t?.id === id ? null : t)), ms) }
    const big = (b, ms = 3500) => { const id = Math.random(); setBanner({ ...b, id }); setTimeout(() => setBanner(t => (t?.id === id ? null : t)), ms) }
    api.current = startGame({
      canvas: cv, mode: game.mode, save: game.save, hero: game.hero, name, hat: game.save.hat, net: game.net, dev: UNLOCK_ALL,
      onHud: setHud,
      onSave: (sv) => { if (game.mode !== 'guest') writeSave(sv) },
      onDialog: (d) => { setDialog(d); setLine(0) },
      onEvent: (e) => {
        if (e.type === 'piece') { const pc = PIECES.find(p => p.id === e.piece); big({ big: `${pc.emoji} ${pc.name}!`, small: `${e.n} of 5 shrink ray pieces` }); earn(`shrinkray-piece-${e.piece}`, 30) }
        else if (e.type === 'questDone') tip('⭐ Quest complete!')
        else if (e.type === 'quest') tip(`${e.n} / ${e.need}`, 1500)
        else if (e.type === 'got') tip({ shell: '🐚 Shelly\'s shell!', bell: '🔔 The golden bell!', pearl: '🫧 A pond pearl!', egg: '🥚 A baby ant egg!', cocoon: '✨ A firefly is free!' }[e.kind] || 'Got it!', 2000)
        else if (e.type === 'bossStart') big({ big: e.boss === 'queen' ? '👑🐝 QUEEN WASP!' : '👑🕷️ THE SPIDER KING!', small: e.boss === 'queen' ? 'Mud bombs clog her wings!' : 'Dodge his jump, then hit him while he\'s tired!' })
        else if (e.type === 'bossDown') { big({ big: `You beat ${e.name}!`, small: 'You got a shrink ray piece!' }, 5000); earn(`shrinkray-boss-${e.name}`, 50) }
        else if (e.type === 'bossTell' || e.type === 'summon' || e.type === 'bossStun') tip(e.txt, 2500)
        else if (e.type === 'tip') tip(e.txt)
        else if (e.type === 'noMud') tip('Out of mud! Stand in a mud puddle 🟫 to make more.')
        else if (e.type === 'down' && e.id === (game.mode === 'guest' ? game.net?.id : 'me')) tip('Ouch! Back to the village…')
        else if (e.type === 'tunnel') big({ big: e.down ? '🐜 Underground Ant City' : '🌿 Back in the backyard', small: '' }, 2500)
        else if (e.type === 'fixed') earn('shrinkray-fixed', 100)
        else if (e.type === 'joined') tip(`🎉 ${e.name} joined!`)
        else if (e.type === 'left') { if (game.mode === 'guest') setLeft(true); else tip('A friend left.') }
        else if (e.type === 'giantDone') setEnding('end')
        else if (e.type === 'smallAgain') { setEnding(null); api.current?.resume() }
      },
    })
    earn('shrinkray-first', 15)
    return () => { api.current?.destroy(); api.current = null; cv.remove() }
  }, [game, name])

  const next = () => {
    if (!dialog) return
    if (line < dialog.lines.length - 1) { setLine(line + 1); return }
    if (dialog.shop) { setShop(true); setDialog(null); return }
    if (dialog.choice) { setEnding('choose'); setDialog(null); return }
    setDialog(null)
    api.current?.closeDialog()
  }
  useEffect(() => {
    if (!dialog) return
    const k = (e) => { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); next() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  return (
    <div className={styles.play} ref={wrap}>
      {hud && <Hud hud={hud} code={game.code} />}
      {hud && !hud.locked && !dialog && !shop && !ending && !intro && hud.down <= 0 && <div className={styles.clickMe} onClick={() => api.current?.lock()}>🖱️ Click to play</div>}
      {toast && <div key={toast.id} className={styles.toast}>{toast.txt}</div>}
      {banner && <div key={banner.id} className={styles.banner}><b>{banner.big}</b>{banner.small && <span>{banner.small}</span>}</div>}
      {dialog && (
        <div className={styles.dialog} onClick={next}>
          <b>{dialog.name}</b>
          <p>{dialog.lines[line]}</p>
          <small>{line < dialog.lines.length - 1 ? 'Click / E for more ▶' : dialog.shop ? 'Click to shop 🛒' : dialog.choice ? 'Click to choose ▶' : 'Click / E to close'}</small>
        </div>
      )}
      {shop && <Shop hud={hud} api={api} onClose={() => { setShop(false); api.current?.closeDialog() }} />}
      {intro && (
        <div className={styles.over}>
          <div className={styles.box}>
            <h2>⚡ ZAP! ⚡</h2>
            <p>You were testing your new invention, the <b>Shrink-O-Matic 3000</b>… and it zapped YOU!</p>
            <p>Now you're tiny. The grass is like a jungle. And the shrink ray broke into <b>5 pieces</b> that flew all over the backyard!</p>
            <p>Talk to the bugs in <b>Bug Village</b>. They'll help you. Watch out for wasps!</p>
            <button className={styles.big} onClick={() => { setIntro(false); api.current?.lock() }}>Let's go! 🐾</button>
          </div>
        </div>
      )}
      {ending === 'choose' && (
        <div className={styles.over}>
          <div className={styles.box}>
            <h2>⚡ The Shrink-O-Matic is FIXED! ⚡</h2>
            <p>What do you want to do?</p>
            <div className={styles.row}>
              <button className={styles.big} onClick={() => { setEnding('growing'); api.current?.growBig() }}>⬆️ Grow BIG again!</button>
              <button className={styles.big} onClick={() => { setEnding(null); api.current?.closeDialog() }}>🐜 Stay small & keep exploring</button>
            </div>
          </div>
        </div>
      )}
      {ending === 'end' && (
        <div className={styles.over}>
          <div className={styles.box}>
            <h2>🏆 THE END 🏆</h2>
            <p>You're back to normal size! The backyard looks so small now… but you'll never forget your bug friends.</p>
            <p>Mayor Dot, Shelly, Sir Ribbit, the Ant Queen, Flo, Buzz, Professor Mothsworth… and of course, Duchess the sacred cat. 🐈👑</p>
            <div className={styles.row}>
              <button className={styles.big} onClick={() => { setEnding('shrinking'); api.current?.shrinkBack() }}>⚡ Shrink again & keep playing</button>
              <button className={styles.ghost} onClick={onQuit}>Menu</button>
            </div>
          </div>
        </div>
      )}
      {left && <div className={styles.over}><div className={styles.box}><h2>The room closed</h2><button className={styles.big} onClick={onQuit}>Back to menu</button></div></div>}
      <button className={styles.quit} onClick={onQuit}>✖ Quit</button>
    </div>
  )
}

function Shop({ hud, api, onClose }) {
  const [msg, setMsg] = useState('')
  const save = api.current?.save() || {}
  return (
    <div className={styles.over}>
      <div className={styles.box}>
        <h2>🪲 Bob's Bug Shop</h2>
        <p>You have <b>{hud?.berries ?? 0} 🫐</b></p>
        <div className={styles.shopGrid}>
          {SHOP.map(it => {
            const price = devPrice(it.cost)
            const owned = it.hat ? (save.hats || []).includes(it.id) : it.id !== 'heart' && (save.up || []).includes(it.id)
            return (
              <button key={it.id} className={styles.shopItem} disabled={owned && !it.hat} onClick={() => {
                if (it.hat && owned) { api.current?.setHat(it.id); setMsg(`Wearing the ${it.name}!`); return }
                const ok = api.current?.buy(it.id, price)
                setMsg(ok ? `Got the ${it.name}!` : 'Not enough berries! Find more 🫐 around the yard.')
              }}>
                <span>{it.emoji}</span><b>{it.name}</b><small>{it.desc}</small>
                <em>{owned ? (it.hat ? 'Wear' : 'Owned ✓') : `${price} 🫐`}</em>
              </button>
            )
          })}
        </div>
        <p className={styles.status}>{msg}</p>
        <button className={styles.big} onClick={onClose}>Done</button>
      </div>
    </div>
  )
}

const MAP = 150
function MiniMap({ hud }) {
  const ref = useRef(null)
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    const inCity = hud.me.x > W.CITY_X - 400
    const sc = MAP / (inCity ? 220 : W.YARD * 2)
    const ox = inCity ? W.CITY_X : 0
    const X = (x) => (x - ox) * sc + MAP / 2, Z = (z) => z * sc + MAP / 2
    g.clearRect(0, 0, MAP, MAP)
    g.fillStyle = inCity ? '#5a3e28' : '#4f9a3a'
    g.fillRect(0, 0, MAP, MAP)
    if (!inCity) {
      g.fillStyle = '#b8b4ac'; g.fillRect(X(-130), Z(170), 260 * sc, 70 * sc)
      g.fillStyle = '#c9a888'; g.fillRect(0, Z(242), MAP, MAP)
      g.fillStyle = '#3a9ad8'; g.beginPath(); g.arc(X(W.PLACES.pond.x), Z(W.PLACES.pond.z), 56 * sc, 0, 7); g.fill()
      g.fillStyle = '#5a3a24'; g.fillRect(X(-80), Z(-250), 180 * sc, 100 * sc)
      g.fillStyle = '#8a6040'; g.fillRect(X(W.SHED.x0), Z(W.SHED.z0), (W.SHED.x1 - W.SHED.x0) * sc, (W.SHED.z1 - W.SHED.z0) * sc)
      g.fillStyle = '#b08a5a'; g.beginPath(); g.arc(X(W.PLACES.anthill.x), Z(W.PLACES.anthill.z), 28 * sc, 0, 7); g.fill()
      g.font = '11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
      for (const [e, x, z] of [['🏘️', 0, 120], ['🐈', W.CAT.x, W.CAT.z], ['🔬', W.WORKBENCH.x, W.WORKBENCH.z], ['🐜', W.PLACES.anthill.x, W.PLACES.anthill.z], ['🐸', W.PLACES.pond.x, W.PLACES.pond.z], ['🐝', 45, -255], ['🕷️', -205, -125], ['🗑️', W.PLACES.trash.x, W.PLACES.trash.z], ['🏠', W.PLACES.birdhouse.x, W.PLACES.birdhouse.z]]) g.fillText(e, X(x), Z(z))
    } else { g.fillStyle = '#7affd8'; g.font = '11px sans-serif'; g.fillText('👑', X(W.CITY_X), Z(-60)); g.fillText('⬆️', X(W.CITY_EXIT.x), Z(W.CITY_EXIT.z)) }
    for (const o of hud.others) { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(X(o.x), Z(o.z), 3, 0, 7); g.fill() }
    g.save(); g.translate(X(hud.me.x), Z(hud.me.z)); g.rotate(-hud.me.yaw)
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(0, -6); g.lineTo(4, 4); g.lineTo(-4, 4); g.closePath(); g.fill(); g.stroke(); g.restore()
  })
  return <canvas ref={ref} width={MAP} height={MAP} className={styles.map} />
}

function Hud({ hud, code }) {
  return (
    <>
      <div className={styles.tl}>
        <div className={styles.hearts}>{Array.from({ length: hud.maxHp }, (_, i) => <span key={i} className={i < hud.hp ? '' : styles.gone}>❤️</span>)}</div>
        <div className={styles.pill}>🫐 {hud.berries} <span>🟫 {hud.mud}/{hud.mudMax}</span></div>
        <div className={styles.pieces}>{PIECES.map(p => <span key={p.id} className={hud.pieces.includes(p.id) ? styles.have : styles.need} title={p.name}>{p.emoji}</span>)}</div>
        {hud.quests.length > 0 && <div className={styles.quests}>{hud.quests.map(q => <div key={q}>{q}</div>)}</div>}
      </div>
      <div className={styles.place}>{hud.place}{hud.hidden ? ' · 🤫 hidden!' : hud.sneak ? ' · sneaking' : ''}</div>
      {code && <div className={styles.code}>Room code: <b>{code}</b> · {hud.players} bug{hud.players === 1 ? '' : 's'}</div>}
      <MiniMap hud={hud} />
      {hud.boss && (
        <div className={styles.bossBar}>
          <b>{hud.boss.name}{hud.boss.stun ? ' 😵' : ''}</b>
          <div className={styles.bar}><i style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%` }} /></div>
        </div>
      )}
      {hud.prompt && <div className={styles.prompt}><kbd>E</kbd> {hud.prompt}</div>}
      {hud.down > 0 && <div className={styles.downMsg}>💫 Ouch! Back in {Math.ceil(hud.down)}…</div>}
      {hud.locked && <div className={styles.cross} />}
    </>
  )
}
