// ── Nightfall Knights: survive the night! Medieval heroes vs. a horde of monsters ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './NightfallKnights.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { HEROES, HERO_ORDER, WEAPONS, WEAPON_ORDER, PASSIVES, PASSIVE_ORDER, EVOS, MAPS, MAP_ORDER, SHOP, SHOP_ORDER, shopCost } from './data.js'
import { createRun, VW, VH, levelText } from './engine.js'
import { iconURL, heroURL } from './sprites.js'

const KEY = () => pkey('nightfall-knights')
const fresh = () => ({ gold: 0, shop: {}, heroes: { rowan: true, willa: true }, beaten: {}, best: {}, evos: {}, kills: 0, runs: 0, chickens: 0 })
const load = () => { try { return { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY())) || {}) } } catch { return fresh() } }
const heroOpen = (S, id) => UNLOCK_ALL || S.heroes[id]
const mapOpen = (S, id) => UNLOCK_ALL || !MAPS[id].needs || S.beaten[MAPS[id].needs]
const fmt = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`

export default function NightfallKnights() {
  const [S, setS] = useState(load)
  const [screen, setScreen] = useState('title')
  const [players, setPlayers] = useState(1)
  const [picked, setPicked] = useState([])
  const [map, setMap] = useState('forest')
  const [result, setResult] = useState(null)
  const save = (fn) => setS(old => { const n = JSON.parse(JSON.stringify(old)); fn(n); try { localStorage.setItem(KEY(), JSON.stringify(n)) } catch { /* ignore */ } return n })
  const go = (s) => { sfx('click'); setScreen(s) }
  useEffect(() => { window.__nightGo = (heroes, m) => { setPicked(heroes); setPlayers(heroes.length); setMap(m); setScreen('play') } }, [])
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.title}>
          <div className={styles.heroesRow}>{['rowan', 'willa', 'merrin', 'greta'].map(h => <img key={h} src={heroURL(h)} alt="" />)}</div>
          <h1 className={styles.logo}>Nightfall Knights</h1>
          <p>Night has fallen on the kingdom and the monsters are coming. Your weapons and magic attack all by themselves. Just move, grab the glowing gems to level up, and survive until dawn!</p>
          <div className={styles.row}>
            <button className={styles.big} onClick={() => { unlockAudio(); setPlayers(1); setPicked([]); go('heroes') }}>1 Player</button>
            <button className={styles.big} onClick={() => { unlockAudio(); setPlayers(2); setPicked([]); go('heroes') }}>2 Players</button>
          </div>
          <div className={styles.row}>
            <button className={styles.alt} onClick={() => go('shop')}>Shop <small>({S.gold} gold)</small></button>
            <button className={styles.alt} onClick={() => go('book')}>Collection</button>
          </div>
          <p className={styles.small}>Player 1: <b>W A S D</b>{' · '}Player 2: <b>Arrow keys</b>{' · '}<b>Esc</b> to pause</p>
          <Link to="/" className={styles.link}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'heroes' && (
        <div className={styles.panel}>
          <h2>{players > 1 ? `Player ${picked.length + 1}: pick your hero` : 'Pick your hero'}</h2>
          <div className={styles.heroGrid}>{HERO_ORDER.map(id => { const H = HEROES[id], open = heroOpen(S, id), W = WEAPONS[H.weapon]; if (H.secret && !open) return (
            <div key={id} className={`${styles.heroCard} ${styles.secretCard}`}><img src={heroURL(id)} alt="" className={styles.locked} /><b>???</b><span>Secret character</span><small>{H.secret.hint}</small></div>); return (
            <button key={id} className={`${styles.heroCard} ${picked.includes(id) ? styles.taken : ''}`} onClick={() => {
              if (!open) { if (S.gold >= H.cost) { save(n => { n.gold -= H.cost; n.heroes[id] = true }); sfx('win') } else sfx('boom'); return }
              const next = [...picked, id]; sfx('click'); setPicked(next); if (next.length >= players) setScreen('map')
            }}>
              <img src={heroURL(id)} alt="" className={open ? '' : styles.locked} />
              <b>{H.name}</b><span>{H.title}</span>
              <small><img src={iconURL(H.weapon)} alt="" />{W.name}</small>
              <small>{H.bonusText}</small>
              {!open && <em>{H.cost} gold to unlock</em>}
            </button>) })}</div>
          <button className={styles.alt} onClick={() => go('title')}>Back</button>
        </div>
      )}
      {screen === 'map' && (
        <div className={styles.panel}>
          <h2>Pick a place to defend</h2>
          <div className={styles.mapGrid}>{MAP_ORDER.map(id => { const M = MAPS[id], open = mapOpen(S, id); return (
            <button key={id} disabled={!open} className={styles.mapCard} style={{ background: `linear-gradient(${M.ground[2]}, ${M.ground[0]})` }} onClick={() => { setMap(id); go('play') }}>
              <b>{M.name}</b><small>{M.desc}</small>
              <span>{open ? (S.beaten[id] ? `Beaten! Best: ${fmt(S.best[id] || 0)}` : S.best[id] ? `Best: ${fmt(S.best[id])}` : 'Not beaten yet') : `Beat ${MAPS[M.needs].name} first`}</span>
            </button>) })}</div>
          <button className={styles.alt} onClick={() => { setPicked([]); go('heroes') }}>Back</button>
        </div>
      )}
      {screen === 'play' && <Play key={picked.join() + map + S.runs} S={S} heroes={picked} map={map} onEnd={(r) => {
        // secret characters!
        const secrets = [], chick = (S.chickens || 0) + (r.chickens || 0), kills = S.kills + r.kills, beaten = { ...S.beaten, ...(r.win ? { [r.map]: true } : {}) }
        const check = (id, ok) => { if (ok && !S.heroes[id]) secrets.push(id) }
        check('cluck', chick >= 50); check('skelly', kills >= 3000); check('frog', r.crown); check('warlockhero', MAP_ORDER.every(m => beaten[m]))
        save(n => {
          n.gold += r.gold; n.kills += r.kills; n.runs++; n.chickens = (n.chickens || 0) + (r.chickens || 0); n.best[r.map] = Math.max(n.best[r.map] || 0, r.time); if (r.win) n.beaten[r.map] = true; for (const e of r.evos) n.evos[e] = true
          for (const id of secrets) n.heroes[id] = true
        })
        r.secrets = secrets; if (secrets.length) { sfx('secret'); earn('nightfall:secret:' + secrets[0], 5) }
        if (r.win) earn(`nightfall:${r.map}`, 10); if (r.time > 300) earn(`nightfall:5min:${r.map}`, 3)
        setResult(r); setScreen('results')
      }} />}
      {screen === 'results' && result && (
        <div className={styles.panel}>
          <h2>{result.win ? 'Dawn! You survived the night!' : 'The night was too strong...'}</h2>
          <div className={styles.stats}>
            <span>Time <b>{fmt(result.time)}</b></span><span>Level <b>{result.level}</b></span><span>Monsters beaten <b>{result.kills}</b></span><span>Gold found <b>{result.gold}</b></span>
          </div>
          {result.secrets?.map(id => <div key={id} className={styles.secretWin}><img src={heroURL(id)} alt="" /><span>SECRET CHARACTER UNLOCKED!<b>{HEROES[id].name} {HEROES[id].title}</b></span></div>)}
          {result.evos.length > 0 && <p>You evolved: <b>{result.evos.map(id => Object.values(EVOS).find(e => e.id === id)?.name).join(', ')}</b>!</p>}
          {result.win && MAP_ORDER[MAP_ORDER.indexOf(result.map) + 1] && <p className={styles.unlock}>New place unlocked: <b>{MAPS[MAP_ORDER[MAP_ORDER.indexOf(result.map) + 1]].name}</b>!</p>}
          <p className={styles.small}>Spend your gold in the shop to get stronger for next time.</p>
          <div className={styles.row}><button className={styles.big} onClick={() => go('map')}>Play again</button><button className={styles.alt} onClick={() => go('shop')}>Shop</button><button className={styles.alt} onClick={() => go('title')}>Title</button></div>
        </div>
      )}
      {screen === 'shop' && <Shop S={S} save={save} onBack={() => go('title')} />}
      {screen === 'book' && <Book S={S} onBack={() => go('title')} />}
    </div>
  )
}

function Play({ S, heroes, map, onEnd }) {
  const ref = useRef(null), run = useRef(null)
  const [lvl, setLvl] = useState(null), [chest, setChest] = useState(null), [paused, setPaused] = useState(false), [msg, setMsg] = useState([]), [shown, setShown] = useState(0)
  useEffect(() => {
    const r = createRun({ canvas: ref.current, heroes, map, save: S, hooks: {
      levelUp: (x) => { setLvl(x); sfx('heart') },
      chest: (x) => { setChest(x); setShown(0) },
      pause: () => { setPaused(p => { const n = !p; r.setPause(n); return n }) },
      say: (t) => setMsg(m => [...m.slice(-2), { t, id: Math.random() }]),
      sound: (k) => sfx(k),
      end: (res) => setTimeout(() => onEnd(res), 900),
    } })
    run.current = r; window.__night = r
    return () => r.dispose()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!msg.length) return; const t = setTimeout(() => setMsg(m => m.slice(1)), 3200); return () => clearTimeout(t) }, [msg])
  // the treasure chest shows its prizes one at a time
  useEffect(() => { if (!chest) return; if (shown < chest.items.length + 1) { const t = setTimeout(() => { setShown(s => s + 1); sfx('tick') }, 550); return () => clearTimeout(t) } }, [chest, shown])
  // keys 1-4 pick a level-up card
  useEffect(() => {
    const k = (e) => {
      if (lvl) { const n = +e.key; if (n >= 1 && n <= lvl.choices.length) pick(lvl.choices[n - 1]) }
      else if (chest && shown > chest.items.length && (e.code === 'Space' || e.code === 'Enter')) closeChest()
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  const pick = (c) => { setLvl(null); run.current.choose(c) }
  const closeChest = () => { setChest(null); run.current.resume() }
  return (
    <div className={styles.gameWrap}>
      <canvas ref={ref} width={VW} height={VH} className={styles.canvas} />
      <div className={styles.msgs}>{msg.map(m => <div key={m.id}>{m.t}</div>)}</div>
      {lvl && (
        <div className={styles.overlay}><div className={styles.levelBox}>
          <h2>Level up!{lvl.two ? ` Player ${lvl.pi + 1} picks` : ''}</h2>
          <div className={styles.cards}>{lvl.choices.map((c, i) => (
            <button key={i} className={styles.card} onClick={() => pick(c)}>
              <small className={styles.key}>{i + 1}</small>
              <img src={iconURL(c.id === 'chicken' ? 'heart' : c.id)} alt="" />
              <b>{c.kind === 'weapon' ? WEAPONS[c.id].name : c.kind === 'passive' ? PASSIVES[c.id].name : c.kind === 'gold' ? '25 gold' : 'Roast chicken'}</b>
              <em>{c.kind === 'weapon' || c.kind === 'passive' ? (c.lv === 1 ? 'NEW!' : `Level ${c.lv}`) : ''}</em>
              <span>{c.kind === 'weapon' ? (c.lv === 1 ? WEAPONS[c.id].desc : levelText(c.id, c.lv)) : c.kind === 'passive' ? PASSIVES[c.id].desc : c.kind === 'gold' ? 'Some gold for the shop.' : 'Heal 30 health.'}</span>
              {c.kind === 'weapon' && c.lv === 1 && <span className={styles.evoHint}>Evolves with: {PASSIVES[EVOS[c.id].item].name}</span>}
              {c.kind === 'passive' && c.lv === 1 && <span className={styles.evoHint}>Helps evolve: {Object.entries(EVOS).filter(([, e]) => e.item === c.id).map(([w]) => WEAPONS[w].name).join(', ')}</span>}
            </button>))}</div>
        </div></div>
      )}
      {chest && (
        <div className={styles.overlay}><div className={styles.chestBox}>
          <h2>Treasure chest!{chest.two ? ` (Player ${chest.pi + 1})` : ''}</h2>
          <div className={`${styles.chest} ${shown > 0 ? styles.chestOpen : ''}`}><i /><i /></div>
          <div className={styles.prizes}>{chest.items.slice(0, shown).map((it, i) => (
            <div key={i} className={it.kind === 'evo' ? `${styles.prize} ${styles.evo}` : styles.prize}>
              <img src={iconURL(it.id)} alt="" /><b>{it.kind === 'evo' ? `EVOLVED: ${it.name}!` : `${it.name} level ${it.lv}`}</b>{it.desc && <small>{it.desc}</small>}
            </div>))}
            {shown > chest.items.length && <div className={styles.prize}><img src={iconURL('gold')} alt="" /><b>+{chest.gold} gold</b></div>}
          </div>
          {shown > chest.items.length && <button className={styles.big} onClick={closeChest}>Keep going!</button>}
        </div></div>
      )}
      {paused && !lvl && !chest && (
        <div className={styles.overlay}><div className={styles.levelBox}>
          <h2>Paused</h2>
          <div className={styles.row}><button className={styles.big} onClick={() => { setPaused(false); run.current.setPause(false) }}>Keep going</button><button className={styles.alt} onClick={() => { setPaused(false); run.current.setPause(false); run.current.quit() }}>Give up (keep your gold)</button></div>
        </div></div>
      )}
    </div>
  )
}

function Shop({ S, save, onBack }) {
  return (
    <div className={styles.panel}>
      <h2>The Armory</h2>
      <p>You have <b className={styles.goldText}>{S.gold} gold</b>. These upgrades last forever.</p>
      <div className={styles.shopGrid}>{SHOP_ORDER.map(id => { const it = SHOP[id], lvl = S.shop[id] || 0, cost = UNLOCK_ALL ? 0 : shopCost(id, lvl), max = lvl >= it.max; return (
        <button key={id} className={styles.shopItem} disabled={max || S.gold < cost} onClick={() => { save(n => { n.gold -= cost; n.shop[id] = lvl + 1 }); sfx('win') }}>
          <b>{it.name}</b><small>{it.desc}</small>
          <span className={styles.pips}>{Array.from({ length: it.max }, (_, k) => <i key={k} className={k < lvl ? styles.pipOn : ''} />)}</span>
          <em>{max ? 'Maxed!' : cost ? `${cost} gold` : 'Free'}</em>
        </button>) })}</div>
      <button className={styles.alt} onClick={onBack}>Back</button>
    </div>
  )
}
function Book({ S, onBack }) {
  const [tab, setTab] = useState('evos')
  return (
    <div className={`${styles.panel} ${styles.wide}`}>
      <h2>Collection</h2>
      <div className={styles.row}><button className={tab === 'evos' ? styles.big : styles.alt} onClick={() => setTab('evos')}>Evolutions</button><button className={tab === 'secrets' ? styles.big : styles.alt} onClick={() => setTab('secrets')}>Secrets</button></div>
      {tab === 'secrets' && <div className={styles.book}>{HERO_ORDER.filter(id => HEROES[id].secret).map(id => { const H = HEROES[id], got = S.heroes[id] || UNLOCK_ALL; return (
        <div key={id} className={styles.secretRow}><img src={heroURL(id)} alt="" className={got ? '' : styles.locked} /><span><b>{got ? `${H.name} ${H.title}` : '???'}</b><small>{got ? H.bonusText : H.secret.hint}</small>{!got && H.secret.kind === 'chickens' && <small>Chickens eaten: {S.chickens || 0} / 50</small>}{!got && H.secret.kind === 'kills' && <small>Monsters beaten: {S.kills} / 3000</small>}{!got && H.secret.kind === 'allmaps' && <small>Places survived: {MAP_ORDER.filter(m => S.beaten[m]).length} / 6</small>}</span></div>) })}</div>}
      {tab === 'evos' && <>
      <p className={styles.small}>Get a weapon to level 8, own its matching item, then open a treasure chest from a boss to evolve it!</p>
      <div className={styles.book}>{WEAPON_ORDER.map(id => { const E = EVOS[id], got = S.evos[E.id] || UNLOCK_ALL; return (
        <div key={id} className={styles.bookRow}>
          <img src={iconURL(id)} alt="" /><span><b>{WEAPONS[id].name}</b><small>{WEAPONS[id].desc}</small></span>
          <span className={styles.plus}>+</span><img src={iconURL(E.item)} alt="" /><span className={styles.plus}>=</span>
          <span className={got ? '' : styles.mysteryText}><b>{got ? E.name : '???'}</b><small>{got ? E.desc : `Needs: ${PASSIVES[E.item].name}`}</small></span>
        </div>) })}</div>
      </>}
      <p className={styles.small}>Monsters beaten in all: <b>{S.kills}</b> · Nights played: <b>{S.runs}</b></p>
      <button className={styles.alt} onClick={onBack}>Back</button>
    </div>
  )
}
void PASSIVE_ORDER
