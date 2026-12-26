// ── Hide & Seek Monsters: loop, controls, split-screen and online ──
import * as SIM from './sim.js'
import { createRenderer } from './render.js'
import { sfx } from './sound.js'

const KEYS2 = [
  { f: 'KeyW', b: 'KeyS', l: 'KeyA', r: 'KeyD', use: 'KeyE', invis: 'KeyQ', power: 'KeyG', decoy: 'KeyR', taunt: 'KeyT', jump: 'Space', third: 'KeyV' },
  { f: 'ArrowUp', b: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight', use: 'Enter', invis: 'ShiftRight', power: 'Slash', decoy: 'Period', taunt: 'Comma', jump: 'Quote', third: 'Semicolon' },
]

// opts: { canvas, mode: 'solo'|'local2'|'host'|'guest', setup, humans: [id], net, onHud, onEvent, onOver }
export function startGame(opts) {
  const { canvas, mode, net } = opts
  const guest = mode === 'guest'
  const s = guest ? SIM.mirror(opts.setup) : SIM.createGame(opts.setup)
  const R = createRenderer(canvas, s)
  const humans = opts.humans
  const two = mode === 'local2'
  const K = {}
  const edges = humans.map(() => ({}))
  const cam = humans.map(() => ({ yaw: null }))
  // the mouse aims (single player): where it points on the floor
  let mouse = null, mouseT = -1e9
  let mouseL = false, alive = true, raf = 0, last = performance.now(), acc = 0, overSent = false

  const kd = (e) => {
    if (e.target?.tagName === 'INPUT') return
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].includes(e.code)) e.preventDefault()
    K[e.code] = true
    if (e.repeat) return
    humans.forEach((id, i) => {
      const k = two ? KEYS2[i] : KEYS2[0]
      const E = edges[i]
      if (e.code === k.use) E.use = true
      if (e.code === k.invis) E.invis = true
      if (e.code === k.power) E.power = true
      if (e.code === k.decoy) E.decoy = true
      if (e.code === k.taunt) E.taunt = true
      if (e.code === k.jump) E.jump = true
      if (!two && e.code === 'KeyF') E.use = true
    })
  }
  const ku = (e) => { K[e.code] = false }
  const md = (e) => {
    if (two) return
    mm(e)
    if (e.button === 0) { edges[0].use = true; mouseL = true }
    if (e.button === 2) edges[0].power = true
  }
  const mu = (e) => { if (e.button === 0) mouseL = false }
  const mm = (e) => { if (two) return; const r = canvas.getBoundingClientRect(); if (!r.width) return; mouse = { u: (e.clientX - r.left) / r.width, v: (e.clientY - r.top) / r.height }; mouseT = performance.now() }
  const ctx = (e) => e.preventDefault()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  canvas.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); window.addEventListener('mousemove', mm)
  canvas.addEventListener('contextmenu', ctx)

  function readInput(i, p) {
    const k = two ? KEYS2[i] : KEYS2[0]
    const E = edges[i]
    const inp = SIM.blankInput()
    // top-down: keys move across the map (up = up the screen)
    let dx = (K[k.r] ? 1 : 0) - (K[k.l] ? 1 : 0), dz = (K[k.b] ? 1 : 0) - (K[k.f] ? 1 : 0)
    if (!two) { dx = dx || ((K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)); dz = dz || ((K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0)) }
    if (cam[i].yaw == null && p) cam[i].yaw = p.yaw
    // face the mouse if it moved lately, otherwise face where you walk
    const aim = !two && mouse && p && performance.now() - mouseT < 2500 && R.pick(i, mouse.u, mouse.v)
    if (aim && Math.hypot(aim.x - p.x, aim.z - p.z) > 0.4) cam[i].yaw = SIM.yawTo(aim.x - p.x, aim.z - p.z)
    else if (dx || dz) cam[i].yaw = SIM.yawTo(dx, dz)
    const yaw = cam[i].yaw ?? 0
    const len = Math.hypot(dx, dz) || 1
    const [fx, fz] = SIM.fwd(yaw)
    inp.mz = (dx * fx + dz * fz) / len
    inp.mx = (-dx * fz + dz * fx) / len
    inp.yaw = yaw
    const seeker = p?.role === 'seeker'
    inp.jump = !!E.jump
    inp.use = !!E.use && !seeker
    inp.bonk = seeker && (!!E.use || (mouseL && !two))
    inp.power = !!E.power
    inp.powerHeld = !!K[k.power] || (!two && false)
    inp.invis = !!E.invis
    inp.decoy = !!E.decoy
    inp.taunt = !!E.taunt
    for (const key in E) E[key] = false
    return inp
  }

  // ── online ──
  let unlisten = null, guestIn = {}, lastSnap = 0, lastIn = 0, pending = [], gEdge = {}
  if (net) unlisten = net.listen((m) => {
    if (!alive || !m) return
    if (mode === 'host') {
      if (m.t === 'in') { const g = guestIn[m.from] || {}; guestIn[m.from] = { ...m.inp, use: m.inp.use || g.use, bonk: m.inp.bonk || g.bonk, power: m.inp.power || g.power, invis: m.inp.invis || g.invis, decoy: m.inp.decoy || g.decoy, taunt: m.inp.taunt || g.taunt, jump: m.inp.jump || g.jump } }
      else if (m.t === 'gone') { const p = s.players.find(q => q.id === m.from); if (p) { p.human = false; p.ai = null } opts.onEvent?.({ type: 'left' }) }
    } else if (m.t === 'snap') { SIM.applySnapshot(s, m.s); for (const e of m.ev || []) handle(e) }
    else if (m.t === 'end' || m.t === 'gone') { if (m.t === 'end' || m.from === 'host') opts.onEvent?.({ type: 'left' }) }
  })

  const views = () => humans.map((id, i) => ({ id, rect: two ? [i * 0.5, 0, 0.5, 1] : [0, 0, 1, 1] }))
  function handle(e) {
    R.effect(e, views())
    const f = sfx[e.type]
    if (f && e.type !== 'beep') f()
    opts.onEvent?.(e)
  }

  let hudT = 0, beepT = 0
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000
    last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.1)
    if (!guest) {
      humans.forEach((id, i) => { const p = s.players.find(q => q.id === id); if (p) p.input = readInput(i, p) })
      if (mode === 'host') for (const [id, inp] of Object.entries(guestIn)) { const p = s.players.find(q => q.id === id); if (p) p.input = { ...SIM.blankInput(), ...inp } }
      acc += dt
      let n = 0
      while (acc >= 1 / 60 && n < 4) {
        SIM.step(s, 1 / 60)
        acc -= 1 / 60; n++
        for (const p of s.players) if (p.human) { const I = p.input; I.use = I.bonk = I.power = I.invis = I.decoy = I.taunt = I.jump = false }
        for (const id in guestIn) { const g = guestIn[id]; g.use = g.bonk = g.power = g.invis = g.decoy = g.taunt = g.jump = false }
      }
      if (acc > 0.2) acc = 0
      const evs = SIM.takeEvents(s)
      for (const e of evs) handle(e)
      if (mode === 'host' && net) {
        pending.push(...evs)
        if (now - lastSnap > 60) { lastSnap = now; net.send({ t: 'snap', s: SIM.snapshot(s), ev: pending }); pending = [] }
      }
    } else if (net) {
      const p = s.players.find(q => q.id === humans[0])
      const inp = readInput(0, p)
      for (const k of ['use', 'bonk', 'power', 'invis', 'decoy', 'taunt', 'jump']) gEdge[k] = gEdge[k] || inp[k]
      if (now - lastIn > 33) { lastIn = now; net.send({ t: 'in', inp: { ...inp, ...gEdge } }); gEdge = {} }
    }
    humans.forEach((id, i) => { const p = s.players.find(q => q.id === id); if (p && cam[i].yaw == null) cam[i].yaw = p.yaw })
    R.render(s, views(), dt)
    // the seeker's radar beeps faster when a monster is close
    const sk = s.players.find(q => humans.includes(q.id) && q.role === 'seeker')
    if (sk && s.phase === 'seek') { const k = SIM.radar(s, sk); beepT -= dt; if (k > 0.05 && beepT <= 0) { beepT = 1.6 - k * 1.4; sfx.beep(k) } }
    hudT -= dt
    if (hudT <= 0) { hudT = 0.1; opts.onHud?.(hud()) }
    if (s.phase === 'over' && !overSent && ((s.overT || 0) > 1.5 || guest)) {
      overSent = true
      opts.onOver?.({ winner: s.winner, players: s.players.map(p => ({ id: p.id, name: p.name, role: p.role, kind: p.kind, points: Math.round(p.points), found: p.found, rescues: p.rescues, taunts: p.taunts, jailed: p.jailed })) })
    }
  }
  raf = requestAnimationFrame(frame)

  function hud() {
    return {
      phase: s.phase, phaseT: s.phaseT, chaos: s.chaos,
      hiders: s.players.filter(p => p.role === 'hider').length, jailed: s.players.filter(p => p.jailed).length,
      seeker: s.seeker && { name: s.seeker.name, kind: s.seeker.kind },
      me: humans.map((id, i) => {
        const p = s.players.find(q => q.id === id)
        if (!p) return null
        const seeker = p.role === 'seeker'
        return {
          id, role: p.role, kind: p.kind, name: p.name, jailed: p.jailed, spot: !!p.spot, disguise: p.disguise?.kind, invis: p.invisT > 0, stun: p.stunT > 0,
          cds: { invis: p.invisCd, power: p.powerCd, decoy: p.decoyCd, taunt: p.tauntCd }, powerOn: p.powerT > 0, points: Math.round(p.points), found: p.found,
          prompt: seeker ? '' : SIM.hiderPrompt(s, p), radar: seeker ? SIM.radar(s, p) : 0,
          room: s.map.rooms[Math.max(0, s.map.roomOf[Math.floor(p.z / 1.5) * s.map.W + Math.floor(p.x / 1.5)])]?.name,
        }
      }),
    }
  }
  const api = {
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      unlisten?.()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku)
      canvas.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu); window.removeEventListener('mousemove', mm)
      canvas.removeEventListener('contextmenu', ctx)
      R.dispose()
    },
  }
  if (import.meta.env?.DEV) window.__hs = { s, SIM, K, R }
  return api
}
