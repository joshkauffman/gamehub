// ── Starship Glitch: little robots fix a spaceship... but the Glitch is spreading! ──
// Play against bots, or online with a room code (the host runs the game; everyone else sends their moves).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './StarshipGlitch.module.css'
import { pkey } from '../../hub/profiles.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { newGame, step, act, viewFor, byId, BOT_NAMES, VISION, VISION_DARK, VISION_GLITCH, USE_RANGE, REPORT_RANGE, INFECT_RANGE, MEETING_TIME, VOTE_AFTER } from './sim.js'
import { COLORS, TASKS, TASK_NAMES, VENTS, BUTTON, LIGHTS_PANEL, REACTOR_PANEL, roomAt } from './ship.js'
import { shipCanvas, drawRobot, drawSpark, drawDark, label } from './draw.js'
import { TaskGame } from './tasks.jsx'
import { hostRoom, joinRoom } from './net.js'

const W = 960, H = 540
const KEY = () => pkey('starship-glitch')
const loadMe = () => { try { return { name: 'You', color: COLORS[0][1], face: 0, wins: 0, ...(JSON.parse(localStorage.getItem(KEY())) || {}) } } catch { return { name: 'You', color: COLORS[0][1], face: 0, wins: 0 } } }
const saveMe = (m) => { try { localStorage.setItem(KEY(), JSON.stringify(m)) } catch { /* ignore */ } }
const PHRASES = ['Where was it?', 'I was doing my tasks.', 'It wasn\'t me!', 'Let\'s skip.', 'I saw them near the spark!', 'They jumped in a vent!', 'They are suspicious.', 'I can prove I\'m crew!']
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
function makeBots(n, taken) {
  const free = COLORS.map(c => c[1]).filter(c => !taken.includes(c)), names = [...BOT_NAMES].sort(() => Math.random() - 0.5)
  return Array.from({ length: n }, (_, k) => ({ id: 'bot' + k + Math.floor(Math.random() * 1e5), name: names[k % names.length], color: free[k % free.length], face: k % 3, bot: true }))
}

export default function StarshipGlitch() {
  const [me, setMe] = useState(loadMe)
  const [screen, setScreen] = useState('title') // title | lobby | game
  const [mode, setMode] = useState(null) // solo | host | guest
  const [bots, setBots] = useState(5)
  const [lobby, setLobby] = useState([])
  const [code, setCode] = useState(''), [joinCode, setJoinCode] = useState(''), [netMsg, setNetMsg] = useState('')
  const net = useRef(null)
  const updateMe = (patch) => { const m = { ...me, ...patch }; setMe(m); saveMe(m) }
  const myId = useRef('me')
  // online: host a room
  const host = () => {
    unlockAudio(); setMode('host'); setScreen('lobby'); setNetMsg('Making a room...')
    myId.current = 'host'
    const list = [{ id: 'host', name: me.name, color: me.color, face: me.face }]
    setLobby(list)
    const room = hostRoom({
      onReady: (c) => { setCode(c); setNetMsg('Tell your friends this code!') },
      onMessage: (m) => {
        if (m.t === 'hello') setLobby(L => { if (L.some(p => p.id === m.from) || L.length >= 10) return L; const taken = L.map(p => p.color); const color = taken.includes(m.color) ? COLORS.map(c => c[1]).find(c => !taken.includes(c)) : m.color; const n = [...L, { id: m.from, name: String(m.name || 'Robot').slice(0, 12), color, face: m.face || 0 }]; room.send({ t: 'lobby', list: n }); return n })
        if (m.t === 'gone') setLobby(L => { const n = L.filter(p => p.id !== m.from); room.send({ t: 'lobby', list: n }); return n })
      },
      onError: () => setNetMsg('Could not make a room. Check your internet and try again.'),
    })
    net.current = room
  }
  const join = () => {
    unlockAudio(); setMode('guest'); setScreen('lobby'); setNetMsg('Joining...')
    const room = joinRoom(joinCode, {
      onOpen: (id) => { myId.current = id; setNetMsg('Joined! Waiting for the host to start.'); room.send({ t: 'hello', name: me.name, color: me.color, face: me.face }) },
      onMessage: (m) => { if (m.t === 'lobby') setLobby(m.list); if (m.t === 'start') setScreen('game') },
      onClose: () => setNetMsg('The host left the room.'),
      onError: () => setNetMsg('Could not find that room. Check the code!'),
    })
    net.current = room
  }
  useEffect(() => () => net.current?.close(), [])
  const startSolo = () => { unlockAudio(); myId.current = 'me'; setMode('solo'); setLobby([{ id: 'me', name: me.name, color: me.color, face: me.face }, ...makeBots(bots, [me.color])]); setScreen('game') }
  const startHost = () => { const L = lobby.length < 4 ? [...lobby, ...makeBots(4 - lobby.length + Math.max(0, bots - 4), lobby.map(p => p.color))].slice(0, 10) : lobby; setLobby(L); net.current.send({ t: 'start' }); setScreen('game') }

  return (
    <div className={styles.page}>
      {screen === 'title' && <Title me={me} updateMe={updateMe} bots={bots} setBots={setBots} onSolo={startSolo} onHost={host} joinCode={joinCode} setJoinCode={setJoinCode} onJoin={join} />}
      {screen === 'lobby' && (
        <div className={styles.panel}>
          <h2>{mode === 'host' ? 'Your room' : 'Joining a room'}</h2>
          {mode === 'host' && <p className={styles.code}>{code || '....'}</p>}
          <p>{netMsg}</p>
          <div className={styles.lobby}>{lobby.map(p => <span key={p.id} className={styles.chip}><i style={{ background: p.color }} />{p.name}{p.id === myId.current ? ' (you)' : ''}</span>)}</div>
          {mode === 'host' && <><p className={styles.small}>Bots fill the ship up to {Math.max(4, bots)} robots if there aren't enough people.</p><button className={styles.bigBtn} onClick={startHost}>Start the game!</button></>}
          <button className={styles.ghost} onClick={() => { net.current?.close(); net.current = null; setScreen('title') }}>Leave</button>
        </div>
      )}
      {screen === 'game' && <Game mode={mode} lobby={lobby} myId={myId.current} net={net.current} onWin={() => { updateMe({ wins: (me.wins || 0) + 1 }); earn('starship-glitch:win', 10) }} onLeave={() => { net.current?.close(); net.current = null; setScreen('title') }} />}
    </div>
  )
}

function Title({ me, updateMe, bots, setBots, onSolo, onHost, joinCode, setJoinCode, onJoin }) {
  const ref = useRef(null)
  useEffect(() => { const g = ref.current.getContext('2d'); let raf, t = 0; const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; g.clearRect(0, 0, 160, 160); drawRobot(g, { x: 80, y: 95, color: me.color, face: me.face, f: 1, moving: false }, t) }; loop(); return () => cancelAnimationFrame(raf) }, [me.color, me.face])
  return (
    <div className={styles.panel}>
      <h1 className={styles.logo}>STARSHIP GLITCH</h1>
      <p>Little robots fix a spaceship... but a sneaky Glitch is spreading! Every robot it infects joins the Glitch. Do your tasks, find the Glitch, and vote it off the ship!</p>
      <div className={styles.maker}>
        <canvas ref={ref} width="160" height="160" />
        <div>
          <label>Name <input value={me.name} maxLength={12} onChange={e => updateMe({ name: e.target.value })} /></label>
          <div className={styles.swatches}>{COLORS.map(([n, c]) => <button key={c} title={n} className={me.color === c ? styles.on : ''} style={{ background: c }} onClick={() => updateMe({ color: c })} />)}</div>
          <div className={styles.row}>{['Round eyes', 'Square eyes', 'Happy eyes'].map((n, k) => <button key={n} className={me.face === k ? styles.bigBtn : styles.ghost} onClick={() => updateMe({ face: k })}>{n}</button>)}</div>
        </div>
      </div>
      <div className={styles.modes}>
        <div><h3>Play with bots</h3><label>Robots on the ship: <b>{bots + 1}</b> <input type="range" min="3" max="9" value={bots} onChange={e => setBots(+e.target.value)} /></label><button className={styles.bigBtn} onClick={onSolo}>Play!</button></div>
        <div><h3>Play online</h3><button className={styles.bigBtn} onClick={onHost}>Host a room</button><div className={styles.row}><input placeholder="CODE" value={joinCode} maxLength={4} onChange={e => setJoinCode(e.target.value.toUpperCase())} style={{ width: 90 }} /><button className={styles.ghost} onClick={onJoin} disabled={joinCode.length !== 4}>Join</button></div></div>
      </div>
      <p className={styles.small}>Move: WASD or arrows · E: use / do a task · R: report a spark · Q: infect (Glitch) · V: vent (Glitch) · Wins: {me.wins || 0}</p>
      <Link to="/" className={styles.ghost}>Back to GameHub</Link>
    </div>
  )
}

function Game({ mode, lobby, myId, net, onWin, onLeave }) {
  const ref = useRef(null)
  const [view, setView] = useState(null)
  const [task, setTask] = useState(null)
  const [splash, setSplash] = useState(3)
  const [pickTarget, setPickTarget] = useState(null)
  const G = useRef(null), viewRef = useRef(null), keys = useRef({}), taskRef = useRef(null), inputs = useRef({}), wonRef = useRef(false)
  taskRef.current = task
  const isHost = mode !== 'guest'
  const doAct = (a, arg) => { if (isHost) act(G.current, myId, a, arg); else net.send({ t: 'act', a, arg }) }
  useEffect(() => {
    if (isHost) G.current = newGame(lobby)
    let raf, last = performance.now(), t = 0, sendT = 0, inT = 0
    const off = net?.listen((m) => {
      if (isHost) { if (m.t === 'in') inputs.current[m.from] = { dx: +m.dx || 0, dy: +m.dy || 0 }; if (m.t === 'act' && G.current) act(G.current, m.from, m.a, m.arg); if (m.t === 'gone' && G.current) { const p = byId(G.current, m.from); if (p) p.bot = true } }
      else if (m.t === 'view') { viewRef.current = m.v; setView(m.v) }
    })
    const kd = (e) => { keys.current[e.code] = true; if (taskRef.current) return; const v = viewRef.current; if (!v) return
      if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); doUse(v) }
      if (e.code === 'KeyR') doAct('report'); if (e.code === 'KeyQ') doAct('infect'); if (e.code === 'KeyV') doAct('vent') }
    const ku = (e) => { keys.current[e.code] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
      const K = keys.current, busy = !!taskRef.current
      const dx = busy ? 0 : (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), dy = busy ? 0 : (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0)
      if (isHost) {
        inputs.current[myId] = { dx, dy }
        step(G.current, dt, inputs.current)
        const v = viewFor(G.current, myId); viewRef.current = v
        sendT -= dt; if (sendT <= 0) { sendT = 1 / 12; setView(v); if (net) for (const p of G.current.players) if (!p.bot && p.id !== myId) net.send({ t: 'view', to: p.id, v: viewFor(G.current, p.id) }) }
      } else { inT -= dt; if (inT <= 0 && net) { inT = 1 / 15; net.send({ t: 'in', dx, dy }) } }
      draw(ref.current.getContext('2d'), viewRef.current, t, myId)
    }
    raf = requestAnimationFrame(loop)
    const sp = setInterval(() => setSplash(s => Math.max(0, s - 1)), 1000)
    return () => { cancelAnimationFrame(raf); clearInterval(sp); off?.(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // what "use" does right here: a task, a sabotage fix, or the emergency button
  function nearThings(v) {
    const m = v?.players.find(p => p.id === myId); if (!m || !v.mine) return {}
    const out = {}
    if (v.mine.role === 'crew' || v.mine.startRole === 'crew') for (const t of v.mine.tasks) if (!t.done) { const T = TASKS.find(T2 => T2.id === t.id); if (dist(T, m) < USE_RANGE) out.task = T }
    if (v.mine.role !== 'crew') delete out.task
    if (!m.ghost && v.sab.lights && dist(LIGHTS_PANEL, m) < USE_RANGE + 10) out.fix = 'Fix the lights'
    if (!m.ghost && v.sab.alarm && dist(REACTOR_PANEL, m) < USE_RANGE + 10) out.fix = 'Stop the alarm'
    if (!m.ghost && !v.mine.usedButton && dist(BUTTON, m) < USE_RANGE + 20 && !v.sab.alarm) out.button = true
    if (!m.ghost && v.sparks.some(S => dist(S, m) < REPORT_RANGE)) out.report = true
    if (v.mine.role === 'glitch' && !m.ghost) { out.vent = VENTS.find(V2 => dist(V2, m) < USE_RANGE); out.target = v.players.some(p => p.id !== myId && !p.ghost && !p.glitch && dist(p, m) < INFECT_RANGE) }
    return out
  }
  function doUse(v) {
    const n = nearThings(v)
    if (n.task) { setTask(n.task); return }
    if (n.fix) { doAct('fix'); sfx('click'); return }
    if (n.report) { doAct('report'); return }
    if (n.button) doAct('button')
  }
  // sounds and the win reward
  const lastSeq = useRef(0)
  useEffect(() => {
    if (!view) return
    for (const e of view.events) if (e.seq > lastSeq.current) { lastSeq.current = e.seq; if (e.kind === 'meeting') sfx('boom'); if (e.kind === 'sab') sfx('boom'); if (e.kind === 'fix') sfx('win') }
    if (view.phase === 'over' && !wonRef.current) { wonRef.current = true; const mine = view.mine; const won = mine && view.winner === mine.role; if (won) { sfx('win'); onWin() } }
  }, [view]) // eslint-disable-line react-hooks/exhaustive-deps
  const v = view, mine = v?.mine, n = v ? nearThings(v) : {}
  const meP = v?.players.find(p => p.id === myId)
  return (
    <div className={styles.gameWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} />
      {v && v.phase === 'play' && mine && (
        <div className={styles.hud}>
          <div className={styles.side}>
            <div className={styles.bar}><div style={{ width: `${v.bar * 100}%` }} /></div><small>Ship repairs</small>
            {mine.role === 'glitch' ? <div className={styles.roleG}><b>You are the GLITCH</b><small>Infect the crew without getting caught. Your team: {v.players.filter(p => p.glitch && p.id !== myId).map(p => p.name).join(', ') || 'just you'}.</small></div>
              : <div className={styles.tasks}><b>{mine.ghost ? 'You are a ghost: keep doing tasks!' : 'Your tasks'}</b>{mine.tasks.map(t => { const T = TASKS.find(T2 => T2.id === t.id); return <small key={t.id} className={t.done ? styles.done : ''}>{roomAt(T.x, T.y)?.name}: {TASK_NAMES[T.type]}</small> })}</div>}
          </div>
          <div className={styles.buttons}>
            {n.task && <button className={styles.bigBtn} onClick={() => setTask(n.task)}>USE (E)</button>}
            {n.fix && <button className={styles.bigBtn} onClick={() => doAct('fix')}>{n.fix} (E)</button>}
            {n.button && <button className={styles.redBtn} onClick={() => doAct('button')}>EMERGENCY (E)</button>}
            {n.report && <button className={styles.redBtn} onClick={() => doAct('report')}>REPORT (R)</button>}
            {mine.role === 'glitch' && !mine.ghost && <>
              <button className={styles.glitchBtn} disabled={mine.infectCd > 0 || !n.target} onClick={() => doAct('infect')}>INFECT (Q){mine.infectCd > 0 ? ` ${Math.ceil(mine.infectCd)}` : ''}</button>
              {(n.vent || mine.vent) && <button className={styles.glitchBtn} onClick={() => doAct('vent')}>{mine.vent ? 'LEAVE VENT (V)' : 'VENT (V)'}</button>}
              {mine.vent && VENTS.find(V2 => V2.id === mine.vent).to.map(id => <button key={id} className={styles.ghost} onClick={() => doAct('vent', id)}>To {roomAt(VENTS.find(V2 => V2.id === id).x, VENTS.find(V2 => V2.id === id).y)?.name || 'a hall'}</button>)}
              <button className={styles.glitchBtn} disabled={mine.disCd > 0} onClick={() => doAct('disguise')}>{mine.disT > 0 ? `DISGUISED ${Math.ceil(mine.disT)}` : `DISGUISE${mine.disCd > 0 ? ' ' + Math.ceil(mine.disCd) : ''}`}</button>
              <button className={styles.glitchBtn} disabled={v.sab.cd > 0 || v.sab.lights || v.sab.alarm} onClick={() => doAct('sabotage', 'lights')}>LIGHTS OUT{v.sab.cd > 0 ? ' ' + Math.ceil(v.sab.cd) : ''}</button>
              <button className={styles.glitchBtn} disabled={v.sab.cd > 0 || v.sab.lights || v.sab.alarm} onClick={() => doAct('sabotage', 'alarm')}>REACTOR ALARM</button>
            </>}
          </div>
          {v.sab.alarm > 0 && <div className={styles.alarm}>REACTOR ALARM! Fix it in the Reactor: {Math.ceil(v.sab.alarm)}</div>}
          {v.sab.lights && mine.role === 'crew' && <div className={styles.alarm}>The lights are out! Fix them in Electrical.</div>}
          {mine.justInfected > 0 && <div className={styles.infected}>YOU'VE BEEN GLITCHED!<small>You're on the Glitch team now. Infect the others, and don't get caught!</small></div>}
        </div>
      )}
      {splash > 0 && v && mine && v.phase === 'play' && <div className={mine.role === 'glitch' ? styles.splashG : styles.splash}>{mine.role === 'glitch' ? 'You are the GLITCH' : 'You are CREW'}<small>{mine.role === 'glitch' ? 'Secretly infect the other robots!' : 'Do your tasks and find the Glitch!'}</small></div>}
      {task && <div className={styles.overlay}><div className={styles.panel}><h3>{TASK_NAMES[task.type]}</h3><TaskGame type={task.type} onDone={() => { doAct('task', task.id); sfx('win'); setTask(null) }} /><button className={styles.ghost} onClick={() => setTask(null)}>Close</button></div></div>}
      {v && v.phase === 'meeting' && v.meeting && <Meeting v={v} myId={myId} doAct={doAct} pickTarget={pickTarget} setPickTarget={setPickTarget} />}
      {v && v.phase === 'eject' && v.eject && <div className={styles.overlay}><div className={styles.eject}>{v.eject.id ? <>{v.players.find(p => p.id === v.eject.id)?.name} was sent off the ship.<b className={v.eject.was ? styles.wasG : ''}>{v.eject.was ? 'They WERE a Glitch!' : 'They were NOT a Glitch...'}</b></> : <>Nobody was sent off the ship.</>}</div></div>}
      {v && v.phase === 'over' && <div className={styles.overlay}><div className={styles.panel}>
        <h2 className={v.winner === 'glitch' ? styles.wasG : ''}>{v.winner === 'glitch' ? 'THE GLITCH WINS!' : 'THE CREW WINS!'}</h2><p>{v.why}</p>
        <p>The Glitch team: {v.players.filter(p => p.glitch).map(p => p.name).join(', ')}</p>
        {mine && <p><b>{v.winner === mine.role ? 'You won!' : 'You lost this time.'}</b></p>}
        <button className={styles.bigBtn} onClick={onLeave}>Back to the menu</button>
      </div></div>}
      <button className={styles.leave} onClick={onLeave}>Leave</button>
      {meP && !meP.ghost && v?.phase === 'play' && <div className={styles.room}>{roomAt(meP.x, meP.y)?.name || 'Hallway'}</div>}
    </div>
  )
}

function Meeting({ v, myId, doAct, pickTarget, setPickTarget }) {
  const M = v.meeting, me = v.players.find(p => p.id === myId), canVote = !me?.ghost && !M.myVote && M.t <= MEETING_TIME - VOTE_AFTER
  const nameOf = (id) => v.players.find(p => p.id === id)?.name || '?'
  const box = useRef(null)
  useEffect(() => { if (box.current) box.current.scrollTop = 1e6 }, [M.chat.length])
  return (
    <div className={styles.overlay}><div className={styles.meeting}>
      <h2>{M.reason === 'button' ? 'EMERGENCY MEETING' : 'A GLITCH SPARK WAS FOUND!'}</h2>
      <p className={styles.small}>{nameOf(M.caller)} called it{M.room ? ` (in ${M.room})` : ''}. {M.t > MEETING_TIME - VOTE_AFTER ? `Talk first... voting starts in ${Math.ceil(M.t - (MEETING_TIME - VOTE_AFTER))}` : `Vote! ${Math.ceil(M.t)} seconds left`}</p>
      <div className={styles.meetGrid}>
        <div className={styles.votes}>{v.players.filter(p => !p.ghost).map(p => (
          <button key={p.id} className={`${styles.voteCard} ${pickTarget === p.id ? styles.picked : ''}`} onClick={() => setPickTarget(p.id)}>
            <i style={{ background: p.realColor }} /><span>{p.name}{p.id === myId && p.name !== 'You' ? ' (you)' : ''}{p.glitch && me && v.players.find(q => q.id === myId)?.glitch ? ' (Glitch)' : ''}</span>
            {M.voted.includes(p.id) && <em>voted</em>}
            {canVote && <b onClick={(e) => { e.stopPropagation(); doAct('vote', p.id) }}>VOTE</b>}
          </button>))}
          {canVote && <button className={styles.ghost} onClick={() => doAct('vote', 'skip')}>Skip vote</button>}
          {M.myVote && <p className={styles.small}>You voted for {M.myVote === 'skip' ? 'skip' : nameOf(M.myVote)}.</p>}
        </div>
        <div className={styles.chat}>
          <div ref={box} className={styles.chatLog}>{M.chat.map((c, k) => <p key={k}><b style={{ color: v.players.find(p => p.id === c.from)?.realColor }}>{nameOf(c.from)}:</b> {c.text}</p>)}</div>
          {!me?.ghost && <div className={styles.phrases}>{PHRASES.map(ph => <button key={ph} onClick={() => doAct('chat', ph.includes('them') || ph.includes('They') ? (pickTarget ? ph.replace(/them|They/, nameOf(pickTarget)) : ph) : ph)}>{ph.includes('them') || ph.includes('They') ? ph.replace(/them|They/, pickTarget ? nameOf(pickTarget) : '(pick)') : ph}</button>)}</div>}
          <small>Click a robot to pick who you mean, then a phrase.</small>
        </div>
      </div>
    </div></div>
  )
}

// ── drawing the game ──
function draw(g, v, t, myId) {
  g.fillStyle = '#0a0818'; g.fillRect(0, 0, W, H)
  if (!v) { label(g, 'Waiting for the host...', W / 2, H / 2, 28); return }
  const me = v.players.find(p => p.id === myId) || v.players[0]
  const cx = Math.max(0, Math.min(2600 - W, me.x - W / 2)), cy = Math.max(0, Math.min(1760 - H, me.y - H / 2))
  g.drawImage(shipCanvas(), cx, cy, W, H, 0, 0, W, H)
  g.save(); g.translate(-cx, -cy)
  const mine = v.mine, iAmGlitch = mine?.role === 'glitch'
  // my task spots glow
  if (mine && mine.role === 'crew') for (const tk of mine.tasks) if (!tk.done) { const T = TASKS.find(T2 => T2.id === tk.id); g.save(); g.globalAlpha = 0.5 + Math.sin(t * 5) * 0.3; g.strokeStyle = '#ffe03a'; g.lineWidth = 4; g.beginPath(); g.arc(T.x, T.y, 26, 0, Math.PI * 2); g.stroke(); g.restore(); label(g, '!', T.x, T.y - 34, 20, '#ffe03a') }
  if (v.sab.lights) { g.save(); g.globalAlpha = 0.6 + Math.sin(t * 6) * 0.3; label(g, 'FIX', LIGHTS_PANEL.x, LIGHTS_PANEL.y - 44, 18, '#ff5a5a'); g.restore() }
  if (v.sab.alarm) { g.save(); g.globalAlpha = 0.6 + Math.sin(t * 8) * 0.3; label(g, 'FIX', REACTOR_PANEL.x, REACTOR_PANEL.y - 40, 18, '#ff5a5a'); g.restore() }
  for (const S of v.sparks) drawSpark(g, S, t)
  const vis = me.ghost ? 2000 : iAmGlitch ? VISION_GLITCH : v.sab.lights ? VISION_DARK : VISION
  const sorted = [...v.players].sort((a, b) => a.y - b.y)
  for (const p of sorted) {
    if (p.vent === 'hidden') continue
    if (p.vent && p.id !== myId) continue
    if (p.ghost && !me.ghost && p.id !== myId) continue
    if (p.id !== myId && Math.hypot(p.x - me.x, p.y - me.y) > vis + 30) continue
    drawRobot(g, p, t + p.x * 0.01, { name: true, glitchMark: iAmGlitch && p.glitch })
  }
  if (me.vent) label(g, 'In a vent', me.x, me.y - 70, 16, '#e88aff')
  g.restore()
  if (!me.ghost) drawDark(g, W, H, me.x - cx, me.y - cy, vis)
  if (v.sab.alarm) { g.fillStyle = `rgba(255,0,0,${0.12 + Math.sin(t * 8) * 0.08})`; g.fillRect(0, 0, W, H) }
}
