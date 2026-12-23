// ── The Garage: customise each car on a turntable ──
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { buildCar } from './models.js'
import { CARS } from './cars.js'
import { PAINTS, NEONS, FINISHES, LIVERIES, RIMS, RIM_COLORS, WINGS, TINTS, HEADS, NEON_MODES, FLAMES, SMOKES, withDefaults, randomCustom, animateNeon } from './custom.js'
import styles from './Redline.module.css'

const css = h => '#' + (h >>> 0).toString(16).padStart(6, '0')

function Preview({ car, custom, night }) {
  const host = useRef(null)
  const api = useRef(null)
  useEffect(() => {
    const el = host.current
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.shadowMap.enabled = true
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0c0d10)
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200)
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.35, metalness: 0.2 }))
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor)
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.7, 96), new THREE.MeshBasicMaterial({ color: 0x444a55 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; scene.add(ring)
    const key = new THREE.SpotLight(0xffffff, 300, 40, 0.6, 0.6, 2); key.position.set(4, 9, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key)
    const fill = new THREE.HemisphereLight(0xdfe8ff, 0x202020, 0.6); scene.add(fill)
    const turn = new THREE.Group(); scene.add(turn)
    let yaw = 0.7, drag = null, auto = true, raf = 0, t = 0, last = performance.now()
    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix() }
    resize(); window.addEventListener('resize', resize)
    const down = e => { drag = e.clientX; auto = false }
    const move = e => { if (drag != null) { yaw += (e.clientX - drag) * 0.01; drag = e.clientX } }
    const up = () => { drag = null }
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
    const loop = now => {
      raf = requestAnimationFrame(loop)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now); t += dt
      if (auto) yaw += dt * 0.35
      turn.rotation.y = yaw
      const r = api.current?.big ? 11 : 8.2
      camera.position.set(Math.sin(0.4) * r, api.current?.big ? 3.4 : 2.3, Math.cos(0.4) * r)
      camera.lookAt(0, api.current?.big ? 1.4 : 0.6, 0)
      if (api.current?.car) animateNeon(api.current.car, t)
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(loop)
    api.current = { scene, turn, key, fill, renderer, car: null }
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
      scene.traverse(o => { o.geometry?.dispose?.() })
      scene.environment?.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove()
    }
  }, [])
  useEffect(() => {
    const a = api.current
    if (!a) return
    if (a.car) { a.turn.remove(a.car); a.car.traverse(o => o.geometry?.dispose?.()) }
    const info = CARS.find(c => c.id === car) || CARS[0]
    const mesh = buildCar(custom.paint, { model: info.model, custom })
    mesh.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
    a.turn.add(mesh); a.car = mesh; a.big = info.model === 'truck'
  }, [car, custom])
  useEffect(() => {
    const a = api.current
    if (!a) return
    a.key.intensity = night ? 12 : 300; a.fill.intensity = night ? 0.05 : 0.6
    a.scene.environmentIntensity = night ? 0.12 : 1
    a.renderer.toneMappingExposure = night ? 1.3 : 1
  }, [night])
  return <div ref={host} className={styles.preview} />
}

function Swatches({ list, value, onChange, custom }) {
  return (
    <div className={styles.swatches}>
      {list.map(h => <button key={h} className={value === h ? styles.swOn : ''} style={{ background: css(h) }} onClick={() => onChange(h)} />)}
      {custom && <label className={styles.colorPick} title="Any colour"><input type="color" value={css(value)} onChange={e => onChange(parseInt(e.target.value.slice(1), 16))} />🎨</label>}
    </div>
  )
}
function Chips({ list, value, onChange }) {
  return <div className={styles.seg}>{list.map(([v, label]) => <button key={v} className={value === v ? styles.segOn : ''} onClick={() => onChange(v)}>{label}</button>)}</div>
}
function Row({ label, children }) { return <div className={styles.opt}><div className={styles.optLabel}>{label}</div>{children}</div> }

const TABS = [['paint', 'Paint'], ['livery', 'Livery'], ['neon', 'Neon'], ['wheels', 'Wheels'], ['body', 'Body'], ['fx', 'Nitro & smoke']]

export default function Garage({ carId, setCar, value, onChange, onDone }) {
  const [tab, setTab] = useState('paint')
  const [night, setNight] = useState(false)
  const c = withDefaults(value)
  const set = (k, v) => onChange({ ...c, [k]: v })
  const car = CARS.find(k => k.id === carId) || CARS[0]
  return (
    <div className={styles.garage}>
      <div className={styles.garageTop}>
        <div className={styles.logoSmall}>GARAGE</div>
        <div className={styles.seg}>{CARS.map(k => <button key={k.id} className={k.id === carId ? styles.segOn : ''} onClick={() => setCar(k.id)}>{k.name}</button>)}</div>
        <button className={styles.doneBtn} onClick={onDone}>Done ✓</button>
      </div>
      <div className={styles.garageBody}>
        <div className={styles.previewWrap}>
          <Preview car={carId} custom={c} night={night} />
          <div className={styles.previewBar}>
            <b>{car.name}</b>
            <button onClick={() => setNight(n => !n)}>{night ? '💡 Lights on' : '🌙 Lights off (see the neon)'}</button>
            <button onClick={() => onChange(randomCustom())}>🎲 Surprise me</button>
            <button onClick={() => onChange({ paint: car.color })}>↺ Reset</button>
          </div>
          <small className={styles.dragHint}>Drag to spin the car</small>
        </div>
        <div className={styles.garagePanel}>
          <div className={styles.tabs}>{TABS.map(([id, label]) => <button key={id} className={tab === id ? styles.tabOn : ''} onClick={() => setTab(id)}>{label}</button>)}</div>
          {tab === 'paint' && <>
            <Row label="Paint colour"><Swatches list={PAINTS} value={c.paint} onChange={v => set('paint', v)} custom /></Row>
            <Row label="Finish"><Chips list={FINISHES} value={c.finish} onChange={v => set('finish', v)} /></Row>
          </>}
          {tab === 'livery' && <>
            <Row label="Design"><Chips list={LIVERIES} value={c.livery} onChange={v => set('livery', v)} /></Row>
            <Row label="Second colour"><Swatches list={[...PAINTS, ...NEONS]} value={c.color2} onChange={v => set('color2', v)} custom /></Row>
            {c.livery === 'number' && <Row label="Race number"><input className={styles.numInput} type="number" min="0" max="99" value={c.number} onChange={e => set('number', Math.max(0, Math.min(99, parseInt(e.target.value || '0', 10))))} /></Row>}
          </>}
          {tab === 'neon' && <>
            <Row label="Underglow"><Chips list={[[true, 'On'], [false, 'Off']]} value={c.neon} onChange={v => set('neon', v)} /></Row>
            <Row label="Neon colour"><Swatches list={NEONS} value={c.neonColor} onChange={v => set('neonColor', v)} custom /></Row>
            <Row label="Light show"><Chips list={NEON_MODES} value={c.neonMode} onChange={v => set('neonMode', v)} /></Row>
            {c.neonMode === 'breathe' && <Row label="Second neon colour"><Swatches list={NEONS} value={c.neonColor2} onChange={v => set('neonColor2', v)} custom /></Row>}
            <Row label="Glowing rims"><Chips list={[[true, 'On'], [false, 'Off']]} value={c.rimGlow} onChange={v => set('rimGlow', v)} /></Row>
            <Row label="Neon trim lines"><Chips list={[[true, 'On'], [false, 'Off']]} value={c.neonTrim} onChange={v => set('neonTrim', v)} /></Row>
          </>}
          {tab === 'wheels' && <>
            <Row label="Rim style"><Chips list={RIMS} value={c.rims} onChange={v => set('rims', v)} /></Row>
            <Row label="Rim colour"><Chips list={RIM_COLORS.map(([v, l]) => [v, l])} value={c.rimColor} onChange={v => set('rimColor', v)} /></Row>
          </>}
          {tab === 'body' && <>
            <Row label="Spoiler"><Chips list={WINGS} value={c.wing} onChange={v => set('wing', v)} /></Row>
            <Row label="Window tint"><Chips list={TINTS} value={c.tint} onChange={v => set('tint', v)} /></Row>
            <Row label="Headlights"><Chips list={HEADS.map(([v, l]) => [v, l])} value={c.head} onChange={v => set('head', v)} /></Row>
          </>}
          {tab === 'fx' && <>
            <Row label="Nitro flame colour"><Chips list={FLAMES.map(([v, l]) => [v, l])} value={c.flame} onChange={v => set('flame', v)} /></Row>
            <Row label="Tyre smoke colour"><Chips list={SMOKES.map(([v, l]) => [v, l])} value={c.smoke} onChange={v => set('smoke', v)} /></Row>
          </>}
          <p className={styles.garageNote}>Saved for the {car.name}. Each car remembers its own look.</p>
        </div>
      </div>
    </div>
  )
}
