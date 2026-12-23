// ── Bolt Buddies: an animal kid builds robot buddies, mixes monsters and
// explores a new random island every time ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './BoltBuddies.module.css'
import { startBolt, SAVE_KEY } from './engine.js'
import { KIDS, RES, BUILDINGS, BUILD_ORDER, PARTS, partOf, robotCost, robotStats, costText, canPay, ANIMALS, animal, monsterStats, monsterName, MONSTER_COST, VEHICLES, PIECES } from './data.js'
import { drawRobot, drawMonster } from './draw.js'
import { hostRoom, joinRoom } from './net.js'
import { earn } from '../../hub/coins.js'

const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) } catch { return null } }

export default function BoltBuddies() {
  const [screen, setScreen] = useState('title') // title | kids | lobby | play
  const [setup, setSetup] = useState({ role: 'solo', vs: 'coop', players: [{ kid: 'fox', name: 'Player 1' }, { kid: 'bunny', name: 'Player 2' }] })
  const [online, setOnline] = useState(null)
  const [save] = useState(loadSave)
  const [resume, setResume] = useState(false)
  const begin = (o) => { setOnline(o || null); setScreen('play') }
  return (
    <div className={styles.root}>
      {screen === 'title' && <Title save={save} onPlay={(role) => { setSetup(s => ({ ...s, role })); setResume(false); setScreen('kids') }} onContinue={() => { setResume(true); setSetup(s => ({ ...s, role: save.role === 'local2' ? 'local2' : 'solo' })); begin() }} onOnline={() => { setSetup(s => ({ ...s, role: 'host' })); setScreen('kids') }} />}
      {screen === 'kids' && <KidPick setup={setup} setSetup={setSetup} onBack={() => setScreen('title')} onGo={() => (setup.role === 'host' ? setScreen('lobby') : begin())} />}
      {screen === 'lobby' && <Lobby setup={setup} onStart={begin} onBack={() => setScreen('kids')} />}
      {screen === 'play' && <Play setup={setup} online={online} save={resume ? save : null} onQuit={() => { online?.net.close(); setScreen('title') }} />}
    </div>
  )
}

function Title({ save, onPlay, onContinue, onOnline }) {
  return (
    <div className={styles.menu}>
      <div className={styles.logo}>🤖 Bolt Buddies 🦊</div>
      <p className={styles.tag}>You're an animal kid on a brand-new island. Build robot buddies, mix animals into monsters, build your own town, find the 5 rocket pieces… and blast off to the next island!</p>
      {save && <button className={styles.big} onClick={onContinue}>▶ Keep playing (World {save.worldNo}{save.role === 'local2' ? ', 2 players' : ''})</button>}
      <button className={styles.big} onClick={() => onPlay('solo')}>🦊 New game: 1 player</button>
      <button className={styles.big} onClick={() => onPlay('local2')}>👫 New game: 2 players (same computer)</button>
      <button className={styles.big} onClick={onOnline}>🌐 Online with a friend</button>
      <div className={styles.how}>
        <b>How to play</b>
        <span>🌳 Chop trees, mine rocks and dig through scrap to get stuff</span>
        <span>🏠 Press <kbd>B</kbd> to build: a Workbench, Monster Lab, Garage, your Rocket Pad and a whole town</span>
        <span>🤖 Build robot buddies at the Workbench. They follow you, fight bad robots and collect stuff</span>
        <span>📡 Walk up to animals and scan them, then mix their parts into monsters at the Monster Lab</span>
        <span>🚀 Find the 5 rocket pieces: in a cave, on an island, in a vault, in the robot fortress, and with the Junk King</span>
      </div>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function KidPick({ setup, setSetup, onBack, onGo }) {
  const two = setup.role === 'local2'
  const setP = (k, v) => setSetup(s => ({ ...s, players: s.players.map((p, i) => (i === k ? { ...p, ...v } : p)) }))
  return (
    <div className={styles.menu}>
      <h2>Who are you?</h2>
      <div className={styles.pickRow}>
        {(two ? [0, 1] : [0]).map(k => (
          <div key={k} className={styles.pickCol}>
            {two && <h3 style={{ color: k ? '#29c4ff' : '#ffd23f' }}>Player {k + 1} {k ? '(arrow keys)' : '(WASD)'}</h3>}
            <input className={styles.nameIn} value={setup.players[k].name} maxLength={14} onChange={e => setP(k, { name: e.target.value })} />
            <div className={styles.kids}>{KIDS.map(c => <button key={c.id} className={`${styles.kid} ${setup.players[k].kid === c.id ? styles.kidOn : ''}`} style={{ '--c': c.shirt }} onClick={() => setP(k, { kid: c.id })}><span>{c.emoji}</span>{c.name}</button>)}</div>
          </div>
        ))}
      </div>
      {(two || setup.role === 'host') && (
        <div className={styles.modeRow}>
          <button className={`${styles.modeBtn} ${setup.vs === 'coop' ? styles.kidOn : ''}`} onClick={() => setSetup(s => ({ ...s, vs: 'coop' }))}><b>🤝 Team up</b><small>Share everything and build one town together</small></button>
          <button className={`${styles.modeBtn} ${setup.vs === 'versus' ? styles.kidOn : ''}`} onClick={() => setSetup(s => ({ ...s, vs: 'versus' }))}><b>🏁 Race</b><small>Each builds your own town. First rocket to blast off wins!</small></button>
        </div>
      )}
      <div className={styles.row}>
        <button className={styles.ghost} onClick={onBack}>← Back</button>
        <button className={styles.big} onClick={onGo}>{setup.role === 'host' ? 'Next: online room →' : '🏝️ Go to the island!'}</button>
      </div>
    </div>
  )
}

function Lobby({ setup, onStart, onBack }) {
  const [net, setNet] = useState(null), [code, setCode] = useState(''), [status, setStatus] = useState(''), [roster, setRoster] = useState([]), [isHost, setIsHost] = useState(false)
  const ref = useRef(null), rosterRef = useRef([]), started = useRef(false)
  const me = setup.players[0]
  useEffect(() => () => { if (!started.current) ref.current?.close() }, [])
  function host() {
    setIsHost(true); setStatus('Opening a room…')
    const n = hostRoom({
      onReady: c => { setCode(c); setStatus('Room open! Tell your friend the code.'); rosterRef.current = [{ id: 'host', ...me }]; setRoster(rosterRef.current) },
      onLeave: id => { rosterRef.current = rosterRef.current.filter(p => p.id !== id); setRoster([...rosterRef.current]) },
      onMessage: m => { if (m.t === 'hello' && rosterRef.current.length < 2) { rosterRef.current = [...rosterRef.current.filter(p => p.id !== m.from), { id: m.from, kid: m.kid, name: m.name }]; setRoster([...rosterRef.current]); n.send({ t: 'lobby', roster: rosterRef.current, vs: setup.vs }) } },
      onError: e => setStatus('Could not open a room: ' + (e?.type || 'network error')),
    })
    ref.current = n; setNet(n)
  }
  function join() {
    if (code.length < 4) return
    setIsHost(false); setStatus('Joining…')
    const n = joinRoom(code, {
      onOpen: () => { setStatus('Joined! Waiting for the host to start…'); n.send({ t: 'hello', kid: me.kid, name: me.name }) },
      onMessage: m => {
        if (m.t === 'lobby') setRoster(m.roster)
        if (m.t === 'go') { started.current = true; onStart({ net: n, role: 'guest', me: m.me, players: m.players, vs: m.vs }) }
      },
      onClose: () => setStatus('The host closed the room.'),
      onError: e => setStatus('Could not join: ' + (e?.type === 'peer-unavailable' ? 'no room with that code' : e?.type || 'network error')),
    })
    ref.current = n; setNet(n)
  }
  function start() {
    const players = rosterRef.current.map(p => ({ kid: p.kid, name: p.name }))
    const rost = rosterRef.current.map((p, k) => ({ id: p.id, idx: k }))
    const seed = Math.floor(Math.random() * 1e9)
    for (const r of rost) if (r.id !== 'host') net.send({ t: 'go', to: r.id, me: r.idx, players, vs: setup.vs })
    started.current = true
    onStart({ net, role: 'host', roster: rost, players, vs: setup.vs, seed })
  }
  return (
    <div className={styles.menu}>
      <h2>🌐 Online</h2>
      <p className={styles.tag}>One of you hosts, the other types the room code. You'll both be on the same island!</p>
      {!net && <div className={styles.row}><button className={styles.big} onClick={host}>Host a room</button><input className={styles.codeIn} placeholder="CODE" maxLength={4} value={code} onChange={e => setCode(e.target.value.toUpperCase())} /><button className={styles.big} onClick={join}>Join</button></div>}
      {status && <div className={styles.status}>{status}</div>}
      {isHost && code && <div className={styles.bigCode}>{code}</div>}
      {roster.length > 0 && <div className={styles.roster}>{roster.map(p => <div key={p.id}>{KIDS.find(k => k.id === p.kid)?.emoji} <b>{p.name}</b>{p.id === 'host' ? ' (host)' : ''}</div>)}</div>}
      {isHost && net && <button className={styles.big} disabled={roster.length < 2} onClick={start}>{roster.length < 2 ? 'Waiting for your friend…' : `Start! (${setup.vs === 'coop' ? 'Team up' : 'Race'})`}</button>}
      <button className={styles.ghost} onClick={() => { ref.current?.close(); onBack() }}>← Back</button>
    </div>
  )
}

// ── the game screen ──
function Play({ setup, online, save, onQuit }) {
  const holder = useRef(null), game = useRef(null), minis = [useRef(null), useRef(null)], bigMap = useRef(null)
  const [hud, setHud] = useState(null), [msgs, setMsgs] = useState([]), [panel, setPanel] = useState(null), [paused, setPaused] = useState(false), [map, setMap] = useState(false), [win, setWin] = useState(null)
  const panelRef = useRef(null); panelRef.current = panel
  const mapRef = useRef(false); mapRef.current = map
  useEffect(() => {
    const role = online ? online.role : setup.role
    const settings = online
      ? { role, net: online.net, me: online.me ?? 0, roster: online.roster, players: online.players, vs: online.vs, seed: online.seed }
      : { role, players: role === 'local2' ? setup.players : [setup.players[0]], vs: role === 'local2' ? setup.vs : 'coop', seed: Math.floor(Math.random() * 1e9), save }
    const g = startBolt(holder.current, settings, {
      onHud: h => setHud(h),
      onMsg: m => { const id = Math.random(); setMsgs(ms => [...ms.slice(-4), { ...m, id }]); setTimeout(() => setMsgs(ms => ms.filter(q => q.id !== id)), 5200) },
      onPanel: p => setPanel(p),
      onPause: () => { if (panelRef.current) closePanel(); else if (mapRef.current) setMap(false); else setPaused(v => !v) },
      onMap: () => setMap(v => !v),
      onWin: w => setWin(w),
      onWorld: w => { if (w.worldNo > 1) earn(`bolt-world-${w.worldNo}`, 40) },
      minimap: () => minis.map(r => r.current),
      bigmap: () => (mapRef.current ? bigMap.current : null),
    })
    game.current = g
    earn('bolt-first-play', 15)
    return () => g.destroy()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { game.current?.pause(paused || !!win) }, [paused, win])
  function closePanel() { const p = panelRef.current; if (p) game.current?.closePanel(p.player); setPanel(null) }
  const act = (c, extra) => { const err = game.current?.act(panel?.player ?? 0, c, extra); if (err) setMsgs(ms => [...ms.slice(-4), { text: err, color: '#ff8a8a', id: Math.random() }]); return err }
  const ph = panel && hud?.players.find(p => p.k === panel.player)
  return (
    <div className={styles.play}>
      <div ref={holder} className={styles.canvas} />
      {hud && hud.players.map((p, li) => <PlayerHud key={p.k} p={p} split={hud.split} side={li} miniRef={minis[li]} worldNo={hud.worldNo} />)}
      {hud?.boss && <div className={styles.bossBar}><b>👑 THE JUNK KING</b><div><span style={{ width: `${hud.boss.hp / hud.boss.maxHp * 100}%` }} /></div></div>}
      <div className={styles.msgs}>{msgs.map(m => <div key={m.id} style={{ color: m.color }}>{m.text}</div>)}</div>
      <button className={styles.pauseBtn} onClick={() => setPaused(true)}>❚❚</button>
      {panel && ph && (
        <div className={styles.overlay} onPointerDown={e => { if (e.target === e.currentTarget) closePanel() }}>
          <div className={styles.panel}>
            <button className={styles.x} onClick={closePanel}>✕</button>
            {panel.panel === 'workbench' && <Workbench p={ph} act={act} />}
            {panel.panel === 'lab' && <Lab p={ph} act={act} />}
            {panel.panel === 'garage' && <Garage p={ph} act={act} />}
            {panel.panel === 'pad' && <Pad p={ph} act={act} onDone={closePanel} />}
            <Inv inv={ph.inv} />
          </div>
        </div>
      )}
      {map && hud && (
        <div className={styles.overlay} onPointerDown={() => setMap(false)}>
          <div className={styles.mapWrap}>
            <canvas ref={bigMap} width={640} height={640} className={styles.bigMap} />
            <div className={styles.mapSide}>
              <h3>🚀 Rocket pieces</h3>
              {PIECES.map(pc => { const got = hud.players[0].pieces.includes(pc.id); return <div key={pc.id} className={got ? styles.got : ''}>{got ? '✅' : pc.icon} <b>{pc.name}</b>{!got && <small>{pc.hint}</small>}</div> })}
              <p><small>🕳️ caves · 🏝️ island · 🏛️ vault · 🏰 fortress · 👑 Junk King · yellow = your buildings. Explore to uncover the map!</small></p>
            </div>
          </div>
        </div>
      )}
      {paused && (
        <div className={styles.overlay}>
          <div className={styles.panel}>
            <h2>Paused</h2>
            <button className={styles.big} onClick={() => setPaused(false)}>▶ Keep playing</button>
            <Controls split={hud?.split} />
            <button className={styles.ghost} onClick={() => { game.current?.save(); onQuit() }}>💾 Save and quit</button>
          </div>
        </div>
      )}
      {win && (
        <div className={styles.overlay}>
          <div className={styles.panel}>
            <h2>🚀 {win.name} blasted off first!</h2>
            <p>{win.name} wins the race! Great building, both of you.</p>
            <button className={styles.big} onClick={onQuit}>Back to the menu</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Controls({ split }) {
  return (
    <div className={styles.controls}>
      {split ? <>
        <span><b style={{ color: '#ffd23f' }}>Player 1:</b> <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move · <kbd>Space</kbd> use/hit · <kbd>F</kbd> vehicle · <kbd>B</kbd> build · <kbd>Q</kbd>/<kbd>E</kbd> pick building</span>
        <span><b style={{ color: '#29c4ff' }}>Player 2:</b> arrows move · <kbd>Enter</kbd> use/hit · <kbd>Right Shift</kbd> vehicle · <kbd>/</kbd> build · <kbd>,</kbd>/<kbd>.</kbd> pick building</span>
      </> : <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows move · <kbd>Space</kbd> use / hit · <kbd>F</kbd> hop in a vehicle · <kbd>B</kbd> build mode · <kbd>Q</kbd>/<kbd>E</kbd> pick what to build</span>}
      <span><kbd>M</kbd> map · <kbd>Esc</kbd> pause · 🎮 gamepads: A use, X vehicle, Y build, LB/RB pick</span>
    </div>
  )
}

function Inv({ inv }) { return <div className={styles.inv}>{Object.entries(RES).map(([k, r]) => <span key={k} title={r.name}>{r.icon} <b>{inv[k] || 0}</b></span>)}</div> }

function PlayerHud({ p, split, side, miniRef, worldNo }) {
  const cls = split ? (side ? styles.hudRight : styles.hudLeft) : styles.hudFull
  const sel = BUILD_ORDER[p.buildSel], B = BUILDINGS[sel]
  let prompt = p.prompt
  const useKey = split ? (p.k ? 'Enter' : 'Space') : 'Space', vehKey = split ? (p.k ? 'R-Shift' : 'F') : 'F'
  if (prompt?.startsWith('veh:')) prompt = `${vehKey}: drive the ${prompt.slice(4)}`
  else if (prompt === 'Vehicle key: hop out') prompt = `${vehKey}: hop out`
  else if (prompt && prompt !== 'Building') prompt = `${useKey}: ${prompt}`
  return (
    <div className={cls}>
      <div className={styles.topLeft}>
        <div className={styles.hearts}>{p.ko ? '💫 Knocked out…' : Array.from({ length: p.maxHp }, (_, i) => <span key={i}>{i < p.hp ? '❤️' : '🖤'}</span>)}</div>
        <Inv inv={p.inv} />
        <div className={styles.pieces}>🚀 {PIECES.map(pc => <span key={pc.id} className={p.pieces.includes(pc.id) ? styles.pieceGot : styles.pieceNo} title={pc.name}>{pc.icon}</span>)} <small>{p.pieces.length}/5</small></div>
        <div className={styles.buddies}>{p.robots.map(r => <span key={r.id} title="robot buddy">🤖</span>)}{p.monsters.map(m => <span key={m.id} title={m.name}>{animal(m.parts.head).emoji}</span>)}{p.golden.length > 0 && <span title="golden parts">✨{p.golden.length}</span>}</div>
        {p.place && <div className={styles.place}>{p.place === 'Cave' ? '🕳️ In a cave' : '🌀 Secret Treasure Room'}</div>}
      </div>
      <div className={styles.world}>World {worldNo}</div>
      <canvas ref={miniRef} className={styles.mini} width={150} height={150} />
      {prompt && !p.build && <div className={styles.prompt}>{prompt}</div>}
      {p.build && (
        <div className={styles.buildBar}>
          <div className={styles.buildTitle}>🔨 BUILD MODE · {split ? (p.k ? ', / .' : 'Q / E') : 'Q / E'} to pick · {useKey} to build · {split ? (p.k ? '/' : 'B') : 'B'} to stop</div>
          <div className={styles.buildItems}>{BUILD_ORDER.map((id, k) => { const b = BUILDINGS[id], ok = canPay(p.inv, b.cost); return <div key={id} className={`${styles.bItem} ${k === p.buildSel ? styles.bSel : ''} ${ok ? '' : styles.bNo}`}><span>{b.icon}</span><small>{costText(b.cost)}</small></div> })}</div>
          <div className={styles.buildInfo}><b>{B.icon} {B.name}</b> · {B.desc} · {costText(B.cost)} {p.ghostOk === false && <span className={styles.bad}>(can't build there)</span>}</div>
        </div>
      )}
    </div>
  )
}

// ── Workbench: build a robot buddy ──
function RobotPreview({ parts, size = 160 }) {
  const ref = useRef(null)
  useEffect(() => {
    let raf
    const draw = (t) => { const c = ref.current; if (!c) return; const g = c.getContext('2d'); g.clearRect(0, 0, size, size); drawRobot(g, { parts, moving: 1, id: 1, hp: 1, maxHp: 1, dir: 0.4 }, size / 2, size * 0.62, size / 48, t / 1000); raf = requestAnimationFrame(draw) }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [parts, size])
  return <canvas ref={ref} width={size} height={size} className={styles.preview} />
}
function Workbench({ p, act }) {
  const [parts, setParts] = useState({ head: 'basic', body: 'box', legs: 'wheels', arm: 'claw' })
  const cost = robotCost(parts), s = robotStats(parts)
  const SLOT = { head: '🗣️ Head', body: '📦 Body', legs: '🦿 Legs', arm: '🦾 Arm' }
  const skills = [s.gather && '🪓 collects stuff', s.shoot && '🔫 shoots bad guys', s.melee && '🔨 bonks bad guys', s.scan && '📡 finds secrets', s.dig && '⛏️ digs up treasure', s.fly && '🚀 flies over water', s.carry > 1 && '🎒 carries double'].filter(Boolean)
  return (
    <>
      <h2>🛠️ Robot Workbench</h2>
      <div className={styles.builder}>
        <div>
          {Object.keys(SLOT).map(slot => (
            <div key={slot} className={styles.slot}>
              <b>{SLOT[slot]}</b>
              <div className={styles.opts}>{PARTS[slot].map(pt => { const locked = pt.golden && !p.golden.includes(slot); return <button key={pt.id} disabled={locked} className={`${styles.opt} ${parts[slot] === pt.id ? styles.optOn : ''} ${pt.golden ? styles.goldOpt : ''}`} onClick={() => setParts(q => ({ ...q, [slot]: pt.id }))} title={pt.desc}>{locked ? '🔒 ???' : pt.name}<small>{pt.golden ? (locked ? 'find it!' : '✨ free') : costText(pt.cost)}</small></button> })}</div>
              <small className={styles.desc}>{partOf(slot, parts[slot]).desc}</small>
            </div>
          ))}
        </div>
        <div className={styles.previewCol}>
          <RobotPreview parts={parts} />
          <div>❤️ {s.hp} health · {s.speed > 1.1 ? '💨 fast' : s.speed < 0.9 ? '🐢 slow' : '🚶 normal speed'}</div>
          <div className={styles.skills}>{skills.length ? skills.map(k => <span key={k}>{k}</span>) : <span>🙂 just follows you around</span>}</div>
          <div>Cost: <b>{costText(cost) || 'free!'}</b></div>
          <button className={styles.big} disabled={!canPay(p.inv, cost) || p.robots.length >= 3} onClick={() => act('craft', { parts })}>{p.robots.length >= 3 ? 'You have 3 robots (max)' : '🔧 Build this robot!'}</button>
        </div>
      </div>
      {p.robots.length > 0 && <div className={styles.have}><b>Your robots:</b> {p.robots.map(r => <span key={r.id} className={styles.haveItem}><RobotPreview parts={r.parts} size={56} /><button className={styles.ghost} onClick={() => act('scrap', { id: r.id })}>Recycle</button></span>)}</div>}
    </>
  )
}

// ── Monster Lab: mix animal parts ──
function MonsterPreview({ parts, size = 160 }) {
  const ref = useRef(null)
  useEffect(() => {
    let raf
    const draw = (t) => { const c = ref.current; if (!c) return; const g = c.getContext('2d'); g.clearRect(0, 0, size, size); drawMonster(g, { parts, moving: 1, id: 2, hp: 1, maxHp: 1, dir: 0 }, size / 2, size * 0.62, size / 52, t / 1000); raf = requestAnimationFrame(draw) }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [parts, size])
  return <canvas ref={ref} width={size} height={size} className={styles.preview} />
}
function Lab({ p, act }) {
  const have = ANIMALS.filter(a => p.scanned.includes(a.id))
  const first = have[0]?.id
  const [parts, setParts] = useState({ head: first, body: first, legs: first })
  if (!have.length) return <><h2>🧪 Monster Lab</h2><p className={styles.big2}>📡 You haven't scanned any animals yet! Walk up to an animal and press Space to scan it. Then come back and mix its parts into a monster.</p></>
  const ok = parts.head && parts.body && parts.legs
  const st = ok ? monsterStats(parts) : null
  const SLOT = { head: '🗣️ Head (its attack)', body: '💪 Body (its health)', legs: '🦵 Legs (its speed)' }
  return (
    <>
      <h2>🧪 Monster Lab</h2>
      <div className={styles.builder}>
        <div>
          {Object.keys(SLOT).map(slot => (
            <div key={slot} className={styles.slot}>
              <b>{SLOT[slot]}</b>
              <div className={styles.opts}>{ANIMALS.map(a => { const got = p.scanned.includes(a.id); return <button key={a.id} disabled={!got} className={`${styles.animalOpt} ${parts[slot] === a.id ? styles.optOn : ''} ${a.secret ? styles.goldOpt : ''}`} onClick={() => setParts(q => ({ ...q, [slot]: a.id }))} title={got ? a.name : 'not scanned yet'}>{got ? a.emoji : a.secret ? '🌟' : '❓'}</button> })}</div>
              {parts[slot] && <small className={styles.desc}>{slot === 'head' ? `${animal(parts[slot]).head.name} (${animal(parts[slot]).head.dmg} damage${animal(parts[slot]).head.range ? ', shoots' : ''})` : slot === 'body' ? `${animal(parts[slot]).body} health` : `${animal(parts[slot]).legs.speed > 1.2 ? 'fast' : animal(parts[slot]).legs.speed < 0.9 ? 'slow' : 'normal'}${animal(parts[slot]).legs.swim ? ', swims' : ''}${animal(parts[slot]).legs.fly ? ', flies' : ''}`}</small>}
            </div>
          ))}
          <p><small>Scanned {have.length}/{ANIMALS.length} animals. 🌟 = secret animals hiding somewhere special!</small></p>
        </div>
        {ok && <div className={styles.previewCol}>
          <MonsterPreview parts={parts} />
          <div className={styles.monName}>“{monsterName(parts)}”</div>
          <div>❤️ {st.hp} · ⚔️ {st.attack} · {st.speed > 1.2 ? '💨 fast' : st.speed < 0.9 ? '🐢 slow' : '🚶 normal'}{st.swim ? ' · 🌊 swims' : ''}{st.fly ? ' · 🪽 flies' : ''}</div>
          <div>Cost: <b>{costText(MONSTER_COST)}</b></div>
          <button className={styles.big} disabled={!canPay(p.inv, MONSTER_COST) || p.monsters.length >= 2} onClick={() => act('mix', { parts })}>{p.monsters.length >= 2 ? 'You have 2 monsters (max)' : '⚡ MIX IT!'}</button>
        </div>}
      </div>
      {p.monsters.length > 0 && <div className={styles.have}><b>Your monsters:</b> {p.monsters.map(m => <span key={m.id} className={styles.haveItem}><MonsterPreview parts={m.parts} size={56} /><small>{m.name}</small><button className={styles.ghost} onClick={() => act('free', { id: m.id })}>Set free</button></span>)}</div>}
    </>
  )
}

function Garage({ p, act }) {
  return (
    <>
      <h2>🚗 Garage</h2>
      <div className={styles.vehicles}>
        {Object.entries(VEHICLES).map(([id, v]) => (
          <div key={id} className={styles.vehicle}>
            <span className={styles.vIcon}>{v.icon}</span><b>{v.name}</b><small>{v.desc}</small><div>{costText(v.cost)}</div>
            <button className={styles.big} disabled={!canPay(p.inv, v.cost)} onClick={() => act('vehicle', { type: id })}>Build it!</button>
            {p.vehicles.filter(t => t === id).length > 0 && <small>You have {p.vehicles.filter(t => t === id).length}</small>}
          </div>
        ))}
      </div>
      <p><small>Walk up to a vehicle and press {'F'} to hop in. Boats appear at the nearest water.</small></p>
    </>
  )
}

function Pad({ p, act, onDone }) {
  const all = p.pieces.length >= 5
  return (
    <>
      <h2>🚀 Rocket Pad</h2>
      <div className={styles.rocketList}>{PIECES.map(pc => { const got = p.pieces.includes(pc.id); return <div key={pc.id} className={got ? styles.got : ''}><span className={styles.vIcon}>{got ? '✅' : pc.icon}</span><b>{pc.name}</b>{!got && <small>{pc.hint}</small>}</div> })}</div>
      <button className={styles.big} disabled={!all} onClick={() => { if (!act('rocket')) onDone() }}>{all ? '🚀 BUILD THE ROCKET AND BLAST OFF!' : `Find all 5 pieces (${p.pieces.length}/5)`}</button>
      <p><small>Blasting off takes you to a brand-new island, World 2, 3, 4… Your robots, monsters, golden parts and scanned animals come with you!</small></p>
    </>
  )
}
