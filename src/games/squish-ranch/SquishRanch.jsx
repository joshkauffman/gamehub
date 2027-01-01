// ── Squish Ranch: a first-person slime ranch. Vacuum up slimes, feed them, sell their gems! ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './SquishRanch.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { createGame, newSave } from './game.js'
import { SLIMES, SLIME_ORDER, FOODS, GEMS, BUILDS, BUILD_ORDER, slimeInfo, eatsLabel, gemsOf, UPGRADES, UPGRADE_ORDER } from './data.js'
import { ZONES } from './zones.js'
import { icon } from './models.js'

const KEY = () => pkey('squish-ranch')
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY())); return s && s.v === 1 ? s : null } catch { return null } }
const store = (S) => { try { localStorage.setItem(KEY(), JSON.stringify({ ...S, v: 1 })) } catch { /* full */ } }

export default function SquishRanch() {
  const [screen, setScreen] = useState('title')
  const [saveData, setSaveData] = useState(load)
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.title}>
          <div className={styles.logoSlimes}>{['bubble', 'hopper', 'sunny', 'pebble'].map(t => <img key={t} src={icon('slime', t)} alt="" />)}</div>
          <h1 className={styles.logo}>Squish Ranch</h1>
          <p>Welcome to your very own slime ranch! Vacuum up slimes in the wild, bring them home, feed them, and sell the shiny gems they make.</p>
          <div className={styles.row}>
            <button className={styles.big} onClick={() => { unlockAudio(); sfx('click'); setScreen('play') }}>{saveData ? `Keep playing (day ${saveData.day})` : 'Start ranching!'}</button>
            {saveData && <button className={styles.ghost} onClick={() => { if (window.confirm('Start a brand new ranch? Your old one will be gone.')) { localStorage.removeItem(KEY()); setSaveData(null) } }}>New ranch</button>}
          </div>
          <div className={styles.how}>
            <b>How to play</b>
            <span><kbd>W A S D</kbd> walk · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · mouse to look</span>
            <span><kbd>Left click</kbd> (hold) vacuum things up · <kbd>Right click</kbd> or <kbd>F</kbd> shoot them out</span>
            <span><kbd>1</kbd>–<kbd>4</kbd> or the scroll wheel picks a tank slot · <kbd>E</kbd> build, sell, go inside</span>
          </div>
          <Link to="/" className={styles.link}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'play' && <Play start={saveData || newSave()} onQuit={(S) => { setSaveData(S); setScreen('title') }} />}
    </div>
  )
}

function Play({ start, onQuit }) {
  const ref = useRef(null), api = useRef(null)
  const [hud, setHud] = useState(null), [locked, setLocked] = useState(false), [menu, setMenu] = useState(null)
  const shot = new URLSearchParams(window.location.search).has('shot')
  useEffect(() => {
    const S = JSON.parse(JSON.stringify(start))
    const A = createGame(ref.current, S, {
      hud: setHud, lock: setLocked, save: store, free: UNLOCK_ALL,
      sound: (k) => sfx(k), earn: (k, n) => earn(k, n),
      menu: (t) => { A.setMenu(true); setMenu(t); sfx('click') },
    })
    api.current = A; window.__squish = A
    return () => { A.dispose(); window.__squish = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { setMenu(null); api.current.setMenu(false); api.current.lock() }
  const S = api.current?.G.S
  return (
    <div className={styles.gameWrap}>
      <canvas ref={ref} className={styles.canvas} />
      {hud && <>
        <div className={styles.cross}><i className={hud.vac ? styles.crossOn : ''} /></div>
        <div className={styles.topL}><span className={styles.coins}><b className={styles.coin} />{hud.coins.toLocaleString()}</span></div>
        <div className={styles.topR}><span className={hud.night ? styles.moonIcon : styles.sunIcon} />{hud.clock}<small>Day {hud.day} · {hud.zone}</small></div>
        <div className={styles.tank}>{hud.tank.map((s, i) => (
          <div key={i} className={i === hud.sel ? `${styles.slot} ${styles.slotSel}` : styles.slot}>
            <small>{i + 1}</small>
            {s && <><img src={icon(s.k, s.t)} alt="" /><b>{s.n}</b><div className={styles.fill} style={{ height: `${s.n / hud.slotMax * 100}%` }} /></>}
          </div>))}
          <div className={styles.slotName}>{hud.tank[hud.sel] ? nameOf(hud.tank[hud.sel]) : 'Empty'}</div>
        </div>
        {hud.prompt && !menu && <div className={styles.prompt}>{hud.prompt}</div>}
        {hud.flash && <div className={styles.bonk} />}
        {hud.fuel != null && <div className={styles.fuel}><span>Jetpack</span><div><i style={{ width: `${Math.max(0, hud.fuel) * 100}%` }} className={hud.jet ? styles.jetOn : ''} /></div></div>}
        {hud.radar && <div className={styles.radar}>{hud.radar.done ? 'All treasure found!' : hud.radar.where ? <>Next treasure: <b>{hud.radar.where}</b></> : <><i style={{ transform: `rotate(${hud.radar.ang}deg)` }} />{hud.radar.d} m</>}</div>}
        {hud.boss && <div className={styles.bossBar}><b>{hud.boss.name}</b>{!hud.boss.calm && <><div><span style={{ width: `${hud.boss.grump}%` }} /></div><small>{hud.boss.roar ? 'Its mouth is open! Shoot FOOD in!' : 'Splash it with water. Jump over the shockwaves!'}</small></>}{hud.boss.calm && <small>Happy now! Shoot food at it for Royal Gems.</small>}</div>}
        <div className={styles.msgs}>{hud.msgs.map((m, i) => <div key={i + m}>{m}</div>)}</div>
        {hud.prices && <div className={styles.prices}><b>Gem prices today</b>{hud.prices.map(p => <span key={p.t}><img src={icon('gem', p.t)} alt="" />{GEMS[p.t].name}<em>{p.p}</em></span>)}<small>Shoot gems into the yellow hopper, or press E.</small></div>}
      </>}
      {!locked && !menu && !shot && (
        <div className={styles.overlay} onClick={() => api.current?.lock()}>
          <div className={styles.card}>
            <h2>Click to play</h2>
            <p>Hold <b>left click</b> to vacuum, <b>right click</b> or <b>F</b> to shoot. <b>E</b> to build, sell and go inside.</p>
            <div className={styles.row}><button className={styles.big}>Play</button><button className={styles.ghost} onClick={(e) => { e.stopPropagation(); api.current.save(); onQuit(api.current.G.S) }}>Save and quit</button></div>
          </div>
        </div>
      )}
      {menu?.type === 'warp' && <WarpMenu zone={menu.to} coins={S.coins} needAll={ZONES[menu.to].needsAll && !api.current.allVisited() && !UNLOCK_ALL} onGo={() => { if (api.current.unlockZone(menu.to)) close() }} onClose={close} />}
      {menu?.type === 'plot' && <BuildMenu plot={api.current.G.plots[menu.i]} coins={S.coins} found={S.found} onBuild={(k) => { if (api.current.build(menu.i, k)) close() }} onClear={() => { api.current.demolish(menu.i); close() }} onClose={close} />}
      {menu?.type === 'house' && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>Your ranch house</h2>
          <p>Day {S.day}. {hud?.night ? 'It is night time. Glow Slimes are out in the pasture!' : 'It is day time.'}</p>
          <div className={styles.col}>
            <button className={styles.big} onClick={() => { api.current.sleep(); close() }}>Sleep until morning</button>
            <button className={styles.ghost} onClick={() => setMenu({ type: 'upgrades' })}>Upgrades</button>
            <button className={styles.ghost} onClick={() => setMenu({ type: 'pedia' })}>Slimepedia</button>
            <button className={styles.ghost} onClick={() => { api.current.save(); onQuit(api.current.G.S) }}>Save and quit</button>
            <button className={styles.ghost} onClick={close}>Back outside</button>
          </div>
        </div></div>
      )}
      {menu?.type === 'upgrades' && <Upgrades up={S.up} coins={hud?.coins ?? S.coins} onBuy={(id) => api.current.buyUpgrade(id)} onClose={() => setMenu({ type: 'house' })} />}
      {menu?.type === 'pedia' && <Pedia seen={S.seen} mixes={S.mixes || {}} onClose={() => setMenu({ type: 'house' })} />}
    </div>
  )
}
const nameOf = (s) => s.k === 'water' ? 'Water' : s.k === 'slime' ? slimeInfo(s.t).name : s.k === 'gem' ? GEMS[s.t].name : FOODS[s.t].name

function Upgrades({ up, coins, onBuy, onClose }) {
  const [, redraw] = useState(0)
  return (
    <div className={styles.overlay}><div className={`${styles.card} ${styles.wide}`}>
      <h2>Upgrades</h2>
      <p>You have <b>{coins}</b> coins.</p>
      <div className={styles.builds}>{UPGRADE_ORDER.map(id => { const U = UPGRADES[id], lvl = up[id] || 0, L = U.levels[lvl], cost = UNLOCK_ALL ? 0 : L?.cost; return (
        <button key={id} className={styles.buildBtn} disabled={!L || coins < cost} onClick={() => { onBuy(id); redraw(x => x + 1) }}>
          <b>{U.name}{U.levels.length > 1 ? ` ${Math.min(lvl + 1, U.levels.length)}` : ''}</b><small>{L ? L.desc : 'You have it!'}</small><em>{L ? (cost ? `${cost} coins` : 'Free') : 'Done'}</em>
        </button>) })}</div>
      <button className={styles.big} onClick={onClose}>Back</button>
    </div></div>
  )
}
function WarpMenu({ zone, coins, needAll, onGo, onClose }) {
  const Z = ZONES[zone], cost = UNLOCK_ALL ? 0 : Z.cost
  return (
    <div className={styles.overlay}><div className={styles.card}>
      <h2>{Z.secret ? 'A mystery warp' : Z.name}</h2>
      <p>{Z.secret ? 'Nobody knows where this one goes. Maybe there is another way in, somewhere deep and sparkly...' : Z.desc}</p>
      {needAll && <p><b>First open the warps to Sunny Beach, Dusty Dunes and Glimmer Caves.</b></p>}
      {!Z.secret && !needAll && <p>Open this warp for <b>{cost}</b> coins. You have <b>{coins}</b>.</p>}
      <div className={styles.row}>{!Z.secret && !needAll && <button className={styles.big} disabled={coins < cost} onClick={onGo}>{cost ? `Open it (${cost} coins)` : 'Open it'}</button>}<button className={styles.ghost} onClick={onClose}>Not now</button></div>
    </div></div>
  )
}
function BuildMenu({ plot, coins, found, onBuild, onClear, onClose }) {
  return (
    <div className={styles.overlay}><div className={styles.card}>
      <h2>{plot.build ? BUILDS[plot.build].name : 'Build something!'}</h2>
      {plot.build ? <>
        <p>{BUILDS[plot.build].desc}</p>
        <div className={styles.row}><button className={styles.ghost} onClick={onClear}>Clear this plot (half your coins back)</button><button className={styles.big} onClick={onClose}>OK</button></div>
      </> : <>
        <p>You have <b>{coins}</b> coins.</p>
        <div className={styles.builds}>{BUILD_ORDER.map(k => { const B = BUILDS[k], cost = UNLOCK_ALL ? 0 : B.cost, locked = B.needs && !found[B.needs] && !UNLOCK_ALL; return (
          <button key={k} className={styles.buildBtn} disabled={coins < cost || locked} onClick={() => onBuild(k)}>
            <BuildPic kind={k} /><b>{B.name}</b><small>{locked ? `Find a ${FOODS[B.needs].name} in the wild to unlock this.` : B.desc}</small><em>{cost ? `${cost} coins` : 'Free'}</em>
          </button>) })}</div>
        <button className={styles.ghost} onClick={onClose}>Not now</button>
      </>}
    </div></div>
  )
}
function BuildPic({ kind }) {
  const pics = { pen: icon('slime', 'bubble'), carrots: icon('food', 'carrot'), berries: icon('food', 'pinkberry'), coop: icon('food', 'egg'), palm: icon('food', 'coconut'), cactus: icon('food', 'pricklepear'), shrooms: icon('food', 'glowshroom') }
  return <img src={pics[kind]} alt="" className={styles.buildPic} />
}
const WHERE = { home: 'The Ranch pasture', beach: 'Sunny Beach', desert: 'Dusty Dunes', caves: 'Glimmer Caves', grove: 'A secret place...', crater: 'Grump Crater (it is not happy yet...)' }
function Pedia({ seen, mixes, onClose }) {
  const [tab, setTab] = useState('slimes')
  const mixList = Object.keys({ ...mixes, ...Object.fromEntries(Object.keys(seen).filter(t => t.includes('+')).map(t => [t, true])) })
  return (
    <div className={styles.overlay}><div className={`${styles.card} ${styles.wide}`}>
      <h2>Slimepedia</h2>
      <div className={styles.row}><button className={tab === 'slimes' ? styles.big : styles.ghost} onClick={() => setTab('slimes')}>Slimes</button><button className={tab === 'mixes' ? styles.big : styles.ghost} onClick={() => setTab('mixes')}>Mixed slimes ({mixList.length})</button></div>
      {tab === 'slimes' && <div className={styles.pedia}>{SLIME_ORDER.map(t => { const s = SLIMES[t], got = seen[t] || UNLOCK_ALL; return (
        <div key={t} className={styles.entry}>
          <img src={icon('slime', t)} alt="" className={got ? '' : styles.mystery} />
          <b>{got ? s.name : '???'}</b>
          {got ? <><small>{s.desc}</small><span>Eats: {eatsLabel(s.eats)}</span><span className={styles.gemLine}><img src={icon('gem', s.gem)} alt="" />{GEMS[s.gem].name} (about {GEMS[s.gem].price})</span></> : <small>Lives in: {WHERE[s.zone]}{s.night ? ' (only at night)' : ''}</small>}
        </div>) })}</div>}
      {tab === 'mixes' && <>
        <p className={styles.tip}><b>Careful!</b> If a mixed slime eats a THIRD kind of gem, it gets GRUMPY. Grumpy slimes bonk you and gobble gems. Vacuum up water (the sea, pools, the well) and splash them to calm them down.</p>
        <p className={styles.tip}>To make a mixed slime, shoot a slime a gem from a <b>different</b> kind of slime. It gets twice as big, eats what both slimes eat, and makes <b>both</b> gems every time it eats!</p>
        <div className={styles.pedia}>{mixList.length ? mixList.map(t => { const s = slimeInfo(t); return (
          <div key={t} className={styles.entry}><img src={icon('slime', t)} alt="" /><b>{s.name}</b><span>Eats: {eatsLabel(s.eats)}</span><span className={styles.gemLine}>{gemsOf(t).map(g => <img key={g} src={icon('gem', g)} alt="" />)}{gemsOf(t).map(g => GEMS[g].name).join(' + ')}</span></div>) }) : <p>No mixed slimes yet!</p>}</div>
      </>}
      <button className={styles.big} onClick={onClose}>Back</button>
    </div></div>
  )
}
