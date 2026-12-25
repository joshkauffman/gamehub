// Tiny synthesized sound effects for Shrink Ray Backyard (no audio files).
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
  swing: () => noise(0.1, { vol: 0.07, freq: 2600, type: 'bandpass' }),
  shoot: () => tone(700, 0.08, { type: 'square', vol: 0.05, slide: -300 }),
  throwMud: () => noise(0.15, { vol: 0.08, freq: 600 }),
  boom: () => { noise(0.6, { vol: 0.32, freq: 240 }); tone(70, 0.5, { type: 'sine', vol: 0.25, slide: -30 }) },
  hit: () => { noise(0.08, { vol: 0.14, freq: 1400 }); tone(400, 0.08, { type: 'square', vol: 0.05, slide: -150 }) },
  poof: () => { tone(800, 0.08, { type: 'triangle', vol: 0.08 }); tone(1200, 0.12, { type: 'triangle', vol: 0.07, delay: 0.06 }) },
  hurt: () => { tone(300, 0.15, { type: 'sawtooth', vol: 0.08, slide: -150 }) },
  down: () => [400, 300, 200].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.1, delay: i * 0.15 })),
  jump: () => tone(380, 0.1, { type: 'triangle', vol: 0.05, slide: 260 }),
  berry: () => tone(1100, 0.07, { type: 'sine', vol: 0.08, slide: 400 }),
  got: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.1, delay: i * 0.08 })),
  piece: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.12, delay: i * 0.12 })),
  quest: () => [784, 1046].forEach((f, i) => tone(f, 0.15, { type: 'triangle', vol: 0.1, delay: i * 0.1 })),
  buzz: () => tone(180, 0.4, { type: 'sawtooth', vol: 0.04, slide: 40 }),
  web: () => noise(0.2, { vol: 0.06, freq: 3000, type: 'highpass' }),
  stomp: () => { noise(0.5, { vol: 0.3, freq: 200 }); tone(60, 0.4, { type: 'sine', vol: 0.2 }) },
  boss: () => [196, 233, 196, 175].forEach((f, i) => tone(f, 0.3, { type: 'sawtooth', vol: 0.07, delay: i * 0.22 })),
  win: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, delay: i * 0.12 })),
  talk: () => tone(600 + Math.random() * 300, 0.05, { type: 'square', vol: 0.03 }),
  mount: () => [440, 660].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.08, delay: i * 0.07 })),
  tunnel: () => tone(200, 0.6, { type: 'sine', vol: 0.12, slide: -120 }),
  grow: () => tone(100, 3.5, { type: 'sawtooth', vol: 0.08, slide: 900 }),
  zap: () => { tone(2000, 0.4, { type: 'square', vol: 0.06, slide: -1700 }); noise(0.4, { vol: 0.1, freq: 3000, type: 'highpass' }) },
}
