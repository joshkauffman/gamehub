// Tiny synthesized sound effects for Hide & Seek Monsters (no audio files).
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
  bonk: () => { tone(900, 0.06, { type: 'square', vol: 0.06 }); tone(500, 0.12, { type: 'sine', vol: 0.1, slide: -300, delay: 0.03 }) },
  boing: () => tone(250, 0.3, { type: 'sine', vol: 0.1, slide: 500 }),
  found: () => [784, 659, 523, 392].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.07, delay: i * 0.08 })),
  freed: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.1, delay: i * 0.07 })),
  disguise: () => { noise(0.2, { vol: 0.1, freq: 2000 }); tone(1200, 0.15, { type: 'sine', vol: 0.06, slide: -700 }) },
  hide: () => noise(0.25, { vol: 0.1, freq: 600 }),
  invis: () => tone(1500, 0.4, { type: 'sine', vol: 0.06, slide: -1200 }),
  decoy: () => tone(600, 0.15, { type: 'triangle', vol: 0.08, slide: 300 }),
  decoyPop: () => { noise(0.15, { vol: 0.15, freq: 1500 }); tone(300, 0.2, { type: 'square', vol: 0.06, slide: -200 }) },
  taunt: () => [660, 880, 660, 990].forEach((f, i) => tone(f, 0.09, { type: 'square', vol: 0.06, delay: i * 0.08 })),
  squeak: () => tone(2000, 0.08, { type: 'sine', vol: 0.06, slide: 800 }),
  empty: () => tone(180, 0.15, { type: 'triangle', vol: 0.08 }),
  openSpot: () => noise(0.2, { vol: 0.12, freq: 500 }),
  seek: () => [523, 523, 784].forEach((f, i) => tone(f, 0.2, { type: 'square', vol: 0.08, delay: i * 0.25 })),
  chaos: () => [200, 180, 160, 140].forEach((f, i) => tone(f, 0.3, { type: 'sawtooth', vol: 0.07, delay: i * 0.2 })),
  stunned: () => { noise(0.3, { vol: 0.15, freq: 3000, type: 'highpass' }); tone(900, 0.3, { type: 'sine', vol: 0.06, slide: -500 }) },
  boo: () => tone(140, 0.9, { type: 'sawtooth', vol: 0.1, slide: -60 }),
  charge: () => { noise(0.5, { vol: 0.2, freq: 300 }); tone(90, 0.5, { type: 'sawtooth', vol: 0.1 }) },
  smash: () => noise(0.3, { vol: 0.2, freq: 700 }),
  teleport: () => tone(300, 0.5, { type: 'sine', vol: 0.08, slide: 1200 }),
  soldierShout: () => tone(700, 0.12, { type: 'square', vol: 0.06 }),
  sniff: () => [400, 500, 600].forEach((f, i) => noise(0.08, { vol: 0.06, freq: f * 4, delay: i * 0.1 })),
  power: () => tone(800, 0.2, { type: 'triangle', vol: 0.07, slide: 400 }),
  over: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.1, delay: i * 0.12 })),
  beep: (k) => tone(600 + k * 900, 0.05, { type: 'sine', vol: 0.04 + k * 0.05 }),
}
