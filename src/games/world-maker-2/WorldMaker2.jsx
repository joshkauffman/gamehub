// ── World Maker 2 ── designed by h dawg
// You're an alien scientist with a whole galaxy for a lab. Make planets, paint
// any land you like, spark life, and watch it evolve, build, argue, invent and
// talk back to you. Spin it all around in sketchy 3D.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './WorldMaker2.module.css'
import * as W from './sim.js'
import { MATS, MAT, PAINT, PLANET_TYPES, PRESETS, BODIES, PARTS, AGES, RESEARCH, POWERS, GODS, BATTLE } from './data.js'
import { createView } from './view.js'
import { tempAt } from './sim.js'
import { pkey, loadProfiles } from '../../hub/profiles.js'
import { hostRoom, joinRoom } from './net.js'
import { earn } from '../../hub/coins.js'

const load = () => { try { const t = localStorage.getItem(pkey(W.SAVE_KEY)); return t ? W.deserialize(t) : null } catch { return null } }
const store = (G) => { try { localStorage.setItem(pkey(W.SAVE_KEY), W.serialize(G)) } catch { /* no storage */ } }
const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6)
const BODY_EMOJI = { microbe: '🦠', blob: '🫧', quad: '🐾', biped: '🧍', fish: '🐟', bird: '🐦', bug: '🐛', robot: '🤖', fairy: '🧚', dino: '🦖' }
const TOOLS = [
  ['spin', '✋', 'Spin'], ['paint', '🖌️', 'Paint land'], ['rain', '🌧️', 'Rain'], ['snow', '❄️', 'Snow'], ['heat', '☀️', 'Heatwave'], ['lightning', '⚡', 'Lightning'],
  ['meteor', '☄️', 'Meteor'], ['quake', '🫨', 'Earthquake'], ['volcano', '🌋', 'Volcano'], ['tornado', '🌪️', 'Tornado'], ['flood', '🌊', 'Flood'],
  ['life', '🧬', 'Make life'], ['grow', '🔍', 'Grow'], ['shrink', '🔬', 'Shrink'], ['look', '👁️', 'Look'],
]
const DRAG = ['paint', 'rain', 'snow', 'heat']

export default function WorldMaker2() {
  const [G, setG] = useState(load)
  return G ? <Game start={G} onReset={() => { localStorage.removeItem(pkey(W.SAVE_KEY)); setG(null) }} /> : <Title onStart={() => { const g = W.newGalaxy(); store(g); setG(g) }} />
}
function Title({ onStart }) {
  return (
    <div className={styles.title}>
      <div className={styles.paper} />
      <h1>World Maker 3D</h1>
      <p className={styles.by}>designed by h dawg</p>
      <p>You are an alien scientist, and Professor Zib has given you a whole galaxy to experiment on. Make planets. Paint any land you want. Zap the oceans with lightning until something wiggles. Then watch your creatures evolve, get smart, build towns, invent rockets, argue with each other, and ask YOU for help.</p>
      <button className={styles.big} onClick={onStart}>🛸 Start the experiment</button>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function Game({ start, onReset }) {
  const wrap = useRef(null)
  const V = useRef(null)
  const Gr = useRef(start)
  const [, setTick] = useState(0)
  const bump = () => setTick(t => t + 1)
  const [tool, setToolS] = useState('spin')
  const toolRef = useRef('spin'); toolRef.current = tool
  const [paintMat, setPaintMat] = useState('grass')
  const [brush, setBrush] = useState(1)
  const [lifeKey, setLifeKey] = useState('p:microbe')
  const [focus, setFocus] = useState(null)
  const [modal, setModal] = useState(null)
  const [info, setInfo] = useState(null)
  const [sel, setSel] = useState(null) // a species you clicked
  const [toast, setToast] = useState(null)
  const [sure, setSure] = useState(false)
  const [seenResult, setSeenResult] = useState(null)
  const say = (t) => { const id = Math.random(); setToast({ t, id }); setTimeout(() => setToast(x => (x?.id === id ? null : x)), 3000) }
  const opt = useRef({}); opt.current = { paintMat, brush, lifeKey }
  // ── online: 'solo', or hosting / joining a friend ──
  const [net, setNetS] = useState({ role: 'solo' })
  const netRef = useRef(net)
  const setNet = (n) => { netRef.current = n; setNetS(n) }
  const soloG = useRef(start) // your own galaxy, kept safe while you visit a friend's
  // whose worlds you can change: a friend in an online battle owns 'p2' worlds
  const ownerOf = (n = netRef.current) => (n.role === 'guest' && n.mode === 'battle' ? 'p2' : 'you')
  const editable = (P) => !!P && W.canEdit(P, ownerOf())
  // every action goes through here: the host does it, a friend sends it to the host
  function act(c, then) {
    const n = netRef.current
    if (n.role === 'guest') { n.link?.send({ t: 'cmd', c, ask: !!then }); if (then) pending.current = then; return { ok: true, sent: true } }
    const r = W.applyCmd(Gr.current, c, 'you')
    then?.(r)
    bump()
    return r
  }
  const pending = useRef(null)
  const myName = () => { try { const pr = loadProfiles(); return pr.list.find(p => p.id === pr.active)?.name || 'Player' } catch { return 'Player' } }
  const slim = (r) => r && ({ ok: r.ok, why: r.why, name: r.name, size: r.size, species: r.species, mat: r.mat, blocked: r.blocked, planet: r.planet && { id: r.planet.id, name: r.planet.name } })
  // ── hosting: your galaxy, a friend joins ──
  function host(mode) {
    const link = hostRoom({
      onReady: (code) => setNet({ ...netRef.current, code }),
      onLeave: () => { if (netRef.current.mode === 'battle') W.dropP2(Gr.current); setNet({ ...netRef.current, friend: null }); say('👋 Your friend left.'); bump() },
      onMessage: (m) => {
        const n = netRef.current, g = Gr.current
        if (m.t === 'hello') {
          g.p1 = { name: myName() }; g.p2 = { name: String(m.name || 'Friend').slice(0, 14) }; if (g.p2.name === g.p1.name) g.p2.name += ' 2'
          if (n.mode === 'battle' && !g.planets.some(p => p.owner === 'p2')) W.applyCmd(g, { t: 'planet', type: 'earthy' }, 'p2')
          setNet({ ...n, friend: g.p2.name })
          n.link.send({ t: 'welcome', mode: n.mode, host: g.p1.name, g: W.serialize(g, true) })
          say(`🌐 ${g.p2.name} joined your galaxy!`)
        } else if (m.t === 'cmd') {
          const r = W.applyCmd(g, m.c, n.mode === 'battle' ? 'p2' : 'you')
          if (m.ask) n.link.send({ t: 'res', r: slim(r) })
          bump()
        }
      },
      onError: () => { say("Couldn't start online play. Check the internet and try again."); setNet({ role: 'solo' }) },
    })
    setNet({ role: 'host', mode, link, code: null, friend: null })
  }
  // ── joining a friend's galaxy (yours is kept safe until you come back) ──
  function join(code) {
    soloG.current = Gr.current
    store(Gr.current)
    let first = true
    const link = joinRoom(code, {
      onOpen: () => link.send({ t: 'hello', name: myName() }),
      onMessage: (m) => {
        if (m.t === 'welcome' || m.t === 'snap') {
          const g = W.deserialize(m.g)
          if (!g) return
          if (!first) for (const p of g.planets) p.redraw = false
          Gr.current = g
          if (m.t === 'welcome') {
            first = false
            setNet({ ...netRef.current, friend: m.host, mode: m.mode })
            setModal(null)
            const mineP = g.planets.find(p => W.canEdit(p, m.mode === 'battle' ? 'p2' : 'you'))
            setTimeout(() => go(mineP?.id ?? g.planets[0]?.id), 200)
            say(m.mode === 'battle' ? `⚔️ You joined ${m.host}'s galaxy for a god battle! This world is yours. Build it up!` : `👫 You joined ${m.host}'s galaxy. Build it together!`)
          }
          bump()
        } else if (m.t === 'res') { pending.current?.(m.r); pending.current = null; bump() }
        else if (m.t === 'gone' && m.from === 'host') leave('The host left, so you\'re back in your own galaxy.')
      },
      onClose: () => leave('The connection closed, so you\'re back in your own galaxy.'),
      onError: () => leave("Couldn't find that room. Check the code and try again."),
    })
    setNet({ role: 'guest', link, code, friend: null, mode: null })
  }
  function leave(msg) {
    const n = netRef.current
    if (n.role === 'solo') return
    netRef.current = { role: 'solo' }
    n.link?.close()
    if (n.role === 'guest') Gr.current = soloG.current
    if (n.role === 'host' && n.mode === 'battle') W.dropP2(Gr.current)
    setNet({ role: 'solo' })
    if (msg) say(msg)
    setTimeout(() => go(W.myPlanets(Gr.current)[0]?.id), 200)
  }
  const G = Gr.current
  const P = focus && W.planetById(G, focus)

  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const v = createView(cv, {
      getGalaxy: () => Gr.current, tool: () => toolRef.current, dragUse: () => DRAG.includes(toolRef.current),
      onUse: (pid, f, e, critterId, dragging) => use(pid, f, critterId, dragging),
      onPick: (pid, f, critterId) => {
        if (!V.current.focus()) { go(pid); return }
        if (critterId) { setSel(critterId); return }
        if (toolRef.current === 'spin') look(pid, f)
      },
    })
    V.current = v
    // the galaxy runs 8 times a second
    let acc = 0, last = performance.now(), raf = 0, hud = 0, saveT = 0, alive = true
    const loop = (now) => {
      if (!alive) return
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.25, (now - last) / 1000); last = now
      acc += dt; hud += dt; saveT += dt
      const n = netRef.current
      // a friend only watches the host's galaxy; the host (or you alone) runs it
      if (acc >= 0.125) { if (n.role !== 'guest') { W.step(Gr.current, acc); checkCoins() } acc = 0 }
      if (n.role === 'host' && n.friend) { n.snapT = (n.snapT || 0) + dt; if (n.snapT > 0.6) { n.snapT = 0; n.link.send({ t: 'snap', g: W.serialize(Gr.current, true), mode: n.mode }) } }
      if (hud > 0.3) { hud = 0; bump() }
      if (saveT > 15) { saveT = 0; if (n.role !== 'guest') store(Gr.current) }
    }
    raf = requestAnimationFrame(loop)
    if (import.meta.env?.DEV) window.__wm2 = { Gr, v, W, act: (c) => act(c), focus: () => V.current.focus() }
    const save = () => { if (netRef.current.role !== 'guest') store(Gr.current) }
    window.addEventListener('beforeunload', save)
    // start looking at your first planet
    setTimeout(() => go(Gr.current.planets[0]?.id), 300)
    return () => { alive = false; cancelAnimationFrame(raf); if (netRef.current.role === 'guest') Gr.current = soloG.current; save(); netRef.current.link?.close(); window.removeEventListener('beforeunload', save); v.dispose(); cv.remove() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const coinsDone = useRef({})
  function checkCoins() {
    const g = Gr.current, r = g.research
    for (const [k, n] of [['life', 10], ['smart', 20], ['space', 40], ['colony', 30]]) if (r[k] && !coinsDone.current[k]) { coinsDone.current[k] = true; earn('wm2-' + k, n) }
  }
  function go(pid) { V.current?.lookAt(pid); setFocus(pid); setSel(null); setInfo(null) }
  function setTool(t) { setToolS(t); setInfo(null) }
  function look(pid, f) {
    const P = W.planetById(Gr.current, pid)
    const town = P.towns.find(t => t.f === f)
    setInfo({ m: MATS[P.mat[f]], t: tempAt(P, f), town: town && Gr.current.civs[town.civ], f })
  }
  function use(pid, f, critterId, dragging) {
    const g = Gr.current, P = W.planetById(g, pid), t = toolRef.current, o = opt.current
    if (!P || pid !== V.current.focus()) return
    if (t === 'look' || t === 'spin') { look(pid, f); return }
    // aiming an attack in a god battle
    const theirs = g.battle && (ownerOf() === 'p2' ? g.battle.mine : g.battle.theirs)
    if (t.startsWith('b_')) { if (g.battle && pid === theirs) { act({ t: 'battle', act: t.slice(2), f }, (r) => { if (!r.ok) say(r.why === 'energy' ? 'Not enough battle energy yet. It refills over time.' : 'You need a civilization in the Castle Age or later to invade.') }); setToolS('spin') } return }
    if (!editable(P)) { say(`This isn't your world. You can only change your own worlds… unless you attack it in a god battle!`); return }
    if (dragging && !DRAG.includes(t)) return
    if (t === 'paint') act({ t: 'power', planet: pid, power: 'paint', f, opt: { mat: o.paintMat, size: o.brush } })
    else if (['rain', 'snow', 'heat', 'lightning', 'meteor', 'quake', 'volcano', 'tornado', 'flood'].includes(t)) act({ t: 'power', planet: pid, power: t, f })
    else if (t === 'life') act({ t: 'life', planet: pid, key: o.lifeKey, f }, (r) => say(r.ok ? `🧬 ${r.name} added to ${P.name}.` : `They can't live anywhere on this planet. Too hot, too cold, or wrong kind of land!`))
    else if (t === 'grow' || t === 'shrink') {
      if (!critterId) { say('Click right on a creature to make it bigger or smaller.'); return }
      act({ t: 'resize', species: critterId, grow: t === 'grow' }, (r) => r.ok && say(`${t === 'grow' ? '🔍' : '🔬'} The ${r.name} are now size ${r.size}.`))
    }
  }
  const species = P ? W.speciesOn(G, P).sort((a, b) => P.pops[b.id] - P.pops[a.id]) : []
  const civs = P ? Object.values(G.civs).filter(c => c.planet === P.id) : []
  const S = sel && G.species[sel]
  const paintable = [...PAINT, ...MATS.filter(m => m.mix && G.found['m:' + m.id]).map(m => m.id)]
  return (
    <div className={styles.root} ref={wrap}>
      <div className={styles.paper} />
      {/* top bar */}
      <div className={styles.top}>
        <div className={styles.logo}>World Maker 3D <small>by h dawg</small></div>
        <span className={styles.chip}>⚗️ {Math.floor(G.science)} science</span>
        <span className={styles.chip}>📅 Year {Math.floor(G.year).toLocaleString()}</span>
        <div className={styles.speed}>{[[0, '⏸'], [1, '▶'], [5, '⏩'], [25, '⏭']].map(([s, l]) => <button key={s} className={G.speed === s ? styles.on : ''} disabled={(!!G.battle && s > 1) || net.role === 'guest'} onClick={() => act({ t: 'speed', s })} title={G.battle && s > 1 ? 'No fast-forwarding in a god battle!' : s ? `${s * 2} years a second` : 'Pause'}>{l}</button>)}</div>
        <div className={styles.right}>
          <button onClick={() => (focus ? go(null) : null)} disabled={!focus}>🌌 Galaxy</button>
          <button onClick={() => setModal('mix')}>🧪 Mix Lab</button>
          <button onClick={() => setModal('online')} className={net.role !== 'solo' ? styles.on : ''}>🌐 {net.role === 'solo' ? 'Online' : net.friend ? 'Online ✓' : 'Waiting…'}</button>
          {net.role !== 'guest' && <button onClick={() => { W.meetGods(G); setModal('gods'); bump() }}>👽 Gods</button>}
          <button onClick={() => setModal('research')}>🔬 Research {Object.keys(G.research).length}/{RESEARCH.length}</button>
          <button onClick={() => setModal('codex')}>📖 Codex</button>
          <Link to="/">← GameHub</Link>
        </div>
      </div>
      {/* tools */}
      {focus && editable(P) && (
        <div className={styles.tools}>
          {TOOLS.map(([id, e, n]) => <button key={id} className={tool === id ? styles.on : ''} onClick={() => setTool(id)} title={n}><span>{e}</span><small>{n}</small></button>)}
        </div>
      )}
      {P && !editable(P) && !G.battle && <div className={styles.hintBar}>{(W.godInfo(G, P.owner && P.owner !== 'you' ? P.owner : 'p2') || {}).emoji} This is {P.owner && P.owner !== 'you' ? W.godInfo(G, P.owner)?.name : W.p1Name(G)}'s world. Drag to look around.</div>}
      {focus && editable(P) && tool === 'paint' && (
        <div className={styles.sub}>
          <div className={styles.swatches}>{paintable.map(id => <button key={id} className={paintMat === id ? styles.on : ''} onClick={() => setPaintMat(id)} title={MAT[id].name}><i style={{ background: hex(MAT[id].color) }} /><small>{MAT[id].name}</small></button>)}</div>
          <div className={styles.row}>Brush: {[0, 1, 2, 3].map(b => <button key={b} className={brush === b ? styles.on : ''} onClick={() => setBrush(b)}>{['•', '●', '⬤', '🟠'][b]}</button>)}</div>
          <small>Click and drag on the planet to paint. Drag on space to spin.</small>
        </div>
      )}
      {focus && editable(P) && tool === 'life' && <LifePicker G={G} pick={lifeKey} onPick={setLifeKey} onUnlock={(k) => act({ t: 'unlock', key: k }, (r) => { if (r.ok) { say(`🔓 ${PRESETS[k].name} unlocked!`); setLifeKey('p:' + k) } else say('Not enough science yet.') })} onMix={() => setModal('mix')} />}
      {focus && editable(P) && ['lightning', 'meteor', 'quake', 'volcano', 'tornado', 'flood', 'rain', 'snow', 'heat', 'grow', 'shrink', 'look', 'spin'].includes(tool) && (
        <div className={styles.hintBar}>{{
          spin: 'Drag to spin the planet. Scroll to zoom. Click a creature to see it.', lightning: 'Click to strike. Zap the ocean to spark LIFE. Zap sand to make glass.',
          meteor: 'Click where the meteor hits. Something might be living inside it…', quake: 'Click to shake the ground and raise mountains.', volcano: 'Click to make a volcano erupt.',
          tornado: 'Click to start a tornado. It wanders around tearing up forests.', flood: 'Click to flood the lowlands.', rain: 'Click and drag to rain. Rain makes deserts green and puts out fires.',
          snow: 'Click and drag to make it snow. It cools the whole planet a little.', heat: 'Click and drag for a heatwave. It melts ice and warms the planet a little.',
          grow: 'Click a creature to make its whole species BIGGER.', shrink: 'Click a creature to make its whole species smaller.', look: 'Click anywhere to look closely.',
        }[tool]}</div>
      )}

      {/* the planet */}
      {P && (
        <div className={styles.panel}>
          <h2>{PLANET_TYPES[P.type]?.emoji} {P.name}</h2>
          <div className={styles.bar}><span>🌡️</span><i style={{ left: `${(P.temp + 1) * 50}%` }} /><small>{P.temp < -0.3 ? 'Freezing' : P.temp < -0.05 ? 'Chilly' : P.temp < 0.15 ? 'Just right' : P.temp < 0.45 ? 'Warm' : 'Scorching'}</small></div>
          <small className={styles.muted}>{Math.round(W.landCount(P) / P.mat.length * 100)}% land · {Math.round(W.lifeCount(P)).toLocaleString()} living things</small>
          <h3>🧬 Life</h3>
          {species.length ? <div className={styles.list}>{species.slice(0, 12).map(s => <button key={s.id} className={`${styles.sp} ${sel === s.id ? styles.on : ''}`} onClick={() => setSel(s.id)}><i style={{ background: hex(s.color) }}>{BODY_EMOJI[s.body]}</i><b>{s.name}</b><small>{Math.round(P.pops[s.id]).toLocaleString()}</small></button>)}</div> : <p className={styles.muted}>Nothing lives here yet. Try ⚡ lightning on the ocean, or 🧬 Make life.</p>}
          {civs.length > 0 && <><h3>🏘️ Civilizations</h3><div className={styles.list}>{civs.map(c => <div key={c.id} className={styles.civ}><b>{c.name}</b><small>{AGES[c.age].emoji} {AGES[c.age].name} · {P.towns.filter(t => t.civ === c.id).length} towns · {c.mood > 0.7 ? '😄' : c.mood > 0.4 ? '🙂' : '😟'}{c.war ? ' · ⚔️ at war' : ''}</small><div className={styles.progress}><i style={{ width: `${AGES[c.age + 1] ? Math.min(100, (c.tech - AGES[c.age].tech) / (AGES[c.age + 1].tech - AGES[c.age].tech) * 100) : 100}%` }} /></div></div>)}</div></>}
        </div>
      )}
      {!focus && <Galaxy G={G} owner={ownerOf()} onGo={go} onNew={(type) => act({ t: 'planet', type }, (r) => { if (r.ok) { say(`🪐 A new world is born: ${r.planet?.name || ''}!`); if (r.planet) setTimeout(() => go(r.planet.id), 200) } else say(r.why === 'full' ? 'You have as many worlds as you can have.' : 'Not enough science for that kind of planet.') })} />}
      {net.role !== 'guest' && G.invite && !G.battle && <Invite G={G} onAccept={(pid) => { W.startBattle(G, G.invite.god, pid); bump() }} onNo={() => { G.invite = null; bump() }} />}
      {G.battle && <BattleBar G={G} side={ownerOf() === 'p2' ? 'god' : 'you'} focus={focus} onGo={go} onAct={(k) => {
        const b = G.battle, theirs = ownerOf() === 'p2' ? b.mine : b.theirs
        if (!BATTLE.actions[k].self && !['monster', 'invade'].includes(k) && focus === theirs) { setToolS('b_' + k); say(`${BATTLE.actions[k].emoji} Click where on ${W.planetById(G, theirs).name} to aim it!`); return }
        act({ t: 'battle', act: k }, (r) => { if (!r.ok) say(r.why === 'energy' ? 'Not enough battle energy yet. It refills over time.' : 'You need a civilization in the Castle Age or later to invade.') })
      }} />}
      {G.lastResult && G.lastResult.at !== seenResult && (() => {
        const r = G.lastResult, flip = ownerOf() === 'p2', won = flip ? !r.won : r.won
        const close = () => { setSeenResult(r.at); if (net.role !== 'guest') { G.lastResult = null; bump() } }
        return <Modal title={won ? '🏆 You won the god battle!' : '😤 You lost this one'} onClose={close}>
        <p>{r.human ? <>{r.p1}'s world: <b>{r.you}</b> glory · {r.p2}'s world: <b>{r.them}</b> glory</> : <>Your world: <b>{r.you}</b> glory · {GODS.find(d => d.id === r.god)?.name}'s world: <b>{r.them}</b> glory</>}</p>
        {G.lastResult.prize && <p>{PRESETS[G.lastResult.prize].emoji} You unlocked the <b>{PRESETS[G.lastResult.prize].name}</b>! Find them in 🧬 Make life.</p>}
        <button className={styles.big} onClick={close}>OK</button>
      </Modal>
      })()}
      {modal === 'online' && <Online net={net} onHost={host} onJoin={join} onLeave={() => leave('You left online play.')} onClose={() => setModal(null)} />}
      {net.role !== 'solo' && net.mode === 'battle' && net.friend && !G.battle && <div className={styles.invite}><b>⚔️ Online god battle with {net.friend}</b><small>Build up your world first: life, towns, civilizations. When you're both ready, start the battle!</small><button className={styles.big} onClick={() => act({ t: 'fight' })}>⚔️ Start the god battle!</button></div>}
      {modal === 'gods' && <Gods G={G} onClose={() => setModal(null)} onGo={(pid) => { setModal(null); go(pid) }} onFight={(gid, pid) => { W.startBattle(G, gid, pid); setModal(null); bump() }} />}
      {/* creature card */}
      {S && P && <div className={styles.card}>
        <div className={styles.cardHead}><i style={{ background: hex(S.color) }}>{BODY_EMOJI[S.body]}</i><div><b>{S.name}</b><small>{BODIES[S.body]?.name} · generation {S.gen}{S.parent && G.species[S.parent] ? ` · evolved from ${G.species[S.parent].name}` : ''}</small></div><button onClick={() => setSel(null)}>✕</button></div>
        <div className={styles.traits}><span>📏 size {S.size}</span><span>🧠 {Math.round(S.smart * 100)}% smart</span><span>🍽️ eats {S.diet}</span><span>🏠 {S.habitat === 'any' ? 'land and water' : S.habitat}</span><span>❄️ {Math.round(S.cold * 100)}%</span><span>🔥 {Math.round(S.heat * 100)}%</span><span>😠 {Math.round(S.fierce * 100)}%</span></div>
        {S.parts.length > 0 && <small>{S.parts.map(p => PARTS[p]).join(' · ')}</small>}
        <div className={styles.row}><button onClick={() => act({ t: 'resize', species: S.id, grow: true })}>🔍 Grow</button><button onClick={() => act({ t: 'resize', species: S.id, grow: false })}>🔬 Shrink</button><button onClick={() => { setLifeKey(S.id); setTool('life') }}>🧬 Put more down</button></div>
      </div>}
      {info && <div className={styles.card}><div className={styles.cardHead}><i style={{ background: hex(info.m.color) }} /><div><b>{info.m.name}</b><small>🌡️ {info.t < 0.25 ? 'cold' : info.t > 0.7 ? 'hot' : 'mild'}{info.town ? ` · a town of ${info.town.name}` : ''}</small></div><button onClick={() => setInfo(null)}>✕</button></div></div>}
      {/* requests + log */}
      <div className={styles.log}>
        {G.quests.slice(0, 2).map(q => { const qp = W.planetById(G, q.planet); return <div key={q.id} className={styles.ask}><b>🙏 {G.civs[q.civ]?.name}</b> on {qp?.name}: {q.text} {focus !== q.planet && <button onClick={() => go(q.planet)}>Go</button>}</div> })}
        {G.msgs.slice(-3).map((m, i) => <div key={i + m.txt} className={styles['m_' + m.kind] || ''}>{m.txt}</div>)}
      </div>
      {toast && <div className={styles.toast}>{toast.t}</div>}
      {modal === 'mix' && <MixLab G={G} act={act} onClose={() => setModal(null)} onMade={(r) => { if (r.species) { setLifeKey(r.species.id); setTool('life'); say(`🧪 Made the ${r.species.name}! Click a planet to put them down.`) } if (r.mat) { setPaintMat(r.mat); setTool('paint'); say(`🧪 Made ${MAT[r.mat]?.name || 'new land'}! It's in your paint box.`) } setModal(null); bump() }} />}
      {modal === 'research' && <Modal title="🔬 Professor Zib's research list" onClose={() => setModal(null)}><p className={styles.muted}>👽 "Do these experiments, junior scientist, and I'll give you science points to unlock new planets and new life."</p><div className={styles.list}>{RESEARCH.map(r => <div key={r.id} className={styles.res}><span>{G.research[r.id] ? '✅' : '⬜'}</span><span>{r.text}</span><small>+{r.reward} ⚗️</small></div>)}</div></Modal>}
      {modal === 'codex' && <Modal title="📖 Codex" onClose={() => setModal(null)}>
        <h3>Species you've discovered ({Object.values(G.species).length})</h3>
        <div className={styles.codex}>{Object.values(G.species).map(s => <div key={s.id}><i style={{ background: hex(s.color) }}>{BODY_EMOJI[s.body]}</i><b>{s.name}</b><small>gen {s.gen}{s.invented ? ' · invented' : ''}</small></div>)}</div>
        <h3>Land you've found</h3>
        <div className={styles.codex}>{MATS.filter(m => !m.mix || G.found['m:' + m.id]).map(m => <div key={m.id}><i style={{ background: hex(m.color) }} /><b>{m.name}</b></div>)}{MATS.filter(m => m.mix && !G.found['m:' + m.id]).map(m => <div key={m.id} className={styles.lock}><i>?</i><b>???</b><small>mix to find</small></div>)}</div>
        <button className={styles.ghost} onClick={() => { if (sure) onReset(); else setSure(true) }}>{sure ? '↺ Yes, really start over' : '↺ Start a brand-new galaxy'}</button>
      </Modal>}
    </div>
  )
}

function LifePicker({ G, pick, onPick, onUnlock, onMix }) {
  const mine = Object.values(G.species).filter(s => s.invented || !s.preset).slice(-16)
  return (
    <div className={styles.sub}>
      <div className={styles.lifeGrid}>{Object.entries(PRESETS).map(([k, p]) => { const ok = G.unlocked[k]; const D = p.god && GODS.find(d => d.id === p.god); return <button key={k} className={pick === 'p:' + k ? styles.on : ''} disabled={!ok && !!D} onClick={() => (ok ? onPick('p:' + k) : onUnlock(k))}><span>{ok ? p.emoji : '🔒'}</span><small>{p.name}{!ok ? (D ? ` · beat ${D.short}` : ` · ${p.cost}⚗️`) : ''}</small></button> })}</div>
      {mine.length > 0 && <><small>Your inventions and evolved species:</small><div className={styles.lifeGrid}>{mine.map(s => <button key={s.id} className={pick === s.id ? styles.on : ''} onClick={() => onPick(s.id)}><span style={{ background: hex(s.color), borderRadius: 8 }}>{BODY_EMOJI[s.body]}</span><small>{s.name}</small></button>)}</div></>}
      <div className={styles.row}><small>Click the planet to put some down.</small><button onClick={onMix}>🧪 Invent one</button></div>
    </div>
  )
}
function Online({ net, onHost, onJoin, onLeave, onClose }) {
  const [code, setCode] = useState('')
  return (
    <Modal title="🌐 Play online with a friend" onClose={onClose}>
      {net.role === 'solo' ? <>
        <p className={styles.muted}>One of you hosts, the other types in the room code. The host's galaxy is the one you play in.</p>
        <div className={styles.god}><span className={styles.godFace}>👫</span><div><b>Two gods, one world</b><small>Build the same galaxy together. You can both paint, make life and use your powers on every world you own.</small></div><div className={styles.col2}><button onClick={() => onHost('coop')}>Host</button></div></div>
        <div className={styles.god}><span className={styles.godFace}>⚔️</span><div><b>God battle online</b><small>Your friend gets their own world in your galaxy. Build up, then battle: meteors, monsters, invasions and shields!</small></div><div className={styles.col2}><button onClick={() => onHost('battle')}>Host</button></div></div>
        <div className={styles.row}><span>Join a friend:</span><input value={code} maxLength={4} placeholder="CODE" onChange={e => setCode(e.target.value.toUpperCase())} /><button disabled={code.length < 4} onClick={() => onJoin(code)}>Join</button></div>
      </> : <>
        {net.role === 'host' && <p>Room code: <b className={styles.code}>{net.code || '…'}</b> · {net.mode === 'battle' ? '⚔️ God battle' : '👫 Two gods, one world'}</p>}
        <p>{net.friend ? `✅ Playing with ${net.friend}.` : net.role === 'host' ? 'Waiting for your friend to type in the code…' : 'Connecting…'}</p>
        {net.role === 'guest' && <p className={styles.muted}>You're in your friend's galaxy. Your own galaxy is saved and waiting for you.</p>}
        <button className={styles.ghost} onClick={onLeave}>Leave online play</button>
      </>}
    </Modal>
  )
}
function Gods({ G, onClose, onGo, onFight }) {
  const mineP = W.myPlanets(G)
  const [pick, setPick] = useState(mineP[0]?.id)
  return (
    <Modal title="👽 The other gods" onClose={onClose}>
      <p className={styles.muted}>Other alien scientists have worlds in this galaxy too. Challenge them to a god battle: pick one of your worlds to fight with. Whoever's world has the most glory after {BATTLE.dur} years wins. Glory comes from life, towns and clever civilizations.</p>
      <div className={styles.row}><span>Fight with:</span>{mineP.map(p => <button key={p.id} className={pick === p.id ? styles.on : ''} onClick={() => setPick(p.id)}>{p.name} ({W.glory(G, p)})</button>)}</div>
      {GODS.map(D => { const g = G.gods?.[D.id] || {}, P = W.godPlanet(G, D.id); return (
        <div key={D.id} className={styles.god}>
          <span className={styles.godFace} style={{ background: hex(D.color) }}>{D.emoji}</span>
          <div><b>{D.name}</b> <small>{{ rival: 'Rival', friend: 'Friendly', trickster: 'Trickster' }[D.kind]} · wins {g.wins || 0} · losses {g.losses || 0}</small><p>"{D.says.hello}"</p><small>Beat them to win {PRESETS[D.prize].emoji} {PRESETS[D.prize].name}{G.unlocked[D.prize] ? ' ✓' : ''}</small></div>
          <div className={styles.col2}>{P && <button onClick={() => onGo(P.id)}>🔭 Visit</button>}<button disabled={!!G.battle || !pick} onClick={() => onFight(D.id, pick)}>⚔️ Battle!</button></div>
        </div>) })}
    </Modal>
  )
}
function Invite({ G, onAccept, onNo }) {
  const D = GODS.find(d => d.id === G.invite.god), mineP = W.myPlanets(G)
  const best = mineP.reduce((a, p) => (W.glory(G, p) > W.glory(G, a) ? p : a), mineP[0])
  return <div className={styles.invite}><b>{D.emoji} {D.name} challenges you to a god battle!</b><div className={styles.row}><button className={styles.big} onClick={() => onAccept(best.id)}>⚔️ Fight with {best.name}</button><button className={styles.ghost} onClick={onNo}>Not now</button></div></div>
}
// the battle from your side: side = 'you' (host / solo) or 'god' (a friend online)
function BattleBar({ G, side, focus, onGo, onAct }) {
  const b = G.battle, D = W.godInfo(G, b.god), other = side === 'you' ? 'god' : 'you'
  const myId = side === 'you' ? b.mine : b.theirs, theirId = side === 'you' ? b.theirs : b.mine
  const you = W.glory(G, W.planetById(G, myId)), them = W.glory(G, W.planetById(G, theirId)), tot = Math.max(1, you + them)
  const foe = side === 'you' ? `${D.emoji} ${D.name}` : `🧑‍🚀 ${W.p1Name(G)}`, foeShort = side === 'you' ? D.short : W.p1Name(G)
  return (
    <div className={styles.battle}>
      <div className={styles.row}><b>⚔️ God battle vs {foe}</b><small>{Math.max(0, Math.ceil(b.dur - b.t))} years left</small></div>
      <div className={styles.glory}><i style={{ width: `${you / tot * 100}%` }} /><span>You {you}</span><span>{them} {foeShort}</span></div>
      <div className={styles.row}><small>⚡ Battle energy</small><div className={styles.energy}><i style={{ width: `${b.energy[side] * 10}%` }} /></div><small>{Math.floor(b.energy[side])}/10</small>{b.shield[side] > 0 && <small>🛡️ shielded</small>}{b.shield[other] > 0 && <small>· they have a shield</small>}</div>
      <div className={styles.row}>{Object.entries(BATTLE.actions).map(([k, A]) => <button key={k} disabled={b.energy[side] < A.cost} onClick={() => onAct(k)} title={A.need || ''}>{A.emoji} {A.name} <small>{A.cost}</small></button>)}</div>
      <div className={styles.row}><button className={focus === myId ? styles.on : ''} onClick={() => onGo(myId)}>🏠 My world</button><button className={focus === theirId ? styles.on : ''} onClick={() => onGo(theirId)}>🎯 Their world</button></div>
    </div>
  )
}
function Galaxy({ G, owner = 'you', onGo, onNew }) {
  const mineList = G.planets.filter(p => W.canEdit(p, owner))
  return (
    <div className={styles.panel}>
      <h2>🌌 {owner === 'you' ? 'Your galaxy' : 'The galaxy'}</h2>
      <div className={styles.list}>{mineList.map(p => <button key={p.id} className={styles.sp} onClick={() => onGo(p.id)}><i>{PLANET_TYPES[p.type]?.emoji}</i><b>{p.name}</b><small>{W.speciesOn(G, p).length} species · {p.towns.length} towns</small></button>)}</div>
      <h3>👽 Other gods' worlds</h3>
      <div className={styles.list}>{G.planets.filter(p => !W.canEdit(p, owner)).map(p => <button key={p.id} className={styles.sp} onClick={() => onGo(p.id)}><i>{p.owner === 'p2' || (owner === 'p2' && W.mine(p)) ? '🧑‍🚀' : GODS.find(d => d.id === p.owner)?.emoji}</i><b>{p.name}</b><small>{W.glory(G, p)} glory</small></button>)}</div>
      <h3>➕ Make a new planet</h3>
      <div className={styles.lifeGrid}>{Object.entries(PLANET_TYPES).map(([k, T]) => <button key={k} onClick={() => onNew(k)}><span>{T.emoji}</span><small>{T.name}{!G.unlocked[k] && T.cost ? ` · ${T.cost}⚗️` : ''}</small></button>)}</div>
      <small className={styles.muted}>Drag to spin the galaxy. Click a planet to fly to it.</small>
    </div>
  )
}
// ── the mix lab: mix creatures, mix land, mix both, or design from scratch ──
function MixLab({ G, act, onClose, onMade }) {
  const [tab, setTab] = useState('mix')
  const [a, setA] = useState(null), [b, setB] = useState(null)
  const sp = Object.values(G.species)
  const lands = [...PAINT, ...MATS.filter(m => m.mix && G.found['m:' + m.id]).map(m => m.id)]
  function mix() {
    if (!a || !b) return
    const [ta, ia] = a.split(/:(.*)/s), [tb, ib] = b.split(/:(.*)/s)
    const done = (r) => onMade({ species: r.species && G.species[r.species] ? G.species[r.species] : r.species ? { id: r.species, name: 'new creature' } : null, mat: r.mat })
    if (ta === 's' && tb === 's') act({ t: 'mix', kind: 'ss', a: ia, b: ib }, done)
    else if (ta === 'm' && tb === 'm') act({ t: 'mix', kind: 'mm', a: ia, b: ib }, done)
    else { const sId = ta === 's' ? ia : ib, mId = ta === 'm' ? ia : ib; act({ t: 'mix', kind: 'sm', a: sId, b: mId }, done) }
  }
  return (
    <Modal title="🧪 Mix Lab" onClose={onClose}>
      <div className={styles.row}><button className={tab === 'mix' ? styles.on : ''} onClick={() => setTab('mix')}>Mix two things</button><button className={tab === 'design' ? styles.on : ''} onClick={() => setTab('design')}>Design a creature</button></div>
      {tab === 'mix' ? <>
        <p className={styles.muted}>Mix two creatures into a hybrid, a creature with land to change it (lava makes it fireproof, ice gives fur…), or two kinds of land into something new. Some mixes are secret discoveries!</p>
        <div className={styles.mixRow}><Thing v={a} set={setA} label="Thing 1" sp={sp} lands={lands} /><span className={styles.plus}>+</span><Thing v={b} set={setB} label="Thing 2" sp={sp} lands={lands} /></div>
        <button className={styles.big} disabled={!a || !b} onClick={mix}>🧪 MIX!</button>
      </> : <Designer onMade={(o) => act({ t: 'mix', kind: 'invent', o }, (r) => onMade({ species: G.species[r.species] || { id: r.species, name: o.name } }))} />}
    </Modal>
  )
}
// (kept outside the Mix Lab so the dropdown doesn't get rebuilt while you're choosing)
function Thing({ v, set, label, sp, lands }) {
  return (
    <div className={styles.slot}><b>{label}</b>
      <select value={v || ''} onChange={e => set(e.target.value || null)}>
        <option value="">Choose…</option>
        <optgroup label="Life">{sp.map(s => <option key={s.id} value={'s:' + s.id}>{BODY_EMOJI[s.body]} {s.name}</option>)}</optgroup>
        <optgroup label="Land">{lands.map(m => <option key={m} value={'m:' + m}>{MAT[m].name}</option>)}</optgroup>
      </select>
    </div>
  )
}
const COLORS = [0xff5a5a, 0xffa03a, 0xffe14a, 0x5ad86a, 0x3ad8c8, 0x5a8aff, 0xb86aff, 0xff8ad8, 0xf4f0e8, 0x6a5a4a, 0x3a3a4a]
function Designer({ onMade }) {
  const [o, setO] = useState({ name: '', body: 'quad', color: COLORS[3], parts: [], habitat: 'land', diet: 'plants', size: 1 })
  const up = (k, v) => setO(x => ({ ...x, [k]: v }))
  return (
    <>
      <div className={styles.row}><span>Name:</span><input value={o.name} maxLength={18} placeholder="Name your creature" onChange={e => up('name', e.target.value)} /></div>
      <div className={styles.row}><span>Body:</span>{Object.entries(BODIES).map(([k, B]) => <button key={k} className={o.body === k ? styles.on : ''} onClick={() => up('body', k)}>{BODY_EMOJI[k]} {B.name}</button>)}</div>
      <div className={styles.row}><span>Color:</span>{COLORS.map(c => <button key={c} className={`${styles.col} ${o.color === c ? styles.on : ''}`} style={{ background: hex(c) }} onClick={() => up('color', c)} />)}</div>
      <div className={styles.row}><span>Parts (up to 5):</span>{Object.entries(PARTS).map(([k, n]) => <button key={k} className={o.parts.includes(k) ? styles.on : ''} onClick={() => up('parts', o.parts.includes(k) ? o.parts.filter(p => p !== k) : o.parts.length < 5 ? [...o.parts, k] : o.parts)}>{n}</button>)}</div>
      <div className={styles.row}><span>Lives:</span>{[['land', 'On land'], ['water', 'In water'], ['air', 'In the air'], ['any', 'Anywhere']].map(([k, n]) => <button key={k} className={o.habitat === k ? styles.on : ''} onClick={() => up('habitat', k)}>{n}</button>)}</div>
      <div className={styles.row}><span>Eats:</span>{[['plants', '🌿 Plants'], ['meat', '🍖 Other creatures'], ['rocks', '🪨 Rocks'], ['anything', '🍽️ Anything']].map(([k, n]) => <button key={k} className={o.diet === k ? styles.on : ''} onClick={() => up('diet', k)}>{n}</button>)}</div>
      <div className={styles.row}><span>Size:</span>{[0.5, 1, 2, 3].map(s => <button key={s} className={o.size === s ? styles.on : ''} onClick={() => up('size', s)}>{['Tiny', 'Normal', 'Big', 'HUGE'][[0.5, 1, 2, 3].indexOf(s)]}</button>)}</div>
      <button className={styles.big} onClick={() => onMade({ ...o, name: o.name.trim() || 'Mystery critter', base: o.body === 'biped' ? 'people' : o.body === 'robot' ? 'robot' : 'animal', smart: ['biped', 'robot', 'fairy'].includes(o.body) ? 0.4 : 0.1, cold: 0.45, heat: 0.45, fierce: o.diet === 'meat' ? 0.7 : 0.15 })}>✨ Invent it</button>
    </>
  )
}
function Modal({ title, onClose, children }) {
  return (
    <div className={styles.modalWrap} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.cardHead}><b>{title}</b><button onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  )
}
export { POWERS }
