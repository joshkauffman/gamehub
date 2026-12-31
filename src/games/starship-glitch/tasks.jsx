// ── the little task games ──
import { useEffect, useRef, useState } from 'react'
import styles from './StarshipGlitch.module.css'

const COLORS = ['#e8403a', '#3a6ae8', '#f4c82a', '#e070d0']
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

// hold the button down until the tank is full (fuel and watering)
function Hold({ onDone, label, color }) {
  const [v, setV] = useState(0), hold = useRef(false)
  useEffect(() => { const iv = setInterval(() => { if (hold.current) setV(x => { const n = Math.min(1, x + 0.03); if (n >= 1) setTimeout(onDone, 250); return n }) }, 50); return () => clearInterval(iv) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (<div className={styles.task}>
    <div className={styles.tank}><div style={{ height: `${v * 100}%`, background: color }} /></div>
    <button className={styles.bigBtn} onPointerDown={() => { hold.current = true }} onPointerUp={() => { hold.current = false }} onPointerLeave={() => { hold.current = false }}>{label}</button>
  </div>)
}
// wait while it loads (download and scan)
function Wait({ onDone, label }) {
  const [v, setV] = useState(0), [go, setGo] = useState(false)
  useEffect(() => { if (!go) return; const iv = setInterval(() => setV(x => { const n = Math.min(1, x + 0.02); if (n >= 1) { clearInterval(iv); setTimeout(onDone, 300) } return n }), 60); return () => clearInterval(iv) }, [go]) // eslint-disable-line react-hooks/exhaustive-deps
  return (<div className={styles.task}>
    <div className={styles.bar}><div style={{ width: `${v * 100}%` }} /></div>
    <p>{go ? `${Math.round(v * 100)}%` : ''}</p>
    {!go && <button className={styles.bigBtn} onClick={() => setGo(true)}>{label}</button>}
  </div>)
}
// match the wire colors: click a wire on the left, then the same color on the right
function Wires({ onDone }) {
  const [right] = useState(() => shuffle([0, 1, 2, 3])), [sel, setSel] = useState(null), [done, setDone] = useState([])
  const pickRight = (c) => { if (sel === null) return; if (sel === c) { const d = [...done, c]; setDone(d); if (d.length === 4) setTimeout(onDone, 300) } setSel(null) }
  return (<div className={styles.task}><div className={styles.wires}>
    <div>{[0, 1, 2, 3].map(c => <button key={c} className={styles.wire} style={{ background: COLORS[c], outline: sel === c ? '4px solid #fff' : 'none', opacity: done.includes(c) ? 0.4 : 1 }} onClick={() => !done.includes(c) && setSel(c)} />)}</div>
    <svg width="160" height="200">{done.map(c => <line key={c} x1="0" y1={25 + c * 50} x2="160" y2={25 + right.indexOf(c) * 50} stroke={COLORS[c]} strokeWidth="10" strokeLinecap="round" />)}</svg>
    <div>{right.map(c => <button key={c} className={styles.wire} style={{ background: COLORS[c], opacity: done.includes(c) ? 0.4 : 1 }} onClick={() => pickRight(c)} />)}</div>
  </div><p>Click a wire on the left, then the same color on the right.</p></div>)
}
// swipe the card: drag it all the way across, not too fast and not too slow
function Swipe({ onDone }) {
  const [x, setX] = useState(0), [msg, setMsg] = useState('Drag the card all the way across.'), start = useRef(null), track = useRef(null)
  const move = (e) => { if (start.current === null) return; const r = track.current.getBoundingClientRect(); setX(Math.max(0, Math.min(1, (e.clientX - r.left - 30) / (r.width - 60)))) }
  const up = () => { if (start.current === null) return; const time = (performance.now() - start.current) / 1000; start.current = null; if (x > 0.95) { if (time < 0.35) setMsg('Too fast! Try again.'); else if (time > 1.6) setMsg('Too slow! Try again.'); else { setMsg('Accepted!'); setTimeout(onDone, 300); return } } else setMsg('Go all the way!'); setX(0) }
  return (<div className={styles.task}>
    <div ref={track} className={styles.swipe} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
      <div className={styles.card} style={{ left: `calc(${x * 100}% - ${x * 60}px)` }} onPointerDown={(e) => { start.current = performance.now(); e.currentTarget.parentElement.setPointerCapture?.(e.pointerId) }}>ID</div>
    </div><p>{msg}</p></div>)
}
// calibrate the laser: click when the moving dot is in the middle ring, 3 times
function Aim({ onDone }) {
  const [hits, setHits] = useState(0), [t, setT] = useState(0)
  useEffect(() => { let raf; const t0 = performance.now(); const loop = () => { setT((performance.now() - t0) / 1000); raf = requestAnimationFrame(loop) }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf) }, [])
  const speed = 2 + hits, px = Math.sin(t * speed) * 120, py = Math.sin(t * speed * 1.3 + 1) * 60
  const click = () => { if (Math.hypot(px, py) < 30) { const h = hits + 1; setHits(h); if (h >= 3) setTimeout(onDone, 200) } }
  return (<div className={styles.task}>
    <div className={styles.aim} onClick={click}><div className={styles.ring} /><div className={styles.dot} style={{ transform: `translate(${px}px, ${py}px)` }} /></div>
    <p>Click when the dot is inside the ring! {hits}/3</p></div>)
}
// turn every gear until its arrow points up
function Gears({ onDone }) {
  const [rot, setRot] = useState(() => [1, 2, 3, 1].map(k => (k + Math.floor(Math.random() * 3)) % 4 || 1))
  const turn = (k) => { const r = rot.map((v, j) => (j === k ? (v + 1) % 4 : v)); setRot(r); if (r.every(v => v === 0)) setTimeout(onDone, 300) }
  return (<div className={styles.task}><div className={styles.gears}>{rot.map((v, k) => <button key={k} className={styles.gear} style={{ transform: `rotate(${v * 90}deg)` }} onClick={() => turn(k)}>{'↑'}</button>)}</div><p>Click the gears until every arrow points UP.</p></div>)
}

export function TaskGame({ type, onDone }) {
  if (type === 'fuel') return <Hold onDone={onDone} label="Hold to fill" color="#ffb03a" />
  if (type === 'water') return <Hold onDone={onDone} label="Hold to water" color="#5ab8ff" />
  if (type === 'download') return <Wait onDone={onDone} label="Start download" />
  if (type === 'scan') return <Wait onDone={onDone} label="Start the scan" />
  if (type === 'wires') return <Wires onDone={onDone} />
  if (type === 'swipe') return <Swipe onDone={onDone} />
  if (type === 'aim') return <Aim onDone={onDone} />
  return <Gears onDone={onDone} />
}
