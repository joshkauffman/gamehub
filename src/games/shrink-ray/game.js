// ── Shrink Ray Backyard: game loop, controls, online co-op ──
import * as SIM from './sim.js'
import * as W from './world.js'
import { createRenderer } from './render.js'
import { sfx } from './sound.js'

// opts: { canvas, mode: 'solo'|'host'|'guest', save, hero, name, hat, net, dev, onHud, onEvent, onDialog }
export function startGame(opts) {
  const { canvas, mode, net } = opts
  const guest = mode === 'guest'
  const s = guest ? mirrorState(opts.save) : SIM.createState(opts.save, { dev: opts.dev })
  const myId = guest ? (net?.id || 'guest') : 'me'
  const me = SIM.addPlayer(s, { id: myId, hero: opts.hero, name: opts.name, hat: opts.hat })
  if (opts.save.giant) me.giantSeen = true
  const R = createRenderer(canvas)
  const K = {}
  const view = { me: myId, yaw: 0, pitch: -0.12 }
  const edge = { jump: false, atk: false, shoot: false, mud: false, use: false }
  let mouseL = false, locked = false, paused = false
  let alive = true, raf = 0, last = performance.now(), acc = 0
  let giant = 0, giantDir = 0

  // ── input ──
  const kd = (e) => {
    if (e.target?.tagName === 'INPUT') return
    K[e.code] = true
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault()
    if (e.repeat || paused) return
    if (e.code === 'Space') edge.jump = true
    if (e.code === 'KeyQ') edge.mud = true
    if (e.code === 'KeyE' || e.code === 'Enter') edge.use = true
    if (e.code === 'KeyF') edge.atk = true
    if (e.code === 'KeyR') edge.shoot = true
  }
  const ku = (e) => { K[e.code] = false }
  const md = (e) => {
    if (paused) return
    if (!locked) { try { canvas.requestPointerLock?.()?.catch?.(() => {}) } catch { /* no lock */ } return }
    if (e.button === 0) { edge.atk = true; mouseL = true }
    if (e.button === 2) edge.shoot = true
  }
  const mu = (e) => { if (e.button === 0) mouseL = false }
  const mm = (e) => {
    if (!locked) return
    view.yaw -= e.movementX * 0.0032
    view.pitch = Math.max(-0.9, Math.min(0.7, view.pitch - e.movementY * 0.0028))
  }
  const ctxm = (e) => e.preventDefault()
  const onLock = () => { locked = document.pointerLockElement === canvas; if (!locked) { mouseL = false; for (const k in K) K[k] = false } }
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  canvas.addEventListener('mousedown', md)
  window.addEventListener('mouseup', mu)
  window.addEventListener('mousemove', mm)
  canvas.addEventListener('contextmenu', ctxm)
  document.addEventListener('pointerlockchange', onLock)

  // ── actions (sword / slingshot / mud) go through the host online ──
  function act(a) {
    if (guest) {
      if (a.kind === 'mud') { if (me.mud <= 0) { handleEvent({ type: 'noMud', id: myId }); return } me.mud-- }
      if (a.kind === 'atk') { me.atkT = 0.3; sfx.swing() }
      if (a.kind === 'shoot') sfx.shoot()
      if (a.kind === 'mud') sfx.throwMud()
      net.send({ t: 'act', a })
    } else SIM.playerAction(s, me, a)
  }
  function use() {
    const nb = SIM.nearby(s, me)
    if (!nb) return
    if (nb.kind === 'dismount') { me.mount = null; me.vy = 4; sfx.mount(); return }
    if (nb.kind === 'ride') {
      me.mount = nb.mount; me.y += 0.5; sfx.mount()
      handleEvent({ type: 'tip', txt: SIM.MOUNTS[nb.mount].desc })
      return
    }
    if (nb.kind === 'talk') {
      if (guest) { net.send({ t: 'talk', npc: nb.npc }); return }
      const d = SIM.talk(s, me, nb.npc)
      showDialog(d)
    }
  }
  function showDialog(d) {
    if (!d) return
    paused = true
    if (document.pointerLockElement) document.exitPointerLock?.()
    sfx.talk()
    opts.onDialog?.(d)
  }

  // ── online ──
  let unlisten = null, lastSend = 0
  const remoteSeen = new Map()
  if (net) {
    unlisten = net.listen((m) => {
      if (!alive || !m) return
      if (mode === 'host') {
        if (m.t === 'me') {
          let p = s.players.find(q => q.id === m.from)
          if (!p) { p = SIM.addPlayer(s, { id: m.from, hero: m.p.hero, name: m.p.name, remote: true }); opts.onEvent?.({ type: 'joined', name: m.p.name }) }
          Object.assign(p, m.p, { remote: true })
          remoteSeen.set(m.from, performance.now())
        } else if (m.t === 'act') {
          const p = s.players.find(q => q.id === m.from)
          if (p) SIM.playerAction(s, p, m.a)
        } else if (m.t === 'talk') {
          const p = s.players.find(q => q.id === m.from)
          if (p) net.send({ t: 'dialog', to: m.from, d: SIM.talk(s, p, m.npc) })
        } else if (m.t === 'buy') {
          SIM.buy(s, null, m.item, m.price)
        } else if (m.t === 'gone') {
          s.players = s.players.filter(p => p.id !== m.from)
          opts.onEvent?.({ type: 'left' })
        }
      } else {
        if (m.t === 'snap') {
          SIM.applySnapshot(s, m.s, myId)
          s.save.berries = m.s.berries
          for (const e of m.ev || []) {
            if (e.type === 'hurt' && e.id === myId) { SIM.hurtPlayer(s, me, e.dmg, e.x, e.z); continue }
            if (e.type === 'webbed' && e.id === myId) me.webT = 1.8
            handleEvent(e)
          }
        } else if (m.t === 'dialog' && m.to === myId) showDialog(m.d)
        else if (m.t === 'gone' || m.t === 'end') opts.onEvent?.({ type: 'left' })
      }
    })
  }

  // ── events → sound + HUD ──
  function handleEvent(e) {
    R.effect(e)
    const mine = !e.id || e.id === myId
    switch (e.type) {
      case 'swing': if (mine) sfx.swing(); break
      case 'shoot': if (mine) sfx.shoot(); break
      case 'throwMud': if (mine) sfx.throwMud(); break
      case 'boom': sfx.boom(); break
      case 'hit': case 'bossHit': case 'ram': sfx.hit(); break
      case 'poof': sfx.poof(); break
      case 'hurt': if (mine && e.dmg > 0) sfx.hurt(); break
      case 'down': if (mine) sfx.down(); break
      case 'jump': if (mine) sfx.jump(); break
      case 'berry': if (mine) sfx.berry(); break
      case 'got': sfx.got(); break
      case 'piece': sfx.piece(); break
      case 'quest': case 'questDone': sfx.quest(); break
      case 'buzz': if (Math.random() < 0.3) sfx.buzz(); break
      case 'webShot': case 'webbed': sfx.web(); break
      case 'stomp': sfx.stomp(); break
      case 'bossStart': sfx.boss(); break
      case 'bossDown': sfx.win(); break
      case 'tunnel': if (mine) sfx.tunnel(); break
      case 'fixed': sfx.zap(); break
      default:
    }
    opts.onEvent?.(e)
  }

  // ── main loop ──
  let hudT = 0, saveT = 0
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000
    last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.1)
    // build my input
    const inp = SIM.blankInput()
    if (!paused && giantDir === 0) {
      inp.mz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0)
      inp.mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0)
      const turn = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)
      view.yaw -= turn * dt * 2.4
      inp.jump = !!K.Space
      inp.jumpE = edge.jump
      inp.down = !!(K.ShiftLeft || K.ShiftRight || K.KeyC)
      inp.sneak = inp.down
    }
    inp.yaw = view.yaw
    inp.pitch = -view.pitch
    me.input = inp
    if (!paused) {
      if (edge.atk || (mouseL && me.atkT <= 0 && me.cd <= 0)) { me.cd = 0.32; act({ kind: 'atk', yaw: view.yaw }) }
      if (edge.shoot && me.shootCd <= 0) { me.shootCd = 0.3; act({ kind: 'shoot', yaw: view.yaw, pitch: -view.pitch + 0.08 }) }
      if (edge.mud) act({ kind: 'mud', yaw: view.yaw, pitch: -view.pitch })
      if (edge.use) use()
    }
    edge.jump = edge.atk = edge.shoot = edge.mud = edge.use = false
    acc += dt
    let n = 0
    while (acc >= 1 / 60 && n < 4) {
      if (guest) {
        SIM.stepPlayer(s, me, 1 / 60)
        // mud puddles refill mud on my own computer
        for (const [x, z] of W.MUD) if (Math.hypot(x - me.x, z - me.z) < 6 && me.mud < SIM.mudMax(s, SIM.heroDef(me.hero))) { me.mudT = (me.mudT || 0) + 1 / 60; if (me.mudT > 0.4) { me.mudT = 0; me.mud++ } }
      } else SIM.step(s, 1 / 60)
      me.input.jumpE = false
      acc -= 1 / 60
      n++
    }
    if (acc > 0.2) acc = 0
    if (!guest) {
      const evs = SIM.takeEvents(s)
      for (const e of evs) handleEvent(e)
      if (net && mode === 'host') {
        pending.push(...evs.filter(e => !['jump', 'swing', 'shoot', 'berry'].includes(e.type) || e.id !== myId))
        if (now - lastSend > 66) {
          lastSend = now
          const snap = SIM.snapshot(s)
          snap.berries = s.save.berries
          net.send({ t: 'snap', s: snap, ev: pending })
          pending = []
        }
        // drop guests we haven't heard from
        for (const [id, t] of remoteSeen) if (performance.now() - t > 20000) { s.players = s.players.filter(p => p.id !== id); remoteSeen.delete(id) }
      }
    } else {
      for (const e of SIM.takeEvents(s)) handleEvent(e)
    }
    // the grow-big ending
    if (giantDir) {
      giant = Math.max(0, Math.min(1, giant + giantDir * dt / 4))
      if (giantDir > 0 && giant >= 1) { giantDir = 0; opts.onEvent?.({ type: 'giantDone' }) }
      if (giantDir < 0 && giant <= 0) { giantDir = 0; opts.onEvent?.({ type: 'smallAgain' }) }
    }
    R.render(s, view, dt, { giant: giant * giant * (3 - 2 * giant) })
    hudT -= dt
    if (hudT <= 0) { hudT = 0.1; opts.onHud?.(hud()) }
    saveT -= dt
    if (saveT <= 0 && !guest) { saveT = 5; opts.onSave?.(s.save) }
  }
  let pending = []
  raf = requestAnimationFrame(frame)
  // guests tell the host where they are on a timer (keeps going even when the tab is busy or hidden)
  const sendMe = guest && net ? setInterval(() => {
    net.send({ t: 'me', p: { hero: me.hero, name: me.name, hat: me.hat, x: me.x, y: me.y, z: me.z, yaw: me.yaw, vx: me.vx, vz: me.vz, hp: me.hp, maxHp: me.maxHp, mount: me.mount, atkT: me.atkT, sneak: me.sneak, hidden: me.hidden, swim: me.swim, down: me.down, mud: me.mud, grounded: me.grounded } })
  }, 66) : 0

  function hud() {
    const nb = me.down > 0 ? null : SIM.nearby(s, me)
    const boss = [s.queen, s.king].find(b => b && !b.dead && b.state !== 'idle' && Math.hypot(b.x - me.x, b.z - me.z) < 70)
    const q = s.save.quests
    const quests = []
    const qnum = (id) => SIM.QUEST_ITEMS.filter(it => it.quest === id && s.save.got.includes(it.id)).length
    if (q.mayor === 'active') quests.push(`🐞 Bop wasps: ${Math.min(SIM.QUEST_NEED.mayor, s.save.qn?.mayor || 0)}/${SIM.QUEST_NEED.mayor}`)
    if (q.shelly === 'active') quests.push(s.save.got.includes('shell') ? '🐌 Bring the shell back to Shelly!' : '🐌 Find Shelly\'s shell by the pond')
    if (q.ribbit === 'active') quests.push(`🐸 Pond pearls: ${qnum('ribbit')}/${SIM.QUEST_NEED.ribbit}`)
    if (q.queen === 'active') quests.push(`🐜 Ant eggs: ${qnum('queen')}/${SIM.QUEST_NEED.queen}`)
    if (q.flo === 'active') quests.push(`✨ Free fireflies: ${qnum('flo')}/${SIM.QUEST_NEED.flo}`)
    if (q.duchess === 'active') quests.push(s.save.got.includes('bell') ? '🐈 Bring the bell to Duchess!' : '🐈 Find Duchess\'s golden bell in the garden')
    if (s.save.pieces.length >= 5 && !s.save.fixed) quests.unshift('⚡ Bring all 5 pieces to Professor Mothsworth on the patio!')
    return {
      hp: me.hp, maxHp: me.maxHp, mud: me.mud, mudMax: SIM.mudMax(s, SIM.heroDef(me.hero)), berries: s.save.berries, pieces: s.save.pieces,
      place: me.place, prompt: nb?.label || '', down: me.down, mount: me.mount, hidden: me.hidden, sneak: me.sneak, locked,
      boss: boss && { name: boss.name, hp: boss.hp, maxHp: boss.maxHp, stun: boss.stun > 0 },
      quests, fixed: s.save.fixed, giant: giant > 0,
      me: { x: me.x, z: me.z, yaw: me.yaw }, others: s.players.filter(p => p.id !== myId).map(p => ({ x: p.x, z: p.z, name: p.name })),
      players: s.players.length,
    }
  }

  const api = {
    closeDialog() { paused = false },
    buy(item, price) {
      if (guest) { net.send({ t: 'buy', item, price }); return true }
      const ok = SIM.buy(s, me, item, price)
      return ok
    },
    setHat(h) { me.hat = h; s.save.hat = h },
    growBig() { giantDir = 1; paused = true; s.save.giant = true; sfx.grow(); if (document.pointerLockElement) document.exitPointerLock?.() },
    shrinkBack() { giantDir = -1; sfx.zap() },
    resume() { paused = false },
    lock() { try { canvas.requestPointerLock?.()?.catch?.(() => {}) } catch { /* no lock */ } },
    save: () => s.save,
    state: s,
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      clearInterval(sendMe)
      unlisten?.()
      if (!guest) opts.onSave?.(s.save)
      window.removeEventListener('keydown', kd)
      window.removeEventListener('keyup', ku)
      canvas.removeEventListener('mousedown', md)
      window.removeEventListener('mouseup', mu)
      window.removeEventListener('mousemove', mm)
      canvas.removeEventListener('contextmenu', ctxm)
      document.removeEventListener('pointerlockchange', onLock)
      if (document.pointerLockElement) document.exitPointerLock?.()
      R.dispose()
    },
  }
  if (import.meta.env?.DEV) window.__shrink = { s, me, SIM, W, api, view, K, R, net }
  return api
}

// The guest's copy of the world (filled in by the host's snapshots)
function mirrorState(save) {
  const s = SIM.createState({ ...save }, {})
  s.enemies = []
  s.drops = []
  return s
}
