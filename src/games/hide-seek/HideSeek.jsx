// ── Hide & Seek Monsters ──
// Cute monsters hide (turn into furniture! hide in closets! go invisible!
// leave decoys!) and the seeker hunts with a flashlight, a radar, a squeaky
// bonk hammer and a little bat. Found monsters go to jail… unless a friend
// pulls the lever! First person, vs the computer, 2 players or online.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './HideSeek.module.css'
import { MAPS } from './maps.js'
import { MONSTERS, SEEKERS, HATS, monsterDef, seekerDef } from './sim.js'
import { startGame } from './game.js'
import { hostRoom, joinRoom } from './net.js'
import { setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

const SAVE = 'hide-seek-v1'
const blank = () => ({ coins: 0, owned: ['slimo', 'fuzz', 'blinky'], hats: ['none'], wins: 0 })
const load = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(pkey(SAVE))) } } catch { return blank() } }
const store = (s) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(s)) } catch { /* no storage */ } }
const fmt = (t) => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const owns = (sv, id) => UNLOCK_ALL || sv.owned.includes(id)

function cpuHiders(n, avoid) {
  const pool = MONSTERS.map(m => m.id).filter(id => !avoid.includes(id))
  return Array.from({ length: n }, (_, i) => ({ id: 'cpu' + i, name: monsterDef(pool[i % pool.length]).name, role: 'hider', monster: pool[i % pool.length], hat: pick(HATS).id }))
}
function makeSetup(o) {
  const players = []
  for (const h of o.humans) players.push({ id: h.id, name: h.name, role: h.role, monster: h.monster, seeker: h.seeker, hat: h.hat, human: true })
  if (!players.some(p => p.role === 'seeker')) players.push({ id: 'cpuS', name: seekerDef(o.cpuSeeker).name, role: 'seeker', seeker: o.cpuSeeker })
  const hiders = players.filter(p => p.role === 'hider').length
  players.push(...cpuHiders(Math.max(0, 4 - hiders), players.map(p => p.monster)))
  return { map: o.map, seed: Math.floor(Math.random() * 1e6), diff: o.diff, players }
}

export default function HideSeek() {
  const [save, setSave] = useState(load)
  const [screen, setScreen] = useState('title')
  const [mode, setMode] = useState('solo')
  const [p1, setP1] = useState({ name: 'Player 1', role: 'hider', monster: 'slimo', seeker: 'grumble', hat: 'none' })
  const [p2, setP2] = useState({ name: 'Player 2', role: 'seeker', monster: 'fuzz', seeker: 'grumble', hat: 'none' })
  const [map, setMap] = useState('house')
  const [cpuSeeker, setCpuSeeker] = useState('grumble')
  const [diff, setDiff] = useState(0.6)
  const [game, setGame] = useState(null)
  const [muted, setMute] = useState(isMuted())
  const netRef = useRef(null)
  const update = (f) => setSave(s => { const n = f(s); store(n); return n })
  const go = () => {
    const humans = mode === 'local2' ? [{ id: 'p1', ...p1 }, { id: 'p2', ...p2 }] : [{ id: 'me', ...p1 }]
    if (mode === 'local2' && p1.role === 'seeker' && p2.role === 'seeker') humans[1].role = 'hider'
    setGame({ mode, setup: makeSetup({ humans, map, cpuSeeker, diff }), humans: humans.map(h => h.id), n: Math.random() })
    setScreen('play')
  }
  const quit = () => { netRef.current?.close(); netRef.current = null; setGame(null); setScreen('title') }
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {screen === 'title' && <Title save={save} onMode={(m) => { setMode(m); setScreen(m === 'online' ? 'online' : 'setup') }} onShop={() => setScreen('shop')} />}
      {screen === 'shop' && <Shop save={save} update={update} onBack={() => setScreen('title')} />}
      {screen === 'setup' && (
        <div className={styles.menu}>
          <h2 className={styles.h2}>{mode === 'local2' ? '👫 2 Players' : '🎮 Vs the computer'}</h2>
          <div className={styles.cols}>
            <PlayerPick p={p1} set={setP1} save={save} label={mode === 'local2' ? 'Player 1 (WASD · E · Q · G · R · T · Space)' : null} />
            {mode === 'local2' && <PlayerPick p={p2} set={setP2} save={save} label="Player 2 (Arrows · Enter · R-Shift · / · . · , · ')" />}
          </div>
          <MapPick map={map} setMap={setMap} />
          {(p1.role === 'hider' && (mode !== 'local2' || p2.role === 'hider')) && (
            <>
              <h3>Who's seeking?</h3>
              <div className={styles.grid}>{SEEKERS.map(k => <button key={k.id} className={`${styles.card} ${cpuSeeker === k.id ? styles.on : ''}`} onClick={() => setCpuSeeker(k.id)}><span>{k.emoji}</span><b>{k.name}</b><small>{k.boss ? 'BOSS' : 'Normal'}</small></button>)}</div>
              <div className={styles.row}>{[['😊 Easy', 0.3], ['😎 Normal', 0.6], ['🔥 Hard', 0.9]].map(([l, d]) => <button key={l} className={`${styles.chip} ${diff === d ? styles.on : ''}`} onClick={() => setDiff(d)}>{l}</button>)}</div>
            </>
          )}
          <div className={styles.row}>
            <button className={styles.ghost} onClick={() => setScreen('title')}>← Back</button>
            <button className={styles.big} onClick={go}>👀 Start!</button>
          </div>
        </div>
      )}
      {screen === 'online' && <Online p={p1} setP={setP1} save={save} map={map} setMap={setMap} netRef={netRef} onBack={quit} onStart={(g) => { setGame(g); setScreen('play') }} />}
      {screen === 'play' && game && (
        <Play key={game.n} game={game} onQuit={quit} onAgain={() => setGame(g => (g.mode === 'host' || g.mode === 'guest' ? g : { ...g, setup: { ...g.setup, seed: Math.floor(Math.random() * 1e6) }, n: Math.random() }))}
          onCoins={(c, won) => { update(s => ({ ...s, coins: s.coins + c, wins: s.wins + (won ? 1 : 0) })); if (won) earn('hideseek-first-win', 20) }} />
      )}
    </div>
  )
}

function Title({ save, onMode, onShop }) {
  return (
    <div className={styles.menu}>
      <div className={styles.eyes}>👀</div>
      <div className={styles.logo}>HIDE &amp; SEEK<br /><span>MONSTERS</span></div>
      <p className={styles.tag}>Cute monsters hide. Turn into a lamp! Squeeze into a closet! Go invisible! Leave a fake copy of yourself! The seeker hunts with a flashlight, a beeping radar, a squeaky bonk hammer and a little bat. Found monsters go to jail… unless a friend pulls the lever!</p>
      <div className={styles.btnCol}>
        <button className={styles.big} onClick={() => onMode('solo')}>🎮 Play vs the computer</button>
        <button className={styles.big} onClick={() => onMode('local2')}>👫 2 Players (split screen)</button>
        <button className={styles.big} onClick={() => onMode('online')}>🌐 Online with friends</button>
        <button className={styles.big} onClick={onShop}>🛍️ Monster Shop <small>🪙 {save.coins}</small></button>
      </div>
      <div className={styles.how}>
        <b>Hiders</b>
        <span><kbd>E</kbd> / click: turn into the furniture you look at, or hide in a closet, bed, box… · <kbd>Q</kbd> invisible · <kbd>R</kbd> decoy · <kbd>T</kbd> silly taunt (bonus points!) · <kbd>G</kbd> monster power · <kbd>V</kbd> see yourself</span>
        <b>Seeker</b>
        <span>Click / <kbd>E</kbd>: BONK! (bonk furniture: if it squeaks, it's a monster) · the radar beeps faster when you're close · <kbd>G</kbd> / right-click: power</span>
        <span>🕐 The last 30 seconds get CHAOTIC: lights flicker, and furniture wiggles…</span>
      </div>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function PlayerPick({ p, set, save, label, noSeeker }) {
  const upd = (k) => (v) => set(o => ({ ...o, [k]: v }))
  return (
    <div className={styles.col}>
      {label && <h3>{label}</h3>}
      <input className={styles.nameIn} value={p.name} maxLength={12} onChange={e => upd('name')(e.target.value)} />
      {!noSeeker && (
        <div className={styles.row}>
          <button className={`${styles.chip} ${p.role === 'hider' ? styles.on : ''}`} onClick={() => upd('role')('hider')}>🙈 Hider</button>
          <button className={`${styles.chip} ${p.role === 'seeker' ? styles.on : ''}`} onClick={() => upd('role')('seeker')}>🔦 Seeker</button>
        </div>
      )}
      {p.role === 'hider' ? (
        <>
          <div className={styles.grid}>{MONSTERS.map(m => { const ok = owns(save, m.id); return <button key={m.id} disabled={!ok} className={`${styles.card} ${p.monster === m.id ? styles.on : ''}`} onClick={() => upd('monster')(m.id)} title={m.desc}><span>{m.emoji}</span><b>{m.name}</b><small>{ok ? m.desc.split('Power: ')[1] || m.desc.split('. ')[1] : `🔒 ${m.cost} 🪙`}</small></button> })}</div>
          <div className={styles.row}>{HATS.filter(h => UNLOCK_ALL || save.hats.includes(h.id)).map(h => <button key={h.id} className={`${styles.chip} ${p.hat === h.id ? styles.on : ''}`} onClick={() => upd('hat')(h.id)}>{h.emoji}</button>)}</div>
        </>
      ) : (
        <div className={styles.grid}>{SEEKERS.map(k => <button key={k.id} className={`${styles.card} ${p.seeker === k.id ? styles.on : ''}`} onClick={() => upd('seeker')(k.id)} title={k.desc}><span>{k.emoji}</span><b>{k.name}</b><small>{k.desc.replace('BOSS. ', '')}</small></button>)}</div>
      )}
    </div>
  )
}
function MapPick({ map, setMap }) {
  return (
    <>
      <h3>Where?</h3>
      <div className={styles.grid}>{MAPS.map(m => <button key={m.id} className={`${styles.card} ${map === m.id ? styles.on : ''}`} onClick={() => setMap(m.id)}><span>{m.emoji}</span><b>{m.name}</b><small>{m.desc}</small></button>)}</div>
    </>
  )
}

function Shop({ save, update, onBack }) {
  const [msg, setMsg] = useState('')
  const buy = (kind, item) => {
    const price = devPrice(item.cost)
    if (save.coins < price) { setMsg('Not enough coins yet! Play more rounds to earn 🪙.'); return }
    update(s => ({ ...s, coins: s.coins - price, [kind]: [...new Set([...s[kind], item.id])] }))
    setMsg(`You got ${item.name}!`)
  }
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🛍️ Monster Shop</h2>
      <p>You have <b>🪙 {save.coins}</b> monster coins. Earn them by playing: hiding, taunting, rescuing and finding!</p>
      <h3>Monsters</h3>
      <div className={styles.grid}>{MONSTERS.map(m => { const own = owns(save, m.id); return <button key={m.id} disabled={own} className={styles.card} onClick={() => buy('owned', m)}><span>{m.emoji}</span><b>{m.name}</b><small>{m.desc}</small><em>{own ? 'Yours ✓' : `${devPrice(m.cost)} 🪙`}</em></button> })}</div>
      <h3>Hats</h3>
      <div className={styles.grid}>{HATS.filter(h => h.id !== 'none').map(h => { const own = UNLOCK_ALL || save.hats.includes(h.id); return <button key={h.id} disabled={own} className={styles.card} onClick={() => buy('hats', h)}><span>{h.emoji}</span><b>{h.name}</b><em>{own ? 'Yours ✓' : `${devPrice(h.cost)} 🪙`}</em></button> })}</div>
      <p className={styles.status}>{msg}</p>
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Online({ p, setP, save, map, setMap, netRef, onBack, onStart }) {
  const [role, setRole] = useState(null)
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [friends, setFriends] = useState([])
  const [seekerId, setSeekerId] = useState('me')
  const host = () => {
    setRole('host'); setStatus('Making a room…')
    const net = hostRoom({
      onReady: (c) => { setCode(c); setStatus('Tell your friends this code:') },
      onLeave: (id) => setFriends(f => f.filter(x => x.id !== id)),
      onMessage: (m) => { if (m.t === 'hello') setFriends(f => (f.length >= 3 || f.some(x => x.id === m.from) ? f : [...f, { id: m.from, name: m.name, monster: m.monster, hat: m.hat }])) },
      onError: (e) => setStatus('Could not make a room (' + (e?.type || 'error') + ')'),
    })
    netRef.current = net
  }
  const join = () => {
    setRole('guest'); setStatus('Joining…')
    const net = joinRoom(code, {
      onOpen: () => { setStatus('Connected! Waiting for the host to start…'); net.send({ t: 'hello', name: p.name, monster: p.monster, hat: p.hat }) },
      onMessage: (m) => { if (m.t === 'start') onStart({ mode: 'guest', net, setup: m.setup, humans: [net.id], n: Math.random() }) },
      onClose: () => setStatus('The room closed.'),
      onError: (e) => setStatus('Could not join (' + (e?.type || 'error') + ')'),
    })
    netRef.current = net
  }
  const start = () => {
    const humans = [{ id: 'me', ...p, role: seekerId === 'me' ? 'seeker' : 'hider' }, ...friends.map(f => ({ ...f, role: seekerId === f.id ? 'seeker' : 'hider', seeker: 'grumble' }))]
    const setup = makeSetup({ humans, map, cpuSeeker: MAPS.find(m => m.id === map).boss, diff: 0.6 })
    netRef.current.send({ t: 'start', setup })
    onStart({ mode: 'host', net: netRef.current, setup, humans: ['me'], n: Math.random() })
  }
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🌐 Online with friends</h2>
      <PlayerPick p={{ ...p, role: 'hider' }} set={setP} save={save} noSeeker />
      {!role && (
        <div className={styles.row}>
          <button className={styles.big} onClick={host}>🏠 Make a room</button>
          <span>or</span>
          <input className={styles.codeIn} placeholder="CODE" maxLength={4} value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
          <button className={styles.big} disabled={code.length !== 4} onClick={join}>Join</button>
        </div>
      )}
      <p className={styles.status}>{status}</p>
      {role === 'host' && code && <div className={styles.bigCode}>{code}</div>}
      {role === 'host' && (
        <>
          <MapPick map={map} setMap={setMap} />
          <h3>Who's the seeker?</h3>
          <div className={styles.row}>
            {[{ id: 'me', name: p.name + ' (you)' }, ...friends, { id: 'cpu', name: `🤖 ${seekerDef(MAPS.find(m => m.id === map).boss).name}` }].map(f => <button key={f.id} className={`${styles.chip} ${seekerId === f.id ? styles.on : ''}`} onClick={() => setSeekerId(f.id)}>{f.name}</button>)}
          </div>
          <p>{friends.length ? `🎉 ${friends.map(f => f.name).join(', ')} joined!` : 'Waiting for friends… (you can start anyway!)'}</p>
          <button className={styles.big} onClick={start}>👀 Start!</button>
        </>
      )}
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Play({ game, onQuit, onAgain, onCoins }) {
  const wrap = useRef(null)
  const api = useRef(null)
  const [hud, setHud] = useState(null)
  const [feed, setFeed] = useState([])
  const [banner, setBanner] = useState(null)
  const [over, setOver] = useState(null)
  const [left, setLeft] = useState(false)
  const coinRef = useRef(onCoins)
  coinRef.current = onCoins
  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const say = (txt) => setFeed(f => [...f.slice(-4), { txt, id: Math.random() }])
    const big = (b, ms = 2600) => { const id = Math.random(); setBanner({ ...b, id }); setTimeout(() => setBanner(x => (x?.id === id ? null : x)), ms) }
    api.current = startGame({
      canvas: cv, mode: game.mode, setup: game.setup, humans: game.humans, net: game.net,
      onHud: setHud,
      onEvent: (e) => {
        if (e.type === 'found') say(`🔦 ${e.by || 'The seeker'} found ${e.name}! Off to jail!`)
        else if (e.type === 'freed') big({ big: '🔓 JAILBREAK!', small: `${e.name} freed ${e.n} monster${e.n > 1 ? 's' : ''}!` })
        else if (e.type === 'seek') big({ big: 'READY OR NOT…', small: 'HERE I COME!' })
        else if (e.type === 'chaos') big({ big: '⚡ CHAOS TIME! ⚡', small: '30 seconds left!' })
        else if (e.type === 'stunned') say(`😵 ${e.why} The seeker is stunned!`)
        else if (e.type === 'decoyPop') say('💨 Bonk! It was a DECOY!')
        else if (e.type === 'sniff') say(`👃 Sniff sniff… someone's in the ${e.room}!`)
        else if (e.type === 'soldierShout') say('💂 A toy soldier spotted a monster!')
        else if (e.type === 'boo') say('👻 BOO! Disguises fall off!')
        else if (e.type === 'left') setLeft(true)
      },
      onOver: (o) => {
        const mine = o.players.filter(p => game.humans.includes(p.id))
        const won = mine.some(p => (o.winner === 'seeker' ? p.role === 'seeker' : p.role === 'hider'))
        const coins = Math.round(mine.reduce((a, p) => a + p.points, 0) / 4) + (won ? 5 : 1)
        setOver({ ...o, won, coins })
        coinRef.current(coins, won)
      },
    })
    return () => { api.current?.destroy(); api.current = null; cv.remove() }
  }, [game])
  const two = game.mode === 'local2'
  return (
    <div className={styles.play} ref={wrap}>
      {hud && (
        <>
          <div className={styles.top}>
            <div className={styles.timer} data-chaos={hud.chaos ? 1 : 0}>{hud.phase === 'hide' ? `🙈 HIDE! ${fmt(hud.phaseT)}` : hud.phase === 'seek' ? `🔦 ${fmt(hud.phaseT)}` : 'Done!'}</div>
            <div className={styles.jailLine}>🔒 In jail: {hud.jailed}/{hud.hiders}{hud.seeker ? ` · Seeker: ${seekerDef(hud.seeker.kind).emoji} ${hud.seeker.name}` : ''}</div>
          </div>
          {hud.me.map((m, i) => m && (
            <div key={m.id} className={styles.side} style={two ? { left: i ? '50%' : 0, width: '50%' } : { left: 0, width: '100%' }}>
              <div className={styles.who}>{m.role === 'seeker' ? seekerDef(m.kind).emoji : monsterDef(m.kind).emoji} <b>{m.name}</b> · {m.room} · ⭐ {m.points}</div>
              {m.role === 'seeker' && hud.phase === 'hide' && <div className={styles.blind}>🙈 Counting… no peeking!<br /><span>{Math.ceil(hud.phaseT)}</span></div>}
              {m.role === 'hider' && (m.disguise || m.spot || m.invis) && <div className={styles.state}>{m.spot ? '🫣 Hiding inside! (E to come out)' : m.disguise ? `🪄 You're a ${m.disguise}! Stay still…` : '✨ Invisible!'}</div>}
              {m.jailed && <div className={styles.state}>🔒 MONSTER JAIL! A friend can pull the lever to free you.</div>}
              {m.spot && <div className={styles.peek} />}
              {m.prompt && !m.jailed && <div className={styles.prompt}>{m.prompt}</div>}
              {m.role === 'seeker' && hud.phase === 'seek' && (
                <div className={styles.radar}><span>📡</span><div className={styles.radarBar}><i style={{ width: `${m.radar * 100}%`, background: m.radar > 0.7 ? '#ff3a3a' : m.radar > 0.4 ? '#ffd23f' : '#5ae84a' }} /></div><small>{m.radar > 0.7 ? 'SO CLOSE!' : m.radar > 0.4 ? 'Getting warmer…' : 'Cold…'}</small></div>
              )}
              <div className={styles.cds}>
                {m.role === 'hider' ? (
                  <>
                    <Cd k={two ? (i ? 'RShift' : 'Q') : 'Q'} icon="✨" t={m.cds.invis} />
                    <Cd k={two ? (i ? '/' : 'G') : 'G'} icon={({ zoom: '💨', jump: '⏫', xray: '👁️', quiet: '🤫', spores: '🍄', chomp: '😬' })[monsterDef(m.kind).power]} t={m.cds.power} on={m.powerOn} />
                    <Cd k={two ? (i ? '.' : 'R') : 'R'} icon="👯" t={m.cds.decoy} />
                    <Cd k={two ? (i ? ',' : 'T') : 'T'} icon="🎵" t={m.cds.taunt} />
                  </>
                ) : <Cd k={two ? (i ? '/' : 'G') : 'G'} icon={({ sniff: '👃', boo: '👻', charge: '🐂', vacuum: '🌀', soldiers: '💂', teleport: '🌑' })[seekerDef(m.kind).power]} t={m.cds.power} on={m.powerOn} />}
              </div>
              {!m.spot && !two && <div className={styles.cross} />}
            </div>
          ))}
          {!two && !hud.locked && !over && <div className={styles.clickMe} onClick={() => api.current?.lock()}>🖱️ Click to look around with the mouse</div>}
        </>
      )}
      {two && <div className={styles.split} />}
      <div className={styles.feed}>{feed.map(f => <div key={f.id}>{f.txt}</div>)}</div>
      {banner && <div key={banner.id} className={styles.banner}><b>{banner.big}</b><span>{banner.small}</span></div>}
      <button className={styles.quit} onClick={onQuit}>✖ Quit</button>
      {left && !over && <div className={styles.over}><div className={styles.box}><h2>Your friend left</h2><button className={styles.big} onClick={onQuit}>Menu</button></div></div>}
      {over && (
        <div className={styles.over}>
          <div className={styles.box}>
            <h2>{over.winner === 'seeker' ? '🔦 The seeker found everyone!' : '🙈 The monsters win!'}</h2>
            {!two && <p className={styles.result}>{over.won ? '🎉 You WON!' : 'So close! Try again!'} <b>+🪙 {over.coins}</b></p>}
            <table className={styles.table}>
              <thead><tr><th></th><th>⭐</th><th>🔦</th><th>🔓</th><th>🎵</th></tr></thead>
              <tbody>{over.players.map(p => <tr key={p.id}><td>{p.role === 'seeker' ? seekerDef(p.kind).emoji : monsterDef(p.kind).emoji} {p.name}{p.jailed ? ' 🔒' : ''}</td><td>{p.points}</td><td>{p.found}</td><td>{p.rescues}</td><td>{p.taunts}</td></tr>)}</tbody>
            </table>
            <div className={styles.row}>
              {game.mode !== 'host' && game.mode !== 'guest' && <button className={styles.big} onClick={onAgain}>🔁 Play again</button>}
              <button className={styles.ghost} onClick={onQuit}>Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
function Cd({ k, icon, t, on }) {
  return <div className={`${styles.cd} ${t > 0 ? styles.cdWait : ''} ${on ? styles.cdOn : ''}`}><span>{icon}</span><small>{t > 0 ? Math.ceil(t) : k}</small></div>
}
