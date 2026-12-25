// ── Snowball Fort Battle ──
// Build a snow fort, stockpile snowballs, then knock down their fort and
// grab their flag! Story mode with 3 snowy lands and 3 bosses, quick
// battles vs the computer, 2 players on one keyboard, or online.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './SnowballFort.module.css'
import { CHARS, FORTS, MAPS, STORY, TOOLS, charDef } from './sim.js'
import { startGame } from './game.js'
import { hostRoom, joinRoom } from './net.js'
import { setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const SAVE = 'snowball-fort-v1'
const loadSave = () => { try { return JSON.parse(localStorage.getItem(pkey(SAVE))) || { done: [], wins: 0 } } catch { return { done: [], wins: 0 } } }
const writeSave = (sv) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(sv)) } catch { /* no storage */ } }
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const fmt = (t) => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }

function teamOf(chars, n, avoid = []) {
  const pool = CHARS.map(c => c.id).filter(id => !avoid.includes(id))
  const out = []
  for (let i = 0; i < n; i++) out.push(pool.length ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0] : pick(CHARS).id)
  return out
}

// Turn menu choices into a sim setup
function buildSetup(kind, o) {
  if (kind === 'story') {
    const st = STORY.find(x => x.id === o.story)
    if (st.type === 'boss') {
      const allies = teamOf(CHARS, 2, [o.char])
      return { mode: 'boss', boss: st.boss, map: st.land, buildTime: 45, forts: [o.fort], players: [{ id: 'me', team: 0, char: o.char, human: true, slot: 0, name: o.name }, ...allies.map((c, i) => ({ team: 0, char: c, slot: i + 1, role: i ? 'attack' : 'defend' }))] }
    }
    const allies = teamOf(CHARS, 2, [o.char])
    return { mode: 'battle', map: st.land, diff: st.diff, buildTime: 60, forts: [o.fort, st.fort], players: [{ id: 'me', team: 0, char: o.char, human: true, name: o.name }, ...allies.map(c => ({ team: 0, char: c })), ...st.foes.map(c => ({ team: 1, char: c, diff: st.diff }))] }
  }
  if (kind === 'quick') {
    const allies = teamOf(CHARS, 2, [o.char])
    return { mode: 'battle', map: o.map, diff: o.diff, buildTime: 60, forts: [o.fort, pick(['castle', 'wall', 'igloo', 'maze'])], players: [{ id: 'me', team: 0, char: o.char, human: true, name: o.name }, ...allies.map(c => ({ team: 0, char: c })), ...teamOf(CHARS, 3).map(c => ({ team: 1, char: c }))] }
  }
  if (kind === 'local2') {
    return { mode: 'battle', map: o.map, diff: 0.6, buildTime: 75, forts: [o.fort, o.fort2], players: [{ id: 'p1', team: 0, char: o.char, human: true, name: o.name }, { id: 'p2', team: 1, char: o.char2, human: true, name: o.name2 }, ...teamOf(CHARS, 2, [o.char]).map(c => ({ team: 0, char: c, diff: 0.55 })), ...teamOf(CHARS, 2, [o.char2]).map(c => ({ team: 1, char: c, diff: 0.55 }))] }
  }
  // online: host is blue, guest is red
  return { mode: 'battle', map: o.map, diff: 0.6, buildTime: 75, forts: [o.fort, o.fort2], players: [{ id: 'me', team: 0, char: o.char, human: true, name: o.name }, { id: 'g1', team: 1, char: o.char2, human: true, name: o.name2 }, ...teamOf(CHARS, 2, [o.char]).map(c => ({ team: 0, char: c, diff: 0.55 })), ...teamOf(CHARS, 2, [o.char2]).map(c => ({ team: 1, char: c, diff: 0.55 }))] }
}

export default function SnowballFort() {
  const [screen, setScreen] = useState('title') // title | story | pick | online | play
  const [kind, setKind] = useState('quick') // story | quick | local2 | host | guest
  const [opt, setOpt] = useState({ char: 'sam', char2: 'pip', fort: 'castle', fort2: 'castle', map: 'meadow', diff: 0.65, name: 'Player 1', name2: 'Player 2', story: 'meadow-1' })
  const [save, setSave] = useState(loadSave)
  const [game, setGame] = useState(null) // { setup, mode, net, myId }
  const [muted, setMute] = useState(isMuted())
  const netRef = useRef(null)

  const startPlay = (g) => { setGame(g); setScreen('play') }
  const quit = () => { netRef.current?.close(); netRef.current = null; setGame(null); setScreen('title') }
  const onWin = (won) => {
    if (kind === 'story' && won) {
      const sv = { ...save, done: [...new Set([...save.done, opt.story])] }
      setSave(sv); writeSave(sv)
      const st = STORY.find(x => x.id === opt.story)
      earn(`snowfort-story-${opt.story}`, st.type === 'boss' ? 50 : 25)
    }
    if (won) { const sv = { ...loadSave(), wins: (save.wins || 0) + 1 }; writeSave(sv); setSave(s => ({ ...s, wins: sv.wins })); earn('snowfort-first-win', 20) }
  }

  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {screen === 'title' && <Title save={save} go={(k) => { setKind(k); setScreen(k === 'story' ? 'story' : k === 'online' ? 'online' : 'pick') }} />}
      {screen === 'story' && <StoryMap save={save} onBack={() => setScreen('title')} onPick={(id) => { setOpt(o => ({ ...o, story: id })); setKind('story'); setScreen('pick') }} />}
      {screen === 'pick' && <Pick kind={kind} opt={opt} setOpt={setOpt} onBack={() => setScreen(kind === 'story' ? 'story' : 'title')} onGo={() => startPlay({ setup: buildSetup(kind, opt), mode: kind === 'local2' ? 'local2' : 'solo' })} />}
      {screen === 'online' && <Online opt={opt} setOpt={setOpt} netRef={netRef} onBack={() => { netRef.current?.close(); netRef.current = null; setScreen('title') }} onStart={(g) => { setKind(g.mode); startPlay(g) }} />}
      {screen === 'play' && game && <Play key={JSON.stringify(game.setup?.players?.map(p => p.char)) + (game.mode)} game={game} kind={kind} opt={opt} onQuit={quit} onWin={onWin} onAgain={() => setGame(g => ({ ...g, setup: kind === 'host' || kind === 'guest' ? g.setup : buildSetup(kind, opt), n: (g.n || 0) + 1 }))} onNext={(id) => { setOpt(o => ({ ...o, story: id })); setScreen('story') }} />}
    </div>
  )
}

function Title({ save, go }) {
  return (
    <div className={styles.menu}>
      <div className={styles.flakes} aria-hidden>❄️ ❅ ❆ ❄️ ❅ ❆ ❄️</div>
      <div className={styles.logo}>Snowball Fort<br /><span>BATTLE!</span></div>
      <p className={styles.tag}>Build a snow fort, make a big pile of snowballs, then knock down their walls and grab their flag! Kids, penguins, polar bears and living snowmen. Bring giant snowballs, freeze balls, cannons, catapults and snowplows.</p>
      <div className={styles.btnCol}>
        <button className={styles.big} onClick={() => go('story')}>🗺️ Story Mode <small>{save.done.length}/{STORY.length}</small></button>
        <button className={styles.big} onClick={() => go('quick')}>⚔️ Quick Battle vs the computer</button>
        <button className={styles.big} onClick={() => go('local2')}>👫 2 Players (same computer)</button>
        <button className={styles.big} onClick={() => go('online')}>🌐 Online with a friend</button>
      </div>
      <div className={styles.how}>
        <b>How to play</b>
        <span>🏗️ <b>Build time:</b> place snow blocks, snowman helpers, cannons, catapults and snowplows on your side. Or start with a ready-made fort!</span>
        <span>❄️ <b>Battle time:</b> throw snowballs (3 hits and you're out for a moment). Hold <kbd>C</kbd> to scoop more, or stand by your ❄️ pile.</span>
        <span>🚩 <b>Win:</b> grab their flag and run it back to YOUR flag. First to 3 wins!</span>
        <span>🧊 Freeze balls (<kbd>Q</kbd> or right-click) · ⚪ Hold <kbd>R</kbd> to roll a GIANT snowball · <kbd>E</kbd> drive a snowplow / fire a cannon</span>
      </div>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function StoryMap({ save, onBack, onPick }) {
  const lands = ['meadow', 'lake', 'town']
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🗺️ Story Mode</h2>
      <p className={styles.tag}>Three snowy lands, each with a gang to beat and a BOSS at the end.</p>
      <div className={styles.lands}>
        {lands.map((land, li) => {
          const m = MAPS.find(x => x.id === land)
          return (
            <div key={land} className={styles.land} data-land={land}>
              <h3>{m.emoji} {li + 1}. {m.name}</h3>
              {STORY.filter(st => st.land === land).map(st => {
                const idx = STORY.indexOf(st)
                const open = UNLOCK_ALL || idx === 0 || save.done.includes(STORY[idx - 1].id)
                const done = save.done.includes(st.id)
                return (
                  <button key={st.id} disabled={!open} className={`${styles.step} ${st.type === 'boss' ? styles.bossStep : ''}`} onClick={() => onPick(st.id)}>
                    <span>{done ? '⭐' : open ? (st.type === 'boss' ? '👹' : '⚔️') : '🔒'}</span>
                    <b>{st.name}</b>
                    <small>{st.type === 'boss' ? 'BOSS' : 'Fort battle'}</small>
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
      {save.done.length >= STORY.length && <p className={styles.win}>🏆 You beat all three bosses! You're the Snowball Champion of the whole world!</p>}
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function CharGrid({ value, onPick }) {
  return (
    <div className={styles.chars}>
      {CHARS.map(c => (
        <button key={c.id} className={`${styles.char} ${value === c.id ? styles.on : ''}`} onClick={() => onPick(c.id)}>
          <span className={styles.charEmoji}>{c.emoji}</span>
          <b>{c.name}</b>
          <small>{c.desc}</small>
        </button>
      ))}
    </div>
  )
}
function FortGrid({ value, onPick }) {
  return (
    <div className={styles.forts}>
      {FORTS.map(f => (
        <button key={f.id} className={`${styles.fort} ${value === f.id ? styles.on : ''}`} onClick={() => onPick(f.id)} title={f.desc}>
          <span>{f.emoji}</span><b>{f.name}</b>
        </button>
      ))}
    </div>
  )
}
function MapGrid({ value, onPick }) {
  return (
    <div className={styles.forts}>
      {MAPS.map(m => (
        <button key={m.id} className={`${styles.fort} ${value === m.id ? styles.on : ''}`} onClick={() => onPick(m.id)} title={m.desc}>
          <span>{m.emoji}</span><b>{m.name}</b>
        </button>
      ))}
    </div>
  )
}

function Pick({ kind, opt, setOpt, onBack, onGo }) {
  const set = (k) => (v) => setOpt(o => ({ ...o, [k]: v }))
  const st = kind === 'story' ? STORY.find(x => x.id === opt.story) : null
  return (
    <div className={styles.menu}>
      {st && <div className={styles.intro}><h2 className={styles.h2}>{st.type === 'boss' ? '👹' : '⚔️'} {st.name}</h2><p>{st.intro}</p></div>}
      {kind === 'local2' ? (
        <div className={styles.twoCol}>
          {[['char', 'name', 'fort', 'Player 1 · Blue', 'WASD move/turn · F throw · G freeze ball · R roll · Q scoop · E use · Space jump'], ['char2', 'name2', 'fort2', 'Player 2 · Red', 'Arrows move/turn · Enter throw · Right-Shift freeze · / roll · , scoop · . use · \' jump']].map(([ck, nk, fk, label, keys], i) => (
            <div key={ck} className={styles.col}>
              <h3 style={{ color: i ? '#ff7a7a' : '#7ab8ff' }}>{label}</h3>
              <input className={styles.nameIn} value={opt[nk]} maxLength={12} onChange={e => set(nk)(e.target.value)} />
              <CharGrid value={opt[ck]} onPick={set(ck)} />
              <h4>Starting fort</h4>
              <FortGrid value={opt[fk]} onPick={set(fk)} />
              <p className={styles.keys}>{keys}</p>
            </div>
          ))}
        </div>
      ) : (
        <>
          <h2 className={styles.h2}>Who are you?</h2>
          <input className={styles.nameIn} value={opt.name} maxLength={12} onChange={e => set('name')(e.target.value)} />
          <CharGrid value={opt.char} onPick={set('char')} />
          <h3>Your starting fort</h3>
          <FortGrid value={opt.fort} onPick={set('fort')} />
        </>
      )}
      {(kind === 'quick' || kind === 'local2') && <><h3>Where?</h3><MapGrid value={opt.map} onPick={set('map')} /></>}
      {kind === 'quick' && (
        <div className={styles.row}>
          {[['😊 Easy', 0.4], ['😎 Normal', 0.65], ['🔥 Hard', 0.95]].map(([l, d]) => <button key={l} className={`${styles.chip} ${opt.diff === d ? styles.on : ''}`} onClick={() => set('diff')(d)}>{l}</button>)}
        </div>
      )}
      <div className={styles.row}>
        <button className={styles.ghost} onClick={onBack}>← Back</button>
        <button className={styles.big} onClick={onGo}>❄️ Let's go!</button>
      </div>
    </div>
  )
}

function Online({ opt, setOpt, netRef, onBack, onStart }) {
  const [role, setRole] = useState(null)
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [friend, setFriend] = useState(null)
  const set = (k) => (v) => setOpt(o => ({ ...o, [k]: v }))
  const host = () => {
    setRole('host')
    setStatus('Making a room…')
    const net = hostRoom({
      onReady: (c) => { setCode(c); setStatus('Tell your friend this code:') },
      onJoin: () => setStatus('Your friend is here!'),
      onLeave: () => { setFriend(null); setStatus('Your friend left.') },
      onMessage: (m) => { if (m.t === 'hello') { setFriend(m); net.send({ t: 'welcome', name: opt.name, char: opt.char }) } },
      onError: (e) => setStatus('Could not make a room (' + (e?.type || 'error') + ')'),
    })
    netRef.current = net
  }
  const join = () => {
    setStatus('Joining…')
    const net = joinRoom(code, {
      onOpen: () => { setStatus('Connected! Waiting for your friend to start…'); net.send({ t: 'hello', name: opt.name, char: opt.char, fort: opt.fort }) },
      onMessage: (m) => { if (m.t === 'start') onStart({ mode: 'guest', net, myId: 'g1', setup: m.setup }) },
      onClose: () => setStatus('The room closed.'),
      onError: (e) => setStatus('Could not join (' + (e?.type || 'error') + '). Check the code!'),
    })
    netRef.current = net
  }
  const go = () => {
    const setup = buildSetup('host', { ...opt, char2: friend.char, name2: friend.name, fort2: friend.fort || 'castle' })
    netRef.current.send({ t: 'start', setup })
    onStart({ mode: 'host', net: netRef.current, myId: 'me', setup })
  }
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🌐 Online with a friend</h2>
      <input className={styles.nameIn} value={opt.name} maxLength={12} onChange={e => set('name')(e.target.value)} />
      <CharGrid value={opt.char} onPick={set('char')} />
      <h3>Your starting fort</h3>
      <FortGrid value={opt.fort} onPick={set('fort')} />
      {!role && (
        <div className={styles.row}>
          <button className={styles.big} onClick={host}>🏠 Make a room</button>
          <span>or</span>
          <input className={styles.codeIn} placeholder="CODE" maxLength={4} value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
          <button className={styles.big} disabled={code.length !== 4} onClick={() => { setRole('guest'); join() }}>Join</button>
        </div>
      )}
      {role === 'host' && <><h3>Pick the place</h3><MapGrid value={opt.map} onPick={set('map')} /></>}
      <p className={styles.status}>{status}</p>
      {role === 'host' && code && <div className={styles.bigCode}>{code}</div>}
      {role === 'host' && friend && <p>🧑‍🤝‍🧑 {friend.name} is playing as {charDef(friend.char).emoji} {charDef(friend.char).name} (Red team)</p>}
      {role === 'host' && <button className={styles.big} disabled={!friend} onClick={go}>❄️ Start the battle!</button>}
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Play({ game, kind, opt, onQuit, onWin, onAgain, onNext }) {
  const wrap = useRef(null)
  const api = useRef(null)
  const [hud, setHud] = useState(null)
  const [feed, setFeed] = useState([])
  const [banner, setBanner] = useState(null)
  const [over, setOver] = useState(null)
  const [left, setLeft] = useState(false)
  const winRef = useRef(onWin)
  winRef.current = onWin

  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    setOver(null)
    const say = (txt, cls) => setFeed(f => [...f.slice(-4), { txt, cls, id: Math.random() }])
    const big = (b) => { setBanner({ ...b, id: Math.random() }); setTimeout(() => setBanner(x => (x && x.big === b.big ? null : x)), b.ms || 2500) }
    api.current = startGame({
      canvas: cv, mode: game.mode, setup: game.setup, net: game.net, myId: game.myId,
      onHud: setHud,
      onEvent: (e) => {
        if (e.type === 'out' && e.byName) say(`💥 ${e.byName} got ${e.name}!`)
        else if (e.type === 'grab') { say(`🚩 ${e.name} grabbed ${e.team === 0 ? 'Blue' : 'Red'}'s flag!`, e.team === 0 ? styles.bad : styles.good) }
        else if (e.type === 'capture') big({ big: `${e.team === 0 ? 'BLUE' : 'RED'} SCORES!`, small: `${e.name} brought the flag home!`, team: e.team })
        else if (e.type === 'return' && e.name) say(`↩️ ${e.name} saved the flag`)
        else if (e.type === 'phase') big({ big: 'BATTLE!', small: 'Knock down their fort and grab their flag!' })
        else if (e.type === 'bossDizzy') big({ big: 'HE\'S DIZZY!', small: 'Hit him NOW!' })
        else if (e.type === 'crash') big({ big: 'CRASH!', small: 'It\'s stuck. Hit it anywhere for double damage!' })
        else if (e.type === 'bossDown') big({ big: `${e.name} is beaten!`, small: '', ms: 3500 })
        else if (e.type === 'left') setLeft(true)
      },
      onOver: (o) => {
        const myTeam = game.mode === 'guest' ? 1 : 0
        const won = o.winner === myTeam
        setOver({ ...o, won, tie: o.winner === 2, myTeam })
        if (game.mode !== 'local2') winRef.current(won)
      },
    })
    return () => { api.current?.destroy(); api.current = null; cv.remove() }
  }, [game])

  const st = kind === 'story' ? STORY.find(x => x.id === opt.story) : null
  const nextStory = st && STORY[STORY.indexOf(st) + 1]
  const two = game.mode === 'local2'
  return (
    <div className={styles.play} ref={wrap}>
      {hud && <Hud hud={hud} two={two} online={game.mode === 'host' || game.mode === 'guest'} onReady={() => api.current?.ready()} onLock={() => api.current?.lock()} />}
      <div className={styles.feed}>{feed.map(f => <div key={f.id} className={f.cls}>{f.txt}</div>)}</div>
      {banner && <div key={banner.id} className={styles.banner} data-team={banner.team}><b>{banner.big}</b>{banner.small && <span>{banner.small}</span>}</div>}
      {left && !over && <div className={styles.banner}><b>Your friend left</b><button className={styles.big} onClick={onQuit}>Back to menu</button></div>}
      {two && <div className={styles.split} />}
      <button className={styles.quit} onClick={onQuit}>✖ Quit</button>
      {over && (
        <div className={styles.over}>
          <div className={styles.overBox}>
            {two ? <h2>{over.winner === 2 ? 'It\'s a TIE!' : `${over.winner === 0 ? '🔵 BLUE' : '🔴 RED'} WINS!`}</h2>
              : <h2>{over.tie ? 'It\'s a TIE!' : over.won ? (over.boss ? `🏆 You beat ${over.boss.name}!` : '🏆 YOU WIN!') : over.boss ? `${over.boss.name} wins this time…` : 'They won this time…'}</h2>}
            {!over.boss && <p className={styles.bigScore}><span className={styles.blue}>{over.score[0]}</span> – <span className={styles.red}>{over.score[1]}</span></p>}
            {over.boss && !over.won && <p>Time ran out! Try a different fort, or roll more giant snowballs.</p>}
            {over.won && st?.type === 'boss' && st.boss === 'plow' && <p className={styles.win}>You beat all three bosses! You're the Snowball Champion of the whole world! 🏆❄️</p>}
            <table className={styles.stats}>
              <thead><tr><th></th><th>Hits</th><th>Outs</th><th>Flags</th></tr></thead>
              <tbody>{over.chars.map(c => <tr key={c.id} className={c.team ? styles.red : styles.blue}><td>{charDef(c.char).emoji} {c.name}</td><td>{c.hits}</td><td>{c.outs}</td><td>{c.caps}</td></tr>)}</tbody>
            </table>
            <div className={styles.row}>
              {game.mode !== 'guest' && game.mode !== 'host' && <button className={styles.big} onClick={onAgain}>🔁 Play again</button>}
              {st && over.won && nextStory && <button className={styles.big} onClick={() => onNext(nextStory.id)}>➡️ Next: {nextStory.name}</button>}
              <button className={styles.ghost} onClick={onQuit}>Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Hud({ hud, two, online, onReady, onLock }) {
  const build = hud.phase === 'build'
  return (
    <>
      <div className={styles.topBar}>
        {build ? (
          <div className={styles.phase}>🏗️ BUILD YOUR FORT <b>{fmt(hud.phaseT)}</b></div>
        ) : hud.mode === 'boss' && hud.boss ? (
          <div className={styles.bossBar}>
            <b>{hud.boss.kind === 'yeti' ? '🦍' : hud.boss.kind === 'king' ? '👑' : '🚜'} {hud.boss.name}</b>
            <div className={styles.bar}><i style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%` }} /></div>
            <small>{fmt(hud.phaseT)}</small>
          </div>
        ) : (
          <div className={styles.score}>
            <span className={styles.blue}>🔵 {hud.score[0]}</span>
            <small>{fmt(hud.phaseT)}<br />first to {hud.goal}</small>
            <span className={styles.red}>{hud.score[1]} 🔴</span>
          </div>
        )}
        {!build && hud.mode !== 'boss' && (
          <div className={styles.flagLine}>
            {hud.flags.map((f, i) => <span key={i} className={i ? styles.red : styles.blue}>{i ? 'Red' : 'Blue'} flag: {f.home ? 'safe 🏠' : f.carrier ? `⚠️ ${f.carrier} has it!` : 'dropped!'}</span>)}
          </div>
        )}
        {hud.tip && <div className={styles.tip}>{hud.tip}</div>}
      </div>
      {hud.me.map((m, i) => m && (
        <div key={m.id} className={styles.side} style={two ? { left: i ? '50%' : 0, width: '50%' } : { left: 0, width: '100%' }}>
          <div className={styles.stats1}>
            <div className={styles.hearts}>{Array.from({ length: m.maxHp }, (_, k) => <span key={k} className={k < m.hp ? '' : styles.gone}>❤️</span>)}</div>
            <div className={styles.ammo}>❄️ {m.ammo} <span>🧊 {m.ice}</span></div>
            {m.carrying >= 0 && <div className={styles.carry}>🚩 You have the flag! Run home!</div>}
            {m.frozen > 0 && <div className={styles.frozen}>🧊 FROZEN!</div>}
          </div>
          {m.out > 0 && <div className={styles.outMsg}>💥 You got hit! Back in {Math.ceil(m.out)}…</div>}
          {m.prompt && <div className={styles.prompt}>{m.prompt}</div>}
          {!two && !build && <div className={styles.cross} />}
          {build && (
            <div className={styles.buildBar}>
              <div className={styles.snowLeft}>Snow left: <b>{m.snow}</b> ❄️ {two ? (i ? '· , to switch · Enter to place' : '· Q to switch · F to place') : '· 1-8 or mouse wheel to switch · click to place'}</div>
              <div className={styles.tools}>
                {TOOLS.map((t, k) => <div key={t.id} className={`${styles.tool} ${m.tool === t.id ? styles.toolOn : ''} ${t.cost > m.snow ? styles.poor : ''}`} title={t.tip}><span>{t.emoji}</span><small>{!two && <i>{k + 1}</i>}{t.name}</small>{t.cost > 0 && <em>{t.cost}</em>}</div>)}
              </div>
            </div>
          )}
        </div>
      ))}
      {build && <button className={styles.readyBtn} onClick={onReady}>{online ? (hud.ready.length ? '⏳ Waiting for your friend…' : '✅ I\'m ready!') : '✅ Ready, start the battle!'}</button>}
      {!two && !hud.locked && !build && hud.me[0] && !hud.me[0].out && <div className={styles.clickMe} onClick={onLock}>🖱️ Click to aim with the mouse</div>}
    </>
  )
}
