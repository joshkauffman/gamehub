import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createGame, newSave, WEAPONS, ITEMS } from './game.js'
import { VEHICLES, ATTACH, MONSTERS } from './vehicles.js'
import { ZONES } from './zones.js'
import { HALF } from './world.js'
import { pkey } from '../../hub/profiles.js'
import { earn } from '../../hub/coins.js'
import styles from './ZombieSurvival.module.css'

const KEY = () => pkey('zombie-survival-v1')
const load = () => { try { return JSON.parse(localStorage.getItem(KEY()) || 'null') } catch { return null } }
const clock = (t) => { const h = Math.floor(t * 24), m = Math.floor((t * 24 - h) * 60); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }

export default function ZombieSurvival() {
  const [save, setSave] = useState(null)
  const [dogName, setDogName] = useState('Buddy')
  const old = load()
  if (!save) return (
    <div className={styles.title}>
      <div className={styles.fog} />
      <div className={styles.titleBox}>
        <small>designed by pdawg</small>
        <h1>ZOMBIE<br /><span>SURVIVAL</span></h1>
        <p>The city is empty… except for the zombies. You and your dog have to survive. Search for food, find keys to open locked garages, and get back to your safe house before night.</p>
        {old && <button className={styles.big} onClick={() => setSave(old)}>▶ Keep surviving (Day {old.day}, with {old.dogName})</button>}
        <div className={styles.row}><label>🐶 Your dog's name: <input value={dogName} maxLength={14} onChange={e => setDogName(e.target.value)} /></label></div>
        <button className={old ? '' : styles.big} onClick={() => { const s = newSave(dogName.trim() || 'Buddy'); localStorage.setItem(KEY(), JSON.stringify(s)); setSave(s) }}>{old ? '🆕 Start over' : '▶ Start surviving'}</button>
        <div className={styles.keys}>WASD move · Mouse look · Click swing · Shift run · Space jump · E search/use · F flashlight · Q eat · H bandage · R dog, sniff! · T tame a dizzy monster · 1–4 weapons · Underwater: Space up, C down · Build vehicles in your safe house!</div>
        <Link to="/" className={styles.back}>← GameHub</Link>
      </div>
    </div>
  )
  return <Play save={save} quit={() => setSave(null)} />
}

function Play({ save, quit }) {
  const mount = useRef(null), game = useRef(null), mapRef = useRef(null)
  const [h, setH] = useState({})
  const [msgs, setMsgs] = useState([])
  const [locked, setLocked] = useState(false)
  const [pop, setPop] = useState(null)
  const [hurt, setHurt] = useState(0)
  const [shake, setShake] = useState(0)
  const [banner, setBanner] = useState(null)
  const [fade, setFade] = useState(0)
  const say = (text) => { const id = Math.random(); setMsgs(m => [...m.slice(-3), { id, text }]); setTimeout(() => setMsgs(m => m.filter(x => x.id !== id)), 4200) }
  useEffect(() => {
    const persist = () => { try { localStorage.setItem(KEY(), JSON.stringify(save)) } catch { /* full */ } }
    const g = createGame(mount.current, save, (e) => {
      if (e.type === 'hud') setH(e)
      else if (e.type === 'msg') say(e.text)
      else if (e.type === 'save') persist()
      else if (e.type === 'lock') setLocked(e.locked)
      else if (e.type === 'hurt') setHurt(n => n + 1)
      else if (e.type === 'shake') setShake(n => n + 1)
      else if (e.type === 'travel') { setFade(n => n + 1); if (!e.quiet) { const Z = ZONES[e.to]; setBanner(e.to === 'city' ? { e: '🏙️', name: 'Back to the City' } : { e: Z.e, name: Z.name }); setTimeout(() => setBanner(null), 3500) } }
      else if (e.type === 'goldKey') { document.exitPointerLock?.(); setPop({ kind: 'gold', zone: e.zone, count: e.count }); earn(`zombie-survival-key-${e.zone}`, 20) }
      else if (e.type === 'bossStart') { setBanner({ e: '💀', name: e.wins ? `THE MEGA ZOMBIE IS BACK (and stronger!)` : 'THE MEGA ZOMBIE!', boss: true }); setTimeout(() => setBanner(null), 4000) }
      else if (e.type === 'bossWin') { document.exitPointerLock?.(); setPop({ kind: 'win', wins: e.wins }); earn('zombie-survival-mega-zombie', 100) }
      else if (e.type === 'tamed') { document.exitPointerLock?.(); setPop({ kind: 'tamed', m: e.kind, team: e.team }); if (e.first) earn('zombie-survival-tame', 15) }
      else if (e.type === 'garage') { say(`🔓 The garage opened! ${e.text}`); if (e.newW) setPop({ kind: 'weapon', w: e.newW }) }
      else if (e.type === 'safe') { document.exitPointerLock?.(); g.setPaused(true); setPop({ kind: 'safe', night: e.night }) }
      else if (e.type === 'dead') { document.exitPointerLock?.(); setPop({ kind: 'dead', lost: e.lost }) }
      else if (e.type === 'day') { if (e.day >= 3) earn(`zombie-survival-day-${Math.min(e.day, 30)}`, 10); persist(); say(`☀️ Day ${e.day}! ${e.slept ? 'You slept safe and sound.' : 'You survived the night out there!'}`) }
      else if (e.type === 'kill') { if (e.n === 25) earn('zombie-survival-25', 15); if (e.n === 100) earn('zombie-survival-100', 30) }
    })
    game.current = g; if (import.meta.env.DEV) window.__zs = g
    const t = setInterval(persist, 8000)
    return () => { clearInterval(t); persist(); g.dispose() }
  }, [save])
  // the little map
  useEffect(() => {
    const c = mapRef.current; if (!c || !h.map) return
    const x = c.getContext('2d'), S = c.width, sc = S / 80, M = h.map
    x.fillStyle = '#0c1210dd'; x.fillRect(0, 0, S, S)
    x.save(); x.translate(S / 2, S / 2)
    const to = (wx, wz) => [(wx - M.px) * sc, (wz - M.pz) * sc]
    x.textAlign = 'center'; x.textBaseline = 'middle'
    if (!M.zc) {
      x.fillStyle = '#26302c'
      for (let k = 0; k < 5; k++) for (let j = 0; j < 5; j++) { const [a, b] = to(-HALF + 40 * k + 5, -HALF + 40 * j + 5); x.fillRect(a, b, 30 * sc, 30 * sc) }
      const [sx, sz] = to(0, 0); x.fillStyle = '#ffb860'; x.font = '14px serif'; x.fillText('🏠', sx, sz)
    } else { const [a, b] = to(M.zc[0], M.zc[1]); x.strokeStyle = '#7aff5a88'; x.lineWidth = 2; x.beginPath(); x.arc(a, b, M.zc[2] * sc, 0, 7); x.stroke() }
    x.font = '13px serif'; for (const [px, pz, e] of M.pois || []) { let [a, b] = to(px, pz); const L = Math.hypot(a, b), lim = S / 2 - 9; if (L > lim) { a = a / L * lim; b = b / L * lim } x.fillText(e, a, b) }
    x.font = '10px serif'; if (!M.zc) for (const [gx, gz] of M.garages) { const [a, b] = to(gx, gz); x.fillText('🔒', a, b) }
    if (M.sniff) { const [a, b] = to(...M.sniff); x.fillStyle = '#ffe14a'; x.fillText('❗', a, b) }
    for (const [zx, zz, dog] of M.z) { const [a, b] = to(zx, zz); if (Math.abs(a) > S / 2 || Math.abs(b) > S / 2) continue; x.fillStyle = dog ? '#ff6a3a' : '#7aff5a'; x.beginPath(); x.arc(a, b, 2.6, 0, 7); x.fill() }
    x.font = '13px serif'; if (M.car) { const [a, b] = to(...M.car); x.fillText('🚗', a, b) } if (M.wild) { const [a, b] = to(...M.wild); x.fillText('⭐', a, b) }
    for (const t of M.team || []) { const [a, b] = to(...t); x.fillStyle = '#c88aff'; x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill() }
    const [dx, dz] = to(...M.dog); x.fillStyle = '#e8c08a'; x.beginPath(); x.arc(dx, dz, 2.6, 0, 7); x.fill()
    x.rotate(-M.yaw); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 5); x.lineTo(-5, 5); x.fill()
    x.restore()
  }, [h])
  const close = () => { setPop(null); game.current.setPaused(false) }
  const lowHp = h.hp < 30
  return (
    <div className={styles.play}>
      <div ref={mount} key={'v'} className={`${styles.view} ${shake % 2 ? styles.shakeA : shake ? styles.shakeB : ''}`} />
      <div key={hurt} className={styles.hurt} />
      <div className={`${styles.vignette} ${lowHp ? styles.danger : ''}`} />
      {h.day && <>
        <div className={styles.cross}>+</div>
        <div className={styles.bars}>
          <Bar label="❤️" v={h.hp} c="#e8453a" />
          <Bar label="🍖" v={h.hunger} c="#e8a83a" />
          <Bar label="⚡" v={h.stam} c="#5ac8ff" />
        </div>
        <div className={styles.clock}><b>Day {h.day}</b><span>{h.night ? '🌙' : '☀️'} {clock(h.time)}</span>{h.night && <small>Zombies are faster at night!</small>}</div>
        <canvas ref={mapRef} className={styles.map} width={150} height={150} />
        <div className={styles.inv}>{Object.entries(ITEMS).map(([k, it]) => <span key={k} title={it.name}>{it.e} {h.inv[k]}</span>)}<span title="Zombies poofed">💚 {h.kills}</span></div>
        {!h.drive && <div className={styles.hot}>{h.weapons.map((w, i) => <button key={w} className={h.weapon === w ? styles.on : ''} onClick={() => game.current.hold(w)}><small>{i + 1}</small>{WEAPONS[w].e}<span>{WEAPONS[w].name}{WEAPONS[w].ammo ? ` (${h.inv.rocks})` : ''}</span></button>)}</div>}
        {h.prompt && <div className={styles.prompt}>{h.prompt}</div>}
        {h.drive && <div className={styles.dash}>
          <span className={styles.speed}>{VEHICLES[h.drive.type].e} {Math.round(h.drive.v * 3.6)}<small>km/h</small></span>
          <div className={styles.dashBars}>
            <Bar label="🔧" v={h.drive.hp / h.drive.max * 100} c="#8ac84a" />
            {VEHICLES[h.drive.type].fuel && <Bar label="⛽" v={h.drive.fuel} c="#e8c83a" />}
            {h.drive.att.includes('nitro') && <Bar label="🔥" v={h.drive.nitro} c="#3a8aff" />}
          </div>
          <div className={styles.attRow}>{h.drive.att.map(a => <span key={a} title={ATTACH[a].name} className={a === 'rockets' && h.drive.rocket > 0 ? styles.cool : ''}>{ATTACH[a].e}</span>)}</div>
        </div>}
        {h.team?.length > 0 && <div className={styles.team}>{h.team.map((t, i) => <span key={i}>{MONSTERS[t.kind].e}<small>Lv{t.lvl}</small></span>)}</div>}
        {h.o2 != null && <div className={styles.o2}><Bar label="🫧" v={h.o2} c="#7ad8ff" />{h.o2 < 30 && <small>Swim up for air!</small>}</div>}
        {h.boss && <div className={styles.boss}><b>💀 MEGA ZOMBIE{h.boss.phase === 3 ? ' (FURIOUS!)' : h.boss.phase === 2 ? ' (ANGRY!)' : ''}</b><div><i style={{ width: `${Math.max(0, h.boss.hp / h.boss.max * 100)}%` }} /></div></div>}
        <div className={styles.keysBox} title="Golden keys open the Zombie Pit">{['forest', 'mountain', 'sea'].map(k => <span key={k} className={h.golds?.[k] ? styles.got : ''}>{h.golds?.[k] ? '🔑' : ZONES[k].e}</span>)}</div>
        {h.inSafe && <div className={styles.safe}>🏠 Safe zone: zombies can't come in your yard. You heal here.</div>}
        {h.flash && <div className={styles.flash}>🔦</div>}
      </>}
      {fade > 0 && <div key={'f' + fade} className={styles.fade} />}
      {banner && <div className={`${styles.banner} ${banner.boss ? styles.bossBanner : ''}`}><span>{banner.e}</span>{banner.name}</div>}
      <div className={styles.msgs}>{msgs.map(m => <div key={m.id}>{m.text}</div>)}</div>
      {!locked && !pop && <div className={styles.wrap} onClick={() => game.current?.lock()}><div className={styles.card}>
        <h2>🧟 Click to play</h2>
        <p>WASD move · Mouse look · <b>Click</b> swing · Shift run · Space jump<br /><b>E</b> search / open / go inside · <b>F</b> flashlight · <b>Q</b> eat · <b>H</b> bandage · <b>R</b> {save.dogName}, sniff! · <b>1–4</b> weapons</p>
        <p className={styles.small}>Tip: zombies hear you running and searching. They see your flashlight at night. Find 🗝️ keys to open 🔒 garages full of good stuff.</p>
        <div className={styles.row}><button className={styles.big} onClick={(e) => { e.stopPropagation(); game.current?.lock() }}>▶ Play</button><button onClick={(e) => { e.stopPropagation(); quit() }}>🏠 Menu</button></div>
      </div></div>}
      {pop?.kind === 'safe' && <div className={styles.wrap}><div className={`${styles.card} ${styles.wide}`}>
        <h2>🏠 Your safe house</h2>
        <div className={styles.tabs}>{[['home', '🛏️ Home'], ['shop', `🔧 Workshop (⚙️${h.inv?.scrap})`], ['pen', `🐾 Monsters (${save.monsters?.length || 0})`]].map(([k, l]) => <button key={k} className={(pop.tab || 'home') === k ? styles.on : ''} onClick={() => setPop({ ...pop, tab: k })}>{l}</button>)}</div>
        {pop.tab === 'shop' && <Workshop game={game} save={save} h={h} say={say} />}
        {pop.tab === 'pen' && <Pen game={game} save={save} />}
        {(pop.tab || 'home') === 'home' && <>
        <p>Boards on the windows, a cozy lamp, and a bed for you and {save.dogName}.</p>
        <div className={styles.row}>
          <button onClick={() => game.current.eat()}>🥫 Eat ({h.inv?.food})</button>
          <button onClick={() => game.current.heal()}>🩹 Bandage ({h.inv?.bandage})</button>
        </div>
        {pop.night ? <button className={styles.big} onClick={() => { game.current.sleep(); close() }}>🛏️ Sleep until morning</button> : <p className={styles.small}>You can sleep once it gets dark.</p>}
        </>}
        <button onClick={close}>🚪 Go back outside</button>
      </div></div>}
      {pop?.kind === 'gold' && <div className={styles.wrap}><div className={styles.card}>
        <span className={styles.bigE}>🔑</span>
        <h2>A golden key!</h2>
        <p>You found the golden key from {ZONES[pop.zone].name} {ZONES[pop.zone].e}, plus 🪙30, 🥫2 and ⚙️5.</p>
        <p><b>{pop.count} of 3</b> golden keys. {pop.count >= 3 ? 'You have them ALL! The 💀 Zombie Pit gate on the west side of the city is open… the Mega Zombie is waiting.' : 'Find the rest to open the 💀 Zombie Pit.'}</p>
        <button className={styles.big} onClick={() => setPop(null)}>Awesome!</button>
      </div></div>}
      {pop?.kind === 'win' && <div className={styles.wrap}><div className={styles.card}>
        <span className={styles.bigE}>🏆</span>
        <h2>You beat the Mega Zombie!</h2>
        <p>KA-SPLOOSH! The Mega Zombie popped into a giant puddle of goo. You, {save.dogName} and your monster team saved the city!</p>
        <p>{save.dogName} found a 👑 golden crown in the goo and is wearing it now. You also got 🪙200.</p>
        <p className={styles.small}>{pop.wins > 1 ? `You've beaten it ${pop.wins} times!` : ''} Go back to the Zombie Pit any time to fight it again. It comes back stronger every time!</p>
        <button className={styles.big} onClick={() => setPop(null)}>We did it!</button>
      </div></div>}
      {pop?.kind === 'tamed' && <div className={styles.wrap}><div className={styles.card}>
        <span className={styles.bigE}>{MONSTERS[pop.m].e}</span>
        <h2>You tamed {MONSTERS[pop.m].name}!</h2>
        <p>Your new monster buddy {MONSTERS[pop.m].power}. {pop.team ? 'It will follow you and fight zombies!' : 'Your team is full (2 monsters), so it went to live in your yard. Swap who comes along in the safe house.'} Monsters level up when they poof zombies.</p>
        <button className={styles.big} onClick={() => setPop(null)}>Let's go!</button>
      </div></div>}
      {pop?.kind === 'weapon' && <div className={styles.wrap}><div className={styles.card}>
        <span className={styles.bigE}>{WEAPONS[pop.w].e}</span>
        <h2>You found a {WEAPONS[pop.w].name}!</h2>
        <p>It hits harder than your bat. Press <b>{h.weapons?.indexOf(pop.w) + 1}</b> to hold it.</p>
        <button className={styles.big} onClick={() => { game.current.hold(pop.w); setPop(null) }}>Grab it!</button>
      </div></div>}
      {pop?.kind === 'dead' && <div className={styles.wrap}><div className={styles.card}>
        <span className={styles.bigE}>🐶</span>
        <h2>You got too scratched up!</h2>
        <p>{save.dogName} dragged you all the way home to the safe house. Phew! Some of your stuff fell out on the way: 🥫{pop.lost.food} 🪨{pop.lost.rocks} ⚙️{pop.lost.scrap} 🪙{pop.lost.coins}</p>
        <button className={styles.big} onClick={() => { game.current.respawn(); setPop(null) }}>Wake up</button>
      </div></div>}
    </div>
  )
}
function Bar({ label, v, c }) { return <div className={styles.bar}><span>{label}</span><div><i style={{ width: `${Math.max(0, Math.min(100, v))}%`, background: c }} /></div></div> }

function Workshop({ game, save, h, say }) {
  const [, f] = useState(0)
  const r = (x, good) => { if (x.ok) say(good); else if (x.why) say(x.why); f(n => n + 1) }
  return <div className={styles.shop}>
    <p className={styles.small}>Build vehicles and bolt on cool stuff with ⚙️ scrap from cars, dumpsters and garages. Your ride waits outside the gate.</p>
    {Object.entries(VEHICLES).map(([t, V]) => {
      const mine = save.vehicles[t]
      return <div key={t} className={styles.veh}>
        <div className={styles.vehHead}><span className={styles.vehE}>{V.e}</span><div><b>{V.name}</b><small>{V.desc} · {V.slots} attachment slots{V.fuel ? ' · uses ⛽' : ''}</small></div>
          {!mine ? <button className={styles.big2} onClick={() => r(game.current.buildVehicle(t), `${V.e} You built the ${V.name}! It's parked outside the gate.`)}>Build ⚙️{V.cost}</button>
            : <div className={styles.row}>{save.ride?.type !== t && <button onClick={() => r(game.current.takeOut(t), `${V.e} Your ${V.name} is outside the gate.`)}>🚗 Take it out</button>}{mine.hp < V.hp && <button onClick={() => r(game.current.repairVehicle(t), '🔧 Good as new!')}>🔧 Fix ({Math.round(mine.hp / V.hp * 100)}%)</button>}</div>}
        </div>
        {mine && <div className={styles.atts}>{Object.entries(ATTACH).map(([a, A]) => <button key={a} disabled={mine.att.includes(a)} className={mine.att.includes(a) ? styles.have : ''} title={A.desc} onClick={() => r(game.current.addAttach(t, a), `${A.e} ${A.name} attached!`)}><span>{A.e}</span>{A.name}<small>{mine.att.includes(a) ? '✓ on it' : `⚙️${A.cost}`}</small></button>)}</div>}
      </div>
    })}
    <p className={styles.small}>⛽ {Math.round(save.fuel)}% gas in the tank · {h.inv?.fuel} gas cans</p>
  </div>
}
function Pen({ game, save }) {
  const [, f] = useState(0)
  if (!save.monsters?.length) return <p className={styles.small}>No monsters yet! When a wild monster (⭐ on your map) shows up, hit it until it's dizzy 💫, then walk up and press <b>T</b> to tame it with a snack 🥫. You can tame: {Object.values(MONSTERS).map(m => m.e + ' ' + m.name).join(', ')}.</p>
  const toggle = (id) => { const t = save.team.includes(id) ? save.team.filter(x => x !== id) : [...save.team, id].slice(-2); game.current.setTeam(t); f(n => n + 1) }
  return <div className={styles.shop}>
    <p className={styles.small}>Pick up to 2 monsters to come with you. The others play in your yard.</p>
    <div className={styles.atts}>{save.monsters.map(m => <button key={m.id} className={save.team.includes(m.id) ? styles.have : ''} onClick={() => toggle(m.id)}><span>{MONSTERS[m.kind].e}</span>{MONSTERS[m.kind].name}<small>Lv {m.lvl} · {save.team.includes(m.id) ? '✓ on your team' : 'in the yard'}</small><small>{MONSTERS[m.kind].power}</small></button>)}</div>
  </div>
}
