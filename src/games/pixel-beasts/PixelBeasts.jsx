// ── Pixel Beasts ───────────────────────────────────────────────────────
// Monsters racing inside a glitching video game. Designed by a GameHub
// kid in a 3-round quiz (Dec 2026): racing · you're a monster · inside a
// video game · 3D · run, drive AND fly · item attacks, glitches, monster
// powers, shortcuts · 12 monsters + build-your-own · computer racers +
// friends with a room code · cups → Glitch Boss → escape · mystery eggs.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './PixelBeasts.module.css'
import { MONSTERS, HEADS, BODIES, LEGS, EXTRAS, COLORS, POWERS, TRACKS, CUPS, trackById, POINTS } from './constants.js'
import { loadSave, update, ownsMonster, ownsPart, bossUnlocked, eggForPlace, addEgg, hatchEgg, EGG_LOOK, lookFor } from './store.js'
import { makeMonster } from './models.js'
import { hostRoom, joinRoom, MAX_PLAYERS } from './network.js'
import Race from './Race.jsx'
import * as snd from './sound.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const NAME_KEY = 'pixel-beasts-name'
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th')

// ── a spinning 3D preview of a monster ──
function MonsterPreview({ look, size = 220, egg = null }) {
  const ref = useRef(null)
  const key = JSON.stringify(look) + (egg || '')
  useEffect(() => {
    const el = ref.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(size, size)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a8a, 2))
    const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(3, 5, 4); scene.add(dl)
    const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50); cam.position.set(0, 1.4, 5.2); cam.lookAt(0, 1.0, 0)
    let obj
    if (egg) {
      obj = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshStandardMaterial({ color: EGG_LOOK[egg].color, roughness: 0.4, metalness: egg === 'gold' ? 0.6 : 0.1 }))
      obj.scale.set(1, 1.3, 1); obj.position.y = 1.1
      for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: EGG_LOOK[egg].spots })); const a = k * 2.3, e = 0.45 + (k / 8) * 2.3; s.position.set(Math.cos(a) * Math.sin(e) * 0.95, Math.cos(e) * 0.95, Math.sin(a) * Math.sin(e) * 0.95); obj.add(s) }
    } else obj = makeMonster(look)
    scene.add(obj)
    let raf = 0, t = 0
    const tick = () => { raf = requestAnimationFrame(tick); t += 0.016; obj.rotation.y = egg ? Math.sin(t * 3) * 0.3 : t * 0.8; if (!egg) obj.position.y = Math.abs(Math.sin(t * 2.5)) * 0.1; renderer.render(scene, cam) }
    tick()
    return () => { cancelAnimationFrame(raf); renderer.dispose(); el.removeChild(renderer.domElement) }
  }, [key, size]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className={styles.preview} style={{ width: size, height: size }} />
}

// ── the Monster Garage: pick a racer or build your own ──
function Garage({ save, setSave, onBack }) {
  const [building, setBuilding] = useState(null)
  const pick = lookFor(save, save.pick)
  const choose = (id) => setSave(update(s => { s.pick = id }))
  if (building) return <Builder save={save} start={building} onDone={(m) => { if (m) setSave(update(s => { const i = s.custom.findIndex(c => c.id === m.id); if (i >= 0) s.custom[i] = m; else s.custom.push(m); s.pick = m.id })); setBuilding(null) }} />
  return (
    <div className={styles.center}>
      <h1 className={styles.title}>🧪 Monster Garage</h1>
      <div className={styles.garageTop}>
        <MonsterPreview look={pick.look} size={240} />
        <div className={styles.pickInfo}>
          <h2>{pick.name}</h2>
          <p>{POWERS[HEADS[pick.look.head].power].icon} <b>{POWERS[HEADS[pick.look.head].power].name}</b>: {POWERS[HEADS[pick.look.head].power].desc}</p>
          <button className={styles.bigBtn} onClick={() => setBuilding({ id: 'custom-' + Date.now(), name: 'My Beast', head: 'chomp', body: 'blob', legs: 'stubby', extra: 'none', color: COLORS[Math.floor(Math.random() * COLORS.length)] })}>🔧 Build your own monster</button>
        </div>
      </div>
      <div className={styles.monsterGrid}>
        {[...save.custom.map(c => ({ ...c, custom: true })), ...MONSTERS].map(m => {
          const owned = m.custom || ownsMonster(save, m.id)
          return (
            <button key={m.id} className={`${styles.monCard} ${save.pick === m.id ? styles.monPicked : ''}`} disabled={!owned} onClick={() => choose(m.id)}>
              <span className={styles.monDot} style={{ background: owned ? m.color : '#3a3448' }}>{owned ? POWERS[HEADS[m.head].power].icon : '🥚'}</span>
              <b>{owned ? m.name : '???'}</b>
              <small>{owned ? (m.custom ? 'your build' : POWERS[HEADS[m.head].power].name) : 'hatch an egg!'}</small>
              {m.custom && <span className={styles.editLink} onClick={(e) => { e.stopPropagation(); setBuilding(m) }}>✏️</span>}
            </button>
          )
        })}
      </div>
      <button className={styles.smallBtn} onClick={onBack}>← Back</button>
    </div>
  )
}

function Builder({ save, start, onDone }) {
  const [m, setM] = useState(start)
  const set = (k, v) => setM(x => ({ ...x, [k]: v }))
  const row = (kind, table, label) => (
    <div className={styles.partRow}>
      <b>{label}</b>
      <div>{Object.entries(table).map(([id, def]) => {
        const owned = ownsPart(save, kind, id)
        return <button key={id} disabled={!owned} className={`${styles.partBtn} ${m[kind] === id ? styles.partOn : ''}`} onClick={() => set(kind, id)} title={owned ? '' : 'Hatch eggs to unlock'}>{owned ? def.name : '🔒'}</button>
      })}</div>
    </div>
  )
  return (
    <div className={styles.center}>
      <h1 className={styles.title}>🔧 Build a Monster</h1>
      <div className={styles.builder}>
        <div>
          <MonsterPreview look={m} size={260} />
          <input className={styles.nameInput} value={m.name} maxLength={14} onChange={e => set('name', e.target.value)} />
          <p className={styles.small}>{POWERS[HEADS[m.head].power].icon} Power: <b>{POWERS[HEADS[m.head].power].name}</b> (comes with the head)</p>
        </div>
        <div className={styles.parts}>
          {row('head', HEADS, 'Head')}
          {row('body', BODIES, 'Body')}
          {row('legs', LEGS, 'Legs')}
          {row('extra', EXTRAS, 'Extra')}
          <div className={styles.partRow}><b>Color</b><div>{COLORS.map(c => <button key={c} className={`${styles.swatch} ${m.color === c ? styles.partOn : ''}`} style={{ background: c }} onClick={() => set('color', c)} />)}</div></div>
        </div>
      </div>
      <div className={styles.row}>
        <button className={styles.bigBtn} onClick={() => onDone({ ...m, name: m.name.trim() || 'My Beast' })}>💾 Save my monster</button>
        <button className={styles.smallBtn} onClick={() => onDone(null)}>Cancel</button>
      </div>
    </div>
  )
}

// ── hatching mystery eggs ──
function Hatchery({ save, setSave, onBack }) {
  const [cracks, setCracks] = useState(0)
  const [prize, setPrize] = useState(null)
  const egg = save.eggs[0]
  const tap = () => {
    if (!egg || prize) return
    snd.audio(); snd.sfx.crack()
    if (cracks < 2) { setCracks(c => c + 1); return }
    const res = hatchEgg()
    snd.sfx.egg()
    setPrize(res); setSave(loadSave()); setCracks(0)
  }
  return (
    <div className={styles.center}>
      <h1 className={styles.title}>🥚 Mystery Eggs</h1>
      {prize ? (
        <>
          <p className={styles.blurb}>Out of the {EGG_LOOK[prize.egg].name} came…</p>
          {prize.prize.type === 'monster' && <MonsterPreview look={prize.prize.look} size={260} />}
          <h2 className={styles.prizeName}>{prize.prize.type === 'monster' ? `🎉 ${prize.prize.name}!` : prize.prize.type === 'part' ? `🔧 New ${prize.prize.kind}: ${prize.prize.name}!` : prize.prize.name}</h2>
          {prize.prize.type === 'part' && <p className={styles.blurb}>Use it in the Monster Garage to build your own beast.</p>}
          <button className={styles.bigBtn} onClick={() => setPrize(null)}>{save.eggs.length ? `🥚 Next egg (${save.eggs.length} left)` : 'OK!'}</button>
        </>
      ) : egg ? (
        <>
          <p className={styles.blurb}>You have {save.eggs.length} egg{save.eggs.length > 1 ? 's' : ''}. Tap the egg to crack it open!</p>
          <div className={`${styles.eggWrap} ${cracks ? styles.wobble : ''}`} key={cracks} onClick={tap}>
            <MonsterPreview egg={egg} size={240} />
            {cracks > 0 && <div className={styles.cracks}>{'⚡'.repeat(cracks)}</div>}
          </div>
          <p className={styles.small}>{EGG_LOOK[egg].name}{egg === 'gold' ? ' (best chance of a monster!)' : ''}</p>
        </>
      ) : <p className={styles.blurb}>No eggs right now. Win races to earn them (1st place = a Golden Egg), and look for the hidden golden egg on every track!</p>}
      <button className={styles.smallBtn} onClick={onBack}>← Back</button>
    </div>
  )
}

// ── online room ──
function Room({ room, error, onCreate, onJoin, onStart, onLeave, setCup }) {
  const [name, setName] = useState(() => { try { return localStorage.getItem(NAME_KEY) || '' } catch { return '' } })
  const [code, setCode] = useState('')
  const saveName = (v) => { setName(v); try { localStorage.setItem(NAME_KEY, v) } catch { /* ignore */ } }
  const finalName = name.trim() || 'Racer'
  if (!room) return (
    <div className={styles.center}>
      <h1 className={styles.title}>🌐 Race with Friends</h1>
      <p className={styles.blurb}>Up to {MAX_PLAYERS} friends race together (computer monsters fill the other spots). One person makes a room, everyone else types the code.</p>
      <label className={styles.field}>Your name<input value={name} maxLength={12} placeholder="Type your name" onChange={e => saveName(e.target.value)} /></label>
      <div className={styles.lobbyCols}>
        <div className={styles.lobbyBox}><h3>Make a room</h3><button className={styles.bigBtn} onClick={() => onCreate(finalName)}>✨ Create room</button></div>
        <div className={styles.lobbyBox}><h3>Join a room</h3><input className={styles.codeInput} value={code} maxLength={4} placeholder="CODE" onChange={e => setCode(e.target.value.toUpperCase())} /><button className={styles.bigBtn} disabled={code.trim().length !== 4} onClick={() => onJoin(code, finalName)}>🚪 Join</button></div>
      </div>
      {error && <p className={styles.error}>{error}</p>}
      <button className={styles.smallBtn} onClick={onLeave}>← Back</button>
    </div>
  )
  const isHost = room.role === 'host'
  return (
    <div className={styles.center}>
      <h1 className={styles.title}>🌐 Room</h1>
      {room.code ? <div className={styles.codeBig}>{room.code}</div> : <p className={styles.blurb}>{isHost ? 'Making a room…' : 'Joining…'}</p>}
      <div className={styles.playerList}>
        {room.players.map((p, i) => <div key={p.id} className={styles.playerChip} style={{ borderColor: p.look.color }}><span className={styles.monDot} style={{ background: p.look.color }}>{POWERS[HEADS[p.look.head].power].icon}</span>{i === 0 ? '👑 ' : ''}{p.name}{p.id === room.myId ? ' (you)' : ''}<small>{p.monName}</small></div>)}
      </div>
      <div className={styles.cupRow}>
        {CUPS.map(c => <button key={c.id} disabled={!isHost} className={`${styles.cupCard} ${room.cup === c.id ? styles.monPicked : ''}`} onClick={() => setCup(c.id)}><span>{c.icon}</span><b>{c.name}</b></button>)}
      </div>
      {isHost ? <button className={styles.bigBtn} disabled={!room.code} onClick={onStart}>🏁 Start the {CUPS.find(c => c.id === room.cup).name}</button> : <p className={styles.blurb}>Waiting for the host to pick a cup and start…</p>}
      <p className={styles.small}>Change your monster in the Garage before joining.</p>
      {error && <p className={styles.error}>{error}</p>}
      <button className={styles.smallBtn} onClick={onLeave}>← Leave room</button>
    </div>
  )
}

export default function PixelBeasts() {
  const [screen, setScreen] = useState('title') // title | garage | cups | race | raceResult | cupResult | eggs | bossIntro | ending | room
  const [save, setSave] = useState(loadSave)
  const [series, setSeries] = useState(null) // { cupId, index, points: {id: pts}, entrants, boss }
  const [raceKey, setRaceKey] = useState(0)
  const [lastResult, setLastResult] = useState(null)
  const [room, setRoom] = useState(null)
  const [mp, setMp] = useState(null)
  const [error, setError] = useState(null)
  const netRef = useRef(null), inboxRef = useRef(null), roomRef = useRef(null)
  roomRef.current = room
  useEffect(() => () => netRef.current?.destroy(), [])
  useEffect(() => { if (import.meta.env.DEV) window.__pixelRoom = { get room() { return roomRef.current } } }, [])
  // dev/test hook: jump straight into any race of a cup
  useEffect(() => { if (import.meta.env.DEV) window.__pixelStart = (cupId, index) => { const entrants = makeEntrants([{ id: 'me', name: me.name, look: me.look }]); setSeries({ cupId, index, points: {}, entrants, difficulty: 0 }); setRaceKey(k => k + 1); setScreen('race') } })
  useEffect(() => { if (room?.role === 'host' && room.code) netRef.current?.broadcast({ type: 'lobby', code: room.code, players: room.players, cup: room.cup }) }, [room])

  const me = lookFor(save, save.pick)
  const myId = mp ? mp.myId : 'me'

  function makeEntrants(humans) {
    const used = new Set(humans.map(h => h.look.id || h.look.name))
    const ai = MONSTERS.filter(m => !used.has(m.id)).sort(() => Math.random() - 0.5).slice(0, 8 - humans.length)
    return [...humans.map(h => ({ ...h, ai: false })), ...ai.map(m => ({ id: m.id, name: m.name, look: m, ai: true }))]
  }
  function startCup(cupId) {
    snd.audio()
    const entrants = makeEntrants([{ id: 'me', name: me.name, look: me.look }])
    setSeries({ cupId, index: 0, points: {}, entrants, difficulty: CUPS.findIndex(c => c.id === cupId) })
    setRaceKey(k => k + 1); setScreen('race')
  }
  function startBoss() {
    snd.audio()
    const entrants = makeEntrants([{ id: 'me', name: me.name, look: me.look }]).slice(0, 7)
    setSeries({ cupId: null, boss: true, index: 0, points: {}, entrants, difficulty: 4 })
    setRaceKey(k => k + 1); setScreen('race')
  }

  const currentTrack = series ? (series.boss ? trackById('glitch-core') : trackById(CUPS.find(c => c.id === series.cupId).tracks[series.index])) : null

  function onRaceDone(res, { eggFound }) {
    const mine = res.find(r => r.id === myId)
    // eggs: by place, plus the golden egg if you found it
    addEgg(eggForPlace(mine.place))
    if (eggFound) { addEgg('gold'); update(s => { s.golden[currentTrack.id] = true }) }
    const points = { ...series.points }
    for (const r of res) if (!r.boss) points[r.id] = (points[r.id] || 0) + r.points
    const beatBoss = series.boss && res.findIndex(r => r.id === myId) < res.findIndex(r => r.boss)
    setSeries(sr => ({ ...sr, points }))
    setLastResult({ res, mine, eggFound, beatBoss, egg: eggForPlace(mine.place) })
    setSave(loadSave())
    if (mp?.role === 'host') netRef.current?.broadcast({ type: 'results', points })
    setScreen(series.boss ? (beatBoss ? 'ending' : 'raceResult') : 'raceResult')
    if (series.boss && beatBoss) setSave(update(s => { s.bossBeaten = true; s.eggs.push('gold') }))
  }
  function nextRace() {
    const cup = CUPS.find(c => c.id === series.cupId)
    if (series.index + 1 < cup.tracks.length) {
      const next = { ...series, index: series.index + 1, seed: Math.floor(Math.random() * 1e9) }
      setSeries(next)
      if (mp?.role === 'host') netRef.current?.broadcast({ type: 'start', series: next })
      setRaceKey(k => k + 1); setScreen('race')
    } else {
      // cup over: trophy for top 3
      const standings = Object.entries(series.points).sort((a, b) => b[1] - a[1])
      const place = standings.findIndex(([id]) => id === myId) + 1
      if (place <= 3) setSave(update(s => { const prev = s.trophies[series.cupId]; const medal = ['gold', 'silver', 'bronze'][place - 1]; if (!prev || ['gold', 'silver', 'bronze'].indexOf(medal) < ['gold', 'silver', 'bronze'].indexOf(prev)) s.trophies[series.cupId] = medal; s.eggs.push(place === 1 ? 'gold' : 'silver') }))
      if (mp?.role === 'host') netRef.current?.broadcast({ type: 'cupDone' })
      setScreen('cupResult')
    }
  }

  // ── online
  const leaveRoom = () => { netRef.current?.destroy(); netRef.current = null; setRoom(null); setMp(null) }
  function createRoom(name) {
    setError(null); snd.audio()
    setRoom({ role: 'host', code: null, myId: 'host', cup: 'candy', players: [{ id: 'host', name, look: me.look, monName: me.name }] })
    netRef.current = hostRoom({
      onReady: (code) => setRoom(r => r && { ...r, code }),
      onJoin: () => {},
      onLeave: (id) => setRoom(r => r && { ...r, players: r.players.filter(p => p.id !== id) }),
      onMessage: (from, msg) => {
        if (msg.type === 'hello') setRoom(r => (!r || r.players.some(p => p.id === from)) ? r : { ...r, players: [...r.players, { id: from, name: String(msg.name).slice(0, 12), look: msg.look, monName: msg.monName }] })
        else inboxRef.current?.(from, msg)
      },
      onError: (err) => setError(`Couldn't make a room (${err.type || 'network'}).`),
    })
  }
  function joinRoomCode(code, name) {
    setError(null); snd.audio()
    setRoom({ role: 'guest', code: code.toUpperCase(), myId: null, cup: 'candy', players: [] })
    netRef.current = joinRoom(code, {
      onOpen: (myIdNew) => { setRoom(r => r && { ...r, myId: myIdNew }); netRef.current.send({ type: 'hello', name, look: me.look, monName: me.name }) },
      onMessage: (msg) => {
        if (msg.type === 'full') { setError('That room is full.'); leaveRoom(); return }
        if (msg.type === 'lobby') { setRoom(r => r && { ...r, code: msg.code, players: msg.players, cup: msg.cup }); return }
        if (msg.type === 'start') {
          const r = roomRef.current
          setSeries(msg.series)
          setMp({ role: 'guest', myId: r.myId, net: netRef.current, inbox: inboxRef })
          setRaceKey(k => k + 1); setScreen('race'); return
        }
        if (msg.type === 'results') { setSeries(sr => sr && { ...sr, points: msg.points }); return }
        if (msg.type === 'cupDone') { setScreen('cupResult'); return }
        if (msg.type === 'backToRoom') { setMp(null); setScreen('room'); return }
        inboxRef.current?.('host', msg)
      },
      onClose: () => { setError('The host left the room.'); netRef.current = null; setRoom(null); setMp(null); setScreen('room') },
      onError: (err) => { setError(err.type === 'peer-unavailable' ? `No room with code ${code.toUpperCase()}.` : `Couldn't connect (${err.type || 'network'}).`); netRef.current?.destroy(); netRef.current = null; setRoom(null) },
    })
  }
  function startRoomCup() {
    const r = room
    const humans = r.players.map(p => ({ id: p.id, name: p.name, look: p.look }))
    const s = { cupId: r.cup, index: 0, points: {}, entrants: makeEntrants(humans), difficulty: CUPS.findIndex(c => c.id === r.cup), seed: Math.floor(Math.random() * 1e9) }
    netRef.current?.broadcast({ type: 'start', series: s })
    setSeries(s)
    setMp({ role: 'host', myId: 'host', net: netRef.current, inbox: inboxRef })
    setRaceKey(k => k + 1); setScreen('race')
  }
  function backToRoom() { netRef.current?.broadcast({ type: 'backToRoom' }); setMp(null); setScreen('room') }

  const inRoom = !!mp
  const isGuest = mp?.role === 'guest'
  const cupsCount = Object.keys(save.trophies).length
  const standings = series ? Object.entries(series.points).sort((a, b) => b[1] - a[1]).map(([id, pts]) => ({ id, pts, name: series.entrants.find(e => e.id === id)?.name || id })) : []

  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.center}>
          <h1 className={styles.logo} data-text="PIXEL BEASTS">PIXEL BEASTS</h1>
          <p className={styles.blurb}>
            You got sucked into a video game… and you're a <b>monster</b>. Race on your feet, in a monster kart and
            through the sky. Grab item boxes, use your monster's power, and hold on when the game starts to
            <b> GLITCH</b>. Win all four cups to face the Glitch Boss, beat him, and escape the game!
          </p>
          <div className={styles.titleRow}>
            <MonsterPreview look={me.look} size={180} />
            <div className={styles.menu}>
              <button className={styles.bigBtn} onClick={() => setScreen('cups')}>🏁 Grand Prix</button>
              <button className={styles.midBtn} onClick={() => setScreen('garage')}>🧪 Monster Garage <small>({me.name})</small></button>
              <button className={styles.midBtn} onClick={() => setScreen('eggs')}>🥚 Mystery Eggs {save.eggs.length ? <b className={styles.badge}>{save.eggs.length}</b> : null}</button>
              <button className={styles.midBtn} onClick={() => { setError(null); setScreen('room') }}>🌐 Race with Friends</button>
              <button className={`${styles.midBtn} ${styles.bossBtn}`} disabled={!bossUnlocked(save)} onClick={() => setScreen('bossIntro')}>👾 The Glitch Boss {bossUnlocked(save) ? '' : `(win all 4 cups: ${cupsCount}/4)`}</button>
            </div>
          </div>
          <p className={styles.controls}>←→ steer · ↑ go · ↓ brake · Space jump · E item · Q monster power · (flying: ↑↓ up/down) · M mute · Esc quit</p>
          <Link to="/" className={styles.backLink}>← Back to GameHub</Link>
        </div>
      )}

      {screen === 'garage' && <Garage save={save} setSave={setSave} onBack={() => setScreen('title')} />}
      {screen === 'eggs' && <Hatchery save={save} setSave={setSave} onBack={() => setScreen('title')} />}

      {screen === 'cups' && (
        <div className={styles.center}>
          <h1 className={styles.title}>🏁 Grand Prix</h1>
          <p className={styles.blurb}>Each cup is 3 races: one on foot 🏃, one in a kart 🏎️, one flying 🦇. Finish top 3 overall to win a trophy.</p>
          <div className={styles.cupRow}>
            {CUPS.map(c => (
              <button key={c.id} className={styles.cupCard} onClick={() => startCup(c.id)}>
                <span>{c.icon}</span><b>{c.name}</b>
                <small>{c.tracks.map(id => trackById(id).name).join(' · ')}</small>
                {save.trophies[c.id] && <i className={styles.trophy}>{{ gold: '🥇', silver: '🥈', bronze: '🥉' }[save.trophies[c.id]]}</i>}
              </button>
            ))}
          </div>
          <button className={styles.smallBtn} onClick={() => setScreen('title')}>← Back</button>
        </div>
      )}

      {screen === 'bossIntro' && (
        <div className={styles.center}>
          <h1 className={styles.logo} data-text="THE GLITCH">THE GLITCH</h1>
          <p className={styles.blurb}>The thing that broke the game is waiting in the <b>Glitch Core</b>. It's huge, it's fast, and it drops glitch blocks everywhere. <b>Finish ahead of THE GLITCH</b> and the exit back to the real world opens!</p>
          <div className={styles.row}><button className={styles.bigBtn} onClick={startBoss}>👾 Race the Glitch!</button><button className={styles.smallBtn} onClick={() => setScreen('title')}>Not yet…</button></div>
        </div>
      )}

      {screen === 'race' && series && (
        <Race key={raceKey} trackDef={currentTrack} entrants={series.entrants} myId={myId} seed={series.seed || raceKey * 7919} difficulty={series.difficulty}
          boss={!!series.boss} mp={mp} eggCollected={!!save.golden[currentTrack.id]} onDone={onRaceDone}
          onQuit={inRoom ? null : () => setScreen('title')} />
      )}

      {screen === 'raceResult' && lastResult && (
        <div className={styles.center}>
          <h1 className={styles.title}>{series.boss ? '👾 THE GLITCH got there first…' : `${currentTrack.name}: ${ordinal(lastResult.mine.place)} place!`}</h1>
          <div className={styles.resultTable}>
            {lastResult.res.map(r => <div key={r.id} className={r.id === myId ? styles.meRow : ''}><span>{ordinal(r.place)}</span><b>{r.boss ? '👾 ' : ''}{r.name}</b><i>{r.boss ? '' : `+${r.points}`}</i></div>)}
          </div>
          <p className={styles.eggWon}>You won a {EGG_LOOK[lastResult.egg].name}! 🥚{lastResult.eggFound ? ' …and the hidden GOLDEN EGG! 🥚✨' : ''}</p>
          {!series.boss && <div className={styles.standingsBox}><b>Cup points</b>{standings.map((s, i) => <div key={s.id} className={s.id === myId ? styles.meRow : ''}>{i + 1}. {s.name} — {s.pts}</div>)}</div>}
          <div className={styles.row}>
            {series.boss ? <><button className={styles.bigBtn} onClick={startBoss}>🔁 Try again</button><button className={styles.smallBtn} onClick={() => setScreen('title')}>Menu</button></>
              : isGuest ? <p className={styles.blurb}>Waiting for the host…</p>
                : <button className={styles.bigBtn} onClick={nextRace}>{series.index + 1 < 3 ? `▶ Next race: ${trackById(CUPS.find(c => c.id === series.cupId).tracks[series.index + 1]).name}` : '🏆 See the trophy'}</button>}
          </div>
        </div>
      )}

      {screen === 'cupResult' && series && (
        <div className={styles.center}>
          {(() => {
            const place = standings.findIndex(s => s.id === myId) + 1
            const cup = CUPS.find(c => c.id === series.cupId)
            return <>
              <div className={styles.bigTrophy}>{place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🎗️'}</div>
              <h1 className={styles.title}>{cup.icon} {cup.name}: {ordinal(place)} overall!</h1>
              <p className={styles.blurb}>{place <= 3 ? `You won a trophy and a ${place === 1 ? 'Golden' : 'Silver'} Egg!` : 'So close! Finish in the top 3 to win the trophy.'}{bossUnlocked(loadSave()) && !save.bossBeaten ? ' 👾 THE GLITCH BOSS IS UNLOCKED!' : ''}</p>
              <div className={styles.standingsBox}>{standings.map((s, i) => <div key={s.id} className={s.id === myId ? styles.meRow : ''}>{i + 1}. {s.name} — {s.pts}</div>)}</div>
              <div className={styles.row}>
                {inRoom ? (isGuest ? <p className={styles.blurb}>Waiting for the host…</p> : <button className={styles.bigBtn} onClick={backToRoom}>🌐 Back to the room</button>)
                  : <><button className={styles.bigBtn} onClick={() => setScreen('eggs')}>🥚 Hatch eggs ({loadSave().eggs.length})</button><button className={styles.smallBtn} onClick={() => setScreen('title')}>Menu</button></>}
              </div>
            </>
          })()}
        </div>
      )}

      {screen === 'ending' && (
        <div className={`${styles.center} ${styles.ending}`}>
          <h1 className={styles.logo} data-text="YOU ESCAPED!">YOU ESCAPED!</h1>
          <p className={styles.blurb}>THE GLITCH crashes into a million pixels. A door made of light opens at the end of the Glitch Core… and you race right through it, out of the game and back into the real world. {me.name} is still a little bit monster, though. Just a little.</p>
          <p className={styles.eggWon}>+ a Golden Egg for every escape! 🥚</p>
          <div className={styles.row}><button className={styles.bigBtn} onClick={() => setScreen('eggs')}>🥚 Hatch eggs</button><button className={styles.smallBtn} onClick={() => setScreen('title')}>Menu</button></div>
        </div>
      )}

      {screen === 'room' && (
        <Room room={room} error={error} onCreate={createRoom} onJoin={joinRoomCode} onStart={startRoomCup}
          setCup={(c) => setRoom(r => ({ ...r, cup: c }))} onLeave={() => { leaveRoom(); setScreen('title') }} />
      )}
      {UNLOCK_ALL && screen === 'title' && <p className={styles.devNote}>localhost: every monster, part and the Glitch Boss are unlocked</p>}
    </div>
  )
}
export { POINTS, TRACKS }
