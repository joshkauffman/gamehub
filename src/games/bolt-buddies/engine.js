// ── Bolt Buddies: the running game (input, cameras, effects, online, saving) ──
import * as S from './sim.js'
import { createRenderer, render, drawMinimap } from './draw.js'
import { T, MAIN, BUILD_ORDER, BUILDINGS, PIECES, VEHICLES, animal } from './data.js'
import { HARVEST } from './world.js'

export const SAVE_KEY = 'bolt-buddies-save-v1'
const KEYS = {
  solo: { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], use: ['Space', 'Enter'], veh: ['KeyF'], build: ['KeyB'], prev: ['KeyQ'], next: ['KeyE'] },
  p1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], use: ['Space'], veh: ['KeyF'], build: ['KeyB'], prev: ['KeyQ'], next: ['KeyE'] },
  p2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], use: ['Enter'], veh: ['ShiftRight'], build: ['Slash'], prev: ['Comma'], next: ['Period'] },
}
const FX_COL = { tree: '#6a4424', pine: '#2a6a44', palm: '#8a6a44', cactus: '#3a8a3a', rock: '#8a8480', scrap: '#a8a8b0', bush: '#3a8a3a', crystal: '#6ae8ff' }

export function startBolt(container, settings, cb) {
  const net = settings.net || null
  const isGuest = settings.role === 'guest', isHost = settings.role === 'host'
  const canvas = document.createElement('canvas'); canvas.style.display = 'block'; canvas.style.width = '100%'; canvas.style.height = '100%'
  container.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const DPR = Math.min(2, window.devicePixelRatio || 1)
  const resize = () => { canvas.width = container.clientWidth * DPR; canvas.height = container.clientHeight * DPR }
  resize(); window.addEventListener('resize', resize)

  let G, R
  const local = settings.role === 'local2' ? [0, 1] : [settings.me ?? 0]
  const keysets = settings.role === 'local2' ? [KEYS.p1, KEYS.p2] : [KEYS.solo]
  function boot(game) {
    G = game; R = createRenderer(G.world)
    explored = G.teams.map(() => new Uint8Array(32 * 32))
    cams = G.players.map(p => ({ x: p.x, y: p.y }))
    cb.onWorld?.({ worldNo: G.worldNo, mode: G.mode })
  }
  let explored = [], cams = []
  if (settings.save) boot(S.loadGame(settings.save))
  else if (!isGuest) boot(S.createGame({ seed: settings.seed, worldNo: settings.worldNo || 1, mode: settings.vs || 'coop', players: settings.players }))

  // ── input ──
  const keys = new Set(), pressed = new Set()
  const panelOpen = new Set()
  const onKey = (e, down) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Slash'].includes(e.code)) e.preventDefault()
    if (down) { if (!e.repeat) pressed.add(e.code); keys.add(e.code); if (e.code === 'Escape' || e.code === 'KeyP') cb.onPause?.(); if (e.code === 'KeyM' || e.code === 'Tab') cb.onMap?.() }
    else keys.delete(e.code)
  }
  const kd = e => onKey(e, true), ku = e => onKey(e, false), blur = () => keys.clear()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur)
  const padPrev = [[], []]
  function readInput(k) {
    const ks = keysets[k], has = l => l.some(c => keys.has(c)), hit = l => l.some(c => pressed.has(c))
    let mx = (has(ks.right) ? 1 : 0) - (has(ks.left) ? 1 : 0), my = (has(ks.down) ? 1 : 0) - (has(ks.up) ? 1 : 0)
    const out = { mx, my, use: hit(ks.use), veh: hit(ks.veh), build: hit(ks.build), prev: hit(ks.prev), next: hit(ks.next) }
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []
    const p = pads[settings.role === 'local2' ? k : 0]
    if (p) {
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0
      if (Math.hypot(ax, ay) > 0.2) { out.mx = ax; out.my = ay }
      const b = i => p.buttons[i]?.pressed && !padPrev[k][i]
      if (b(0)) out.use = true; if (b(2)) out.veh = true; if (b(3)) out.build = true; if (b(4)) out.prev = true; if (b(5)) out.next = true
      if (b(9)) cb.onPause?.()
      padPrev[k] = p.buttons.map(q => q.pressed)
    }
    return out
  }

  // ── effects (turn sim events into particles) ──
  const fx = []
  const addFx = (f) => { f.age = 0; fx.push(f); if (fx.length > 260) fx.shift() }
  function consumeFx(list) {
    for (const e of list) {
      if (e.k === 'pop') addFx({ k: 'pop', x: e.x, y: e.y, text: e.text, color: e.color, life: 1.5 })
      else if (e.k === 'chip' || e.k === 'break') { const n = e.k === 'break' ? 10 : 4; for (let i = 0; i < n; i++) addFx({ k: 'part', x: e.x, y: e.y - 0.3, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5, size: 3 + Math.random() * 3, color: FX_COL[e.t] || '#aaa', life: 0.6 }) }
      else if (e.k === 'boom') { for (let i = 0; i < (e.big ? 40 : 14); i++) addFx({ k: 'part', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 4, size: 3 + Math.random() * 4, color: ['#ff8a2a', '#ffd23f', '#888', '#c87a3a'][i % 4], life: 0.8 }); addFx({ k: 'ring', x: e.x, y: e.y, r0: 0.2, r1: e.big ? 4 : 1.5, color: '#ffb04a', life: 0.4 }) }
      else if (e.k === 'sparkle') for (let i = 0; i < (e.big ? 30 : 14); i++) addFx({ k: 'part', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 4, vy: -1 - Math.random() * 3, size: 3, color: ['#ffd23f', '#fff', '#ff6ad5', '#29c4ff'][i % 4], life: 1 })
      else if (e.k === 'scan') { addFx({ k: 'ring', x: e.x, y: e.y, r0: 0.2, r1: 2.5, color: '#29c4ff', life: 0.7 }); addFx({ k: 'ring', x: e.x, y: e.y, r0: 0.1, r1: 1.6, color: '#7dff9a', life: 0.5 }) }
      else if (e.k === 'shock') addFx({ k: 'ring', x: e.x, y: e.y, r0: 0.5, r1: e.r, color: '#ff5a4f', life: 0.45 })
      else if (e.k === 'poof') addFx({ k: 'ring', x: e.x, y: e.y, r0: 0.1, r1: 1.8, color: '#ffffff', life: 0.4 })
      else if (e.k === 'build') { addFx({ k: 'ring', x: e.x, y: e.y, r0: 0.3, r1: e.size * 1.2, color: '#7dff9a', life: 0.5 }); for (let i = 0; i < 16; i++) addFx({ k: 'part', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, size: 4, color: '#c8a070', life: 0.7 }) }
      else if (e.k === 'swing') addFx({ k: 'swing', x: e.x, y: e.y, life: 0.18 })
      else if (e.k === 'ouch') addFx({ k: 'pop', x: e.x, y: e.y - 0.8, text: 'Ouch!', color: '#ff8a8a', life: 1 })
      else if (e.k === 'chomp') addFx({ k: 'pop', x: e.x, y: e.y - 0.5, text: '💥', color: '#fff', life: 0.5 })
      else if (e.k === 'zapHit') for (let i = 0; i < 5; i++) addFx({ k: 'part', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, size: 2.5, color: '#fff36a', life: 0.3 })
    }
  }

  // ── online ──
  const remote = new Map() // guest player index → { at }
  let netFx = [], netMsgs = [], sendT = 0, guestLog = new Map()
  const snapEnt = (list, f) => list.map(f)
  const r2 = v => Math.round(v * 100) / 100
  function hostSnapshot() {
    return {
      t: 'snap', T: r2(G.t),
      players: G.players.map(p => [r2(p.x), r2(p.y), r2(p.dir), p.hp, p.ko > 0 ? 1 : 0, p.vehicle || 0, p.moving, r2(p.step), p.build ? 1 : 0, p.buildSel, p.fx.giant > 0 ? 1 : 0, p.fx.tiny > 0 ? 1 : 0, p.hurtT > 0 ? 1 : 0, p.attackT > 0 ? r2(p.attackT) : 0]),
      robots: snapEnt(G.robots, r => [r.id, r2(r.x), r2(r.y), r2(r.dir || 0), r.moving || 0, r.hp, r.maxHp, r.owner, r.team, r.parts]),
      monsters: snapEnt(G.monsters, m => [m.id, r2(m.x), r2(m.y), r2(m.dir || 0), m.moving || 0, m.hp, m.maxHp, m.owner, m.team, m.parts, m.name]),
      enemies: snapEnt(G.enemies, e => [e.id, e.type, r2(e.x), r2(e.y), e.hp, e.maxHp, e.hurtT > 0 ? 1 : 0]),
      animals: snapEnt(G.animals, a => [a.id, a.type, r2(a.x), r2(a.y), r2(a.dir || 0), a.moving || 0, a.secret ? 1 : 0]),
      shots: G.shots.map(s => [r2(s.x), r2(s.y), r2(s.vx), r2(s.vy), s.kind]),
      vehicles: G.vehicles.map(v => [v.id, v.type, r2(v.x), r2(v.y), r2(v.dir), v.rider ?? -1, v.team, r2(v.speed)]),
      boss: G.boss ? [r2(G.boss.x), r2(G.boss.y), G.boss.hp, G.boss.maxHp, G.boss.hurtT > 0 ? 1 : 0, G.boss.stomp ? [r2(G.boss.stomp.x), r2(G.boss.stomp.y), r2(G.boss.stomp.t)] : 0] : 0,
      teams: G.teams, global: G.global, launch: G.launch, winner: G.winner, bossDone: G.bossDone, vaultOpen: G.vaultOpen, pressed: G.pressed,
    }
  }
  function applySnapshot(m) {
    G.t = m.T
    m.players.forEach((a, k) => {
      const p = G.players[k]; if (!p) return
      if (k !== settings.me) { p.tx = a[0]; p.ty = a[1]; p.dir = a[2]; p.moving = a[6]; p.step = a[7]; p.build = !!a[8]; p.buildSel = a[9] }
      p.hp = a[3]; p.ko = a[4] ? 1 : 0; p.vehicle = a[5] || null; p.fx = { giant: a[10], tiny: a[11] }; p.hurtT = a[12] ? 0.5 : 0; if (k !== settings.me) p.attackT = a[13]
      if (k === settings.me && (Math.hypot(p.x - a[0], p.y - a[1]) > 6 || a[4])) { p.x = a[0]; p.y = a[1] } // teleports, knockouts
    })
    const sync = (list, rows, make, upd) => { const byId = new Map(list.map(e => [e.id, e])); const out = []; for (const r of rows) { const e = byId.get(r[0]) || make(r); upd(e, r); out.push(e) } return out }
    G.robots = sync(G.robots, m.robots, r => ({ id: r[0], kind: 'robot', x: r[1], y: r[2] }), (e, r) => { e.tx = r[1]; e.ty = r[2]; e.dir = r[3]; e.moving = r[4]; e.hp = r[5]; e.maxHp = r[6]; e.owner = r[7]; e.team = r[8]; e.parts = r[9] })
    G.monsters = sync(G.monsters, m.monsters, r => ({ id: r[0], kind: 'monster', x: r[1], y: r[2] }), (e, r) => { e.tx = r[1]; e.ty = r[2]; e.dir = r[3]; e.moving = r[4]; e.hp = r[5]; e.maxHp = r[6]; e.owner = r[7]; e.team = r[8]; e.parts = r[9]; e.name = r[10] })
    G.enemies = sync(G.enemies, m.enemies, r => ({ id: r[0], kind: 'enemy', x: r[2], y: r[3] }), (e, r) => { e.type = r[1]; e.tx = r[2]; e.ty = r[3]; e.hp = r[4]; e.maxHp = r[5]; e.hurtT = r[6] ? 0.2 : 0 })
    G.animals = sync(G.animals, m.animals, r => ({ id: r[0], kind: 'animal', x: r[2], y: r[3] }), (e, r) => { e.type = r[1]; e.tx = r[2]; e.ty = r[3]; e.dir = r[4]; e.moving = r[5]; e.secret = !!r[6] })
    G.shots = m.shots.map(s => ({ x: s[0], y: s[1], vx: s[2], vy: s[3], kind: s[4] }))
    G.vehicles = sync(G.vehicles, m.vehicles, r => ({ id: r[0], x: r[2], y: r[3] }), (e, r) => { e.type = r[1]; const mine = r[5] === settings.me; if (!mine) { e.tx = r[2]; e.ty = r[3]; e.dir = r[4] } e.rider = r[5] < 0 ? null : r[5]; e.team = r[6]; e.speed = mine ? e.speed || 0 : r[7]; e.r = e.type === 'boat' ? 0.6 : 0.5 })
    G.boss = m.boss ? { ...(G.boss || {}), kind: 'boss', tx: m.boss[0], ty: m.boss[1], x: G.boss?.x ?? m.boss[0], y: G.boss?.y ?? m.boss[1], hp: m.boss[2], maxHp: m.boss[3], hurtT: m.boss[4] ? 0.2 : 0, stomp: m.boss[5] ? { x: m.boss[5][0], y: m.boss[5][1], t: m.boss[5][2] } : null, r: 1.2 } : null
    G.teams = m.teams; G.global = m.global; G.launch = m.launch; G.winner = m.winner; G.bossDone = m.bossDone; G.vaultOpen = m.vaultOpen; G.pressed = m.pressed
  }
  const lerpAll = (dt) => { const k = Math.min(1, dt * 12); for (const l of [G.robots, G.monsters, G.enemies, G.animals, G.vehicles, G.players.filter(p => p.idx !== settings.me), G.boss ? [G.boss] : []]) for (const e of l) if (e.tx != null) { e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k } }
  let unlisten = null
  if (net) unlisten = net.listen((m) => {
    if (isHost) {
      const k = remote.get(m.from)?.idx
      if (m.t === 'p' && k != null) { const p = G.players[k]; p.x = m.x; p.y = m.y; p.dir = m.dir; p.moving = m.mv; p.step = m.st; if (p.vehicle && m.vx != null) { const v = G.vehicles.find(q => q.id === p.vehicle); if (v) { v.x = m.vx; v.y = m.vy; v.dir = m.vd; v.speed = m.vs } } }
      if (m.t === 'cmd' && k != null) hostCommand(k, m, m.from)
      if (m.t === 'gone') { const r = remote.get(m.from); if (r) cb.onMsg?.({ text: `👋 ${G.players[r.idx]?.name} left the game`, color: '#fff' }) }
    }
    if (isGuest) {
      if (m.t === 'init') { boot(S.createGame({ seed: m.seed, worldNo: m.worldNo, mode: m.mode, players: m.players })); for (const [i, o] of m.log) { if (o) G.world.objs.set(i, o); else G.world.objs.delete(i) } }
      if (!G) return
      if (m.t === 'snap') { applySnapshot(m); for (const [i, o] of m.log || []) { if (o) G.world.objs.set(i, o); else G.world.objs.delete(i) } consumeFx(m.fx || []); for (const msg of m.msgs || []) showMsg(msg) }
      if (m.t === 'panel') cb.onPanel?.({ panel: m.panel, player: settings.me })
      if (m.t === 'err') cb.onMsg?.({ text: m.text, color: '#ff8a8a' })
      if (m.t === 'gone' && m.from === 'host') cb.onMsg?.({ text: 'The host left the game.', color: '#ff8a8a' })
    }
  })
  if (isHost) for (const r of settings.roster || []) if (r.id !== 'host') remote.set(r.id, { idx: r.idx })
  if (isHost) for (const [id] of remote) net.send({ t: 'init', to: id, seed: G.seed, worldNo: G.worldNo, mode: G.mode, players: settings.players, log: G.log.map(e => [e.i, e.o]) })
  function hostCommand(k, m, from) {
    const p = G.players[k]
    let err = null
    if (m.c === 'use') { const panel = S.useAction(G, p); if (panel) net.send({ t: 'panel', to: from, panel }) }
    if (m.c === 'veh') S.toggleVehicle(G, p)
    if (m.c === 'build') { p.build = m.on; p.buildSel = m.sel }
    if (m.c === 'craft') err = S.craftRobot(G, p, m.parts)
    if (m.c === 'mix') err = S.mixMonster(G, p, m.parts)
    if (m.c === 'vehicle') err = S.buildVehicle(G, p, m.type, m.at)
    if (m.c === 'rocket') err = S.buildRocket(G, p)
    if (m.c === 'scrap') S.scrapRobot(G, m.id)
    if (m.c === 'free') S.freeMonster(G, m.id)
    if (err) net.send({ t: 'err', to: from, text: err })
  }
  // ── messages ──
  function showMsg(m) { cb.onMsg?.(m) }
  function flushMsgs() {
    for (const m of G.msgs) {
      if (m.to === 'all' || local.includes(m.to)) showMsg(m)
      if (isHost) netMsgs.push(m)
    }
    G.msgs.length = 0
  }

  // ── actions from the menus ──
  const anchorOf = (k) => { const p = G.players[k]; return { x: p.x, y: p.y } }
  const act = (k, c, extra = {}) => {
    if (isGuest) { net.send({ t: 'cmd', c, ...extra }); return null }
    const p = G.players[k]
    if (c === 'craft') return S.craftRobot(G, p, extra.parts)
    if (c === 'mix') return S.mixMonster(G, p, extra.parts)
    if (c === 'vehicle') return S.buildVehicle(G, p, extra.type, extra.at || anchorOf(k))
    if (c === 'rocket') return S.buildRocket(G, p)
    if (c === 'scrap') return S.scrapRobot(G, extra.id)
    if (c === 'free') return S.freeMonster(G, extra.id)
    return null
  }

  // ── main loop ──
  let raf = 0, last = performance.now(), hudT = 0, saveT = 0, paused = false, launching = false
  function tick(now) {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = Math.max(last, now)
    if (!G) { ctx.fillStyle = '#101018'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#fff'; ctx.font = `${20 * DPR}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('Joining your friend\'s world…', canvas.width / 2, canvas.height / 2); return }
    if (!paused) {
      local.forEach((k, li) => {
        const p = G.players[k]; if (!p) return
        const inp = readInput(li)
        if (panelOpen.has(k)) { inp.mx = inp.my = 0; inp.use = inp.veh = inp.build = false }
        S.drivePlayer(G, p, inp, dt)
        if (inp.build && !p.vehicle) { p.build = !p.build; if (isGuest) net.send({ t: 'cmd', c: 'build', on: p.build, sel: p.buildSel }) }
        if (p.build && (inp.prev || inp.next)) { p.buildSel = (p.buildSel + (inp.next ? 1 : -1) + BUILD_ORDER.length) % BUILD_ORDER.length; if (isGuest) net.send({ t: 'cmd', c: 'build', on: true, sel: p.buildSel }) }
        if (inp.use) {
          if (isGuest) net.send({ t: 'cmd', c: 'use' })
          else { const panel = S.useAction(G, p); if (panel) { panelOpen.add(k); cb.onPanel?.({ panel, player: k }) } }
        }
        if (inp.veh) { if (isGuest) net.send({ t: 'cmd', c: 'veh' }); else S.toggleVehicle(G, p) }
      })
      pressed.clear()
      if (isGuest) {
        lerpAll(dt)
        const p = G.players[settings.me]
        sendT -= dt
        if (sendT <= 0) { sendT = 1 / 15; const v = p.vehicle && G.vehicles.find(q => q.id === p.vehicle); net.send({ t: 'p', x: p.x, y: p.y, dir: p.dir, mv: p.moving, st: p.step, ...(v ? { vx: v.x, vy: v.y, vd: v.dir, vs: v.speed } : {}) }) }
      } else {
        S.update(G, dt)
        if (isHost) netFx.push(...G.fx)
        consumeFx(G.fx); G.fx.length = 0
        flushMsgs()
        if (isHost) {
          sendT -= dt
          if (sendT <= 0) {
            sendT = 1 / 12
            const snap = hostSnapshot()
            for (const [id, r] of remote) {
              const from = guestLog.get(id) || 0
              const log = G.log.filter(e => e.s > from).map(e => [e.i, e.o]); guestLog.set(id, G.logSeq)
              net.send({ ...snap, to: id, log, fx: netFx.slice(-40), msgs: netMsgs.filter(m => m.to === 'all' || m.to === r.idx) })
            }
            netFx = []; netMsgs = []
          }
        }
      }
      for (const f of fx) f.age += dt
      while (fx.length && fx[0].age > fx[0].life) fx.shift()
      for (let i = fx.length - 1; i >= 0; i--) if (fx[i].age > fx[i].life) fx.splice(i, 1)
      // exploring reveals the map
      for (const p of G.players) if (p.x < MAIN) { const ex = explored[p.team] || explored[0]; const cx = Math.floor(p.x / 4), cy = Math.floor(p.y / 4); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = cx + i, y = cy + j; if (x >= 0 && y >= 0 && x < 32 && y < 32 && i * i + j * j <= 5) ex[y * 32 + x] = 1 } }
      // rocket launch → next world
      if (G.launch?.done && !launching && !isGuest) {
        launching = true
        if (G.mode === 'versus') cb.onWin?.({ winner: G.winner, name: G.players[G.winner]?.name })
        else setTimeout(() => nextWorld(), 400)
      }
    }
    // ── draw ──
    const Wc = canvas.width, Hc = canvas.height
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    canvas.style.filter = G.global.rainbow > 0 ? `hue-rotate(${(G.t * 90) % 360}deg) saturate(1.4)` : ''
    const views = local.length === 2 ? [{ x: 0, y: 0, w: Wc / 2 - DPR, h: Hc }, { x: Wc / 2 + DPR, y: 0, w: Wc / 2 - DPR, h: Hc }] : [{ x: 0, y: 0, w: Wc, h: Hc }]
    local.forEach((k, li) => {
      const p = G.players[k], cam = cams[k] || (cams[k] = { x: p.x, y: p.y })
      const v = views[li]
      const z = Math.max(1.2, Math.min(2.6, Math.min(v.w / (24 * 32), v.h / (15 * 32)) * 1.0)) * (p.fx?.giant > 0 ? 0.8 : 1)
      cam.x += (p.x - cam.x) * Math.min(1, dt * 6); cam.y += (p.y - cam.y) * Math.min(1, dt * 6)
      if (Math.hypot(p.x - cam.x, p.y - cam.y) > 12) { cam.x = p.x; cam.y = p.y }
      // keep the camera inside a cave room
      if (p.x >= MAIN) { const r = G.world.rooms.find(q => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h); if (r) { cam.x = r.x + r.w / 2; cam.y = r.y + r.h / 2 } }
      const ghost = p.build ? S.buildGhost(G, p) : null
      render(ctx, R, G, v, cam, z * DPR, k, { fx, ghost })
      if (G.launch) drawLaunch(ctx, v, G.launch)
    })
    if (local.length === 2) { ctx.fillStyle = '#000'; ctx.fillRect(Wc / 2 - DPR, 0, DPR * 2, Hc) }
    // ── HUD ──
    hudT -= dt
    if (hudT <= 0) {
      hudT = 0.1
      cb.onHud?.({ worldNo: G.worldNo, mode: G.mode, split: local.length === 2, players: local.map(k => hudFor(k)), boss: G.boss && local.some(k => Math.hypot(G.players[k].x - G.boss.x, G.players[k].y - G.boss.y) < 22) ? { hp: G.boss.hp, maxHp: G.boss.maxHp } : null, launch: !!G.launch })
      const mm = cb.minimap?.()
      if (mm) mm.forEach((c, li) => c && drawMinimap(c.getContext('2d'), R, G, local[li], explored[G.players[local[li]].team] || explored[0], c.width, false))
      const big = cb.bigmap?.(); if (big) drawMinimap(big.getContext('2d'), R, G, local[0], explored[G.players[local[0]].team] || explored[0], big.width, true)
    }
    // ── save (local games) ──
    if (!net) { saveT -= dt; if (saveT <= 0) { saveT = 15; save() } }
  }
  function drawLaunch(g, v, L) {
    const cx = v.x + v.w / 2, t = L.t, y = v.y + v.h * 0.8 - Math.max(0, t - 2.5) ** 2 * 60 * DPR
    g.save()
    g.fillStyle = `rgba(255,255,255,${Math.min(0.6, Math.max(0, t - 5) * 0.5)})`; g.fillRect(v.x, v.y, v.w, v.h)
    g.font = `${90 * DPR}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (let k = 0; k < 14; k++) { g.fillStyle = ['#ff8a2a', '#ffd23f', '#fff'][k % 3]; g.beginPath(); g.arc(cx + (Math.random() - 0.5) * 40 * DPR, y + 60 * DPR + Math.random() * 80 * DPR, (8 + Math.random() * 14) * DPR, 0, 6.29); g.fill() }
    g.fillText('🚀', cx, y)
    g.font = `bold ${36 * DPR}px sans-serif`; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6 * DPR
    const text = t < 1 ? '3…' : t < 2 ? '2…' : t < 2.5 ? '1…' : 'BLAST OFF!'
    g.strokeText(text, cx, v.y + v.h * 0.25); g.fillText(text, cx, v.y + v.h * 0.25)
    g.restore()
  }
  function hudFor(k) {
    const p = G.players[k], tm = G.teams[p.team] || G.teams[0]
    let prompt = ''
    if (p.build) prompt = 'Building'
    else if (!p.vehicle && p.ko <= 0) prompt = promptFor(p, tm)
    else if (p.vehicle) prompt = 'Vehicle key: hop out'
    const room = p.x >= MAIN ? G.world.rooms.find(r => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) : null
    return {
      k, name: p.name, kid: p.kid, hp: p.hp, maxHp: p.maxHp, ko: p.ko > 0, inv: { ...tm.inv }, pieces: [...tm.pieces], golden: [...tm.golden], scanned: [...tm.scanned],
      build: p.build, buildSel: p.buildSel, ghostOk: p.build ? S.buildGhost(G, p).ok : null, robots: G.robots.filter(r => r.owner === k).map(r => ({ id: r.id, parts: r.parts, hp: r.hp, maxHp: r.maxHp })),
      monsters: G.monsters.filter(m => m.owner === k).map(m => ({ id: m.id, parts: m.parts, name: m.name, hp: m.hp, maxHp: m.maxHp })),
      vehicle: p.vehicle ? G.vehicles.find(v => v.id === p.vehicle)?.type : null, prompt, place: room ? (room.kind === 'secret' ? 'Secret Treasure Room' : 'Cave') : null,
      vehicles: G.vehicles.filter(v => G.mode !== 'versus' || v.team === p.team).map(v => v.type),
    }
  }
  function promptFor(p, tm) {
    const f = S.frontOf(p, 0.8)
    for (const [x, y] of [[f.x, f.y], [p.x + Math.cos(p.dir) * 1.3, p.y + Math.sin(p.dir) * 1.3], [p.x, p.y]]) {
      const i = Math.floor(y) * G.world.W + Math.floor(x), o = G.world.objs.get(i)
      if (!o) continue
      if (HARVEST[o.t]) return { tree: 'chop the tree', pine: 'chop the tree', palm: 'chop the palm', cactus: 'chop the cactus', rock: 'mine the rock', scrap: 'dig through the scrap', bush: 'pick berries', crystal: 'mine the crystal' }[o.t]
      if (o.t === 'chest' && !o.open) return 'open the chest!'
      if (o.t === 'dig') return 'dig here!'
      if (o.t === 'pbtn' && !o.on) return 'press the red button'
      if (o.t === 'mbtn') return 'press the ??? button'
      if (o.t === 'pedestal' && o.piece && !tm.pieces.includes(o.piece)) return `take the ${PIECES.find(q => q.id === o.piece).name}!`
      if (o.t === 'vdoor') return '🔒 locked (find 3 red buttons)'
      const b = S.buildingAnchor(G, i)
      if (b?.o) return { workbench: 'build robots', lab: 'mix monsters', garage: 'build vehicles', pad: 'build your rocket', house: 'rest', garden: 'pick berries' }[b.o.b] || ''
    }
    for (const a of G.animals) if (Math.hypot(a.x - p.x, a.y - p.y) < 1.8 && animal(a.type)) return tm.scanned.includes(a.type) ? '' : `scan the ${animal(a.type).name}`
    for (const v of G.vehicles) if (v.rider == null && Math.hypot(v.x - p.x, v.y - p.y) < 2.2) return `veh:${VEHICLES[v.type].name}`
    return ''
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...S.saveData(G), role: settings.role })) } catch { /* full */ } }
  function nextWorld() {
    const carry = S.carryOver(G)
    const players = G.players.map(p => ({ kid: p.kid, name: p.name }))
    boot(S.createGame({ seed: Math.floor(Math.random() * 1e9), worldNo: G.worldNo + 1, mode: G.mode, players, carry }))
    launching = false
    cb.onMsg?.({ text: `🌍 Welcome to WORLD ${G.worldNo}! A whole new island to explore. The bad robots are tougher here!`, color: '#29c4ff' })
    save()
  }
  raf = requestAnimationFrame(tick)
  if (import.meta.env?.DEV) window.__bolt = { get G() { return G }, S, keys, pressed }

  return {
    act,
    closePanel: (k) => panelOpen.delete(k),
    pause: (p) => { paused = p; if (!p) last = performance.now() },
    player: (k) => G?.players[k],
    game: () => G,
    save,
    destroy() {
      cancelAnimationFrame(raf); unlisten?.()
      if (!net && G) save()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); window.removeEventListener('resize', resize)
      canvas.remove()
    },
  }
}
export { BUILDINGS, BUILD_ORDER, T }
