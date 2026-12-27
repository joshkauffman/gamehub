// ── The Blacksmith's Apprentice ──
// A first-person forging game designed by pdawg. You arrive in Highwall with
// your father's broken sword, Emberheart, and work your way from apprentice to
// grandmaster: heat, hammer, quench, temper, grind and build every piece by hand.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Blacksmith.module.css'
import { ITEMS, METALS, GEMS, STUFF, KINDS_OF_STEP, TEMPER_COLORS, RANKS, UPGRADES, HELPERS, RECIPES, CUSTOMERS, PLACES, STORY, MARKET, SECRETS, JOURNAL, TALK } from './data.js'
import { TOWN_PLAN, SECRET_IDS } from './town.js'
import * as G from './rules.js'
import { createScene, heatColor } from './scene.js'
import { sfx, setMuted, isMuted } from './sound.js'
import { pkey } from '../../hub/profiles.js'
import { earn } from '../../hub/coins.js'

const load = () => { try { const s = JSON.parse(localStorage.getItem(pkey(G.SAVE_KEY))); if (s?.v) s.secrets ||= {}; return s?.v ? s : null } catch { return null } }
const store = (s) => { try { localStorage.setItem(pkey(G.SAVE_KEY), JSON.stringify(s)) } catch { /* no storage */ } }
const BRANNOC = { id: 'brannoc', name: 'Master Brannoc', title: 'Old smith', emoji: '🧓', says: 'Show me what you can do. A plain iron dagger, nothing fancy.' }
const who = (id) => CUSTOMERS.find(c => c.id === id) || BRANNOC
const hexCss = (n) => '#' + n.toString(16).padStart(6, '0')
const STATION = { furnace: 'Furnace', bellows: 'Furnace', anvil: 'Anvil', quench: 'Quench barrel', grind: 'Grindstone', bench: 'Workbench', rack: 'Display rack', door: 'Front door', board: 'Order board' }

export default function Blacksmith() {
  const [save, setSave] = useState(load)
  const [muted, setMute] = useState(isMuted())
  return (
    <div className={styles.root}>
      <button className={styles.mute} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇' : '🔊'}</button>
      {!save ? <Title onStart={() => { const s = G.newSave(); s.door = [{ id: 'first', who: 'brannoc', item: 'dagger', metal: null, gem: null, minStars: 1, pay: 15, rep: 4, day: 1 }]; store(s); setSave(s) }} />
        : <Game start={save} onReset={() => { localStorage.removeItem(pkey(G.SAVE_KEY)); setSave(null) }} />}
    </div>
  )
}

function Title({ onStart }) {
  return (
    <div className={styles.title}>
      <div className={styles.titleArt}>⚒️</div>
      <h1>The Blacksmith's Apprentice</h1>
      <p>Heat the metal. Hammer the blade. Quench, temper, grind and build every weapon and every piece of armor by hand, in your own forge in the castle town of Highwall. Your father's sword is broken, and only a master smith can make it whole again.</p>
      <button className={styles.big} onClick={onStart}>Begin</button>
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}

function Game({ start, onReset }) {
  const wrap = useRef(null)
  const W = useRef(null)
  const S = useRef(start)
  const [, setTick] = useState(0)
  const bump = () => setTick(t => t + 1)
  const [place, setPlace] = useState('forge')
  const [station, setStation] = useState(null)
  const [panel, setPanel] = useState(null) // inventory, items, upgrades, map, …
  const [game, setGame] = useState(null) // a minigame running
  const [story, setStory] = useState(null)
  const [toasts, setToasts] = useState([])
  const [finished, setFinished] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const hits = useRef({})
  const [near, setNear] = useState(null) // a door you're standing at
  const block = useRef(false) // a panel or minigame is open: no walking
  const s = S.current
  const toast = (txt) => { const id = Math.random(); setToasts(t => [...t.slice(-3), { txt, id }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200) }
  const saveNow = () => store(S.current)

  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const w = createScene(cv, {
      onClick: (id, obj) => clickThing(id, obj),
      onNear: (d) => setNear(d),
      onEnter: (d) => enter(d),
      onSecret: (id) => findSecret(id),
      canWalk: () => !block.current,
    })
    w.setFound(S.current.secrets || {})
    W.current = w
    if (import.meta.env?.DEV) window.__bs = { S, w, G, click: (id) => clickThing(id) }
    const t = setInterval(saveNow, 3000)
    const st = G.nextStory(S.current); if (st) setStory({ key: st, page: 0 })
    return () => { clearInterval(t); saveNow(); w.dispose(); cv.remove() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // keep the 3D in step with the game
  useEffect(() => {
    const w = W.current; if (!w) return
    const j = s.job
    const at = game?.at || (station && STATION[station] ? (station === 'bellows' ? 'furnace' : station) : null)
    if (place === 'forge' && j) w.setPiece({ ...j, at: at && ['furnace', 'anvil', 'quench', 'grind', 'bench'].includes(at) ? at : KINDS_OF_STEP[G.jobStep(j)]?.at === 'furnace' ? 'furnace' : 'anvil' })
    else if (place === 'range' && game?.item) w.setPiece({ ...game.item, hilt: true, string: true, gadget: true, chain: true, polish: game.item.q / 100, at: 'range' })
    else w.setPiece(null)
    w.setRack(G.rackItems(s))
    w.setChickens(s.chickens)
    const held = game?.kind === 'spar' || place === 'yard' ? 'weapon' : place === 'mines' || place === 'pass' ? 'pick' : place === 'forest' ? 'axe' : game?.kind === 'hammer' || game?.kind === 'rings' || game?.kind === 'chain' ? 'hammer' : null
    w.setHeld(held, held === 'weapon' ? G.bestWeapon(s) : null)
  })

  function go(p, from) {
    W.current.setPlace(p, from); setPlace(p); setStation(null); setPanel(null); setGame(null); hits.current = {}
    if (p !== 'town' && p !== 'tunnels') W.current.resetPlace(p)
    if (p === 'range') W.current.resetRange()
    if (p !== 'forge') toast(`${PLACES[p]?.emoji || '🎯'} ${PLACES[p]?.name || 'The test range'}`)
  }
  // walking through a door (or a gate, or down a well)
  function enter(d) {
    const s = S.current
    if (d.id === 'town') { go('town', d.from || place); return }
    if (d.id === 'pass' && !s.story.master) { sfx.nope(); toast('💂 "Only master smiths may take the pass road. Come back when you\'re a Master."'); return }
    if (d.id === 'yard') { go('yard'); setGame({ kind: 'spar', foe: 'guard' }); return }
    go(d.id)
  }
  // finding a hidden place
  function findSecret(id) {
    const s = S.current, X = SECRETS[id]
    if (!X || s.secrets[id]) return
    s.secrets[id] = true
    const got = []
    if (X.gold) { s.gold += X.gold; got.push(`🪙 ${X.gold} gold`) }
    for (const [k, n] of Object.entries(X.inv || {})) { s.inv[k] = (s.inv[k] || 0) + n; got.push(`${n} ${METALS[k] ? METALS[k].name + ' bars' : STUFF[k]?.name || k}`) }
    for (const [k, n] of Object.entries(X.gems || {})) { s.gems[k] = (s.gems[k] || 0) + n; got.push(`${GEMS[k].emoji} ${GEMS[k].name}`) }
    sfx.magic()
    W.current.setFound(s.secrets)
    const n = SECRET_IDS.filter(k => s.secrets[k]).length
    setPanel({ secret: id, got, n })
    if (n === SECRET_IDS.length) earn('blacksmith-secrets', 25)
    else earn('blacksmith-secret-' + id, 3)
    saveNow(); bump()
  }
  function view(st) { W.current.setView(st || 'forge'); setStation(st); setPanel(null) }
  // clicking things in the world
  function clickThing(id, obj) {
    const s = S.current
    if (!id) return
    if (id === 'far') { toast('🚶 Walk closer to reach that.'); return }
    if (id.startsWith('talk:')) { toast(`💬 "${TALK[id.slice(5)]}"`); return }
    if (STATION[id]) { view(id === 'bellows' ? 'furnace' : id); return }
    if (id.startsWith('vein:')) {
      const [, i, kind] = id.split(':')
      const n = (hits.current[id] || 0) + 1; hits.current[id] = n
      W.current.hitThing(obj); W.current.swing(); sfx.pick()
      if (n === 3) {
        W.current.breakThing(obj)
        if (kind === 'gem') { const gs = Object.keys(GEMS), g = gs[Math.floor(Math.random() * (G.rank(s) >= 2 ? gs.length : 4))]; s.gems[g] = (s.gems[g] || 0) + 1; toast(`${GEMS[g].emoji} You found a ${GEMS[g].name}!`); sfx.magic() }
        else { const k = kind, c = 1 + (Math.random() < 0.4 ? 1 : 0); s.inv[k] = (s.inv[k] || 0) + c; toast(`🪨 +${c} ${STUFF[k].name}`) }
        bump()
      }
      return
    }
    if (id.startsWith('tree:')) {
      const n = (hits.current[id] || 0) + 1; hits.current[id] = n
      W.current.hitThing(obj); W.current.swing(); sfx.chop()
      if (n === 4) { W.current.breakThing(obj); s.inv.wood += 2; toast('🪵 +2 wood'); bump() }
      return
    }
    if (id === 'pit') { setPanel('pit'); return }
    if (id === 'queen') { setPanel('queen'); return }
    if (id === 'librarian') { setPanel('learn'); return }
    if (id === 'yard') { go('yard'); setGame({ kind: 'spar', foe: 'guard' }); return }
    if (id === 'adamantium') {
      if (!s.story.golem) { setStory({ key: 'golem', page: 0 }); return }
      const n = (hits.current[id] || 0) + 1; hits.current[id] = n
      W.current.hitThing(obj); W.current.swing(); sfx.pick()
      if (n % 3 === 0 && n <= 9) { s.inv.ore_adamantium++; toast('💠 +1 adamantium ore'); bump() }
      if (n >= 9) W.current.breakThing(obj)
    }
  }
  // ── finishing a step ──
  function stepDone(score, extra) {
    const s = S.current
    const it = G.doneStep(s, score, extra)
    setGame(null)
    if (it) {
      sfx.done()
      if (it.item === 'emberheart') { s.rep = Math.max(s.rep, RANKS[3].rep); s.story.done = true; earn('blacksmith-emberheart', 60); setStory({ key: 'ending', page: 0 }) }
      else setFinished(it)
      if (s.made === 1) earn('blacksmith-first', 10)
      checkRank()
    } else {
      const next = G.jobStep(s.job)
      toast(`Next: ${KINDS_OF_STEP[next].emoji} ${KINDS_OF_STEP[next].name} at the ${STATION[KINDS_OF_STEP[next].at]}`)
      view(KINDS_OF_STEP[next].at)
    }
    saveNow(); bump()
  }
  const lastRank = useRef(G.rank(start))
  function checkRank() {
    const r = G.rank(S.current)
    if (r > lastRank.current) { lastRank.current = r; sfx.rank(); toast(`🏅 You are now a ${RANKS[r].name}!`); earn(`blacksmith-rank${r}`, 15 + r * 5) }
    const st = G.nextStory(S.current); if (st) setStory({ key: st, page: 0 })
  }
  function endDay() {
    const out = G.newDay(S.current)
    sfx.bell(); out.forEach(toast); saveNow(); bump()
    const st = G.nextStory(S.current); if (st) setStory({ key: st, page: 0 })
  }
  // what to do at a station
  const step = G.jobStep(s.job)
  const stepAt = step && KINDS_OF_STEP[step].at
  const atStation = station === 'bellows' ? 'furnace' : station
  const canDoStep = place === 'forge' && atStation && stepAt === atStation
  function begin() {
    const j = s.job, I = ITEMS[j.item]
    if (step === 'heat') setGame({ kind: 'heat', at: 'furnace' })
    else if (step === 'temper') setGame({ kind: 'temper', at: 'furnace' })
    else if (step === 'hammer') setGame({ kind: j.temp < METALS[j.metal].hot[0] - 0.1 ? 'reheat' : 'hammer', at: j.temp < METALS[j.metal].hot[0] - 0.1 ? 'furnace' : 'anvil', back: 'hammer' })
    else if (step === 'rings' || step === 'chain') setGame({ kind: step, at: 'anvil' })
    else if (step === 'quench') setGame({ kind: 'quench', at: 'quench' })
    else if (step === 'grind' || step === 'carve') setGame({ kind: step, at: step === 'carve' ? 'bench' : 'grind' })
    else setGame({ kind: step, at: 'bench' }) // hilt, straps, string, gadget
    if (step === 'hammer' && j.temp < METALS[j.metal].hot[0] - 0.1) view('furnace')
    void I
  }

  const rk = G.rank(s), nextRep = RANKS[rk + 1]?.rep
  const I = s.job && ITEMS[s.job.item]
  block.current = !!(panel || game || story || finished)
  const walkHere = ['town', 'tunnels', 'forge', 'mines', 'forest', 'castle', 'tourney', 'pass', 'market'].includes(place) && !station
  const found = SECRET_IDS.filter(k => s.secrets?.[k]).length
  return (
    <div className={styles.play} ref={wrap}>
      {/* ── top bar ── */}
      <div className={styles.top}>
        <div className={styles.where}>{place === 'forge' ? (station ? `⚒️ ${STATION[station]}` : '⚒️ Your forge') : `${PLACES[place]?.emoji || '🎯'} ${PLACES[place]?.name || (place === 'yard' ? 'Castle yard' : 'Test range')}`}</div>
        <div className={styles.stats}>
          <span>🪙 {s.gold}</span>
          <span className={styles.rankBox}><b>{RANKS[rk].name}</b>{nextRep && <i style={{ width: `${Math.min(100, ((s.rep - RANKS[rk].rep) / (nextRep - RANKS[rk].rep)) * 100)}%` }} />}<small>⭐ {s.rep}{nextRep ? ` / ${nextRep}` : ''}</small></span>
          <span>☀️ Day {s.day}</span>
          {s.chickens > 0 && <span title="Armored chickens guarding your forge">🐔×{s.chickens}</span>}
        </div>
        <div className={styles.btns}>
          <button onClick={() => setPanel(panel === 'inv' ? null : 'inv')}>🎒 Supplies</button>
          <button onClick={() => setPanel(panel === 'items' ? null : 'items')}>⚔️ My work ({s.items.length})</button>
          {place === 'forge' && <button onClick={() => setPanel(panel === 'up' ? null : 'up')}>🔧 Forge</button>}
          {place === 'forge' && <button onClick={endDay}>🌙 End day</button>}
          {(place === 'town' || place === 'tunnels') && <button onClick={() => setPanel(panel === 'journal' ? null : 'journal')}>🗝️ Secrets {found}/{SECRET_IDS.length}</button>}
          {place === 'town' && <button onClick={() => setPanel(panel === 'map' ? null : 'map')}>🗺️ Map</button>}
          {place !== 'forge' && place !== 'town' && <button className={styles.home} onClick={() => go('town', place === 'yard' ? 'castle' : place)}>🏘️ Back to town</button>}
          {place !== 'forge' && <button className={styles.home} onClick={() => go('forge')}>⚒️ Forge</button>}
        </div>
      </div>
      {/* ── the piece you're working on ── */}
      {s.job && place === 'forge' && (
        <div className={styles.job}>
          <b>{I.emoji} {G.nameOf({ ...s.job, q: 50 })}</b>
          <div className={styles.steps}>{I.steps.map((st, i) => <span key={i} className={i < s.job.step ? styles.stepDone : i === s.job.step ? styles.stepNow : ''}>{KINDS_OF_STEP[st].emoji} {KINDS_OF_STEP[st].name}</span>)}</div>
          {!canDoStep && <small>Next: {KINDS_OF_STEP[step].name} at the <button className={styles.link} onClick={() => view(stepAt)}>{STATION[stepAt]} →</button></small>}
        </div>
      )}
      {s.made === 0 && place === 'forge' && !game && !story && (s.job?.item === 'dagger' || !s.job) && <Brannoc step={step} canDo={canDoStep} first={!s.job} took={s.orders.length > 0} />}
      {place === 'forge' && !station && !game && <div className={styles.hint}>Walk with WASD or the arrows, drag to look. Click a station: the furnace, the anvil, the quench barrel, the grindstone, the workbench, your display rack, the order board or the door.</div>}

      {/* ── station panels ── */}
      {place === 'forge' && station && !game && (
        <div className={styles.station}>
          <div className={styles.stationHead}><b>{STATION[station]}</b><button onClick={() => view(null)}>← Step back</button></div>
          {canDoStep && <button className={styles.big} onClick={begin}>{KINDS_OF_STEP[step].emoji} {KINDS_OF_STEP[step].name} the {I.name.toLowerCase()}</button>}
          {atStation === 'anvil' && !s.job && <NewPiece s={s} onStart={(id, m, gem) => { const r = G.startJob(s, id, m, gem); if (!r.ok) { sfx.nope(); toast(r.why === 'gem' ? 'You don\'t have that gem.' : 'You don\'t have enough supplies for that. Check the market, the mines or the forest.') } else { sfx.roar(); toast(`🔥 Next: heat the ${METALS[m].name.toLowerCase()} in the furnace.`); view(KINDS_OF_STEP[ITEMS[id].steps[0]].at) } bump() }} />}
          {atStation === 'anvil' && s.job && !canDoStep && <p>You're already working on a piece. <button className={styles.ghost} onClick={() => { if (confirm === 'scrap') { G.scrapJob(s); setConfirm(null); bump() } else { setConfirm('scrap'); toast('Click "Scrap it" again to throw this piece away.') } }}>{confirm === 'scrap' ? '🗑️ Yes, scrap it' : '🗑️ Scrap it'}</button></p>}
          {atStation === 'furnace' && !canDoStep && <Smelter s={s} onSmelt={(id) => { if (G.smelt(s, id)) { sfx.roar(); toast('🔥 Done!'); bump() } else { sfx.nope(); toast('You need more supplies (or a bigger furnace).') } }} />}
          {atStation === 'rack' && <Rack s={s} onToggle={(id) => { if (!G.toggleRack(s, id)) toast('Your rack is full.'); bump() }} onRange={() => go('range')} />}
          {atStation === 'door' && <Door s={s} onAccept={(id) => { if (G.accept(s, id)) { sfx.coin(); toast('📜 Order pinned to your board.') } else toast('Your board is full (6 orders).'); bump() }} onDecline={(id) => { G.decline(s, id); bump() }} onOut={() => go('town', 'forge')} onHire={(k) => { if (!G.hire(s, k)) toast('Not enough gold.'); bump() }} />}
          {atStation === 'board' && <Board s={s} onDeliver={(oid, iid) => { const r = G.deliver(s, oid, iid); if (r) { sfx.coin(); toast(`🪙 +${r.pay} gold, ⭐ +${r.rep} reputation`); checkRank(); saveNow() } bump() }} />}
          {(atStation === 'grind' || atStation === 'quench' || atStation === 'bench') && !canDoStep && <p className={styles.muted}>{s.job ? `Your ${I.name.toLowerCase()} isn't ready for this yet.` : 'Start a new piece at the anvil.'}</p>}
        </div>
      )}

      {/* ── minigames ── */}
      {game && ['heat', 'reheat', 'temper'].includes(game.kind) && <HeatGame mode={game.kind} s={s} W={W.current} onDone={(score) => {
        if (game.kind === 'reheat') { setGame({ kind: 'hammer', at: 'anvil' }); view('anvil'); bump(); return }
        stepDone(score)
      }} onCancel={() => setGame(null)} />}
      {game?.kind === 'hammer' && <HammerGame s={s} W={W.current} onCold={() => { setGame({ kind: 'reheat', at: 'furnace' }); view('furnace') }} onDone={(score) => stepDone(score)} />}
      {game && ['rings', 'chain', 'straps'].includes(game.kind) && <LinkGame kind={game.kind} W={W.current} onDone={(score) => stepDone(score)} />}
      {game?.kind === 'quench' && <QuenchGame s={s} W={W.current} onDone={(score, extra) => stepDone(score, extra)} />}
      {game && ['grind', 'carve'].includes(game.kind) && <GrindGame kind={game.kind} s={s} W={W.current} onDone={(score) => stepDone(score)} />}
      {game?.kind === 'hilt' && <HiltGame s={s} onDone={(score) => stepDone(score)} />}
      {game?.kind === 'string' && <StringGame onDone={(score) => stepDone(score)} />}
      {game?.kind === 'gadget' && <GadgetGame onDone={(score) => stepDone(score)} />}
      {game?.kind === 'spar' && <SparGame foe={game.foe} s={s} W={W.current} onEnd={(won) => {
        const s = S.current
        setGame(null)
        if (game.foe === 'golem') { if (won) { s.story.golem = true; s.inv.ore_adamantium += 4; W.current.showGolem(false); toast('💠 The guardian crumbles. You gather 4 adamantium ore!'); earn('blacksmith-golem', 25); sfx.done() } else toast('The guardian was too strong. Forge a better weapon and come back.'); W.current.showGolem(false) }
        else if (won) { if (s.sparDay !== s.day) { s.sparDay = s.day; s.rep += 2; s.gold += 10; toast('🤺 You won the sparring match! ⭐ +2, 🪙 +10') } else toast('🤺 You won! (The guards only pay once a day.)'); checkRank() }
        else toast('The guard got the better of you this time.')
        saveNow(); bump()
      }} />}
      {place === 'range' && <Range s={s} W={W.current} pick={game?.item} onPick={(it) => setGame({ kind: 'test', item: it })} onTested={(it) => { if (!it.tested) { it.tested = true; s.rep += 1; toast('🎯 Tested! Customers pay a bit more for tested work. ⭐ +1') } checkRank(); saveNow(); bump() }} />}
      {place === 'tourney' && <Tourney s={s} onEnter={(it) => {
        const sc = G.stars(it.q) + METALS[it.metal].hard * 1.5 + (it.gem ? 1.2 : 0) + Math.random()
        const rivals = [2.5, 4, 5.5].map(x => x + Math.random() * 2)
        const placeN = 1 + rivals.filter(r => r > sc).length
        const prize = [90, 45, 20, 0][placeN - 1], rep = [8, 4, 1, 0][placeN - 1]
        s.tourneyDay = s.day; s.gold += prize; s.rep += rep
        toast(placeN === 1 ? `🏆 Your ${G.nameOf(it)} won the tournament! 🪙 +${prize}, ⭐ +${rep}` : `🏅 You came ${['', '1st', '2nd', '3rd', '4th'][placeN]}. 🪙 +${prize}, ⭐ +${rep}`)
        if (placeN === 1) { sfx.rank(); earn('blacksmith-tourney', 15) }
        checkRank(); saveNow(); bump()
      }} />}

      {/* ── other panels ── */}
      {panel === 'inv' && <Inv s={s} onClose={() => setPanel(null)} />}
      {panel === 'items' && <Items s={s} onClose={() => setPanel(null)} onSell={(id) => { const v = G.sellItem(s, id); if (v) { sfx.coin(); toast(`🪙 Sold for ${v} gold.`) } bump() }} canSell={place === 'market'} />}
      {panel === 'up' && <Upgrades s={s} onClose={() => setPanel(null)} onBuy={(k) => { if (G.upgrade(s, k)) { sfx.done(); toast(`🔧 ${UPGRADES[k].name} installed!`); checkRank() } else { sfx.nope(); toast('Not enough gold.') } bump() }} />}
      {panel === 'map' && <MapPanel s={s} onGo={(p) => go(p)} onClose={() => setPanel(null)} />}
      {walkHere && !block.current && !['market', 'tourney'].includes(place) && <WalkPad W={W.current} near={near} onEnter={() => near && enter(near)} />}
      {place === 'town' && !block.current && <MiniMap s={s} W={W.current} />}
      {panel?.secret && <Modal title={`${SECRETS[panel.secret].emoji} You found a hidden place!`} onClose={() => setPanel(null)}>
        <p><b>{SECRETS[panel.secret].name}</b> · secret {panel.n} of {SECRET_IDS.length}</p>
        <p>Inside: {panel.got.join(', ')}.</p>
        {SECRETS[panel.secret].page != null && <><p className={styles.muted}>…and a page torn from an old journal. The handwriting is your father's.</p><blockquote className={styles.journal}>{JOURNAL[SECRETS[panel.secret].page]}</blockquote></>}
        {panel.n === SECRET_IDS.length && <p>🏆 You found every hidden place in Highwall!</p>}
        <button className={styles.big} onClick={() => setPanel(null)}>Keep exploring</button>
      </Modal>}
      {panel === 'journal' && <Modal title="🗝️ Hidden places of Highwall" onClose={() => setPanel(null)}>
        <div className={styles.list}>{SECRET_IDS.map(k => <div key={k} className={styles.line}><span>{s.secrets[k] ? `${SECRETS[k].emoji} ${SECRETS[k].name}` : '❔ Not found yet'}</span></div>)}</div>
        <p className={styles.muted}>Talk to the people of Highwall. Some of them know things.</p>
        {JOURNAL.some((_, i) => SECRET_IDS.some(k => s.secrets[k] && SECRETS[k].page === i)) && <h3>📖 Your father's journal</h3>}
        {JOURNAL.map((t, i) => SECRET_IDS.some(k => s.secrets[k] && SECRETS[k].page === i) && <blockquote key={i} className={styles.journal}>{t}</blockquote>)}
      </Modal>}
      {place === 'market' && <Market s={s} onBuy={(k, n) => { if (G.buy(s, k, n)) sfx.coin(); else { sfx.nope(); toast('Not enough gold.') } bump() }} onSell={(k) => { const v = G.sellStuff(s, k); if (v) sfx.coin(); bump() }} onSellWork={() => setPanel('items')} />}
      {panel === 'pit' && <Modal title="🔥 Charcoal pit" onClose={() => setPanel(null)}><p>Burn wood slowly under earth and it becomes charcoal, which burns much hotter in your furnace. 2 wood makes 3 charcoal.</p><button className={styles.big} disabled={s.inv.wood < 2} onClick={() => { s.inv.wood -= 2; s.inv.charcoal += 3; sfx.roar(); toast('⚫ +3 charcoal'); bump() }}>Burn 2 wood (you have {s.inv.wood})</button></Modal>}
      {panel === 'queen' && <Queen s={s} onClose={() => setPanel(null)} onOrder={() => { const C = CUSTOMERS[0]; const o = { id: 'r' + Date.now(), who: 'king', item: ['longsword', 'plate', 'helmet', 'shield', 'barding'][Math.floor(Math.random() * 5)], metal: 'steel', gem: null, minStars: 4, pay: 0, rep: 10, day: s.day }; o.pay = Math.round(ITEMS[o.item].value * 1.6 * C.pay); s.orders.push(o); s.royalDay = s.day; toast('👑 A royal order is pinned to your board.'); bump() }} />}
      {panel === 'learn' && <Learn s={s} onClose={() => setPanel(null)} onLearn={(k) => { if (G.learn(s, k)) { sfx.magic(); toast(`📜 You learned ${RECIPES[k].name}!`) } else { sfx.nope(); toast('Not yet.') } bump() }} />}
      {place === 'pass' && !s.story.golem && !story && !game && s.story.golemSeen && <div className={styles.station}><p>The stone guardian blocks the vein.</p><button className={styles.big} onClick={() => { W.current.showGolem(true); setGame({ kind: 'spar', foe: 'golem' }) }}>⚔️ Fight the guardian</button></div>}
      {place === 'pass' && s.story.golem && <div className={styles.hint}>Click the glowing blue vein to mine adamantium ore. Smelt it at your furnace (it needs the bigger furnace).</div>}
      {place === 'mines' && !near && <div className={styles.hint}>Walk up to the ore veins and click them to mine. Red and blue sparkles mean gems!</div>}
      {place === 'forest' && !near && <div className={styles.hint}>Walk up to the nearby trees and click to chop wood. The smoking mound is the charcoal pit.</div>}
      {place === 'castle' && !near && <div className={styles.hint}>Walk up to the Queen for royal orders, the librarian to learn techniques, or the door on the right for the sparring yard.</div>}
      {place === 'town' && !near && !block.current && <div className={styles.hint}>WASD or arrow keys to walk · drag to look · Shift to run · Space to jump. Walk to a door and press E. Click people to talk.</div>}
      {place === 'tunnels' && !near && !block.current && <div className={styles.hint}>Old tunnels under Highwall. Something drips in the dark…</div>}
      {s.story.ready && !s.story.done && !s.job && place === 'forge' && atStation === 'anvil' && !game && <div className={styles.station}><button className={styles.big} onClick={() => { const r = G.startJob(s, 'emberheart', 'adamantium', 'ruby'); if (r.ok) { sfx.roar(); view('furnace'); bump() } else toast('You need 3 adamantium bars, a ruby, leather and charcoal.') }}>🔥 Reforge Emberheart</button></div>}

      {finished && <Modal title="Finished!" onClose={() => setFinished(null)}>
        <div className={styles.finished}><span>{ITEMS[finished.item].emoji}</span><div><b>{G.nameOf(finished)}</b><div className={styles.stars}>{G.starText(finished.q)}</div><small>Quality {finished.q}/100 · worth about {G.valueOf(finished)} gold{finished.gem ? ` · ${GEMS[finished.gem].magic} magic` : ''}</small>{finished.helper && <p>It hums and starts pumping your bellows!</p>}</div></div>
        <div className={styles.row}>{!finished.helper && <button className={styles.big} onClick={() => { if (!G.toggleRack(s, finished.id)) toast('Your rack is full.'); setFinished(null); bump() }}>🖼️ Put it on the rack</button>}{!finished.helper && <button className={styles.ghost} onClick={() => { setFinished(null); go('range'); setGame({ kind: 'test', item: finished }) }}>🎯 Test it</button>}<button className={styles.ghost} onClick={() => setFinished(null)}>Keep it</button></div>
      </Modal>}
      {story && <StoryModal lines={STORY[story.key]} onDone={() => {
        const k = story.key
        setStory(null)
        if (k === 'golem') { s.story.golemSeen = true; W.current.showGolem(true); setGame({ kind: 'spar', foe: 'golem' }); saveNow(); return }
        if (k !== 'ending') G.storySeen(s, k)
        if (k === 'journeyman') toast('📜 You learned Pattern welding! Fold steel at the furnace.')
        if (k === 'stranger') toast('🕵️ The stranger can teach you clockwork now. Find the librarian in the castle.')
        if (k === 'master') toast('🏔️ The mountain pass is open. Go out the front door.')
        saveNow(); bump()
        const st = G.nextStory(s); if (st) setTimeout(() => setStory({ key: st, page: 0 }), 300)
      }} />}
      <div className={styles.toasts}>{toasts.map(t => <div key={t.id}>{t.txt}</div>)}</div>
      <Link to="/" className={styles.hub}>← GameHub</Link>
      {s.story.done && place === 'forge' && !station && <button className={styles.reset} onClick={() => { if (confirm === 'reset') onReset(); else { setConfirm('reset'); toast('Click again to start a whole new game.') } }}>{confirm === 'reset' ? '↺ Yes, start over' : '↺ New game'}</button>}
    </div>
  )
}

// ── Brannoc's tips for your first dagger ──
function Brannoc({ step, canDo, first, took }) {
  if (first) return <div className={styles.brannoc}><b>🧓 Brannoc:</b> {took ? 'Good. Now go to the anvil and start a dagger. Iron will do.' : 'I left your first job at the front door. Go and take it, then we\'ll start at the anvil.'}</div>
  const tip = { heat: 'Pump the bellows until the iron glows orange-yellow, inside the white marks. Not too hot, or it burns!', hammer: 'Strike when the shrinking ring meets the mark. Watch the color: if it goes dark, it\'s too cold to work.', quench: 'Into the water! Hold it steady inside the calm zone, or it might crack.', temper: 'Heat it gently. A dagger wants to be hard, so pull it out at straw.', grind: 'Keep the edge at the right angle on the stone. Move your mouse up and down.', hilt: 'Fit the guard, the grip and the pommel, then wrap the grip tight.' }[step]
  return <div className={styles.brannoc}><b>🧓 Brannoc:</b> {canDo ? tip : step ? `Now ${KINDS_OF_STEP[step].name.toLowerCase()} it at the ${STATION[KINDS_OF_STEP[step].at].toLowerCase()}. ${tip}` : ''}</div>
}

// ── start a new piece ──
function NewPiece({ s, onStart }) {
  const [item, setItem] = useState(null)
  const [metal, setMetal] = useState('iron')
  const [gem, setGem] = useState(null)
  const list = Object.keys(ITEMS).filter(id => !ITEMS[id].story)
  if (!item) return (
    <>
      <p>What will you forge?</p>
      <div className={styles.grid}>{list.map(id => { const I = ITEMS[id], ok = G.canMake(s, id); if (I.secret && !s.recipes[id]) return null; return <button key={id} className={styles.tile} disabled={!ok} onClick={() => { setItem(id); setMetal(G.metalsFor(s, id)[0]) }}><span>{I.emoji}</span><b>{I.name}</b><small>{ok ? `${I.bars} bar${I.bars > 1 ? 's' : ''}` : `🔒 ${RANKS[I.rank].name}`}</small></button> })}</div>
    </>
  )
  const I = ITEMS[item], ms = G.metalsFor(s, item), n = G.needs(s, item, metal), ok = G.haveFor(s, n)
  const gemOk = (I.steps.includes('hilt') || I.steps.includes('straps')) && G.rank(s) >= 1
  return (
    <>
      <p><b>{I.emoji} {I.name}</b> {I.desc ? `· ${I.desc}` : ''} <button className={styles.link} onClick={() => setItem(null)}>change</button></p>
      <div className={styles.row}>{ms.map(m => <button key={m} className={`${styles.chip} ${metal === m ? styles.on : ''}`} onClick={() => setMetal(m)} style={{ '--c': hexCss(METALS[m].color) }}>{METALS[m].name} <small>({s.inv[m] || 0})</small></button>)}</div>
      <small className={styles.muted}>{METALS[metal].desc}</small>
      {gemOk && <div className={styles.row}><span>Magic gem:</span><button className={`${styles.chip} ${!gem ? styles.on : ''}`} onClick={() => setGem(null)}>None</button>{Object.entries(GEMS).filter(([k]) => s.gems[k] > 0).map(([k, Gm]) => <button key={k} className={`${styles.chip} ${gem === k ? styles.on : ''}`} onClick={() => setGem(k)}>{Gm.emoji} {Gm.magic} ({s.gems[k]})</button>)}</div>}
      <p className={styles.muted}>Needs: {Object.entries(n).map(([k, v]) => `${v} ${(METALS[k]?.name || STUFF[k]?.name || k).toLowerCase()}${(s.inv[k] || 0) < v ? ' ❌' : ''}`).join(', ')}</p>
      <p className={styles.muted}>Steps: {I.steps.map(st => KINDS_OF_STEP[st].emoji + ' ' + KINDS_OF_STEP[st].name).join(' → ')}</p>
      <button className={styles.big} disabled={!ok} onClick={() => onStart(item, metal, gem)}>🔥 Start forging</button>
    </>
  )
}
function Smelter({ s, onSmelt }) {
  return (
    <>
      <p>The furnace. Bring a piece here to heat it. You can also smelt ore into bars and make better metals.</p>
      <div className={styles.list}>{G.SMELT.map(r => { if (r.recipe && !s.recipes[r.recipe]) return null; const ok = G.haveFor(s, r.from) && (!r.furnace || (s.up.furnace || 0) >= r.furnace); return <div key={r.id} className={styles.line}><span>{r.name}</span><small>{Object.entries(r.from).map(([k, v]) => `${v} ${(METALS[k]?.name || STUFF[k]?.name).toLowerCase()}`).join(' + ')} → 1 {METALS[r.to].name.toLowerCase()}</small><button disabled={!ok} onClick={() => onSmelt(r.id)}>Smelt</button></div> })}</div>
    </>
  )
}
function Rack({ s, onToggle, onRange }) {
  const look = G.rackLook(s)
  return (
    <>
      <p>Customers see what's on your rack before they walk in. Great work brings more customers. Rough work drives them away. <b>{G.rackItems(s).length}/{G.rackSize(s)}</b> shown.</p>
      <p className={look.bad ? styles.bad : styles.good}>{look.text}</p>
      <div className={styles.list}>{s.items.map(it => <div key={it.id} className={styles.line}><span>{ITEMS[it.item].emoji} {G.nameOf(it)}</span><small className={styles.stars}>{G.starText(it.q)}{it.tested ? ' 🎯' : ''}</small><button onClick={() => onToggle(it.id)}>{s.rack.includes(it.id) ? 'Take down' : 'Show'}</button></div>)}{!s.items.length && <p className={styles.muted}>You haven't made anything yet.</p>}</div>
      <button className={styles.ghost} onClick={onRange}>🎯 Go to the test range</button>
    </>
  )
}
function Door({ s, onAccept, onDecline, onOut, onHire }) {
  return (
    <>
      {s.door.length ? s.door.map(o => { const C = who(o.who); return (
        <div key={o.id} className={styles.customer}>
          <span className={styles.face}>{C.emoji}</span>
          <div><b>{C.name}</b> <small>{C.title}</small><p>"{C.says || 'Can you make me something?'}"</p><p>Wants: <b>{ITEMS[o.item].emoji} {ITEMS[o.item].name}</b>{o.metal ? ` of ${METALS[o.metal].name.toLowerCase()} or better` : ''}{o.gem ? ` with ${GEMS[o.gem].emoji} ${GEMS[o.gem].magic.toLowerCase()} magic` : ''}, at least {'★'.repeat(o.minStars)}. Pays 🪙 {o.pay}, ⭐ {o.rep}</p></div>
          <div className={styles.col}><button onClick={() => onAccept(o.id)}>Accept</button><button className={styles.ghost} onClick={() => onDecline(o.id)}>No thanks</button></div>
        </div>) }) : <p className={styles.muted}>Nobody at the door right now. New customers come each morning (end the day), and more come when your rack looks good.</p>}
      <div className={styles.row}><button className={styles.big} onClick={onOut}>🚪 Go out into the kingdom</button></div>
      <p><b>Helpers</b></p>
      <div className={styles.list}>{Object.entries(HELPERS).map(([k, H]) => <div key={k} className={styles.line}><span>{H.emoji} {H.name}</span><small>{H.desc} {H.perDay} gold a day.</small><button onClick={() => onHire(k)}>{s.helpers[k] ? 'Let go' : `Hire (${H.cost})`}</button></div>)}{s.helpers.automaton && <div className={styles.line}><span>🤖 Bellows automaton</span><small>Pumps your bellows for free.</small></div>}</div>
    </>
  )
}
function Board({ s, onDeliver }) {
  return (
    <>
      {s.orders.length ? s.orders.map(o => { const C = who(o.who), ok = s.items.filter(it => G.fits(o, it)); return (
        <div key={o.id} className={styles.customer}>
          <span className={styles.face}>{C.emoji}</span>
          <div><b>{C.name}</b><p>{ITEMS[o.item].emoji} {ITEMS[o.item].name}{o.metal ? `, ${METALS[o.metal].name.toLowerCase()}+` : ''}{o.gem ? `, ${GEMS[o.gem].magic.toLowerCase()} magic` : ''}, {'★'.repeat(o.minStars)}+ · 🪙 {o.pay} · ⭐ {o.rep}</p><small>Pinned {s.day - o.day === 0 ? 'today' : `${s.day - o.day} day${s.day - o.day > 1 ? 's' : ''} ago`} (they'll give up after 6 days)</small></div>
          <div className={styles.col}>{ok.length ? ok.map(it => <button key={it.id} onClick={() => onDeliver(o.id, it.id)}>Give {G.starText(it.q)}</button>) : <small className={styles.muted}>Nothing that fits yet</small>}</div>
        </div>) }) : <p className={styles.muted}>No orders. Accept customers at the front door.</p>}
    </>
  )
}

// ── heating and tempering ──
function HeatGame({ mode, s, W, onDone, onCancel }) {
  const j = s.job, Mt = METALS[j.metal], I = ITEMS[j.item]
  const st = useRef({ fire: 0.4, burnT: 0, done: false, auto: 0 })
  const [, setF] = useState(0)
  const temper = mode === 'temper'
  const maxT = 0.86 + (s.up.furnace || 0) * 0.07
  const auto = s.up.bellows || s.helpers.bellowsboy || s.helpers.automaton
  const target = TEMPER_COLORS[I.temper ?? 1]
  useEffect(() => {
    if (temper) j.temp = 0
    let raf = 0, last = performance.now()
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const t = st.current
      if (temper) { j.temp = Math.min(1.05, j.temp + dt * 0.11); if (j.temp >= 1.05 && !t.done) { t.done = true; onDone(0.15) } }
      else {
        if (auto) { t.auto -= dt; if (t.auto <= 0) { t.auto = 0.55; t.fire = Math.min(1, t.fire + 0.09); W.pump() } }
        t.fire += ((auto ? 0.55 : 0.32) - t.fire) * dt * 0.35
        j.temp += (t.fire * maxT - j.temp) * dt * (0.55 + (s.up.furnace || 0) * 0.25)
        if (j.temp > Mt.hot[1] + 0.07) { t.burnT += dt; if (t.burnT > 1.2) { t.burnT = 0; j.burns++; sfx.crack() } } else t.burnT = Math.max(0, t.burnT - dt)
      }
      W.setHeat(temper ? 0 : j.temp)
      setF(f => f + 1)
    }
    raf = requestAnimationFrame(loop)
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); pump() } if (e.code === 'KeyE') pull() }
    window.addEventListener('keydown', kd)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function pump() { st.current.fire = Math.min(1, st.current.fire + 0.12); W.pump(); sfx.bellows() }
  function pull() {
    if (st.current.done) return
    st.current.done = true
    const t = j.temp
    let score
    if (temper) { const d = Math.abs(t - target.at); score = d < 0.05 ? 1 : Math.max(0.2, 1 - (d - 0.05) * 4) }
    else { const [lo, hi] = Mt.hot, mid = (lo + hi) / 2, half = (hi - lo) / 2; score = t >= lo && t <= hi ? 1 - Math.abs(t - mid) / half * 0.3 : Math.max(0.1, 0.7 - Math.min(Math.abs(t - lo), Math.abs(t - hi)) * 4) }
    if (!temper && t < Mt.hot[0] - 0.1) { sfx.nope() }
    onDone(score)
  }
  const t = j.temp, [lo, hi] = Mt.hot
  const tc = temper ? TEMPER_COLORS.reduce((a, c) => (t >= c.at - 0.1 ? c : a), TEMPER_COLORS[0]) : null
  return (
    <div className={styles.game}>
      <b>{temper ? '♨️ Temper it' : mode === 'reheat' ? '🔥 Reheat it' : '🔥 Heat it'}</b>
      <p>{temper ? <>Heat it gently and watch the color run. Pull it out at <b style={{ color: target.color }}>{target.name}</b>{I.temper === 0 ? ' (hard and sharp)' : I.temper >= 3 ? ' (springy, so it won\'t snap)' : ''}.</> : <>{auto ? 'Your helper keeps the fire hot. ' : 'Pump the bellows (Space) to make the fire hotter. '}Pull it out (E) when the {Mt.name.toLowerCase()} glows inside the white marks.</>}</p>
      <div className={styles.heatBar}>
        <div className={styles.heatFill} style={{ background: temper ? 'linear-gradient(90deg,#8a8a92,#e8d08a 25%,#c88a4a 45%,#8a4aa8 65%,#3a6ad8 85%,#9aa8c0)' : 'linear-gradient(90deg,#222,#5a0a00 30%,#b82a00 45%,#ff6a10 60%,#ffb030 75%,#ffe890 88%,#fff)' }} />
        {temper ? <span className={styles.window} style={{ left: `${(target.at - 0.05) * 100}%`, width: '10%' }} /> : <span className={styles.window} style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }} />}
        {!temper && <span className={styles.burn} style={{ left: `${(hi + 0.07) * 100}%` }}>🔥</span>}
        <span className={styles.marker} style={{ left: `${Math.min(100, t * 100)}%` }} />
      </div>
      <div className={styles.swatch}><i style={{ background: temper ? tc.color : '#' + heatColor(t).getHexString() }} /> {temper ? `${tc.name}` : t < 0.3 ? 'Cold' : t < lo ? 'Getting hot…' : t <= hi ? 'Ready to work!' : 'TOO HOT! It\'s burning!'}</div>
      <div className={styles.row}>{!temper && !auto && <button className={styles.big} onClick={pump}>💨 Pump the bellows</button>}<button className={styles.big} onClick={pull}>🥢 Pull it out</button>{onCancel && mode !== 'reheat' && <button className={styles.ghost} onClick={onCancel}>Wait</button>}</div>
      {j.burns > 0 && !temper && <small className={styles.bad}>Burned {j.burns}×. Burning ruins the metal a little each time.</small>}
    </div>
  )
}
// ── hammering on the anvil ──
const SHAPE_WORDS = ['Draw out the point', 'Set the edges', 'Shape the bevel', 'Even out the spine', 'Straighten it', 'Finish the shape']
function HammerGame({ s, W, onDone, onCold }) {
  const j = s.job, Mt = METALS[j.metal], I = ITEMS[j.item]
  const N = I.strikes || 8
  const st = useRef({ k: Math.round((j.progress || 0) * N), r: 1, x: Math.random(), scores: j.hamScores || [], wait: 0, done: false })
  const [, setF] = useState(0)
  const win = 0.07 + (s.up.anvil || 0) * 0.035
  const cool = s.up.tongs ? 0.022 : 0.035
  useEffect(() => {
    let raf = 0, last = performance.now()
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const t = st.current
      j.temp = Math.max(0, j.temp - dt * cool)
      W.setHeat(j.temp)
      if (t.wait > 0) t.wait -= dt
      else { t.r -= dt / 1.15; if (t.r < 0) strike(true) }
      if (j.temp < Mt.hot[0] - 0.12 && !t.done) { t.done = true; j.hamScores = t.scores; onCold() }
      setF(f => f + 1)
    }
    raf = requestAnimationFrame(loop)
    const kd = (e) => { if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); strike() } }
    window.addEventListener('keydown', kd)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function strike(missed) {
    const t = st.current
    if (t.done || t.wait > 0) return
    const err = missed ? 1 : Math.abs(t.r - 0.25)
    const sc = err <= win ? 1 : Math.max(0.15, 1 - (err - win) / 0.35)
    // cold metal doesn't move well
    const warm = j.temp >= Mt.hot[0] - 0.05 ? 1 : 0.7
    t.scores.push(sc * warm)
    t.k++
    j.progress = t.k / N
    W.strike(sc > 0.7); if (sc > 0.7) sfx.clang(true); else if (missed) sfx.dull(); else sfx.clang(false)
    W.setPiece({ ...j, at: 'anvil' })
    t.r = 1; t.x = Math.random(); t.wait = 0.25
    if (t.k >= N) { t.done = true; const avg = t.scores.reduce((a, b) => a + b, 0) / t.scores.length; j.hamScores = null; setTimeout(() => onDone(avg), 350) }
  }
  const t = st.current
  const hot = j.temp >= Mt.hot[0] - 0.05
  return (
    <div className={styles.game}>
      <b>🔨 Hammer it · {SHAPE_WORDS[Math.min(SHAPE_WORDS.length - 1, Math.floor(t.k / N * SHAPE_WORDS.length))]}</b>
      <p>Strike (click or Space) when the ring closes onto the mark. {t.k}/{N} strikes.</p>
      <div className={styles.anvilBox} onPointerDown={() => strike()}>
        <div className={styles.barShape} style={{ width: `${30 + 60 * (t.k / N)}%`, background: '#' + heatColor(j.temp).getHexString(), clipPath: `polygon(0 ${30 - 10 * t.k / N}%, ${100 - 12 * t.k / N}% ${30 - 10 * t.k / N}%, 100% 50%, ${100 - 12 * t.k / N}% ${70 + 10 * t.k / N}%, 0 ${70 + 10 * t.k / N}%)` }} />
        <span className={styles.mark} style={{ left: `${15 + t.x * (20 + 55 * t.k / N)}%` }}><i className={styles.ring} style={{ transform: `translate(-50%,-50%) scale(${Math.max(0.05, t.r) * 4})`, opacity: t.wait > 0 ? 0 : 1 }} /><i className={styles.dot} /></span>
      </div>
      <div className={styles.swatch}><i style={{ background: '#' + heatColor(j.temp).getHexString() }} /> {hot ? 'Hot enough to work' : 'Cooling down! Strike fast or reheat'}</div>
    </div>
  )
}
// ── quenching ──
function QuenchGame({ s, W, onDone }) {
  const [med, setMed] = useState(null)
  const st = useRef({ y: 0.5, zone: 0.5, prog: 0, off: 0, hold: false, done: false })
  const [, setF] = useState(0)
  useEffect(() => {
    if (!med) return
    W.hiss(); sfx.hiss()
    let raf = 0, last = performance.now(), T = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt
      const t = st.current
      t.zone = 0.5 + Math.sin(T * 1.3) * 0.25 + Math.sin(T * 2.9) * 0.12
      t.y += (t.hold ? 1.1 : -0.9) * dt; t.y = Math.max(0, Math.min(1, t.y))
      const inside = Math.abs(t.y - t.zone) < 0.12
      if (inside) t.prog += dt / 3; else t.off += dt
      W.setDip(Math.min(1, t.prog * 1.5))
      s.job.temp = Math.max(0, s.job.temp - dt * 0.4); W.setHeat(s.job.temp)
      if (Math.random() < dt * 3) W.hiss()
      if (t.prog >= 1 && !t.done) {
        t.done = true
        const crack = med === 'water' && t.off > 1.5 && Math.random() < 0.7
        if (crack) { sfx.crack(); W.shatter() }
        onDone(Math.max(0.2, 1 - t.off / 4), { water: med === 'water', cracked: crack, temp: 0 })
      }
      setF(f => f + 1)
    }
    raf = requestAnimationFrame(loop)
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); st.current.hold = true } }
    const ku = (e) => { if (e.code === 'Space') st.current.hold = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [med]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!med) return (
    <div className={styles.game}>
      <b>💧 Quench it</b>
      <p>Plunging hot steel into liquid makes it hard. Water makes it harder, but a shaky hand can crack the blade. Oil is gentler.</p>
      <div className={styles.row}><button className={styles.big} onClick={() => setMed('water')}>💧 Water (harder, risky)</button><button className={styles.big} disabled={!s.up.oil} onClick={() => setMed('oil')}>🛢️ Oil (safe){!s.up.oil ? ' 🔒' : ''}</button></div>
    </div>
  )
  const t = st.current
  return (
    <div className={styles.game}>
      <b>💧 Quench it in {med}</b>
      <p>Hold the mouse button (or Space) to push down, let go to ease up. Keep your hand inside the calm zone until it's done.</p>
      <div className={styles.quenchBox} onPointerDown={() => { st.current.hold = true }} onPointerUp={() => { st.current.hold = false }} onPointerLeave={() => { st.current.hold = false }}>
        <span className={styles.zone} style={{ bottom: `${(t.zone - 0.12) * 100}%` }} />
        <span className={styles.hand} style={{ bottom: `${t.y * 100}%` }}>🥢</span>
        <i className={styles.qprog} style={{ height: `${Math.min(100, t.prog * 100)}%` }} />
      </div>
      {t.off > 1 && med === 'water' && <small className={styles.bad}>Careful! A shaky quench can crack it.</small>}
    </div>
  )
}
// ── grinding (and carving wood) ──
function GrindGame({ kind, s, W, onDone }) {
  const st = useRef({ a: 0.5, aim: 0.5, prog: 0, inT: 0, allT: 0, side: 0, done: false })
  const [, setF] = useState(0)
  const band = kind === 'carve' ? 0.14 : 0.1 + (s.up.grindstone ? 0.05 : 0)
  useEffect(() => {
    if (kind === 'grind') W.grinding(true)
    let raf = 0, last = performance.now(), T = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt
      const t = st.current
      const wob = Math.sin(T * 2.3) * 0.22 + Math.sin(T * 5.1) * 0.08
      t.a += ((t.aim + wob) - t.a) * Math.min(1, dt * 6)
      t.allT += dt
      if (Math.abs(t.a - 0.5) < band) { t.inT += dt; t.prog += dt / 2.6; if (kind === 'grind' && Math.random() < dt * 8) sfx.grind(); if (kind === 'carve' && Math.random() < dt * 5) sfx.wrap() }
      if (t.prog >= 1) { t.prog = 0; t.side++; if (t.side >= 2 && !t.done) { t.done = true; W.grinding(false); onDone(Math.min(1, (t.inT / t.allT) * 1.15)) } }
      setF(f => f + 1)
    }
    raf = requestAnimationFrame(loop)
    const kd = (e) => { if (e.code === 'KeyW' || e.code === 'ArrowUp') st.current.aim += 0.06; if (e.code === 'KeyS' || e.code === 'ArrowDown') st.current.aim -= 0.06 }
    window.addEventListener('keydown', kd)
    return () => { cancelAnimationFrame(raf); W.grinding(false); window.removeEventListener('keydown', kd) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const t = st.current
  return (
    <div className={styles.game}>
      <b>{kind === 'carve' ? '🪵 Carve the wood' : `🪨 Grind and sharpen · ${t.side === 0 ? 'first edge' : 'second edge'}`}</b>
      <p>Move your mouse up and down over the box (or W/S) to keep the {kind === 'carve' ? 'knife' : 'edge'} in the green band. The {kind === 'carve' ? 'wood' : 'stone'} pulls it around.</p>
      <div className={styles.grindBox} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); st.current.aim = 1 - (e.clientY - r.top) / r.height }}>
        <span className={styles.band} style={{ bottom: `${(0.5 - band) * 100}%`, height: `${band * 200}%` }} />
        <span className={styles.edge} style={{ bottom: `${t.a * 100}%` }} />
      </div>
      <div className={styles.progress}><i style={{ width: `${(t.side * 50) + t.prog * 50}%` }} /></div>
    </div>
  )
}
// ── chainmail rings, flail chain, straps and rivets ──
function LinkGame({ kind, W, onDone }) {
  const N = kind === 'rings' ? 18 : kind === 'chain' ? 7 : 8
  const st = useRef({ lit: Math.floor(Math.random() * 12), t: 0, n: 0, hit: 0, done: false })
  const [, setF] = useState(0)
  const time = kind === 'rings' ? 0.95 : 1.15
  useEffect(() => {
    let raf = 0, last = performance.now()
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const t = st.current
      t.t += dt
      if (t.t > time) next(false)
      setF(f => f + 1)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function next(hit) {
    const t = st.current
    if (t.done) return
    t.n++; if (hit) t.hit++
    t.t = 0; t.lit = Math.floor(Math.random() * 12)
    if (t.n >= N) { t.done = true; onDone(t.hit / N) }
  }
  const t = st.current
  return (
    <div className={styles.game}>
      <b>{kind === 'rings' ? '⛓️ Link the rings' : kind === 'chain' ? '⛓️ Forge the chain' : '🪢 Rivet the straps'}</b>
      <p>{kind === 'rings' ? 'Chainmail is thousands of little rings, each one closed with a rivet. Click each ring as it glows.' : kind === 'chain' ? 'Close each chain link while it glows.' : 'Punch a rivet into each glowing spot to fix the leather straps.'} {t.n}/{N}</p>
      <div className={styles.linkGrid}>{Array.from({ length: 12 }, (_, i) => <button key={i} className={i === t.lit ? styles.lit : ''} onPointerDown={() => { if (i === t.lit) { sfx.clang(true); W.strike(true); next(true) } else sfx.dull() }}>{kind === 'straps' ? '⚬' : '◯'}</button>)}</div>
    </div>
  )
}
// ── building the hilt ──
const GUARDS = ['Straight cross', 'Curved quillons', 'Ring guard'], GRIPS = ['Leather wrap', 'Twisted wire', 'Wood and cord'], POMMELS = ['Wheel', 'Pear', 'Scent stopper']
function HiltGame({ s, onDone }) {
  const [pick, setPick] = useState({ guard: 0, grip: 0, pommel: 0 })
  const [wrap, setWrap] = useState(null)
  const I = ITEMS[s.job.item]
  const blade = I.kind === 'blade'
  if (!wrap) return (
    <div className={styles.game}>
      <b>🗝️ Build the {blade ? 'hilt' : 'haft'}</b>
      {blade ? <>
        <div className={styles.row}><span>Guard:</span>{GUARDS.map((g, i) => <button key={g} className={`${styles.chip} ${pick.guard === i ? styles.on : ''}`} onClick={() => setPick({ ...pick, guard: i })}>{g}</button>)}</div>
        <div className={styles.row}><span>Grip:</span>{GRIPS.map((g, i) => <button key={g} className={`${styles.chip} ${pick.grip === i ? styles.on : ''}`} onClick={() => setPick({ ...pick, grip: i })}>{g}</button>)}</div>
        <div className={styles.row}><span>Pommel:</span>{POMMELS.map((g, i) => <button key={g} className={`${styles.chip} ${pick.pommel === i ? styles.on : ''}`} onClick={() => setPick({ ...pick, pommel: i })}>{g}</button>)}</div>
      </> : <p>Fit the {I.kind === 'spear' || I.kind === 'halberd' ? 'head onto the long ash pole' : 'head onto the haft'} and wedge it tight, then wrap the grip.</p>}
      {s.job.gem && <p>{GEMS[s.job.gem].emoji} The {GEMS[s.job.gem].name.toLowerCase()} goes in the {blade ? 'guard' : 'head'}. It will give it <b>{GEMS[s.job.gem].magic.toLowerCase()}</b> magic: {GEMS[s.job.gem].desc}{s.recipes.runes ? ' Your runes double its power.' : ''}</p>}
      <button className={styles.big} onClick={() => setWrap({ k: 0, miss: 0, t0: performance.now() })}>🪢 Wrap the grip</button>
    </div>
  )
  const order = [3, 0, 4, 1, 5, 2]
  return (
    <div className={styles.game}>
      <b>🪢 Wrap the grip tight</b>
      <p>Click the glowing spots in order, as fast as you can.</p>
      <div className={styles.wrapRow}>{[0, 1, 2, 3, 4, 5].map(i => <button key={i} className={order[wrap.k] === i ? styles.lit : ''} onPointerDown={() => {
        if (order[wrap.k] !== i) { sfx.nope(); setWrap({ ...wrap, miss: wrap.miss + 1 }); return }
        sfx.wrap()
        const k = wrap.k + 1
        if (k >= order.length) { const secs = (performance.now() - wrap.t0) / 1000; if (s.job.gem) sfx.magic(); onDone(Math.max(0.3, Math.min(1, 1.25 - secs * 0.08 - wrap.miss * 0.1))) } else setWrap({ ...wrap, k })
      }}>{wrap.k > order.indexOf(i) ? '▓' : '░'}</button>)}</div>
    </div>
  )
}
function StringGame({ onDone }) {
  const st = useRef({ v: 0, d: 1, tries: [], done: false })
  const [, setF] = useState(0)
  useEffect(() => { let raf = 0, last = performance.now(); const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = st.current; t.v += t.d * dt * 1.4; if (t.v > 1) { t.v = 1; t.d = -1 } if (t.v < 0) { t.v = 0; t.d = 1 } setF(f => f + 1) }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf) }, [])
  const t = st.current
  return (
    <div className={styles.game}>
      <b>🧵 String it</b>
      <p>Bend it and hook the string when the tension is in the green. {t.tries.length}/2</p>
      <div className={styles.heatBar}><div className={styles.heatFill} style={{ background: 'linear-gradient(90deg,#3a3a4a,#5ad86a 60%,#5ad86a 75%,#e83a3a)' }} /><span className={styles.window} style={{ left: '60%', width: '15%' }} /><span className={styles.marker} style={{ left: `${t.v * 100}%` }} /></div>
      <button className={styles.big} onClick={() => { if (t.done) return; const sc = t.v >= 0.6 && t.v <= 0.75 ? 1 : Math.max(0.2, 1 - Math.abs(t.v - 0.675) * 3); t.tries.push(sc); sfx.wrap(); if (t.tries.length >= 2) { t.done = true; onDone(t.tries.reduce((a, b) => a + b) / 2) } }}>🪝 Hook the string</button>
    </div>
  )
}
function GadgetGame({ onDone }) {
  const [seq] = useState(() => Array.from({ length: 5 }, () => Math.floor(Math.random() * 4)))
  const [show, setShow] = useState(0)
  const [input, setInput] = useState([])
  const [flash, setFlash] = useState(-1)
  useEffect(() => {
    if (show >= seq.length) return
    const t = setTimeout(() => { setFlash(seq[show]); sfx.tick(); setTimeout(() => { setFlash(-1); setShow(show + 1) }, 420) }, 300)
    return () => clearTimeout(t)
  }, [show, seq])
  const ready = show >= seq.length
  return (
    <div className={styles.game}>
      <b>⚙️ Assemble the clockwork</b>
      <p>{ready ? 'Now fit the gears in the same order.' : 'Watch the order the gears turn in…'} {input.length}/{seq.length}</p>
      <div className={styles.gears}>{[0, 1, 2, 3].map(i => <button key={i} className={flash === i ? styles.lit : ''} disabled={!ready} onPointerDown={() => {
        const next = [...input, i]; setInput(next); setFlash(i); setTimeout(() => setFlash(-1), 200); sfx.tick()
        if (next.length >= seq.length) { const right = next.filter((x, k) => x === seq[k]).length; onDone(right / seq.length) }
      }}>⚙️</button>)}</div>
    </div>
  )
}
// ── the test range ──
function Range({ s, W, pick, onPick, onTested }) {
  const [v, setV] = useState(0)
  const [result, setResult] = useState(null)
  const dir = useRef(1)
  useEffect(() => {
    if (!pick) return
    setResult(null); W.resetRange()
    let raf = 0, last = performance.now(), val = 0
    const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; val += dir.current * dt * 1.5; if (val > 1) { val = 1; dir.current = -1 } if (val < 0) { val = 0; dir.current = 1 } setV(val) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [pick]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!pick) return (
    <div className={styles.station}>
      <div className={styles.stationHead}><b>🎯 Test range</b></div>
      <p>Try your work on straw dummies, test armor and targets. Tested pieces earn a little more.</p>
      <div className={styles.list}>{s.items.map(it => <div key={it.id} className={styles.line}><span>{ITEMS[it.item].emoji} {G.nameOf(it)}</span><small className={styles.stars}>{G.starText(it.q)}{it.tested ? ' 🎯' : ''}</small><button onClick={() => onPick(it)}>Test</button></div>)}{!s.items.length && <p className={styles.muted}>Make something first!</p>}</div>
    </div>
  )
  const I = ITEMS[pick.item], armor = I.armor, bow = I.kind === 'bow' || I.kind === 'crossbow'
  function go() {
    if (result) return
    const skill = 1 - Math.abs(v - 0.8) * 1.5
    const q = pick.q / 100
    const score = Math.max(0, Math.min(1, q * 0.65 + skill * 0.35))
    W.swing()
    if (armor) { W.clangPlate(); sfx.clang(score > 0.6); setResult(score > 0.75 ? `The ${I.name.toLowerCase()} took a full-power hammer blow and barely dented.` : score > 0.5 ? 'It held, with a good dent.' : 'It buckled. Thin spots from the hammering, maybe?') }
    else if (bow) { W.arrow(score); sfx.swish(); setResult(score > 0.8 ? 'Bullseye!' : score > 0.55 ? 'A solid hit.' : 'It flew a bit wide. Check the string tension.') }
    else { W.cutDummy(score > 0.6); sfx.swish(); setResult(score > 0.8 ? 'A clean cut, straight through the straw!' : score > 0.6 ? 'Cut through, but it dragged a little.' : 'It bounced off. The edge needs more work.') }
    onTested(pick)
  }
  return (
    <div className={styles.station}>
      <div className={styles.stationHead}><b>🎯 Testing your {G.nameOf(pick)}</b><button onClick={() => onPick(null)}>← Pick another</button></div>
      <p>{armor ? 'The test armor goes on the post. Swing the hammer at it…' : bow ? 'Draw back and loose at the target…' : 'Swing at the straw dummy…'} Click when the power is near the top!</p>
      <div className={styles.heatBar}><div className={styles.heatFill} style={{ background: 'linear-gradient(90deg,#3a3a4a,#ffd23f 75%,#ff6a1a)' }} /><span className={styles.window} style={{ left: '72%', width: '16%' }} /><span className={styles.marker} style={{ left: `${v * 100}%` }} /></div>
      {!result ? <button className={styles.big} onClick={go}>{armor ? '🔨 Strike' : bow ? '🏹 Loose' : '⚔️ Swing'}</button> : <><p className={styles.good}>{result}</p><button className={styles.ghost} onClick={() => { setResult(null); W.resetRange() }}>Again</button></>}
    </div>
  )
}
// ── sparring with the guards (and the stone guardian) ──
function SparGame({ foe, s, W, onEnd }) {
  const weapon = G.bestWeapon(s)
  const pow = G.power(weapon)
  const golem = foe === 'golem'
  const st = useRef({ me: 5, them: golem ? 14 : 6, phase: 'idle', t: 1.2, side: null, blocked: false, done: false, msg: '' })
  const [, setF] = useState(0)
  useEffect(() => {
    let raf = 0, last = performance.now()
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const t = st.current
      if (t.done) return
      t.t -= dt
      W.pose(foe, t.phase === 'tell' ? t.side : t.phase === 'stagger' ? 'hit' : 'idle', dt)
      if (t.t <= 0) {
        if (t.phase === 'idle') { t.phase = 'tell'; t.side = ['left', 'right', 'high'][Math.floor(Math.random() * 3)]; t.t = golem ? 0.8 : 1; t.blocked = false; t.msg = '' }
        else if (t.phase === 'tell') { if (!t.blocked) { t.me--; sfx.ouch(); t.msg = 'Ouch! You didn\'t block in time.'; t.phase = 'idle'; t.t = 1.1 + Math.random() * 0.6; if (t.me <= 0) { t.done = true; W.pose(foe, 'idle', 1); setTimeout(() => onEnd(false), 600) } } }
        else if (t.phase === 'open') { t.phase = 'idle'; t.t = 1 + Math.random() * 0.6; t.msg = 'Too slow, they recovered.' }
        else if (t.phase === 'stagger') { t.phase = 'idle'; t.t = 1 + Math.random() * 0.5 }
      }
      setF(f => f + 1)
    }
    raf = requestAnimationFrame(loop)
    const kd = (e) => { const m = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'high', ArrowUp: 'high' }[e.code]; if (m) block(m); if (e.code === 'Space') { e.preventDefault(); hit() } }
    window.addEventListener('keydown', kd)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function block(side) {
    const t = st.current
    if (t.phase !== 'tell' || t.blocked) return
    W.block(side === 'left' ? -1 : side === 'right' ? 1 : 0)
    if (side === t.side) { t.blocked = true; sfx.block(); t.phase = 'open'; t.t = 0.9; t.msg = 'Blocked! Strike now! (Space)' }
    else { t.me--; sfx.ouch(); t.msg = `Wrong way! They came from the ${t.side === 'high' ? 'top' : t.side}.`; t.phase = 'idle'; t.t = 1.2; if (t.me <= 0) { t.done = true; setTimeout(() => onEnd(false), 600) } }
  }
  function hit() {
    const t = st.current
    if (t.phase !== 'open') return
    W.swing(); sfx.clang(true)
    const dmg = pow * (golem ? 0.9 : 1)
    t.them -= dmg
    t.phase = 'stagger'; t.t = 0.5; t.msg = weapon?.gem ? `${GEMS[weapon.gem].magic}! A great hit!` : 'A solid hit!'
    if (weapon?.gem) sfx.magic()
    if (t.them <= 0) { t.done = true; W.pose(foe, 'down', 1); setTimeout(() => onEnd(true), 900) }
  }
  const t = st.current
  return (
    <div className={styles.game}>
      <b>{golem ? '🗿 The stone guardian' : '🤺 Sparring with a castle guard'}</b>
      <p>Watch which way they swing, then block that way (A/D/W or the buttons). After a good block, strike back fast (Space). You're using: {weapon ? `${ITEMS[weapon.item].emoji} ${G.nameOf(weapon)} ${G.starText(weapon.q)}` : 'a stick (forge a weapon first!)'}</p>
      <div className={styles.hp}><span>You {'❤️'.repeat(Math.max(0, t.me))}</span><span>{golem ? 'Guardian' : 'Guard'} <i style={{ width: `${Math.max(0, t.them) / (golem ? 14 : 6) * 100}%` }} /></span></div>
      <p className={styles.callout}>{t.phase === 'tell' ? `⚠️ Attack from the ${t.side === 'high' ? 'TOP' : t.side.toUpperCase()}!` : t.msg || '…'}</p>
      <div className={styles.row}><button onClick={() => block('left')}>⬅️ Block left</button><button onClick={() => block('high')}>⬆️ Block high</button><button onClick={() => block('right')}>➡️ Block right</button><button className={styles.big} onClick={hit} disabled={t.phase !== 'open'}>⚔️ Strike</button></div>
    </div>
  )
}
// ── the kingdom ──
// on-screen walking buttons (for touch screens), and the door you're at
function WalkPad({ W, near, onEnter }) {
  const hold = (k) => ({ onPointerDown: (e) => { e.preventDefault(); W?.press(k, true) }, onPointerUp: () => W?.press(k, false), onPointerLeave: () => W?.press(k, false), onPointerCancel: () => W?.press(k, false) })
  return <>
    {near && <button className={styles.enter} onClick={onEnter}><kbd>E</kbd> {near.label}</button>}
    <div className={styles.pad}>
      <button {...hold('f')} style={{ gridArea: 'u' }}>▲</button>
      <button {...hold('tl')} style={{ gridArea: 'l' }}>⟲</button>
      <button {...hold('tr')} style={{ gridArea: 'r' }}>⟳</button>
      <button {...hold('b')} style={{ gridArea: 'd' }}>▼</button>
      <button {...hold('jump')} style={{ gridArea: 'j' }}>⤒</button>
    </div>
  </>
}
// a little map of Highwall: you're the arrow
function MiniMap({ s, W }) {
  const [, setT] = useState(0)
  useEffect(() => { const t = setInterval(() => setT(x => x + 1), 200); return () => clearInterval(t) }, [])
  const me = W?.where()
  const Z = TOWN_PLAN.size, sc = 2.2
  const X = (x) => (x - Z.x0) * sc, Y = (z) => (z - Z.z0) * sc
  return (
    <svg className={styles.minimap} viewBox={`0 0 ${(Z.x1 - Z.x0) * sc} ${(Z.z1 - Z.z0) * sc}`}>
      <rect x="0" y="0" width={(Z.x1 - Z.x0) * sc} height={(Z.z1 - Z.z0) * sc} fill="#4a4440" />
      <rect x={X(-29.4)} y={Y(-33.4)} width={58.8 * sc} height={58.8 * sc} fill="#7a746c" />
      {TOWN_PLAN.buildings.map((b, i) => <rect key={i} x={X(b.x0)} y={Y(b.z0)} width={(b.x1 - b.x0) * sc} height={(b.z1 - b.z0) * sc} fill={b.c} stroke="#2a2018" strokeWidth="0.8" />)}
      {TOWN_PLAN.places.map((p, i) => <text key={i} x={X(p.x)} y={Y(p.z) + 4} fontSize="11" textAnchor="middle">{p.e}</text>)}
      {Object.entries(TOWN_PLAN.secrets).map(([k, [x, z]]) => s.secrets?.[k] && <text key={k} x={X(x)} y={Y(z) + 4} fontSize="10" textAnchor="middle">✨</text>)}
      {me?.place === 'town' && <g transform={`translate(${X(me.x)} ${Y(me.z)}) rotate(${-me.yaw * 180 / Math.PI})`}><path d="M0 -7 L5 5 L0 2 L-5 5 Z" fill="#ffd23f" stroke="#2a1a0a" strokeWidth="1.2" /></g>}
    </svg>
  )
}
function MapPanel({ s, onGo, onClose }) {
  return (
    <Modal title="🗺️ The kingdom of Highwall" onClose={onClose}>
      <div className={styles.grid}>{['market', 'mines', 'forest', 'castle', 'tourney', 'pass'].map(p => { const P = PLACES[p], open = !P.rank || s.story.master; return <button key={p} className={styles.tile} disabled={!open} onClick={() => onGo(p)}><span>{open ? P.emoji : '🔒'}</span><b>{P.name}</b><small>{open ? P.desc : 'Become a Master smith first.'}</small></button> })}
        <button className={styles.tile} onClick={() => onGo('range')}><span>🎯</span><b>Test range</b><small>Out back behind your forge.</small></button>
      </div>
    </Modal>
  )
}
function Market({ s, onBuy, onSell, onSellWork }) {
  return (
    <div className={styles.station}>
      <div className={styles.stationHead}><b>🏪 The market</b><button onClick={onSellWork}>⚔️ Sell my work</button></div>
      <div className={styles.list}>
        {Object.entries(MARKET).map(([k, p]) => { if (k === 'pattern' && !s.recipes.pattern) return null; return <div key={k} className={styles.line}><span>{METALS[k] ? '▬' : STUFF[k].emoji} {(METALS[k] || STUFF[k]).name}</span><small>{p} gold · you have {s.inv[k] || 0}</small><button onClick={() => onBuy(k, 1)}>Buy</button><button onClick={() => onBuy(k, 5)}>×5</button><button className={styles.ghost} onClick={() => onSell(k)}>Sell</button></div> })}
        {Object.entries(GEMS).map(([k, Gm]) => <div key={k} className={styles.line}><span>{Gm.emoji} {Gm.name}</span><small>{Gm.price} gold · {Gm.magic} · you have {s.gems[k] || 0}</small><button onClick={() => onBuy(k, 1)}>Buy</button><button className={styles.ghost} onClick={() => onSell(k)}>Sell</button></div>)}
      </div>
    </div>
  )
}
function Tourney({ s, onEnter }) {
  const done = s.tourneyDay === s.day
  const list = s.items.filter(i => ITEMS[i.item].kind !== 'chicken')
  return (
    <div className={styles.station}>
      <div className={styles.stationHead}><b>🏇 Champion's Choice</b></div>
      <p>Every smith in the kingdom brings their best piece, and the knights fight with them. The best gear wins gold and fame. One entry a day.</p>
      {done ? <p className={styles.muted}>You've entered today. Come back tomorrow!</p> : <div className={styles.list}>{list.map(it => <div key={it.id} className={styles.line}><span>{ITEMS[it.item].emoji} {G.nameOf(it)}</span><small className={styles.stars}>{G.starText(it.q)}</small><button onClick={() => onEnter(it)}>Enter it</button></div>)}{!list.length && <p className={styles.muted}>Bring something you made!</p>}</div>}
    </div>
  )
}
function Queen({ s, onClose, onOrder }) {
  const r = G.rank(s)
  return (
    <Modal title="👸 Queen Isolde" onClose={onClose}>
      {r < 2 ? <p>"An apprentice? Come back when the guild calls you a master, and perhaps the crown will have work for you."</p>
        : s.royalDay === s.day ? <p>"You have my order. The royal guard is waiting."</p>
          : <><p>"Master smith. The royal guard needs the finest steel in the land. Will you take a royal order?"</p><button className={styles.big} onClick={onOrder}>👑 Take a royal order</button></>}
    </Modal>
  )
}
function Learn({ s, onClose, onLearn }) {
  return (
    <Modal title="📜 Secret techniques" onClose={onClose}>
      <p>Old smiths, wise folk and strange visitors know things no apprentice is taught.</p>
      <div className={styles.list}>{Object.entries(RECIPES).map(([k, R]) => { const has = s.recipes[k], open = G.recipeOpen(s, k); return <div key={k} className={styles.line}><span>{R.emoji} {R.name}</span><small>{R.desc} Taught by {R.teach.toLowerCase()}.{!open && !has ? ` 🔒 ${k === 'shadowfang' ? 'Do 2 jobs for Captain Varga.' : k === 'automaton' || k === 'clockbow' ? 'Meet the stranger first.' : k === 'dragonglaive' ? 'Defeat the guardian.' : k === 'chickenarmor' ? 'Do a job for a farmer or a regular dude.' : `${RANKS[R.rank].name}.`}` : ''}</small>{has ? <span className={styles.good}>✓ Learned</span> : <button disabled={!open} onClick={() => onLearn(k)}>Learn ({G.RECIPE_PRICE[k]})</button>}</div> })}</div>
    </Modal>
  )
}
function Upgrades({ s, onClose, onBuy }) {
  return (
    <Modal title="🔧 Upgrade your forge" onClose={onClose}>
      <div className={styles.list}>{Object.entries(UPGRADES).map(([k, U]) => { const lv = s.up[k] || 0, c = U.levels[lv]; return <div key={k} className={styles.line}><span>{U.emoji} {U.name} {U.levels.length > 1 ? `(${lv}/${U.levels.length})` : ''}</span><small>{U.desc}</small>{c != null ? <button onClick={() => onBuy(k)}>Buy ({c})</button> : <span className={styles.good}>✓</span>}</div> })}</div>
    </Modal>
  )
}
function Inv({ s, onClose }) {
  return (
    <Modal title="🎒 Supplies" onClose={onClose}>
      <div className={styles.invGrid}>
        {Object.entries(METALS).map(([k, Mt]) => <div key={k}><i style={{ background: hexCss(Mt.color) }} />{Mt.name}<b>{s.inv[k] || 0}</b></div>)}
        {Object.entries(STUFF).map(([k, X]) => <div key={k}><span>{X.emoji}</span>{X.name}<b>{s.inv[k] || 0}</b></div>)}
        {Object.entries(GEMS).map(([k, Gm]) => <div key={k}><span>{Gm.emoji}</span>{Gm.name}<b>{s.gems[k] || 0}</b></div>)}
      </div>
    </Modal>
  )
}
function Items({ s, onClose, onSell, canSell }) {
  return (
    <Modal title="⚔️ Your work" onClose={onClose}>
      <div className={styles.list}>{s.items.map(it => <div key={it.id} className={styles.line}><span>{ITEMS[it.item].emoji} {G.nameOf(it)}</span><small className={styles.stars}>{G.starText(it.q)} · {G.valueOf(it)} gold{s.rack.includes(it.id) ? ' · on the rack' : ''}{it.tested ? ' · tested' : ''}</small>{canSell && it.item !== 'emberheart' && <button onClick={() => onSell(it.id)}>Sell</button>}</div>)}{!s.items.length && <p className={styles.muted}>Nothing yet. Start a piece at the anvil!</p>}</div>
      {!canSell && s.items.length > 0 && <p className={styles.muted}>Sell your work at the market, or give it to customers from your order board.</p>}
    </Modal>
  )
}
function StoryModal({ lines, onDone }) {
  const [i, setI] = useState(0)
  return (
    <div className={styles.storyWrap} onClick={() => (i + 1 < lines.length ? setI(i + 1) : onDone())}>
      <div className={styles.story}><p>{lines[i]}</p><small>click to continue ({i + 1}/{lines.length})</small></div>
    </div>
  )
}
function Modal({ title, onClose, children }) {
  return (
    <div className={styles.modalWrap} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.stationHead}><b>{title}</b><button onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  )
}
