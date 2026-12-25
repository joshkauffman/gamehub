// Tiny synthesized sound effects for Ghost Train Conductor (no audio files).
let ctx = null
let muted = false
export function setMuted(m) { muted = m }
export function isMuted() { return muted }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch { return null } }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
function tone(freq, dur, { type = 'square', vol = 0.1, slide = 0, delay = 0 } = {}) {
  const a = ac()
  if (!a || muted) return
  const t = a.currentTime + delay
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t); o.stop(t + dur + 0.02)
}
function noise(dur, { vol = 0.18, freq = 900, delay = 0, type = 'lowpass' } = {}) {
  const a = ac()
  if (!a || muted) return
  const t = a.currentTime + delay
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  const src = a.createBufferSource()
  src.buffer = buf
  const f = a.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  const g = a.createGain()
  g.gain.value = vol
  src.connect(f).connect(g).connect(a.destination)
  src.start(t)
}
export const sfx = {
  whistle: () => { tone(740, 0.6, { type: 'triangle', vol: 0.12 }); tone(932, 0.6, { type: 'triangle', vol: 0.08 }) },
  lay: () => tone(300 + Math.random() * 60, 0.05, { type: 'square', vol: 0.03 }),
  bump: () => { noise(0.25, { vol: 0.25, freq: 300 }); tone(120, 0.2, { type: 'square', vol: 0.08, slide: -60 }) },
  stop: () => { noise(0.6, { vol: 0.12, freq: 2500, type: 'highpass' }); tone(500, 0.2, { type: 'triangle', vol: 0.07, delay: 0.5 }) },
  board: () => tone(660, 0.2, { type: 'sine', vol: 0.08, slide: 400 }),
  deliver: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.1, delay: i * 0.08 })),
  spook: () => { tone(220, 0.6, { type: 'sawtooth', vol: 0.06, slide: -100 }); noise(0.3, { vol: 0.08, freq: 3000, type: 'highpass' }) },
  scared: () => noise(0.4, { vol: 0.1, freq: 4000, type: 'highpass' }),
  hunter: () => [196, 233, 196].forEach((f, i) => tone(f, 0.25, { type: 'square', vol: 0.07, delay: i * 0.2 })),
  sucked: () => tone(900, 0.8, { type: 'sawtooth', vol: 0.08, slide: -800 }),
  hunterScared: () => tone(500, 0.3, { type: 'square', vol: 0.06, slide: 600 }),
  rivalSteal: () => [330, 262, 220].forEach((f, i) => tone(f, 0.2, { type: 'sawtooth', vol: 0.06, delay: i * 0.12 })),
  vipAppears: () => [523, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.1, delay: i * 0.12 })),
  sunrise: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'sine', vol: 0.1, delay: i * 0.2 })),
  swerve: () => noise(0.3, { vol: 0.15, freq: 1500 }),
  chug: (v) => noise(0.05, { vol: 0.015 + v * 0.002, freq: 400 }),
}
