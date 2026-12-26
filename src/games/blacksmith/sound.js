// Tiny synthesized sound effects for The Blacksmith's Apprentice (no audio files).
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
  // a ringing anvil strike: a sharp hit and a metal ring
  clang: (good = true) => { noise(0.05, { vol: 0.25, freq: 3000, type: 'highpass' }); tone(good ? 1460 : 980, 0.5, { type: 'sine', vol: 0.09 }); tone(good ? 2190 : 1300, 0.35, { type: 'sine', vol: 0.05 }); tone(220, 0.12, { type: 'triangle', vol: 0.08 }) },
  dull: () => { noise(0.08, { vol: 0.2, freq: 500 }); tone(160, 0.12, { type: 'triangle', vol: 0.08 }) },
  bellows: () => noise(0.3, { vol: 0.12, freq: 400 }),
  roar: () => noise(0.6, { vol: 0.1, freq: 300 }),
  hiss: () => { noise(1.2, { vol: 0.2, freq: 5000, type: 'highpass' }); noise(0.6, { vol: 0.1, freq: 800 }) },
  crack: () => { noise(0.15, { vol: 0.3, freq: 2500, type: 'highpass' }); tone(400, 0.2, { type: 'sawtooth', vol: 0.06, slide: -300 }) },
  grind: () => noise(0.12, { vol: 0.08, freq: 4000, type: 'highpass' }),
  tick: () => tone(900, 0.04, { type: 'square', vol: 0.04 }),
  wrap: () => tone(500 + Math.random() * 200, 0.06, { type: 'triangle', vol: 0.06 }),
  pick: () => { noise(0.06, { vol: 0.25, freq: 2500 }); tone(700, 0.1, { type: 'square', vol: 0.04 }) },
  chop: () => { noise(0.08, { vol: 0.25, freq: 900 }); tone(180, 0.1, { type: 'triangle', vol: 0.08 }) },
  coin: () => { tone(1320, 0.06, { type: 'square', vol: 0.05 }); tone(1760, 0.1, { type: 'square', vol: 0.05, delay: 0.06 }) },
  bell: () => { tone(880, 0.8, { type: 'sine', vol: 0.08 }); tone(1320, 0.6, { type: 'sine', vol: 0.04 }) },
  rank: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.1, delay: i * 0.15 })),
  swish: () => noise(0.15, { vol: 0.15, freq: 1500, type: 'bandpass' }),
  block: () => { noise(0.05, { vol: 0.2, freq: 2000 }); tone(600, 0.15, { type: 'square', vol: 0.05 }) },
  ouch: () => tone(220, 0.25, { type: 'sawtooth', vol: 0.07, slide: -100 }),
  magic: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.25, { type: 'sine', vol: 0.06, delay: i * 0.07 })),
  done: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.09, delay: i * 0.1 })),
  nope: () => tone(200, 0.15, { type: 'square', vol: 0.05 }),
  cluck: () => { tone(700, 0.06, { type: 'square', vol: 0.05, slide: 300 }); tone(500, 0.08, { type: 'square', vol: 0.04, delay: 0.08, slide: -150 }) },
}
