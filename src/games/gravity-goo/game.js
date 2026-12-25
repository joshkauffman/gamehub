// ── Gravity Goo: loop + keyboard ──
import * as SIM from './sim.js'
import { createRenderer } from './render.js'
import { sfx } from './sound.js'

export function startLevel({ canvas, index, skin, dev, onHud, onEvent, onDone }) {
  let s = SIM.createLevel(index, { dev })
  const R = createRenderer(canvas, s, skin)
  const K = {}
  const edge = { jump: false, fire: false }
  let alive = true, raf = 0, last = performance.now(), acc = 0, doneSent = false, paused = false
  const kd = (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault()
    K[e.code] = true
    if (e.repeat || paused) return
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') edge.jump = true
    if (e.code === 'KeyF' || e.code === 'KeyJ') edge.fire = true
    if (e.code === 'KeyG') SIM.flipGravity(s)
    if (e.code === 'KeyX') SIM.splitOrMerge(s)
    if (e.code === 'Tab') SIM.switchGoo(s)
  }
  const ku = (e) => { K[e.code] = false }
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  function handle(e) {
    R.effect(e)
    if (sfx[e.type]) sfx[e.type]()
    else if (e.type === 'bossTell') sfx.tell()
    else if (e.type === 'bossDown') sfx.win()
    else if (e.type === 'lose') sfx.shrink()
    onEvent?.(e)
  }
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000
    last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.1)
    const inp = paused ? { x: 0 } : {
      x: (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0),
      up: !!(K.KeyW || K.ArrowUp), down: !!(K.KeyS || K.ArrowDown),
      jump: !!(K.Space || K.KeyW || K.ArrowUp), jumpE: edge.jump,
      sling: !!(K.ShiftLeft || K.ShiftRight || K.KeyC), fireE: edge.fire,
    }
    acc += dt
    let n = 0
    while (acc >= 1 / 60 && n < 4) { SIM.step(s, inp, 1 / 60); inp.jumpE = false; inp.fireE = false; acc -= 1 / 60; n++ }
    if (n) { edge.jump = false; edge.fire = false }
    if (acc > 0.2) acc = 0
    for (const e of SIM.takeEvents(s)) handle(e)
    R.render(s, dt)
    const h = hud()
    if (h) onHud?.(h)
    if (s.done && !doneSent && (s.doneT || 0) > 1.2) { doneSent = true; onDone?.({ food: s.food, foodTotal: s.foodTotal, jars: s.jars, jarTotal: s.jarTotal, pops: s.pops, time: s.t, score: s.score, finale: s.giant }) }
  }
  raf = requestAnimationFrame(frame)
  let hudLast = null
  function hud() {
    const g = s.goos[s.active]
    const h = { size: g.size, power: g.power, food: s.food, foodTotal: s.foodTotal, jars: s.jars, jarTotal: s.jarTotal, split: s.goos.length > 1, flipped: s.g < 0, boss: s.boss && s.boss.alive ? { name: s.boss.name, hp: s.boss.hp, maxHp: s.boss.maxHp } : null, giant: s.giant, left: s.giant ? s.stuff.filter(x => !x.eaten).length : 0, sling: !!g.sling }
    const key = JSON.stringify(h)
    if (key === hudLast) return null
    hudLast = key
    return h
  }
  const api = {
    pause(p) { paused = p },
    destroy() { alive = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); R.dispose() },
  }
  if (import.meta.env?.DEV) window.__goo = { get s() { return s }, SIM, K }
  return api
}
