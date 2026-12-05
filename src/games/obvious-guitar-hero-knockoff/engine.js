// ── The Obvious Guitar Hero Knockoff — gameplay engine ────────────────
// Pure state/logic, no audio and no rendering. stepGame is driven by an
// explicit `songTime` (seconds since the backing track started, read
// from the audio clock by the React wrapper) rather than its own
// internal clock — that keeps judging sample-accurate against the
// actual sound and keeps this file testable without a real
// AudioContext. Sounds to play are handed back in `state.events`.

import { HEALTH_START, HEALTH_MAX, HEALTH_PERFECT, HEALTH_GOOD, HEALTH_MISS, PERFECT_WINDOW, GOOD_WINDOW } from './constants.js'

export const STAR_MAX = 100
export const STAR_PER_PHRASE = 34
export const STAR_DRAIN_PER_SEC = 9

export function freshState(song) {
  return {
    song,
    status: 'playing',
    songTime: 0,
    notes: song.notes.map(n => ({ ...n, judged: false, hit: false })),
    health: HEALTH_START,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0, perfects: 0,
    judgment: null, judgmentTimer: 0,
    laneFlash: new Array(5).fill(0),
    laneBurst: new Array(5).fill(0),
    star: 0, starActive: false, starPhrasesBroken: new Set(), starPhrasesAwarded: new Set(),
    events: [],
    lastTime: 0,
  }
}

export function multiplier(state) {
  const base = Math.min(4, 1 + Math.floor(state.combo / 10))
  return state.starActive ? base * 2 : base
}

function judgeHit(state, note, quality) {
  note.judged = true
  note.hit = true
  const perfect = quality === 'perfect'
  state.health = Math.min(HEALTH_MAX, state.health + (perfect ? HEALTH_PERFECT : HEALTH_GOOD))
  state.combo++
  state.hits++
  if (perfect) state.perfects++
  state.maxCombo = Math.max(state.maxCombo, state.combo)
  state.score += (perfect ? 100 : 60) * multiplier(state)
  state.judgment = perfect ? 'PERFECT!' : 'Good'
  state.judgmentTimer = 24
  state.laneBurst[note.lane] = 14
  state.events.push({ type: 'hit', freq: note.freq })
  // finished a whole star phrase without a miss? fill up Star Power
  if (note.star && !state.starPhrasesBroken.has(note.star) && !state.starPhrasesAwarded.has(note.star)) {
    const rest = state.notes.filter(n => n.star === note.star && !n.judged)
    if (rest.length === 0) {
      state.starPhrasesAwarded.add(note.star)
      const wasReady = state.star >= STAR_MAX / 2
      state.star = Math.min(STAR_MAX, state.star + STAR_PER_PHRASE)
      state.events.push({ type: 'starGained', ready: !wasReady && state.star >= STAR_MAX / 2 })
    }
  }
  if (state.combo > 0 && state.combo % 50 === 0) state.events.push({ type: 'streak', combo: state.combo })
}

function judgeMiss(state, note) {
  note.judged = true
  note.hit = false
  state.health = Math.max(0, state.health + HEALTH_MISS)
  if (state.combo >= 10) state.events.push({ type: 'comboBreak' })
  state.combo = 0
  state.judgment = 'Miss'
  state.judgmentTimer = 24
  if (note.star) state.starPhrasesBroken.add(note.star)
}

export function activateStar(state) {
  if (state.status !== 'playing' || state.starActive || state.star < STAR_MAX / 2) return false
  state.starActive = true
  state.events.push({ type: 'starOn' })
  return true
}

// `pressedLanes` is the set of lane ids that received a fresh keydown
// this tick (edge-triggered — a held key shouldn't register twice).
export function stepGame(state, songTime, pressedLanes) {
  if (state.status !== 'playing') return
  const dt = Math.max(0, Math.min(0.1, songTime - state.lastTime))
  state.lastTime = songTime
  state.songTime = songTime
  if (state.judgmentTimer > 0) state.judgmentTimer--
  state.laneFlash = state.laneFlash.map(f => Math.max(0, f - 1))
  state.laneBurst = state.laneBurst.map(f => Math.max(0, f - 1))

  if (state.starActive) {
    state.star -= STAR_DRAIN_PER_SEC * dt
    if (state.star <= 0) { state.star = 0; state.starActive = false }
  }

  for (const lane of pressedLanes) {
    state.laneFlash[lane] = 8
    // The closest unjudged note in this lane, if it's within the
    // (generous) good window either side of now.
    let best = null
    for (const n of state.notes) {
      if (n.judged || n.lane !== lane) continue
      const d = Math.abs(songTime - n.time)
      if (d <= GOOD_WINDOW && (!best || d < Math.abs(songTime - best.time))) best = n
    }
    if (best) {
      const d = Math.abs(songTime - best.time)
      judgeHit(state, best, d <= PERFECT_WINDOW ? 'perfect' : 'good')
    } else if (songTime > 0) {
      // strumming at nothing: a small penalty, but it doesn't break the combo
      state.events.push({ type: 'clunk' })
      state.health = Math.max(0, state.health - 0.5)
    }
  }

  for (const n of state.notes) {
    if (!n.judged && songTime - n.time > GOOD_WINDOW) judgeMiss(state, n)
  }

  if (state.health <= 0) {
    state.status = 'failed'
    return
  }
  if (songTime >= state.song.duration) {
    state.status = state.health > 0 ? 'cleared' : 'failed'
  }
}

export function accuracy(state) {
  const judged = state.notes.filter(n => n.judged)
  if (judged.length === 0) return 100
  const hits = judged.filter(n => n.hit).length
  return Math.round((hits / judged.length) * 100)
}

export function starRating(state) {
  const acc = accuracy(state)
  return acc >= 97 ? 5 : acc >= 90 ? 4 : acc >= 78 ? 3 : acc >= 60 ? 2 : 1
}
