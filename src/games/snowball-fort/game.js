// ── Snowball Fort Battle: game loop, controls and online sync ──
import * as SIM from './sim.js'
import { createRenderer } from './render.js'
import { sfx } from './sound.js'

const KEYS2 = {
  p1: { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', throw: 'KeyF', ice: 'KeyG', roll: 'KeyR', use: 'KeyE', scoop: 'KeyQ', jump: 'Space', slide: 'ShiftLeft' },
  p2: { fwd: 'ArrowUp', back: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', throw: 'Enter', ice: 'ShiftRight', roll: 'Slash', use: 'Period', scoop: 'Comma', jump: 'Quote', slide: 'Backslash' },
}
const TOOL_IDS = SIM.TOOLS.map(t => t.id)

// opts: { canvas, mode: 'solo'|'local2'|'host'|'guest', setup, net, myId, onHud, onEvent, onOver }
export function startGame(opts) {
  const { canvas, mode, net } = opts
  const guest = mode === 'guest'
  const s = guest ? SIM.mirrorState() : SIM.createGame(opts.setup)
  const map = opts.setup?.map || 'meadow'
  const R = createRenderer(canvas, map)
  const humans = mode === 'local2' ? ['p1', 'p2'] : [opts.myId || 'me']
  const two = mode === 'local2'
  const K = {}
  const edge = humans.map(() => ({ ice: false, use: false, place: false, tool: null, cycle: 0 }))
  const cam = humans.map(() => ({ yaw: null, pitch: 0.12 }))
  let mouseDown = false, locked = false
  let alive = true, raf = 0, last = performance.now(), acc = 0
  const ready = new Set()
  let overSent = false

  // ── input ──
  const kd = (e) => {
    if (e.target?.tagName === 'INPUT') return
    K[e.code] = true
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Quote', 'Slash', 'Tab'].includes(e.code)) e.preventDefault()
    if (e.repeat) return
    if (two) {
      for (let i = 0; i < 2; i++) {
        const k = KEYS2[i ? 'p2' : 'p1']
        if (e.code === k.ice) edge[i].ice = true
        if (e.code === k.use) edge[i].use = true
        if (e.code === k.throw) edge[i].place = true
        if (e.code === k.scoop) edge[i].cycle = 1
      }
    } else {
      if (e.code === 'KeyE') edge[0].use = true
      if (e.code === 'KeyQ') edge[0].ice = true
      if (e.code === 'Tab') edge[0].cycle = 1
      const n = Number(e.key)
      if (n >= 1 && n <= TOOL_IDS.length) edge[0].tool = TOOL_IDS[n - 1]
    }
  }
  const ku = (e) => { K[e.code] = false }
  const md = (e) => {
    if (two) return
    if (!locked) { try { canvas.requestPointerLock?.()?.catch?.(() => {}) } catch { /* no lock */ } }
    if (e.button === 0) { mouseDown = true; edge[0].place = true }
    if (e.button === 2) edge[0].ice = true
  }
  const mu = (e) => { if (e.button === 0) mouseDown = false }
  const mm = (e) => {
    if (!locked || two) return
    const c = cam[0]
    if (c.yaw == null) return
    c.yaw -= e.movementX * 0.0032
    c.pitch = Math.max(-0.5, Math.min(0.85, c.pitch - e.movementY * 0.0028))
  }
  const wheel = (e) => { if (!two) edge[0].cycle = e.deltaY > 0 ? 1 : -1 }
  const ctxm = (e) => e.preventDefault()
  const onLock = () => { locked = document.pointerLockElement === canvas; if (!locked) mouseDown = false }
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  canvas.addEventListener('mousedown', md)
  window.addEventListener('mouseup', mu)
  window.addEventListener('mousemove', mm)
  canvas.addEventListener('wheel', wheel, { passive: true })
  canvas.addEventListener('contextmenu', ctxm)
  document.addEventListener('pointerlockchange', onLock)

  function readInput(i, c) {
    const inp = SIM.blankInput()
    const e = edge[i]
    if (two) {
      const k = KEYS2[i ? 'p2' : 'p1']
      inp.mz = (K[k.fwd] ? 1 : 0) - (K[k.back] ? 1 : 0)
      inp.turn = (K[k.right] ? 1 : 0) - (K[k.left] ? 1 : 0)
      inp.throw = !!K[k.throw]
      inp.roll = !!K[k.roll]
      inp.scoop = !!K[k.scoop]
      inp.jump = !!K[k.jump]
      inp.slide = !!K[k.slide]
      inp.pitch = 0.12
      inp.assist = 2
    } else {
      inp.mz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0)
      inp.mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0)
      const turn = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)
      if (cam[i].yaw == null && c) cam[i].yaw = c.yaw
      if (cam[i].yaw != null) cam[i].yaw -= turn * 0.045
      inp.yaw = cam[i].yaw
      inp.pitch = cam[i].pitch - 0.05
      inp.throw = mouseDown || !!K.KeyF
      inp.roll = !!K.KeyR
      inp.scoop = !!K.KeyC
      inp.jump = !!K.Space
      inp.slide = !!(K.ShiftLeft || K.ShiftRight)
      inp.assist = 1
    }
    inp.ice = e.ice
    inp.use = e.use
    if (s.phase === 'build') {
      inp.place = e.place
      inp.throw = false
      if (c) {
        let tool = e.tool || c.tool
        if (e.cycle) { const ix = TOOL_IDS.indexOf(tool); tool = TOOL_IDS[(ix + e.cycle + TOOL_IDS.length) % TOOL_IDS.length] }
        inp.tool = tool
      }
    }
    e.ice = e.use = e.place = false; e.tool = null; e.cycle = 0
    return inp
  }

  // ── online ──
  let guestInput = SIM.blankInput()
  let lastSnap = 0, lastBlocks = -1, pendingEv = []
  let unlisten = null
  if (net) {
    unlisten = net.listen((m) => {
      if (!alive || !m) return
      if (mode === 'host') {
        if (m.t === 'in') {
          // keep one-shot presses until the sim has seen them
          const g = guestInput
          guestInput = { ...m.inp, ice: m.inp.ice || g.ice, use: m.inp.use || g.use, place: m.inp.place || g.place }
        } else if (m.t === 'ready') ready.add('guest')
        else if (m.t === 'gone') opts.onEvent?.({ type: 'left' })
      } else if (m.t === 'snap') {
        SIM.applySnapshot(s, m.s)
        for (const e of m.ev || []) handleEvent(e)
      } else if (m.t === 'gone' || m.t === 'end') opts.onEvent?.({ type: 'left' })
    })
  }
  let lastIn = 0, gEdge = { ice: false, use: false, place: false }

  // ── events → sound, effects, HUD messages ──
  const ME = new Set(humans)
  function handleEvent(e) {
    R.effect(e)
    const mine = e.id && ME.has(e.id)
    switch (e.type) {
      case 'throw': if (mine) sfx.throw(); break
      case 'splat': sfx.splat(); break
      case 'hit': sfx.hit(); break
      case 'out': sfx.out(); break
      case 'break': sfx.break(); break
      case 'boom': case 'stomp': sfx.boom(); break
      case 'place': sfx.place(); break
      case 'nope': if (mine) sfx.nope(); break
      case 'scoop': if (mine) sfx.scoop(); break
      case 'jump': if (mine) sfx.jump(); break
      case 'freeze': sfx.freeze(); break
      case 'grab': case 'return': sfx.grab(); break
      case 'capture': sfx.capture(); break
      case 'cannon': case 'catapult': sfx.cannon(); break
      case 'roar': sfx.roar(); break
      case 'rev': sfx.rev(); break
      case 'crash': sfx.crash(); break
      case 'shield': sfx.shield(); break
      case 'bossHit': sfx.bossHit(); break
      case 'crystal': sfx.crystal(); break
      case 'phase': sfx.go(); break
      default:
    }
    opts.onEvent?.(e)
  }

  // ── main loop ──
  let hudT = 0
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000
    last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.1)
    if (!guest) {
      // local humans' inputs
      humans.forEach((id, i) => { const c = s.chars.find(q => q.id === id); if (c) c.input = readInput(i, c) })
      if (mode === 'host') { const g = s.chars.find(q => q.id === 'g1'); if (g) g.input = guestInput }
      acc += dt
      let n = 0
      while (acc >= 1 / 60 && n < 5) {
        SIM.step(s, 1 / 60)
        acc -= 1 / 60
        n++
        // one-shot presses only count for one step
        for (const id of humans) { const c = s.chars.find(q => q.id === id); if (c) { c.input.ice = c.input.use = c.input.place = false; c.input.tool = null } }
        if (mode === 'host') guestInput = { ...guestInput, ice: false, use: false, place: false }
      }
      if (acc > 0.2) acc = 0
      const evs = SIM.takeEvents(s)
      for (const e of evs) handleEvent(e)
      if (mode === 'host' && net) {
        pendingEv.push(...evs.filter(e => e.type !== 'scoop'))
        if (now - lastSnap > 50) {
          lastSnap = now
          const withBlocks = s.blockVer !== lastBlocks
          lastBlocks = s.blockVer
          net.send({ t: 'snap', s: SIM.snapshot(s, withBlocks), ev: pendingEv })
          pendingEv = []
        }
      }
      // building: everyone ready → fight!
      if (s.phase === 'build') {
        const need = mode === 'host' ? 2 : humans.length
        if (ready.size >= need) SIM.startFight(s)
      }
    } else if (net) {
      const c = s.chars.find(q => q.id === humans[0])
      const inp = readInput(0, c)
      gEdge = { ice: gEdge.ice || inp.ice, use: gEdge.use || inp.use, place: gEdge.place || inp.place }
      if (now - lastIn > 33) {
        lastIn = now
        net.send({ t: 'in', inp: { ...inp, ...gEdge } })
        gEdge = { ice: false, use: false, place: false }
      }
    }
    // keep mouse-camera yaw in step when the sim turns us (driving, respawn)
    humans.forEach((id, i) => {
      const c = s.chars.find(q => q.id === id)
      if (!c) return
      if (two) { cam[i].yaw = c.yaw; return }
      if (cam[i].yaw == null || c.out > 0 || (c.plow && !locked)) cam[i].yaw = c.yaw
    })
    const views = two
      ? humans.map((id, i) => ({ charId: id, rect: [i * 0.5, 0, 0.5, 1], camYaw: cam[i].yaw, camPitch: 0.12, local: true }))
      : [{ charId: humans[0], rect: [0, 0, 1, 1], camYaw: cam[0].yaw, camPitch: cam[0].pitch, local: true }]
    R.render(s, views, dt, { smooth: guest })
    hudT -= dt
    if (hudT <= 0) { hudT = 0.1; opts.onHud?.(hud()) }
    if (s.phase === 'over' && !overSent && (s.overT || 0) > 1.5) {
      overSent = true
      if (document.pointerLockElement) document.exitPointerLock?.()
      opts.onOver?.({ winner: s.winner, score: s.score, chars: s.chars.map(c => ({ id: c.id, name: c.name, team: c.team, char: c.char, hits: c.hits, outs: c.outs, caps: c.caps })), boss: s.boss && { name: s.boss.name, hp: s.boss.hp } })
    }
    if (guest && s.phase === 'over' && !overSent) { s.overT = (s.overT || 0) + dt }
  }
  raf = requestAnimationFrame(frame)

  function hud() {
    const me = humans.map(id => {
      const c = s.chars.find(q => q.id === id)
      if (!c) return null
      let prompt = ''
      if (!c.out) {
        if (c.plow) prompt = two ? 'Driving! Steer to smash walls. Use key to get out' : 'Driving! W to go, mouse to steer, E to get out'
        else if (c.cannon) prompt = two ? 'Cannon! Throw key fires, use key to leave' : 'Cannon! Click to FIRE, E to leave'
        else if (s.phase === 'fight') {
          if (s.plows.some(p => p.team === c.team && !p.driver && Math.hypot(p.x - c.x, p.z - c.z) < 3)) prompt = two ? 'Use key: drive the snowplow' : 'E: drive the snowplow'
          else if (s.helpers.some(h => h.team === c.team && h.kind === 'cannon' && !h.user && Math.hypot(h.x - c.x, h.z - c.z) < 2.2)) prompt = two ? 'Use key: fire the cannon' : 'E: fire the cannon'
          else if (c.ammo === 0) prompt = two ? 'Out of snowballs! Hold scoop to make more' : 'Out of snowballs! Hold C to scoop more (or run to a ❄️ pile)'
        }
      }
      const t = s.phase === 'build' ? SIM.buildTarget(s, c) : null
      return { id, name: c.name, team: c.team, char: c.char, hp: c.hp, maxHp: c.maxHp, ammo: c.ammo, ice: c.ice, out: c.out, frozen: c.frozen, carrying: c.carrying, tool: c.tool, roll: c.roll, prompt, canBuild: t?.ok, snow: s.snow[c.team] }
    })
    return {
      phase: s.phase, phaseT: s.phaseT, score: s.score, goal: s.goal, mode: s.mode, tip: s.tip,
      boss: s.boss ? { name: s.boss.name, hp: s.boss.hp, maxHp: s.boss.maxHp, state: s.boss.state, kind: s.boss.kind } : null,
      flags: s.flags.map(f => ({ home: f.home, carrier: f.carrier && s.chars.find(c => c.id === f.carrier)?.name })),
      me, locked, ready: [...ready],
    }
  }

  const api = {
    ready(who = 'me') {
      if (guest) { ready.add('me'); net?.send({ t: 'ready' }); return }
      ready.add(who)
      if (mode === 'solo' || mode === 'local2') SIM.startFight(s)
    },
    lock() { try { canvas.requestPointerLock?.()?.catch?.(() => {}) } catch { /* no lock */ } },
    state: s,
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      unlisten?.()
      window.removeEventListener('keydown', kd)
      window.removeEventListener('keyup', ku)
      canvas.removeEventListener('mousedown', md)
      window.removeEventListener('mouseup', mu)
      window.removeEventListener('mousemove', mm)
      canvas.removeEventListener('wheel', wheel)
      canvas.removeEventListener('contextmenu', ctxm)
      document.removeEventListener('pointerlockchange', onLock)
      if (document.pointerLockElement) document.exitPointerLock?.()
      R.dispose()
    },
  }
  if (import.meta.env?.DEV) window.__snow = { s, SIM, api, K }
  return api
}
