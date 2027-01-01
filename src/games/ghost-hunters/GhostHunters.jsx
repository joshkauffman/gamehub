// ── Grimstone Hotel: Ghost Hunters ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './GhostHunters.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio, startMusic, stopMusic } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { createGame, newSave } from './game.js'
import { FLOORS, GHOSTS, UPGRADES, UPGRADE_ORDER } from './data.js'

const KEY = () => pkey('ghost-hunters')
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY())); return s && s.v === 1 ? s : null } catch { return null } }
const store = (S) => { try { localStorage.setItem(KEY(), JSON.stringify(S)) } catch { /* */ } }

export default function GhostHunters() {
  const [screen, setScreen] = useState('title'), [saved, setSaved] = useState(load)
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.title}>
          <div className={styles.ghostsRow}><i /><i /><i /></div>
          <h1 className={styles.logo}>Grimstone Hotel<span>Ghost Hunters</span></h1>
          <p>The old Grimstone Hotel is full of naughty ghosts! Grab your flashlight and your ghost vacuum, team up with Wisp the friendly ghost, and clear the hotel floor by floor. Solve the room puzzles, find the treasure, and catch the boss ghosts.</p>
          <div className={styles.row}>
            {saved && <button className={styles.big} onClick={() => { unlockAudio(); sfx('click'); setScreen('play') }}>Keep hunting ({saved.caught} ghosts caught)</button>}
            <button className={saved ? styles.alt : styles.big} onClick={() => { if (saved && !window.confirm('Start over? Your ghosts and coins will be gone.')) return; unlockAudio(); const s = newSave(); store(s); setSaved(s); setScreen('play') }}>New game</button>
          </div>
          <div className={styles.how}>
            <span><b>W A S D</b> walk · <b>mouse</b> look around</span>
            <span><b>Left click</b> (or F) FLASH your flashlight to stun a ghost</span>
            <span><b>Hold right click</b> (or Space) to vacuum. Walk AWAY from the ghost to catch it faster!</span>
            <span><b>E</b> search furniture, open chests, solve puzzles, use the elevator</span>
          </div>
          <Link to="/" className={styles.link}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'play' && <Play start={saved || newSave()} onQuit={(S) => { setSaved(S); setScreen('title') }} />}
    </div>
  )
}

function Play({ start, onQuit }) {
  const ref = useRef(null), api = useRef(null)
  const [hud, setHud] = useState(null), [menu, setMenu] = useState(null), [ending, setEnding] = useState(false), [locked, setLocked] = useState(false), [room, setRoom] = useState(''), [, redraw] = useState(0)
  const shot = new URLSearchParams(window.location.search).has('shot')
  useEffect(() => {
    const S = JSON.parse(JSON.stringify(start))
    const A = createGame(ref.current, S, {
      free: UNLOCK_ALL, save: store, sound: (k) => sfx(k), earn: (k, n) => earn(k, n),
      hud: setHud, menu: setMenu, lock: setLocked, room: setRoom, ending: () => { setEnding(true); document.exitPointerLock?.() },
    })
    api.current = A; window.__ghost = A
    startMusic('spooky', 0.8)
    return () => { A.dispose(); stopMusic(); window.__ghost = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const A = api.current, S = A?.S
  const close = () => { setMenu(null); A.closeMenu() }
  return (
    <div className={styles.wrap}>
      <canvas ref={ref} className={styles.canvas} />
      {hud && <>
        {hud.goggles && <div className={styles.goggles} />}
        {hud.wet > 0 && <div className={styles.wet} style={{ opacity: Math.min(1, hud.wet) }} />}
        {hud.scare > 0 && <div className={styles.scare} style={{ opacity: Math.min(1, hud.scare * 2) }} />}
        {hud.splat > 0 && <div className={styles.splat} style={{ opacity: Math.min(1, hud.splat) }}><i /><i /><i /><i /></div>}
        <div className={styles.vignette} />
        <div className={styles.cross}><i className={hud.flash > 0 ? styles.crossCool : ''} /></div>
        <div className={styles.top}>
          <span className={styles.hearts}>{Array.from({ length: hud.max }, (_, k) => <i key={k} className={k < hud.hearts ? styles.heartOn : ''} />)}</span>
          <span className={styles.coins}><i className={styles.coinIco} />{hud.coins}<i className={styles.gemIco} />{hud.gems}</span>
          <span>{hud.caught} ghosts caught</span>
          {hud.key && <span className={styles.keyTag}>KEY</span>}
          {hud.hasGoggles && <span className={hud.goggles ? styles.gogOn : styles.gog}>Goggles (G)<i style={{ width: `${hud.gogBat * 100}%` }} /></span>}
          {hud.slow && <span className={styles.keyTag} style={{ background: '#5ac8ff' }}>WET</span>}
        </div>
        <div className={styles.where}>{hud.floor < 0 ? 'The Lobby' : FLOORS[hud.floor].name}<small>{room}</small></div>
        {hud.msg && <div className={styles.wisp}><i className={styles.wispFace} /><span>{hud.msg}</span></div>}
        {hud.prompt && !menu && <div className={styles.prompt}>{hud.prompt}</div>}
        {hud.tug && <div className={styles.tug}><b>{hud.tug.name}</b><div><span style={{ width: `${Math.max(0, hud.tug.hp) * 100}%` }} /></div><em className={hud.tug.away ? styles.pullGood : styles.pullHint}>{hud.tug.away ? 'PULLING! Keep going!' : 'Walk AWAY from the ghost to pull harder!'}</em></div>}
        {hud.boss && <div className={styles.boss}><b>{hud.boss.name}</b><span>{Array.from({ length: hud.boss.max }, (_, k) => <i key={k} className={k < hud.boss.phase ? styles.bossOn : ''} />)}</span></div>}
        {hud.faint && <div className={styles.faint}>You fainted!</div>}
      </>}
      {!locked && !menu && !shot && (
        <div className={styles.overlay} onClick={() => A?.lock()}>
          <div className={styles.card}>
            <h2>Click to play</h2>
            <p><b>Left click</b> to flash · <b>hold right click</b> to vacuum · <b>E</b> to search and use things</p>
            <div className={styles.row}><button className={styles.big}>Play</button><button className={styles.alt} onClick={(e) => { e.stopPropagation(); setMenu('guide') }}>Ghost guide</button><button className={styles.alt} onClick={(e) => { e.stopPropagation(); A.save(); onQuit(A.S) }}>Save and quit</button></div>
          </div>
        </div>
      )}
      {menu === 'elevator' && S && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>The Elevator</h2>
          <div className={styles.floors}>
            <button className={styles.floorBtn} onClick={() => A.goFloor(-1)}><b>Lobby</b><small>Professor Pepper's gadgets</small></button>
            {FLOORS.map((F, i) => { const open = UNLOCK_ALL || i <= S.unlocked, pr = S.progress[i], done = pr?.boss; return (
              <button key={i} className={styles.floorBtn} disabled={!open} onClick={() => A.goFloor(i)}><b>{F.name}</b><small>{!open ? (i === 3 && !S.goggles ? 'You need Ghost Goggles first (beat floor 3)' : `Catch the boss on floor ${i} first`) : done ? 'All clear! Boss caught.' : `${(pr?.cleared || []).filter(Boolean).length} of ${F.rooms.length} rooms cleared`}</small></button>) })}
          </div>
          <button className={styles.alt} onClick={close}>Stay here</button>
        </div></div>
      )}
      {ending && (
        <div className={styles.overlay}><div className={`${styles.card} ${styles.wide}`}>
          <h2>The Hotel is Saved!</h2>
          <p>You caught Lord Grimstone and every naughty ghost in the Grimstone Hotel! Now that nobody is grumpy anymore, the ghosts all want to be friends. They are throwing a party for you in the lobby!</p>
          <p className={styles.thanks}>Starring you, the bravest ghost hunter ever. With Wisp, Professor Pepper, and {S?.caught} caught ghosts.</p>
          <div className={styles.row}><button className={styles.big} onClick={() => { setEnding(false); A.goFloor(-1) }}>Go to the party!</button><button className={styles.alt} onClick={() => { setEnding(false); A.lock() }}>Keep exploring</button></div>
        </div></div>
      )}
      {menu === 'shop' && S && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>Professor Pepper's Gadgets</h2>
          <p>"Ah, a ghost hunter! Bring me coins and I'll power up your gear!" You have <b>{S.coins}</b> coins and <b>{S.gems}</b> gems.</p>
          <div className={styles.shop}>{UPGRADE_ORDER.map(id => { const U = UPGRADES[id], lvl = S.up[id] || 0, cost = U.levels[lvl]; return (
            <button key={id} className={styles.shopItem} disabled={cost === undefined || (!UNLOCK_ALL && S.coins < cost)} onClick={() => { A.buy(id); redraw(x => x + 1) }}>
              <b>{U.name}{U.levels.length > 1 ? ` ${Math.min(lvl + 1, U.levels.length)}` : ''}</b><small>{U.desc}</small><em>{cost === undefined ? 'Got it!' : UNLOCK_ALL ? 'Free' : `${cost} coins`}</em>
            </button>) })}</div>
          {S.goggles ? <p className={styles.thanks}>Ghost Goggles: yours! Press G to see invisible ghosts.</p> : <p className={styles.thanks}>"I'm building something special: GHOST GOGGLES! Beat the boss of floor 3 and they'll be ready."</p>}
          <button className={styles.big} onClick={close}>Thanks, Professor!</button>
        </div></div>
      )}
      {menu === 'guide' && S && (
        <div className={styles.overlay}><div className={`${styles.card} ${styles.wide}`}>
          <h2>Ghost Guide</h2>
          <div className={styles.guide}>{Object.entries(GHOSTS).map(([k, g]) => { const got = S.seen[k] || UNLOCK_ALL; return (
            <div key={k} className={styles.guideRow}><i style={{ background: got ? g.color : '#3a3048' }} className={styles.guideGhost} /><span><b>{got ? g.name : '???'}</b><small>{got ? g.desc : 'Not found yet.'}</small></span></div>) })}</div>
          <button className={styles.big} onClick={() => setMenu(null)}>Back</button>
        </div></div>
      )}
    </div>
  )
}
