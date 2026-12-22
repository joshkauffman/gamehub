// ── Sound Effect Lab ── silly buttons that make silly sounds, and sliders to make them sillier.
// Record a "sound story" (press record, press buttons), then play it back.
import { useRef, useState } from 'react'
import { Page, kit, load, store, audio } from '../idea-kit/Kit.jsx'
import styles from './SoundLab.module.css'

// each sound: a wave, a path of pitches it slides through, how long, plus extras
const SOUNDS = [
  { id: 'boing', icon: '🌀', name: 'Boing', wave: 'sine', path: [150, 600, 200, 500, 250], dur: 0.6, vib: 0 },
  { id: 'zap', icon: '⚡', name: 'Zap', wave: 'sawtooth', path: [1800, 120], dur: 0.25 },
  { id: 'laser', icon: '🔫', name: 'Laser', wave: 'square', path: [2000, 300], dur: 0.35, vib: 30 },
  { id: 'burp', icon: '🫧', name: 'Burp', wave: 'sawtooth', path: [110, 80, 95, 70], dur: 0.7, vib: 18, noise: 0.15 },
  { id: 'toot', icon: '💨', name: 'Toot', wave: 'sawtooth', path: [90, 70, 85, 60], dur: 0.8, vib: 25, noise: 0.25 },
  { id: 'splat', icon: '🟢', name: 'Splat', noise: 1, path: [800, 100], dur: 0.3 },
  { id: 'whoosh', icon: '🌬️', name: 'Whoosh', noise: 1, path: [300, 3000, 400], dur: 0.6 },
  { id: 'ding', icon: '🔔', name: 'Ding', wave: 'triangle', path: [1320, 1320], dur: 0.9 },
  { id: 'boom', icon: '💥', name: 'Boom', noise: 1, path: [400, 40], dur: 1.1, sub: true },
  { id: 'alarm', icon: '🚨', name: 'Alarm', wave: 'square', path: [600, 900, 600, 900, 600, 900], dur: 1.0 },
  { id: 'robot', icon: '🤖', name: 'Robot', wave: 'square', path: [220, 220, 330, 330, 180, 180], dur: 0.8, steps: true },
  { id: 'ghost', icon: '👻', name: 'Ghost', wave: 'sine', path: [300, 500, 280, 450, 250], dur: 1.6, vib: 12 },
  { id: 'coin', icon: '🪙', name: 'Coin', wave: 'square', path: [988, 1319], dur: 0.3, steps: true },
  { id: 'jump', icon: '🦘', name: 'Jump', wave: 'square', path: [250, 700], dur: 0.25 },
  { id: 'pop', icon: '🎈', name: 'Pop', wave: 'sine', path: [900, 200], dur: 0.08 },
  { id: 'meow', icon: '🐱', name: 'Meow', wave: 'triangle', path: [500, 850, 700, 450], dur: 0.6, vib: 6 },
  { id: 'woof', icon: '🐶', name: 'Woof', wave: 'sawtooth', path: [260, 160, 120], dur: 0.25, noise: 0.2 },
  { id: 'quack', icon: '🦆', name: 'Quack', wave: 'square', path: [520, 420, 380], dur: 0.3, vib: 40 },
  { id: 'moo', icon: '🐮', name: 'Moo', wave: 'sawtooth', path: [150, 170, 130, 110], dur: 1.4, vib: 5 },
  { id: 'spring', icon: '🪀', name: 'Sproing', wave: 'triangle', path: [200, 900], dur: 0.5, vib: 60 },
]
const byId = Object.fromEntries(SOUNDS.map(s => [s.id, s]))
const KEY = 'sound-lab-stories-v1'

function playSound(s, { pitch = 1, speed = 1, echo = 0, wobble = 0 }) {
  const c = audio(); if (!c) return
  const t = c.currentTime, dur = s.dur / speed, out = c.createGain()
  out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.35, t + 0.01); out.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  let dest = c.destination
  if (echo > 0) { const d = c.createDelay(1), fb = c.createGain(); d.delayTime.value = 0.18; fb.gain.value = echo * 0.6; out.connect(d); d.connect(fb); fb.connect(d); d.connect(c.destination) }
  out.connect(dest)
  const slide = (param) => { s.path.forEach((f, i) => { const at = t + dur * i / Math.max(1, s.path.length - 1); if (i === 0) param.setValueAtTime(f * pitch, at); else if (s.steps) param.setValueAtTime(f * pitch, at); else param.exponentialRampToValueAtTime(Math.max(20, f * pitch), at) }) }
  const wob = (param, amt) => { if (!amt) return; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 8 + wobble * 10; lg.gain.value = amt; l.connect(lg).connect(param); l.start(t); l.stop(t + dur + 0.05) }
  if (s.wave) {
    const o = c.createOscillator(); o.type = s.wave; slide(o.frequency); wob(o.frequency, (s.vib || 0) + wobble * 80)
    const g = c.createGain(); g.gain.value = s.noise ? 1 - s.noise : 1; o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05)
  }
  if (s.noise) {
    const len = Math.ceil(c.sampleRate * (dur + 0.1)), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const n = c.createBufferSource(); n.buffer = buf
    const f = c.createBiquadFilter(); f.type = s.wave ? 'lowpass' : 'bandpass'; f.Q.value = 1.5; slide(f.frequency); wob(f.frequency, wobble * 400)
    const g = c.createGain(); g.gain.value = s.noise; n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + dur + 0.05)
  }
  if (s.sub) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90 * pitch, t); o.frequency.exponentialRampToValueAtTime(30, t + dur); o.connect(out); o.start(t); o.stop(t + dur) }
}

export default function SoundLab() {
  const [knobs, setKnobs] = useState({ pitch: 1, speed: 1, echo: 0, wobble: 0 })
  const [lit, setLit] = useState(null)
  const [rec, setRec] = useState(null) // { t0, notes: [] } while recording
  const [stories, setStories] = useState(() => load(KEY, []))
  const [msg, setMsg] = useState('')
  const timers = useRef([])
  const hit = (id, k = knobs) => { playSound(byId[id], k); setLit(id); setTimeout(() => setLit(x => x === id ? null : x), 180); if (rec) rec.notes.push({ id, at: performance.now() - rec.t0, k }) }
  const playStory = (st) => { timers.current.forEach(clearTimeout); timers.current = st.notes.map(n => setTimeout(() => { playSound(byId[n.id], n.k); setLit(n.id); setTimeout(() => setLit(x => x === n.id ? null : x), 180) }, n.at)) }
  const stopRec = () => {
    if (!rec.notes.length) { setRec(null); setMsg('Nothing recorded. Press Record, then press some buttons!'); return }
    const st = { id: Date.now(), name: `Sound story ${stories.length + 1}`, notes: rec.notes }
    const next = [st, ...stories].slice(0, 12); setStories(next); store(KEY, next); setRec(null); setMsg('Saved your sound story! 🎙️')
  }
  const set = (k, v) => setKnobs(o => ({ ...o, [k]: v }))
  const random = () => setKnobs({ pitch: +(0.4 + Math.random() * 1.8).toFixed(2), speed: +(0.5 + Math.random() * 1.5).toFixed(2), echo: +(Math.random() * 0.8).toFixed(2), wobble: +(Math.random() * 0.8).toFixed(2) })
  return <Page title="🔊 Sound Effect Lab" about="Press the buttons to make silly sounds. Move the sliders to make them even sillier!" theme={{ '--bg': '#20304a', '--accent': '#73eff7' }}>
    <div className={styles.pads}>{SOUNDS.map(s => <button key={s.id} className={`${styles.pad} ${lit === s.id ? styles.lit : ''}`} onPointerDown={() => hit(s.id)}><span>{s.icon}</span>{s.name}</button>)}</div>
    <div className={`${kit.panel} ${styles.knobs}`}>
      {[['pitch', '🐭 Squeaky', '🐻 Deep', 0.3, 2.5, true], ['speed', '🐢 Slow', '🐇 Fast', 0.4, 2.5], ['echo', 'No echo', '⛰️ Echo', 0, 0.9], ['wobble', 'Smooth', '〰️ Wobbly', 0, 1]].map(([k, a, b, mn, mx, flip]) =>
        <label key={k} className={styles.knob}><span>{flip ? b : a}</span><input type="range" min={mn} max={mx} step={0.01} value={flip ? mx + mn - knobs[k] : knobs[k]} onChange={(e) => set(k, flip ? mx + mn - +e.target.value : +e.target.value)} /><span>{flip ? a : b}</span></label>)}
      <div className={kit.row}><button className={kit.btn} onClick={random}>🎲 Random sliders</button><button className={kit.btn} onClick={() => setKnobs({ pitch: 1, speed: 1, echo: 0, wobble: 0 })}>↺ Normal</button></div>
    </div>
    <div className={`${kit.panel} ${styles.story}`}>
      <h2 className={kit.h2}>🎙️ Sound stories</h2>
      <p className={kit.small}>Press Record, then press sound buttons to tell a story (a dog chases a cat… BOOM!). Then press Stop.</p>
      <div className={kit.row}>{rec ? <button className={`${kit.big} ${styles.recOn}`} onClick={stopRec}>⏹ Stop ({rec.notes.length} sounds)</button> : <button className={kit.big} onClick={() => { setMsg(''); setRec({ t0: performance.now(), notes: [] }) }}>⏺ Record</button>}</div>
      {msg && <p className={kit.msg}>{msg}</p>}
      {stories.map(st => <div key={st.id} className={styles.storyRow}>
        <input className={kit.input} value={st.name} onChange={(e) => { const next = stories.map(x => x.id === st.id ? { ...x, name: e.target.value } : x); setStories(next); store(KEY, next) }} aria-label="Story name" />
        <span>{st.notes.slice(0, 10).map(n => byId[n.id].icon).join('')}{st.notes.length > 10 ? '…' : ''}</span>
        <button className={kit.btn} onClick={() => playStory(st)}>▶ Play</button>
        <button className={kit.btn} onClick={() => { const next = stories.filter(x => x.id !== st.id); setStories(next); store(KEY, next) }} aria-label="Delete story">🗑️</button>
      </div>)}
    </div>
  </Page>
}
