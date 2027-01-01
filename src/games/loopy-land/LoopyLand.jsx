// ── Loopy Land: build a theme park with more and more IMPOSSIBLE roller coasters ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './LoopyLand.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { createGame, newPark, pieceCost, TIERS, PIECES } from './game.js'
import { PIECE_ORDER } from './pieces.js'
import { BUILDS, RIDE_LIST, STALL_LIST, DECOR_LIST, THEMES, THEME_LIST } from './park.js'
import { COASTER_COLORS } from './game.js'

const KEY = () => pkey('loopy-land')
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY())); return s && s.v === 1 ? s : null } catch { return null } }
const store = (S) => { try { localStorage.setItem(KEY(), JSON.stringify(S)) } catch { /* full */ } }
const money = (n) => '$' + Math.round(n).toLocaleString()

export default function LoopyLand() {
  const [screen, setScreen] = useState('title')
  const [saved, setSaved] = useState(load)
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.title}>
          <h1 className={styles.logo}><span>LOOPY</span><span>LAND</span></h1>
          <p>Build your own theme park! Lay paths, add rides and snacks, and make guests happy. Then build roller coasters piece by piece, and make them more and more <b>IMPOSSIBLE</b>: loops, launches, jumps over gaps, and portals into the sky. Then ride them yourself!</p>
          <div className={styles.row}>
            {saved && <button className={styles.big} onClick={() => { unlockAudio(); sfx('click'); setScreen('play') }}>Keep building (day {saved.day})</button>}
            <button className={saved ? styles.alt : styles.big} onClick={() => { if (saved && !window.confirm('Start a brand new park? Your old park will be gone.')) return; unlockAudio(); sfx('click'); const p = newPark(); store(p); setSaved(p); setScreen('play') }}>New park</button>
          </div>
          <div className={styles.how}>
            <span><b>Drag with the right mouse button</b> to turn the camera, <b>scroll</b> to zoom, <b>W A S D</b> to move around.</span>
            <span><b>R</b> turns things before you build them. <b>Esc</b> stops building (or gets you off a ride).</span>
          </div>
          <Link to="/" className={styles.link}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'play' && <Park start={saved || newPark()} onQuit={(S) => { setSaved(S); setScreen('title') }} />}
    </div>
  )
}

function Park({ start, onQuit }) {
  const ref = useRef(null), api = useRef(null)
  const [hud, setHud] = useState(null), [tool, setTool] = useState(null), [palette, setPalette] = useState(null), [sel, setSel] = useState(null), [builder, setBuilder] = useState(null), [riding, setRiding] = useState(false), [lab, setLab] = useState(false), [tab, setTab] = useState(0), [staffOpen, setStaffOpen] = useState(false), [theme, setTheme] = useState('pirate')
  useEffect(() => {
    const S = JSON.parse(JSON.stringify(start))
    const A = createGame(ref.current, S, {
      free: UNLOCK_ALL, save: store, sound: (k) => sfx(k),
      hud: setHud, select: setSel, builder: setBuilder, riding: setRiding, tool: setTool,
    })
    api.current = A; window.__loopy = A
    return () => { A.dispose(); window.__loopy = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!hud) return; if (hud.rating >= 700 && hud.guests >= 50) earn('loopy:great-park', 5); if (hud.guests >= 200) earn('loopy:200-guests', 8) }, [hud?.guests]) // eslint-disable-line
  const A = api.current
  const pickTool = (t) => { sfx('click'); const next = tool === t ? null : t; setTool(next); A.setTool(next); if (t !== 'path' && t !== 'erase' && t !== 'coaster') setPalette(null) }
  const S = A?.S
  return (
    <div className={styles.wrap}>
      <canvas ref={ref} className={styles.canvas} />
      {hud && !riding && <>
        <div className={styles.top}>
          <span className={styles.money}>{money(hud.money)}</span>
          <span>{hud.guests} guests</span>
          <span className={styles.rating}>Park rating <b>{hud.rating}</b></span>
          <span className={hud.weather === 'rain' ? styles.rainIco : hud.weather === 'cloud' ? styles.cloudIco : hud.night ? styles.moon : styles.sun} />{hud.clock}<small>Day {hud.day}{hud.weather === 'rain' ? ' · Rain!' : ''}</small>
          {hud.broken > 0 && <span className={styles.brokenTag}>{hud.broken} broken</span>}
          {hud.litter > 20 && <span className={styles.brokenTag}>Dirty paths!</span>}
          <span className={styles.speeds}>{[0, 1, 2, 4].map(s => <button key={s} className={hud.speed === s ? styles.on : ''} onClick={() => A.setSpeed(s)}>{s === 0 ? 'Pause' : `${s}x`}</button>)}</span>
          <button className={styles.small} onClick={() => { A.save(); onQuit(A.S) }}>Save and quit</button>
        </div>
        <div className={builder ? `${styles.msgs} ${styles.msgsRight}` : styles.msgs}>{hud.msgs.map((m, i) => <div key={i + m}>{m}</div>)}</div>
        {hud.top.length > 0 && !builder && <div className={styles.thoughts}><b>What guests are thinking</b>{hud.top.map(([t, n]) => <span key={t}>{n > 1 ? `${n} guests: ` : ''}"{t}"</span>)}</div>}
        {!builder && (
          <div className={styles.bar}>
            <button className={tool === 'path' ? styles.toolOn : styles.tool} onClick={() => pickTool('path')}><i className={styles.icoPath} />Paths <small>$10</small></button>
            <button className={palette === 'rides' ? styles.toolOn : styles.tool} onClick={() => setPalette(palette === 'rides' ? null : 'rides')}><i className={styles.icoRide} />Rides</button>
            <button className={tool === 'coaster' ? styles.toolOn : styles.tool} onClick={() => pickTool('coaster')}><i className={styles.icoCoaster} />Roller coaster</button>
            <button className={palette === 'stalls' ? styles.toolOn : styles.tool} onClick={() => setPalette(palette === 'stalls' ? null : 'stalls')}><i className={styles.icoFood} />Food and stalls</button>
            <button className={palette === 'decor' ? styles.toolOn : styles.tool} onClick={() => setPalette(palette === 'decor' ? null : 'decor')}><i className={styles.icoTree} />Scenery</button>
            <button className={palette === 'themes' ? styles.toolOn : styles.tool} onClick={() => setPalette(palette === 'themes' ? null : 'themes')}><i className={styles.icoTheme} />Themes</button>
            <button className={staffOpen ? styles.toolOn : styles.tool} onClick={() => setStaffOpen(!staffOpen)}><i className={styles.icoStaff} />Staff</button>
            <button className={tool === 'erase' ? styles.toolOn : styles.tool} onClick={() => pickTool('erase')}><i className={styles.icoErase} />Remove</button>
            <button className={styles.tool} onClick={() => setLab(true)}><i className={styles.icoLab} />Coaster Lab</button>
          </div>
        )}
        {tool && !builder && <div className={styles.hint}>{tool === 'path' ? 'Click and drag to lay paths.' : tool === 'erase' ? 'Click paths or buildings to remove them.' : tool === 'coaster' ? 'Click to place the coaster station (6 tiles). Press R to turn it.' : `Click to build the ${BUILDS[tool]?.name}. Press R to turn it.`}</div>}
        {palette === 'themes' && !builder && <div className={styles.themeTabs}>{Object.entries(THEMES).map(([k, n]) => <button key={k} className={theme === k ? styles.tabOn : styles.tab} onClick={() => setTheme(k)}>{n}</button>)}<small>Put 3 of the same theme close together to make a themed area!</small></div>}
        {palette && !builder && (
          <div className={styles.palette}>{(palette === 'rides' ? RIDE_LIST : palette === 'stalls' ? STALL_LIST : palette === 'themes' ? THEME_LIST[theme] : DECOR_LIST).map(id => { const B = BUILDS[id]; return (
            <button key={id} className={tool === id ? styles.itemOn : styles.item} onClick={() => pickTool(id)}><b>{B.name}</b><small>{B.desc || ''}</small><em>{UNLOCK_ALL ? 'Free' : money(B.cost)}</em></button>) })}</div>
        )}
        {builder && <Builder b={builder} A={A} tab={tab} setTab={setTab} onLab={() => setLab(true)} />}
        {sel && !builder && <Info sel={sel} A={A} setSel={setSel} />}
        {staffOpen && !builder && <Staff hud={hud} A={A} onClose={() => setStaffOpen(false)} />}
      </>}
      {riding && hud && (
        <div className={styles.rideHud}>
          <div className={styles.speedo}><b>{hud.rideSpeed}</b><small>km/h</small></div>
          {hud.air && <div className={styles.airtime}>AIRTIME!</div>}
          <button className={styles.big} onClick={() => A.stopRiding()}>Get off (Esc)</button>
        </div>
      )}
      {lab && S && <Lab S={S} A={A} onClose={() => setLab(false)} />}
    </div>
  )
}

function Builder({ b, A, tab, setTab, onLab }) {
  const tiers = [0, 1, 2, 3, 4]
  return (
    <div className={styles.builder}>
      <h3>Building: {b.name}</h3>
      <p className={styles.small2}>{b.closed ? 'The track is a complete loop!' : 'Click pieces to add them to the end of the track (the white arrow). The track has to come back to the station.'}</p>
      <div className={styles.tabs}>{tiers.map(t => <button key={t} className={tab === t ? styles.tabOn : styles.tab} onClick={() => setTab(t)}>{t === 4 ? 'IMPOSSIBLE' : ['Starter', 'Loops', 'Twists', 'Mega'][t]}</button>)}</div>
      {tab > b.tier && !UNLOCK_ALL ? <div className={styles.locked}><p>These pieces are locked.</p><button className={styles.big} onClick={onLab}>Go to the Coaster Lab</button></div> :
        <div className={styles.pieces}>{PIECE_ORDER.filter(id => PIECES[id].tier === tab).map(id => { const P = PIECES[id]; return (
          <button key={id} className={tab === 4 ? `${styles.piece} ${styles.imp}` : styles.piece} onClick={() => A.addPiece(id)} title={P.desc || ''}><PieceIcon id={id} /><b>{P.name}</b><em>{UNLOCK_ALL ? '' : money(pieceCost(id))}</em></button>) })}</div>}
      <div className={styles.row}>
        <button className={styles.alt} onClick={() => A.undoPiece()}>Undo</button>
        {!b.closed && <button className={styles.alt} onClick={() => A.finishForMe()}>Finish it for me</button>}
        {b.closed && <button className={styles.alt} onClick={() => A.testCoaster()}>Test it</button>}
        {b.closed && <button className={styles.alt} onClick={() => A.ride(A.G.building)}>Ride it!</button>}
        <button className={styles.big} onClick={() => A.doneBuilding()}>Done</button>
      </div>
      <p className={styles.small2}>{b.pieces.length} pieces · {b.length} m long · end is {b.endY - 1} m high</p>
      {b.stats && <Stats s={b.stats} />}
      {b.stats && !b.stats.ok && <button className={styles.big} onClick={() => A.boostFix()}>Give it a boost!</button>}
      {b.boosts > 0 && <p className={styles.small2}>{b.boosts} booster{b.boosts === 1 ? '' : 's'} added (the glowing blue strips).</p>}
    </div>
  )
}
// a tiny drawing of each piece's shape (side or top view)
function PieceIcon({ id }) {
  const P = PIECES[id], pts = []
  const top = ['left', 'right', 'bankL', 'bankR', 'spiralUp', 'spiralDown', 'megaspiral'].includes(id)
  for (let k = 0; k <= 40; k++) { const a = P.at(k / 40).p; pts.push(top ? [a[0], a[2]] : [a[2], a[1]]) }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sc = 30 / Math.max(1, x1 - x0, y1 - y0)
  const d = pts.map((p, k) => { const x = 20 + (p[0] - (x0 + x1) / 2) * sc * (top ? -1 : 1), y = 20 - (p[1] - (y0 + y1) / 2) * sc * (top ? -1 : 1); const gap = P.gap && k / 40 > P.gap[0] && k / 40 < P.gap[1]; const jump = P.portal && Math.abs(k / 40 - P.portal) < 0.02; return `${k === 0 || gap || jump ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}` }).join(' ')
  return <svg viewBox="0 0 40 40" className={styles.pieceIcon}><path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
}
function Bar({ label, v, color, max = 10 }) { return <div className={styles.statBar}><span>{label}</span><div><i style={{ width: `${Math.min(100, v / max * 100)}%`, background: color }} /></div><b>{v >= max ? `${v} WOW!` : v}</b></div> }
function Stats({ s }) {
  return (
    <div className={styles.stats}>
      {!s.ok && <p className={styles.warn}>{s.crashed ? 'The train was too slow for the jump' : 'The train got stuck'}{s.problem !== null && s.problem !== undefined ? ` at piece #${s.problem} (${s.problemName})` : ''}! It needs more speed there.</p>}
      <Bar label="Fun" v={s.excitement} color="linear-gradient(90deg,#5aff8a,#ffd84a)" />
      <Bar label="Scary" v={s.intensity} color="linear-gradient(90deg,#ffd84a,#ff3a5a)" />
      <Bar label="Dizzy" v={s.nausea} color="linear-gradient(90deg,#8ad8ff,#c87aff)" />
      {s.impossible > 0 && <div className={styles.impStars}>IMPOSSIBLE {'★'.repeat(s.impossible)}{'☆'.repeat(5 - s.impossible)}</div>}
      <p className={styles.small2}>Top speed {s.maxV} km/h · {s.inv} upside-down · tallest {s.highest} m · biggest drop {s.biggest} m · {s.air} s of airtime · ride takes {s.time} s</p>
    </div>
  )
}
function Info({ sel, A, setSel }) {
  const [, redraw] = useState(0)
  useEffect(() => { const t = setInterval(() => { if (sel.type === 'guest') redraw(x => x + 1); else { const n = A.info(sel.type === 'coaster' ? 'coaster' : 'b', sel.uid); if (n) setSel(n) } }, 700); return () => clearInterval(t) }, [sel.uid, sel.type]) // eslint-disable-line
  if (sel.type === 'guest') {
    const g = sel.g, bar = (l, v, c) => <div className={styles.statBar}><span>{l}</span><div><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%`, background: c }} /></div></div>
    return (
      <div className={styles.info}>
        <h3>{g.name}</h3>
        {bar('Happy', g.happy, '#5aff8a')}{bar('Fun', g.fun, '#ffd84a')}{bar('Hungry', g.hunger, '#ff9a3a')}{bar('Thirsty', g.thirst, '#5ab8ff')}{bar('Bathroom', g.toilet, '#c87aff')}{bar('Energy', g.energy, '#ff5a8a')}
        <p className={styles.small2}>Money left: {money(g.money)} · Spent: {money(g.spent)} · Brave enough for scary level {Math.round(g.tol)}</p>
        <b>Thinking:</b>
        <div className={styles.thinkList}>{g.thoughts.length ? g.thoughts.map((t, i) => <span key={i}>"{t.text}"</span>) : <span>"What a nice day!"</span>}</div>
        <button className={styles.small} onClick={() => setSel(null)}>Close</button>
      </div>
    )
  }
  if (sel.type === 'coaster') return (
    <div className={styles.info}>
      <h3>{sel.name}</h3>
      {sel.broken && <p className={styles.warn}>BROKEN! {hudHasMechanic(A) ? 'A mechanic is coming to fix it.' : 'Hire a mechanic to fix it.'}</p>}
      {sel.stats ? <Stats s={sel.stats} /> : <p>Not tested yet.</p>}
      <div className={styles.colors}>Colors: {COASTER_COLORS.map((c, k) => <button key={k} onClick={() => A.setColors(sel.uid, k)} style={{ background: `linear-gradient(90deg, ${c.rail} 50%, ${c.train} 50%)` }} />)}</div>
      {sel.stats && !sel.stats.ok && <button className={styles.big} onClick={() => A.boostFix()}>Give it a boost!</button>}
      <p className={styles.small2}>{sel.open ? 'OPEN' : 'Closed'} · {sel.queue} waiting in line · {sel.riders} rides so far · earned {money(sel.income)}</p>
      <label className={styles.price}>Ticket price: <b>{money(sel.price)}</b><input type="range" min="0" max="20" value={sel.price} onChange={e => { A.setPrice('coaster', sel.uid, +e.target.value); setSel({ ...sel, price: +e.target.value }) }} /></label>
      <div className={styles.row}>
        <button className={styles.big} onClick={() => A.openCoaster(sel.uid, !sel.open)}>{sel.open ? 'Close it' : 'Open it!'}</button>
        <button className={styles.alt} onClick={() => A.ride(A.G.coasters.get(sel.uid))}>Ride it!</button>
        <button className={styles.alt} onClick={() => A.editCoaster(sel.uid)}>Change the track</button>
        <button className={styles.small} onClick={() => { if (window.confirm('Remove this coaster?')) A.removeCoaster(sel.uid) }}>Remove</button>
      </div>
      <button className={styles.small} onClick={() => setSel(null)}>Close</button>
    </div>
  )
  return (
    <div className={styles.info}>
      <h3>{sel.name}</h3>
      {sel.broken && <p className={styles.warn}>BROKEN! {hudHasMechanic(A) ? 'A mechanic is coming to fix it.' : 'Hire a mechanic to fix it.'}</p>}
      {sel.type === 'ride' && <><Bar label="Fun" v={sel.def.exc} color="linear-gradient(90deg,#5aff8a,#ffd84a)" /><Bar label="Scary" v={sel.def.int} color="linear-gradient(90deg,#ffd84a,#ff3a5a)" /></>}
      <p className={styles.small2}>{sel.queue} waiting · {sel.riders} {sel.type === 'stall' ? 'customers' : 'rides'} so far · earned {money(sel.income)}</p>
      {(sel.type === 'ride' || (sel.type === 'stall' && sel.def.sells !== 'toilet')) && <label className={styles.price}>Price: <b>{money(sel.price)}</b><input type="range" min="0" max="15" value={sel.price} onChange={e => { A.setPrice('b', sel.uid, +e.target.value); setSel({ ...sel, price: +e.target.value }) }} /></label>}
      <div className={styles.row}><button className={styles.small} onClick={() => A.removeBuild(sel.uid)}>Remove</button><button className={styles.small} onClick={() => setSel(null)}>Close</button></div>
    </div>
  )
}
const hudHasMechanic = (A) => (A?.S.staff || []).includes('mechanic')
const STAFF_INFO = { janitor: { name: 'Janitors', desc: 'Sweep up litter so paths stay clean.', cost: 300, wage: 40 }, mechanic: { name: 'Mechanics', desc: 'Run over and fix rides that break down.', cost: 400, wage: 50 }, entertainer: { name: 'Entertainers', desc: 'Funny mascots (a bunny, a bear, a dino, a cat) that cheer up guests.', cost: 350, wage: 45 } }
function Staff({ hud, A, onClose }) {
  return (
    <div className={styles.info}>
      <h3>Staff</h3>
      {Object.entries(STAFF_INFO).map(([k, s]) => (
        <div key={k} className={styles.staffRow}>
          <i className={styles['st_' + k]} />
          <span><b>{s.name}: {hud.staff[k]}</b><small>{s.desc} Hire {UNLOCK_ALL ? 'free' : money(s.cost)}, then {money(s.wage)} a day.</small></span>
          <button className={styles.alt} onClick={() => A.hire(k)}>Hire</button>
          <button className={styles.small} disabled={!hud.staff[k]} onClick={() => A.fire(k)}>Let go</button>
        </div>))}
      <p className={styles.small2}>{hud.litter} pieces of litter on the paths · {hud.broken} broken rides</p>
      <button className={styles.small} onClick={onClose}>Close</button>
    </div>
  )
}
function Lab({ S, A, onClose }) {
  const [, redraw] = useState(0)
  return (
    <div className={styles.overlay}><div className={styles.labBox}>
      <h2>The Coaster Lab</h2>
      <p>Scientists here invent wilder and wilder coaster pieces. Unlock them to make your coasters more and more IMPOSSIBLE!</p>
      <div className={styles.tiers}>{TIERS.map((T, k) => { const got = k <= S.tier || UNLOCK_ALL, next = k === S.tier + 1; return (
        <div key={k} className={got ? `${styles.tierRow} ${styles.tierGot}` : styles.tierRow}>
          <b>{T.name}</b>
          <span>{PIECE_ORDER.filter(id => PIECES[id].tier === k).map(id => PIECES[id].name).join(', ')}</span>
          {got ? <em>Unlocked!</em> : next ? <button className={styles.big} onClick={() => { A.unlockTier(); redraw(x => x + 1) }}>Unlock for {money(T.cost)}</button> : <em>Unlock the one above first</em>}
        </div>) })}</div>
      <button className={styles.alt} onClick={onClose}>Close</button>
    </div></div>
  )
}
