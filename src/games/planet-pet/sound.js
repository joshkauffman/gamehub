// Tiny synthesized sound effects for My Pocket Planet (no audio files).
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
  eat: () => { noise(0.15, { vol: 0.15, freq: 600, delay: 0.7 }); tone(180, 0.15, { type: 'square', vol: 0.07, delay: 0.75, slide: -60 }); tone(520, 0.2, { type: 'sine', vol: 0.06, delay: 0.95, slide: 300 }) },
  giggle: () => [700, 820, 760, 900].forEach((f, i) => tone(f + Math.random() * 60, 0.07, { type: 'sine', vol: 0.06, delay: i * 0.07 })),
  burp: () => tone(110, 0.5, { type: 'sawtooth', vol: 0.12, slide: -40 }),
  clean: () => tone(880, 0.12, { type: 'triangle', vol: 0.07, slide: 600 }),
  plant: () => { tone(400, 0.12, { type: 'triangle', vol: 0.08, slide: 300 }); tone(800, 0.1, { type: 'sine', vol: 0.05, delay: 0.1 }) },
  sky: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.08, delay: i * 0.1 })),
  town: () => { tone(300, 0.6, { type: 'sine', vol: 0.07, slide: 600 }); tone(900, 0.3, { type: 'triangle', vol: 0.05, delay: 0.5 }) },
  grow: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.1, delay: i * 0.12 })),
  star: () => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.4, { type: 'sine', vol: 0.1, delay: i * 0.15 })),
  danger: () => [220, 196, 220, 196].forEach((f, i) => tone(f, 0.2, { type: 'square', vol: 0.06, delay: i * 0.22 })),
  zap: () => { tone(1200, 0.12, { type: 'square', vol: 0.06, slide: -900 }); noise(0.15, { vol: 0.1, freq: 2000 }) },
  push: () => tone(200, 0.15, { type: 'sine', vol: 0.1, slide: 200 }),
  ouch: () => { noise(0.35, { vol: 0.2, freq: 400 }); tone(300, 0.3, { type: 'sawtooth', vol: 0.06, slide: -200, delay: 0.1 }) },
  slurp: () => tone(600, 0.8, { type: 'sine', vol: 0.1, slide: -550 }),
  animal: () => [660, 880].forEach((f, i) => tone(f, 0.15, { type: 'sine', vol: 0.08, delay: i * 0.12 })),
  visitor: () => [440, 554, 659].forEach((f, i) => tone(f, 0.15, { type: 'triangle', vol: 0.08, delay: i * 0.1 })),
  greet: () => [659, 784, 988].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.09, delay: i * 0.08 })),
  trade: () => [523, 784].forEach((f, i) => tone(f, 0.15, { type: 'square', vol: 0.05, delay: i * 0.1 })),
  age: () => [262, 330, 392, 523].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.1, delay: i * 0.15 })),
  rocket: () => noise(0.8, { vol: 0.08, freq: 800 }),
  sparkle: () => tone(1500 + Math.random() * 400, 0.1, { type: 'sine', vol: 0.05 }),
  mine: () => { noise(0.06, { vol: 0.12, freq: 1800 }); tone(260 + Math.random() * 80, 0.06, { type: 'square', vol: 0.04 }) },
  coin: () => { tone(1320, 0.06, { type: 'square', vol: 0.04 }); tone(1760, 0.08, { type: 'square', vol: 0.04, delay: 0.05 }) },
  pay: () => tone(700 + Math.random() * 200, 0.05, { type: 'sine', vol: 0.05 }),
  land: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.1, delay: i * 0.09 })),
  upgrade: () => [523, 784, 1046].forEach((f, i) => tone(f, 0.18, { type: 'square', vol: 0.06, delay: i * 0.1 })),
  nope: () => tone(200, 0.15, { type: 'square', vol: 0.05 }),
}
