// ── GameHub Tycoon: shop sounds (made on the fly, no files) ──
let ctx = null, master = null, muted = false, noiseBuf = null
export function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination) } catch { return null } }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export const setMuted = (m) => { muted = m; if (master) master.gain.value = m ? 0 : 0.5 }
function tone(f, d = 0.15, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  const c = audio(); if (!c) return
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.05)
}
function noise(d = 0.2, vol = 0.2, freq = 1200, delay = 0) {
  const c = audio(); if (!c) return
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 }
  const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d + 0.05)
}
export const sfx = {
  click: () => tone(880, 0.05, 'square', 0.04),
  step: () => noise(0.05, 0.03, 400),
  pick: () => { noise(0.1, 0.12, 500); tone(300, 0.08, 'triangle', 0.06, 80) },
  place: () => { noise(0.05, 0.08, 1500); tone(720, 0.05, 'triangle', 0.04) },
  drop: () => noise(0.15, 0.2, 260),
  scan: () => tone(1760, 0.09, 'square', 0.06),
  cash: () => { tone(1320, 0.08, 'triangle', 0.1); tone(1760, 0.25, 'triangle', 0.1, 0, 0.08); noise(0.2, 0.08, 4000, 0.02) },
  card: () => { tone(1200, 0.07, 'sine', 0.08); tone(1600, 0.12, 'sine', 0.08, 0, 0.09) },
  bell: () => { tone(1568, 0.6, 'sine', 0.08); tone(2093, 0.5, 'sine', 0.05, 0, 0.12) },
  horn: () => { tone(330, 0.3, 'sawtooth', 0.05); tone(415, 0.3, 'sawtooth', 0.04) },
  mad: () => tone(220, 0.25, 'sawtooth', 0.05, -80),
  happy: () => { tone(660, 0.1, 'triangle', 0.06); tone(880, 0.14, 'triangle', 0.06, 0, 0.1) },
  level: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.25, 'triangle', 0.09, 0, k * 0.11)),
  buy: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, 0, 0.08) },
  no: () => tone(160, 0.18, 'square', 0.05),
}
