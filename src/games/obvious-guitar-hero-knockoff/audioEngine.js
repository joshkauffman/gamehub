// ── The Obvious Guitar Hero Knockoff — audio engine ───────────────────
// A tiny synthesizer built on the Web Audio API: a kick (sine thump), a
// snare (filtered noise burst), a hi-hat (short bright noise), a simple
// bass tone, and a fret-hit "strum" sound. No audio files anywhere —
// every sound here is generated at runtime.

let ctx = null
let noiseBuffer = null

export function getAudioContext() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    noiseBuffer = buildNoiseBuffer(ctx)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function buildNoiseBuffer(audioCtx) {
  const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 1, audioCtx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

function noiseSource() {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer
  src.loop = true
  return src
}

export function playKick(time) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(140, time)
  osc.frequency.exponentialRampToValueAtTime(45, time + 0.12)
  gain.gain.setValueAtTime(0.9, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18)
  osc.connect(gain).connect(out())
  osc.start(time); osc.stop(time + 0.2)
}

export function playSnare(time) {
  const src = noiseSource()
  const filt = ctx.createBiquadFilter()
  filt.type = 'highpass'; filt.frequency.value = 1200
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.5, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14)
  src.connect(filt).connect(gain).connect(out())
  src.start(time); src.stop(time + 0.15)
}

export function playHat(time) {
  const src = noiseSource()
  const filt = ctx.createBiquadFilter()
  filt.type = 'highpass'; filt.frequency.value = 7000
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.18, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05)
  src.connect(filt).connect(gain).connect(out())
  src.start(time); src.stop(time + 0.06)
}

export function playBass(time, freq) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(freq, time)
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.exponentialRampToValueAtTime(0.35, time + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3)
  osc.connect(gain).connect(out())
  osc.start(time); osc.stop(time + 0.32)
}

// A master bus with a gentle compressor so stacked sounds don't clip.
let bus = null
function out() {
  if (!bus) {
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14; comp.ratio.value = 4
    bus = ctx.createGain(); bus.gain.value = 0.8
    bus.connect(comp).connect(ctx.destination)
  }
  return bus
}

export function playOpenHat(time) {
  const src = noiseSource()
  const filt = ctx.createBiquadFilter(); filt.type = 'highpass'; filt.frequency.value = 6000
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.14, time); gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22)
  src.connect(filt).connect(gain).connect(out()); src.start(time); src.stop(time + 0.24)
}
export function playCrash(time) {
  const src = noiseSource()
  const filt = ctx.createBiquadFilter(); filt.type = 'highpass'; filt.frequency.value = 3500
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.28, time); gain.gain.exponentialRampToValueAtTime(0.001, time + 1.4)
  src.connect(filt).connect(gain).connect(out()); src.start(time); src.stop(time + 1.5)
}
export function playTom(time, step = 1) {
  const osc = ctx.createOscillator(), gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(90 + step * 30, time); osc.frequency.exponentialRampToValueAtTime(60 + step * 15, time + 0.18)
  gain.gain.setValueAtTime(0.55, time); gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22)
  osc.connect(gain).connect(out()); osc.start(time); osc.stop(time + 0.24)
}
// A soft chord bed under everything.
export function playPad(time, dur, freqs) {
  for (const f of freqs) {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), filt = ctx.createBiquadFilter()
    osc.type = 'sawtooth'; osc.frequency.value = f; osc.detune.value = (Math.random() - 0.5) * 12
    filt.type = 'lowpass'; filt.frequency.value = 900
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.035, time + 0.15)
    gain.gain.setValueAtTime(0.035, time + dur - 0.2)
    gain.gain.linearRampToValueAtTime(0.0001, time + dur)
    osc.connect(filt).connect(gain).connect(out()); osc.start(time); osc.stop(time + dur + 0.05)
  }
}
// The lead guitar: two detuned square/saw voices through a little
// "amp" (waveshaper distortion + lowpass). Played when you hit a note.
let curve = null
function distCurve() {
  if (curve) return curve
  curve = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3.2) }
  return curve
}
export function playLead(freq, overdrive = false) {
  if (!ctx) return
  const time = ctx.currentTime
  const shaper = ctx.createWaveShaper(); shaper.curve = distCurve()
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = overdrive ? 3800 : 2600; filt.Q.value = 2
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.exponentialRampToValueAtTime(0.16, time + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.05, time + 0.18)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.42)
  for (const [type, det] of [['sawtooth', -6], ['square', 7]]) {
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = freq; osc.detune.value = det
    // a little vibrato
    const lfo = ctx.createOscillator(), lfoGain = ctx.createGain()
    lfo.frequency.value = 5.5; lfoGain.gain.value = 6
    lfo.connect(lfoGain).connect(osc.detune)
    osc.connect(shaper); osc.start(time); osc.stop(time + 0.45); lfo.start(time); lfo.stop(time + 0.45)
  }
  shaper.connect(filt).connect(gain).connect(out())
}
// A muted "clunk" for a press that hit nothing.
export function playClunk() {
  if (!ctx) return
  const time = ctx.currentTime
  const src = noiseSource()
  const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 320; filt.Q.value = 3
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.35, time); gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09)
  src.connect(filt).connect(gain).connect(out()); src.start(time); src.stop(time + 0.1)
}
export function playStarReady() {
  if (!ctx) return
  const time = ctx.currentTime
  ;[660, 880, 1320].forEach((f, i) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.type = 'triangle'; osc.frequency.value = f
    gain.gain.setValueAtTime(0.0001, time + i * 0.07); gain.gain.exponentialRampToValueAtTime(0.12, time + i * 0.07 + 0.02); gain.gain.exponentialRampToValueAtTime(0.001, time + i * 0.07 + 0.3)
    osc.connect(gain).connect(out()); osc.start(time + i * 0.07); osc.stop(time + i * 0.07 + 0.32)
  })
}

// Schedules an entire song's backing track against the audio clock,
// starting at `startTime` (an audioContext.currentTime value). Web
// Audio's own scheduler keeps everything sample-accurate from here.
// Returns a stop() that silences it (for quitting mid-song).
export function scheduleSong(song, startTime) {
  const live = ctx.createGain(); live.connect(out())
  const prevBus = bus; bus = live // route this song's sounds through a killable gain
  for (const ev of song.drumEvents) {
    const t = startTime + ev.time
    if (ev.type === 'kick') playKick(t)
    else if (ev.type === 'snare') playSnare(t)
    else if (ev.type === 'hat') playHat(t)
    else if (ev.type === 'openhat') playOpenHat(t)
    else if (ev.type === 'crash') playCrash(t)
    else if (ev.type === 'tom') playTom(t, ev.pitch)
  }
  for (const ev of song.bassEvents) playBass(startTime + ev.time, ev.freq)
  for (const ev of song.padEvents || []) playPad(startTime + ev.time, ev.dur, ev.freqs)
  bus = prevBus
  return () => { try { live.gain.setValueAtTime(0, ctx.currentTime) } catch { /* ignore */ } }
}
