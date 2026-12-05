// ── Pixel Beasts — one race (3D) ───────────────────────────────────────
// Solo / host: runs the whole race (stepWorld). Guest: drives its own
// monster (stepRacer) and copies everything else from the host's
// snapshots. Calls onDone(results, race) when the race is over.

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import styles from './PixelBeasts.module.css'
import { LAPS, ITEMS, POWERS, THEMES } from './constants.js'
import { createRace, stepWorld, stepRacer, results, lapOf, useItem, usePower, applyHit } from './engine.js'
import { posAt, wrapS } from './track.js'
import { buildTrackScene, makeRacer, animateRacer, makeProjectile, makeHazard } from './models.js'
import * as snd from './sound.js'

const GLITCH_NAMES = { lowgrav: 'LOW GRAVITY!', pixel: 'PIXEL STORM!', teleport: 'TELEPORT!', surge: 'SPEED SURGE!', bighead: 'BIG HEADS!', missing: 'MISSING TRACK — JUMP!' }
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th')

export default function Race({ trackDef, entrants, myId, seed, difficulty = 0, boss = false, mp = null, eggCollected = false, onDone, onQuit }) {
  const mountRef = useRef(null)
  const miniRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [banner, setBanner] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    const mount = mountRef.current
    const race = createRace(trackDef, entrants, { seed, difficulty, boss })
    const me = race.racers.find(r => r.id === myId)
    const T = race.track
    const theme = THEMES[trackDef.theme]
    if (import.meta.env.DEV) window.__race = race // dev/test hook

    // ── scene
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    const basePR = Math.min(window.devicePixelRatio, 2)
    renderer.setPixelRatio(basePR)
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog(theme.fog, 60, 320)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x5a4a6a, 1.6))
    const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(60, 120, 40); scene.add(sun)
    const camera = new THREE.PerspectiveCamera(68, mount.clientWidth / mount.clientHeight, 0.3, 1600)
    const world = buildTrackScene(scene, race, { eggCollected })
    const models = new Map()
    for (const r of race.racers) {
      const m = makeRacer(r.look, T.mode, { boss: r.boss })
      scene.add(m); models.set(r.id, m)
    }
    // name tags for other humans online
    if (mp) for (const r of race.racers) if (!r.ai && r.id !== myId) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64
      const x = c.getContext('2d'); x.fillStyle = 'rgba(10,6,20,0.75)'; x.beginPath(); x.roundRect(4, 8, 248, 48, 22); x.fill(); x.fillStyle = '#fff'; x.font = '900 30px "Arial Black"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.name.slice(0, 12), 128, 34)
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); tag.scale.set(3, 0.75, 1); tag.position.y = 3.6
      models.get(r.id).add(tag)
    }
    const projPool = { fireball: [], ice: [] }, hazPool = { slime: [], block: [] }, voidPool = []
    const pooled = (pool, kind, maker, i) => { while (pool[kind].length <= i) { const m = maker(kind); scene.add(m); pool[kind].push(m) } return pool[kind][i] }

    // ── input
    const keys = new Set()
    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if (e.code === 'KeyM') snd.setMuted(!snd.isMuted())
      if (e.code === 'Escape') onQuit?.()
      keys.add(e.code)
    }
    const onKeyUp = (e) => keys.delete(e.code)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
    window.addEventListener('resize', onResize)

    snd.audio(); snd.startEngine(); snd.startMusic(trackDef.theme)
    let toastTimer = 0
    const showToast = (text) => { setToast({ text, k: Math.random() }); clearTimeout(toastTimer); toastTimer = setTimeout(() => setToast(null), 2200) }
    let bannerTimer = 0
    const showBanner = (text) => { setBanner({ text, k: Math.random() }); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => setBanner(null), 2400) }

    // ── online plumbing
    const humanIds = race.racers.filter(r => !r.ai).map(r => r.id)
    const remoteIds = humanIds.filter(id => id !== myId)
    let snap = null
    if (mp) {
      mp.inbox.current = (from, msg) => {
        if (mp.role === 'host') {
          const r = race.racers.find(x => x.id === from)
          if (!r) return
          if (msg.type === 'me') Object.assign(r, { p: msg.p, lat: msg.lat, h: msg.h, heading: msg.heading, speed: msg.speed, shieldT: msg.shieldT, invulnT: msg.invulnT, turboT: msg.turboT, fallT: msg.fallT, finished: msg.finished, spinT: msg.spinT, frozenT: msg.frozenT, stunT: msg.stunT })
          else if (msg.type === 'fin') { r.finished = true; r.finishTime = race.t }
          else if (msg.type === 'use' && r.item) useItem(race, r)
          else if (msg.type === 'power') { r.powerCd = 0; usePower(race, r) }
        } else {
          if (msg.type === 'snap') snap = msg
          else if (msg.type === 'hitYou') { applyHit(race, me, msg.kind, msg.from); snd.sfx.hit() }
          else if (msg.type === 'gotItem') { me.item = msg.item; snd.sfx.item(); showToast(`${ITEMS[msg.item].icon} ${ITEMS[msg.item].name}!`) }
        }
      }
    }
    function applySnap(s) {
      if (s.glitch && (!race.glitch || race.glitch.kind !== s.glitch.kind)) { snd.sfx.glitch(); showBanner(`⚠ GLITCH: ${GLITCH_NAMES[s.glitch.kind]}`) }
      race.status = s.status; race.countdown = s.countdown; race.glitch = s.glitch
      race.projectiles = s.projectiles; race.hazards = s.hazards; race.gaps = s.gaps
      s.boxes.forEach((d, i) => { if (race.boxes[i]) race.boxes[i].down = d })
      for (const sr of s.racers) {
        const r = race.racers.find(x => x.id === sr.id)
        if (!r) continue
        if (r === me) { r.place = sr.place; continue }
        Object.assign(r, sr)
      }
    }

    // ── loop
    let last = performance.now(), raf = 0, sendT = 0, hudT = 0, ended = false, endT = 0, lastCount = 4, shake = 0, t = 0
    const camPos = new THREE.Vector3(), camLook = new THREE.Vector3()
    let camInit = false
    let wasRacing = false
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt
      const input = {
        up: keys.has('ArrowUp') || keys.has('KeyW'), down: keys.has('ArrowDown') || keys.has('KeyS'),
        left: keys.has('ArrowLeft') || keys.has('KeyA'), right: keys.has('ArrowRight') || keys.has('KeyD'),
        jump: keys.has('Space'), item: keys.has('KeyE') || keys.has('KeyX'), power: keys.has('KeyQ') || keys.has('ShiftLeft') || keys.has('ShiftRight'),
      }
      const hadItem = me.item, hadPowerCd = me.powerCd
      if (!mp || mp.role === 'host') {
        stepWorld(race, dt, { [myId]: input }, { skipIds: remoteIds })
      } else {
        if (snap) { applySnap(snap); snap = null }
        if (race.status === 'racing') { race.t += dt; stepRacer(race, me, input, dt) }
      }
      // guests tell the host what they did with items/powers
      if (mp?.role === 'guest') {
        if (hadItem && !me.item) mp.net.send({ type: 'use' })
        if (hadPowerCd <= 0 && me.powerCd > 0) mp.net.send({ type: 'power' })
      }

      // events → sounds, toasts, network messages
      for (const ev of race.events) {
        const mine = ev.id === myId
        if (ev.type === 'go') { snd.sfx.go(); showBanner('GO!') }
        else if (ev.type === 'item') {
          if (mine) { snd.sfx.item(); showToast(`${ITEMS[ev.item].icon} ${ITEMS[ev.item].name}! (E to use)`) }
          else if (mp?.role === 'host' && remoteIds.includes(ev.id)) mp.net.sendTo(ev.id, { type: 'gotItem', item: ev.item })
        } else if (ev.type === 'hit') {
          if (mine) { snd.sfx.hit(); shake = 0.5 }
          else if (mp?.role === 'host' && remoteIds.includes(ev.id)) mp.net.sendTo(ev.id, { type: 'hitYou', kind: ev.kind, from: ev.from })
        } else if (ev.type === 'itemUsed' && mine) snd.sfx.use()
        else if (ev.type === 'power' && mine) { snd.sfx.power(); showToast(`${POWERS[me.power].icon} ${POWERS[me.power].name}!`) }
        else if (ev.type === 'boost' && mine) snd.sfx.boost()
        else if (ev.type === 'jump' && mine) snd.sfx.jump()
        else if (ev.type === 'ramp' && mine) snd.sfx.jump()
        else if (ev.type === 'land' && mine) snd.sfx.land()
        else if (ev.type === 'fall' && mine) { snd.sfx.fall(); showToast('Whoops! Fell into the glitch!') }
        else if (ev.type === 'portal' && mine) { snd.sfx.portal(); showToast('✨ SECRET SHORTCUT!') }
        else if (ev.type === 'egg' && mine) { snd.sfx.egg(); showToast('🥚 You found the GOLDEN EGG!') }
        else if (ev.type === 'lap' && mine) { snd.sfx.lap(); showBanner(ev.lap === LAPS ? 'FINAL LAP!' : `LAP ${ev.lap}`) }
        else if (ev.type === 'finish' && mine) { snd.sfx.finish(); showBanner(`FINISH! ${ordinal(me.place)}`); if (mp?.role === 'guest') mp.net.send({ type: 'fin' }) }
        else if (ev.type === 'glitch') { snd.sfx.glitch(); showBanner(`⚠ GLITCH: ${GLITCH_NAMES[ev.kind]}`) }
        else if (ev.type === 'blocked' && mine) showToast('🫧 Your shield blocked it!')
      }
      race.events.length = 0
      if (race.status === 'countdown') {
        const c = Math.ceil(race.countdown)
        if (c !== lastCount && c <= 3 && c >= 1) { lastCount = c; snd.sfx.beep(); showBanner(String(c)) }
      } else if (!wasRacing && race.status === 'racing') { wasRacing = true; if (mp?.role === 'guest') { snd.sfx.go(); showBanner('GO!') } }

      // send state
      if (mp) {
        sendT -= dt
        if (sendT <= 0) {
          sendT = 1 / 20
          if (mp.role === 'host') {
            mp.net.broadcast({
              type: 'snap', status: race.status, countdown: race.countdown, glitch: race.glitch, gaps: race.gaps,
              projectiles: race.projectiles, hazards: race.hazards, boxes: race.boxes.map(b => b.down),
              racers: race.racers.map(r => ({ id: r.id, p: r.p, lat: r.lat, h: r.h, heading: r.heading, speed: r.speed, place: r.place, finished: r.finished, shieldT: r.shieldT, frozenT: r.frozenT, stunT: r.stunT, spinT: r.spinT, invulnT: r.invulnT, turboT: r.turboT, fallT: r.fallT })),
            })
          } else mp.net.send({ type: 'me', p: me.p, lat: me.lat, h: me.h, heading: me.heading, speed: me.speed, shieldT: me.shieldT, invulnT: me.invulnT, turboT: me.turboT, fallT: me.fallT, finished: me.finished, spinT: me.spinT, frozenT: me.frozenT, stunT: me.stunT })
        }
      }

      // ── draw
      for (const r of race.racers) {
        const m = models.get(r.id)
        const pos = posAt(T, wrapS(T, r.p), r.lat, Math.max(r.h, r.fallT > 0 ? r.h : 0))
        m.position.set(pos.x, pos.y, pos.z)
        m.rotation.set(0, pos.f.heading + r.heading, 0)
        if (T.mode === 'fly') m.rotateX(-0.15)
        animateRacer(m, r, t, T.mode, race.glitch?.kind)
      }
      world.boxMeshes.forEach((bm, i) => { const b = race.boxes[i]; bm.visible = b.down <= 0; bm.rotation.set(t * 1.2, t * 1.5, 0) })
      world.portals.forEach(p => { p.rotation.z = t * 2 })
      if (world.egg) { world.egg.visible = !race.eggTaken; world.egg.rotation.y = t * 2 }
      const counts = { fireball: 0, ice: 0 }
      for (const pr of race.projectiles) { const m = pooled(projPool, pr.kind, makeProjectile, counts[pr.kind]++); const p = posAt(T, wrapS(T, pr.p), pr.lat, pr.h); m.visible = true; m.position.set(p.x, p.y, p.z); m.rotation.y = p.f.heading }
      for (const k of Object.keys(projPool)) projPool[k].forEach((m, i) => { if (i >= counts[k]) m.visible = false })
      const hc = { slime: 0, block: 0 }
      for (const hz of race.hazards) { const m = pooled(hazPool, hz.kind, makeHazard, hc[hz.kind]++); const p = posAt(T, wrapS(T, hz.p), hz.lat, 0); m.visible = true; m.position.set(p.x, p.y, p.z); m.rotation.y = t * (hz.kind === 'block' ? 1.5 : 0) }
      for (const k of Object.keys(hazPool)) hazPool[k].forEach((m, i) => { if (i >= hc[k]) m.visible = false })
      const glitchGaps = race.gaps.filter(g => g.glitch)
      glitchGaps.forEach((g, i) => {
        while (voidPool.length <= i) { const v = new THREE.Mesh(new THREE.PlaneGeometry(T.width + 2, g.len), world.voidMat); v.rotation.x = -Math.PI / 2; scene.add(v); voidPool.push(v) }
        const p = posAt(T, g.s + g.len / 2, 0, 0.15); const v = voidPool[i]; v.visible = true; v.position.set(p.x, p.y, p.z); v.rotation.set(-Math.PI / 2, 0, -p.f.heading)
        world.voidMat.map.offset.set(Math.random(), Math.random())
      })
      voidPool.forEach((v, i) => { if (i >= glitchGaps.length) v.visible = false })

      // chase camera
      const behind = T.mode === 'fly' ? 9 : 8
      const cp = posAt(T, wrapS(T, me.p - behind * Math.cos(me.heading)), me.lat - behind * Math.sin(me.heading) * 0.6, Math.max(me.h, 0) + (T.mode === 'kart' ? 3.6 : 3.2))
      const lp = posAt(T, wrapS(T, me.p + 6), me.lat, Math.max(me.h, -2) + 1.4)
      if (!camInit) { camPos.set(cp.x, cp.y, cp.z); camLook.set(lp.x, lp.y, lp.z); camInit = true }
      camPos.lerp(new THREE.Vector3(cp.x, cp.y, cp.z), Math.min(1, dt * 6))
      camLook.lerp(new THREE.Vector3(lp.x, lp.y, lp.z), Math.min(1, dt * 10))
      if (shake > 0) shake -= dt
      camera.position.copy(camPos)
      if (shake > 0) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0))
      camera.lookAt(camLook)
      camera.fov = 68 + Math.min(14, me.turboT > 0 ? 12 : Math.max(0, me.speed - 30) * 0.4)
      camera.updateProjectionMatrix()
      // pixel storm: render chunky
      renderer.setPixelRatio(race.glitch?.kind === 'pixel' ? 0.16 : basePR)
      snd.setEngine(Math.abs(me.speed), T.mode)
      renderer.render(scene, camera)

      // minimap
      const mc = miniRef.current
      if (mc && t % 0.1 < dt + 0.001) {
        const x = mc.getContext('2d'), W = mc.width, H = mc.height
        if (!mc.bounds) { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const s of T.samples) { a = Math.min(a, s.x); b = Math.max(b, s.x); c = Math.min(c, s.z); d = Math.max(d, s.z) } mc.bounds = { a, b, c, d } }
        const { a, b, c, d } = mc.bounds, sc = Math.min((W - 16) / (b - a), (H - 16) / (d - c))
        const mx = (v) => 8 + (v - a) * sc, mz = (v) => 8 + (v - c) * sc
        x.clearRect(0, 0, W, H)
        x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 4; x.beginPath()
        T.samples.forEach((s, i) => (i ? x.lineTo(mx(s.x), mz(s.z)) : x.moveTo(mx(s.x), mz(s.z)))); x.closePath(); x.stroke()
        for (const r of race.racers) {
          const p = posAt(T, wrapS(T, r.p), r.lat, 0)
          x.fillStyle = r.id === myId ? '#ffffff' : r.boss ? '#ff00a8' : r.look.color
          x.beginPath(); x.arc(mx(p.x), mz(p.z), r.id === myId ? 6 : r.boss ? 7 : 4, 0, Math.PI * 2); x.fill()
          if (r.id === myId) { x.strokeStyle = '#1a1220'; x.lineWidth = 2; x.stroke() }
        }
      }

      hudT -= dt
      if (hudT <= 0) {
        hudT = 0.1
        const order = race.racers.slice().sort((p, q) => p.place - q.place)
        setHud({
          place: me.place, total: race.racers.length, lap: lapOf(race, me), item: me.item, power: me.power, powerCd: Math.max(0, me.powerCd), powerMax: POWERS[me.power].cooldown,
          speed: Math.round(Math.abs(me.speed) * 3), status: race.status, countdown: race.countdown, glitch: race.glitch?.kind,
          order: order.slice(0, 9).map(r => ({ id: r.id, name: r.name, color: r.look.color, me: r.id === myId, boss: r.boss })),
          finished: me.finished, frozen: me.frozenT > 0, mode: T.mode,
        })
      }

      // done?
      if (!ended && (race.status === 'done' || (me.finished && !mp && race.racers.filter(r => !r.ai).every(r => r.finished)) || (mp && me.finished && race.status === 'done'))) {
        endT += dt
        if (endT > 2.6) {
          ended = true
          // computer racers who haven't finished get placed by how far they got
          onDone(results(race), { eggFound: race.eggTaken && !eggCollected, race })
        }
      }
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      if (mp) mp.inbox.current = null
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('resize', onResize)
      snd.stopEngine(); snd.stopMusic()
      clearTimeout(toastTimer); clearTimeout(bannerTimer)
      renderer.dispose()
      scene.traverse(o => { o.geometry?.dispose?.(); if (Array.isArray(o.material)) o.material.forEach(m => m.dispose?.()); else o.material?.dispose?.() })
      mount.removeChild(renderer.domElement)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={styles.stage}>
      <div ref={mountRef} className={`${styles.mount} ${hud?.glitch === 'pixel' ? styles.pixelated : ''}`} />
      {hud?.glitch && <div className={`${styles.glitchFx} ${styles['g_' + hud.glitch] || ''}`} />}
      {hud && (
        <>
          <div className={styles.placeBig}><b>{hud.place}</b><small>{ordinal(hud.place).replace(/\d+/, '')}</small><span>/{hud.total}</span></div>
          <div className={styles.lapBox}>LAP {hud.lap}/{LAPS}<small>{hud.mode === 'fly' ? '↑↓ fly · ←→ steer' : 'Space: jump'}</small></div>
          <div className={styles.standings}>
            {hud.order.map((r, i) => <div key={r.id} className={r.me ? styles.meRow : ''}><span>{i + 1}</span><i style={{ background: r.boss ? '#ff00a8' : r.color }} />{r.boss ? '👾 ' : ''}{r.name}</div>)}
          </div>
          <canvas ref={miniRef} width={170} height={170} className={styles.minimap} />
          <div className={styles.itemSlot}>
            <div className={styles.itemBox}>{hud.item ? ITEMS[hud.item].icon : '❔'}</div>
            <small>E · item</small>
          </div>
          <div className={styles.powerSlot}>
            <div className={styles.powerRing} style={{ '--p': `${(1 - hud.powerCd / hud.powerMax) * 360}deg` }}>
              <span>{POWERS[hud.power].icon}</span>
            </div>
            <small>{hud.powerCd > 0 ? Math.ceil(hud.powerCd) + 's' : 'Q · ' + POWERS[hud.power].name}</small>
          </div>
          <div className={styles.speedo}>{hud.speed}<small>px/h</small></div>
          {hud.frozen && <div className={styles.frozenFx} />}
        </>
      )}
      {banner && <div key={banner.k} className={styles.banner}>{banner.text}</div>}
      {toast && <div key={toast.k} className={styles.toast}>{toast.text}</div>}
    </div>
  )
}
