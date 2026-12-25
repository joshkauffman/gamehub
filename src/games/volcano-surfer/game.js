// ── Volcano Surfer: loop, keys, split-screen, online ──
import * as SIM from './sim.js'
import { createRenderer } from './render.js'
import { sfx } from './sound.js'

const KEYS = [
  { l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], f: ['KeyW', 'ArrowUp'], b: ['KeyS', 'ArrowDown'], jump: ['Space'], boost: ['ShiftLeft', 'ShiftRight'], grab: ['KeyJ', 'KeyF'] },
]
const KEYS2 = [
  { l: ['KeyA'], r: ['KeyD'], f: ['KeyW'], b: ['KeyS'], jump: ['Space'], boost: ['ShiftLeft'], grab: ['KeyF'] },
  { l: ['ArrowLeft'], r: ['ArrowRight'], f: ['ArrowUp'], b: ['ArrowDown'], jump: ['Enter'], boost: ['ShiftRight'], grab: ['Slash'] },
]

// opts: { canvas, mode: 'solo'|'local2'|'online', setup, humans: [ids], net, onHud, onEvent, onDone }
export function startGame(opts) {
  const { canvas, net } = opts
  const s = SIM.createGame(opts.setup)
  const two = opts.mode === 'local2'
  const humans = opts.humans
  const R = createRenderer(canvas, s)
  const K = {}
  const jumpE = humans.map(() => false)
  const kd = (e) => {
    if (e.target?.tagName === 'INPUT') return
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash'].includes(e.code)) e.preventDefault()
    K[e.code] = true
    if (e.repeat) return
    humans.forEach((id, i) => { const k = (two ? KEYS2 : KEYS)[two ? i : 0]; if (k.jump.includes(e.code)) jumpE[i] = true })
  }
  const ku = (e) => { K[e.code] = false }
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  const any = (codes) => codes.some(c => K[c])
  function read(i, p) {
    const k = (two ? KEYS2 : KEYS)[two ? i : 0]
    const inp = SIM.blankInput()
    const lr = (any(k.r) ? 1 : 0) - (any(k.l) ? 1 : 0), ud = (any(k.f) ? 1 : 0) - (any(k.b) ? 1 : 0)
    inp.steer = lr
    inp.pump = ud > 0
    inp.brake = ud < 0
    inp.boost = any(k.boost)
    inp.grab = any(k.grab)
    inp.jumpHeld = any(k.jump)
    if (p?.air) { inp.spin = lr; inp.flip = ud; if (jumpE[i]) inp.stompE = true }
    else inp.jumpE = jumpE[i]
    jumpE[i] = false
    return inp
  }
  // online: everyone runs their own world; we just share where we are
  let unlisten = null, lastSend = 0
  if (net) {
    unlisten = net.listen((m) => {
      if (!m || m.t !== 'me') return
      let p = s.players.find(q => q.id === m.from)
      if (!p) { s.players.push({ ...m.p, id: m.from, remote: true, input: SIM.blankInput() }); return }
      Object.assign(p, m.p, { remote: true })
    })
  }
  const views = () => humans.map((id, i) => ({ id, rect: two ? [0, i * 0.5, 1, 0.5] : [0, 0, 1, 1] }))
  let alive = true, raf = 0, last = performance.now(), acc = 0, doneSent = false, hudT = 0, countSeen = 3
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000
    last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.1)
    humans.forEach((id, i) => { const p = s.players.find(q => q.id === id); if (p) p.input = read(i, p) })
    acc += dt
    let n = 0
    while (acc >= 1 / 60 && n < 4) { SIM.step(s, 1 / 60); for (const id of humans) { const p = s.players.find(q => q.id === id); if (p) { p.input.jumpE = false; p.input.stompE = false } } acc -= 1 / 60; n++ }
    if (acc > 0.2) acc = 0
    for (const e of SIM.takeEvents(s)) {
      const mine = !e.id || humans.includes(e.id)
      if (sfx[e.type] && (mine || ['rockLand', 'breach', 'bossAttack', 'go', 'gulp', 'bossHit'].includes(e.type))) sfx[e.type]()
      opts.onEvent?.(e)
    }
    if (s.phase === 'count' && Math.ceil(s.phaseT) < countSeen) { countSeen = Math.ceil(s.phaseT); if (countSeen > 0) sfx.count() }
    if (net && now - lastSend > 70) {
      lastSend = now
      const p = s.players.find(q => q.id === humans[0])
      if (p) net.send({ t: 'me', p: { name: p.name, surfer: p.surfer, board: p.board, suit: p.suit, s: p.s, u: p.u, y: p.y, v: p.v, lean: p.lean, spin: p.spin, flip: p.flip, air: p.air, score: p.score, finished: p.finished, gems: p.gems, hp: p.hp, maxHp: p.maxHp } })
    }
    R.render(s, views(), dt)
    hudT -= dt
    if (hudT <= 0) { hudT = 0.1; opts.onHud?.(hud()) }
    if (s.done && !doneSent) { doneSent = true; setTimeout(() => opts.onDone?.(s.result), 1600) }
  }
  raf = requestAnimationFrame(frame)
  function hud() {
    return {
      mode: s.mode, phase: s.phase, count: Math.ceil(s.phaseT), timeLeft: s.timeLeft, length: s.course.length, t: s.t,
      chaser: s.chaser && { gap: s.chaser.gap ?? 40 },
      boss: s.boss && { name: s.boss.name, hp: s.boss.hp, maxHp: s.boss.maxHp, weak: s.boss.weak, kind: s.boss.kind },
      me: humans.map(id => { const p = s.players.find(q => q.id === id); return p && { id, name: p.name, hp: p.hp, maxHp: p.maxHp, boost: p.boost, score: Math.round(p.score), combo: p.combo, trick: p.trickName, gems: p.gems, speed: Math.round(p.v * 3.6), s: p.s, place: SIM.place(s, p), racers: s.players.length + s.rivals.length, rescued: p.rescued, finished: p.finished, air: p.air } }),
      others: s.players.filter(p => !humans.includes(p.id)).map(p => ({ name: p.name, s: p.s, score: Math.round(p.score || 0) })),
      rescueTotal: s.swallowed.length,
    }
  }
  const api = {
    destroy() { alive = false; cancelAnimationFrame(raf); unlisten?.(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); R.dispose() },
  }
  if (import.meta.env?.DEV) window.__vs = { s, SIM, K }
  return api
}
