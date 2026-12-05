// ── The Obvious Guitar Hero Knockoff — songs ───────────────────────────
// Every song is composed from scratch at load time from a little recipe
// (key, chord progression, drum style, tempo) with a seeded random
// generator, so each song is always the same tune. The note chart IS the
// lead melody: each gem carries a pitch, and hitting it plays that note
// — miss it and the guitar part drops out. Higher notes sit further
// right on the highway, so the chart moves the way the melody does.

import { LANE_COUNT } from './constants.js'

function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12) }

function rng(seedText) {
  let a = 0
  for (const ch of seedText) a = (a * 31 + ch.charCodeAt(0)) >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
}
// Scale-degree chords (0-based degree → triad built on that degree).
function chordMidi(root, scale, degree) {
  const s = SCALES[scale]
  const at = (d) => root + s[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)
  return [at(degree), at(degree + 2), at(degree + 4)]
}

// Difficulty: how many lanes are used, how busy the chart is, and
// whether two-note chords show up.
export const DIFFICULTIES = {
  easy: { label: 'Easy', lanes: 3, keep: 0.45, chords: 0 },
  medium: { label: 'Medium', lanes: 4, keep: 0.75, chords: 0 },
  hard: { label: 'Hard', lanes: 5, keep: 1, chords: 0.22 },
}

// Song sections: intro → verse → chorus → verse → chorus → outro. The
// chorus is busier and its first half is a Star Power phrase.
function sections(bars) {
  const out = []
  const plan = [['intro', 2], ['verse', 4], ['chorus', 4], ['verse', 4], ['chorus', 4], ['bridge', 2], ['chorus', 4], ['outro', 2]]
  let total = plan.reduce((s, [, n]) => s + n, 0)
  const scale = bars / total
  for (const [name, n] of plan) for (let i = 0; i < Math.max(1, Math.round(n * scale)); i++) out.push({ name, barInSection: i })
  return out
}

export function generateSong(recipe, difficultyId = 'medium') {
  const { id, name, bpm, bars, root, scale, progression, style, busy } = recipe
  const diff = DIFFICULTIES[difficultyId]
  const rand = rng(id) // the tune itself is the same on every difficulty
  const pickRand = rng(id + difficultyId)
  const spb = 60 / bpm
  const drumEvents = [], bassEvents = [], padEvents = [], notes = []
  const plan = sections(bars)
  const lowMidi = root + 12, span = 14 // melody range in semitones
  let pitch = chordMidi(lowMidi, scale, 0)[0] + 4
  let lastLane = 2
  let starPhrase = 0

  plan.forEach((sec, bar) => {
    const t0 = bar * 4 * spb
    const degree = progression[bar % progression.length]
    const chord = chordMidi(root, scale, degree)
    const chorus = sec.name === 'chorus'
    // ── drums
    for (let beat = 0; beat < 4; beat++) {
      const t = t0 + beat * spb
      if (sec.name === 'intro' && sec.barInSection === 0 && beat < 2) continue
      if (style === 'disco') {
        drumEvents.push({ time: t, type: 'kick' })
        if (beat % 2 === 1) drumEvents.push({ time: t, type: 'snare' })
        drumEvents.push({ time: t + spb / 2, type: 'openhat' })
      } else if (style === 'halftime') {
        if (beat === 0) drumEvents.push({ time: t, type: 'kick' })
        if (beat === 2) drumEvents.push({ time: t, type: 'snare' })
        if (beat === 1) drumEvents.push({ time: t + spb / 2, type: 'kick' })
        drumEvents.push({ time: t, type: 'hat' })
      } else if (style === 'punk') {
        drumEvents.push({ time: t, type: beat % 2 === 0 ? 'kick' : 'snare' })
        drumEvents.push({ time: t + spb / 2, type: 'kick' })
        drumEvents.push({ time: t, type: 'hat' }); drumEvents.push({ time: t + spb / 2, type: 'hat' })
      } else {
        if (beat === 0 || beat === 2) drumEvents.push({ time: t, type: 'kick' })
        if (beat === 2 && rand() < 0.4) drumEvents.push({ time: t + spb / 2, type: 'kick' })
        if (beat === 1 || beat === 3) drumEvents.push({ time: t, type: 'snare' })
        drumEvents.push({ time: t, type: 'hat' }); drumEvents.push({ time: t + spb / 2, type: 'hat' })
      }
    }
    if (chorus && sec.barInSection === 0) drumEvents.push({ time: t0, type: 'crash' })
    // fill at the end of each section
    const nextSec = plan[bar + 1]
    if (nextSec && nextSec.name !== sec.name) for (let k = 0; k < 4; k++) drumEvents.push({ time: t0 + 3 * spb + k * spb / 4, type: 'tom', pitch: 4 - k })

    // ── bass: root on the beat, octave bounce on the "and"
    for (let beat = 0; beat < 4; beat++) {
      const t = t0 + beat * spb
      bassEvents.push({ time: t, freq: midiToFreq(chord[0] - 12) })
      if (style !== 'halftime' && (beat % 2 === 1 || style === 'disco')) bassEvents.push({ time: t + spb / 2, freq: midiToFreq(chord[0]) })
    }
    // ── soft chord pad, once per bar
    padEvents.push({ time: t0, dur: 4 * spb, freqs: chord.map(m => midiToFreq(m + 12)) })

    // ── the lead melody (= the note chart), on 8th notes
    const isStar = chorus && sec.barInSection < 2
    if (isStar && sec.barInSection === 0) starPhrase++
    for (let step = 0; step < 8; step++) {
      const strong = step % 2 === 0
      let chance = sec.name === 'intro' ? 0.15 : sec.name === 'outro' ? 0.3 : chorus ? 0.55 + busy * 0.4 : 0.35 + busy * 0.35
      if (strong) chance += 0.3
      if (step === 0) chance = 1
      if (rand() > chance) continue
      // random walk inside the scale, pulled toward chord tones on strong beats
      const moves = [-2, -1, -1, 0, 1, 1, 2]
      pitch += moves[Math.floor(rand() * moves.length)] * 2
      pitch = Math.max(lowMidi, Math.min(lowMidi + span, pitch))
      // snap to the scale (and to a chord tone on strong beats)
      const pool = strong ? chord.flatMap(m => [m, m + 12, m + 24]) : SCALES[scale].flatMap(s => [root + s, root + s + 12, root + s + 24])
      pitch = pool.reduce((best, m) => (Math.abs(m - pitch) < Math.abs(best - pitch) ? m : best), pool[0])
      const time = t0 + step * spb / 2
      // keep a fraction of the melody on easier difficulties (always the strong beats first)
      if (pickRand() > (strong ? Math.min(1, diff.keep + 0.25) : diff.keep * 0.8)) continue
      let lane = Math.round(((pitch - lowMidi) / span) * (diff.lanes - 1))
      lane = Math.max(0, Math.min(diff.lanes - 1, lane))
      // avoid long same-lane runs, which feel like mashing
      if (lane === lastLane && pickRand() < 0.35) lane = Math.max(0, Math.min(diff.lanes - 1, lane + (pickRand() < 0.5 ? -1 : 1)))
      lastLane = lane
      notes.push({ time, lane, freq: midiToFreq(pitch), star: isStar ? starPhrase : 0, id: notes.length })
      if (diff.chords && strong && step % 4 === 0 && pickRand() < diff.chords && lane + 2 < LANE_COUNT) {
        notes.push({ time, lane: lane + 2, freq: midiToFreq(pitch + 7), star: isStar ? starPhrase : 0, id: notes.length, chord: true })
      }
    }
  })
  const duration = plan.length * 4 * spb + 2.5
  return { id, name, bpm, bars: plan.length, duration, drumEvents, bassEvents, padEvents, notes, difficulty: difficultyId, starPhrases: starPhrase }
}

// Six original tunes, easiest to hardest.
export const SONG_RECIPES = [
  { id: 'garage-warmup', name: 'Garage Warmup', emoji: '🔧', bpm: 92, bars: 40, root: 45, scale: 'minor', progression: [0, 5, 2, 6], style: 'rock', busy: 0.1 },
  { id: 'sunny-skateboard', name: 'Sunny Skateboard', emoji: '🛹', bpm: 112, bars: 44, root: 48, scale: 'major', progression: [0, 4, 5, 3], style: 'rock', busy: 0.25 },
  { id: 'dragon-stomp', name: 'Dragon Stomp', emoji: '🐉', bpm: 100, bars: 40, root: 50, scale: 'minor', progression: [0, 6, 5, 6], style: 'halftime', busy: 0.35 },
  { id: 'neon-overdrive', name: 'Neon Overdrive', emoji: '🪩', bpm: 124, bars: 52, root: 52, scale: 'minor', progression: [0, 3, 6, 2], style: 'disco', busy: 0.45 },
  { id: 'rocket-race', name: 'Rocket Race', emoji: '🚀', bpm: 148, bars: 60, root: 43, scale: 'major', progression: [0, 3, 4, 3], style: 'punk', busy: 0.55 },
  { id: 'circuit-breaker', name: 'Circuit Breaker', emoji: '⚡', bpm: 160, bars: 64, root: 45, scale: 'minor', progression: [0, 3, 6, 2], style: 'punk', busy: 0.7 },
]

// Default-difficulty songs, for the select screen's stats.
export const SONGS = SONG_RECIPES.map(r => ({ ...generateSong(r, 'medium'), emoji: r.emoji }))
export function songById(id) { return SONGS.find(s => s.id === id) }
export function buildSong(id, difficultyId) {
  const r = SONG_RECIPES.find(x => x.id === id)
  return { ...generateSong(r, difficultyId), emoji: r.emoji }
}
