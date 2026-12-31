// ── Sketchbook Showdown ──
// A run-and-gun boss-fight game drawn in ink and watercolor on notebook paper.
// Pick a living-object hero (1 or 2 players), walk the world map, beat the
// bosses, run the run-and-gun level for coins and spend them in the shop.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './SketchbookShowdown.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { HEROES, SHOTS, CHARMS, SUPERS, heroById, drawHero } from './heroes.js'
import { BOSSES, bossById } from './bosses.js'
import { MORE_NODES, MORE_TIPS, drawMini } from './bosses2.js'
import { buildTerrain, drawLive, drawPad } from './mapart.js'
import { COUNT_TIP, COUNT_BACKDROP, drawCount, drawCounter } from './bosses3.js'
import { RUN_LEVELS } from './levels.js'
import { createFight, W, H } from './engine.js'
import { paper, blob, poly, ink, dot, words, setBoil, washBand, burst } from './art.js'

const KEY = 'sketchbook-showdown-v1'
const blank = () => ({ beaten: {}, coinsGot: {}, coins: 0, shots: ['spark'], charms: [], equip: { shots: ['spark', 'spark'], charm: null }, storySeen: false, secrets: {}, opened: {}, quests: {}, ended: false })
function load() {
  let s; try { s = { ...blank(), ...JSON.parse(localStorage.getItem(pkey(KEY)) || '{}') } } catch { s = blank() }
  if (UNLOCK_ALL) { s.coins = Math.max(s.coins, 99) }
  return s
}
const store = (s) => { try { localStorage.setItem(pkey(KEY), JSON.stringify(s)) } catch { /* no storage */ } }
const SOUND = { click: 'click', boom: 'boom', win: 'win', tick: 'tick', secret: 'secret', heart: 'heart' }

// the world map: where everything is
const NODES = [
  { id: 'shop', kind: 'shop', name: 'The Sharpener Shop', x: 170, y: 330 },
  { id: 'woods', kind: 'run', name: 'Doodle Woods (run and gun)', x: 330, y: 190 },
  { id: 'cake', kind: 'boss', name: 'The Grumpy Cake', x: 470, y: 380 },
  { id: 'crow', kind: 'boss', name: 'Tick-Tock the Clockwork Crow', x: 620, y: 170 },
  { id: 'cloud', kind: 'boss', name: 'Grumbles the Thundercloud', x: 760, y: 330 },
  { id: 'ship', kind: 'boss', name: "Captain Bonesail's Ghost Ship", x: 860, y: 160 },
  // the second island, across the bridge
  { id: 'kitchen', kind: 'run', name: 'Countertop Chase (run and gun)', x: 1120, y: 360 },
  { id: 'coach', kind: 'boss', name: 'Coach Whistlebottom', x: 1250, y: 180 },
  { id: 'chef', kind: 'boss', name: 'Chef Gustavo', x: 1380, y: 400 },
  { id: 'pickle', kind: 'boss', name: 'King Pickle', x: 1500, y: 200 },
  { id: 'gumball', kind: 'boss', name: 'The Gumball 9000', x: 1620, y: 390 },
  { id: 'clouds', kind: 'run', name: 'Cloudtop Dash (run and gun)', x: 1720, y: 170 },
  { id: 'sun', kind: 'boss', name: 'The Angry Sun', x: 1800, y: 330 },
  { id: 'dog', kind: 'boss', name: 'Tri-Pup the Three-Headed Dog', x: 1860, y: 470 },
  { id: 'shredder', kind: 'boss', fly: true, name: 'Shredda the Paper Shredder (flying)', x: 600, y: 460 },
  { id: 'kite', kind: 'boss', fly: true, name: 'Big Kite Kev (flying)', x: 1260, y: 470 },
  // the third island (Toybox Island): 13 more bosses
  ...MORE_NODES.map(([id, x, y, fly]) => ({ id, kind: 'boss', mini: true, fly: !!fly, name: bossById(id).name + (fly ? ' (flying)' : ''), x, y })),
  // the dark island at the end of the map: the Doodler's Shadow
  { id: 'baron', kind: 'boss', mini: true, name: "Count Checkers (the Shadow's right-hand man)", x: 3150, y: 350 },
  { id: 'shadow', kind: 'boss', final: true, name: "The Doodler's Shadow (FINAL BOSS)", x: 3225, y: 250 },
  // secret chests (they appear after the right character tells you about them)
  { id: 'chest1', kind: 'chest', secret: 'chest1', name: 'A secret chest!', x: 175, y: 215 },
  { id: 'chest2', kind: 'chest', secret: 'chest2', name: 'The Margin Vault!', x: 1700, y: 485 },
]
const MAP_W = 3420
// the roads on each island, joining its places in order and ending at the bridges
let TERRAIN = null
function mapRoads() {
  const isle = (q) => (q.x < 950 ? 0 : q.x < 1990 ? 1 : q.x < 2960 ? 2 : 3)
  const R = { 0: [], 1: [[1055, 300]], 2: [[2070, 300]], 3: [[3060, 300]] }
  for (const nd of NODES) if (!nd.secret && !nd.fly && nd.kind !== 'chest') R[isle(nd)].push([nd.x, nd.y])
  R[0].push([915, 300]); R[1].push([1930, 300]); R[2].push([2920, 300])
  return R
}
const FINAL_NEEDS = 8 // bosses to beat before the gate to the dark island opens
// the gate opens after 8 bosses (always open on localhost, where everything is unlocked)
const finalOpen = (S) => UNLOCK_ALL || Object.keys(S.beaten).filter(k => k !== 'shadow').length >= FINAL_NEEDS
// the characters who live on the map
export const FOLKS = [
  { id: 'pip', name: 'Pip the Paperclip', x: 270, y: 440, color: '#c8c8d0', lines: ['Why did the paperclip go to school? To get attached to its friends!', 'Psst! There\'s a SECRET chest hidden up in the top left corner of this island. Go look!'], secret: 'chest1' },
  { id: 'ruler', name: 'Ms. Ruler', x: 720, y: 470, color: '#ffd23a', tips: ['cake', 'crow', 'cloud', 'ship', 'shredder'], lines: ['Measure twice, shoot once!'] },
  { id: 'sharp', name: 'Sir Sharpener', x: 240, y: 260, color: '#5ab8ff', lines: ['A sharp hero needs sharp shots. Visit my shop!'], quest: { id: 'woods5', text: 'Find all 5 gold coins in Doodle Woods and I\'ll give you 3 more!', done: (S) => (S.coinsGot.woods || []).length >= 5, reward: 3 } },
  { id: 'crayon', name: 'Crayon Kid', x: 1180, y: 250, color: '#ff6ab0', lines: ['What do you call a sad crayon? BLUE!', 'Why did the crayon get in trouble? It kept drawing on the walls!', 'I can\'t stop coloring outside the lines. It\'s more fun out here!'] },
  { id: 'marker', name: 'Mr. Marker', x: 1560, y: 300, color: '#3aa84a', tips: ['coach', 'chef', 'pickle', 'gumball', 'sun', 'dog', 'kite'], lines: ['I never come off. I\'m PERMANENT.'], quest: { id: 'expert3', text: 'Beat 3 bosses on Expert and I\'ll give you 5 coins!', done: (S) => Object.keys(S.expert || {}).length >= 3, reward: 5 } },
  { id: 'notebook', name: 'Old Notebook', x: 1880, y: 240, color: '#e8d0a0', lines: ['I was the Doodler\'s very first sketchbook. The Doodler was kind... but his shadow peeled off the page one night.', 'The Shadow draws a new boss every time he gets angry. Beat them and take back their pages!', 'There\'s a vault down by the bottom of this island. Nobody remembers it but me.'], secret: 'chest2', quest: { id: 'beat6', text: 'Beat 6 bosses and I\'ll give you 4 coins!', done: (S) => Object.keys(S.beaten).filter(k => k !== 'shadow').length >= 6, reward: 4 } },
  { id: 'gus', name: 'Glue Stick Gus', x: 2110, y: 240, color: '#8a5aff', tips: MORE_NODES.map(n => n[0]), lines: ['Welcome to Toybox Island! Everything here sticks together. Mostly because of me.', 'Why did the glue stick get an A? It really stuck to its homework!'] },
  { id: 'tack', name: 'Tack the Gatekeeper', x: 2900, y: 230, color: '#e8504a', lines: [`The Doodler's Shadow is past this gate. Beat ${FINAL_NEEDS} bosses and I'll open it.`, 'Watch out for Count Checkers over there. He is the Shadow\'s right-hand man, and he LOVES games. Nobody knows what he will make you fight!'] },
]
const TIPS = {
  ...MORE_TIPS,
  baron: COUNT_TIP,
  cake: 'The Grumpy Cake hops toward you. Dash under it, and jump the frosting waves!', crow: 'When the screen flashes red across the middle, the crow is about to swoop. Jump or get low!', cloud: 'Stand on the cloud platforms to get away from the floor. Watch for the red columns: lightning!', ship: 'Shoot the ghost pirates before they reach you, and run from the anchor warnings.', shredder: 'Hold dash to shrink your plane. Small planes are much harder to hit!',
  coach: 'Jump over the low whistle blasts and duck under the high ones.', chef: 'The meatballs bounce. Shoot them, or jump right after they land.', pickle: 'His lid comes back like a boomerang! Don\'t stand where it turns around.', gumball: 'The laser is coming when a red stripe flashes. Jump or duck out of its way.', sun: 'The sunbeams fall where you stand. Keep moving!', dog: 'When the dog charges, jump on a platform... or jump REALLY high.', kite: 'The mini kites chase you up and down. Shoot them!',
}

export default function SketchbookShowdown() {
  const [S, setS] = useState(load)
  const [screen, setScreen] = useState('title')
  const [heroes, setHeroes] = useState(['bulb'])
  const [fight, setFight] = useState(null) // { mode, bossId | levelId }
  const [after, setAfter] = useState(null)
  const save = (fn) => setS(old => { const n = { ...old }; fn(n); store(n); return n })
  // for testing: window.__sketchGo('cake') jumps straight into a fight
  useEffect(() => { window.__sketchGo = (id, two) => { setHeroes(two ? ['bulb', 'scribs'] : ['bulb']); setFight(RUN_LEVELS.some(l => l.id === id) ? { mode: 'run', levelId: id, n: Math.random() } : { mode: 'boss', bossId: id, n: Math.random() }); setScreen('fight') } }, [])
  return (
    <div className={styles.page}>
      {screen === 'title' && <Title onPlay={(n) => { unlockAudio(); sfx('click'); setHeroes(n === 2 ? ['bulb', 'scribs'] : ['bulb']); setScreen('pick') }} S={S} />}
      {screen === 'story' && <Story pages={STORY} onDone={() => { save(n => { n.storySeen = true }); setScreen('map') }} />}
      {screen === 'ending' && <Story pages={ENDING} onDone={() => setScreen('map')} />}
      {screen === 'pick' && <Pick heroes={heroes} setHeroes={setHeroes} onGo={() => setScreen(S.storySeen ? 'map' : 'story')} onBack={() => setScreen('title')} />}
      {screen === 'map' && <WorldMap S={S} save={save} heroes={heroes} onEnter={(node) => {
        if (node.kind === 'shop') setScreen('shop')
        else if (node.kind === 'chest') { if (!S.opened[node.id]) { sfx('secret'); save(n => { n.opened = { ...n.opened, [node.id]: true }; n.coins += 5; if (node.id === 'chest2' && !n.shots.includes('golden')) n.shots = [...n.shots, 'golden'] }) } }
        else if (node.final && (!finalOpen(S) || (!UNLOCK_ALL && !S.beaten.baron))) { sfx('boom') }
        else if (node.kind === 'run') { setFight({ mode: 'run', levelId: node.id }); setScreen('fight') }
        else if (node.id === 'baron' && heroes.includes('dice')) setScreen('pass')
        else setScreen('choose:' + node.id)
      }} onBack={() => setScreen('title')} />}
      {screen.startsWith('choose:') && <Choose id={screen.slice(7)} S={S} onBack={() => setScreen('map')} onGo={(expert) => { setFight({ mode: 'boss', bossId: screen.slice(7), expert }); setScreen('fight') }} />}
      {screen === 'pass' && <CountPass S={S} heroes={heroes} onPass={() => { sfx('secret'); save(n => { n.beaten = { ...n.beaten, baron: n.beaten.baron || 'A' }; if (!n.shots.includes('luckydice')) n.shots = [...n.shots, 'luckydice'] }); setScreen('map') }} onFight={() => setScreen('choose:baron')} />}
      {screen === 'shop' && <Shop S={S} save={save} players={heroes.length} onBack={() => setScreen('map')} />}
      {screen === 'fight' && fight && <Fight key={JSON.stringify(fight)} fight={fight} heroes={heroes} S={S} onQuit={() => setScreen('map')} onEnd={(r) => {
        if (r.won) save(n => {
          if (fight.mode === 'boss' && fight.expert) n.expert = { ...(n.expert || {}), [fight.bossId]: r.grade }
          if (fight.mode === 'boss') { const first = !n.beaten[fight.bossId]; const g = r.grade; if (first || rank(g) > rank(n.beaten[fight.bossId])) n.beaten = { ...n.beaten, [fight.bossId]: g }; if (first) { n.coins += 2; earn(`sketchbook:${fight.bossId}`, 15) } }
          else { const got = new Set(n.coinsGot[fight.levelId] || []); const before = got.size; for (let k = 0; k < r.coins; k++) got.add(k); n.coinsGot = { ...n.coinsGot, [fight.levelId]: [...got] }; n.coins += got.size - before }
        })
        setAfter({ ...r, fight }); setScreen(r.won && fight.bossId === 'shadow' && !S.ended ? 'ending' : 'after')
        if (r.won && fight.bossId === 'shadow') save(n => { n.ended = true })
      }} />}
      {screen === 'after' && after && <After r={after} onMap={() => setScreen('map')} onAgain={() => setScreen('fight')} />}
    </div>
  )
}
const rank = (g) => ['D', 'C', 'B', 'A', 'A+'].indexOf(g)

function Title({ onPlay, S }) {
  const done = Object.keys(S.beaten).length
  return (
    <div className={styles.title}>
      <div className={styles.titleCard}>
        <h1>Sketchbook<br />Showdown</h1>
        <p>Ink-and-watercolor boss fights! Run, jump, shoot, dash, and BOP the pink things to charge your super.</p>
        <div className={styles.row}>
          <button className={styles.big} onClick={() => onPlay(1)}>1 player</button>
          <button className={styles.big} onClick={() => onPlay(2)}>2 players</button>
        </div>
        <p className={styles.small}>{done} of {BOSSES.length} bosses beaten · {S.coins} coins</p>
        <Link to="/" className={styles.back}>Back to GameHub</Link>
      </div>
    </div>
  )
}

// a small canvas that draws one hero (for the pick screen)
function HeroCard({ id, size = 120 }) {
  const ref = useRef(null)
  useEffect(() => {
    let raf, t = 0
    const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; setBoil(t); const g = ref.current?.getContext('2d'); if (!g) return; g.clearRect(0, 0, size, size * 1.3); g.save(); g.scale(size / 120, size / 120); drawHero(g, id, { x: 60, y: 145, face: 1, t, aim: [1, 0] }); g.restore() }
    loop(); return () => cancelAnimationFrame(raf)
  }, [id, size])
  return <canvas ref={ref} width={size} height={size * 1.3} className={styles.heroCanvas} />
}
function Pick({ heroes, setHeroes, onGo, onBack }) {
  return (
    <div className={styles.panel}>
      <h2>Pick your hero{heroes.length > 1 ? 'es' : ''}</h2>
      <div className={styles.pickCols}>
        {heroes.map((h, k) => (
          <div key={k} className={styles.pickCol}>
            <h3>Player {k + 1}</h3>
            <div className={styles.heroGrid}>{HEROES.map(H => <button key={H.id} className={`${styles.heroBtn} ${h === H.id ? styles.on : ''}`} onClick={() => { sfx('click'); setHeroes(hs => hs.map((x, j) => (j === k ? H.id : x))) }}><HeroCard id={H.id} size={90} /><b>{H.name}</b><small>{H.desc}</small><small className={styles.super}>Super: {SUPERS[H.id].name}</small></button>)}</div>
          </div>
        ))}
      </div>
      <div className={styles.keys}>
        <div><b>{heroes.length > 1 ? 'Player 1' : 'Controls'}</b> A D move · W aim up · S duck · Space jump (again in the air: double jump, or BOP something pink) · J shoot · Shift dash · hold C to stand still and aim · E super{heroes.length === 1 ? ' (arrow keys and . / , \' work too)' : ''}</div>
        {heroes.length > 1 && <div><b>Player 2</b> arrows move and aim · . jump · / shoot · , dash · ; stand and aim · ' super</div>}
      </div>
      <div className={styles.row}><button className={styles.ghost} onClick={onBack}>Back</button><button className={styles.big} onClick={() => { sfx('win'); onGo() }}>To the map!</button></div>
    </div>
  )
}

// ── the world map: walk around, step on a place and press Space ──
const mapPos = { x: 200, y: 400, face: 1 } // where you were on the map (kept between visits)
const shownNodes = (S) => NODES.filter(nd => !nd.secret || UNLOCK_ALL || S.secrets?.[nd.secret])
function WorldMap({ S, save, heroes, onEnter, onBack }) {
  const ref = useRef(null), [near, setNear] = useState(null), [talk, setTalk] = useState(null)
  const nearRef = useRef(null); nearRef.current = near
  const talkRef = useRef(null); talkRef.current = talk
  const SRef = useRef(S); SRef.current = S
  const open = finalOpen(S)
  useEffect(() => {
    const g = ref.current.getContext('2d'), keys = {}
    const pos = mapPos; window.__sketchMap = pos
    let raf, last = performance.now(), t = 0, cam = Math.max(0, Math.min(MAP_W - W, pos.x - W / 2))
    const press = () => {
      const n = nearRef.current
      if (talkRef.current) { const T = talkRef.current; if (T.i + 1 < T.lines.length) setTalk({ ...T, i: T.i + 1 }); else setTalk(null); sfx('tick'); return }
      if (!n) return
      sfx('click')
      if (n.folk) { const F = n.folk, lines = folkLines(F, SRef.current, save); setTalk({ name: F.name, lines, i: 0 }); if (F.secret && !SRef.current.secrets?.[F.secret]) save(s2 => { s2.secrets = { ...s2.secrets, [F.secret]: true } }) }
      else onEnter(n)
    }
    const kd = (e) => { keys[e.code] = true; if (['Space', 'Enter', 'KeyE'].includes(e.code)) press(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault() }, ku = (e) => { keys[e.code] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; setBoil(t)
      const S2 = SRef.current, gateOpen = finalOpen(S2)
      const dx = talkRef.current ? 0 : (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = talkRef.current ? 0 : (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)
      pos.x = Math.max(110, Math.min(MAP_W - 60, pos.x + dx * 240 * dt)); pos.y = Math.max(120, Math.min(490, pos.y + dy * 240 * dt)); if (dx) pos.face = dx
      // keep out of the sea: between the islands there are only bridges (and the last one has a gate)
      if (pos.x > 930 && pos.x < 1040 && Math.abs(pos.y - 300) > 26) pos.y += (300 - pos.y) * Math.min(1, dt * 8)
      if (pos.x > 1960 && pos.x < 2080 && Math.abs(pos.y - 300) > 26) pos.y += (300 - pos.y) * Math.min(1, dt * 8)
      if (pos.x > 2900 && pos.x < 3060 && Math.abs(pos.y - 300) > 26) pos.y += (300 - pos.y) * Math.min(1, dt * 8)
      if (!gateOpen && pos.x > 2960) pos.x = 2960
      cam += ((Math.max(0, Math.min(MAP_W - W, pos.x - W / 2))) - cam) * Math.min(1, dt * 5)
      const places = [...shownNodes(S2), ...FOLKS.map(F => ({ id: 'folk:' + F.id, x: F.x, y: F.y, folk: F, name: F.name }))]
      const n = places.find(nd => Math.hypot(nd.x - pos.x, nd.y - pos.y) < 46) || null
      if (n?.id !== nearRef.current?.id) setNear(n)
      // draw
      if (!TERRAIN) TERRAIN = buildTerrain(MAP_W, H, [...NODES, ...FOLKS], mapRoads())
      setBoil(t)
      g.drawImage(TERRAIN, cam, 0, W, H, 0, 0, W, H)
      g.save(); g.translate(-cam, 0)
      drawLive(g, t, cam, W)
      if (!gateOpen) { for (let k = -1; k <= 1; k++) ink(g, [[3000 + k * 4, 270], [3000 + k * 4, 330]], 6, '#5a5a6a'); poly(g, 3000, 300, [[-14, -14], [14, -14], [14, 14], [-14, 14]], '#ffd23a', { seed: 705 }) }
      for (const nd of shownNodes(S2)) if (nd.kind !== 'chest') drawPad(g, nd)
      for (const nd of shownNodes(S2)) drawNode(g, nd, S2, t)
      for (const F of FOLKS) drawFolk(g, F, t, S2)
      drawHero(g, heroes[0], { x: pos.x, y: pos.y + 20, face: pos.face, run: dx || dy ? 1 : 0, t, aim: [1, 0] })
      if (heroes[1]) drawHero(g, heroes[1], { x: pos.x - 34 * pos.face, y: pos.y + 26, face: pos.face, run: dx || dy ? 1 : 0, t: t + 0.4, aim: [1, 0] })
      g.restore()
      words(g, 'Walk with WASD or the arrows. Press Space at a place, or to talk.', W / 2, 525, 20)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const beaten = Object.keys(S.beaten).length
  const nearText = !near ? null : near.folk ? `${near.name}: press Space to talk` : near.kind === 'chest' ? (S.opened[near.id] ? 'An empty chest' : `${near.name} Press Space to open it`) : near.final && !open ? `${near.name}: beat ${FINAL_NEEDS} bosses first!` : near.final && !UNLOCK_ALL && !S.beaten.baron ? `${near.name}: beat Count Checkers first!` : `${near.name}${near.kind === 'boss' && S.beaten[near.id] ? ` (best grade ${S.beaten[near.id]})` : ''}: press Space`
  return (
    <div className={styles.fightWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} />
      <div className={styles.mapBar}>
        <span>{S.coins} coins · {beaten}/{BOSSES.length} bosses beaten</span>
        {nearText && <span className={styles.near}>{nearText}</span>}
        <button className={styles.ghost} onClick={onBack}>Menu</button>
      </div>
      {talk && <div className={styles.talk}><b>{talk.name}</b><p>{talk.lines[talk.i]}</p><small>Space: {talk.i + 1 < talk.lines.length ? 'next' : 'bye!'}</small></div>}
    </div>
  )
}
// what a map character says right now (quests pay out when you come back with them done)
function folkLines(F, S, save) {
  const out = [...F.lines]
  if (F.tips) { const left = F.tips.filter(id => !S.beaten[id]); const id = left[Math.floor(Math.random() * left.length)] || F.tips[0]; out.unshift(`Tip for ${bossById(id).name}: ${TIPS[id]}`) }
  if (F.quest) {
    const Q = F.quest
    if (S.quests?.[Q.id]) out.push('Thanks again for doing my job!')
    else if (Q.done(S)) { out.push(`You did it! Here are ${Q.reward} coins!`); save(n => { n.quests = { ...n.quests, [Q.id]: true }; n.coins += Q.reward }); sfx('win') }
    else out.push(Q.text)
  }
  return out
}
function drawFolk(g, F, t, S) {
  const { x, y } = F, bob = Math.sin(t * 3 + x) * 2
  blob(g, x, y + 22, 22, 7, 'rgba(0,0,0,0.15)', { seed: 790, line: 0, wash: false })
  if (F.id === 'pip') { ink(g, [[x - 6, y + 18], [x - 6, y - 20], [x + 8, y - 20], [x + 8, y + 10], [x - 2, y + 10], [x - 2, y - 12]], 4, '#9aa0b0') }
  else if (F.id === 'ruler') poly(g, x, y + bob, [[-8, 20], [8, 20], [8, -34], [-8, -34]], '#ffd23a', { seed: 791 })
  else if (F.id === 'sharp') poly(g, x, y + bob, [[-14, 20], [14, 20], [14, -10], [-14, -10]], '#5ab8ff', { seed: 792 })
  else if (F.id === 'crayon') { poly(g, x, y + bob, [[-8, 20], [8, 20], [8, -20], [-8, -20]], '#ff6ab0', { seed: 793 }); poly(g, x, y - 20 + bob, [[-8, 0], [8, 0], [0, -14]], '#ff6ab0', { seed: 794 }) }
  else if (F.id === 'marker') { poly(g, x, y + bob, [[-9, 20], [9, 20], [9, -24], [-9, -24]], '#fffdf4', { seed: 795 }); poly(g, x, y - 24 + bob, [[-9, 0], [9, 0], [9, -12], [-9, -12]], '#3aa84a', { seed: 796 }) }
  else if (F.id === 'notebook') { poly(g, x, y + bob, [[-18, 20], [18, 20], [18, -24], [-18, -24]], '#e8d0a0', { seed: 797 }); for (let k = 0; k < 4; k++) ink(g, [[x - 12, y - 14 + k * 9 + bob], [x + 12, y - 14 + k * 9 + bob]], 1.2, 'rgba(90,140,210,0.6)') }
  else if (F.id === 'gus') { poly(g, x, y + bob, [[-11, 20], [11, 20], [11, -18], [-11, -18]], '#8a5aff', { seed: 799 }); poly(g, x, y - 18 + bob, [[-11, 0], [11, 0], [9, -16], [-9, -16]], '#fffdf4', { seed: 800 }) }
  else { ink(g, [[x, y + 18], [x, y - 8]], 3, '#8a8a98'); blob(g, x, y - 14 + bob, 14, 9, '#e8504a', { seed: 798 }) }
  dot(g, x - 4, y - 8 + bob, 2.5); dot(g, x + 4, y - 8 + bob, 2.5)
  const hasNews = (F.quest && !S.quests?.[F.quest.id]) || (F.secret && !S.secrets?.[F.secret])
  words(g, hasNews ? '!' : '...', x + 18, y - 40 + bob, 22, hasNews ? '#ffd23a' : '#fffdf4')
}

// ── the story: comic pages drawn in the sketchbook ──
const STORY = [
  { text: 'Once upon a time, the Doodler drew a happy sketchbook world full of friends.', draw: (g, t) => { for (const [k, id] of ['bulb', 'scribs', 'volt', 'rubby'].entries()) drawHero(g, id, { x: 300 + k * 120, y: 360, face: 1, t: t + k, aim: [1, 0] }); drawDoodler(g, 160, 380, '#f0c8a0', t) } },
  { text: 'But one dark night, the Doodler\'s SHADOW peeled right off the page...', draw: (g, t) => { drawDoodler(g, 360, 380, '#f0c8a0', t); g.save(); g.globalAlpha = 0.9; drawDoodler(g, 560 + Math.sin(t) * 10, 380, '#1e1628', t, true); g.restore() } },
  { text: '...and started drawing BOSSES to scribble all over everything!', draw: (g, t) => { drawDoodler(g, 200, 380, '#1e1628', t, true); for (let k = 0; k < 4; k++) { g.save(); g.setLineDash([8, 6]); blob(g, 420 + k * 130, 300 + Math.sin(t * 2 + k) * 10, 50, 60, 'rgba(255,253,244,0.5)', { seed: 1700 + k }); g.restore(); dot(g, 405 + k * 130, 290, 5, '#ff3a5a'); dot(g, 435 + k * 130, 290, 5, '#ff3a5a') } } },
  { text: 'Beat the bosses, take back their pages, and stop the Doodler\'s Shadow!', draw: (g, t) => { for (const [k, id] of ['bulb', 'scribs'].entries()) drawHero(g, id, { x: 380 + k * 120, y: 370, face: 1, t: t + k, aim: [0.7, -0.7] }); burst(g, 680, 230, 90, '#ffe03a', 12); words(g, 'GO!', 680, 230, 50, '#ff6ab0') } },
]
const ENDING = [
  { text: 'The Doodler\'s Shadow was ERASED! The sketchbook was safe again.', draw: (g, t) => { burst(g, 480, 260, 160, '#ffe03a', 14); words(g, 'ERASED!', 480, 260, 60, '#ff6ab0'); void t } },
  { text: 'The Doodler came back and drew a giant party for everyone. THE END!', draw: (g, t) => { drawDoodler(g, 200, 380, '#f0c8a0', t); for (const [k, id] of HEROES.map(h => h.id).entries()) drawHero(g, id, { x: 300 + (k % 8) * 72 + (k >= 8 ? 36 : 0), y: (k >= 8 ? 420 : 330) - Math.abs(Math.sin(t * 5 + k)) * 30, face: 1, t: t + k, air: true, aim: [0, -1] }); for (let k = 0; k < 5; k++) blob(g, 300 + k * 130, 110 + Math.sin(t + k) * 10, 22, 28, ['#ff8ab8', '#7ac8ff', '#ffe066', '#9ae06a', '#c8a8ff'][k], { seed: 1720 + k }) } },
]
function drawDoodler(g, x, y, color, t, shadow) {
  poly(g, x, y, [[-30, 0], [30, 0], [24, -120], [-24, -120]], shadow ? '#1e1628' : '#5a6ad8', { seed: shadow ? 1730 : 1731 })
  blob(g, x, y - 150, 30, 34, color, { seed: 1732 })
  blob(g, x + 4, y - 182, 34, 10, shadow ? '#2a1e38' : '#e8504a', { seed: 1733 })
  if (shadow) { dot(g, x - 10, y - 152, 5, '#ff3a5a'); dot(g, x + 10, y - 152, 5, '#ff3a5a') } else { dot(g, x - 10, y - 152, 4); dot(g, x + 10, y - 152, 4); g.beginPath(); g.arc(x, y - 140, 8, 0.2, Math.PI - 0.2); g.lineWidth = 3; g.stroke() }
  g.save(); g.translate(x + 34, y - 70); g.rotate(0.55 + Math.sin(t * 3) * 0.15); poly(g, 0, -40, [[-6, 0], [6, 0], [6, -70], [-6, -70]], '#ffb83a', { seed: 1734 }); g.restore()
}
function Story({ pages, onDone }) {
  const ref = useRef(null), [i, setI] = useState(0)
  const iRef = useRef(0); iRef.current = i
  useEffect(() => {
    const g = ref.current.getContext('2d'); let raf, t = 0
    const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; setBoil(t); const P = pages[iRef.current]; g.drawImage(paper(W, H), 0, 0); poly(g, W / 2, 250, [[-420, -200], [420, -200], [430, 200], [-430, 200]], '#fffdf4', { seed: 1740 + iRef.current, line: 5 }); P.draw(g, t); words(g, P.text, W / 2, 495, P.text.length > 60 ? 22 : 26, INK_TEXT) }
    loop()
    const kd = (e) => { if (['Space', 'Enter', 'ArrowRight', 'KeyD'].includes(e.code)) { e.preventDefault(); next() } }
    window.addEventListener('keydown', kd)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => { sfx('tick'); if (iRef.current + 1 < pages.length) setI(iRef.current + 1); else onDone() }
  return (
    <div className={styles.fightWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} onClick={next} />
      <div className={styles.fightBar}><button className={styles.big} onClick={next}>{i + 1 < pages.length ? 'Next' : 'Let\'s go!'}</button></div>
    </div>
  )
}
const INK_TEXT = '#2a2230'

function drawNode(g, nd, S, t) {
  const { x, y } = nd, bob = Math.sin(t * 2 + x) * 3
  blob(g, x, y + 22, 40, 12, 'rgba(0,0,0,0.15)', { seed: 730, line: 0, wash: false })
  if (nd.kind === 'shop') { poly(g, x, y + 10, [[-36, 10], [36, 10], [30, -30], [-30, -30]], '#e8d0a0', { seed: 731 }); poly(g, x, y - 20, [[-44, 0], [0, -40], [44, 0]], '#e8504a', { seed: 732 }); words(g, 'SHOP', x, y - 2, 18) }
  if (nd.kind === 'run') { for (let k = -1; k <= 1; k++) { ink(g, [[x + k * 26, y + 20], [x + k * 26, y - 6]], 4); blob(g, x + k * 26, y - 22 + bob, 18, 22, '#5a9a4a', { seed: 733 + k, line: 2.5 }) } }
  if (nd.id === 'cake') { poly(g, x, y + bob, [[-30, 10], [30, 10], [26, -20], [-26, -20]], '#f0b8c8', { seed: 740 }); poly(g, x, y - 20 + bob, [[-20, 0], [20, 0], [18, -20], [-18, -20]], '#c87a4a', { seed: 741 }); dot(g, x, y - 46 + bob, 6, '#e8304a') }
  if (nd.id === 'crow') { blob(g, x, y + bob, 30, 22, '#3a3a4a', { seed: 742 }); blob(g, x - 26, y - 14 + bob, 14, 12, '#3a3a4a', { seed: 743 }); poly(g, x - 40, y - 12 + bob, [[0, -4], [-16, 0], [0, 4]], '#ffb02a', { seed: 744 }) }
  if (nd.id === 'cloud') for (let k = 0; k < 3; k++) blob(g, x - 24 + k * 24, y + bob + (k % 2) * -8, 24, 18, '#8a90a8', { seed: 745 + k, line: 2.5 })
  if (nd.id === 'ship') { poly(g, x, y + bob, [[-34, -10], [34, -10], [24, 12], [-24, 12]], '#6a4a3a', { seed: 748 }); poly(g, x, y - 12 + bob, [[0, 0], [-26, -6], [-24, -40], [0, -44]], '#d8e0e8', { seed: 749 }) }
  if (nd.id === 'kitchen') { poly(g, x, y, [[-34, 0], [34, 0], [34, -20], [-34, -20]], '#d8c8b8', { seed: 760 }); blob(g, x - 12, y - 28, 14, 10, '#c8c8d0', { seed: 761 }) }
  if (nd.id === 'clouds') for (let k = 0; k < 3; k++) blob(g, x - 22 + k * 22, y + bob - (k % 2) * 8, 20, 14, '#f0f4ff', { seed: 762 + k, line: 2.5 })
  if (nd.id === 'coach') { blob(g, x, y - 20 + bob, 20, 22, '#f0c8a0', { seed: 765 }); poly(g, x, y + 10 + bob, [[-18, -10], [18, -10], [20, 20], [-20, 20]], '#5a8aff', { seed: 766 }); poly(g, x, y - 40 + bob, [[-22, 4], [22, 4], [18, -8], [-18, -8]], '#e8504a', { seed: 767 }) }
  if (nd.id === 'chef') { blob(g, x, y - 16 + bob, 20, 20, '#f0c098', { seed: 768 }); blob(g, x, y - 46 + bob, 22, 16, '#fffdf4', { seed: 769 }); poly(g, x, y + 14 + bob, [[-20, -12], [20, -12], [22, 18], [-22, 18]], '#fffdf4', { seed: 770 }) }
  if (nd.id === 'pickle') { blob(g, x, y + bob - 10, 16, 32, '#6aa83a', { seed: 771 }); poly(g, x, y - 44 + bob, [[-14, 4], [-14, -6], [-7, 0], [0, -10], [7, 0], [14, -6], [14, 4]], '#ffd23a', { seed: 772 }) }
  if (nd.id === 'gumball') { blob(g, x, y - 24 + bob, 26, 26, 'rgba(220,240,255,0.8)', { seed: 773 }); for (let k = 0; k < 4; k++) dot(g, x - 10 + (k % 2) * 18, y - 32 + Math.floor(k / 2) * 16 + bob, 6, ['#5ab8ff', '#ffd23a', '#ff6ab0', '#7ae05a'][k]); poly(g, x, y + 10 + bob, [[-20, -10], [20, -10], [18, 16], [-18, 16]], '#e8304a', { seed: 774 }) }
  if (nd.id === 'sun') { const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? 22 : 32; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(g, x, y - 10 + bob, pts, '#ffb02a', { seed: 775 }); blob(g, x, y - 10 + bob, 20, 20, '#ffe03a', { seed: 776 }) }
  if (nd.id === 'dog') for (let k = -1; k <= 1; k++) blob(g, x + k * 22, y - 22 + bob - (k === 0 ? 10 : 0), 14, 12, '#8a5a3a', { seed: 777 + k })
  if (nd.mini) drawMini(g, bossById(nd.id), x, y + bob, t)
  if (nd.id === 'shredder') { poly(g, x, y + bob, [[-26, -20], [26, -20], [28, 16], [-28, 16]], '#5a5a6a', { seed: 780 }); for (let k = 0; k < 4; k++) ink(g, [[x - 15 + k * 10, y - 20 + bob], [x - 15 + k * 10, y - 34 + bob]], 3, '#fffdf4') }
  if (nd.id === 'kite') { poly(g, x, y - 20 + bob, [[0, -30], [22, 0], [0, 30], [-22, 0]], '#ff6ab0', { seed: 781 }); ink(g, [[x, y + 10 + bob], [x + 12, y + 30]], 1.5) }
  if (nd.fly) poly(g, x - 40, y + 8, [[-14, -4], [12, 0], [-14, 6], [-8, 0]], '#fffdf4', { seed: 782, line: 2 })
  if (nd.id === 'shadow') { g.save(); g.globalAlpha = 0.9; poly(g, x, y + 20 + bob, [[-22, 0], [22, 0], [16, -60], [-16, -60]], '#1e1628', { seed: 783 }); blob(g, x, y - 52 + bob, 18, 20, '#1e1628', { seed: 784 }); g.restore(); dot(g, x - 6, y - 54 + bob, 3, '#ff3a5a'); dot(g, x + 6, y - 54 + bob, 3, '#ff3a5a') }
  if (nd.kind === 'chest') { poly(g, x, y, [[-22, 0], [22, 0], [22, -26], [-22, -26]], S.opened[nd.id] ? '#a89070' : '#c8903a', { seed: 785 }); poly(g, x, y - 26, [[-24, 0], [24, 0], [20, -14], [-20, -14]], '#e8a020', { seed: 786 }); if (!S.opened[nd.id]) words(g, '!', x, y - 56 + bob, 26, '#ffd23a') }
  if (nd.kind === 'boss' && S.beaten[nd.id]) { ink(g, [[x + 34, y + 10], [x + 34, y - 44]], 3); poly(g, x + 48, y - 38, [[-14, -8], [14, 0], [-14, 8]], '#ff6ab0', { seed: 750 }); words(g, S.beaten[nd.id], x + 34, y + 26, 18, '#e8504a') }
}

// ── the fight screen ──
function Fight({ fight, heroes, S, onEnd, onQuit }) {
  const ref = useRef(null), eng = useRef(null), [paused, setPaused] = useState(false)
  const pausedRef = useRef(false); pausedRef.current = paused
  useEffect(() => {
    const e = createFight(ref.current, { ...fight, heroes, shots: S.equip.shots.slice(0, heroes.length), charms: S.equip.charm ? [S.equip.charm] : [], onEnd, sound: (k) => sfx(SOUND[k] || 'click'), paused: () => pausedRef.current, onPause: () => setPaused(p => !p) })
    eng.current = e; window.__sketch = e.debug
    return () => e.destroy()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={styles.fightWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} />
      <div className={styles.fightBar}><button className={styles.ghost} onClick={() => setPaused(true)}>Pause (Esc)</button></div>
      {paused && <div className={styles.overlay}><div className={styles.panelSmall}><h2>Paused</h2><div className={styles.row}><button className={styles.big} onClick={() => setPaused(false)}>Keep going</button><button className={styles.ghost} onClick={onQuit}>Back to the map</button></div></div></div>}
    </div>
  )
}
function After({ r, onMap, onAgain }) {
  const name = r.fight.mode === 'boss' ? bossById(r.fight.bossId).name : RUN_LEVELS.find(l => l.id === r.fight.levelId).name
  const [n, setN] = useState(0)
  useEffect(() => { if (!r.won) return; let k = 0; const iv = setInterval(() => { k++; setN(k); if (k % 6 === 0) sfx('tick'); if (k >= 60) { clearInterval(iv); sfx('win') } }, 30); return () => clearInterval(iv) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const f = Math.min(1, n / 50)
  const rows = r.won ? [['Time', `${(r.time * f).toFixed(1)}s`], ['Hearts left', Math.round(r.hpLeft * f)], ['Bops', Math.round(r.bops * f)], ['Supers', Math.round((r.supers || 0) * f)], r.fight.mode === 'run' ? ['Coins found', `${Math.round(r.coins * f)}/5`] : ['Difficulty', r.expert ? 'Expert' : 'Normal']] : []
  return (
    <div className={styles.panel}>
      <h2>{r.won ? (r.fight.mode === 'boss' ? `You beat ${name}!` : `You made it through ${name}!`) : `${name} won this time...`}</h2>
      {r.won ? <div className={styles.score}>
        <div className={styles.scoreRows}>{rows.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
        <div className={`${styles.grade} ${n >= 55 ? styles.stamp : styles.hidden}`}><span>{r.grade}</span></div>
      </div> : <p>Try again! Tip: dash through attacks, double jump, and bop the pink ones to charge your super.</p>}
      <div className={styles.row}><button className={styles.big} onClick={onAgain}>{r.won ? 'Play again' : 'Try again'}</button><button className={styles.ghost} onClick={onMap}>Back to the map</button></div>
    </div>
  )
}
// pick Normal or Expert before a boss fight
// ── if you visit Count Checkers as Lucky (the dice kid), he thinks you're family ──
function CountPass({ S, heroes, onPass, onFight }) {
  const ref = useRef(null), [i, setI] = useState(0)
  const had = S.shots.includes('luckydice')
  const lines = had
    ? ['Cousin! Back again? Any dice is family to me.', 'Go right on through. The Shadow is just past here. Good luck, cousin!']
    : ['Well, well, WELL! A fellow dice! Cousin, is that you?', 'Any dice is a friend of mine. No game for you today. Go right on through!', 'And take this: my LUCKY DICE shot. Every throw rolls its own number, and a 6 hits HARD!']
  const iRef = useRef(0); iRef.current = i
  useEffect(() => {
    const g = ref.current.getContext('2d'); let raf, t = 0
    const loop = () => {
      raf = requestAnimationFrame(loop); t += 0.016; setBoil(t)
      g.drawImage(paper(W, H), 0, 0); COUNT_BACKDROP(g, t)
      drawCount(g, 470, 590, t, 1.45, false, { bg: true, fade: 0 }); drawCounter(g, t)
      g.fillStyle = '#c8a878'; g.fillRect(0, 470, W, 70)
      heroes.forEach((id, k) => drawHero(g, id, { x: 170 + k * 70, y: 470, face: 1, t: t + k, aim: [0.7, -0.7], run: 0 }))
      const text = lines[iRef.current]
      poly(g, 500, 70, [[-290, -44], [290, -44], [290, 44], [-290, 44]], '#fffdf4', { seed: 5500, line: 4 }); poly(g, 470, 118, [[-14, -6], [14, -6], [0, 22]], '#fffdf4', { seed: 5501, line: 3 })
      const rows = []; for (const w of text.split(' ')) { if (rows.length && (rows[rows.length - 1] + ' ' + w).length <= 44) rows[rows.length - 1] += ' ' + w; else rows.push(w) }
      rows.forEach((r, k) => words(g, r, 500, 72 + (k - (rows.length - 1) / 2) * 26, 20, '#2a2230'))
      if (iRef.current === lines.length - 1 && !had) { const s = 1 + Math.sin(t * 6) * 0.08; g.save(); g.translate(250, 330); g.scale(s, s); burst(g, 0, 0, 48, '#ffd23a', 10); poly(g, 0, 0, [[-14, -14], [14, -14], [14, 14], [-14, 14]], '#fffdf4', { seed: 5502, line: 3, rot: t }); g.restore() }
    }
    loop(); return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const last = i === lines.length - 1
  return (
    <div className={styles.fightWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} onClick={() => !last && setI(i + 1)} />
      <div className={styles.fightBar}>
        {!last ? <button className={styles.big} onClick={() => { sfx('tick'); setI(i + 1) }}>Next</button>
          : <><button className={styles.big} onClick={onPass}>{had ? 'Thanks, cousin!' : 'Thanks, cousin! (get Lucky Dice)'}</button><button className={styles.ghost} onClick={onFight}>Fight him anyway</button></>}
      </div>
    </div>
  )
}
function Choose({ id, S, onGo, onBack }) {
  const B = bossById(id)
  return (
    <div className={styles.panel}>
      <h2>{B.name}</h2>
      <p className={styles.small}>{B.kind}. "{B.intro}"</p>
      <div className={styles.row}>
        <button className={styles.big} onClick={() => { sfx('click'); onGo(false) }}>Normal{S.beaten[id] ? ` (best ${S.beaten[id]})` : ''}</button>
        <button className={styles.big} style={{ background: '#ff6ab0' }} onClick={() => { sfx('click'); onGo(true) }}>Expert{S.expert?.[id] ? ` (best ${S.expert[id]})` : ''}</button>
        <button className={styles.ghost} onClick={onBack}>Back</button>
      </div>
      <p className={styles.small}>Expert: the boss is tougher and attacks faster.</p>
    </div>
  )
}

// ── the shop: shots and charms ──
function Shop({ S, save, players, onBack }) {
  return (
    <div className={styles.panel}>
      <h2>The Sharpener Shop <small>{S.coins} coins</small></h2>
      <p className={styles.small}>Get coins from the gold coins in Doodle Woods and from beating each boss for the first time.</p>
      <h3>Shots</h3>
      <div className={styles.shopGrid}>{SHOTS.filter(s => !s.secret || UNLOCK_ALL || S.shots.includes(s.id)).map(s => { const own = S.shots.includes(s.id); return (
        <div key={s.id} className={styles.item}><b>{s.name}</b><small>{s.desc}</small>
          {own ? <div className={styles.row}>{Array.from({ length: players }, (_, k) => <button key={k} className={S.equip.shots[k] === s.id ? styles.big : styles.ghost} onClick={() => save(n => { n.equip = { ...n.equip, shots: n.equip.shots.map((x, j) => (j === k ? s.id : x)) } })}>{S.equip.shots[k] === s.id ? `P${k + 1} using` : `P${k + 1} use`}</button>)}</div>
            : <button className={styles.big} disabled={S.coins < s.price} onClick={() => { sfx('win'); save(n => { n.coins -= s.price; n.shots = [...n.shots, s.id] }) }}>Buy: {s.price} coins</button>}
        </div>) })}</div>
      <h3>Charms (pick one)</h3>
      <div className={styles.shopGrid}>{CHARMS.map(c => { const own = S.charms.includes(c.id); return (
        <div key={c.id} className={styles.item}><b>{c.name}</b><small>{c.desc}</small>
          {own ? <button className={S.equip.charm === c.id ? styles.big : styles.ghost} onClick={() => save(n => { n.equip = { ...n.equip, charm: n.equip.charm === c.id ? null : c.id } })}>{S.equip.charm === c.id ? 'Wearing' : 'Wear'}</button>
            : <button className={styles.big} disabled={S.coins < c.price} onClick={() => { sfx('win'); save(n => { n.coins -= c.price; n.charms = [...n.charms, c.id] }) }}>Buy: {c.price} coins</button>}
        </div>) })}</div>
      <button className={styles.ghost} onClick={onBack}>Back to the map</button>
    </div>
  )
}
