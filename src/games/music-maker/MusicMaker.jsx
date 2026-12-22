// ── Music Maker ── tap squares to make an 8-bit song. Each column is a beat;
// each row is a note (or a drum). Press play and it loops.
import { useEffect, useRef, useState } from 'react'
import { Page, kit, load, store, audio } from '../idea-kit/Kit.jsx'
import { earn } from '../../hub/coins.js'
import styles from './MusicMaker.module.css'

const STEPS = 16
// high notes at the top. (A happy pentatonic scale: everything sounds good together!)
const NOTES = [['C', 1046.5], ['A', 880], ['G', 784], ['E', 659.3], ['D', 587.3], ['C', 523.3], ['A', 440], ['G', 392], ['E', 329.6], ['C', 261.6]]
const DRUMS = [['🎩', 'hat'], ['👏', 'clap'], ['🥁', 'kick']]
const ROWS = NOTES.length + DRUMS.length
const COLORS = ['#ff5a5a', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#41a6f6', '#3b5dc9', '#8a6ad8', '#ff8fc8', '#b13e53']
const INSTRUMENTS = { square: '🎮 Game', triangle: '🪈 Flute', sawtooth: '🐝 Buzzy', sine: '🔔 Bells' }
const KEY = 'music-maker-songs-v1'
const empty = () => Array.from({ length: ROWS }, () => Array(STEPS).fill(false))
const fromRows = (rows) => { const g = empty(); rows.forEach((r, i) => [...r].forEach((ch, j) => { if (g[i] && j < STEPS) g[i][j] = ch === 'x' })); return g }
const toRows = (g) => g.map(r => r.map(v => v ? 'x' : '.').join(''))
const PRESETS = [
  { name: 'Twinkly Star', tempo: 110, inst: 'triangle', rows: ['', '', '....x.x.........', 'x.x.....x.x.....', '............x.x.', 'x.x.....x.x.....', '....x.x.........', '', '', '', '..x...x...x...x.', '', 'x.......x.......'] },
  { name: 'Robot Dance', tempo: 140, inst: 'square', rows: ['', '', '', '', '', 'x...x...x...x...', '..x...x.......x.', '........x...x...', '..x.x...........', 'x...............', 'x.x.x.x.x.x.x.x.', '....x.......x...', 'x.....x.x.......'] },
  { name: 'Spooky March', tempo: 90, inst: 'sawtooth', rows: ['', '', '', '', '', '', '', 'x..x..x.........', '.........x..x...', 'x.....x.....x..x', '..x...x...x...x.', '', 'x...x...x...x...'] },
]
function sound(c, row, inst, t) {
  if (row < NOTES.length) {
    const o = c.createOscillator(), g = c.createGain(); o.type = inst; o.frequency.value = NOTES[row][1]
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(inst === 'sine' ? 0.18 : 0.09, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (inst === 'sine' ? 0.6 : 0.25))
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.65); return
  }
  const d = DRUMS[row - NOTES.length][1]
  if (d === 'kick') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.2); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.3); return }
  const len = Math.ceil(c.sampleRate * 0.2), buf = c.createBuffer(1, len, c.sampleRate), dd = buf.getChannelData(0); for (let i = 0; i < len; i++) dd[i] = Math.random() * 2 - 1
  const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = buf
  f.type = d === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = d === 'hat' ? 7000 : 1500
  g.gain.setValueAtTime(d === 'hat' ? 0.12 : 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (d === 'hat' ? 0.05 : 0.15))
  n.connect(f).connect(g).connect(c.destination); n.start(t); n.stop(t + 0.2)
}

export default function MusicMaker() {
  const [grid, setGrid] = useState(() => fromRows(PRESETS[0].rows))
  const [tempo, setTempo] = useState(110), [inst, setInst] = useState('triangle'), [name, setName] = useState('My song')
  const [playing, setPlaying] = useState(false), [step, setStep] = useState(-1), [msg, setMsg] = useState('')
  const [songs, setSongs] = useState(() => load(KEY, []))
  const live = useRef({ grid, inst }); live.current = { grid, inst }
  const painting = useRef(null)
  useEffect(() => {
    if (!playing) { setStep(-1); return }
    const c = audio(); if (!c) return
    let s = 0
    const tick = () => { const t = c.currentTime + 0.02; live.current.grid.forEach((r, i) => { if (r[s]) sound(c, i, live.current.inst, t) }); setStep(s); s = (s + 1) % STEPS }
    tick()
    const iv = setInterval(tick, 60000 / tempo / 4)
    return () => clearInterval(iv)
  }, [playing, tempo])
  const setCell = (i, j, v) => setGrid(g => { if (g[i][j] === v) return g; const n = g.map(r => r.slice()); n[i][j] = v; return n })
  const down = (i, j) => { const v = !grid[i][j]; painting.current = v; setCell(i, j, v); if (v) { const c = audio(); if (c) sound(c, i, inst, c.currentTime) } }
  const save = () => {
    const song = { name: name.trim() || 'My song', tempo, inst, rows: toRows(grid), at: Date.now() }
    const next = [song, ...songs.filter(s => s.name !== song.name)].slice(0, 20)
    setSongs(next); store(KEY, next); setMsg('Saved! 🎵'); earn('music-maker-first-song', 10)
  }
  const open = (s) => { setGrid(fromRows(s.rows)); setTempo(s.tempo); setInst(s.inst); setName(s.name); setMsg('') }
  useEffect(() => { const up = () => { painting.current = null }; window.addEventListener('pointerup', up); return () => window.removeEventListener('pointerup', up) }, [])
  return <Page title="🎵 Music Maker" about="Tap the squares to make a song. Each row is a note or a drum, and each column is a beat. Press Play and it loops forever!" theme={{ '--bg': '#2a1a3a', '--accent': '#ffcd75' }}>
    <div className={kit.row}>
      <button className={kit.big} onClick={() => { audio(); setPlaying(p => !p) }}>{playing ? '⏹ Stop' : '▶ Play'}</button>
      <label className={styles.tempo}>🐢<input type="range" min={60} max={200} value={tempo} onChange={(e) => setTempo(+e.target.value)} />🐇 <small>{tempo} beats a minute</small></label>
    </div>
    <div className={kit.row}>{Object.entries(INSTRUMENTS).map(([k, label]) => <button key={k} className={`${kit.btn} ${inst === k ? kit.on : ''}`} onClick={() => setInst(k)}>{label}</button>)}</div>
    <div className={styles.grid} style={{ gridTemplateColumns: `40px repeat(${STEPS}, 1fr)` }} onPointerLeave={() => { painting.current = null }}>
      {grid.map((r, i) => [
        <div key={'l' + i} className={styles.label}>{i < NOTES.length ? NOTES[i][0] : DRUMS[i - NOTES.length][0]}</div>,
        ...r.map((v, j) => <button key={i + '-' + j} className={`${styles.cell} ${j % 4 === 0 ? styles.beat : ''} ${step === j ? styles.now : ''} ${i >= NOTES.length ? styles.drum : ''}`}
          style={v ? { background: i < NOTES.length ? COLORS[i] : '#f4f4f4', boxShadow: step === j ? `0 0 14px ${i < NOTES.length ? COLORS[i] : '#fff'}` : undefined } : undefined}
          onPointerDown={(e) => { e.preventDefault(); down(i, j) }} onPointerEnter={() => { if (painting.current != null) setCell(i, j, painting.current) }} aria-label={`row ${i + 1} beat ${j + 1}`} />),
      ])}
    </div>
    <div className={kit.row}>
      <button className={kit.btn} onClick={() => setGrid(empty())}>🧹 Clear</button>
      <button className={kit.btn} onClick={() => setGrid(g => { const n = empty(); g.forEach((r, i) => r.forEach((v, j) => { n[i][(j + 1) % STEPS] = v })); return n })}>➡️ Shift</button>
      <button className={kit.btn} onClick={() => setGrid(() => { const n = empty(); for (let j = 0; j < STEPS; j++) { if (Math.random() < 0.55) n[2 + Math.floor(Math.random() * 7)][j] = true; if (j % 4 === 0) n[ROWS - 1][j] = true; if (j % 4 === 2) n[ROWS - 2][j] = true; if (j % 2 === 0) n[ROWS - 3][j] = true } return n })}>🎲 Surprise song</button>
    </div>
    <div className={`${kit.panel} ${styles.save}`}>
      <div className={kit.row}><input className={kit.input} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} aria-label="Song name" /><button className={kit.big} onClick={save}>💾 Save song</button>{msg && <span className={kit.msg}>{msg}</span>}</div>
      <h2 className={kit.h2}>Songs to try</h2>
      <div className={kit.row}>{PRESETS.map(p => <button key={p.name} className={kit.btn} onClick={() => open(p)}>🎼 {p.name}</button>)}</div>
      {songs.length > 0 && <><h2 className={kit.h2}>My songs</h2><div className={kit.row}>{songs.map(s => <span key={s.name} className={styles.mine}><button className={kit.btn} onClick={() => open(s)}>🎵 {s.name}</button><button className={kit.btn} aria-label={'Delete ' + s.name} onClick={() => { const next = songs.filter(x => x !== s); setSongs(next); store(KEY, next) }}>🗑️</button></span>)}</div></>}
    </div>
  </Page>
}
