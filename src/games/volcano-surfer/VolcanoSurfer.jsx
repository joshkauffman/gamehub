// ── Volcano Surfer ──
// Surf rivers of lava down five volcanoes! Race, do tricks off the waves,
// escape the Lava Whale (and slide right through its belly!), and beat a
// boss on every volcano. Solo, 2 players split-screen, or online.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './VolcanoSurfer.module.css'
import { SURFERS, BOARDS, SUITS, VOLCANOES, ADVENTURE, STAGE_NAMES, BOSSES } from './sim.js'
import { startGame } from './game.js'
import { hostRoom, joinRoom } from './net.js'
import { setMuted, isMuted } from './sound.js'
import { earn } from '../../hub/coins.js'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

const SAVE = 'volcano-surfer-v1'
const blank = () => ({ gems: 0, boards: ['basic'], suits: ['none'], adv: {}, best: {} })
const load = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(pkey(SAVE))) } } catch { return blank() } }
const store = (s) => { try { localStorage.setItem(pkey(SAVE), JSON.stringify(s)) } catch { /* no storage */ } }
const own = (sv, kind, id) => UNLOCK_ALL || sv[kind].includes(id)

export default function VolcanoSurfer() {
  const [save, setSave] = useState(load)
  const [screen, setScreen] = useState('title')
  const [me, setMe] = useState({ name: 'Surfer 1', surfer: 'kid', board: 'basic', suit: 'none' })
  const [p2, setP2] = useState({ name: 'Surfer 2', surfer: 'fox', board: 'basic', suit: 'none' })
  const [quick, setQuick] = useState({ mode: 'race', volcano: 'classic' })
  const [game, setGame] = useState(null)
  const [muted, setMute] = useState(isMuted())
  const netRef = useRef(null)
  const update = (f) => setSave(s => { const n = f(s); store(n); return n })
  const play = (g) => { setGame({ ...g, n: Math.random() }); setScreen('play') }
  const runStage = (volcano, idx) => play({ kind: 'adv', volcano, idx, mode: 'solo', setup: { mode: ADVENTURE[volcano][idx], volcano, seed: 11 + idx * 7 + volcano.length * 3, players: [{ id: 'me', human: true, ...me }] }, humans: ['me'] })
  const quit = () => { netRef.current?.close(); netRef.current = null; setGame(null); setScreen('title') }
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {screen === 'title' && <Title save={save} go={setScreen} setQuick={setQuick} />}
      {screen === 'pick' && <Pick me={me} setMe={setMe} save={save} onBack={() => setScreen('title')} onShop={() => setScreen('shop')} onGo={() => setScreen(quick.mode === 'adventure' ? 'adventure' : quick.mode === 'local2' ? 'pick2' : quick.mode === 'online' ? 'online' : 'where')} />}
      {screen === 'pick2' && <Pick me={p2} setMe={setP2} save={save} title="Player 2 (arrow keys)" onBack={() => setScreen('pick')} onGo={() => setScreen('where')} />}
      {screen === 'where' && <Where quick={quick} setQuick={setQuick} onBack={() => setScreen('pick')} onGo={() => {
        const two = quick.mode === 'local2'
        const mode = two ? quick.sub || 'race' : quick.mode
        play({ kind: 'quick', mode: two ? 'local2' : 'solo', setup: { mode, volcano: quick.volcano, seed: Math.floor(Math.random() * 1e6), rivals: two ? 2 : 3, players: [{ id: 'me', human: true, ...me }, ...(two ? [{ id: 'p2', human: true, ...p2 }] : [])] }, humans: two ? ['me', 'p2'] : ['me'] })
      }} />}
      {screen === 'adventure' && <Adventure save={save} onBack={() => setScreen('title')} onPlay={runStage} />}
      {screen === 'shop' && <Shop save={save} update={update} onBack={() => setScreen('pick')} />}
      {screen === 'online' && <Online me={me} netRef={netRef} onBack={quit} onStart={play} />}
      {screen === 'play' && game && (
        <Play key={game.n} game={game}
          onQuit={quit}
          onResult={(r) => {
            const gems = r?.gems || 0
            update(s => {
              const n = { ...s, gems: s.gems + gems }
              if (game.kind === 'adv' && r && r.ok) { const done = Math.max(s.adv[game.volcano] || 0, game.idx + 1); n.adv = { ...s.adv, [game.volcano]: done } }
              if (game.setup.mode === 'endless') n.best = { ...s.best, endless: Math.max(s.best.endless || 0, r?.dist || 0) }
              return n
            })
            if (game.kind === 'adv' && r?.ok && ADVENTURE[game.volcano][game.idx] === 'boss') earn(`volcano-boss-${game.volcano}`, 50)
            if (r?.ok) earn('volcano-first-win', 20)
          }}
          onNext={() => { if (game.kind === 'adv' && game.idx + 1 < ADVENTURE[game.volcano].length) runStage(game.volcano, game.idx + 1); else setScreen(game.kind === 'adv' ? 'adventure' : 'title') }}
          onAgain={() => (game.kind === 'adv' ? runStage(game.volcano, game.idx) : play({ ...game, setup: { ...game.setup, seed: Math.floor(Math.random() * 1e6) } }))} />
      )}
    </div>
  )
}

function Title({ save, go, setQuick }) {
  const pickMode = (mode) => { setQuick(q => ({ ...q, mode })); go('pick') }
  return (
    <div className={styles.menu}>
      <div className={styles.wave}>🌋🏄🔥</div>
      <div className={styles.logo}>VOLCANO<br /><span>SURFER</span></div>
      <p className={styles.tag}>Surf rivers of LAVA down five volcanoes! Jump off the waves, spin and flip, collect gems, dodge flaming rocks, lava snakes, magma crabs and fire bats, and race the Lava Whale. If it catches you, you'll slide right through its belly!</p>
      <div className={styles.btnCol}>
        <button className={styles.big} onClick={() => pickMode('adventure')}>🗺️ Adventure <small>{Object.values(save.adv).reduce((a, b) => a + b, 0)} stages</small></button>
        <div className={styles.row}>
          <button className={styles.mid} onClick={() => pickMode('race')}>🏁 Race</button>
          <button className={styles.mid} onClick={() => pickMode('tricks')}>🤸 Tricks</button>
          <button className={styles.mid} onClick={() => pickMode('endless')}>🐋 Endless {save.best.endless ? `(${save.best.endless}m)` : ''}</button>
        </div>
        <div className={styles.row}>
          <button className={styles.mid} onClick={() => pickMode('local2')}>👫 2 Players</button>
          <button className={styles.mid} onClick={() => pickMode('online')}>🌐 Online</button>
        </div>
      </div>
      <div className={styles.how}>
        <b>How to surf</b>
        <span><kbd>A</kbd><kbd>D</kbd> steer · <kbd>W</kbd> paddle faster · <kbd>S</kbd> slow down · <kbd>Space</kbd> jump · <kbd>Shift</kbd> BOOST</span>
        <span>In the air: <kbd>A</kbd>/<kbd>D</kbd> SPIN, <kbd>W</kbd>/<kbd>S</kbd> FLIP, hold <kbd>J</kbd> to GRAB, <kbd>Space</kbd> STOMP! Land straight or you wipe out.</span>
        <span>Clean tricks fill up your boost. Glowing arrows = big ramps. In boss fights, wait for the boss to get tired, then jump off the ramp and STOMP it!</span>
      </div>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function Pick({ me, setMe, save, title, onBack, onGo, onShop }) {
  const set = (k) => (v) => setMe(m => ({ ...m, [k]: v }))
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>{title || 'Pick your surfer'}</h2>
      <input className={styles.nameIn} value={me.name} maxLength={12} onChange={e => set('name')(e.target.value)} />
      <div className={styles.grid}>{SURFERS.map(sf => <button key={sf.id} className={`${styles.card} ${me.surfer === sf.id ? styles.on : ''}`} onClick={() => set('surfer')(sf.id)}><span>{sf.emoji}</span><b>{sf.name}</b><small>{sf.desc}</small></button>)}</div>
      <h3>Board</h3>
      <div className={styles.row}>{BOARDS.filter(b => own(save, 'boards', b.id)).map(b => <button key={b.id} className={`${styles.chip} ${me.board === b.id ? styles.on : ''}`} onClick={() => set('board')(b.id)}><i className={styles.dot} style={{ background: b.rainbow ? 'linear-gradient(90deg,#f55,#fd3,#5e5,#5af)' : '#' + b.color.toString(16).padStart(6, '0') }} />{b.name}</button>)}</div>
      <h3>Suit</h3>
      <div className={styles.row}>{SUITS.filter(x => own(save, 'suits', x.id)).map(x => <button key={x.id} className={`${styles.chip} ${me.suit === x.id ? styles.on : ''}`} onClick={() => set('suit')(x.id)}>{x.name}</button>)}</div>
      <div className={styles.row}>
        <button className={styles.ghost} onClick={onBack}>← Back</button>
        {onShop && <button className={styles.ghost} onClick={onShop}>💎 Shop ({save.gems})</button>}
        <button className={styles.big} onClick={onGo}>Next ▶</button>
      </div>
    </div>
  )
}

function Where({ quick, setQuick, onBack, onGo }) {
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>Which volcano?</h2>
      <div className={styles.grid}>{VOLCANOES.map(v => <button key={v.id} className={`${styles.card} ${quick.volcano === v.id ? styles.on : ''}`} onClick={() => setQuick(q => ({ ...q, volcano: v.id }))}><span>{v.emoji}</span><b>{v.name}</b><small>{v.desc}</small></button>)}</div>
      {quick.mode === 'local2' && <div className={styles.row}>{['race', 'tricks', 'endless'].map(m => <button key={m} className={`${styles.chip} ${(quick.sub || 'race') === m ? styles.on : ''}`} onClick={() => setQuick(q => ({ ...q, sub: m }))}>{STAGE_NAMES[m]}</button>)}</div>}
      <div className={styles.row}>
        <button className={styles.ghost} onClick={onBack}>← Back</button>
        <button className={styles.big} onClick={onGo}>🏄 Surf!</button>
      </div>
    </div>
  )
}

function Adventure({ save, onBack, onPlay }) {
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🗺️ Adventure</h2>
      <div className={styles.volcs}>
        {VOLCANOES.map((v, vi) => {
          const open = UNLOCK_ALL || vi === 0 || (save.adv[VOLCANOES[vi - 1].id] || 0) >= ADVENTURE[VOLCANOES[vi - 1].id].length
          const done = save.adv[v.id] || 0
          return (
            <div key={v.id} className={styles.volc} style={{ '--c': '#' + v.lava.toString(16).padStart(6, '0') }}>
              <h3>{open ? v.emoji : '🔒'} {v.name} <small>Boss: {BOSSES[v.boss].emoji} {BOSSES[v.boss].name}</small></h3>
              <div className={styles.stages}>
                {ADVENTURE[v.id].map((st, i) => <button key={i} className={styles.stage} disabled={!open || (i > done && !UNLOCK_ALL)} onClick={() => onPlay(v.id, i)}>{i < done ? '⭐' : ''} {STAGE_NAMES[st]}</button>)}
              </div>
            </div>
          )
        })}
      </div>
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Shop({ save, update, onBack }) {
  const [msg, setMsg] = useState('')
  const buy = (kind, it) => {
    const price = devPrice(it.cost)
    if (save.gems < price) { setMsg('Not enough gems yet! Grab more 💎 on the lava.'); return }
    update(s => ({ ...s, gems: s.gems - price, [kind]: [...new Set([...s[kind], it.id])] }))
    setMsg(`You got the ${it.name}!`)
  }
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>💎 Surf Shop</h2>
      <p>You have <b>💎 {save.gems}</b></p>
      <h3>Boards</h3>
      <div className={styles.grid}>{BOARDS.filter(b => b.cost).map(b => { const o = own(save, 'boards', b.id); return <button key={b.id} disabled={o} className={styles.card} onClick={() => buy('boards', b)}><i className={styles.dot} style={{ width: 40, height: 14, background: b.rainbow ? 'linear-gradient(90deg,#f55,#fd3,#5e5,#5af)' : '#' + b.color.toString(16).padStart(6, '0') }} /><b>{b.name}</b><small>{[b.speed && 'faster', b.turn && 'better turns', b.trick && 'faster tricks', b.boost && 'longer boost'].filter(Boolean).join(', ')}</small><em>{o ? 'Yours ✓' : `${devPrice(b.cost)} 💎`}</em></button> })}</div>
      <h3>Suits</h3>
      <div className={styles.grid}>{SUITS.filter(x => x.cost).map(x => { const o = own(save, 'suits', x.id); return <button key={x.id} disabled={o} className={styles.card} onClick={() => buy('suits', x)}><b>{x.name}</b><em>{o ? 'Yours ✓' : `${devPrice(x.cost)} 💎`}</em></button> })}</div>
      <p className={styles.status}>{msg}</p>
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Online({ me, netRef, onBack, onStart }) {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [role, setRole] = useState(null)
  const [friends, setFriends] = useState([])
  const [opt, setOpt] = useState({ mode: 'race', volcano: 'classic' })
  const host = () => {
    setRole('host'); setStatus('Making a room…')
    const net = hostRoom({
      onReady: (c) => { setCode(c); setStatus('Tell your friends this code:') },
      onMessage: (m) => { if (m.t === 'hello') setFriends(f => (f.some(x => x.id === m.from) ? f : [...f, { id: m.from, name: m.name }])) },
      onLeave: (id) => setFriends(f => f.filter(x => x.id !== id)),
      onError: (e) => setStatus('Could not make a room (' + (e?.type || 'error') + ')'),
    })
    netRef.current = net
  }
  const join = () => {
    setRole('guest'); setStatus('Joining…')
    const net = joinRoom(code, {
      onOpen: () => { setStatus('Connected! Waiting for the host…'); net.send({ t: 'hello', name: me.name }) },
      onMessage: (m) => { if (m.t === 'start') onStart({ kind: 'online', mode: 'online', net, setup: { ...m.setup, players: [{ id: net.id, human: true, ...me }] }, humans: [net.id] }) },
      onClose: () => setStatus('The room closed.'),
      onError: (e) => setStatus('Could not join (' + (e?.type || 'error') + ')'),
    })
    netRef.current = net
  }
  const start = () => {
    const setup = { mode: opt.mode, volcano: opt.volcano, seed: Math.floor(Math.random() * 1e6), rivals: 0 }
    netRef.current.send({ t: 'start', setup })
    onStart({ kind: 'online', mode: 'online', net: netRef.current, setup: { ...setup, players: [{ id: 'me', human: true, ...me }] }, humans: ['me'] })
  }
  return (
    <div className={styles.menu}>
      <h2 className={styles.h2}>🌐 Surf with friends</h2>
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
          <div className={styles.row}>{['race', 'tricks', 'endless'].map(m => <button key={m} className={`${styles.chip} ${opt.mode === m ? styles.on : ''}`} onClick={() => setOpt(o => ({ ...o, mode: m }))}>{STAGE_NAMES[m]}</button>)}</div>
          <div className={styles.row}>{VOLCANOES.map(v => <button key={v.id} className={`${styles.chip} ${opt.volcano === v.id ? styles.on : ''}`} onClick={() => setOpt(o => ({ ...o, volcano: v.id }))}>{v.emoji} {v.name}</button>)}</div>
          <p>{friends.length ? `🎉 ${friends.map(f => f.name).join(', ')} joined!` : 'Waiting for friends…'}</p>
          <button className={styles.big} disabled={!friends.length} onClick={start}>🏄 Start!</button>
        </>
      )}
      <button className={styles.ghost} onClick={onBack}>← Back</button>
    </div>
  )
}

function Play({ game, onQuit, onResult, onNext, onAgain }) {
  const wrap = useRef(null)
  const [hud, setHud] = useState(null)
  const [pop, setPop] = useState(null)
  const [banner, setBanner] = useState(null)
  const [result, setResult] = useState(null)
  const resRef = useRef(onResult)
  resRef.current = onResult
  const mode = game.setup.mode
  const two = game.mode === 'local2'
  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const say = (b, ms = 2200) => { const id = Math.random(); setBanner({ ...b, id }); setTimeout(() => setBanner(x => (x?.id === id ? null : x)), ms) }
    const api = startGame({
      canvas: cv, mode: game.mode, setup: game.setup, humans: game.humans, net: game.net,
      onHud: setHud,
      onEvent: (e) => {
        if (e.type === 'trick') { const id = Math.random(); setPop({ txt: `${e.name}  +${e.pts}`, id, who: e.id }); setTimeout(() => setPop(x => (x?.id === id ? null : x)), 1500) }
        else if (e.type === 'wipeout' && game.humans.includes(e.id)) { const id = Math.random(); setPop({ txt: 'WIPEOUT! 💥', id, bad: true, who: e.id }); setTimeout(() => setPop(x => (x?.id === id ? null : x)), 1200) }
        else if (e.type === 'go') say({ big: 'GO!' }, 900)
        else if (e.type === 'breach') say({ big: '🐋 The whale is coming!', small: 'Keep surfing! Boost!' }, 1600)
        else if (e.type === 'bossTired') say({ big: `${e.name} is TIRED!`, small: 'Jump off the ramp and STOMP it! (Space in the air)' }, 3000)
        else if (e.type === 'bossHit') say({ big: 'BOOM! Direct hit!', small: e.hp > 0 ? `${e.hp} more!` : '' }, 1800)
        else if (e.type === 'bossAttack') say({ big: e.kind === 'dragon' || e.kind === 'serpent' ? '🔥 Fire wall! Find the gap or jump!' : '☄️ Incoming! Dodge!' }, 1400)
        else if (e.type === 'rescue') say({ big: `🙌 You saved ${e.name}!` }, 1500)
        else if (e.type === 'burpComing') say({ big: '🫧 BURP incoming!' }, 900)
        else if (e.type === 'gulp' || (e.type === 'caught' && game.setup.volcano === 'classic' && mode === 'escape')) say({ big: '🐋 GULP!', small: 'The whale swallowed you!!' }, 3000)
      },
      onDone: (r) => {
        const okWhy = { finish: true, boss: true, blowhole: true, swallowed: true, time: true }
        let ok = !!okWhy[r?.why]
        if (mode === 'race' && r?.place && r.place > 3) ok = false
        if (mode === 'tricks' && r?.score < 1500) ok = false
        setResult({ ...r, ok })
        resRef.current({ ...r, ok })
      },
    })
    return () => { api.destroy(); cv.remove() }
  }, [game])
  const isAdv = game.kind === 'adv'
  const nextLabel = isAdv && game.idx + 1 < ADVENTURE[game.volcano].length ? `Next: ${STAGE_NAMES[ADVENTURE[game.volcano][game.idx + 1]]}` : 'Done ▶'
  return (
    <div className={styles.play} ref={wrap}>
      {hud && hud.me.map((m, i) => m && (
        <div key={m.id} className={styles.view} style={two ? { top: i ? '50%' : 0, height: '50%' } : { top: 0, height: '100%' }}>
          <div className={styles.tl}>
            <div className={styles.hearts}>{Array.from({ length: m.maxHp }, (_, k) => <span key={k} className={k < m.hp ? '' : styles.gone}>❤️</span>)}</div>
            <div className={styles.pill}>💎 {m.gems} · ⭐ {m.score}{m.combo > 1 ? ` · x${m.combo}` : ''}</div>
            <div className={styles.boost}><i style={{ width: `${m.boost * 100}%` }} /><span>BOOST</span></div>
            {mode === 'belly' && <div className={styles.pill}>🙌 Saved {m.rescued}/{hud.rescueTotal}</div>}
          </div>
          <div className={styles.tr}>
            {mode === 'race' && <div className={styles.place}>{m.place}<small>/{m.racers}</small></div>}
            {mode === 'tricks' && <div className={styles.place}>{Math.ceil(hud.timeLeft)}<small>s</small></div>}
            {(mode === 'endless' || mode === 'escape') && <div className={styles.place}>{Math.round(m.s)}<small>m</small></div>}
            <div className={styles.speed}>{m.speed} km/h</div>
          </div>
          {['race', 'escape', 'belly', 'tricks'].includes(mode) && <div className={styles.progress}><i style={{ left: `${Math.min(100, (m.s / hud.length) * 100)}%` }}>🏄</i>{hud.others.map((o, k) => <i key={k} className={styles.other} style={{ left: `${Math.min(100, (o.s / hud.length) * 100)}%` }}>•</i>)}</div>}
          {hud.chaser && <div className={styles.chaser} data-close={hud.chaser.gap < 20 ? 1 : 0}>🐋 {hud.chaser.gap < 20 ? 'RIGHT BEHIND YOU!' : `${Math.max(0, Math.round(hud.chaser.gap))} m behind`}</div>}
          {pop && pop.who === m.id && <div key={pop.id} className={`${styles.pop} ${pop.bad ? styles.bad : ''}`}>{pop.txt}</div>}
          {!!m.finished && !result && <div className={styles.banner}><b>🏁 FINISHED!</b></div>}
        </div>
      ))}
      {hud?.boss && (
        <div className={styles.bossBar}>
          <b>{BOSSES[hud.boss.kind].emoji} {hud.boss.name}</b>
          <div className={styles.hp}>{Array.from({ length: hud.boss.maxHp }, (_, k) => <span key={k}>{k < hud.boss.hp ? '🔥' : '⚫'}</span>)}</div>
          {hud.boss.weak && <small>TIRED! Stomp it!</small>}
        </div>
      )}
      {hud?.phase === 'count' && <div className={styles.count}>{hud.count}</div>}
      {banner && <div key={banner.id} className={styles.banner}><b>{banner.big}</b>{banner.small && <span>{banner.small}</span>}</div>}
      {two && <div className={styles.split} />}
      <button className={styles.quit} onClick={onQuit}>✖ Quit</button>
      {result && (
        <div className={styles.over}>
          <div className={styles.box}>
            <h2>{resultTitle(result, mode)}</h2>
            <div className={styles.stats}>
              {result.place && <span>🏁 Place: {result.place}</span>}
              <span>⭐ {result.score}</span>
              <span>💎 +{result.gems}</span>
              {(mode === 'endless' || mode === 'escape') && <span>📏 {result.dist} m</span>}
              {mode === 'belly' && <span>🙌 Saved {result.rescued}</span>}
            </div>
            {result.why === 'swallowed' && <p>GULP! The Lava Whale swallowed you whole… now slide your way out through its belly!</p>}
            {result.why === 'blowhole' && <p>WHOOSH! You shot out of the whale's blowhole! Now it's time to beat that whale for good.</p>}
            {result.why === 'boss' && game.setup.volcano === 'blue' && <p>🏆 You beat EVERY volcano! You're the greatest lava surfer of all time!</p>}
            <div className={styles.row}>
              {(result.ok || !isAdv) && game.kind !== 'online' && <button className={styles.big} onClick={result.ok ? onNext : onAgain}>{result.ok ? nextLabel : '🔁 Again'}</button>}
              {!result.ok && isAdv && <button className={styles.big} onClick={onAgain}>🔁 Try again</button>}
              {!isAdv && game.kind !== 'online' && <button className={styles.ghost} onClick={onAgain}>🔁 Again</button>}
              <button className={styles.ghost} onClick={onQuit}>Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
function resultTitle(r, mode) {
  if (r.why === 'swallowed') return '🐋 GULP!'
  if (r.why === 'blowhole') return '💨 FREEDOM!'
  if (r.why === 'boss') return '🏆 BOSS BEATEN!'
  if (r.why === 'caught') return mode === 'endless' ? `🐋 Caught at ${r.dist} m!` : '🐋 Caught!'
  if (mode === 'race') return r.place === 1 ? '🥇 You WON!' : r.place <= 3 ? `🏁 ${['', '1st', '2nd', '3rd'][r.place]} place!` : `🏁 ${r.place}th place`
  if (mode === 'tricks') return r.ok ? '🤸 Awesome tricks!' : '🤸 Time! Try for 1500 points'
  return '🏁 Done!'
}
