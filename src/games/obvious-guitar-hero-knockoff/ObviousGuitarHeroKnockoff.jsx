import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './ObviousGuitarHeroKnockoff.module.css'
import { W, H, LANES, NOTE_TRAVEL_SECONDS } from './constants.js'
import { SONGS, DIFFICULTIES, buildSong } from './songData.js'
import { freshState, stepGame, accuracy, activateStar, starRating } from './engine.js'
import { render } from './render.js'
import { getAudioContext, scheduleSong, playLead, playClunk, playStarReady } from './audioEngine.js'
import { setupCanvas, fixedLoop } from '../shared/knockoffKit.js'

// ── The Obvious Guitar Hero Knockoff ──────────────────────────────────
// Everything here is original: no sprites, no copied songs, no audio
// files. The three backing tracks are synthesized at runtime from
// oscillators and noise bursts (see audioEngine.js) from the same beat
// grid that generates each note chart (songData.js), so sound and
// visuals are always in sync. The "knockoff" is entirely the joke,
// worn openly — any resemblance to a certain fret-button rhythm game
// is extremely on purpose and also legally just vibes.

const LEAD_IN = NOTE_TRAVEL_SECONDS + 1.2

function GameCanvas({ song, onFinish, onQuit }) {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const heldRef = useRef(new Set())
  const prevHeldRef = useRef(new Set())
  const starKeyRef = useRef(false)
  const startTimeRef = useRef(null)
  if (!stateRef.current) stateRef.current = freshState(song)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = setupCanvas(canvas, W, H)
    if (import.meta.env.DEV) window.__guitar = { get state() { return stateRef.current } } // dev/test hook
    const audioCtx = getAudioContext()
    startTimeRef.current = audioCtx.currentTime + LEAD_IN
    const stopSong = scheduleSong(song, startTimeRef.current)

    const keyToLane = {}
    LANES.forEach(l => { keyToLane[l.key] = l.id })
    // arrow keys / number keys work too, for little hands
    ;['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].forEach((k, i) => { keyToLane[k] = i })
    ;['KeyJ', 'KeyK', 'KeyL'].forEach((k, i) => { keyToLane[k] = i + 1 })

    function onKeyDown(e) {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Enter') { starKeyRef.current = true; e.preventDefault(); return }
      if (e.code === 'Escape') { onQuit(); return }
      const lane = keyToLane[e.code]
      if (lane == null) return
      e.preventDefault()
      heldRef.current.add(lane)
    }
    function onKeyUp(e) {
      const lane = keyToLane[e.code]
      if (lane == null) return
      heldRef.current.delete(lane)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let done = false
    function step() {
      const state = stateRef.current
      const songTime = audioCtx.currentTime - startTimeRef.current
      const pressed = []
      for (const lane of heldRef.current) if (!prevHeldRef.current.has(lane)) pressed.push(lane)
      prevHeldRef.current = new Set(heldRef.current)
      if (starKeyRef.current) { starKeyRef.current = false; activateStar(state) }

      stepGame(state, songTime, pressed)
      for (const ev of state.events) {
        if (ev.type === 'hit') playLead(ev.freq, state.starActive)
        else if (ev.type === 'clunk' || ev.type === 'comboBreak') playClunk()
        else if (ev.type === 'starOn' || (ev.type === 'starGained' && ev.ready)) playStarReady()
      }
      state.events.length = 0

      if (state.status !== 'playing' && !done) {
        done = true
        if (state.status === 'failed') stopSong()
        setTimeout(() => onFinish(state), state.status === 'failed' ? 600 : 200)
        return false
      }
    }
    const stop = fixedLoop(step, () => render(ctx, stateRef.current))

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      stop()
      stopSong()
    }
  }, [song, onFinish, onQuit])

  return <canvas ref={canvasRef} width={W} height={H} className={styles.canvas} />
}

const BEST_KEY = 'obvious-guitar-best'
function loadBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {} } catch { return {} } }

function SongSelect({ onPick, difficulty, setDifficulty }) {
  const best = loadBest()
  return (
    <div className={styles.selectWrap}>
      <h1 className={styles.title}>🎸 Select a Track</h1>
      <div className={styles.diffRow}>
        {Object.entries(DIFFICULTIES).map(([id, d]) => (
          <button key={id} className={`${styles.diffBtn} ${difficulty === id ? styles.diffOn : ''}`} onClick={() => setDifficulty(id)}>
            {d.label}<small>{d.lanes} frets</small>
          </button>
        ))}
      </div>
      <div className={styles.songGrid}>
        {SONGS.map(song => {
          const b = best[song.id + ':' + difficulty]
          return (
            <button key={song.id} className={styles.songCard} onClick={() => onPick(song.id)}>
              <div className={styles.songName}>{song.emoji} {song.name}</div>
              <div className={styles.songMeta}>{song.bpm} BPM · {Math.round(song.duration)}s {b ? `· best ${'★'.repeat(b.stars)} ${b.score}` : ''}</div>
            </button>
          )
        })}
      </div>
      <Link to="/" className={styles.backLink}>← Back to GameHub</Link>
    </div>
  )
}

export default function ObviousGuitarHeroKnockoff() {
  const [screen, setScreen] = useState('title')
  const [song, setSong] = useState(null)
  const [result, setResult] = useState(null)
  const [gameKey, setGameKey] = useState(0)

  const [difficulty, setDifficulty] = useState('easy')
  const handleFinish = useCallback((finalState) => {
    const stars = finalState.status === 'cleared' ? starRating(finalState) : 0
    const r = { status: finalState.status, score: finalState.score, maxCombo: finalState.maxCombo, accuracy: accuracy(finalState), stars }
    if (stars) {
      const best = loadBest(), key = finalState.song.id + ':' + finalState.song.difficulty
      if (!best[key] || best[key].score < r.score) { best[key] = { score: r.score, stars }; try { localStorage.setItem(BEST_KEY, JSON.stringify(best)) } catch { /* ignore */ } }
    }
    setResult(r)
    setScreen(finalState.status)
  }, [])
  const handleQuit = useCallback(() => setScreen('select'), [])

  function pickSong(id) {
    setSong(buildSong(id, difficulty))
    setGameKey(k => k + 1)
    setScreen('playing')
  }

  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.center}>
          <h1 className={styles.title}>🎸 The Obvious Guitar Hero Knockoff</h1>
          <p className={styles.blurb}>
            Five frets, six original songs, zero audio files — the whole band is synthesized live,
            and <em>you</em> play the lead guitar: every note you hit plays the melody, every note you
            miss goes silent. Nail the glowing star phrases to charge Star Power, then hit Shift to
            double your score. Any resemblance to a certain fret-button
            rhythm game is <em>extremely</em> on purpose and also legally just vibes.
          </p>
          <p className={styles.controls}>A · S · D · F · Space — one key per fret (Easy only uses A S D) · Shift = Star Power · Esc = quit</p>
          <button className={styles.bigBtn} onClick={() => setScreen('select')}>▶ Start Knocking Off</button>
          <Link to="/" className={styles.backLink}>← Back to GameHub</Link>
        </div>
      )}

      {screen === 'select' && <SongSelect onPick={pickSong} difficulty={difficulty} setDifficulty={setDifficulty} />}

      {screen === 'playing' && <GameCanvas key={gameKey} song={song} onFinish={handleFinish} onQuit={handleQuit} />}

      {(screen === 'cleared' || screen === 'failed') && result && (
        <div className={styles.center}>
          <h1 className={styles.title}>{screen === 'cleared' ? '🏆 Track Cleared!' : '💥 The Crowd Groans'}</h1>
          <p className={styles.blurb}>
            {result.stars > 0 && <span className={styles.stars}>{'★'.repeat(result.stars)}{'☆'.repeat(5 - result.stars)}<br /></span>}
            Score: {result.score} · Best streak: {result.maxCombo} · Notes hit: {result.accuracy}%
          </p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => pickSong(song.id)}>🔁 Retry Track</button>
            <button className={styles.secondaryBtn} onClick={() => setScreen('select')}>🎵 Pick Another Track</button>
            <Link to="/" className={styles.backLink}>← Back to GameHub</Link>
          </div>
        </div>
      )}
    </div>
  )
}
