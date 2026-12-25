// ── Ghost Train Conductor: loop + keys ──
import * as SIM from './sim.js'
import { createRenderer } from './render.js'
import { sfx } from './sound.js'

export function startNight({ canvas, night, onHud, onEvent, onDone }) {
  const s = SIM.createNight(night)
  const R = createRenderer(canvas, s)
  const K = {}
  let choice = null, whistle = false, chase = false
  const kd = (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
    K[e.code] = true
    if (e.repeat) return
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') choice = s.choice === -1 ? 0 : -1
    if (e.code === 'KeyD' || e.code === 'ArrowRight') choice = s.choice === 1 ? 0 : 1
    if (e.code === 'KeyX') choice = 0
    if (e.code === 'Space') whistle = true
    if (e.code === 'KeyC') chase = !chase
  }
  const ku = (e) => { K[e.code] = false }
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  let alive = true, raf = 0, last = performance.now(), acc = 0, hudT = 0, sent = false, chugT = 0
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000
    last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.1)
    acc += dt
    let n = 0
    while (acc >= 1 / 60 && n < 4) {
      const inp = { throttle: (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), brake: !!(K.ShiftLeft || K.ShiftRight || K.KeyB), choice, whistle }
      choice = null; whistle = false
      SIM.step(s, inp, 1 / 60)
      acc -= 1 / 60; n++
    }
    if (acc > 0.2) acc = 0
    for (const e of SIM.takeEvents(s)) {
      if (sfx[e.type]) sfx[e.type]()
      if (e.type === 'whistle') R.whistle()
      onEvent?.(e)
    }
    chugT -= dt * (0.5 + s.train.v / 6)
    if (chugT <= 0 && s.train.v > 0.5) { chugT = 1; sfx.chug(s.train.v) }
    R.render(s, dt, { chase })
    hudT -= dt
    if (hudT <= 0) { hudT = 0.1; onHud?.(hud()) }
    if (s.done && !sent) { sent = true; setTimeout(() => onDone?.({ gazette: s.gazette, passed: s.passed, night }), 1200) }
  }
  raf = requestAnimationFrame(frame)
  function hud() {
    const T = s.train
    const tp = SIM.pointAt(s.track, T.d)
    const st = s.map.stations
    const dest = s.aboard.find(g => g.vipId) || s.aboard[0]
    const vipWaiting = s.vip && st.find(x => x.waiting.includes(s.vip))
    const target = s.aboard.find(g => g.vipId) ? st[s.aboard.find(g => g.vipId).to] : vipWaiting && s.aboard.length < 6 ? vipWaiting : dest ? st[dest.to] : st.filter(x => x.waiting.length).sort((a, b) => Math.hypot(a.i * SIM.C - tp.x, a.j * SIM.C - tp.z) - Math.hypot(b.i * SIM.C - tp.x, b.j * SIM.C - tp.z))[0]
    let compass = null
    if (target) { const ang = Math.atan2(target.i * SIM.C - tp.x, target.j * SIM.C - tp.z) - Math.atan2(tp.hx, tp.hz); compass = { ang, name: target.name, emoji: target.emoji, dist: Math.round(Math.hypot(target.i * SIM.C - tp.x, target.j * SIM.C - tp.z)) } }
    const e = s.track.end
    const blocked = [-1, 0, 1].map(t => { const d = (e.dir + (t === 1 ? 1 : t === -1 ? 3 : 0)) % 4; return !SIM.walkable(s.map, e.i + SIM.DX[d], e.j + SIM.DZ[d]) })
    return {
      t: s.t, speed: Math.round(T.v * 3.6), throttle: T.throttle, choice: s.choice, blocked, atStation: T.atStation != null ? st[T.atStation].name : null, doors: T.doorsT > 0,
      aboard: s.aboard.map(g => ({ id: g.id, name: g.name, emoji: g.emoji, to: st[g.to].name, toEmoji: st[g.to].emoji, vip: !!g.vipId, mood: Math.max(1, Math.min(5, Math.round(5 - g.bumps * 0.6 - g.scares - Math.max(0, (g.ride - 40) / 20)))) })),
      vip: s.vip && { name: s.vip.name, emoji: s.vip.emoji, want: SIM.VIPS.find(v => v.id === s.vip.vipId).want, to: st[s.vip.to].name, aboard: s.aboard.includes(s.vip), where: st[s.vip.from].name },
      delivered: s.delivered.length, hunterNear: !!s.hunter?.near && s.hunter.active, compass, chase,
      map: { stations: st.map(x => ({ i: x.i, j: x.j, emoji: x.emoji, waiting: x.waiting.length })), me: { x: tp.x / SIM.C, z: tp.z / SIM.C, hx: tp.hx, hz: tp.hz }, rival: s.rival && (() => { const q = SIM.pointAt(s.rivalTrack, s.rival.d); return { x: q.x / SIM.C, z: q.z / SIM.C } })(), hunter: s.hunter?.active ? { x: s.hunter.x / SIM.C, z: s.hunter.z / SIM.C } : null, t: s.map.t },
    }
  }
  const api = { destroy() { alive = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); R.dispose() } }
  if (import.meta.env?.DEV) window.__gt = { s, SIM, K }
  return api
}
