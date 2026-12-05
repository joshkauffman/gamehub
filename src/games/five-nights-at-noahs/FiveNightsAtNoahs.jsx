import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import styles from './FiveNightsAtNoahs.module.css'
import { NIGHTS, ALL_NIGHTS, SHOP_ITEMS, shopItemById, EYE_H, BATTERY_MAX } from './constants.js'
import { createNight, step, stepClock, stepPlayer, stepWorld, booksLeft, nearestTarget, toWorld, applyPerks, useItem, dropDecoy } from './engine.js'
import { loadSave, saveCleared, payForNight, coins, buyItem, equip, consumeItem, itemCount, owns, expansionPacks, buyExpansion, nightUnlockedByPack, myPerks, myLook } from './store.js'
import { loadWallet } from '../../hub/coins.js'
import Lobby3D from './Lobby3D.jsx'
import { buildWorld, makeBook, makeExit, makeNoah, animateNoah, makeFriend } from './models.js'
import { hostRoom, joinRoom, MAX_PLAYERS } from './network.js'
import * as sfx from './sound.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

// ── 5 Nights at Noah's ────────────────────────────────────────────────
// First-person 3D: five nights, each inside a different book world. Find
// every book, then get to the exit, while Noah the animatronic (wearing a
// costume from that night's book) hunts you. Shine your flashlight on
// him to freeze him; hold it long enough and he powers down and stomps
// away, but the battery won't last forever.
//
// Play alone, or make a room code and play with up to 3 friends: the
// host's computer runs Noah and the books; everyone moves themselves.
// In a team, getting caught knocks you out for 10 seconds — the night
// is only lost if Noah gets everybody at once.

const COLORS = ['#ff5a5a', '#5ab8ff', '#ffd23a', '#6aff8a']
const NAME_KEY = 'five-nights-at-noahs-name'

const ITEM_KEYS = ['item:speed', 'item:decoy', 'item:battery', 'item:life']

// mp (multiplayer) = null for solo, or { role: 'host'|'guest', myId, players: [{id,name,color}], seed, net, inbox }
function Game({ nightIndex, onEnd, mp }) {
  const mountRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [phase, setPhase] = useState('intro')
  const [toast, setToast] = useState(null)
  const stateRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const s = mp ? createNight(nightIndex, mp.seed, mp.players.map(p => ({ id: p.id, name: p.name }))) : createNight(nightIndex)
    if (mp) s.player = s.players.find(p => p.id === mp.myId) || s.players[0]
    // bring your shop upgrades + extra lives into the night
    const save0 = loadSave()
    const perks = myPerks(save0)
    applyPerks(s.player, perks)
    if (mp?.role === 'guest') mp.net.send({ type: 'perks', perks })
    stateRef.current = s
    const night = s.night
    const me = s.player
    if (import.meta.env.DEV) window.__noah = { get state() { return stateRef.current } } // dev/test hook

    // ── three.js scene
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(night.sky)
    scene.fog = new THREE.Fog(night.fog, night.fogNear, night.fogFar)
    const camera = new THREE.PerspectiveCamera(72, mount.clientWidth / mount.clientHeight, 0.05, 400)
    scene.add(camera)
    scene.add(new THREE.AmbientLight(night.ambient, night.ambientI))
    scene.add(new THREE.HemisphereLight(0x8899cc, 0x221a10, 0.35))
    const flash = new THREE.SpotLight(0xfff2d0, 30, 24, 0.42, 0.45, 1.4)
    flash.position.set(0.25, -0.2, 0)
    camera.add(flash)
    flash.target.position.set(0.1, -0.15, -5)
    camera.add(flash.target)
    const aura = new THREE.PointLight(0xffe8c8, 0.6, 5, 2)
    camera.add(aura)

    const world = buildWorld(scene, s)
    const bookMeshes = s.books.map(b => { const m = makeBook(night); m.position.set(b.x, 1.1, b.z); scene.add(m); return m })
    const exit = makeExit(night)
    exit.position.set(s.exit.x, 0, s.exit.z)
    scene.add(exit)
    const exitLight = new THREE.PointLight(0x5aff7a, 0, 8, 1.6)
    exitLight.position.set(s.exit.x, 1.6, s.exit.z)
    scene.add(exitLight)
    const decoyMesh = makeBook({ ...night, book: '???' })
    decoyMesh.visible = false
    scene.add(decoyMesh)
    const noah = makeNoah(night.noah)
    noah.scale.setScalar(1.15)
    scene.add(noah)
    // friends
    const friendModels = new Map()
    if (mp) {
      for (const p of s.players) {
        if (p === me) continue
        const info = mp.players.find(x => x.id === p.id)
        const m = makeFriend(p.name || 'Friend', info?.color || '#fff', info?.look)
        m.position.set(p.x, 0, p.z)
        scene.add(m); friendModels.set(p.id, m)
      }
    }

    // ── input
    const keys = new Set()
    let mouseDX = 0, mouseDY = 0, toggleLight = false, useSlot = -1
    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if (e.code === 'KeyF' || e.code === 'Space') { if (!e.repeat) toggleLight = true }
      const digit = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
      if (digit >= 0 && !e.repeat) useSlot = digit
      if (e.code === 'KeyM') sfx.setMuted(!sfx.isMuted())
      keys.add(e.code)
    }
    const onKeyUp = (e) => keys.delete(e.code)
    const onMouseMove = (e) => { if (document.pointerLockElement === renderer.domElement) { mouseDX += e.movementX; mouseDY += e.movementY } }
    const onMouseDown = () => {
      sfx.audio()
      if (document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.()
      else toggleLight = true
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('mousemove', onMouseMove)
    renderer.domElement.addEventListener('mousedown', onMouseDown)
    const onResize = () => {
      renderer.setSize(mount.clientWidth, mount.clientHeight)
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', onResize)

    sfx.audio()
    sfx.startAmbience(night.id)

    const nameOf = (id) => (mp?.players.find(p => p.id === id)?.name) || 'Someone'
    let toastTimer = 0
    const showToast = (text) => { setToast({ text, key: Math.random() }); clearTimeout(toastTimer); toastTimer = setTimeout(() => setToast(null), 2600) }
    const removeFriend = (id) => {
      const m = friendModels.get(id); if (m) { scene.remove(m); friendModels.delete(id) }
      s.players = s.players.filter(p => p.id !== id)
      showToast(`${nameOf(id)} left the room`)
    }

    // ── multiplayer messages
    let lastSnap = null
    let scareT = 99
    if (mp) {
      mp.inbox.current = (from, msg) => {
        if (msg.type === 'left') { removeFriend(mp.role === 'host' ? from : msg.id); return }
        if (mp.role === 'host') {
          if (msg.type === 'me') {
            const p = s.players.find(x => x.id === from)
            if (p && p.down <= 0) { p.x = msg.x; p.z = msg.z; p.yaw = msg.yaw; p.light = msg.light; p.sprinting = msg.sprinting; p.moving = msg.moving }
          } else if (msg.type === 'perks') {
            const p = s.players.find(x => x.id === from); if (p) applyPerks(p, msg.perks)
          } else if (msg.type === 'decoy') dropDecoy(s, msg.x, msg.z)
        } else if (msg.type === 'snap') lastSnap = msg
        else if (msg.type === 'event' && msg.ev.type === 'caught' && msg.ev.id !== me.id) showToast(`😱 ${night.noahName} got ${nameOf(msg.ev.id)}! Back in 10 seconds…`)
        else if (msg.type === 'event' && msg.ev.type === 'lifeUsed') {
          if (msg.ev.id === me.id) { consumeItem('item:life'); me.lives = Math.max(0, me.lives - 1); me.x = toWorld(s.start[0]); me.z = toWorld(s.start[1]); me.graceT = 4; scareT = 0; sfx.jumpscare(); showToast('❤️ Your Extra Life saved you!') }
          else showToast(`❤️ ${nameOf(msg.ev.id)} used an Extra Life!`)
        }
      }
    }
    function applySnapshot(snap) {
      const n = s.noah
      Object.assign(n, snap.noah)
      s.decoy = snap.decoy
      snap.taken.forEach((t, i) => { if (s.books[i]) s.books[i].taken = !!t })
      s.exitOpen = snap.exitOpen
      for (const sp of snap.players) {
        const p = s.players.find(x => x.id === sp.id)
        if (!p) continue
        if (p === me) {
          // the host decides when you're knocked out and when you're back
          if (p.down > 0 && sp.down <= 0) { p.x = toWorld(s.start[0]); p.z = toWorld(s.start[1]); p.graceT = 4; p.battery = BATTERY_MAX; showToast('You\'re back! Be careful…') }
          if (p.down <= 0 && sp.down > 0) { scareT = 0; sfx.jumpscare() }
          p.down = sp.down
        } else { p.x = sp.x; p.z = sp.z; p.yaw = sp.yaw; p.light = sp.light; p.down = sp.down }
      }
      if (snap.status === 'escaped' || snap.status === 'caught') s.status = snap.status
    }

    // ── loop
    let last = performance.now(), raf = 0, hudT = 0, sendT = 0, ended = false, endT = 0
    let lastPhase = 'intro'
    const prev = { steps: 0, spots: 0, retreats: 0, taken: 0 }
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const p = me, n = s.noah
      const turnKeys = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0)
      const input = {
        forward: keys.has('KeyW') || keys.has('ArrowUp'),
        back: keys.has('KeyS') || keys.has('ArrowDown'),
        left: keys.has('KeyA'), right: keys.has('KeyD'),
        sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        turn: -mouseDX * 0.0024 + turnKeys * 2.4 * dt,
        pitch: -mouseDY * 0.0022,
        toggleLight,
      }
      mouseDX = 0; mouseDY = 0; toggleLight = false
      if (useSlot >= 0 && s.status === 'playing') {
        const id = ITEM_KEYS[useSlot], kind = id.slice(5)
        if (itemCount(loadSave(), id) > 0 && useItem(s, me, kind)) {
          consumeItem(id)
          if (kind === 'decoy' && mp?.role === 'guest') { mp.net.send({ type: 'decoy', x: me.x, z: me.z }); s.decoy = null }
          showToast({ speed: '🧪 Speed Potion! Zoom!', decoy: '📘 Decoy dropped — Noah will go after it!', battery: '🔋 Battery full!' }[kind])
          sfx.bookChime(false)
        }
        useSlot = -1
      }

      if (!mp) step(s, input, dt)
      else if (dt > 0) {
        stepClock(s, dt)
        if (s.status === 'playing') {
          stepPlayer(s, me, input, dt)
          if (mp.role === 'host') stepWorld(s, dt)
          else if (lastSnap) { applySnapshot(lastSnap); lastSnap = null }
        } else if (mp.role === 'guest' && lastSnap) { applySnapshot(lastSnap); lastSnap = null }
        sendT -= dt
        if (sendT <= 0) {
          sendT = 1 / 20
          if (mp.role === 'host') {
            mp.net.broadcast({
              type: 'snap', status: s.status, exitOpen: s.exitOpen, taken: s.books.map(b => (b.taken ? 1 : 0)),
              noah: { x: n.x, z: n.z, yaw: n.yaw, mode: n.mode, frozen: n.frozen, walkPhase: n.walkPhase, steps: n.steps, spots: n.spots, retreats: n.retreats, graceT: n.graceT },
              decoy: s.decoy || null,
              players: s.players.map(pl => ({ id: pl.id, x: pl.x, z: pl.z, yaw: pl.yaw, light: pl.light, down: pl.down })),
            })
          } else if (s.status === 'playing') {
            mp.net.send({ type: 'me', x: me.x, z: me.z, yaw: me.yaw, light: me.light, sprinting: me.sprinting, moving: me.moving })
          }
        }
      }

      // sounds: footsteps / spotted / retreat come from counters so every computer hears them
      const myDist = Math.hypot(n.x - p.x, n.z - p.z)
      if (n.steps > prev.steps) sfx.noahStep(myDist)
      if (n.spots > prev.spots) sfx.spotted()
      if (n.retreats > prev.retreats) sfx.powerDown()
      const takenNow = s.books.length - booksLeft(s)
      if (takenNow > prev.taken) sfx.bookChime(takenNow === s.books.length)
      prev.steps = n.steps; prev.spots = n.spots; prev.retreats = n.retreats; prev.taken = takenNow
      for (const ev of s.events) {
        if (ev.type === 'click') sfx.click()
        else if (ev.type === 'caught') {
          if (!mp || ev.id === me.id) { scareT = 0; sfx.jumpscare() }
          else showToast(`😱 ${night.noahName} got ${nameOf(ev.id)}! Back in 10 seconds…`)
          if (mp?.role === 'host') mp.net.broadcast({ type: 'event', ev })
        } else if (ev.type === 'revived' && ev.id === me.id) showToast('You\'re back! Be careful…')
        else if (ev.type === 'lifeUsed') {
          if (ev.id === me.id) { consumeItem('item:life'); scareT = 0; sfx.jumpscare(); showToast('❤️ Your Extra Life saved you! Back to the start…') }
          else showToast(`❤️ ${nameOf(ev.id)} used an Extra Life!`)
          if (mp?.role === 'host') mp.net.broadcast({ type: 'event', ev })
        } else if (ev.type === 'decoyGone') showToast('📘 Noah found the decoy… it\'s a fake!')
      }
      s.events.length = 0
      if (s.status !== lastPhase) {
        lastPhase = s.status
        setPhase(s.status)
        if (s.status === 'caught' || s.status === 'escaped') {
          sfx.stopAmbience()
          if (s.status === 'escaped') sfx.sixAM()
          else if (scareT > 1.6) { scareT = 0; sfx.jumpscare() }
        }
      }

      // camera (lying on the floor while knocked out)
      scareT += dt
      const knocked = p.down > 0 && scareT > 1.6
      const bob = p.moving && p.down <= 0 ? Math.sin(p.bob) * 0.05 : 0
      camera.position.set(p.x, knocked ? 0.4 : EYE_H + bob, p.z)
      camera.rotation.set(0, 0, 0)
      camera.rotateY(p.yaw)
      camera.rotateX(knocked ? 0.9 : p.pitch)
      flash.intensity = p.light && p.down <= 0 ? 30 * (p.battery < 15 ? (Math.random() < 0.15 ? 0.2 : 1) : 1) : 0

      // Noah
      noah.position.set(n.x, 0, n.z)
      noah.rotation.y = n.yaw + Math.PI // the model faces +z; n.yaw is a -z heading
      animateNoah(noah, n, s.t)
      noah.visible = s.status !== 'intro'

      // jump-scare: Noah lunges right into your face
      if (scareT < 1.6) {
        const k = Math.min(1, scareT / 0.18)
        const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
        noah.visible = true
        noah.position.set(p.x + fx * (1.9 - k * 0.85), -0.95 + Math.sin(scareT * 50) * 0.05, p.z + fz * (1.9 - k * 0.85))
        noah.rotation.y = p.yaw
        noah.userData.jaw.rotation.x = 0.6
        noah.userData.eyeMat.color.setHex(0xff1a0a)
        noah.userData.arms.slice(0, 2).forEach(a => { a.rotation.x = -1.6 })
        camera.position.y = EYE_H
        camera.rotation.set(0, 0, 0); camera.rotateY(p.yaw + Math.sin(scareT * 60) * 0.04); camera.rotateX(0.05 + Math.sin(scareT * 47) * 0.04)
        flash.intensity = 40
      }
      if (!ended && s.status === 'caught' && scareT > 1.6) { ended = true; onEnd('caught', s) }
      if (!ended && s.status === 'escaped') { endT += dt; if (endT > 0.3) { ended = true; onEnd('escaped', s) } }

      // friends
      for (const [id, m] of friendModels) {
        const f = s.players.find(x => x.id === id)
        if (!f) continue
        m.position.x += (f.x - m.position.x) * Math.min(1, dt * 12)
        m.position.z += (f.z - m.position.z) * Math.min(1, dt * 12)
        m.rotation.y = f.yaw
        m.visible = f.down <= 0
        m.userData.beam.visible = !!f.light
      }

      // books and exit
      s.books.forEach((b, i) => {
        const m = bookMeshes[i]
        m.visible = !b.taken
        m.position.y = 1.1 + Math.sin(s.t * 2 + b.bob) * 0.12
        m.userData.book.rotation.y = s.t * 1.4 + b.bob
        m.userData.halo.scale.setScalar(1 + Math.sin(s.t * 3 + b.bob) * 0.12)
      })
      decoyMesh.visible = !!s.decoy
      if (s.decoy) { decoyMesh.position.set(s.decoy.x, 0.9 + Math.sin(s.t * 3) * 0.1, s.decoy.z); decoyMesh.userData.book.rotation.y = s.t * 3 }
      exitLight.intensity = s.exitOpen ? 8 + Math.sin(s.t * 4) * 2 : 0
      exit.userData.portal.material.color.setHex(s.exitOpen ? 0x5aff9a : 0x2a2a32)
      for (const l of world.lights) l.light.intensity = l.base * (0.85 + Math.sin(s.t * 9 + l.phase) * 0.08 + Math.random() * 0.07)

      renderer.render(scene, camera)

      hudT -= dt
      if (hudT <= 0) {
        hudT = 0.08
        const tgt = nearestTarget(s)
        setHud({
          left: booksLeft(s), total: s.books.length, battery: p.battery / (p.batteryMax || BATTERY_MAX), stamina: p.stamina / (p.staminaMax || 3.2),
          items: ITEM_KEYS.map(id => itemCount(loadSave(), id)), speed: p.speedT > 0,
          light: p.light, exitOpen: s.exitOpen, frozen: n.frozen, retreat: n.mode === 'retreat', chase: n.mode === 'chase',
          danger: p.down > 0 ? 0 : Math.max(0, 1 - myDist / 10), arrow: tgt ? tgt.angle : null, arrowExit: tgt?.exit,
          locked: document.pointerLockElement === renderer.domElement, down: knocked ? Math.max(1, Math.ceil(p.down)) : 0,
          team: mp ? s.players.map(pl => ({ id: pl.id, name: pl.id === me.id ? 'You' : (pl.name || 'Friend'), down: pl.down > 0, color: mp.players.find(x => x.id === pl.id)?.color })) : null,
        })
      }
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      if (mp) mp.inbox.current = null
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      if (document.pointerLockElement) document.exitPointerLock?.()
      sfx.stopAmbience()
      clearTimeout(toastTimer)
      renderer.dispose()
      scene.traverse(o => { o.geometry?.dispose?.(); if (Array.isArray(o.material)) o.material.forEach(m => m.dispose?.()); else o.material?.dispose?.() })
      mount.removeChild(renderer.domElement)
    }
  }, [nightIndex, onEnd, mp])

  const night = ALL_NIGHTS[nightIndex]
  return (
    <div className={styles.stage}>
      <div ref={mountRef} className={styles.mount} />
      {hud && phase === 'playing' && (
        <>
          <div className={styles.danger} style={{ opacity: hud.danger * (hud.chase ? 1 : 0.6) }} />
          <div className={styles.topBar}>
            <span className={styles.pill}>🌙 {night.pack ? 'Bonus Night' : `Night ${nightIndex + 1}`}: {night.book}</span>
            <span className={styles.pill}>{hud.exitOpen ? '🚪 Find the EXIT!' : `📚 ${hud.total - hud.left} / ${hud.total} books`}</span>
          </div>
          {hud.team && (
            <div className={styles.team}>
              {hud.team.map(t => <span key={t.id} style={{ color: t.color }}>{t.down ? '😵' : '🔦'} {t.name}</span>)}
            </div>
          )}
          {hud.arrow != null && !hud.down && (
            <div className={styles.compass} title="Points to the nearest book">
              <div className={styles.arrow} style={{ transform: `rotate(${-hud.arrow}rad)`, color: hud.arrowExit ? '#5aff9a' : '#ffd86a' }}>▲</div>
              <small>{hud.arrowExit ? 'exit' : 'book'}</small>
            </div>
          )}
          <div className={styles.meters}>
            <div className={styles.meter}><span>🔦</span><div className={styles.bar}><div style={{ width: `${hud.battery * 100}%`, background: hud.battery < 0.2 ? '#ff4a4a' : '#ffd86a' }} /></div></div>
            <div className={styles.meter}><span>🏃</span><div className={styles.bar}><div style={{ width: `${hud.stamina * 100}%`, background: hud.speed ? '#ff8aff' : '#6ad8ff' }} /></div></div>
          </div>
          <div className={styles.itemBar}>
            {ITEM_KEYS.map((id, k) => {
              const it = shopItemById(id)
              return <div key={id} className={`${styles.itemSlot} ${hud.items[k] ? '' : styles.itemEmpty}`} title={it.desc}>
                <small>{k < 3 ? k + 1 : 'auto'}</small><span>{it.icon}</span><b>×{hud.items[k]}</b>
              </div>
            })}
          </div>
          {hud.down > 0 && <div className={styles.downCard}><h2>😵 {night.noahName} got you!</h2><p>Your friends can still find the books. You'll be back in <b>{hud.down}</b>…</p></div>}
          {!hud.down && hud.frozen && <div className={styles.status}>🔦 {night.noahName} is FROZEN in the light! Keep it on him…</div>}
          {!hud.down && hud.retreat && <div className={styles.status}>⚡ {night.noahName} powered down and stomped away!</div>}
          {!hud.down && !hud.frozen && !hud.retreat && hud.chase && <div className={`${styles.status} ${styles.statusDanger}`}>👀 {night.noahName} is hunting! Shine your light on him or RUN!</div>}
          {!hud.locked && !hud.down && <div className={styles.clickHint}>Click to look around with the mouse</div>}
          {toast && <div key={toast.key} className={styles.toast}>{toast.text}</div>}
        </>
      )}
      {phase === 'intro' && (
        <div className={styles.introCard}>
          <h2>{night.title}</h2>
          <p>{night.intro}</p>
          <p className={styles.small}>Find all {night.books} <b>{night.book}</b> books, then escape through the exit.{mp ? ' Work together: if Noah catches someone, they\'re out for 10 seconds.' : ''}</p>
          <p className={styles.small}>Click to look around · WASD / arrows to walk · Shift to run · F or click for the flashlight</p>
        </div>
      )}
    </div>
  )
}

// ── Lobby: make or join a room with a code ────────────────────────────
function Lobby({ room, onCreate, onJoin, onStart, onLeave, setNight, unlocked, error }) {
  const [name, setName] = useState(() => { try { return localStorage.getItem(NAME_KEY) || '' } catch { return '' } })
  const [code, setCode] = useState('')
  const saveName = (v) => { setName(v); try { localStorage.setItem(NAME_KEY, v) } catch { /* ignore */ } }
  const finalName = name.trim() || 'Player'

  if (!room) {
    return (
      <div className={styles.center}>
        <h1 className={styles.title}>👥 Play with Friends</h1>
        <p className={styles.blurb}>Up to {MAX_PLAYERS} players hunt for the books together. One person makes a room, and everyone else types in the code.</p>
        <label className={styles.field}>Your name
          <input value={name} maxLength={12} placeholder="Type your name" onChange={e => saveName(e.target.value)} />
        </label>
        <div className={styles.lobbyCols}>
          <div className={styles.lobbyBox}>
            <h3>Make a room</h3>
            <p className={styles.small}>You'll get a code to tell your friends.</p>
            <button className={styles.bigBtn} onClick={() => onCreate(finalName)}>✨ Create room</button>
          </div>
          <div className={styles.lobbyBox}>
            <h3>Join a room</h3>
            <input className={styles.codeInput} value={code} maxLength={4} placeholder="CODE" onChange={e => setCode(e.target.value.toUpperCase())} />
            <button className={styles.bigBtn} disabled={code.trim().length !== 4} onClick={() => onJoin(code, finalName)}>🚪 Join</button>
          </div>
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <button className={styles.smallBtn} onClick={onLeave}>← Back</button>
      </div>
    )
  }

  const isHost = room.role === 'host'
  return (
    <div className={styles.center}>
      <h1 className={styles.title}>👥 Room</h1>
      {room.code ? <div className={styles.codeBig}>{room.code}</div> : <p className={styles.blurb}>{isHost ? 'Making a room…' : 'Joining…'}</p>}
      {isHost && room.code && <p className={styles.small}>Tell your friends this code. They pick “Play with Friends” → Join.</p>}
      <div className={styles.playerList}>
        {room.players.map((p, i) => (
          <div key={p.id} className={styles.playerChip} style={{ borderColor: p.color, color: p.color }}>
            {i === 0 ? '👑' : '🔦'} {p.name}{p.id === room.myId ? ' (you)' : ''}
          </div>
        ))}
        {Array.from({ length: Math.max(0, MAX_PLAYERS - room.players.length) }).map((_, i) => <div key={'e' + i} className={`${styles.playerChip} ${styles.emptyChip}`}>waiting…</div>)}
      </div>
      <div className={styles.nightGrid}>
        {ALL_NIGHTS.map((n, i) => (isHost && !unlocked[i] && n.pack) ? null : (
          <button key={n.id} className={`${styles.nightCard} ${styles['n_' + n.id]} ${room.night === i ? styles.nightPicked : ''}`}
            disabled={!isHost || !unlocked[i]} onClick={() => setNight(i)}>
            <span className={styles.nightNum}>{!unlocked[i] && isHost ? '🔒' : n.pack ? '★ Bonus' : `Night ${i + 1}`}</span>
            <b>{n.book}</b>
          </button>
        ))}
      </div>
      {isHost
        ? <button className={styles.bigBtn} disabled={!room.code} onClick={onStart}>▶ Start {ALL_NIGHTS[room.night].book}{room.players.length === 1 ? ' (alone)' : ` with ${room.players.length} players`}</button>
        : <p className={styles.blurb}>Waiting for the host to pick a night and start…</p>}
      {error && <p className={styles.error}>{error}</p>}
      <button className={styles.smallBtn} onClick={onLeave}>← Leave room</button>
    </div>
  )
}

// ── The shop (opened at Bolt's counter, or at the mirror for looks) ───
const TABS = [
  { id: 'expansions', label: '📚 Expansions' },
  { id: 'upgrade', label: '🔦 Flashlight' },
  { id: 'look', label: '🧢 Hats & Outfits' },
  { id: 'item', label: '🧪 Power-ups' },
  { id: 'decor', label: '🛋️ Lobby Decor' },
]
function Shop({ startTab, onClose, onChange }) {
  const [tab, setTab] = useState(startTab || 'expansions')
  const [save, setSave] = useState(loadSave)
  const [wallet, setWallet] = useState(loadWallet)
  const [msg, setMsg] = useState(null)
  const refresh = (m) => { setSave(loadSave()); setWallet(loadWallet()); setMsg(m); onChange() }
  useEffect(() => {
    const onKey = (e) => { if (e.code === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const items = tab === 'look' ? SHOP_ITEMS.filter(i => i.kind === 'hat' || i.kind === 'outfit') : SHOP_ITEMS.filter(i => i.kind === tab)
  return (
    <div className={styles.overlay}>
      <div className={styles.shopPanel}>
        <div className={styles.shopHead}>
          <h2>{tab === 'look' ? '🪞 Wardrobe' : '🤖 Bolt\'s Shop'}</h2>
          <span className={styles.pill}>🪙 {wallet.balance} hub coins</span>
          <button className={styles.smallBtn} onClick={onClose}>✕ Close</button>
        </div>
        <div className={styles.tabs}>
          {TABS.map(t => <button key={t.id} className={`${styles.tab} ${tab === t.id ? styles.tabOn : ''}`} onClick={() => { setTab(t.id); setMsg(null) }}>{t.label}</button>)}
        </div>
        {msg && <p className={styles.shopMsg}>{msg}</p>}
        <div className={styles.shopGrid}>
          {tab === 'expansions' && expansionPacks().map(pk => {
            const have = wallet.owned.includes(pk.id)
            return (
              <div key={pk.id} className={`${styles.shopCard} ${styles.packCard}`}>
                <div className={styles.shopIcon}>{pk.icon}</div>
                <b>{pk.name}</b>
                <p>{pk.desc}</p>
                <ul>{pk.contents.map(c => <li key={c}>{c}</li>)}</ul>
                {have ? <span className={styles.owned}>✔ Yours — find its door in the lobby!</span>
                  : <button className={styles.buyBtn} disabled={wallet.balance < pk.price} onClick={() => refresh(buyExpansion(pk.id).msg)}>Buy · 🪙 {pk.price}</button>}
              </div>
            )
          })}
          {tab !== 'expansions' && items.map(it => {
            const have = it.kind !== 'item' && owns(save, it.id)
            const wearing = (it.kind === 'hat' && save.hat === it.id) || (it.kind === 'outfit' && save.outfit === it.id)
            return (
              <div key={it.id} className={`${styles.shopCard} ${wearing ? styles.wearing : ''}`}>
                <div className={styles.shopIcon}>{it.icon}</div>
                <b>{it.name}</b>
                {it.desc && <p>{it.desc}</p>}
                {it.kind === 'item' && <p className={styles.small}>You have <b>{itemCount(save, it.id)}</b>{it.key < 4 ? ` · press ${it.key} in a night` : ''}</p>}
                {have
                  ? (it.kind === 'hat' || it.kind === 'outfit'
                    ? <button className={styles.buyBtn} onClick={() => { equip(it.kind, it.id); refresh(wearing ? `Took off the ${it.name}` : `Now wearing: ${it.icon} ${it.name}`) }}>{wearing ? '✔ Wearing (take off)' : 'Wear it'}</button>
                    : <span className={styles.owned}>✔ {it.kind === 'decor' ? 'In your lobby' : 'Yours'}</span>)
                  : <button className={styles.buyBtn} disabled={wallet.balance < it.price} onClick={() => refresh(buyItem(it.id).msg)}>Buy · 🪙 {it.price}</button>}
              </div>
            )
          })}
        </div>
        <p className={styles.small}>Earn hub coins by surviving nights here (and by playing everything else in the GameHub).</p>
      </div>
    </div>
  )
}

export default function FiveNightsAtNoahs() {
  const navigate = useNavigate()
  const [screen, setScreen] = useState('hub') // hub | play | caught | escaped | won
  const [overlay, setOverlay] = useState(null) // null | { kind: 'shop', tab } | { kind: 'friends' }
  const [nightIndex, setNightIndex] = useState(0)
  const [gameKey, setGameKey] = useState(0)
  const [result, setResult] = useState(null)
  const [save, setSave] = useState(loadSave)
  const [version, setVersion] = useState(0)
  const [room, setRoom] = useState(null) // { role, code, myId, players, night }
  const [mp, setMp] = useState(null)
  const [error, setError] = useState(null)
  const [lobbyMsg, setLobbyMsg] = useState(null)
  const lobbyPos = useRef(null)
  const netRef = useRef(null)
  const inboxRef = useRef(null) // the running Game's message handler
  const roomRef = useRef(null)
  roomRef.current = room

  const mainCleared = Object.keys(save.cleared || {}).filter(k => Number(k) < NIGHTS.length).length
  const unlocked = ALL_NIGHTS.map((n, i) => (n.pack ? nightUnlockedByPack(n) : UNLOCK_ALL || i <= mainCleared))
  const lobbyInfo = useMemo(() => ({
    key: `${version}:${JSON.stringify(save)}`,
    unlocked, cleared: ALL_NIGHTS.map((_, i) => !!save.cleared?.[i]), clearedCount: Object.keys(save.cleared || {}).length,
    coins: coins(), look: myLook(save), decor: save.owned.filter(id => id.startsWith('decor:')),
  }), [save, version]) // eslint-disable-line react-hooks/exhaustive-deps
  const refreshSave = () => { setSave(loadSave()); setVersion(v => v + 1) }

  const start = (i) => { sfx.audio(); setMp(null); setOverlay(null); setNightIndex(i); setGameKey(k => k + 1); setScreen('play') }
  const goHub = () => { refreshSave(); setOverlay(room ? { kind: 'friends' } : null); setScreen('hub') }

  function onLobbyAction(kind, i, pos) {
    sfx.audio()
    lobbyPos.current = pos
    setLobbyMsg(null)
    if (kind === 'door') {
      const n = ALL_NIGHTS[i]
      if (unlocked[i]) start(i)
      else if (n.pack) setOverlay({ kind: 'shop', tab: 'expansions' })
    } else if (kind === 'shop') setOverlay({ kind: 'shop', tab: 'expansions' })
    else if (kind === 'mirror') setOverlay({ kind: 'shop', tab: 'look' })
    else if (kind === 'friends') { setError(null); setOverlay({ kind: 'friends' }) }
    else if (kind === 'exit') navigate('/')
  }

  // ── room plumbing
  const leaveRoom = () => { netRef.current?.destroy(); netRef.current = null; setRoom(null); setMp(null) }
  useEffect(() => () => netRef.current?.destroy(), [])
  useEffect(() => { if (import.meta.env.DEV) window.__noahRoom = { get room() { return roomRef.current } } }, [])

  // host: keep everyone's lobby in sync whenever the room changes
  useEffect(() => {
    if (room?.role === 'host' && room.code) netRef.current?.broadcast({ type: 'lobby', code: room.code, players: room.players, night: room.night })
  }, [room])

  function createRoom(name) {
    setError(null)
    sfx.audio()
    const myId = 'host'
    setRoom({ role: 'host', code: null, myId, players: [{ id: myId, name, color: COLORS[0], look: myLook(loadSave()) }], night: 0 })
    netRef.current = hostRoom({
      onReady: (code) => setRoom(r => r && { ...r, code }),
      onJoin: () => {},
      onLeave: (id) => {
        setRoom(r => r && { ...r, players: r.players.filter(p => p.id !== id) })
        netRef.current?.broadcast({ type: 'left', id })
        inboxRef.current?.(id, { type: 'left', id })
      },
      onMessage: (from, msg) => {
        if (msg.type === 'hello') {
          setRoom(r => {
            if (!r || r.players.some(p => p.id === from)) return r
            const used = new Set(r.players.map(p => p.color))
            return { ...r, players: [...r.players, { id: from, name: String(msg.name || 'Friend').slice(0, 12), color: COLORS.find(c => !used.has(c)) || '#fff', look: msg.look || null }] }
          })
        } else inboxRef.current?.(from, msg)
      },
      onError: (err) => setError(`Couldn't make a room (${err.type || 'network'}). Check your internet and try again.`),
    })
  }

  function joinRoomCode(code, name) {
    setError(null)
    sfx.audio()
    setRoom({ role: 'guest', code: code.toUpperCase(), myId: null, players: [], night: 0 })
    netRef.current = joinRoom(code, {
      onOpen: (myId) => { setRoom(r => r && { ...r, myId }); netRef.current.send({ type: 'hello', name, look: myLook(loadSave()) }) },
      onMessage: (msg) => {
        if (msg.type === 'full') { setError('That room is full (4 players max).'); leaveRoom(); return }
        if (msg.type === 'lobby') {
          setRoom(r => r && { ...r, code: msg.code, players: msg.players, night: msg.night })
          if (msg.backToLobby) { setMp(null); refreshSave(); setOverlay({ kind: 'friends' }); setScreen('hub') }
          return
        }
        if (msg.type === 'start') {
          const r = roomRef.current
          setNightIndex(msg.night)
          setOverlay(null)
          setMp({ role: 'guest', myId: r.myId, players: msg.players, seed: msg.seed, net: netRef.current, inbox: inboxRef })
          setGameKey(k => k + 1)
          setScreen('play')
          return
        }
        inboxRef.current?.('host', msg)
      },
      onClose: () => { setError('The host left the room.'); netRef.current = null; setRoom(null); setMp(null); refreshSave(); setOverlay({ kind: 'friends' }); setScreen('hub') },
      onError: (err) => {
        setError(err.type === 'peer-unavailable' ? `No room with code ${code.toUpperCase()}. Check the code and try again!` : `Couldn't connect (${err.type || 'network'}).`)
        netRef.current?.destroy(); netRef.current = null; setRoom(null)
      },
    })
  }

  function startRoomNight() {
    const r = room
    const seed = Math.floor(Math.random() * 1e9)
    netRef.current?.broadcast({ type: 'start', night: r.night, seed, players: r.players })
    setNightIndex(r.night)
    setOverlay(null)
    setMp({ role: 'host', myId: r.myId, players: r.players, seed, net: netRef.current, inbox: inboxRef })
    setGameKey(k => k + 1)
    setScreen('play')
  }
  function backToLobby(nextNight) {
    const night = nextNight ?? room.night
    setRoom(r => ({ ...r, night }))
    netRef.current?.broadcast({ type: 'lobby', code: room.code, players: room.players, night, backToLobby: true })
    setMp(null)
    goHub()
    setOverlay({ kind: 'friends' })
  }

  const onEnd = useRef(null)
  onEnd.current = (how, s) => {
    if (how === 'escaped') {
      saveCleared(s.nightIndex, Math.round(s.t))
      const earned = payForNight(s.nightIndex, s.books.length, !!mp)
      setSave(loadSave())
      setResult({ time: Math.round(s.t), earned })
      setScreen(s.nightIndex === NIGHTS.length - 1 ? 'won' : 'escaped')
    } else {
      setResult({ books: s.books.filter(b => b.taken).length, total: s.books.length })
      setScreen('caught')
    }
  }
  const [stableOnEnd] = useState(() => (how, s) => onEnd.current(how, s))
  const inRoom = !!room && !!mp
  const isHost = room?.role === 'host'
  const waitHost = <p className={styles.blurb}>Waiting for the host…</p>
  const night = ALL_NIGHTS[nightIndex]
  const nextMain = !night.pack && nightIndex + 1 < NIGHTS.length ? nightIndex + 1 : null

  return (
    <div className={styles.page}>
      {screen === 'hub' && (
        <>
          <Lobby3D info={lobbyInfo} onAction={onLobbyAction} overlayOpen={!!overlay} startPos={lobbyPos.current} />
          {lobbyMsg && <div className={styles.toast}>{lobbyMsg}</div>}
          {overlay?.kind === 'shop' && <Shop startTab={overlay.tab} onClose={() => { setOverlay(null); refreshSave() }} onChange={() => {}} />}
          {overlay?.kind === 'friends' && (
            <div className={styles.overlay}>
              <div className={styles.friendsPanel}>
                <Lobby room={room} error={error} unlocked={unlocked}
                  onCreate={createRoom} onJoin={joinRoomCode} onStart={startRoomNight}
                  setNight={(i) => setRoom(r => ({ ...r, night: i }))}
                  onLeave={() => { leaveRoom(); setError(null); setOverlay(null) }} />
              </div>
            </div>
          )}
        </>
      )}

      {screen === 'play' && <Game key={gameKey} nightIndex={nightIndex} onEnd={stableOnEnd} mp={mp} />}

      {screen === 'caught' && result && (
        <div className={`${styles.center} ${styles.caught}`}>
          <h1 className={styles.title}>😱 {night.noahName} got {inRoom ? 'everybody' : 'you'}!</h1>
          <p className={styles.blurb}>{inRoom ? 'The team' : 'You'} found {result.books} of {result.total} books. Tip: when he's hunting, turn around and keep your flashlight on him until he powers down. Power-ups from Bolt's shop help too!</p>
          <div className={styles.row}>
            {inRoom
              ? (isHost ? <button className={styles.bigBtn} onClick={() => backToLobby()}>👥 Back to the room</button> : waitHost)
              : <>
                <button className={styles.bigBtn} onClick={() => start(nightIndex)}>🔁 Try again</button>
                <button className={styles.smallBtn} onClick={goHub}>📚 Back to the lobby</button>
              </>}
          </div>
        </div>
      )}

      {screen === 'escaped' && result && (
        <div className={styles.center}>
          <h1 className={styles.title}>🌅 6 AM! {inRoom ? 'Your team' : 'You'} survived {night.pack ? 'the Bonus Night' : `Night ${nightIndex + 1}`}!</h1>
          <p className={styles.blurb}>Every {night.book} book found, escaped in {result.time} seconds.</p>
          {result.earned > 0 && <p className={styles.coinsWon}>+{result.earned} 🪙 hub coins</p>}
          {nextMain != null && <p className={styles.blurb}>Next up: <b>{ALL_NIGHTS[nextMain].title}</b>. {ALL_NIGHTS[nextMain].noahName} is waiting…</p>}
          <div className={styles.row}>
            {inRoom
              ? (isHost ? <button className={styles.bigBtn} onClick={() => backToLobby(nextMain ?? nightIndex)}>👥 Back to the room</button> : waitHost)
              : <>
                {nextMain != null && <button className={styles.bigBtn} onClick={() => start(nextMain)}>▶ Night {nextMain + 1}</button>}
                <button className={styles.smallBtn} onClick={goHub}>📚 Back to the lobby</button>
              </>}
          </div>
        </div>
      )}

      {screen === 'won' && (
        <div className={styles.center}>
          <h1 className={styles.title}>🏆 {inRoom ? 'Your team' : 'You'} survived all 5 nights at Noah's!</h1>
          <p className={styles.blurb}>
            Eragon, Wings of Fire, Warriors, Harry Potter, and Dungeons &amp; Dragons: every book from every
            world, rescued. Noah's animatronic suit sparks, whirs… and finally switches off for good.
            Turns out he just wanted someone to read with. (Psst — Bolt sells bonus nights at the shop…)
          </p>
          {result?.earned > 0 && <p className={styles.coinsWon}>+{result.earned} 🪙 hub coins</p>}
          <div className={styles.row}>
            {inRoom
              ? (isHost ? <button className={styles.bigBtn} onClick={() => backToLobby()}>👥 Back to the room</button> : waitHost)
              : <button className={styles.bigBtn} onClick={goHub}>📚 Back to the lobby</button>}
          </div>
        </div>
      )}
    </div>
  )
}
