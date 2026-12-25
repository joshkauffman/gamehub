// Tiny synthesized sound effects for Dream Machine (no audio files).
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
  place: () => tone(520, 0.08, { type: 'triangle', vol: 0.08, slide: 200 }),
  erase: () => tone(300, 0.1, { type: 'square', vol: 0.05, slide: -150 }),
  tick: () => tone(900, 0.03, { type: 'square', vol: 0.04 }),
  go: () => [392, 523, 659].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.08, delay: i * 0.07 })),
  boom: () => { noise(0.7, { vol: 0.35, freq: 220 }); tone(60, 0.6, { type: 'sine', vol: 0.25, slide: -30 }) },
  pop: () => { noise(0.08, { vol: 0.2, freq: 2500, type: 'highpass' }); tone(900, 0.05, { type: 'square', vol: 0.05 }) },
  ring: () => [1318, 1568, 1318, 1568].forEach((f, i) => tone(f, 0.35, { type: 'sine', vol: 0.1, delay: i * 0.12 })),
  boing: () => tone(180, 0.35, { type: 'sine', vol: 0.12, slide: 500 }),
  sneeze: () => { tone(700, 0.15, { type: 'sawtooth', vol: 0.05, slide: 300 }); noise(0.35, { vol: 0.2, freq: 3000, type: 'highpass', delay: 0.25 }) },
  launch: () => noise(1.6, { vol: 0.15, freq: 800 }),
  firework: () => { tone(400, 0.5, { type: 'sine', vol: 0.06, slide: 1200 }); noise(0.6, { vol: 0.25, freq: 1500, delay: 0.5 }) },
  portal: () => tone(300, 0.4, { type: 'sine', vol: 0.1, slide: 900 }),
  ding: () => tone(1800, 0.4, { type: 'sine', vol: 0.1 }),
  squeak: () => tone(1400, 0.12, { type: 'square', vol: 0.06, slide: 600 }),
  gravity: () => tone(600, 0.6, { type: 'triangle', vol: 0.08, slide: -450 }),
  bonk: () => { tone(220, 0.15, { type: 'square', vol: 0.1, slide: -120 }); [1500, 1800].forEach((f, i) => tone(f, 0.1, { type: 'sine', vol: 0.05, delay: 0.15 + i * 0.1 })) },
  win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.12, delay: i * 0.11 })),
}
