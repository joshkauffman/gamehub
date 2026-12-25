// Tiny synthesized sound effects for Snowball Fort Battle (no audio files).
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
  throw: () => noise(0.12, { vol: 0.08, freq: 2400, type: 'bandpass' }),
  splat: () => noise(0.14, { vol: 0.12, freq: 700 }),
  hit: () => { noise(0.1, { vol: 0.16, freq: 1100 }); tone(520, 0.12, { type: 'triangle', vol: 0.08, slide: -200 }) },
  out: () => { tone(500, 0.12, { type: 'triangle', vol: 0.1 }); tone(330, 0.2, { type: 'triangle', vol: 0.1, delay: 0.1 }); tone(220, 0.3, { type: 'triangle', vol: 0.1, delay: 0.22 }) },
  break: () => noise(0.25, { vol: 0.16, freq: 500 }),
  boom: () => { noise(0.5, { vol: 0.3, freq: 260 }); tone(90, 0.4, { type: 'sine', vol: 0.22, slide: -40 }) },
  place: () => tone(660, 0.07, { type: 'triangle', vol: 0.08 }),
  nope: () => tone(160, 0.12, { type: 'square', vol: 0.05 }),
  scoop: () => noise(0.06, { vol: 0.05, freq: 1500 }),
  jump: () => tone(300, 0.1, { type: 'triangle', vol: 0.05, slide: 200 }),
  freeze: () => { tone(1800, 0.2, { type: 'sine', vol: 0.07, slide: -900 }); tone(2400, 0.25, { type: 'sine', vol: 0.05, delay: 0.05 }) },
  grab: () => { tone(660, 0.1, { vol: 0.08 }); tone(880, 0.15, { vol: 0.08, delay: 0.1 }) },
  capture: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, delay: i * 0.11 })),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.1, delay: i * 0.18 })),
  win: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.12, delay: i * 0.12 })),
  cannon: () => { noise(0.25, { vol: 0.25, freq: 400 }); tone(120, 0.2, { type: 'sine', vol: 0.15, slide: -60 }) },
  roar: () => { tone(110, 0.8, { type: 'sawtooth', vol: 0.12, slide: -50 }); noise(0.8, { vol: 0.1, freq: 300 }) },
  rev: () => tone(70, 1.2, { type: 'sawtooth', vol: 0.1, slide: 120 }),
  crash: () => { noise(0.6, { vol: 0.35, freq: 300 }); tone(60, 0.5, { type: 'square', vol: 0.12 }) },
  shield: () => tone(1500, 0.08, { type: 'sine', vol: 0.06 }),
  bossHit: () => { noise(0.1, { vol: 0.15, freq: 900 }); tone(200, 0.1, { type: 'square', vol: 0.06 }) },
  crystal: () => tone(2000, 0.3, { type: 'sine', vol: 0.08, slide: 800 }),
  tick: () => tone(1000, 0.04, { type: 'square', vol: 0.04 }),
  go: () => { tone(440, 0.15, { vol: 0.1 }); tone(880, 0.3, { vol: 0.1, delay: 0.15 }) },
}
