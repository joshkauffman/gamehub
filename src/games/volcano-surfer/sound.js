// Tiny synthesized sound effects for Volcano Surfer (no audio files).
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
  jump: () => tone(300, 0.12, { type: 'triangle', vol: 0.07, slide: 300 }),
  trick: () => [659, 880, 1046].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.06, delay: i * 0.06 })),
  wipeout: () => { noise(0.4, { vol: 0.2, freq: 500 }); tone(200, 0.4, { type: 'sawtooth', vol: 0.07, slide: -150 }) },
  hurt: () => { noise(0.2, { vol: 0.18, freq: 900 }); tone(240, 0.2, { type: 'square', vol: 0.07, slide: -120 }) },
  gem: () => tone(1300 + Math.random() * 300, 0.07, { type: 'sine', vol: 0.07, slide: 500 }),
  pickup: () => [784, 1046, 1318].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.08, delay: i * 0.06 })),
  rockLand: () => { noise(0.35, { vol: 0.2, freq: 300 }); tone(80, 0.3, { type: 'sine', vol: 0.15 }) },
  snake: () => tone(200, 0.4, { type: 'sawtooth', vol: 0.05, slide: 300 }),
  squish: () => { noise(0.12, { vol: 0.15, freq: 1200 }); tone(500, 0.1, { type: 'square', vol: 0.06, slide: -300 }) },
  breach: () => { noise(0.8, { vol: 0.2, freq: 400 }); tone(70, 0.8, { type: 'sawtooth', vol: 0.08, slide: 40 }) },
  caught: () => [400, 300, 200, 120].forEach((f, i) => tone(f, 0.25, { type: 'sawtooth', vol: 0.09, delay: i * 0.15 })),
  gulp: () => { tone(150, 0.6, { type: 'sine', vol: 0.15, slide: -100 }); noise(0.5, { vol: 0.15, freq: 300, delay: 0.3 }) },
  burp: () => { tone(90, 0.6, { type: 'sawtooth', vol: 0.12, slide: -30 }); noise(0.4, { vol: 0.1, freq: 250 }) },
  rescue: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.1, delay: i * 0.07 })),
  go: () => [523, 523, 1046].forEach((f, i) => tone(f, i === 2 ? 0.5 : 0.15, { type: 'square', vol: 0.08, delay: i * 0.3 })),
  count: () => tone(523, 0.15, { type: 'square', vol: 0.07 }),
  finish: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.12, delay: i * 0.11 })),
  bossHit: () => { noise(0.3, { vol: 0.25, freq: 600 }); [300, 200].forEach((f, i) => tone(f, 0.2, { type: 'square', vol: 0.1, delay: i * 0.12 })) },
  bossAttack: () => tone(180, 0.5, { type: 'sawtooth', vol: 0.07, slide: -80 }),
  bump: () => noise(0.1, { vol: 0.12, freq: 700 }),
  stomp: () => tone(500, 0.2, { type: 'square', vol: 0.07, slide: -400 }),
  boost: () => noise(0.3, { vol: 0.06, freq: 2000 }),
}
