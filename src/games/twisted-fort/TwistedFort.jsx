import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './TwistedFort.module.css'
import { W, H, CELL, MODES, POWERS, POWER_BY_ID, ITEMS, ITEM_BY_ID, MYSTERY_PRICE, BOSSES, SURVIVE_WAVES, SAVE_KEY } from './constants.js'
import { createGame, stepGame, snapshot, addPlayer, canPlace } from './engine.js'
import { drawGame } from './draw.js'
import { hostRoom, joinRoom } from './network.js'
import { sfx, setMuted } from './sound.js'

// ── Twisted Fort ─────────────────────────────────────────────────────────
// Designed by a 6-year-old: you're a kid with superpowers stuck in a
// cursed, twisted dimension. Defend your fort from twisted toys and glitch
// monsters with 3 powers (picked from 14) and weird cursed stuff bought
// with cursed coins or found in mystery boxes. Survive / Escape / Endless,
// solo or with a friend over a room code.

function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {} } catch { return {} } }
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

export default function TwistedFort() {
  const [screen, setScreen] = useState('title') // title | mode | powers | lobby | join | play
  const [net, setNet] = useState(null) // null (solo) | 'host' | 'guest'
  const [mode, setMode] = useState('survive')
  const [powers, setPowers] = useState(() => loadSave().lastPowers || ['fireball', 'freeze', 'laser'])
  const [code, setCode] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [lobbyMsg, setLobbyMsg] = useState('')
  const [friend, setFriend] = useState(null) // guest's powers, once they've joined
  const [gameKey, setGameKey] = useState(0)
  const roomRef = useRef(null)
  const guestStartRef = useRef(null) // the start message the guest got
  const save = loadSave()

  useEffect(() => () => roomRef.current?.destroy(), [])

  function leaveRoom() { roomRef.current?.destroy(); roomRef.current = null; setNet(null); setFriend(null); setCode('') }

  function choosePowers(next) {
    writeSave({ ...loadSave(), lastPowers: powers })
    if (net === 'host') { openRoom(); setScreen('lobby') }
    else if (net === 'guest') { connect(); setScreen('lobby') }
    else { setGameKey(k => k + 1); setScreen('play') }
    void next
  }

  function openRoom() {
    setLobbyMsg('Making a room…')
    roomRef.current?.destroy()
    roomRef.current = hostRoom({
      onReady: (c) => { setCode(c); setLobbyMsg('Tell your friend this code!') },
      onJoin: () => setLobbyMsg('A friend is joining…'),
      onLeave: () => { setFriend(null); setLobbyMsg('Your friend left. Waiting for someone new…') },
      onMessage: (m) => {
        if (m.type === 'hello') { setFriend({ powers: m.powers }); setLobbyMsg('Your friend is here! Press START when you\'re ready.') }
        if (m.type === 'input') roomRef.current?.onInput?.(m)
      },
      onError: () => setLobbyMsg('Hmm, couldn\'t make a room. Check your internet and try again.'),
    })
  }
  function connect() {
    setLobbyMsg('Connecting…')
    roomRef.current?.destroy()
    roomRef.current = joinRoom(joinCode, {
      onOpen: () => { roomRef.current.send({ type: 'hello', powers }); setLobbyMsg('Connected! Waiting for your friend to press START…') },
      onMessage: (m) => {
        if (m.type === 'full') setLobbyMsg('That room is full (2 players max).')
        if (m.type === 'start') { guestStartRef.current = m; setGameKey(k => k + 1); setScreen('play') }
        if (m.type === 'snap') roomRef.current?.onSnap?.(m.snap)
      },
      onClose: () => setLobbyMsg('The room closed.'),
      onError: () => setLobbyMsg('Couldn\'t find that room. Double-check the code!'),
    })
  }
  function hostStart() {
    roomRef.current.send({ type: 'start', mode })
    setGameKey(k => k + 1)
    setScreen('play')
  }

  if (screen === 'play') {
    return (
      <Game key={gameKey} mode={net === 'guest' ? guestStartRef.current?.mode : mode} powers={powers} net={net} room={roomRef.current}
        friendPowers={friend?.powers}
        onExit={() => { leaveRoom(); setScreen('title') }} onAgain={() => setGameKey(k => k + 1)} />
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.swirl} aria-hidden="true" />
      <div className={styles.card}>
        {screen === 'title' && (
          <>
            <div className={styles.bigEmoji}>🦸🏰🌀</div>
            <h1 className={styles.title}>Twisted Fort</h1>
            <p className={styles.sub}>Defend your fort in the CURSED DIMENSION</p>
            <p className={styles.blurb}>
              You fell into a twisted, cursed dimension where toys come alive and monsters glitch.
              Pick 3 superpowers, build a fort out of weird cursed stuff, and survive the twisted toys and glitch monsters!
            </p>
            <div className={styles.row}>
              <button className={styles.bigBtn} onClick={() => { setNet(null); setScreen('mode') }}>▶ Play</button>
              <button className={styles.btn} onClick={() => { setNet('host'); setScreen('mode') }}>🔑 Make a room code</button>
              <button className={styles.btn} onClick={() => { setNet('guest'); setScreen('join') }}>🤝 Join a friend</button>
            </div>
            {(save.best || save.wins) && (
              <p className={styles.hint}>
                {save.wins?.survive ? `🏆 Survive won ×${save.wins.survive} · ` : ''}{save.wins?.escape ? `🌀 Escaped ×${save.wins.escape} · ` : ''}{save.best ? `♾️ Endless best: wave ${save.best}` : ''}
              </p>
            )}
            <p className={styles.hint}>WASD/arrows move · mouse aims · click (hold) to zap · 1 2 3 use powers · build with the bar at the bottom</p>
            <Link to="/" className={styles.back}>← Back to GameHub</Link>
          </>
        )}

        {screen === 'mode' && (
          <>
            <h2 className={styles.h2}>Pick a mode</h2>
            <div className={styles.modeGrid}>
              {Object.values(MODES).map(m => (
                <button key={m.id} className={`${styles.modeCard} ${mode === m.id ? styles.on : ''}`} onClick={() => { setMode(m.id); setScreen('powers') }}>
                  <span className={styles.modeIcon}>{m.icon}</span>
                  <b>{m.name}</b>
                  <span>{m.desc}</span>
                </button>
              ))}
            </div>
            <button className={styles.btn} onClick={() => setScreen('title')}>← Back</button>
          </>
        )}

        {screen === 'join' && (
          <>
            <h2 className={styles.h2}>🤝 Join a friend</h2>
            <p className={styles.blurb}>Type the 4-letter code your friend sees on their screen.</p>
            <input className={styles.codeInput} value={joinCode} maxLength={4} autoFocus onChange={e => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="ABCD" />
            <div className={styles.row}>
              <button className={styles.bigBtn} disabled={joinCode.length !== 4} onClick={() => setScreen('powers')}>Next: pick powers →</button>
              <button className={styles.btn} onClick={() => { setNet(null); setScreen('title') }}>← Back</button>
            </div>
          </>
        )}

        {screen === 'powers' && (
          <>
            <h2 className={styles.h2}>Pick 3 superpowers <span className={styles.count}>{powers.length}/3</span></h2>
            <div className={styles.powerGrid}>
              {POWERS.map(p => {
                const on = powers.includes(p.id)
                return (
                  <button key={p.id} className={`${styles.powerCard} ${on ? styles.on : ''}`}
                    onClick={() => setPowers(cur => on ? cur.filter(x => x !== p.id) : cur.length >= 3 ? [...cur.slice(1), p.id] : [...cur, p.id])}>
                    <span className={styles.powerIcon}>{p.icon}</span>
                    <b>{p.name}</b>
                    <span>{p.desc}</span>
                    <small>⏱️ {p.cd}s{on ? ` · key ${powers.indexOf(p.id) + 1}` : ''}</small>
                  </button>
                )
              })}
            </div>
            <div className={styles.row}>
              <button className={styles.bigBtn} disabled={powers.length !== 3} onClick={choosePowers}>
                {net === 'host' ? '🔑 Make the room →' : net === 'guest' ? '🤝 Join the room →' : '🌀 Into the twisted dimension!'}
              </button>
              <button className={styles.btn} onClick={() => setScreen(net === 'guest' ? 'join' : 'mode')}>← Back</button>
            </div>
          </>
        )}

        {screen === 'lobby' && (
          <>
            <h2 className={styles.h2}>{net === 'host' ? '🔑 Your room' : '🤝 Joining…'}</h2>
            {net === 'host' && <div className={styles.code}>{code || '····'}</div>}
            <p className={styles.blurb}>{lobbyMsg}</p>
            {net === 'host' && <p className={styles.hint}>Mode: {MODES[mode].icon} {MODES[mode].name} · Your powers: {powers.map(id => POWER_BY_ID[id].icon).join(' ')}{friend ? ` · Friend's powers: ${friend.powers.map(id => POWER_BY_ID[id]?.icon).join(' ')}` : ''}</p>}
            <div className={styles.row}>
              {net === 'host' && <button className={styles.bigBtn} disabled={!friend} onClick={hostStart}>▶ START</button>}
              <button className={styles.btn} onClick={() => { leaveRoom(); setScreen('title') }}>✖ Leave</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ── the actual game ──
function Game({ mode, powers, net, room, friendPowers, onExit, onAgain }) {
  const canvasRef = useRef(null)
  const stateRef = useRef(null) // host/solo: real state. guest: latest snapshot
  const [hud, setHud] = useState(null)
  const [selected, setSelected] = useState(null) // { id, free }
  const selectedRef = useRef(null)
  selectedRef.current = selected
  const [muted, setMutedState] = useState(false)
  const oneShot = useRef({}) // power / place / sell / box / ready waiting to be sent
  const meId = net === 'guest' ? 'p2' : 'p1'
  const [boxPop, setBoxPop] = useState(null)
  const recordedRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (net !== 'guest') {
      const players = [{ id: 'p1', powers }]
      if (net === 'host' && friendPowers) players.push({ id: 'p2', powers: friendPowers })
      stateRef.current = createGame({ mode, players })
    }
    const keys = {}
    const mouse = { x: W / 2, y: H / 2, down: false }
    let guestInput = {}
    let guestOnce = {}
    let pendingEvents = []
    if (net === 'host' && room) room.onInput = (m) => {
      guestInput = m.input
      for (const k of ['power', 'place', 'sell', 'box', 'ready']) if (m.input[k] != null && m.input[k] !== false) guestOnce[k] = m.input[k]
    }
    if (net === 'guest' && room) room.onSnap = (snap) => { stateRef.current = snap; for (const e of snap.events || []) playEvent(e) }

    const toWorld = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) } }
    const onKey = (down) => (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return
      keys[e.code] = down
      if (!down) return
      const k = { Digit1: 0, Digit2: 1, Digit3: 2, KeyQ: 0, KeyE: 1, KeyR: 2 }[e.code]
      if (k != null) oneShot.current.power = k
      if (e.code === 'Escape') setSelected(null)
      if (e.code === 'Space' || e.code === 'Enter') { oneShot.current.ready = true; e.preventDefault() }
      if (e.code.startsWith('Arrow')) e.preventDefault()
    }
    const kd = onKey(true), ku = onKey(false)
    const onMove = (e) => { const p = toWorld(e); mouse.x = p.x; mouse.y = p.y }
    const onDown = (e) => {
      const p = toWorld(e); mouse.x = p.x; mouse.y = p.y
      const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL)
      if (e.button === 2) {
        if (selectedRef.current) { setSelected(null); return }
        const it = stateRef.current?.items.find(i => i.cx === cx && i.cy === cy)
        if (it) oneShot.current.sell = it.id
        return
      }
      const sel = selectedRef.current
      if (sel) {
        oneShot.current.place = { id: sel.id, cx, cy, free: sel.free }
        if (sel.free) setSelected(null)
        return
      }
      mouse.down = true
    }
    const onUp = () => { mouse.down = false }
    const noMenu = (e) => e.preventDefault()
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    canvas.addEventListener('mousemove', onMove); canvas.addEventListener('mousedown', onDown); window.addEventListener('mouseup', onUp)
    canvas.addEventListener('contextmenu', noMenu)

    function myInput() {
      const mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)
      const my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)
      const inp = { mx, my, ax: mouse.x, ay: mouse.y, fire: mouse.down, ...oneShot.current }
      oneShot.current = {}
      return inp
    }
    function playEvent(e) {
      if (e.type === 'hurt' && e.who !== meId) return
      sfx(e.type === 'power' ? 'power' : e.type)
    }

    let raf, last = performance.now(), hudT = 0, sendT = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const me = myInput()
      if (net === 'guest') {
        sendT += dt
        if (sendT > 1 / 30 || me.power != null || me.place || me.sell || me.box || me.ready) { sendT = 0; room?.send({ type: 'input', input: me }) }
      } else {
        const s = stateRef.current
        const inputs = { p1: me }
        if (net === 'host') { inputs.p2 = { ...guestInput, ...guestOnce }; guestOnce = {}; guestInput = { ...guestInput, power: null, place: null, sell: null, box: null, ready: null } }
        stepGame(s, inputs, dt)
        for (const e of s.events) playEvent(e)
        if (net === 'host') {
          pendingEvents.push(...s.events)
          sendT += dt
          if (sendT > 0.05) { sendT = 0; room?.send({ type: 'snap', snap: snapshot(s, pendingEvents) }); pendingEvents = [] }
        }
      }
      const s = stateRef.current
      if (!s) { ctx.fillStyle = '#120820'; ctx.fillRect(0, 0, W, H); return }
      const sel = selectedRef.current
      let hover = null
      if (sel) { const cx = Math.floor(mouse.x / CELL), cy = Math.floor(mouse.y / CELL); hover = { cx, cy, id: sel.id, ok: canPlace(s, cx, cy) } }
      drawGame(ctx, s, { me: meId, hover })
      hudT += dt
      if (hudT > 0.1) { hudT = 0; setHud(makeHud(s, meId)) }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku)
      canvas.removeEventListener('mousemove', onMove); canvas.removeEventListener('mousedown', onDown); window.removeEventListener('mouseup', onUp)
      canvas.removeEventListener('contextmenu', noMenu)
      if (room) { room.onInput = null; room.onSnap = null }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (typeof window !== 'undefined' && import.meta.env?.DEV) window.__twisted = { get state() { return stateRef.current }, addPlayer: (id, p) => addPlayer(stateRef.current, id, p) }

  // mystery box popup
  useEffect(() => {
    if (!hud?.boxResult || hud.boxResult.id === boxPop?.id) return
    setBoxPop(hud.boxResult)
    const t = setTimeout(() => setBoxPop(null), 3500)
    return () => clearTimeout(t)
  }, [hud?.boxResult]) // eslint-disable-line react-hooks/exhaustive-deps

  // remember wins / best wave
  useEffect(() => {
    if (!hud?.result || recordedRef.current || net === 'guest') return
    recordedRef.current = true
    const sv = loadSave()
    sv.wins = sv.wins || {}
    if (hud.result.won) sv.wins[hud.mode] = (sv.wins[hud.mode] || 0) + 1
    if (hud.mode === 'endless') sv.best = Math.max(sv.best || 0, hud.result.wave)
    writeSave(sv)
  }, [hud?.result]) // eslint-disable-line react-hooks/exhaustive-deps

  const me = hud?.me
  return (
    <div className={styles.gamePage}>
      <div className={styles.stage}>
        <canvas ref={canvasRef} width={W} height={H} className={styles.canvas} style={{ cursor: selected ? 'copy' : 'crosshair' }} />
        {hud && (
          <>
            <div className={styles.topBar}>
              <div className={styles.coreBox}>
                🏰 <div className={styles.bar}><div style={{ width: `${(hud.core.hp / hud.core.maxHp) * 100}%`, background: hud.core.hp / hud.core.maxHp < 0.3 ? '#ff4a5a' : '#5ad16a' }} /></div>
                <span>{Math.ceil(hud.core.hp)}</span>
              </div>
              <div className={styles.waveBox}>
                {hud.phase === 'build' ? <>🔨 Build time! <b>{Math.ceil(hud.buildT)}s</b> <button className={styles.readyBtn} onClick={() => { oneShot.current.ready = true }}>{me?.ready ? '✔ Waiting for friend…' : 'READY! (Space)'}</button></>
                  : <>🌊 Wave <b>{hud.wave}</b>{hud.mode === 'survive' ? ` / ${SURVIVE_WAVES}` : ''}</>}
              </div>
              <div className={styles.coins}>🪙 {hud.coins}</div>
              {hud.mode === 'escape' && <div className={styles.shardBox}>🔷 {hud.shards}/{hud.shardsNeeded}{hud.portalOpen ? ' · 🌀 JUMP IN THE FORT!' : ''}</div>}
              <button className={styles.iconBtn} onClick={() => { setMuted(!muted); setMutedState(!muted) }}>{muted ? '🔇' : '🔊'}</button>
              <button className={styles.iconBtn} onClick={onExit} title="Quit">🏠</button>
            </div>
            {hud.boss && (
              <div className={styles.bossBar}>
                <b>{BOSSES[hud.boss.type].icon} {BOSSES[hud.boss.type].name}</b>
                <div className={styles.bar}><div style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%`, background: '#ff3a6a' }} /></div>
              </div>
            )}
            {hud.toast && <div key={hud.toast.id} className={styles.toast}>{hud.toast.text}</div>}
            {boxPop && <div className={styles.boxPop}><div className={styles.boxIcon}>🎁</div><b>Mystery box!</b><span>{boxPop.text}</span></div>}
            {me && me.downT > 0 && <div className={styles.downMsg}>😵 Back in {Math.ceil(me.downT)}…</div>}
            {me && (
              <div className={styles.powerBar}>
                <div className={styles.hpRow}>❤️ <div className={styles.bar}><div style={{ width: `${(me.hp / me.maxHp) * 100}%`, background: '#ff6a8a' }} /></div></div>
                <div className={styles.powers}>
                  {me.powers.map((id, i) => {
                    const def = POWER_BY_ID[id]
                    const cd = me.cd?.[id] || 0
                    return (
                      <button key={id} className={`${styles.powerBtn} ${cd > 0 ? styles.cooling : ''}`} onClick={() => { oneShot.current.power = i }} title={def.desc}>
                        <span className={styles.pKey}>{i + 1}</span>
                        <span className={styles.pIcon}>{def.icon}</span>
                        <span className={styles.pName}>{def.name}</span>
                        {cd > 0 && <span className={styles.pCd} style={{ height: `${(cd / def.cd) * 100}%` }}><i>{Math.ceil(cd)}</i></span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            <div className={styles.buildBar}>
              {hud.freeItems.length > 0 && [...new Set(hud.freeItems)].map(id => (
                <button key={'free-' + id} className={`${styles.buildBtn} ${styles.free} ${selected?.id === id && selected.free ? styles.sel : ''}`} onClick={() => setSelected(selected?.id === id && selected.free ? null : { id, free: true })} title={ITEM_BY_ID[id].desc}>
                  <span className={styles.bIcon}>{ITEM_BY_ID[id].icon}</span><span className={styles.bPrice}>FREE ×{hud.freeItems.filter(x => x === id).length}</span>
                </button>
              ))}
              {ITEMS.filter(i => !i.box).map(it => (
                <button key={it.id} className={`${styles.buildBtn} ${selected?.id === it.id && !selected.free ? styles.sel : ''}`} disabled={hud.coins < it.price} onClick={() => setSelected(selected?.id === it.id && !selected.free ? null : { id: it.id })} title={`${it.name}: ${it.desc}`}>
                  <span className={styles.bIcon}>{it.icon}</span><span className={styles.bPrice}>🪙{it.price}</span>
                </button>
              ))}
              <button className={`${styles.buildBtn} ${styles.box}`} disabled={hud.coins < MYSTERY_PRICE} onClick={() => { oneShot.current.box = true }} title="Open a cursed mystery box — anything could be inside!">
                <span className={styles.bIcon}>🎁</span><span className={styles.bPrice}>🪙{MYSTERY_PRICE}</span>
              </button>
              <span className={styles.buildHint}>{selected ? `Click to place ${ITEM_BY_ID[selected.id].name} · right-click/Esc to stop` : 'Pick something to build · right-click your stuff to sell it'}</span>
            </div>
            {hud.result && (
              <div className={styles.endWrap}>
                <div className={styles.endCard}>
                  {hud.result.won ? (
                    <>
                      <div className={styles.bigEmoji}>{hud.result.escaped ? '🌀🏠🎉' : '🏆🦸🎉'}</div>
                      <h2>{hud.result.escaped ? 'YOU ESCAPED THE TWISTED DIMENSION!' : 'YOU SAVED THE FORT!'}</h2>
                      <p>{hud.result.escaped ? 'The portal spits you out… right back in your own bedroom. Phew!' : `You beat all ${SURVIVE_WAVES} waves AND the boss!`}</p>
                    </>
                  ) : (
                    <>
                      <div className={styles.bigEmoji}>🏚️😵</div>
                      <h2>The fort fell!</h2>
                      <p>{hud.mode === 'endless' ? `You survived to wave ${hud.result.wave}!` : `You made it to wave ${hud.result.wave}. Try different powers or more cursed stuff!`}</p>
                    </>
                  )}
                  <p>👾 {hud.result.kills} monsters beaten</p>
                  <div className={styles.row}>
                    {net !== 'guest' && !net && <button className={styles.bigBtn} onClick={onAgain}>🔁 Play again</button>}
                    <button className={styles.btn} onClick={onExit}>🏠 Back to the title</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function makeHud(s, meId) {
  const me = s.players.find(p => p.id === meId)
  const b = s.enemies.find(e => e.boss)
  return {
    mode: s.mode, phase: s.phase, buildT: s.buildT, wave: s.wave, coins: s.coins, core: { ...s.core },
    shards: s.shards, shardsNeeded: s.shardsNeeded, portalOpen: s.portalOpen, toast: s.toast, boxResult: s.boxResult,
    result: s.result, freeItems: [...(s.freeItems || [])],
    boss: b ? { type: b.type, hp: b.hp, maxHp: b.maxHp } : null,
    me: me ? { hp: me.hp, maxHp: me.maxHp, powers: me.powers, cd: { ...me.cd }, downT: me.downT, ready: me.ready } : null,
  }
}
