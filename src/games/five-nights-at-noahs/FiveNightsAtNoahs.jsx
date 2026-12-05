import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './FiveNightsAtNoahs.module.css'
import { NIGHTS, SAVE_KEY, EYE_H, BATTERY_MAX, STAMINA_MAX } from './constants.js'
import { createNight, step, booksLeft, nearestTarget } from './engine.js'
import { buildWorld, makeBook, makeExit, makeNoah, animateNoah } from './models.js'
import * as sfx from './sound.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

// ── 5 Nights at Noah's ────────────────────────────────────────────────
// First-person 3D: five nights, each inside a different book world. Find
// every book, then get to the exit, while Noah the animatronic (wearing a
// costume from that night's book) hunts you. Shine your flashlight on
// him to freeze him; hold it long enough and he powers down and stomps
// away, but the battery won't last forever.

function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || { cleared: {} } } catch { return { cleared: {} } } }
function saveCleared(i, time) {
  const s = loadSave()
  s.cleared = s.cleared || {}
  const prev = s.cleared[i]
  if (!prev || time < prev.best) s.cleared[i] = { best: time }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ }
}

function Game({ nightIndex, onEnd }) {
  const mountRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [phase, setPhase] = useState('intro') // intro | playing | caught | escaped
  const stateRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const s = createNight(nightIndex)
    stateRef.current = s
    const night = s.night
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
    // the flashlight, held a little to the right
    const flash = new THREE.SpotLight(0xfff2d0, 30, 24, 0.42, 0.45, 1.4)
    flash.position.set(0.25, -0.2, 0)
    camera.add(flash)
    flash.target.position.set(0.1, -0.15, -5)
    camera.add(flash.target)
    // a dim glow around you so you're never totally blind
    const aura = new THREE.PointLight(0xffe8c8, 0.6, 5, 2)
    camera.add(aura)

    const world = buildWorld(scene, s)
    const bookMeshes = s.books.map(b => {
      const m = makeBook(night)
      m.position.set(b.x, 1.1, b.z)
      scene.add(m)
      return m
    })
    const exit = makeExit(night)
    exit.position.set(s.exit.x, 0, s.exit.z)
    scene.add(exit)
    const exitLight = new THREE.PointLight(0x5aff7a, 0, 8, 1.6)
    exitLight.position.set(s.exit.x, 1.6, s.exit.z)
    scene.add(exitLight)
    const noah = makeNoah(night.noah)
    noah.scale.setScalar(1.15)
    scene.add(noah)

    // ── input
    const keys = new Set()
    let mouseDX = 0, mouseDY = 0, toggleLight = false
    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if (e.code === 'KeyF' || e.code === 'Space') { if (!e.repeat) toggleLight = true }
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

    // ── loop
    let last = performance.now(), raf = 0, scareT = 0, hudT = 0, endT = 0, ended = false
    let lastPhase = 'intro'
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const p = s.player, n = s.noah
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
      step(s, input, dt)

      // sounds from game events
      for (const ev of s.events) {
        if (ev.type === 'noahStep') sfx.noahStep(ev.dist)
        else if (ev.type === 'spotted') sfx.spotted()
        else if (ev.type === 'book') sfx.bookChime(ev.left === 0)
        else if (ev.type === 'click') sfx.click()
        else if (ev.type === 'noahRetreat') sfx.powerDown()
        else if (ev.type === 'caught') { sfx.jumpscare(); sfx.stopAmbience() }
        else if (ev.type === 'escaped') { sfx.sixAM(); sfx.stopAmbience() }
      }
      s.events.length = 0
      if (s.status !== lastPhase) { lastPhase = s.status; setPhase(s.status) }

      // camera
      const bob = p.moving ? Math.sin(p.bob) * 0.05 : 0
      camera.position.set(p.x, EYE_H + bob, p.z)
      camera.rotation.set(0, 0, 0)
      camera.rotateY(p.yaw)
      camera.rotateX(p.pitch)
      flash.intensity = p.light ? 30 * (p.battery < 15 ? (Math.random() < 0.15 ? 0.2 : 1) : 1) : 0

      // Noah
      noah.position.set(n.x, 0, n.z)
      noah.rotation.y = n.yaw + Math.PI // the model faces +z; n.yaw is a -z heading
      animateNoah(noah, n, s.t)
      noah.visible = s.status !== 'intro'

      // jump-scare: Noah lunges right into your face
      if (s.status === 'caught') {
        scareT += dt
        const k = Math.min(1, scareT / 0.18)
        const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
        noah.position.set(p.x + fx * (1.9 - k * 0.85), -0.95 + Math.sin(scareT * 50) * 0.05, p.z + fz * (1.9 - k * 0.85))
        noah.rotation.y = p.yaw
        noah.userData.jaw.rotation.x = 0.6
        noah.userData.eyeMat.color.setHex(0xff1a0a)
        noah.userData.arms.slice(0, 2).forEach(a => { a.rotation.x = -1.6 })
        camera.rotation.set(0, 0, 0); camera.rotateY(p.yaw + Math.sin(scareT * 60) * 0.04); camera.rotateX(0.05 + Math.sin(scareT * 47) * 0.04)
        flash.intensity = 40
        if (scareT > 1.6 && !ended) { ended = true; onEnd('caught', s) }
      }
      if (s.status === 'escaped') { endT += dt; if (endT > 0.3 && !ended) { ended = true; onEnd('escaped', s) } }

      // books and exit
      s.books.forEach((b, i) => {
        const m = bookMeshes[i]
        m.visible = !b.taken
        m.position.y = 1.1 + Math.sin(s.t * 2 + b.bob) * 0.12
        m.userData.book.rotation.y = s.t * 1.4 + b.bob
        m.userData.halo.scale.setScalar(1 + Math.sin(s.t * 3 + b.bob) * 0.12)
      })
      exitLight.intensity = s.exitOpen ? 8 + Math.sin(s.t * 4) * 2 : 0
      exit.userData.portal.material.color.setHex(s.exitOpen ? 0x5aff9a : 0x2a2a32)
      // flickering torches
      for (const l of world.lights) l.light.intensity = l.base * (0.85 + Math.sin(s.t * 9 + l.phase) * 0.08 + Math.random() * 0.07)

      renderer.render(scene, camera)

      hudT -= dt
      if (hudT <= 0) {
        hudT = 0.08
        const tgt = nearestTarget(s)
        const nd = Math.hypot(n.x - p.x, n.z - p.z)
        setHud({
          left: booksLeft(s), total: s.books.length, battery: p.battery / BATTERY_MAX, stamina: p.stamina / STAMINA_MAX,
          light: p.light, exitOpen: s.exitOpen, frozen: n.frozen, retreat: n.mode === 'retreat', chase: n.mode === 'chase',
          danger: Math.max(0, 1 - nd / 10), arrow: tgt ? tgt.angle : null, arrowExit: tgt?.exit,
          locked: document.pointerLockElement === renderer.domElement, time: s.t,
        })
      }
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      if (document.pointerLockElement) document.exitPointerLock?.()
      sfx.stopAmbience()
      renderer.dispose()
      scene.traverse(o => { o.geometry?.dispose?.(); if (Array.isArray(o.material)) o.material.forEach(m => m.dispose?.()); else o.material?.dispose?.() })
      mount.removeChild(renderer.domElement)
    }
  }, [nightIndex, onEnd])

  const night = NIGHTS[nightIndex]
  return (
    <div className={styles.stage}>
      <div ref={mountRef} className={styles.mount} />
      {hud && phase === 'playing' && (
        <>
          <div className={styles.danger} style={{ opacity: hud.danger * (hud.chase ? 1 : 0.6) }} />
          <div className={styles.topBar}>
            <span className={styles.pill}>🌙 Night {nightIndex + 1}: {night.book}</span>
            <span className={styles.pill}>{hud.exitOpen ? '🚪 Find the EXIT!' : `📚 ${hud.total - hud.left} / ${hud.total} books`}</span>
          </div>
          {hud.arrow != null && (
            <div className={styles.compass} title="Points to the nearest book">
              <div className={styles.arrow} style={{ transform: `rotate(${-hud.arrow}rad)`, color: hud.arrowExit ? '#5aff9a' : '#ffd86a' }}>▲</div>
              <small>{hud.arrowExit ? 'exit' : 'book'}</small>
            </div>
          )}
          <div className={styles.meters}>
            <div className={styles.meter}><span>🔦</span><div className={styles.bar}><div style={{ width: `${hud.battery * 100}%`, background: hud.battery < 0.2 ? '#ff4a4a' : '#ffd86a' }} /></div></div>
            <div className={styles.meter}><span>🏃</span><div className={styles.bar}><div style={{ width: `${hud.stamina * 100}%`, background: '#6ad8ff' }} /></div></div>
          </div>
          {hud.frozen && <div className={styles.status}>🔦 {night.noahName} is FROZEN in your light! Keep it on him…</div>}
          {hud.retreat && <div className={styles.status}>⚡ {night.noahName} powered down and stomped away!</div>}
          {!hud.frozen && !hud.retreat && hud.chase && <div className={`${styles.status} ${styles.statusDanger}`}>👀 {night.noahName} sees you! Shine your light on him or RUN!</div>}
          {!hud.locked && <div className={styles.clickHint}>Click to look around with the mouse</div>}
        </>
      )}
      {phase === 'intro' && (
        <div className={styles.introCard}>
          <h2>{night.title}</h2>
          <p>{night.intro}</p>
          <p className={styles.small}>Find all {night.books} <b>{night.book}</b> books, then escape through the exit.</p>
          <p className={styles.small}>Click to look around · WASD / arrows to walk · Shift to run · F or click for the flashlight</p>
        </div>
      )}
    </div>
  )
}

export default function FiveNightsAtNoahs() {
  const [screen, setScreen] = useState('title') // title | play | caught | escaped | won
  const [nightIndex, setNightIndex] = useState(0)
  const [gameKey, setGameKey] = useState(0)
  const [result, setResult] = useState(null)
  const [save, setSave] = useState(loadSave)

  const unlockedUpTo = UNLOCK_ALL ? NIGHTS.length - 1 : Math.min(NIGHTS.length - 1, Object.keys(save.cleared || {}).length)
  const start = (i) => { sfx.audio(); setNightIndex(i); setGameKey(k => k + 1); setScreen('play') }

  const onEnd = useRef(null)
  onEnd.current = (how, s) => {
    if (how === 'escaped') {
      saveCleared(s.nightIndex, Math.round(s.t))
      setSave(loadSave())
      setResult({ time: Math.round(s.t) })
      setScreen(s.nightIndex === NIGHTS.length - 1 ? 'won' : 'escaped')
    } else {
      setResult({ books: s.books.filter(b => b.taken).length, total: s.books.length })
      setScreen('caught')
    }
  }
  const [stableOnEnd] = useState(() => (how, s) => onEnd.current(how, s))

  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.center}>
          <h1 className={styles.title}>🌙 5 Nights at Noah's</h1>
          <p className={styles.blurb}>
            Noah has turned into an animatronic, and he's hiding his favorite books inside five book
            worlds. Each night you have to sneak in, find <b>every</b> book, and escape through the exit
            before he catches you. Shine your flashlight on him to freeze him in place, and hold it there
            to make him power down and stomp away. But your battery won't last forever…
          </p>
          <div className={styles.nightGrid}>
            {NIGHTS.map((n, i) => {
              const locked = i > unlockedUpTo
              const done = save.cleared?.[i]
              return (
                <button key={n.id} className={`${styles.nightCard} ${styles['n_' + n.id]}`} disabled={locked} onClick={() => start(i)}>
                  <span className={styles.nightNum}>{locked ? '🔒' : done ? '⭐' : `Night ${i + 1}`}</span>
                  <b>{n.book}</b>
                  <small>{n.noahName}</small>
                  {done && <small>best {done.best}s</small>}
                </button>
              )
            })}
          </div>
          <p className={styles.controls}>Mouse / ← → look · W A S D or ↑ ↓ walk · Shift run · F, Space or click: flashlight · M mute</p>
          <Link to="/" className={styles.backLink}>← Back to GameHub</Link>
        </div>
      )}

      {screen === 'play' && <Game key={gameKey} nightIndex={nightIndex} onEnd={stableOnEnd} />}

      {screen === 'caught' && result && (
        <div className={`${styles.center} ${styles.caught}`}>
          <h1 className={styles.title}>😱 {NIGHTS[nightIndex].noahName} got you!</h1>
          <p className={styles.blurb}>You found {result.books} of {result.total} books. Tip: when he sees you, turn around and keep your flashlight on him until he powers down.</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => start(nightIndex)}>🔁 Try Night {nightIndex + 1} again</button>
            <button className={styles.smallBtn} onClick={() => setScreen('title')}>Pick a night</button>
          </div>
        </div>
      )}

      {screen === 'escaped' && result && (
        <div className={styles.center}>
          <h1 className={styles.title}>🌅 6 AM! You survived Night {nightIndex + 1}!</h1>
          <p className={styles.blurb}>You found every {NIGHTS[nightIndex].book} book and escaped in {result.time} seconds.</p>
          <p className={styles.blurb}>Next up: <b>{NIGHTS[nightIndex + 1].title}</b>. {NIGHTS[nightIndex + 1].noahName} is waiting…</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => start(nightIndex + 1)}>▶ Night {nightIndex + 2}</button>
            <button className={styles.smallBtn} onClick={() => setScreen('title')}>Pick a night</button>
          </div>
        </div>
      )}

      {screen === 'won' && (
        <div className={styles.center}>
          <h1 className={styles.title}>🏆 You survived all 5 nights at Noah's!</h1>
          <p className={styles.blurb}>
            Eragon, Wings of Fire, Warriors, Harry Potter, and Dungeons &amp; Dragons: you rescued every
            book from every world. Noah's animatronic suit sparks, whirs… and finally switches off for good.
            Turns out he just wanted someone to read with.
          </p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => setScreen('title')}>📚 Back to the nights</button>
            <Link to="/" className={styles.backLink}>← Back to GameHub</Link>
          </div>
        </div>
      )}
    </div>
  )
}
