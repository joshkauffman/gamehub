// ── Kaiju Smash: be the giant monster! ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './KaijuSmash.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { MONSTERS, MONSTER_ORDER, PARTS, COLORS, GLOWS, SPECIALS, LAB, LAB_ORDER, CITIES, CITY_ORDER, BOSSES } from './data.js'
import { makeMonster } from './models.js'
import { createGame } from './game.js'

const KEY = () => pkey('kaiju-smash')
const fresh = () => ({ beaten: {}, points: 0, lab: {}, custom: { name: 'Mega Chomp', parts: { head: 'shark', body: 'tall', arms: 'pincers', tail: 'club', back: 'wings' }, color: '#2a4a7a', glow: '#5ad8ff' }, best: 0, v: 1 })
const load = () => { try { return { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY())) || {}) } } catch { return fresh() } }
const customDef = (c) => ({ name: c.name || 'My Monster', title: 'your own monster', parts: c.parts, color: c.color, glow: c.glow, special: PARTS.head[c.parts.head].breath === 'roar' ? 'roar' : c.parts.body === 'crawler' ? 'spin' : PARTS.head[c.parts.head].breath, hp: 110, speed: c.parts.body === 'crawler' ? 1.4 : c.parts.body === 'chunky' ? 1.05 : 1 })

export default function KaijuSmash() {
  const [S, setS] = useState(load), [screen, setScreen] = useState('title'), [mode, setMode] = useState('rampage'), [picks, setPicks] = useState([]), [result, setResult] = useState(null), [cityId, setCity] = useState('metro')
  const cityOpen = (id) => UNLOCK_ALL || !CITIES[id].needs || S.beaten?.[CITIES[id].needs]
  const monOpen = (id) => UNLOCK_ALL || id === 'custom' || !MONSTERS[id].unlock || S.beaten?.[MONSTERS[id].unlock]
  const save = (fn) => setS(o => { const n = JSON.parse(JSON.stringify(o)); fn(n); try { localStorage.setItem(KEY(), JSON.stringify(n)) } catch { /* */ } return n })
  const need = mode === 'rampage' ? 1 : 2
  const defOf = (id) => id === 'custom' ? customDef(S.custom) : MONSTERS[id]
  useEffect(() => { window.__kaijuGo = (ids, m, c = 'metro') => { setMode(m); setPicks(ids); setCity(c); setScreen('play') } }, [])
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.title}>
          <h1 className={styles.logo}>KAIJU<span>SMASH!</span></h1>
          <p>You are a GIANT MONSTER! Stomp through the city, smash the buildings floor by floor, eat food trucks and giant donuts to grow even bigger, and fight off the army. Then battle the army's giant robot!</p>
          <div className={styles.modes}>
            <button className={styles.mode} onClick={() => { unlockAudio(); sfx('click'); setMode('rampage'); setPicks([]); setScreen('city') }}><b>Rampage</b><small>1 player: smash the city!</small></button>
            <button className={styles.mode} onClick={() => { unlockAudio(); sfx('click'); setMode('coop'); setPicks([]); setScreen('city') }}><b>Team Up</b><small>2 players smash together</small></button>
            <button className={styles.mode} onClick={() => { unlockAudio(); sfx('click'); setMode('versus'); setPicks([]); setScreen('city') }}><b>Monster Battle</b><small>2 players fight each other</small></button>
          </div>
          <div className={styles.row}><button className={styles.alt} onClick={() => setScreen('build')}>Build your own monster</button><button className={styles.alt} onClick={() => setScreen('lab')}>Monster Lab <small>({S.points.toLocaleString()} smash points)</small></button></div>
          <div className={styles.how}>
            <span><b>Player 1:</b> W A S D move · F punch · Space stomp · E special (hold for breath) · Q eat · R roar</span>
            <span><b>Player 2:</b> Arrow keys move · / punch · Right Shift stomp · . special · , eat · ' roar</span>
          </div>
          <Link to="/" className={styles.link}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'city' && (
        <div className={styles.panel}>
          <h2>Where do you want to stomp?</h2>
          <div className={styles.cities}>{CITY_ORDER.map(id => { const Ci = CITIES[id], open = cityOpen(id); return (
            <button key={id} disabled={!open} className={`${styles.city} ${styles['c_' + id]}`} onClick={() => { sfx('click'); setCity(id); setScreen('pick') }}>
              <b>{Ci.name}</b><small>{Ci.desc}</small><span>{!open ? `Beat ${CITIES[Ci.needs].name} first` : S.beaten?.[id] ? `Beaten! Rival: ${BOSSES[Ci.boss].name}` : `Rival: ${BOSSES[Ci.boss].name}`}</span>
            </button>) })}</div>
          <button className={styles.alt} onClick={() => setScreen('title')}>Back</button>
        </div>
      )}
      {screen === 'pick' && (
        <div className={styles.panel}>
          <h2>{need > 1 ? `Player ${picks.length + 1}, pick your monster!` : 'Pick your monster!'}</h2>
          <div className={styles.monGrid}>{[...MONSTER_ORDER, 'custom'].map(id => { const D = defOf(id), open = monOpen(id); if (!open) return (<div key={id} className={`${styles.mon} ${styles.lockedMon}`}><b>???</b><small>{`Beat ${CITIES[MONSTERS[id].unlock].name} to unlock this monster!`}</small></div>); return (
            <button key={id} className={`${styles.mon} ${picks.includes(id) ? styles.taken : ''}`} onClick={() => { sfx('click'); const n = [...picks, id]; if (n.length >= need) { setPicks(n); setScreen('play') } else setPicks(n) }}>
              <Preview def={D} /><b>{D.name}</b><span>{D.title}</span><small>{D.desc || 'The monster you built!'}</small><em>Special: {SPECIALS[D.special]?.name}</em>
            </button>) })}</div>
          <button className={styles.alt} onClick={() => setScreen('title')}>Back</button>
        </div>
      )}
      {screen === 'build' && <Builder S={S} save={save} onBack={() => setScreen('title')} />}
      {screen === 'lab' && <Lab S={S} save={save} onBack={() => setScreen('title')} />}
      {screen === 'play' && <Play key={picks.join() + mode + cityId} cityId={cityId} defs={picks.map(defOf)} mode={mode} lab={S.lab} onEnd={(r) => { const pts = r.scores.reduce((a, b) => a + b, 0), firstWin = r.win && r.boss && !S.beaten?.[r.city], unlocked = firstWin ? MONSTER_ORDER.filter(id => MONSTERS[id].unlock === r.city) : []; save(n => { n.points += pts; n.best = Math.max(n.best, pts); if (r.win && r.boss) { n.beaten = n.beaten || {}; n.beaten[r.city] = true } }); r.unlocked = unlocked; earn('kaiju:beat-' + r.city, 8); if (r.boss) earn('kaiju:colossus', 10); if (r.destroyed >= 50) earn('kaiju:half-city', 5); setResult({ ...r, pts }); setScreen('results') }} onQuit={() => setScreen('title')} />}
      {screen === 'results' && result && (
        <div className={styles.panel}>
          <h2>{mode === 'versus' ? (result.winner !== null ? `Player ${result.winner + 1} WINS!` : 'Tie!') : result.win ? `You beat ${BOSSES[CITIES[result.city].boss].name}!` : 'Your monster got knocked out!'}</h2>
          {result.unlocked?.map(id => <div key={id} className={styles.unlock}><Preview def={MONSTERS[id]} /><span>NEW MONSTER UNLOCKED!<b>{MONSTERS[id].name}</b><small>{MONSTERS[id].title}</small></span></div>)}
          {result.win && mode !== 'versus' && CITY_ORDER[CITY_ORDER.indexOf(result.city) + 1] && <p className={styles.points}>New city unlocked: {CITIES[CITY_ORDER[CITY_ORDER.indexOf(result.city) + 1]].name}!</p>}
          <div className={styles.stats}><span>City smashed<b>{result.destroyed}%</b></span><span>Army beaten<b>{result.army}</b></span><span>Snacks eaten<b>{result.eaten}</b></span><span>Biggest size<b>{Math.round(result.size * 26)} m</b></span></div>
          <p className={styles.points}>+{result.pts.toLocaleString()} smash points</p>
          <p className={styles.small}>Spend smash points in the Monster Lab to get stronger!</p>
          <div className={styles.row}><button className={styles.big} onClick={() => { setPicks([]); setScreen('pick') }}>Smash again!</button><button className={styles.alt} onClick={() => setScreen('lab')}>Monster Lab</button><button className={styles.alt} onClick={() => setScreen('title')}>Title</button></div>
        </div>
      )}
    </div>
  )
}

// a little spinning 3D picture of a monster
function Preview({ def, big }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); r.setPixelRatio(1.5); r.outputColorSpace = THREE.SRGBColorSpace
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50); cam.position.set(3.4, 2.2, 5.2); cam.lookAt(0, 1.1, 0)
    scene.add(new THREE.HemisphereLight('#ffffff', '#5a5a6a', 1.8)); const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(3, 5, 4); scene.add(dl)
    const m = makeMonster(def.parts, def.color, def.glow); scene.add(m)
    let raf, t = 0; const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; m.rotation.y = t * 0.8; m.userData.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 2 + i) * 0.15 }); r.render(scene, cam) }; loop()
    return () => { cancelAnimationFrame(raf); r.dispose() }
  }, [JSON.stringify(def.parts), def.color, def.glow]) // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} width={big ? 360 : 180} height={big ? 360 : 180} className={big ? styles.previewBig : styles.preview} />
}

function Builder({ S, save, onBack }) {
  const c = S.custom, set = (fn) => save(n => fn(n.custom)), D = customDef(c)
  return (
    <div className={`${styles.panel} ${styles.wide}`}>
      <h2>Build your own monster!</h2>
      <div className={styles.builder}>
        <div className={styles.builderLeft}><Preview def={D} big /><input className={styles.name} value={c.name} maxLength={18} onChange={e => set(x => { x.name = e.target.value })} /><p className={styles.small}>Special attack: <b>{SPECIALS[D.special].name}</b>. {SPECIALS[D.special].desc}</p></div>
        <div className={styles.builderRight}>
          {Object.entries(PARTS).map(([slot, opts]) => (
            <div key={slot} className={styles.partRow}><b>{slot === 'head' ? 'Head' : slot === 'body' ? 'Body' : slot === 'arms' ? 'Arms' : slot === 'tail' ? 'Tail' : 'Back'}</b>
              <div>{Object.entries(opts).map(([k, p]) => <button key={k} className={c.parts[slot] === k ? styles.partOn : styles.part} onClick={() => { sfx('click'); set(x => { x.parts[slot] = k }) }}>{p.name}</button>)}</div></div>))}
          <div className={styles.partRow}><b>Skin</b><div>{COLORS.map(col => <button key={col} className={c.color === col ? styles.swatchOn : styles.swatch} style={{ background: col }} onClick={() => set(x => { x.color = col })} />)}</div></div>
          <div className={styles.partRow}><b>Glow</b><div>{GLOWS.map(col => <button key={col} className={c.glow === col ? styles.swatchOn : styles.swatch} style={{ background: col }} onClick={() => set(x => { x.glow = col })} />)}</div></div>
        </div>
      </div>
      <button className={styles.big} onClick={onBack}>Done!</button>
    </div>
  )
}
function Lab({ S, save, onBack }) {
  return (
    <div className={`${styles.panel} ${styles.wide}`}>
      <h2>The Monster Lab</h2>
      <p>You have <b className={styles.pts}>{S.points.toLocaleString()}</b> smash points. Every upgrade works for ALL your monsters.</p>
      <div className={styles.labGrid}>{LAB_ORDER.map(id => { const U = LAB[id], lvl = S.lab[id] || 0, cost = U.levels[lvl]; return (
        <button key={id} className={styles.labItem} disabled={cost === undefined || (!UNLOCK_ALL && S.points < cost)} onClick={() => { sfx('win'); save(n => { if (!UNLOCK_ALL) n.points -= cost; n.lab[id] = lvl + 1 }) }}>
          <b>{U.name}</b><small>{U.desc}</small><span className={styles.pips}>{U.levels.map((_, k) => <i key={k} className={k < lvl ? styles.pipOn : ''} />)}</span><em>{cost === undefined ? 'MAXED' : UNLOCK_ALL ? 'Free' : `${cost.toLocaleString()} pts`}</em>
        </button>) })}</div>
      <button className={styles.big} onClick={onBack}>Back</button>
    </div>
  )
}

function Play({ defs, mode, lab, cityId, onEnd, onQuit }) {
  const ref = useRef(null), api = useRef(null)
  const [hud, setHud] = useState(null), [paused, setPaused] = useState(false)
  useEffect(() => {
    const A = createGame({ canvas: ref.current, players: defs.map(def => ({ def })), mode, lab, cityId, hooks: { hud: setHud, sound: (k) => sfx(k), end: (r) => setTimeout(() => onEnd(r), 1500), pause: () => setPaused(p => { A.setPause(!p); return !p }) } })
    api.current = A; window.__kaiju = A
    return () => A.dispose()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const two = defs.length > 1
  return (
    <div className={styles.wrap}>
      <canvas ref={ref} className={styles.canvas} />
      {two && <div className={styles.divider} />}
      {hud && <>
        {hud.mons.map((m, i) => (
          <div key={i} className={styles.mhud} style={two ? { left: i ? 'calc(50% + 12px)' : '12px' } : { left: 12 }}>
            <b>{m.name}{two ? ` (P${i + 1})` : ''}</b>
            <div className={styles.bar}><i style={{ width: `${m.hp * 100}%` }} className={styles.hp} /></div>
            {m.beam && <div className={styles.bar}><i style={{ width: `${m.energy * 100}%` }} className={styles.en} /></div>}
            <small>{m.size} m tall · {m.score.toLocaleString()} pts{m.holding ? ' · press special to THROW!' : ''}{m.slow ? ' · FROZEN!' : ''}{m.ko ? ' · KNOCKED OUT' : ''}</small>
          </div>))}
        {mode !== 'versus' && <div className={styles.topR}><small>{hud.city}</small><span>City smashed <b>{hud.destroyed}%</b></span><span className={styles.alert}>{'★'.repeat(hud.alert)}{'☆'.repeat(5 - hud.alert)}</span></div>}
        {hud.boss && <div className={styles.boss}><b>{hud.boss.name}</b><div><i style={{ width: `${hud.boss.hp * 100}%` }} /></div></div>}
        <div className={styles.msgs}>{hud.msgs.map((t, i) => <div key={i + t}>{t}</div>)}</div>
      </>}
      {paused && <div className={styles.overlay}><div className={styles.panel}><h2>Paused</h2><div className={styles.row}><button className={styles.big} onClick={() => { setPaused(false); api.current.setPause(false) }}>Keep smashing</button><button className={styles.alt} onClick={onQuit}>Quit</button></div></div></div>}
    </div>
  )
}
