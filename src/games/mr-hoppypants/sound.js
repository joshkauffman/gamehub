// Tiny synthesized sound effects (no audio files).
let ctx = null
let muted = false
export function setMuted(m) { muted = m }
export function isMuted() { return muted }
function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch { return null }
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
function tone(freq, dur, { type = 'square', vol = 0.12, slide = 0, delay = 0 } = {}) {
  const a = ac()
  if (!a || muted) return
  const t = a.currentTime + delay
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}
function noise(dur, { vol = 0.2, freq = 800, delay = 0 } = {}) {
  const a = ac()
  if (!a || muted) return
  const t = a.currentTime + delay
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  const src = a.createBufferSource()
  src.buffer = buf
  const f = a.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = freq
  const g = a.createGain()
  g.gain.value = vol
  src.connect(f).connect(g).connect(a.destination)
  src.start(t)
}
export const sfx = {
  clang: () => { tone(880, 0.18, { type: 'triangle', vol: 0.14 }); tone(1320, 0.12, { type: 'sine', vol: 0.06 }) },
  whoosh: () => noise(0.12, { vol: 0.08, freq: 1800 }),
  hit: () => { tone(220, 0.1, { vol: 0.1, slide: -120 }); noise(0.08, { vol: 0.1, freq: 2000 }) },
  freeze: () => tone(1600, 0.25, { type: 'sine', vol: 0.06, slide: 800 }),
  pickup: () => { tone(660, 0.07, { type: 'sine', vol: 0.08 }); tone(990, 0.09, { type: 'sine', vol: 0.08, delay: 0.06 }) },
  hurt: () => tone(300, 0.25, { type: 'sawtooth', vol: 0.09, slide: -200 }),
  jump: () => tone(400, 0.12, { type: 'sine', vol: 0.06, slide: 300 }),
  jet: () => noise(0.25, { vol: 0.1, freq: 600 }),
  shoot: () => tone(700, 0.08, { type: 'square', vol: 0.05, slide: -400 }),
  zap: () => tone(1200, 0.08, { type: 'sawtooth', vol: 0.03, slide: -800 }),
  boom: () => { noise(0.5, { vol: 0.3, freq: 400 }); tone(90, 0.4, { type: 'sine', vol: 0.2, slide: -50 }) },
  mine: () => { tone(500, 0.06, { type: 'triangle', vol: 0.1 }); noise(0.06, { vol: 0.08, freq: 3000 }) },
  craft: () => { [0, 0.22, 0.44].forEach((d, i) => { tone(700 + i * 120, 0.2, { type: 'triangle', vol: 0.15, delay: d }); noise(0.05, { vol: 0.1, freq: 4000, delay: d }) }); tone(1046, 0.5, { type: 'sine', vol: 0.08, delay: 0.7 }) },
  roar: () => { noise(1.0, { vol: 0.3, freq: 300 }); tone(80, 1.0, { type: 'sawtooth', vol: 0.12, slide: 40 }) },
  stomp: () => { noise(0.4, { vol: 0.35, freq: 250 }); tone(60, 0.35, { type: 'sine', vol: 0.25 }) },
  spike: () => tone(1400, 0.15, { type: 'triangle', vol: 0.05, slide: -900 }),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.12, delay: i * 0.14 })),
}
