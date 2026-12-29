// ── From Caves to Cosmos (designed by pdawg): grow a tribe of cave people into a space empire ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './CavesToCosmos.module.css'
import { createGame } from './game.js'
import { AGES, BUILDINGS, INVENTIONS, RES, PLANETS, newSave } from './data.js'
import { pkey } from '../../hub/profiles.js'
import { earn } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const KEY = () => pkey('caves-to-cosmos-v1')
const load = () => { try { return JSON.parse(localStorage.getItem(KEY())) } catch { return null } }
const store = (s) => { try { localStorage.setItem(KEY(), JSON.stringify(s)) } catch { /* full */ } }
const fmt = (n) => (n >= 10000 ? Math.round(n / 1000) + 'k' : Math.floor(n).toLocaleString())
const TIPS = [
  { test: (s) => s.buildings.some(b => b.type === 'woodcutter'), text: '🪓 Build a Woodcutter next to the forest (the dark green trees) for wood.' },
  { test: (s) => s.buildings.some(b => b.type === 'gatherer'), text: '🫐 Build Berry Gatherers next to the red berry bushes so your tribe has food.' },
  { test: (s) => s.buildings.filter(b => b.type === 'house').length >= 2, text: '🏠 Build 2 Homes so your tribe can grow.' },
  { test: (s) => s.buildings.some(b => b.type === 'campfire'), text: '🔥 Build a Campfire. People tell stories there and get 💡 ideas!' },
  { test: (s) => s.inv.fire, text: '💡 Open Inventions and invent Fire!' },
  { test: (s) => s.age >= 1, text: '🏺 Invent everything in the Stone Age, then move to the Bronze Age. Watch your homes evolve!' },
]

export default function CavesToCosmos() {
  const [save, setSave] = useState(load)
  const [name, setName] = useState('')
  const [playing, setPlaying] = useState(false)
  if (playing && save) return <Play save={save} onExit={() => { setSave(load()); setPlaying(false) }} />
  return (
    <div className={styles.title}>
      <Link to="/" className={styles.back}>← GameHub</Link>
      <div className={styles.titleBox}>
        <p className={styles.kicker}>A civilization builder · designed by pdawg</p>
        <h1>From Caves <span>to Cosmos</span></h1>
        <p className={styles.lede}>Start with a tiny tribe of cave people on an island. Gather food, chop wood, build homes and invent new things. Evolve your town through the ages, from huts to castles, and someday… to the stars! 🚀</p>
        <div className={styles.ages}>{AGES.map(a => <span key={a.id} className={a.soon ? styles.soon : ''} title={a.desc}>{a.emoji}<small>{a.name}</small></span>)}</div>
        {save && <button className={styles.big} onClick={() => setPlaying(true)}>▶ Keep playing <b>{save.name}</b> <small>{AGES[save.age].emoji} {AGES[save.age].name} · {save.pop} people</small></button>}
        <div className={styles.newGame}>
          <label>Name your tribe <input id="cc-name" maxLength={20} value={name} onChange={e => setName(e.target.value)} placeholder="The Rock Stars" /></label>
          <button className={save ? styles.ghost : styles.big} onClick={() => { const s = newSave(name.trim() || 'The Rock Stars'); store(s); setSave(s); setPlaying(true) }}>🪨 Start a new tribe{save ? ' (starts over)' : ''}</button>
        </div>
        <p className={styles.keys}>Drag to move around · scroll to zoom · right-drag or <kbd>Q</kbd>/<kbd>E</kbd> to turn · <kbd>R</kbd> rotates a building · hold <kbd>Shift</kbd> to build lots · <kbd>Space</kbd> pause</p>
        {UNLOCK_ALL && <p className={styles.dev}>🔓 Localhost: every building is unlocked and free.</p>}
        <p className={styles.small}>9 ages, 8 giant wonders, 6 planets to colonize, 3 other nations to befriend (or battle), and surprises like golden ages, festivals, fires, floods, storms and meteors!</p>
      </div>
    </div>
  )
}

function Play({ save, onExit }) {
  const mount = useRef(null), game = useRef(null)
  const [hud, setHud] = useState(null)
  const [build, setBuild] = useState(null)
  const [sel, setSel] = useState(null)
  const [panel, setPanel] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [ageUp, setAgeUp] = useState(null)
  const [tab, setTab] = useState('now')
  const [party, setParty] = useState(null) // a wonder, a colony, or the whole empire
  const [ev, setEv] = useState(null) // a surprise event
  const [, force] = useState(0)
  const S = save
  const say = (text) => { const id = Math.random(); setMsgs(m => [...m.slice(-3), { id, text }]); setTimeout(() => setMsgs(m => m.filter(x => x.id !== id)), 5000) }
  useEffect(() => {
    const g = createGame(mount.current, S, (e) => {
      if (e.type === 'hud') setHud(e.hud)
      else if (e.type === 'save') store(S)
      else if (e.type === 'msg') say(e.text)
      else if (e.type === 'build') setBuild(e.build)
      else if (e.type === 'select') setSel(e.id)
      else if (e.type === 'built') { force(n => n + 1); if (e.wonder) { setParty({ kind: 'wonder', b: e.b }); earn('cosmos-wonder-' + e.b, 5) } }
      else if (e.type === 'colony') { const P = PLANETS.find(x => x.id === e.id); say(`🎉 Your rocket landed! ${P.e} ${P.name} is now your colony. It sends supplies home every minute.`); earn('cosmos-colony-' + e.id, 5); force(n => n + 1) }
      else if (e.type === 'empire') { setParty({ kind: 'empire' }); earn('cosmos-empire', 50) }
      else if (e.type === 'event') { if (e.ev.quick) say(`${e.ev.e} ${e.ev.title} ${e.ev.text}`); else setEv(e.ev) }
      else if (e.type === 'battle') setEv({ e: e.win ? '🏆' : '🛡️', title: e.win ? 'Victory!' : 'Not this time…', text: e.text })
      else if (e.type === 'age') { setAgeUp(e.age); earn('cosmos-age-' + e.age, 5); force(n => n + 1) }
    })
    game.current = g
    if (import.meta.env.DEV) window.__cosmos = g
    return () => { g.dispose(); store(S) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const h = hud, A = AGES[S.age]
  const tip = S.age < 2 ? TIPS.find(t => !t.test(S)) : null
  const selB = sel !== null ? S.buildings.find(b => b.id === sel) : null
  const pickBuild = (t) => { game.current.setBuild(build === t ? null : t); setSel(null) }
  return (
    <div className={styles.play}>
      <div ref={mount} className={styles.mount} />
      {h && <>
        <div className={styles.top}>
          <span className={styles.age}>{A.emoji} {A.name}</span>
          {Object.entries(RES).filter(([, r]) => !r.from || S.age >= r.from).map(([k, r]) => <span key={k} className={styles.res} title={r.name}>{r.e} {fmt(h.res[k])} <small className={h.rate[k] < 0 ? styles.neg : styles.pos}>{h.rate[k] >= 0 ? '+' : ''}{Math.round(h.rate[k])}/min</small></span>)}
          <span className={styles.res} title="People / room in homes">👥 {h.pop}/{h.cap}{h.idle > 0 ? <small className={styles.pos}> {h.idle} free</small> : null}</span>
          <span className={styles.res} title="Happiness">{h.happy >= 70 ? '😄' : h.happy >= 40 ? '🙂' : '😟'} {h.happy}%</span>
        </div>
        <div className={styles.side}>
          <button className={panel === 'inv' ? styles.on : ''} onClick={() => setPanel(panel === 'inv' ? null : 'inv')}>💡 Inventions</button>
          <button className={panel === 'nations' ? styles.on : ''} onClick={() => setPanel(panel === 'nations' ? null : 'nations')}>🌍 Nations</button>
          {S.age >= 8 && <button className={panel === 'space' ? styles.on : ''} onClick={() => setPanel(panel === 'space' ? null : 'space')}>🪐 Planets</button>}
          <button onClick={() => game.current.togglePause()}>{h.paused ? '▶ Play' : '⏸ Pause'}</button>
          {[1, 2, 3].map(s => <button key={s} className={h.speed === s && !h.paused ? styles.on : ''} onClick={() => game.current.setSpeed(s)}>{'▶'.repeat(s)}</button>)}
          <button onClick={() => { store(S); onExit() }}>🏠 Menu</button>
        </div>
        {tip && !panel && <div className={styles.tip}><b>Next</b>{tip.text}</div>}
        {build && <div className={styles.buildHint}>Placing {BUILDINGS[build].emoji} {BUILDINGS[build].name}{h.hoverBuild ? (h.hoverBuild.ok ? ' · ✅ click to build here' : ' · 🚫 not here') : ''}{h.hoverBuild && h.hoverBuild.near !== null ? ` · ${h.hoverBuild.near} ${BUILDINGS[build].near} tiles nearby${h.hoverBuild.near === 0 ? ' (it won\'t make anything here!)' : ''}` : ''} · <kbd>R</kbd> turn · right-click cancel</div>}
        <div className={styles.tabs}>{[['now', `${A.emoji} This age`], ['old', '📦 Older'], ['wonder', '🌟 Wonders']].map(([k, l]) => <button key={k} className={tab === k ? styles.on : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        {(h.effects?.length > 0 || h.fires > 0 || h.broken > 0) && <div className={styles.chips}>{h.fires > 0 && <span className={styles.alert}>🔥 {h.fires} fire{h.fires > 1 ? 's' : ''}! Click the burning building!</span>}{h.broken > 0 && <span>🔧 {h.broken} broken (click to fix)</span>}{h.effects.map(e => <span key={e.name}>{e.name} · {e.left}s</span>)}</div>}
        {h.res && S.age >= 4 && h.power < 1 && <div className={styles.power}>⚡ Not enough energy! Buildings that need power are slowing down. Build a power plant.</div>}
        <div className={styles.bar}>{Object.entries(BUILDINGS).filter(([k, d]) => tab === 'wonder' ? d.wonder && d.age <= S.age + 1 : !d.wonder && (tab === 'now' ? (d.age === S.age || d.age === S.age + 1 || (k === 'house')) : d.age < S.age)).map(([k, d]) => { const ok = game.current?.unlocked(k), cost = game.current?.costOf(k) || d.cost, afford = game.current?.canPay(cost); return <button key={k} disabled={!ok} className={`${styles.bBtn} ${build === k ? styles.on : ''} ${!afford ? styles.poor : ''}`} onClick={() => pickBuild(k)} title={d.desc}><span>{ok ? d.emoji : '🔒'}</span><b>{d.name}</b><small>{ok ? Object.entries(cost).map(([r, v]) => `${RES[r].e}${v}`).join(' ') || 'free' : d.age > S.age ? AGES[d.age].name : `invent ${INVENTIONS.find(v => v.id === d.need)?.name}`}</small></button> })}</div>
        {selB && <div className={styles.info}>
          <b>{BUILDINGS[selB.type].emoji} {BUILDINGS[selB.type].name}</b>
          <p>{BUILDINGS[selB.type].desc}</p>
          {BUILDINGS[selB.type].jobs && <p>👷 Workers: {h.workers[selB.id] || 0}/{BUILDINGS[selB.type].jobs}{(h.workers[selB.id] || 0) < BUILDINGS[selB.type].jobs ? ' · needs more people!' : ''}</p>}
          {selB.near !== null && selB.near !== undefined && <p>{selB.near === 0 ? `⚠️ No ${BUILDINGS[selB.type].near} nearby, so it can't make anything.` : `🌲 ${Math.round(selB.near * 100)}% as good as it can be (more ${BUILDINGS[selB.type].near} nearby = better).`}</p>}
          {BUILDINGS[selB.type].pop && <p>🛏️ Room for {BUILDINGS[selB.type].pop + (selB.type === 'house' ? S.age : 0)} people</p>}
          {selB.broken && <p>💔 It's broken and doesn't work. Fix it to get it going again!</p>}
          {selB.flooded > 0 && <p>🌊 Flooded! It'll work again when the water goes down.</p>}
          {BUILDINGS[selB.type].army && <p>⚔️ Army strength from here: {(h.workers[selB.id] || 0) * BUILDINGS[selB.type].army * (S.age + 1)}</p>}
          <div className={styles.row}>{selB.broken && <button onClick={() => { const r = game.current.repair(selB.id); if (!r.ok) say(r.why); else { say('🔧 Fixed!'); force(n => n + 1) } }}>🔧 Fix it</button>}<button onClick={() => { game.current.demolish(selB.id); setSel(null) }}>🧨 Knock down (get half back)</button><button onClick={() => setSel(null)}>✕</button></div>
        </div>}
      </>}
      <div className={styles.msgs}>{msgs.map(m => <div key={m.id}>{m.text}</div>)}</div>
      {panel === 'inv' && <Inventions S={S} game={game} close={() => setPanel(null)} say={say} />}
      {panel === 'nations' && h && <Nations h={h} S={S} game={game} close={() => setPanel(null)} say={say} />}
      {ev && <div className={styles.wrap}><div className={styles.ageCard}><span>{ev.e}</span><h2>{ev.title}</h2><p>{ev.text}</p>{ev.choices ? <div className={styles.row}>{ev.choices.map(c => <button key={c.id} className={styles.big} onClick={() => { game.current.choose(c.id); setEv(null) }}>{c.label}</button>)}</div> : <button className={styles.big} onClick={() => setEv(null)}>OK!</button>}</div></div>}
      {panel === 'space' && <Space S={S} game={game} close={() => setPanel(null)} say={say} />}
      {party && <div className={styles.wrap} onClick={() => setParty(null)}><div className={styles.ageCard}>{party.kind === 'wonder' ? <><span>{BUILDINGS[party.b].emoji}</span><h2>You built a WONDER!</h2><p><b>{BUILDINGS[party.b].name}</b></p><p>{BUILDINGS[party.b].desc}</p><p>🎆 Your people are throwing a giant party!</p></> : <><span>🌌</span><h2>GALAXY EMPIRE!</h2><p>{S.name} grew from a tiny cave tribe into an empire across 6 planets. You did it!</p><p>🪙 +50 GameHub coins</p></>}<button className={styles.big} onClick={() => setParty(null)}>Awesome!</button></div></div>}
      {ageUp !== null && <div className={styles.wrap} onClick={() => setAgeUp(null)}><div className={styles.ageCard}><span>{AGES[ageUp].emoji}</span><h2>Welcome to the {AGES[ageUp].name}!</h2><p>{AGES[ageUp].desc}</p><p>Your homes and buildings evolved! New buildings and inventions are ready.</p><button className={styles.big} onClick={() => setAgeUp(null)}>Let's go!</button></div></div>}
    </div>
  )
}

function Inventions({ S, game, close, say }) {
  const [, f] = useState(0)
  return (
    <div className={styles.wrap} onClick={close}><div className={styles.panel} onClick={e => e.stopPropagation()}>
      <div className={styles.panelHead}><h2>💡 Inventions</h2><span>You have 💡 {fmt(S.res.ideas)} ideas</span><button onClick={close}>✕</button></div>
      {AGES.slice(0, Math.min(AGES.length, S.age + 2)).map(A => { const list = INVENTIONS.filter(v => v.age === A.id); if (!list.length) return null; return <div key={A.id} className={styles.ageRow}>
        <h3>{A.emoji} {A.name}{A.id > S.age ? ' (next!)' : ''}</h3>
        <div className={styles.invs}>{list.map(v => { const done = S.inv[v.id], locked = v.age > S.age || (v.needs && !v.needs.every(n => S.inv[n])) || v.soon; return <button key={v.id} className={`${styles.inv} ${done ? styles.done : ''} ${v.next !== undefined ? styles.ageInv : ''} ${locked && !done ? styles.locked : ''}`} disabled={done} onClick={() => { const r = game.current.research(v.id); if (r.ok) { f(n => n + 1); say(`💡 You invented ${v.name}!`); if (v.next !== undefined) close() } else say(r.why) }}>
          <span>{v.emoji}</span><b>{v.name}</b><small>{v.desc}</small>
          <em>{done ? '✅ invented' : v.soon ? '🔜 Part 2' : `💡 ${UNLOCK_ALL ? 0 : v.cost}${v.cost2 ? ' + ' + Object.entries(v.cost2).map(([k, x]) => `${RES[k].e}${UNLOCK_ALL ? 0 : x}`).join(' ') : ''}`}</em>
        </button> })}</div>
      </div> })}
    </div></div>
  )
}

function Space({ S, game, close, say }) {
  const [, f] = useState(0)
  const flying = Object.entries(S.colony || {}).find(([, c]) => !c.done)
  return (
    <div className={styles.wrap} onClick={close}><div className={styles.panel} onClick={e => e.stopPropagation()}>
      <div className={styles.panelHead}><h2>🪐 Planets</h2><span>{Object.values(S.colony || {}).filter(c => c.done).length} of {PLANETS.length} colonized</span><button onClick={close}>✕</button></div>
      {!S.buildings.some(b => b.type === 'launchpad') && <p>🚀 Build a <b>Rocket Launchpad</b> first (invent Big Rockets).</p>}
      {flying && <p>🚀 A rocket is flying to {PLANETS.find(p => p.id === flying[0]).name}… {Math.ceil(flying[1].t)} seconds to go!</p>}
      <div className={styles.invs}>{PLANETS.map(P => { const c = S.colony?.[P.id]; return <button key={P.id} className={`${styles.inv} ${c?.done ? styles.done : ''}`} disabled={!!c} onClick={() => { const r = game.current.colonize(P.id); if (r.ok) { f(n => n + 1); close() } else say(r.why) }}>
        <span>{P.e}</span><b>{P.name}</b><small>Sends home {Object.entries(P.gives).map(([k, v]) => `${RES[k].e}${v}`).join(' ')} a minute</small>
        <em>{c?.done ? '✅ your colony' : c ? '🚀 on the way…' : Object.entries(P.cost).map(([k, v]) => `${RES[k].e}${UNLOCK_ALL ? 0 : v}`).join(' ')}</em>
      </button> })}</div>
    </div></div>
  )
}

function Nations({ h, S, game, close, say }) {
  const [, f] = useState(0)
  const [give, setGive] = useState('food')
  const [get, setGet] = useState('gold')
  const amt = 50 * (S.age + 1)
  const res = Object.entries(RES).filter(([, r]) => !r.from || S.age >= r.from).map(([k]) => k).filter(k => k !== 'ideas')
  const r = (x, good) => { if (x.ok) { if (good) say(good) } else say(x.why); f(n => n + 1) }
  return (
    <div className={styles.wrap} onClick={close}><div className={styles.panel} onClick={e => e.stopPropagation()}>
      <div className={styles.panelHead}><h2>🌍 Other nations</h2><span>⚔️ Your army: {h.army} · 🛡️ Defense: {h.defense}</span><button onClick={close}>✕</button></div>
      <p className={styles.small}>You can see their islands across the sea! Gifts and trades make them like you. Friends send gold every minute, and best friends make everything 5% better. If they get angry, they might attack!</p>
      <div className={styles.row}><span className={styles.small}>Trades: give</span><select value={give} onChange={e => setGive(e.target.value)}>{res.map(k => <option key={k} value={k}>{RES[k].e} {RES[k].name}</option>)}</select><span className={styles.small}>for</span><select value={get} onChange={e => setGet(e.target.value)}>{res.map(k => <option key={k} value={k}>{RES[k].e} {RES[k].name}</option>)}</select><span className={styles.small}>({amt} at a time)</span></div>
      {h.nations.map(n => <div key={n.id} className={styles.nation}>
        <div className={styles.natHead}><span className={styles.natE}>{n.e}</span><div><b>{n.name}</b><small>{n.leader} · {AGES[n.age].emoji} {AGES[n.age].name} · ⚔️ army {n.army}</small></div><span className={styles.mood}>{n.moodName.e} {n.moodName.name}</span></div>
        <div className={styles.moodBar}><i style={{ width: `${(n.mood + 100) / 2}%`, background: n.mood >= 40 ? '#3aa84a' : n.mood >= -20 ? '#f2b636' : '#c8452f' }} /></div>
        <small>They love {RES[n.likes].e} {n.likes}!</small>
        <div className={styles.row}>
          <button onClick={() => r(game.current.gift(n.id, n.likes, amt))}>🎁 Gift {amt} {RES[n.likes].e}</button>
          <button onClick={() => r(game.current.gift(n.id, 'gold', amt))}>🎁 Gift {amt} 🪙</button>
          <button onClick={() => r(game.current.trade(n.id, give, get, amt))} disabled={give === get}>🤝 Trade</button>
          {!n.friend ? <button onClick={() => r(game.current.treaty(n.id))}>📜 Be friends</button> : <span className={styles.small}>📜 Friends!</span>}
          <button className={styles.danger} onClick={() => { r(game.current.attack(n.id)); close() }}>⚔️ Battle</button>
        </div>
      </div>)}
    </div></div>
  )
}
