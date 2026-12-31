// ── Burrowlands: dig, build, craft and explore a big 2D world ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Burrowlands.module.css'
import { pkey } from '../../hub/profiles.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { makeWorld, pack, unpack, WW, WH, addBiomes, rng } from './gen.js'
import { checkRoom, npcDef } from './part2.js'
import * as P3 from './part3.js'
import { newGame, step, draw, useItem, interact, nearStations, give, count, take, defense, isNight, VW, VH } from './engine.js'
import { ITEMS, RECIPES, itemName, stackMax } from './items.js'
import { iconURL } from './icons.js'

const KEY = () => pkey('burrowlands')
const SKINS = ['#f8d8b8', '#f0c8a0', '#d8a878', '#b88050', '#8a5a3a', '#5a3a2a'], HAIRS = ['#5a3a1a', '#1a1a2a', '#f0d070', '#c83a2a', '#e8e8f0', '#3a8a5a', '#8a4ad8'], SHIRTS = ['#3a7ae8', '#e8503a', '#3aa84a', '#f4c82a', '#c85aff', '#ff8ab8', '#2a2a3a']
const loadSave = () => { try { return JSON.parse(localStorage.getItem(KEY())) } catch { return null } }
const coinText = (c) => { const g = Math.floor(c / 10000), s = Math.floor(c % 10000 / 100), cp = c % 100; return `${g ? g + ' gold ' : ''}${s ? s + ' silver ' : ''}${cp} copper` }

export default function Burrowlands() {
  const [save, setSave] = useState(loadSave)
  const [screen, setScreen] = useState('title')
  const [look, setLook] = useState(save?.look || { skin: SKINS[1], hair: HAIRS[0], shirt: SHIRTS[0], pants: '#5a4a3a' })
  const [name, setName] = useState('My World')
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.panel}>
          <h1 className={styles.logo}>BURROWLANDS</h1>
          <p>A huge world to dig, build and explore! Chop trees, dig down through dirt and stone, find copper, iron and gold, craft better tools and armor, build a house, and watch out when night falls.</p>
          <div className={styles.row}>
            {save && <button className={styles.big} onClick={() => { unlockAudio(); setScreen('game') }}>Continue "{save.name}"</button>}
            <button className={save ? styles.ghost : styles.big} onClick={() => setScreen('new')}>New world</button>
          </div>
          <p className={styles.small}>A / D: walk · Space: jump · S: drop through platforms · Left mouse: dig, place, attack · Right mouse: open doors and chests · E: bag and crafting · 1-0 or mouse wheel: pick an item</p>
          <p className={styles.small}>Coming next: bosses, friends who move in, the jungle and the underworld (Part 2), then magic, pets, mounts and events (Part 3).</p>
          <Link to="/" className={styles.ghost}>Back to GameHub</Link>
        </div>
      )}
      {screen === 'new' && (
        <div className={styles.panel}>
          <h2>Make your explorer</h2>
          <Avatar look={look} />
          <label className={styles.row}>World name <input value={name} maxLength={20} onChange={e => setName(e.target.value)} /></label>
          {[['Skin', SKINS, 'skin'], ['Hair', HAIRS, 'hair'], ['Shirt', SHIRTS, 'shirt']].map(([l, list, k]) => <div key={k} className={styles.pickRow}><span>{l}</span>{list.map(c => <button key={c} className={look[k] === c ? styles.on : ''} style={{ background: c }} onClick={() => setLook({ ...look, [k]: c })} />)}</div>)}
          <div className={styles.row}><button className={styles.ghost} onClick={() => setScreen('title')}>Back</button><button className={styles.big} onClick={() => { unlockAudio(); const S = { fresh: true, name: name.trim() || 'My World', look }; setSave(S); setScreen('game') }}>Make the world!</button></div>
          {save && <p className={styles.small}>(This replaces your old world, "{save.name}".)</p>}
        </div>
      )}
      {screen === 'game' && save && <Game save={save} onQuit={(S) => { setSave(S); setScreen('title') }} />}
    </div>
  )
}
function Avatar({ look }) {
  return <svg width="64" height="96" viewBox="0 0 16 26" shapeRendering="crispEdges" className={styles.avatar}><rect x="4" y="2" width="8" height="8" fill={look.skin} /><rect x="3" y="1" width="10" height="3" fill={look.hair} /><rect x="3" y="1" width="2" height="6" fill={look.hair} /><rect x="9" y="5" width="1" height="2" fill="#1a1a2a" /><rect x="4" y="10" width="8" height="9" fill={look.shirt} /><rect x="4" y="18" width="3" height="7" fill={look.pants} /><rect x="9" y="18" width="3" height="7" fill={look.pants} /><rect x="4" y="24" width="4" height="2" fill="#3a2a1a" /><rect x="9" y="24" width="4" height="2" fill="#3a2a1a" /></svg>
}

function Game({ save, onQuit }) {
  const ref = useRef(null), G = useRef(null), mouse = useRef({ x: 0, y: 0, down: false, first: false })
  const [, setTick] = useState(0), [panel, setPanel] = useState(null), [loading, setLoading] = useState(true)
  const panelRef = useRef(null); panelRef.current = panel
  const doSave = () => {
    const g = G.current; if (!g) return null
    const S = { name: save.name, look: save.look, seed: g.w.seed, tiles: pack(g.w.tiles), walls: pack(g.w.walls), surface: Array.from(g.w.surface), chests: g.w.chests, spawn0: g.w.spawn, open: [...g.open], time: g.time, coins: g.coins, inv: g.p.inv, armor: g.p.armor, hp: g.p.hp, spawn: g.p.spawn, x: g.p.x, y: g.p.y, cursor: g.cursor || null, maxHp: g.p.maxHp, mana: g.p.mana, maxMana: g.p.maxMana, equip: g.p.equip, mounted: g.p.mounted, event: g.event, goblinsBeaten: g.goblinsBeaten, nights: g.nights, npcs: g.npcs.map(n => ({ id: n.id, x: n.x, y: n.y, home: n.home, w: 12, h: 26, vx: 0, vy: 0, t: 0 })), bosses: g.bosses, biomes: g.w.biomes || 0, jungle: g.w.jungle }
    try { localStorage.setItem(KEY(), JSON.stringify(S)) } catch { /* too big or private mode */ }
    return S
  }
  useEffect(() => {
    // make or load the world (a new world takes a moment)
    const tm = setTimeout(() => {
      let world
      if (save.fresh) world = makeWorld()
      else { world = { seed: save.seed, tiles: unpack(save.tiles, WW * WH), walls: unpack(save.walls, WW * WH), surface: Int16Array.from(save.surface), chests: save.chests || {}, spawn: save.spawn0, jungle: save.jungle, biomes: save.biomes }; if (!world.biomes) addBiomes(world, rng(save.seed + 7)) } // (worlds from before Part 2 get the jungle and the underworld added)
      const g = newGame(world, save.fresh ? null : save); g.look = save.look
      if (!save.fresh && save.x) { g.p.x = save.x; g.p.y = save.y }
      if (save.cursor) give(g, save.cursor.id, save.cursor.n)
      G.current = g; window.__burrow = g; window.__burrowEngine = { useItem, meteor: P3.meteor }; setLoading(false)
      if (save.fresh) { delete save.fresh; doSave() }
    }, 30)
    return () => clearTimeout(tm)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (loading) return
    const cv = ref.current, g2 = cv.getContext('2d'); g2.imageSmoothingEnabled = false
    const keys = {}
    const kd = (e) => {
      keys[e.code] = true
      if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'KeyI') { e.preventDefault(); setPanel(p => (p ? null : { kind: 'bag' })) }
      const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8, Digit0: 9 }[e.code]
      if (n !== undefined) { G.current.p.sel = n; setTick(x => x + 1) }
      if (e.code === 'Space') e.preventDefault()
      if (e.code === 'KeyR') { const p2 = G.current.p; if (p2.equip?.mount) { p2.mounted = !p2.mounted; G.current.msgs.push({ text: p2.mounted ? 'Giddy up!' : 'You got off.', t: 2 }) } }
    }
    const ku = (e) => { keys[e.code] = false }
    const toGame = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * VW, y: (e.clientY - r.top) / r.height * VH } }
    const md = (e) => { if (panelRef.current) return; const m = toGame(e); Object.assign(mouse.current, m); if (e.button === 2) { const g = G.current, cam = g.cam || { cx: 0, cy: 0 }; const r2 = interact(g, m.x + cam.cx, m.y + cam.cy); if (r2?.chest) setPanel({ kind: 'chest', key: r2.chest }); if (r2?.npc) { const D = npcDef(r2.npc); setPanel({ kind: 'npc', id: r2.npc, line: D.lines[Math.floor(Math.random() * D.lines.length)] }) } sfx('click') } else { mouse.current.down = true; mouse.current.first = true } }
    const mm = (e) => Object.assign(mouse.current, toGame(e))
    const mu = () => { mouse.current.down = false }
    const wh = (e) => { const p = G.current.p; p.sel = (p.sel + (e.deltaY > 0 ? 1 : 9)) % 10; setTick(x => x + 1) }
    const cm = (e) => e.preventDefault()
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousedown', md); window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); cv.addEventListener('wheel', wh, { passive: true }); cv.addEventListener('contextmenu', cm)
    let raf, last = performance.now(), hud = 0, auto = 60, wasNight = isNight(G.current.time)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const g = G.current, open = !!panelRef.current, m = mouse.current
      const input = open ? {} : { left: keys.KeyA || keys.ArrowLeft, right: keys.KeyD || keys.ArrowRight, jump: keys.Space || keys.KeyW || keys.ArrowUp, down: keys.KeyS || keys.ArrowDown, use: m.down }
      step(g, dt, input)
      const cam = g.cam || { cx: 0, cy: 0 }
      if (!open && m.down) { useItem(g, m.x + cam.cx, m.y + cam.cy, dt, m.first); m.first = false }
      g.cam = draw(g2, g, open ? null : m)
      const n2 = isNight(g.time); if (n2 !== wasNight) { wasNight = n2; g.msgs.push({ text: n2 ? 'Night is falling... monsters are coming out!' : 'The sun is rising.', t: 3 }) }
      hud -= dt; if (hud <= 0) { hud = 0.2; setTick(x => x + 1) }
      auto -= dt; if (auto <= 0) { auto = 60; doSave() }
    }
    raf = requestAnimationFrame(loop)
    const bu = () => doSave(); window.addEventListener('beforeunload', bu)
    return () => { cancelAnimationFrame(raf); doSave(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); cv.removeEventListener('mousedown', md); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); cv.removeEventListener('wheel', wh); cv.removeEventListener('contextmenu', cm); window.removeEventListener('beforeunload', bu) }
  }, [loading]) // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <div className={styles.panel}><h2>Making your world...</h2><p>Growing trees, digging caves, hiding treasure...</p></div>
  const g = G.current, p = g.p
  // ── the bag: click a slot to pick up a stack, click another to put it down (or swap) ──
  const clickSlot = (arr, k, armorSlot) => {
    const cur = g.cursor || null, s = arr[k]
    if (armorSlot && cur && ITEMS[cur.id]?.armor !== armorSlot) return
    if (cur && s && cur.id === s.id && s.n < stackMax(s.id)) { const t2 = Math.min(cur.n, stackMax(s.id) - s.n); s.n += t2; cur.n -= t2; g.cursor = cur.n ? cur : null }
    else { arr[k] = cur; g.cursor = s || null }
    sfx('tick'); setTick(x => x + 1)
  }
  const slot = (arr, k, extra = {}) => { const s = arr[k]; return <button key={k} className={`${styles.slot} ${extra.sel ? styles.sel : ''}`} onClick={() => clickSlot(arr, k, extra.armor)} title={s ? itemName(s.id) : extra.label || ''}>{s ? <><img src={iconURL(s.id)} alt="" />{s.n > 1 && <b>{s.n}</b>}</> : extra.label && <i>{extra.label}</i>}{extra.num !== undefined && <u>{extra.num}</u>}</button> }
  const stations = nearStations(g)
  const craftable = RECIPES.filter(r => !r.at || stations.has(r.at))
  const canMake = (r) => Object.entries(r.ins).every(([id, n]) => count(g, id) >= n)
  const craft = (r) => { if (!canMake(r)) return; for (const [id, n] of Object.entries(r.ins)) take(g, id, n); const left = give(g, r.out, r.n || 1); if (left) g.drops.push({ x: p.x, y: p.y - 20, vx: 0, vy: -50, id: r.out, n: left, t: 0 }); sfx('win'); setTick(x => x + 1) }
  const armorArr = [p.armor.head, p.armor.body, p.armor.legs]
  const setArmor = (k) => { const keys = ['head', 'body', 'legs']; const arr = armorArr.map(id => (id ? { id, n: 1 } : null)); clickSlot(arr, k, keys[k]); p.armor[keys[k]] = arr[k]?.id || null }
  const chestArr = panel?.kind === 'chest' ? (() => { const c = g.w.chests[panel.key] || (g.w.chests[panel.key] = []); while (c.length < 20) c.push(null); return c })() : null
  const hearts = Math.ceil(p.maxHp / 20)
  const it = p.inv[p.sel]
  return (
    <div className={styles.gameWrap}>
      <canvas ref={ref} width={VW} height={VH} className={styles.canvas} />
      <div className={styles.hearts}>{Array.from({ length: hearts }, (_, k) => { const f = Math.max(0, Math.min(1, (p.hp - k * 20) / 20)); return <span key={k} className={styles.heart}><span style={{ width: `${f * 100}%` }} /></span> })}<small>{Math.ceil(p.hp)}/{p.maxHp} · armor {defense(g)}</small></div>
      <div className={styles.mana}>{Array.from({ length: Math.ceil(p.maxMana / 20) }, (_, k) => { const f = Math.max(0, Math.min(1, (p.mana - k * 20) / 20)); return <span key={k} style={{ opacity: 0.35 + f * 0.65, transform: `scale(${0.7 + f * 0.3})` }} /> })}</div>
      {g.event?.kind === 'goblins' && <div className={styles.bossBar}><b>The Goblin Army: {g.event.total - g.event.left} / {g.event.total} beaten</b><div><span style={{ width: `${(g.event.total - g.event.left) / g.event.total * 100}%`, background: 'linear-gradient(#8ac85a, #4a8a2a)' }} /></div></div>}
      {g.event?.kind === 'blood' && <div className={styles.blood}>BLOOD MOON</div>}
      <div className={styles.time}>{(() => { const h = Math.floor(g.time), mm = Math.floor((g.time % 1) * 6) * 10; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` })()}<small>{coinText(g.coins)}</small></div>
      <div className={styles.hotbar}>{p.inv.slice(0, 10).map((s, k) => slot(p.inv, k, { sel: p.sel === k, num: (k + 1) % 10 }))}</div>
      <div className={styles.helper}>{it ? itemName(it.id) : ''}</div>
      <div className={styles.msgs}>{g.msgs.map((m2, k) => <p key={k}>{m2.text}</p>)}</div>
      {g.boss && <div className={styles.bossBar}><b>{g.boss.name}</b><div><span style={{ width: `${Math.max(0, g.boss.hp / g.boss.max) * 100}%` }} /></div></div>}
      {panel?.kind === 'npc' && (() => { const D = npcDef(panel.id); return (
        <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) setPanel(null) }}><div className={styles.panel}>
          <h3>{D.name}</h3><p>"{panel.line}"</p>
          {D.shop && <div className={styles.shop}>{D.shop.map(([id, price]) => <button key={id} className={styles.recipe} disabled={g.coins < price} onClick={() => { if (g.coins < price) return; g.coins -= price; const left = give(g, id, 1); if (left) g.drops.push({ x: p.x, y: p.y - 20, vx: 0, vy: -50, id, n: left, t: 0 }); sfx('win'); setTick(x => x + 1) }}><img src={iconURL(id)} alt="" /><span><b>{itemName(id)}</b><small>{coinText(price)}</small></span></button>)}</div>}
          {D.heal && <button className={styles.big} onClick={() => { const cost = Math.ceil((p.maxHp - p.hp) * 4); if (p.hp >= p.maxHp) { setPanel({ ...panel, line: 'You look perfectly healthy to me!' }); return } if (g.coins < cost) { setPanel({ ...panel, line: `That will cost ${coinText(cost)}. Come back with more coins!` }); return } g.coins -= cost; p.hp = p.maxHp; sfx('win'); setPanel({ ...panel, line: 'All better!' }) }}>Heal me ({coinText(Math.ceil((p.maxHp - p.hp) * 4))})</button>}
          {panel.id === 'pip' && <button className={styles.ghost} onClick={() => setPanel({ ...panel, line: D.lines[Math.floor(Math.random() * D.lines.length)] })}>Another tip</button>}
          <div className={styles.row}><button className={styles.big} onClick={() => setPanel(null)}>Bye!</button></div>
        </div></div>) })()}
      {p.dead > 0 && <div className={styles.dead}>You were knocked out!<small>Coming back in {Math.ceil(p.dead)}...</small></div>}
      {panel && panel.kind !== 'npc' && (
        <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) setPanel(null) }}>
          <div className={styles.bagPanel}>
            <div className={styles.bagCol}>
              <h3>Bag</h3>
              <div className={styles.bag}>{p.inv.map((s, k) => slot(p.inv, k, { sel: p.sel === k }))}</div>
              <div className={styles.armorRow}><span>Armor:</span>{['Head', 'Body', 'Legs'].map((l, k) => <button key={l} className={styles.slot} onClick={() => { setArmor(k); setTick(x => x + 1) }} title={armorArr[k] ? itemName(armorArr[k]) : l}>{armorArr[k] ? <img src={iconURL(armorArr[k])} alt="" /> : <i>{l}</i>}</button>)}</div>
              <button className={styles.ghost} onClick={() => { const r = checkRoom(g, Math.floor(p.x / 16), Math.floor((p.y - 8) / 16)); setPanel({ ...panel, room: r.good ? 'This room is perfect! Someone can move in here.' : `Not a home yet. It still needs: ${r.missing.join(', ')}.` }) }}>Is this room good for a friend?</button>
              {panel.room && <p className={styles.small}>{panel.room}</p>}
              <p className={styles.small}>Gear (use an item to put it on or take it off): pet: {p.equip?.pet ? itemName(p.equip.pet) : 'none'} · mount: {p.equip?.mount ? `${itemName(p.equip.mount)}${p.mounted ? ' (riding, R to get off)' : ' (R to ride)'}` : 'none'} · accessories: {[p.equip?.acc1, p.equip?.acc2].filter(Boolean).map(itemName).join(', ') || 'none'} · mana {Math.floor(p.mana)}/{p.maxMana}</p>
              {g.cursor && <p className={styles.small}>Holding: {itemName(g.cursor.id)} x{g.cursor.n}. Click a slot to put it down.</p>}
            </div>
            {panel.kind === 'chest' ? (
              <div className={styles.bagCol}><h3>Chest</h3><div className={styles.chest}>{chestArr.map((s, k) => slot(chestArr, k))}</div></div>
            ) : (
              <div className={styles.bagCol}>
                <h3>Crafting {stations.size ? `(near: ${[...stations].join(', ')})` : '(stand near a workbench for more!)'}</h3>
                <div className={styles.recipes}>{craftable.map((r, k) => { const ok = canMake(r); return (
                  <button key={k} className={ok ? styles.recipe : `${styles.recipe} ${styles.cant}`} onClick={() => craft(r)}>
                    <img src={iconURL(r.out)} alt="" /><span><b>{itemName(r.out)}{r.n > 1 ? ` x${r.n}` : ''}</b><small>{Object.entries(r.ins).map(([id, n]) => `${n} ${itemName(id)} (${count(g, id)})`).join(', ')}</small></span>
                  </button>) })}</div>
              </div>
            )}
          </div>
          <div className={styles.row}><button className={styles.big} onClick={() => setPanel(null)}>Close (E)</button><button className={styles.ghost} onClick={() => { const S = doSave(); earn('burrowlands:play', 2); onQuit(S) }}>Save and quit</button></div>
        </div>
      )}
    </div>
  )
}
