// Tiny synthesized sound effects for Gravity Goo (no audio files).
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
  jump: () => tone(300, 0.12, { type: 'sine', vol: 0.08, slide: 300 }),
  boing: () => tone(200, 0.25, { type: 'sine', vol: 0.1, slide: 500 }),
  eat: () => tone(500 + Math.random() * 200, 0.06, { type: 'square', vol: 0.05, slide: 200 }),
  grow: () => [300, 400, 500, 650].forEach((f, i) => tone(f, 0.1, { type: 'sine', vol: 0.1, delay: i * 0.06 })),
  shrink: () => [500, 380, 260].forEach((f, i) => tone(f, 0.1, { type: 'sine', vol: 0.1, delay: i * 0.07 })),
  power: () => [523, 784, 1046].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.1, delay: i * 0.07 })),
  pop: () => { noise(0.3, { vol: 0.2, freq: 900 }); tone(400, 0.3, { type: 'sine', vol: 0.12, slide: -350 }) },
  squish: () => { noise(0.1, { vol: 0.15, freq: 600 }); tone(180, 0.1, { type: 'square', vol: 0.06 }) },
  jar: () => [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.1, delay: i * 0.08 })),
  split: () => { tone(600, 0.15, { type: 'sine', vol: 0.08, slide: -300 }); tone(400, 0.15, { type: 'sine', vol: 0.08, slide: 300, delay: 0.05 }) },
  merge: () => tone(300, 0.2, { type: 'sine', vol: 0.1, slide: 300 }),
  flip: () => tone(800, 0.25, { type: 'triangle', vol: 0.08, slide: -600 }),
  sling: () => tone(150, 0.25, { type: 'sawtooth', vol: 0.06, slide: 700 }),
  fire: () => noise(0.35, { vol: 0.12, freq: 1200 }),
  break: () => noise(0.2, { vol: 0.15, freq: 500 }),
  door: () => tone(220, 0.4, { type: 'square', vol: 0.06, slide: 220 }),
  shoot: () => tone(400, 0.08, { type: 'square', vol: 0.05, slide: -200 }),
  boom: () => { noise(0.5, { vol: 0.3, freq: 250 }); tone(80, 0.4, { type: 'sine', vol: 0.2 }) },
  bossHit: () => [300, 200].forEach((f, i) => tone(f, 0.15, { type: 'square', vol: 0.1, delay: i * 0.1 })),
  tell: () => tone(880, 0.15, { type: 'square', vol: 0.05 }),
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.12, delay: i * 0.11 })),
  chomp: () => { noise(0.2, { vol: 0.25, freq: 500 }); tone(120, 0.2, { type: 'square', vol: 0.1 }) },
  nope: () => tone(150, 0.12, { type: 'square', vol: 0.05 }),
}
