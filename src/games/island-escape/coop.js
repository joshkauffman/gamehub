// ── Island Escape: 2-player co-op with a room code ────────────────────
// One player HOSTS their island and gets a 4-letter code; the other JOINS
// with it. Like the other online games here, PeerJS's free broker is only
// used for the handshake, then the two browsers talk directly.
//
// Each player runs their own copy of the host's island. What's shared:
// where you both are, trees/rocks/bushes that get used up, everything either
// of you builds, the time of day, items you send each other, and TASKS.
// Each player keeps their own backpack, skills and health.
import Peer from 'peerjs'
import { ITEMS, CREATURES, ISLANDS, RECIPES } from './data.js'
import { NODE, give, take, count, islandAt, emit, addXp } from './world.js'

// ── the connection ──
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I: easier to read aloud
const PREFIX = 'island-escape-'
const randomCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')

// A link is the same shape for host and guest: send(), and handlers you can swap later.
export function hostLink({ onReady, onError }) {
  const L = { role: 'host', conn: null, on: {}, send(m) { if (L.conn?.open) L.conn.send(m) }, close() { L.conn?.close(); peer?.destroy() } }
  let peer = null
  const attempt = (left) => {
    const code = randomCode(), p = new Peer(PREFIX + code)
    peer = p
    p.on('open', () => { L.code = code; onReady?.(code) })
    p.on('error', (err) => { if (err.type === 'unavailable-id' && left > 0) { p.destroy(); attempt(left - 1) } else onError?.(err) })
    p.on('connection', (conn) => {
      if (L.conn?.open) { conn.on('open', () => { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 500) }); return } // only 2 players
      conn.on('open', () => { L.conn = conn; L.on.join?.() })
      conn.on('data', (m) => L.on.msg?.(m))
      conn.on('close', () => { if (L.conn === conn) { L.conn = null; L.on.leave?.() } })
    })
  }
  attempt(3)
  return L
}
export function joinLink(code, { onOpen, onError }) {
  const L = { role: 'guest', conn: null, on: {}, send(m) { if (L.conn?.open) L.conn.send(m) }, close() { L.conn?.close(); peer.destroy() } }
  const peer = new Peer()
  peer.on('open', () => {
    const conn = peer.connect(PREFIX + code.trim().toUpperCase(), { reliable: true })
    conn.on('open', () => { L.conn = conn; onOpen?.() })
    conn.on('data', (m) => L.on.msg?.(m))
    conn.on('close', () => { L.conn = null; L.on.leave?.() })
  })
  peer.on('error', (err) => onError?.(err))
  return L
}

// What the host sends a guest: the island, but not the host's own backpack or skills.
export function shareSave(save, p) {
  const { inv, hotbar, sel, armor, xp, stats, spawn, bag, deaths, ...rest } = save // eslint-disable-line no-unused-vars
  return { ...JSON.parse(JSON.stringify(rest)), hostPos: { x: p.x, z: p.z } }
}
// The guest's copy: the host's island + a fresh backpack, standing next to the host.
export function guestSave(shared, fresh) {
  const { hostPos, ...rest } = shared
  return { ...fresh, ...rest, inv: {}, hotbar: [null, null, null, null, null, null, null, null], sel: 0, armor: null, xp: fresh.xp, stats: { ...fresh.stats }, spawn: null, bag: null, deaths: 0, intro: true, pos: { x: hostPos.x + 2, z: hostPos.z + 2 }, __coopGuest: true }
}

// ── tasks you give each other ──
export const TASK_KINDS = {
  gather: { icon: '🧺', name: 'Collect', needs: 'item', amount: true },
  craft: { icon: '🔨', name: 'Craft', needs: 'tool' },
  build: { icon: '🏗️', name: 'Build', needs: 'build' },
  fish: { icon: '🎣', name: 'Catch fish', amount: true },
  hunt: { icon: '⚔️', name: 'Defeat', needs: 'creature', amount: true },
  explore: { icon: '🧭', name: 'Go to', needs: 'island' },
  bring: { icon: '🎁', name: 'Bring me', needs: 'item', amount: true },
  custom: { icon: '✏️', name: 'Something else', needs: 'text' },
}
const GATHER = ['wood', 'stick', 'stone', 'flint', 'fiber', 'rope', 'hide', 'berries', 'coconut', 'rawfish', 'rawmeat', 'cookedfish', 'cookedmeat', 'egg', 'shell', 'copperore', 'ironore', 'copperbar', 'ironbar', 'wool', 'coral', 'pearl', 'carrot', 'melon', 'gold', 'feather', 'crystal']
export const PICKS = {
  item: GATHER.filter(id => ITEMS[id]),
  tool: RECIPES.map(r => r.out[0]).filter(id => ITEMS[id] && ITEMS[id].kind !== 'build' && ITEMS[id].kind !== 'res').filter((id, i, a) => a.indexOf(id) === i),
  build: Object.keys(ITEMS).filter(id => ITEMS[id].kind === 'build'),
  creature: ['any', ...Object.keys(CREATURES).filter(k => !CREATURES[k].boss && !['sheep', 'chicken', 'penguin', 'camel'].includes(k))],
  island: Object.keys(ISLANDS),
}
export function pickName(kind, id) {
  if (kind === 'creature') return id === 'any' ? 'any creature' : CREATURES[id]?.name
  if (kind === 'island') return ISLANDS[id]?.name
  return ITEMS[id] ? `${ITEMS[id].icon} ${ITEMS[id].name}` : id
}
export function taskText(t) {
  const K = TASK_KINDS[t.kind]
  switch (t.kind) {
    case 'gather': return `Collect ${t.n} ${pickName('item', t.what)}`
    case 'craft': return `Craft a ${pickName('tool', t.what)}`
    case 'build': return `Build a ${pickName('build', t.what)}`
    case 'fish': return `Catch ${t.n} fish 🐟`
    case 'hunt': return `Defeat ${t.n} ${t.what === 'any' ? 'creatures' : (CREATURES[t.what]?.name || t.what) + (t.n > 1 ? 's' : '')}`
    case 'explore': return `Go to ${pickName('island', t.what)}`
    case 'bring': return `Bring me ${t.n} ${pickName('item', t.what)}`
    default: return `${K?.icon || ''} ${t.text}`
  }
}
export const taskGoal = (t) => (TASK_KINDS[t.kind]?.amount ? t.n : 1)

// ── the co-op session, attached to a running world ──
// role: 'host' | 'guest'. ui(ev) gets { type: 'toast' | 'partner' | 'tasks' | 'left', ... }
export function attachCoop(w, link, ui, names = {}) {
  const me = link.role, them = me === 'host' ? 'guest' : 'host'
  const C = {
    me, them, link, names: { host: names.host || 'Player 1', guest: names.guest || 'Player 2' },
    partner: null, // { x, y, z, yaw, mode, held, t }
    connected: !!link.conn?.open,
    tasks: me === 'host' ? (w.save.coopTasks ||= []) : [],
    nextId: 1, posT: 0, timeT: 0, exploreT: 0,
  }
  const toast = (text, kind = '') => ui({ type: 'toast', text, kind })
  const saveTasks = () => { if (me === 'host') w.save.coopTasks = C.tasks; ui({ type: 'tasks' }) }
  const upsert = (t) => { const i = C.tasks.findIndex(x => x.id === t.id); if (i >= 0) C.tasks[i] = t; else C.tasks.push(t); saveTasks() }

  // ── incoming ──
  link.on.msg = (m) => {
    switch (m.t) {
      case 'pos': C.partner = { ...m, at: performance.now() }; break
      case 'node': { const n = w.nodes.find(q => Math.abs(q.x - m.x) < 0.05 && Math.abs(q.z - m.z) < 0.05); if (n && n.alive) { n.alive = false; n.t = NODE[n.kind].respawn; if (n.planted) n.gone = true; w.coopNodeT = 0 } break }
      case 'struct': { if (!w.save.structures.some(o => o.coopId === m.o.coopId)) w.save.structures.push({ ...m.o }); break }
      case 'time': if (me === 'guest') { w.save.time = m.time; w.save.day = m.day } break
      case 'task': {
        const before = C.tasks.find(x => x.id === m.task.id)
        upsert(m.task)
        if (!before && m.task.to === me) { toast(`📋 ${C.names[them]} gave you a task: ${taskText(m.task)}`, 'level'); ui({ type: 'sfx', name: 'levelUp' }) }
        if (m.task.done && !before?.done && m.task.from === me) { toast(`✅ ${C.names[them]} finished your task: ${taskText(m.task)}!`, 'level'); ui({ type: 'sfx', name: 'fanfare' }) }
        break
      }
      case 'taskDel': C.tasks = C.tasks.filter(x => x.id !== m.id); saveTasks(); break
      case 'tasks': if (me === 'guest') { C.tasks = m.tasks; saveTasks() } break
      case 'gift': {
        for (const [id, n] of Object.entries(m.items)) if (ITEMS[id]) give(w, id, n, true)
        toast(`🎁 ${C.names[them]} sent you ${Object.entries(m.items).map(([id, n]) => `${n} ${ITEMS[id]?.icon} ${ITEMS[id]?.name}`).join(', ')}!`, 'got'); ui({ type: 'sfx', name: 'pickup' })
        break
      }
      case 'wave': toast(`👋 ${C.names[them]}: ${m.text}`, 'msg'); ui({ type: 'sfx', name: 'click' }); break
      case 'names': Object.assign(C.names, m.names); ui({ type: 'tasks' }); break
      case 'bye': link.on.leave?.(); break
      case 'hello': if (m.name) { C.names.guest = m.name; link.send({ t: 'names', names: { guest: m.name } }) } break
      default: break
    }
  }
  const bye = () => link.send({ t: 'bye' })
  if (typeof window !== 'undefined') window.addEventListener('pagehide', bye)
  C.detach = () => { bye(); window.removeEventListener('pagehide', bye) }
  link.on.leave = () => { if (C.gone) return; C.gone = true; setTimeout(() => { C.gone = false }, 1000); C.connected = false; C.partner = null; toast(`👋 ${C.names[them]} left the island.`, 'msg'); ui({ type: 'left' }) }
  link.on.join = () => {
    // a (new) friend joined the host's island mid-game
    C.connected = true
    link.send({ t: 'welcome', save: shareSave(w.save, w.p), names: C.names })
    link.send({ t: 'tasks', tasks: C.tasks })
    toast(`👫 ${C.names.guest} joined your island!`, 'level'); ui({ type: 'sfx', name: 'fanfare' })
  }
  if (me === 'host' && C.connected) link.send({ t: 'tasks', tasks: C.tasks })

  // ── things that happen in MY world ──
  let lastStructs = w.save.structures.length
  C.onEvents = (events) => {
    for (const ev of events) {
      if (ev.type === 'harvest' || ev.type === 'pickup') {
        // tell them this tree/rock/bush is used up (pickups don't carry a spot, so look for the node that just died)
        let { x, z } = ev
        if (x == null) { const n = w.nodes.filter(q => !q.alive && q.t > NODE[q.kind].respawn - 0.5).sort((a, b) => Math.hypot(a.x - w.p.x, a.z - w.p.z) - Math.hypot(b.x - w.p.x, b.z - w.p.z))[0]; if (n) { x = n.x; z = n.z } }
        if (x != null) link.send({ t: 'node', x, z })
      }
      // task progress
      for (const t of C.tasks) {
        if (t.to !== me || t.done) continue
        let add = 0
        if (t.kind === 'gather' && ev.type === 'got' && ev.id === t.what) add = ev.n
        if (t.kind === 'craft' && ev.type === 'crafted' && ev.id === t.what) add = 1
        if (t.kind === 'build' && ev.type === 'placed' && ev.id === t.what) add = 1
        if (t.kind === 'fish' && ev.type === 'caught') add = 1
        if (t.kind === 'hunt' && ev.type === 'killed' && (t.what === 'any' || ev.creature === t.what)) add = 1
        if (add) progress(t, add)
      }
    }
    // share anything new I built
    const S = w.save.structures
    if (S.length > lastStructs) for (const o of S.slice(lastStructs)) { if (!o.coopId) { o.coopId = me + ':' + Math.random().toString(36).slice(2, 9); link.send({ t: 'struct', o }) } }
    lastStructs = S.length
  }
  function progress(t, add) {
    t.progress = Math.min(taskGoal(t), (t.progress || 0) + add)
    if (t.progress >= taskGoal(t)) finish(t)
    else { link.send({ t: 'task', task: t }); saveTasks() }
  }
  function finish(t) {
    t.done = true; t.progress = taskGoal(t)
    give(w, 'gold', 3, true); addXp(w, 'crafting', 10)
    toast(`✅ Task done: ${taskText(t)}! You earned 🪙 3 gold.`, 'level'); ui({ type: 'sfx', name: 'fanfare' })
    emit(w, 'coopTaskDone', { id: t.id })
    link.send({ t: 'task', task: t }); saveTasks()
  }

  // ── every frame ──
  C.tick = (dt) => {
    C.posT -= dt; C.timeT -= dt; C.exploreT -= dt
    if (C.posT <= 0) { C.posT = 0.1; const p = w.p, b = w.boat || w.plane; link.send({ t: 'pos', x: b ? b.x : p.x, y: w.plane ? w.plane.y : b ? 0.3 : p.y, z: b ? b.z : p.z, yaw: b ? b.yaw : p.yaw, mode: w.mode, moving: Math.hypot(p.vx, p.vz) > 1 }) }
    if (me === 'host' && C.timeT <= 0) { C.timeT = 2; link.send({ t: 'time', time: w.save.time, day: w.save.day }) }
    if (C.exploreT <= 0) { C.exploreT = 1; const here = islandAt(w.p.x, w.p.z); for (const t of C.tasks) if (t.to === me && !t.done && t.kind === 'explore' && here === t.what) finish(t) }
    C.connected = !!link.conn?.open
  }

  // ── things the player does from the Tasks panel ──
  C.assign = (task) => { const t = { id: me + '-' + Date.now() + '-' + C.nextId++, from: me, to: them, progress: 0, done: false, ...task }; upsert(t); link.send({ t: 'task', task: t }); return t }
  C.markDone = (t) => { if (t.to === me && !t.done) finish(t) }
  C.remove = (t) => { C.tasks = C.tasks.filter(x => x.id !== t.id); link.send({ t: 'taskDel', id: t.id }); saveTasks() }
  C.sendItems = (id, n) => {
    if (!ITEMS[id] || n <= 0 || count(w.save, id) < n) return false
    if (!w.dev) take(w, id, n)
    link.send({ t: 'gift', items: { [id]: n } })
    for (const t of C.tasks) if (t.to === me && !t.done && t.kind === 'bring' && t.what === id) progress(t, n)
    toast(`🎁 You sent ${n} ${ITEMS[id].icon} ${ITEMS[id].name} to ${C.names[them]}.`, 'got')
    return true
  }
  C.wave = (text) => { link.send({ t: 'wave', text }); toast(`👋 You: ${text}`, '') }
  C.setName = (name) => { C.names[me] = name || C.names[me]; link.send({ t: 'names', names: { [me]: C.names[me] } }) }
  return C
}
