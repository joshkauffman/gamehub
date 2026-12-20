// ── Clicker Kit: the game screen ───────────────────────────────────────
// Shared by the hub's clicker spin-offs. Pass it a game made with
// createClicker(theme) (see engine.js); the theme supplies the world.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Clicker.module.css'
import { fmt, fmtTime, MILESTONES, bossHp } from './engine.js'
import { TREE_RADIUS } from './tree.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

let actx = null
function beep(f, d = 0.08, type = 'triangle', vol = 0.04, slide = 0, delay = 0) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no audio */ }
}
const chime = (fs, gap = 0.07) => fs.forEach((f, i) => beep(f, 0.2, 'sine', 0.05, 0, i * gap))
const SFX = { click: () => beep(900 + Math.random() * 300, 0.05, 'triangle', 0.025), crit: () => chime([1200, 1600]), buy: () => beep(600, 0.08, 'square', 0.03, 300), tech: () => chime([523, 659, 784, 1047]), golden: () => chime([880, 1100, 1320, 1760], 0.05), boss: () => beep(90, 0.6, 'sawtooth', 0.06, -30), hit: () => beep(220, 0.05, 'square', 0.03, -80), win: () => chime([392, 523, 659, 784, 1047, 1319], 0.09), lose: () => beep(300, 0.6, 'sawtooth', 0.04, -200), ach: () => chime([784, 988, 1175], 0.06) }

export default function ClickerGame({ game }) {
  const { SAVE_KEY, theme, HELPERS, BOSSES, AREAS, ACHIEVEMENTS, TREE, TREE_BY_ID, stats, costOf, maxAffordable, click, buy, catchGolden, startBoss, fleeBoss, tick, load, serialize, areaOf, helperCount, nodeState, nodeCost, buyNode, techCount } = game
  const CUR = theme.currency.name, ICON = theme.currency.icon, Big = theme.Big
  const loadState = () => load((() => { try { return localStorage.getItem(SAVE_KEY) } catch { return null } })(), Date.now())
  const sRef = useRef(null)
  if (!sRef.current) sRef.current = loadState()
  const s = sRef.current
  const [, setFrame] = useState(0)
  const [tab, setTab] = useState('helpers')
  const [bulk, setBulk] = useState(1)
  const [floats, setFloats] = useState([])
  const [toasts, setToasts] = useState([])
  const [away, setAway] = useState(null)
  const [pop, setPop] = useState(0)
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(false); mutedRef.current = muted
  const sfx = (k) => { if (!mutedRef.current) SFX[k]?.() }
  const toast = (text, kind = '') => { const id = Math.random(); setToasts(t => [...t.slice(-2), { id, text, kind }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200) }
  const save = () => { try { localStorage.setItem(SAVE_KEY, serialize(sRef.current, Date.now())) } catch { /* storage full */ } }

  useEffect(() => {
    // what happened while we were away (load() already added it)
    const a = s.events.find(e => e.kind === 'away'); if (a) setAway(a)
    s.events = s.events.filter(e => e.kind === 'refund')
    const drain = () => {
      for (const e of s.events) {
        if (e.kind === 'shower') { toast(`🌠 Shard Shower! +${fmt(e.amount)}`, 'gold'); sfx('golden') }
        else if (e.kind === 'golden') { toast(`${theme.golden.icon} ${e.text}`, 'gold'); sfx('golden') }
        else if (e.kind === 'bossWin') { toast(`⚔️ You beat ${e.name}! +${fmt(e.reward)} ${CUR}${e.first ? ' and a TROPHY (+10% forever)!' : ''}`, 'win'); sfx('win') }
        else if (e.kind === 'bossLose') { toast(`💨 ${e.name} got away… try again in a minute!`, 'bad'); sfx('lose') }
        else if (e.kind === 'bossReady') { toast('⚔️ A boss wants to fight! Press the Fight button.', 'bad') }
        else if (e.kind === 'ach') { toast(`🏆 ${e.icon} ${e.name} (+2% ${CUR})`, 'ach'); sfx('ach') }
        else if (e.kind === 'away') setAway(e)
        else if (e.kind === 'refund') toast(`🔮 The tech tree grew into a GIANT tree! You got back ${ICON} ${fmt(e.amount)} to spend on it.`, 'gold')
      }
      s.events = []
    }
    const iv = setInterval(() => { tick(s, Date.now()); drain(); setFrame(f => (f + 1) % 1e6) }, 100)
    const sv = setInterval(save, 5000)
    const vis = () => { if (document.hidden) save(); else { tick(s, Date.now()); drain() } }
    window.addEventListener('beforeunload', save); document.addEventListener('visibilitychange', vis)
    if (import.meta.env.DEV) window.__clicker = s
    return () => { clearInterval(iv); clearInterval(sv); save(); window.removeEventListener('beforeunload', save); document.removeEventListener('visibilitychange', vis) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const now = Date.now(), st = stats(s, now), area = AREAS[areaOf(s)]

  function onCrystal(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const v = click(s, Date.now()), last = s.events[s.events.length - 1]
    const crit = last?.kind === 'click' && last.crit
    const id = Math.random(), x = (e.clientX || r.left + r.width / 2) - r.left, y = (e.clientY || r.top + r.height / 2) - r.top
    setFloats(f => [...f.slice(-24), { id, x, y, text: `+${fmt(v, true)}`, crit }]); setTimeout(() => setFloats(f => f.filter(q => q.id !== id)), 900)
    setPop(p => p + 1); sfx(crit ? 'crit' : 'click')
  }
  function onBoss() { if (!s.boss) return; click(s, Date.now()); setPop(p => p + 1); sfx('hit') }

  const nextBoss = BOSSES[s.bossLevel % BOSSES.length]
  const bossReady = s.bossReadyAt && s.bossReadyAt <= now && !s.boss
  const buffs = s.buffs.filter(b => b.until > now)
  const g = s.golden && s.golden.until > now ? s.golden : null
  const gx = g ? ((now - g.born) / 12000) : 0

  return <div className={styles.page} style={{ ...theme.colors, background: `radial-gradient(ellipse at 50% 30%, ${area.bg[1]}, ${area.bg[0]} 70%, #05040e)` }}>
    <header className={styles.top}>
      <Link to="/" className={styles.back}>← GameHub</Link>
      <div className={styles.title}>{theme.title[0]} <span>{theme.title[1]}</span></div>
      <div className={styles.topRight}>
        {UNLOCK_ALL && <button className={styles.dev} onClick={() => { const n = Math.max(1e6, s.glimmer); s.glimmer += n; s.total += n }}>+{ICON} (dev)</button>}
        <button className={styles.icon} onClick={() => setMuted(m => !m)} title="Sound">{muted ? '🔇' : '🔊'}</button>
      </div>
    </header>

    <div className={styles.main}>
      <section className={styles.left}>
        <div className={styles.areaName}>📍 {area.name}</div>
        <div className={styles.count}>{ICON} {fmt(s.glimmer)}</div>
        <div className={styles.rate}>{fmt(st.cps, true)} {CUR} per second · {fmt(st.click * st.double, true)} per click</div>
        <div className={styles.crystalWrap}>
          <div className={styles.orbit}>{HELPERS.filter(h => s.helpers[h.id]).map((h, i, arr) => <span key={h.id} style={{ transform: `rotate(${(i / arr.length) * 360}deg) translateY(-150px) rotate(${-(i / arr.length) * 360}deg)` }}>{h.icon}</span>)}</div>
          <button className={styles.crystal} onClick={onCrystal} aria-label={`${theme.verb} ${theme.target}`}>
            <Big key={pop % 2} className={styles.crystalSvg} />
            {floats.map(f => <span key={f.id} className={`${styles.float} ${f.crit ? styles.crit : ''}`} style={{ left: f.x, top: f.y }}>{f.crit ? 'CRIT! ' : ''}{f.text}</span>)}
          </button>
        </div>
        {st.comboCap > 1 && <div className={styles.combo}><div style={{ width: `${((s.combo - 1) / (st.comboCap - 1)) * 100}%` }} /><span>🔥 combo ×{s.combo.toFixed(1)}</span></div>}
        <div className={styles.buffs}>{buffs.map((b, i) => <span key={i} className={styles.buff}>{b.kind === 'frenzy' ? theme.golden.icon : '👆'} {b.name} ×{fmt(b.mult, true)} · {Math.ceil((b.until - now) / 1000)}s</span>)}</div>
        <div className={styles.bossBox}>
          {bossReady ? <button className={styles.fight} onClick={() => { if (startBoss(s, Date.now())) sfx('boss') }}>⚔️ {nextBoss.icon} {nextBoss.name} wants to fight! <small>{bossHp(s.bossLevel)} hits in {st.bossTime}s</small></button>
            : s.boss ? <div className={styles.nextBoss}>⚔️ Fighting {s.boss.name}!</div>
            : s.bossReadyAt ? <div className={styles.nextBoss}>Next boss in {fmtTime((s.bossReadyAt - now) / 1000)}: {nextBoss.icon} {nextBoss.name}</div>
              : <div className={styles.nextBoss}>{theme.verb} {fmt(150)} {CUR} to wake the first boss…</div>}
        </div>
      </section>

      <section className={styles.right}>
        <nav className={styles.tabs}>
          {[['helpers', `${theme.helperIcon} Helpers`], ['tech', '🔮 Tech Tree'], ['trophies', '🏆 Trophies']].map(([k, l]) => <button key={k} className={tab === k ? styles.tabOn : ''} onClick={() => setTab(k)}>{l}</button>)}
        </nav>
        {tab === 'helpers' && <div className={styles.panel}>
          <div className={styles.bulk}>Buy: {[1, 10, 'max'].map(b => <button key={b} className={bulk === b ? styles.bulkOn : ''} onClick={() => setBulk(b)}>{b === 'max' ? 'MAX' : '×' + b}</button>)}</div>
          {HELPERS.map((h, i) => {
            const n = s.helpers[h.id] || 0, visible = HELPERS.map((q, k) => (s.helpers[q.id] || 0) > 0 || k === 0 || (s.helpers[HELPERS[k - 1].id] || 0) > 0)
            if (!visible[i]) return i === visible.indexOf(false) ? <div key={h.id} className={`${styles.helper} ${styles.hidden}`}><span className={styles.hIcon}>❔</span><div className={styles.hInfo}><b>???</b><small>Hire a {HELPERS[i - 1].name} to discover the next helper.</small></div></div> : null
            const amt = bulk === 'max' ? Math.max(1, maxAffordable(s, h.id, st)) : bulk, cost = costOf(s, h.id, amt, st), can = s.glimmer >= cost && (bulk !== 'max' || maxAffordable(s, h.id, st) > 0)
            const nextMs = MILESTONES.find(m => n < m)
            return <button key={h.id} className={`${styles.helper} ${can ? styles.can : ''}`} onClick={() => { if (buy(s, h.id, bulk)) { sfx('buy'); setFrame(f => f + 1) } }} title={h.desc}>
              <span className={styles.hIcon}>{h.icon}</span>
              <div className={styles.hInfo}><b>{h.name}</b><small>{fmt(st.per[h.id], true)}/s each{n ? ` · making ${fmt(st.per[h.id] * n, true)}/s` : ''}{nextMs ? ` · ×2 at ${nextMs}` : ''}</small></div>
              <div className={styles.hBuy}><span className={styles.owned}>{n}</span><span className={styles.cost}>{amt > 1 ? `×${amt} ` : ''}{ICON} {fmt(cost)}</span></div>
            </button>
          })}
        </div>}
        {tab === 'tech' && <TreeView game={game} s={s} onBuy={(id) => { if (buyNode(s, id)) { sfx('tech'); toast(`🔮 Learned ${TREE_BY_ID[id].name}!`, 'ach'); setFrame(f => f + 1) } }} />}
        {tab === 'trophies' && <div className={styles.panel}>
          <h3 className={styles.h3}>Boss trophies <small>(each one: +10% {CUR} forever)</small></h3>
          <div className={styles.trophies}>{BOSSES.map(b => <div key={b.id} className={s.trophies[b.id] ? styles.got : styles.notGot} style={{ '--c': b.color }}><span>{s.trophies[b.id] ? b.icon : '❔'}</span><small>{s.trophies[b.id] ? b.name : '???'}</small></div>)}</div>
          <h3 className={styles.h3}>Achievements <small>{Object.keys(s.ach).length}/{ACHIEVEMENTS.length} (each one: +2% {CUR})</small></h3>
          <div className={styles.achs}>{ACHIEVEMENTS.map(a => <div key={a.id} className={s.ach[a.id] ? styles.got : styles.notGot} title={a.desc}><span>{s.ach[a.id] ? a.icon : '🔒'}</span><b>{a.name}</b><small>{a.desc}</small></div>)}</div>
          <p className={styles.note}>In total: {ICON} {fmt(s.total)} · Clicks: {fmt(s.clicks)} · Helpers: {helperCount(s)} · Bosses beaten: {s.bossWins} · {theme.golden.name[0].toUpperCase() + theme.golden.name.slice(1)}s: {s.goldenCaught} · All bonuses: ×{st.bonus.toFixed(2)}</p>
          <p className={styles.note}>Next area: {AREAS[areaOf(s) + 1] ? `${AREAS[areaOf(s) + 1].name} at ${ICON} ${fmt(AREAS[areaOf(s) + 1].at)} in total (each area: +5%)` : 'you found them all!'}</p>
        </div>}
      </section>
    </div>

    {g && <button className={styles.golden} style={{ top: `${g.y * 100}%`, left: `${(g.dir > 0 ? gx : 1 - gx) * 100}%`, transform: `translate(-50%, ${Math.sin(gx * 25) * 20}px) scaleX(${g.dir})` }} onClick={() => { if (catchGolden(s, Date.now())) setFrame(f => f + 1) }} aria-label={theme.golden.name}>{theme.golden.icon}</button>}

    {s.boss && <div className={styles.bossWrap}>
      <div className={styles.bossCard} style={{ '--c': BOSSES[s.boss.idx].color }}>
        <h2>{s.boss.name}</h2>
        <div className={styles.timer}>⏱ {Math.max(0, (s.boss.until - now) / 1000).toFixed(1)}s</div>
        <button key={pop} className={styles.bossBtn} onClick={onBoss}>{BOSSES[s.boss.idx].icon}</button>
        <div className={styles.hp}><div style={{ width: `${Math.max(0, s.boss.hp / s.boss.max) * 100}%` }} /><span>{Math.max(0, Math.ceil(s.boss.hp))} / {s.boss.max} hits left</span></div>
        <p>CLICK CLICK CLICK! {st.bossDmg * st.double > 1 ? `(each click hits ${st.bossDmg * st.double}×)` : ''}</p>
        <button className={styles.flee} onClick={() => fleeBoss(s, Date.now())}>Run away</button>
      </div>
    </div>}

    {away && <div className={styles.bossWrap} onClick={() => setAway(null)}>
      <div className={styles.bossCard}>
        <h2>Welcome back!</h2>
        <div className={styles.awayIcon}>{HELPERS.slice(0, 3).map(h => h.icon).join('')}</div>
        <p>While you were away ({fmtTime(away.sec)}), your helpers {theme.verbPast} <b>{ICON} {fmt(away.amount)}</b> {CUR}!</p>
        {away.capped && <p className={styles.note}>(They took a nap after {st.offCapH} hours. The Critters tech can make them work longer.)</p>}
        <button className={styles.fight} onClick={() => setAway(null)}>Yay!</button>
      </div>
    </div>}

    <div className={styles.toasts}>{toasts.map(t => <div key={t.id} className={`${styles.toast} ${styles['k_' + t.kind] || ''}`}>{t.text}</div>)}</div>
  </div>
}


// ── the big tech tree: drag to look around, zoom in and out, tap a node ──
const RINGS = [95, 185, 275, 365, 455, 545, 650, 760]
function TreeView({ game, s, onBuy }) {
  const { TREE, TREE_BY_ID, nodeState, nodeCost, techCount } = game
  const box = useRef(null), drag = useRef(null)
  const [size, setSize] = useState({ w: 600, h: 500 })
  const [view, setView] = useState({ x: 0, y: 0, k: 0.9 })
  const [sel, setSel] = useState('n')
  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el)
    const wheel = (e) => { e.preventDefault(); const r = el.getBoundingClientRect(), mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2; setView(v => { const k = Math.max(0.22, Math.min(2.4, v.k * Math.exp(-e.deltaY * 0.0015))); return { k, x: mx - (mx - v.x) * k / v.k, y: my - (my - v.y) * k / v.k } }) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { ro.disconnect(); el.removeEventListener('wheel', wheel) }
  }, [])
  const zoom = (f) => setView(v => ({ k: Math.max(0.22, Math.min(2.4, v.k * f)), x: v.x * f, y: v.y * f }))
  const fit = () => setView({ x: 0, y: 0, k: Math.min(size.w, size.h) / (2 * TREE_RADIUS + 60) })
  const down = (e) => { drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false, node: e.target.closest?.('[data-node]')?.getAttribute('data-node') }; e.currentTarget.setPointerCapture?.(e.pointerId) }
  const move = (e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true; if (d.moved) setView(v => ({ ...v, x: d.vx + dx, y: d.vy + dy })) }
  const up = () => { const d = drag.current; drag.current = null; if (d && !d.moved && d.node) setSel(d.node) }
  const N = TREE_BY_ID[sel], ns = nodeState(s, N)
  const owned = techCount(s), buyable = TREE.filter(n => nodeState(s, n) === 'buyable').length
  const stateOf = Object.fromEntries(TREE.map(n => [n.id, nodeState(s, n)]))
  return <div className={styles.treePanel}>
    <div className={styles.treeTop}>
      <span>🌳 <b>{owned}</b>/{TREE.length} learned{buyable ? <> · <b className={styles.canBuy}>{buyable} ready to buy!</b></> : ''}</span>
      <span className={styles.zoomBtns}><button onClick={() => zoom(1.25)}>＋</button><button onClick={() => zoom(0.8)}>－</button><button onClick={fit}>Whole tree</button><button onClick={() => setView({ x: 0, y: 0, k: 0.9 })}>Middle</button></span>
    </div>
    <div ref={box} className={styles.treeBox} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null }}>
      <svg width={size.w} height={size.h}>
        <g transform={`translate(${size.w / 2 + view.x},${size.h / 2 + view.y}) scale(${view.k})`}>
          {RINGS.map(r => <circle key={r} r={r} className={styles.ring} />)}
          {TREE.map(n => n.parents.map(pid => { const p = TREE_BY_ID[pid], a = stateOf[n.id], b = stateOf[pid]
            const cls = a === 'owned' ? styles.edgeOwned : b === 'owned' ? styles.edgeOpen : styles.edge
            const mx = (p.x + n.x) / 2 * 0.92, my = (p.y + n.y) / 2 * 0.92
            return <path key={pid + '-' + n.id} d={`M${p.x},${p.y} Q${mx},${my} ${n.x},${n.y}`} className={cls} />
          }))}
          {TREE.map(n => { const st = stateOf[n.id], r = n.capstone ? 36 : n.fusion ? 27 : n.depth < 2 ? 26 : 20
            return <g key={n.id} data-node={n.id} transform={`translate(${n.x},${n.y})`} className={`${styles.node} ${styles['n_' + st]} ${sel === n.id ? styles.nodeSel : ''}`} style={{ '--c': n.capstone ? '#ff9ac8' : n.fusion ? '#ffe080' : n.school?.color || '#ffffff' }}>
              {st === 'buyable' && <circle r={r + 7} className={styles.pulse} />}
              <circle r={r} className={styles.nodeBg} />
              <text textAnchor="middle" dominantBaseline="central" fontSize={r * 0.95}>{n.icon}</text>
              {st === 'owned' && <text x={r * 0.7} y={-r * 0.7} fontSize={12} textAnchor="middle" dominantBaseline="central">✅</text>}
            </g>
          })}
        </g>
      </svg>
      <div className={styles.treeHint}>Drag to look around · scroll or ＋／－ to zoom · tap a node</div>
    </div>
    {N && <div className={styles.nodeCard} style={{ '--c': N.school?.color || '#ffe080' }}>
      <span className={styles.nodeIcon}>{N.icon}</span>
      <div className={styles.nodeText}>
        <b>{N.name}{N.school ? <small> · {N.school.name}</small> : N.fusion ? <small> · Fusion</small> : ''}</b>
        <span>{N.desc}</span>
        {ns === 'locked' && <em>🔒 First buy {N.parents.length > 1 ? 'ALL of these' : 'the node it grows from'}: {N.parents.map(p => TREE_BY_ID[p]).filter(p => !s.tree[p.id]).map(p => p.name).join(', ')}</em>}
        {N.parents.length === 0 || N.depth < 7 ? <small className={styles.opens}>{ns === 'owned' ? '✅ Learned!' : ''} {TREE.filter(c => c.parents.includes(N.id)).length ? `Opens: ${TREE.filter(c => c.parents.includes(N.id)).map(c => c.name).join(' & ')}` : ''}</small> : null}
      </div>
      {ns !== 'owned' && <button className={styles.buyNode} disabled={ns !== 'buyable'} onClick={() => onBuy(N.id)}>{ns === 'locked' ? '🔒' : 'Learn'}<small>{game.theme.currency.icon} {fmt(nodeCost(s, N))}</small></button>}
    </div>}
  </div>
}
