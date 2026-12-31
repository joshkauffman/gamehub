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
import { buildTerrain, drawLive, drawPad, MS, MAP_H, BRIDGES, BRIDGE_Y, ISLANDS, CELL } from './mapart.js'
import { COUNT_TIP, COUNT_BACKDROP, drawCount, drawCounter } from './bosses3.js'
import { SEA_TIPS } from './bosses4.js'
import { SEA_TIPS_2 } from './bosses5.js'
import { KRAKEN_TIP, SEA_STORY, SEA_ENDING } from './bosses6.js'
import { buildSeaTerrain, drawSeaLive, SEA_W, SEA_H, SEA_CELL, SEA_BRIDGES } from './seaart.js'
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
  { id: 'dock', kind: 'dock', to: 'sea', name: 'Submarine Dock: dive down to THE SUNKEN CITY (DLC)', x: 430, y: 488 },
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
const MAP_W = 3420 * MS
// the roads on each island, joining its places in order and ending at the bridges
let TERRAIN = null
function mapRoads() {
  const shore = (k, side) => [ISLANDS[k].x + side * (ISLANDS[k].rx - 30), BRIDGE_Y]
  const R = { 0: [], 1: [shore(1, -1)], 2: [shore(2, -1)], 3: [shore(3, -1)] }
  for (const nd of NODES) if (!nd.secret && !nd.fly && nd.kind !== 'chest' && nd.kind !== 'dock') R[isleOf(nd)].push([nd.x, nd.y])
  R[0].push(shore(0, 1)); R[1].push(shore(1, 1)); R[2].push(shore(2, 1))
  return R
}
const FINAL_NEEDS = 8 // bosses to beat before the gate to the dark island opens
// the gate opens after 8 bosses (always open on localhost, where everything is unlocked)
const finalOpen = (S) => UNLOCK_ALL || isleBeaten(S, 2) >= 6
// the characters who live on the map
export const FOLKS = [
  { id: 'pip', name: 'Pip the Paperclip', x: 270, y: 440, color: '#c8c8d0', lines: ['Why did the paperclip go to school? To get attached to its friends!', 'Psst! There\'s a SECRET chest hidden up in the top left corner of this island. Go look!'], secret: 'chest1' },
  { id: 'ruler', name: 'Ms. Ruler', x: 720, y: 470, color: '#ffd23a', tips: ['cake', 'crow', 'cloud', 'ship', 'shredder'], lines: ['Measure twice, shoot once!'] },
  { id: 'sharp', name: 'Sir Sharpener', x: 240, y: 260, color: '#5ab8ff', lines: ['A sharp hero needs sharp shots. Visit my shop!'], quest: { id: 'woods5', text: 'Find all 5 gold coins in Doodle Woods and I\'ll give you 3 more!', done: (S) => (S.coinsGot.woods || []).length >= 5, reward: 3 } },
  { id: 'crayon', name: 'Crayon Kid', x: 1180, y: 250, color: '#ff6ab0', lines: ['What do you call a sad crayon? BLUE!', 'Why did the crayon get in trouble? It kept drawing on the walls!', 'I can\'t stop coloring outside the lines. It\'s more fun out here!'] },
  { id: 'marker', name: 'Mr. Marker', x: 1560, y: 300, color: '#3aa84a', tips: ['coach', 'chef', 'pickle', 'gumball', 'sun', 'dog', 'kite'], lines: ['I never come off. I\'m PERMANENT.'], quest: { id: 'expert3', text: 'Beat 3 bosses on Expert and I\'ll give you 5 coins!', done: (S) => Object.keys(S.expert || {}).length >= 3, reward: 5 } },
  { id: 'notebook', name: 'Old Notebook', x: 1880, y: 240, color: '#e8d0a0', lines: ['I was the Doodler\'s very first sketchbook. The Doodler was kind... but his shadow peeled off the page one night.', 'The Shadow draws a new boss every time he gets angry. Beat them and take back their pages!', 'There\'s a vault down by the bottom of this island. Nobody remembers it but me.'], secret: 'chest2', quest: { id: 'beat6', text: 'Beat 6 bosses and I\'ll give you 4 coins!', done: (S) => Object.keys(S.beaten).filter(k => k !== 'shadow').length >= 6, reward: 4 } },
  { id: 'gus', name: 'Glue Stick Gus', x: 2110, y: 240, color: '#8a5aff', tips: MORE_NODES.map(n => n[0]), lines: ['Welcome to Toybox Island! Everything here sticks together. Mostly because of me.', 'Why did the glue stick get an A? It really stuck to its homework!'] },
  { id: 'tack', name: 'Tack the Gatekeeper', x: 2900, y: 230, color: '#e8504a', lines: ['The Doodler\'s Shadow is past this bridge. Beat 6 bosses here on Toybox Island and the gate will open.', 'Watch out for Count Checkers over there. He is the Shadow\'s right-hand man, and he LOVES games. Nobody knows what he will make you fight!'] },
]
// everything on the map was laid out small, then the islands grew 1.6x bigger
for (const q of [...NODES, ...FOLKS]) { q.x *= MS; q.y *= MS }
// the locked gates on the bridges: beat enough bosses on an island to open the way to the next one
const isleOf = (q) => (q.x < 950 * MS ? 0 : q.x < 1990 * MS ? 1 : q.x < 2960 * MS ? 2 : 3)
const GATES = [{ k: 0, need: 3 }, { k: 1, need: 4 }, { k: 2, need: 6 }].map(G2 => ({ ...G2, x: BRIDGES[G2.k], y: BRIDGE_Y }))
const isleBeaten = (S, k) => NODES.filter(nd => nd.kind === 'boss' && isleOf(nd) === k && S.beaten[nd.id]).length
const gateOpenFor = (S, G2) => UNLOCK_ALL || isleBeaten(S, G2.k) >= G2.need
// ── the two maps you can walk around ──
const WORLD_MAIN = { id: 'main', w: MAP_W, h: MAP_H, cell: CELL, nodes: NODES, folks: FOLKS, gates: GATES, get pos() { return mapPos }, start: 'shop', live: drawLive,
  build: () => buildTerrain(MAP_W, MAP_H, [...NODES, ...FOLKS], mapRoads()),
  gateOpen: (S, G2) => gateOpenFor(S, G2), gateHave: (S, G2) => isleBeaten(S, G2.k),
  gateText: (S, G2) => `Locked! Beat ${G2.need} bosses on ${ISLANDS[G2.k].name} to open this bridge (${isleBeaten(S, G2.k)}/${G2.need})` }
export const SEA_NODES = [
  { id: 'dockup', kind: 'dock', to: 'map', name: 'Submarine: back up to the islands', x: 230, y: 450 },
  { id: 'clamshop', kind: 'shop', sea: true, name: 'The Clam Shop', x: 430, y: 290 },
  { id: 'sushi', kind: 'boss', mini: true, name: 'Rollo the Sushi Roll', x: 640, y: 600 },
  { id: 'angler', kind: 'boss', mini: true, name: 'Mama Glowfin', x: 1010, y: 250 },
  { id: 'crab', kind: 'boss', mini: true, name: 'Sir Shellington the Crab Knight', x: 1520, y: 620 },
  { id: 'bell', kind: 'boss', mini: true, name: 'The Diving Bell 9000', x: 1960, y: 300 },
  // the Pearl Palace grounds (DLC Part 2)
  { id: 'reef', kind: 'run', sea: true, name: 'Reef Rush (a swimming level)', x: 2330, y: 300 },
  { id: 'stampede', kind: 'run', sea: true, name: 'Seahorse Stampede (a riding level)', x: 2470, y: 170 },
  { id: 'whale', kind: 'boss', mini: true, name: 'Wind-Up Wally', x: 2400, y: 620 },
  { id: 'eel', kind: 'boss', mini: true, fly: true, name: 'Eelectra (a swimming fight)', x: 2610, y: 720 },
  { id: 'jelly', kind: 'boss', mini: true, name: 'Duchess Jellybelle', x: 2830, y: 620 },
  { id: 'claw', kind: 'boss', mini: true, name: 'Clawdia the Claw Machine', x: 2960, y: 470 },
  // inside the Pearl Palace: the DLC's final boss (DLC Part 3)
  { id: 'kraken', kind: 'boss', mini: true, final2: true, name: 'The Pearl Palace: the DLC FINAL BOSS', x: 2800, y: 405 },
  // the Boss Rush arena in Bubble Town
  { id: 'rush', kind: 'rush', name: 'The Boss Rush Arena', x: 1700, y: 700 },
]
export const SEA_FOLKS = [
  { id: 'captain', name: 'Captain Barnacle', x: 330, y: 640, color: '#5a8aff', lines: ['Ahoy! Welcome to the Sunken City, little doodle.', 'Long ago this was the Pearl Queen\'s happy kingdom. Now something strange lurks in her palace...', 'Down here you float a little higher when you jump. Use it!'] },
  { id: 'puffer', name: 'Pufferfish Pat', x: 820, y: 360, color: '#ffd23a', lines: ['Why are fish so smart? They live in SCHOOLS!', 'What do you call a fish with no eyes? A FSH!', 'Don\'t make me nervous... I PUFF UP!'] },
  { id: 'hermit', name: 'Hermit Herman', x: 1330, y: 380, color: '#e8503a', lines: ['I am looking for a new shell. This one is a bit tight.'], quest: { id: 'sea2', text: 'Beat 2 bosses down here in the Sunken City and I\'ll give you 5 coins!', done: (S) => ['sushi', 'angler', 'crab', 'bell'].filter(k => S.beaten[k]).length >= 2, reward: 5 } },
  { id: 'seahorse', name: 'Seahorse Sally', x: 1860, y: 560, color: '#ff8ab8', tips: ['sushi', 'angler', 'crab', 'bell', 'whale', 'eel', 'jelly', 'claw'], lines: ['Giddy-up! Er... I mean, good luck!', 'My cousins race in the Seahorse Stampede. Hold on tight: the screen never stops!'] },
  { id: 'clamguard', name: 'Pearl Guard Pearlie', x: 2290, y: 520, color: '#ffd8f0', lines: ['Halt! ...Oh, you beat those bullies outside? Welcome to the Pearl Palace grounds!', 'The Pearl Queen locked herself inside the palace. Something is very wrong in there...', 'In Reef Rush you can SWIM anywhere. Hold dash to make yourself small!'] },
]
const seaPos = { x: 0, y: 0, face: 1 }
const SEA_PART1 = ['sushi', 'angler', 'crab', 'bell']
const seaBeaten = (S) => SEA_PART1.filter(k => S.beaten[k]).length
const SEA_GATES = [{ k: 9, need: 3, x: SEA_BRIDGES[1].x, y: SEA_BRIDGES[1].y }]
const WORLD_SEA = { id: 'sea', title: 'THE SUNKEN CITY', w: SEA_W, h: SEA_H, cell: SEA_CELL, nodes: SEA_NODES, folks: SEA_FOLKS, gates: SEA_GATES, pos: seaPos, start: 'dockup', live: drawSeaLive,
  build: () => buildSeaTerrain([...SEA_NODES, ...SEA_FOLKS], SEA_NODES.flatMap(nd => (nd.id === 'crab' ? [[SEA_BRIDGES[0].x, SEA_BRIDGES[0].y], [nd.x, nd.y]] : nd.id === 'reef' ? [[SEA_BRIDGES[1].x, SEA_BRIDGES[1].y], [nd.x, nd.y]] : [[nd.x, nd.y]]))),
  gateOpen: (S) => UNLOCK_ALL || seaBeaten(S) >= 3, gateHave: (S) => seaBeaten(S), gateText: (S) => `The Pearl Palace gate is locked! Beat 3 bosses in the Sunken City to open it (${seaBeaten(S)}/3)` }
const TIPS = {
  kraken: KRAKEN_TIP,
  ...SEA_TIPS,
  ...SEA_TIPS_2,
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
  const [pickThen, setPickThen] = useState(null) // where to go after picking heroes (the Boss Rush, from the title screen)
  const [rush, setRush] = useState(null) // Boss Rush: { set, list, i, time, lost }
  const rushFrom = mapPosFromScreen()
  const save = (fn) => setS(old => { const n = { ...old }; fn(n); store(n); return n })
  // the map to go back to (the islands, or the Sunken City for its bosses)
  const home = (id) => (id && (bossById(id)?.sea || RUN_LEVELS.find(l => l.id === id)?.sea) ? 'sea' : 'map')
  // for testing: window.__sketchGo('cake') jumps straight into a fight
  useEffect(() => { window.__sketchGo = (id, two) => { setHeroes(two ? ['bulb', 'scribs'] : ['bulb']); setFight(RUN_LEVELS.some(l => l.id === id) ? { mode: 'run', levelId: id, n: Math.random() } : { mode: 'boss', bossId: id, n: Math.random() }); setScreen('fight') } }, [])
  return (
    <div className={styles.page}>
      {screen === 'title' && <Title onPlay={(n, toRush) => { unlockAudio(); sfx('click'); setHeroes(n === 2 ? ['bulb', 'scribs'] : ['bulb']); setPickThen(toRush ? 'rush' : null); setScreen('pick') }} S={S} />}
      {screen === 'story' && <Story pages={STORY} onDone={() => { save(n => { n.storySeen = true }); setScreen('map') }} />}
      {screen === 'ending' && <Story pages={ENDING} onDone={() => setScreen('map')} />}
      {screen === 'seastory' && <Story pages={SEA_STORY} onDone={() => { save(n => { n.seaStory = true }); setScreen('sea') }} />}
      {screen === 'seaending' && <Story pages={SEA_ENDING} onDone={() => setScreen('sea')} />}
      {screen === 'rush' && <RushPick S={S} onBack={() => setScreen(rushFrom)} onGo={(set) => { const list = RUSH_SETS[set].list(); setRush({ set, list, i: 0, time: 0 }); setFight({ mode: 'boss', bossId: list[0], rush: true, n: Math.random() }); setScreen('fight') }} />}
      {screen === 'rushnext' && rush && <RushNext rush={rush} onGo={() => { setFight({ mode: 'boss', bossId: rush.list[rush.i], rush: true, n: Math.random() }); setScreen('fight') }} onQuit={() => setScreen('rushdone')} />}
      {screen === 'rushdone' && rush && <RushDone rush={rush} S={S} onBack={() => setScreen(rushFrom)} />}
      {screen === 'pick' && <Pick heroes={heroes} setHeroes={setHeroes} onGo={() => setScreen(pickThen || (S.storySeen ? 'map' : 'story'))} onBack={() => setScreen('title')} />}
      {(screen === 'map' || screen === 'sea') && (lastMapScreen = screen) && <WorldMap key={screen} world={screen === 'sea' ? WORLD_SEA : WORLD_MAIN} S={S} save={save} heroes={heroes} onEnter={(node) => {
        if (node.kind === 'dock') { sfx('secret'); if (node.to === 'sea' && !S.seaStory) setScreen('seastory'); else setScreen(node.to) }
        else if (node.kind === 'rush') setScreen('rush')
        else if (node.final2 && !UNLOCK_ALL && seaAll(S) < 6) sfx('boom')
        else if (node.kind === 'shop') setScreen(node.sea ? 'clamshop' : 'shop')
        else if (node.kind === 'chest') { if (!S.opened[node.id]) { sfx('secret'); save(n => { n.opened = { ...n.opened, [node.id]: true }; n.coins += 5; if (node.id === 'chest2' && !n.shots.includes('golden')) n.shots = [...n.shots, 'golden'] }) } }
        else if (node.final && (!finalOpen(S) || (!UNLOCK_ALL && !S.beaten.baron))) { sfx('boom') }
        else if (node.kind === 'run') { setFight({ mode: 'run', levelId: node.id }); setScreen('fight') }
        else if (node.id === 'baron' && heroes.includes('dice')) setScreen('pass')
        else setScreen('choose:' + node.id)
      }} onBack={() => setScreen('title')} />}
      {screen.startsWith('choose:') && <Choose id={screen.slice(7)} S={S} onBack={() => setScreen(home(screen.slice(7)))} onGo={(expert) => { setFight({ mode: 'boss', bossId: screen.slice(7), expert }); setScreen('fight') }} />}
      {screen === 'pass' && <CountPass S={S} heroes={heroes} onPass={() => { sfx('secret'); save(n => { n.beaten = { ...n.beaten, baron: n.beaten.baron || 'A' }; if (!n.shots.includes('luckydice')) n.shots = [...n.shots, 'luckydice'] }); setScreen('map') }} onFight={() => setScreen('choose:baron')} />}
      {screen === 'shop' && <Shop S={S} save={save} players={heroes.length} onBack={() => setScreen('map')} />}
      {screen === 'clamshop' && <Shop sea S={S} save={save} players={heroes.length} onBack={() => setScreen('sea')} />}
      {screen === 'fight' && fight && <Fight key={JSON.stringify(fight)} fight={fight} heroes={heroes} S={S} onQuit={() => { if (fight.rush) { setRush(R2 => ({ ...R2, lost: true })); setScreen('rushdone') } else setScreen(home(fight.bossId || fight.levelId)) }} onEnd={(r) => {
        if (r.won) save(n => {
          if (fight.mode === 'boss' && fight.expert) n.expert = { ...(n.expert || {}), [fight.bossId]: r.grade }
          if (fight.mode === 'boss') { const first = !n.beaten[fight.bossId]; const g = r.grade; if (first || rank(g) > rank(n.beaten[fight.bossId])) n.beaten = { ...n.beaten, [fight.bossId]: g }; if (first) { n.coins += 2; earn(`sketchbook:${fight.bossId}`, 15) } }
          else { const got = new Set(n.coinsGot[fight.levelId] || []); const before = got.size; for (let k = 0; k < r.coins; k++) got.add(k); n.coinsGot = { ...n.coinsGot, [fight.levelId]: [...got] }; n.coins += got.size - before }
        })
        if (fight.rush) { // Boss Rush: straight on to the next boss
          const R2 = { ...rush, time: rush.time + (r.won ? r.time : 0), i: rush.i + (r.won ? 1 : 0), lost: !r.won }
          setRush(R2)
          if (r.won && R2.i < R2.list.length) { setScreen('rushnext'); return }
          if (r.won) save(n => { const best = n.rushBest?.[R2.set]; if (!best || R2.time < best) n.rushBest = { ...(n.rushBest || {}), [R2.set]: R2.time } })
          setScreen('rushdone'); return
        }
        if (r.won && fight.bossId === 'kraken' && !S.seaEnded) { save(n => { n.seaEnded = true }); setAfter({ ...r, fight }); setScreen('seaending'); return }
        setAfter({ ...r, fight }); setScreen(r.won && fight.bossId === 'shadow' && !S.ended ? 'ending' : 'after')
        if (r.won && fight.bossId === 'shadow') save(n => { n.ended = true })
      }} />}
      {screen === 'after' && after && <After r={after} onMap={() => setScreen(home(after.fight?.bossId || after.fight?.levelId))} onAgain={() => setScreen('fight')} />}
    </div>
  )
}
const rank = (g) => ['D', 'C', 'B', 'A', 'A+'].indexOf(g)

// ── Boss Rush: fight bosses one after another without stopping ──
const SEA_ALL = ['sushi', 'angler', 'crab', 'bell', 'whale', 'eel', 'jelly', 'claw']
const seaAll = (S) => SEA_ALL.filter(k => S.beaten[k]).length
const RUSH_SETS = {
  sea: { name: 'Sunken City Rush', desc: 'All 8 bosses of the Sunken City.', list: () => [...SEA_ALL] },
  meadow: { name: 'Island Rush', desc: '6 bosses from the islands, picked at random.', list: () => BOSSES.filter(b => !b.sea && !b.fly && !b.final && b.id !== 'baron').map(b => b.id).sort(() => Math.random() - 0.5).slice(0, 6) },
  mega: { name: 'MEGA RUSH', desc: '12 bosses from everywhere. Only for the bravest!', list: () => BOSSES.filter(b => !b.final && !b.final2 && b.id !== 'baron').map(b => b.id).sort(() => Math.random() - 0.5).slice(0, 12) },
}
let lastMapScreen = 'map'
function mapPosFromScreen() { return lastMapScreen }
function RushPick({ S, onGo, onBack }) {
  return (
    <div className={styles.panel}>
      <h2>The Boss Rush Arena</h2>
      <p className={styles.small}>Fight bosses one after another without stopping! If you lose one, the rush is over. Beat them all for a record time.</p>
      <div className={styles.shopGrid}>{Object.entries(RUSH_SETS).map(([k, R2]) => (
        <div key={k} className={styles.item}><b>{R2.name}</b><small>{R2.desc}</small>{S.rushBest?.[k] && <small>Best time: {S.rushBest[k].toFixed(1)}s</small>}
          <button className={styles.big} onClick={() => { sfx('win'); onGo(k) }}>Start!</button></div>))}</div>
      <button className={styles.ghost} onClick={onBack}>Back</button>
    </div>
  )
}
function RushNext({ rush, onGo, onQuit }) {
  useEffect(() => { const tm = setTimeout(onGo, 2600); return () => clearTimeout(tm) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={styles.panel}>
      <h2>Boss {rush.i} of {rush.list.length} beaten!</h2>
      <p>Time so far: <b>{rush.time.toFixed(1)}s</b></p>
      <h3>Next up: {bossById(rush.list[rush.i]).name}</h3>
      <div className={styles.row}><button className={styles.big} onClick={onGo}>Go!</button><button className={styles.ghost} onClick={onQuit}>Stop here</button></div>
    </div>
  )
}
function RushDone({ rush, S, onBack }) {
  const all = rush.i >= rush.list.length && !rush.lost
  return (
    <div className={styles.panel}>
      <h2>{all ? 'BOSS RUSH COMPLETE!' : 'The rush is over!'}</h2>
      <p>You beat <b>{rush.i}</b> of {rush.list.length} bosses{all ? ` in ${rush.time.toFixed(1)} seconds` : ''}.</p>
      {all && S.rushBest?.[rush.set] && <p className={styles.small}>Best time: {S.rushBest[rush.set].toFixed(1)}s</p>}
      <button className={styles.big} onClick={onBack}>Back</button>
    </div>
  )
}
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
          <button className={styles.big} style={{ background: '#ff6ab0' }} onClick={() => onPlay(1, true)}>Boss Rush</button>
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
const mapPos = { x: 0, y: 0, face: 1 } // where you were on the map (kept between visits)
const shownNodes = (S, nodes = NODES) => nodes.filter(nd => !nd.secret || UNLOCK_ALL || S.secrets?.[nd.secret])
function WorldMap({ S, save, heroes, onEnter, onBack, world: WD }) {
  const ref = useRef(null), [near, setNear] = useState(null), [talk, setTalk] = useState(null)
  const nearRef = useRef(null); nearRef.current = near
  const talkRef = useRef(null); talkRef.current = talk
  const SRef = useRef(S); SRef.current = S
  const open = finalOpen(S)
  useEffect(() => {
    const g = ref.current.getContext('2d'), keys = {}
    const pos = WD.pos; window.__sketchMap = pos
    if (!pos.x) { const st = WD.nodes.find(nd => nd.id === WD.start); pos.x = st.x + 20; pos.y = st.y + 40 }
    if (!WD.T) WD.T = WD.build(); const TERRAIN = WD.T; window.__sketchTerrain = TERRAIN; window.__sketchPlaces = [...WD.nodes, ...WD.folks].map(q => [q.id, q.x, q.y])
    const camFor = () => [Math.max(0, Math.min(WD.w - W, pos.x - W / 2)), Math.max(0, Math.min(WD.h - H, pos.y - H / 2))]
    let raf, last = performance.now(), t = 0, [cam, camY] = camFor()
    // can you stand here? (on open ground, and not in a locked gate)
    const canWalk = (x, y) => { const T = TERRAIN, cx = Math.floor(x / WD.cell), cy = Math.floor(y / WD.cell); if (cx < 0 || cy < 0 || cx >= T.gw || cy >= T.gh || !T.walk[cy * T.gw + cx]) return false; for (const G2 of WD.gates) if (!WD.gateOpen(SRef.current, G2) && Math.abs(x - G2.x) < 26 && Math.abs(y - G2.y) < 40) return false; return true }
    const press = () => {
      const n = nearRef.current
      if (talkRef.current) { const T = talkRef.current; if (T.i + 1 < T.lines.length) setTalk({ ...T, i: T.i + 1 }); else setTalk(null); sfx('tick'); return }
      if (!n) return
      if (n.gate) { sfx('boom'); return }
      sfx('click')
      if (n.folk) { const F = n.folk, lines = folkLines(F, SRef.current, save); setTalk({ name: F.name, lines, i: 0 }); if (F.secret && !SRef.current.secrets?.[F.secret]) save(s2 => { s2.secrets = { ...s2.secrets, [F.secret]: true } }) }
      else onEnter(n)
    }
    const kd = (e) => { keys[e.code] = true; if (['Space', 'Enter', 'KeyE'].includes(e.code)) press(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault() }, ku = (e) => { keys[e.code] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; setBoil(t)
      const S2 = SRef.current
      const dx = talkRef.current ? 0 : (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = talkRef.current ? 0 : (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)
      // walk, one direction at a time, so you slide along walls instead of sticking to them
      const sp = 250 * dt, len = Math.hypot(dx, dy) || 1
      const nx = pos.x + dx / len * sp, ny = pos.y + dy / len * sp
      const stuck = !canWalk(pos.x, pos.y) // (never trap you inside something)
      if (stuck || canWalk(nx, pos.y)) pos.x = nx
      if (stuck || canWalk(pos.x, ny)) pos.y = ny
      if (dx) pos.face = dx
      const [wantX, wantY] = camFor(); cam += (wantX - cam) * Math.min(1, dt * 5); camY += (wantY - camY) * Math.min(1, dt * 5)
      const places = [...shownNodes(S2, WD.nodes), ...WD.folks.map(F => ({ id: 'folk:' + F.id, x: F.x, y: F.y, folk: F, name: F.name })), ...WD.gates.filter(G2 => !WD.gateOpen(S2, G2)).map(G2 => ({ id: 'gate' + G2.k, x: G2.x - 60, y: G2.y, gate: G2 }))]
      const n = places.find(nd => Math.hypot(nd.x - pos.x, nd.y - pos.y) < (nd.gate ? 70 : 46)) || null
      if (n?.id !== nearRef.current?.id) setNear(n)
      // draw
      setBoil(t)
      g.drawImage(TERRAIN.canvas, cam, camY, W, H, 0, 0, W, H)
      g.save(); g.translate(-cam, -camY)
      WD.live(g, t, cam, W)
      for (const G2 of WD.gates) drawGate(g, G2, WD.gateOpen(S2, G2), WD.gateHave(S2, G2), t)
      for (const nd of shownNodes(S2, WD.nodes)) if (nd.kind !== 'chest') drawPad(g, nd)
      for (const nd of shownNodes(S2, WD.nodes)) drawNode(g, nd, S2, t)
      for (const F of WD.folks) drawFolk(g, F, t, S2)
      drawHero(g, heroes[0], { x: pos.x, y: pos.y + 20, face: pos.face, run: dx || dy ? 1 : 0, t, aim: [1, 0] })
      if (heroes[1]) drawHero(g, heroes[1], { x: pos.x - 34 * pos.face, y: pos.y + 26, face: pos.face, run: dx || dy ? 1 : 0, t: t + 0.4, aim: [1, 0] })
      g.restore()
      words(g, 'Walk with WASD or the arrows. Press Space at a place, or to talk.', W / 2, 525, 20)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const beaten = Object.keys(S.beaten).length
  const nearText = !near ? null : near.gate ? WD.gateText(S, near.gate) : near.folk ? `${near.name}: press Space to talk` : near.kind === 'chest' ? (S.opened[near.id] ? 'An empty chest' : `${near.name} Press Space to open it`) : near.final && !open ? `${near.name}: beat 6 bosses on Toybox Island first!` : near.final && !UNLOCK_ALL && !S.beaten.baron ? `${near.name}: beat Count Checkers first!` : near.final2 && !UNLOCK_ALL && seaAll(S) < 6 ? `${near.name}: beat 6 bosses in the Sunken City first (${seaAll(S)}/6)` : `${near.name}${near.kind === 'boss' && S.beaten[near.id] ? ` (best grade ${S.beaten[near.id]})` : ''}: press Space`
  return (
    <div className={styles.fightWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} />
      <div className={styles.mapBar}>
        <span>{WD.title ? `${WD.title} · ` : ''}{S.coins} coins · {beaten}/{BOSSES.length} bosses beaten</span>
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
// a wooden gate on a bridge, with a padlock and how many bosses you still need
function drawGate(g, G2, open, have, t) {
  const { x, y } = G2
  for (const s2 of [-1, 1]) { poly(g, x, y + s2 * 34, [[-8, -12], [8, -12], [8, 14], [-8, 14]], '#6a4a2a', { seed: 1500 + s2, line: 2.5 }); dot(g, x, y + s2 * 34 - 14, 6, '#ffd23a') }
  if (open) { for (const s2 of [-1, 1]) poly(g, x - 22, y + s2 * 20, [[-20, -4], [20, -4], [20, 4], [-20, 4]], '#a8703a', { seed: 1502 + s2, line: 2, rot: s2 * 0.5 }); return }
  for (let k = -1; k <= 1; k++) poly(g, x, y + k * 14, [[-6, -8], [6, -8], [6, 8], [-6, 8]], '#a8703a', { seed: 1504 + k, line: 2 })
  ink(g, [[x - 6, y - 30], [x - 6, y + 30]], 3, '#6a4a2a'); ink(g, [[x + 6, y - 30], [x + 6, y + 30]], 3, '#6a4a2a')
  const b = Math.sin(t * 3) * 2
  g.save(); g.beginPath(); g.arc(x, y - 6 + b, 8, Math.PI, 0); g.lineWidth = 4; g.strokeStyle = '#8a8a98'; g.stroke(); g.restore()
  poly(g, x, y + 4 + b, [[-12, -8], [12, -8], [12, 10], [-12, 10]], '#ffd23a', { seed: 1507, line: 2.5 }); dot(g, x, y + 3 + b, 3)
  words(g, G2.label || `${have}/${G2.need}`, x, y - 52, 18, '#ffd23a')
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
  else if (F.id === 'captain') { blob(g, x, y + 4 + bob, 14, 18, '#5a8aff', { seed: 1620 }); blob(g, x, y - 18 + bob, 12, 12, '#f0c8a0', { seed: 1621 }); poly(g, x, y - 30 + bob, [[-14, 0], [14, 0], [10, -10], [-10, -10]], '#2a2230', { seed: 1622 }); blob(g, x, y - 8 + bob, 10, 6, '#fffdf4', { seed: 1623, line: 1.5 }) }
  else if (F.id === 'puffer') { const pf = 15 + Math.abs(Math.sin(t * 1.5)) * 6; blob(g, x, y - 6 + bob, pf, pf, '#ffd23a', { seed: 1624 }); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ink(g, [[x + Math.cos(a) * pf, y - 6 + bob + Math.sin(a) * pf], [x + Math.cos(a) * (pf + 6), y - 6 + bob + Math.sin(a) * (pf + 6)]], 2) } }
  else if (F.id === 'hermit') { blob(g, x + 4, y - 4 + bob, 18, 16, '#c8a07a', { seed: 1625 }); g.save(); g.beginPath(); g.arc(x + 4, y - 4 + bob, 10, 0, 5); g.strokeStyle = '#8a6a4a'; g.lineWidth = 2; g.stroke(); g.restore(); blob(g, x - 14, y + 4 + bob, 9, 7, '#e8503a', { seed: 1626 }) }
  else if (F.id === 'seahorse') { ink(g, [[x, y + 16], [x + 6, y + 6], [x, y - 6], [x + 4, y - 20]], 7, '#ff8ab8'); blob(g, x + 6, y - 24 + bob, 9, 7, '#ff8ab8', { seed: 1627 }); poly(g, x + 14, y - 24 + bob, [[0, -2], [8, 0], [0, 3]], '#ff8ab8', { seed: 1628, line: 1.5 }) }
  else if (F.id === 'clamguard') { blob(g, x, y - 4 + bob, 16, 16, '#fff4f8', { seed: 1690 }); blob(g, x - 5, y - 9 + bob, 5, 4, '#ffffff', { seed: 1691, line: 0 }); poly(g, x, y - 22 + bob, [[-12, 4], [12, 4], [10, -6], [0, -12], [-10, -6]], '#ffd23a', { seed: 1692 }); ink(g, [[x + 16, y + 16], [x + 18, y - 34]], 3, '#8a6a4a'); poly(g, x + 18, y - 38, [[-5, 4], [5, 4], [0, -10]], '#c8c8d8', { seed: 1693 }) }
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
  if (nd.kind === 'rush') { poly(g, x, y + 16, [[-46, 8], [46, 8], [40, -40], [-40, -40]], '#e4d4c4', { seed: 1700, line: 3 }); for (let k = -1; k <= 1; k++) { g.save(); g.beginPath(); g.arc(x + k * 26, y - 6, 10, Math.PI, 0); g.lineTo(x + k * 26 + 10, y + 20); g.lineTo(x + k * 26 - 10, y + 20); g.closePath(); g.fillStyle = '#5a4a6a'; g.fill(); g.restore() } for (const s2 of [-1, 1]) { ink(g, [[x + s2 * 40, y - 40], [x + s2 * 40, y - 70]], 2); poly(g, x + s2 * 40 + 10, y - 64, [[-10, -6], [10, 0], [-10, 6]], '#ff6ab0', { seed: 1701 + s2, line: 1.5 }) } words(g, 'RUSH', x, y - 52 + bob, 16, '#ffd23a') }
  if (nd.kind === 'dock') { poly(g, x, y + 18, [[-40, -6], [40, -6], [40, 6], [-40, 6]], '#a8703a', { seed: 1600, line: 2.5 }); for (const s2 of [-30, 30]) ink(g, [[x + s2, y + 24], [x + s2, y + 40]], 4, '#6a4a2a'); g.save(); g.translate(x, y - 6 + bob); blob(g, 0, 0, 36, 18, '#ffd23a', { seed: 1601, line: 3 }); poly(g, 4, -16, [[-10, 0], [10, 0], [8, -14], [-8, -14]], '#ffd23a', { seed: 1602, line: 2.5 }); ink(g, [[6, -30], [6, -40], [14, -40]], 3); for (let k = -1; k <= 1; k++) { blob(g, k * 16, 0, 6, 6, '#8ad8ff', { seed: 1603 + k, line: 2 }) } poly(g, -38, 0, [[0, -8], [-10, -12], [-10, 12], [0, 8]], '#e8b020', { seed: 1606, line: 2 }); g.restore(); words(g, nd.to === 'sea' ? 'DIVE!' : 'UP!', x, y - 50 + bob, 16, '#5ab8ff') }
  if (nd.kind === 'shop' && nd.sea) { g.save(); g.translate(x, y); blob(g, 0, 6, 44, 18, '#ff9ab8', { seed: 1610, line: 3 }); g.beginPath(); g.moveTo(-44, 0); g.quadraticCurveTo(0, -70 - Math.sin(t * 2) * 6, 44, 0); g.closePath(); g.fillStyle = '#ffb8d0'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a2230'; g.stroke(); for (let k = -2; k <= 2; k++) ink(g, [[0, -2], [k * 18, -40 + Math.abs(k) * 8]], 1.5, '#e88aa8'); blob(g, 0, -4, 12, 12, '#fff4f8', { seed: 1611, line: 2 }); g.restore(); words(g, 'SHOP', x, y + 34, 14, '#fffdf4') }
  if (nd.kind === 'shop' && !nd.sea) { poly(g, x, y + 10, [[-36, 10], [36, 10], [30, -30], [-30, -30]], '#e8d0a0', { seed: 731 }); poly(g, x, y - 20, [[-44, 0], [0, -40], [44, 0]], '#e8504a', { seed: 732 }); words(g, 'SHOP', x, y - 2, 18) }
  if (nd.id === 'reef') { for (let k = -1; k <= 1; k++) ink(g, [[x + k * 22, y + 16], [x + k * 22 + 6, y - 6], [x + k * 22 - 4, y - 24 + bob]], 6, ['#ff7a8a', '#ffa05a', '#ff8ad8'][k + 1]); blob(g, x + 30, y - 30 + bob, 12, 7, '#ffb03a', { seed: 1680, line: 2 }); poly(g, x + 42, y - 30 + bob, [[0, 0], [8, -6], [8, 6]], '#ffb03a', { seed: 1681, line: 1.5 }) }
  if (nd.id === 'stampede') { ink(g, [[x - 6, y + 16], [x + 2, y + 2], [x - 4, y - 10]], 7, '#ff8ab8'); blob(g, x + 2, y - 18 + bob, 12, 12, '#ff8ab8', { seed: 1682 }); ink(g, [[x + 6, y - 28 + bob], [x + 10, y - 40 + bob]], 6, '#ff8ab8'); blob(g, x + 16, y - 44 + bob, 9, 7, '#ff8ab8', { seed: 1683 }); dot(g, x + 18, y - 46 + bob, 2) }
  if (nd.kind === 'run' && !nd.sea) { for (let k = -1; k <= 1; k++) { ink(g, [[x + k * 26, y + 20], [x + k * 26, y - 6]], 4); blob(g, x + k * 26, y - 22 + bob, 18, 22, '#5a9a4a', { seed: 733 + k, line: 2.5 }) } }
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
function Shop({ S, save, players, onBack, sea }) {
  return (
    <div className={styles.panel}>
      <h2>{sea ? 'The Clam Shop' : 'The Sharpener Shop'} <small>{S.coins} coins</small></h2>
      <p className={styles.small}>{sea ? 'Treasures from the Sunken City! Everything you buy works everywhere.' : 'Get coins from the gold coins in Doodle Woods and from beating each boss for the first time.'}</p>
      <h3>Shots</h3>
      <div className={styles.shopGrid}>{SHOTS.filter(s => !!s.sea === !!sea && (!s.secret || UNLOCK_ALL || S.shots.includes(s.id))).map(s => { const own = S.shots.includes(s.id); return (
        <div key={s.id} className={styles.item}><b>{s.name}</b><small>{s.desc}</small>
          {own ? <div className={styles.row}>{Array.from({ length: players }, (_, k) => <button key={k} className={S.equip.shots[k] === s.id ? styles.big : styles.ghost} onClick={() => save(n => { n.equip = { ...n.equip, shots: n.equip.shots.map((x, j) => (j === k ? s.id : x)) } })}>{S.equip.shots[k] === s.id ? `P${k + 1} using` : `P${k + 1} use`}</button>)}</div>
            : <button className={styles.big} disabled={S.coins < s.price} onClick={() => { sfx('win'); save(n => { n.coins -= s.price; n.shots = [...n.shots, s.id] }) }}>Buy: {s.price} coins</button>}
        </div>) })}</div>
      <h3>Charms (pick one)</h3>
      <div className={styles.shopGrid}>{CHARMS.filter(c => !!c.sea === !!sea).map(c => { const own = S.charms.includes(c.id); return (
        <div key={c.id} className={styles.item}><b>{c.name}</b><small>{c.desc}</small>
          {own ? <button className={S.equip.charm === c.id ? styles.big : styles.ghost} onClick={() => save(n => { n.equip = { ...n.equip, charm: n.equip.charm === c.id ? null : c.id } })}>{S.equip.charm === c.id ? 'Wearing' : 'Wear'}</button>
            : <button className={styles.big} disabled={S.coins < c.price} onClick={() => { sfx('win'); save(n => { n.coins -= c.price; n.charms = [...n.charms, c.id] }) }}>Buy: {c.price} coins</button>}
        </div>) })}</div>
      <button className={styles.ghost} onClick={onBack}>Back to the map</button>
    </div>
  )
}
