// ── Nitro Ball: sounds (all made on the fly) ──
let ctx = null, master = null, muted = false, noiseBuf = null, engine = null, boostN = null
export function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination) } catch { return null } }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export const setMuted = (m) => { muted = m; if (master) master.gain.value = m ? 0 : 0.5 }
export const isMuted = () => muted
function tone(f, d = 0.15, type = 'square', vol = 0.12, slide = 0, delay = 0) {
  const c = audio(); if (!c) return
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.05)
}
function buf() { if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 } return noiseBuf }
function noise(d = 0.2, vol = 0.2, freq = 1200, delay = 0, sweep = 0) {
  const c = audio(); if (!c) return
  const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = buf(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d + 0.05)
}
export const sfx = {
  click: () => tone(700, 0.05, 'square', 0.06),
  hit: (p) => { const k = Math.min(1, p / 30); noise(0.12 + k * 0.1, 0.15 + k * 0.3, 300 + k * 500); tone(90 + k * 60, 0.15, 'sine', 0.2 + k * 0.2, -40) },
  bounce: (p) => { const k = Math.min(1, p / 25); if (k > 0.1) noise(0.08, 0.05 + k * 0.12, 200) },
  jump: () => noise(0.12, 0.12, 700, 0, 600),
  flip: () => noise(0.2, 0.12, 1400, 0, -900),
  pad: (big) => { tone(big ? 660 : 990, 0.08, 'triangle', 0.06); if (big) tone(990, 0.12, 'triangle', 0.06, 0, 0.06) },
  beep: (hi) => tone(hi ? 880 : 440, hi ? 0.5 : 0.18, 'square', 0.1),
  goal: () => { [392, 523, 659, 784].forEach((f, k) => tone(f, 0.5, 'sawtooth', 0.08, 0, k * 0.12)); noise(2.4, 0.25, 900, 0.1, -500); noise(1.8, 0.2, 2400, 0.3) },
  demo: () => { noise(0.6, 0.4, 400, 0, -300); tone(70, 0.5, 'square', 0.18, -30) },
  horn: () => { tone(220, 1.2, 'sawtooth', 0.12); tone(277, 1.2, 'sawtooth', 0.1) },
}
// your engine and your boost
export function engineTick(speed, boosting) {
  const c = audio(); if (!c || muted) return
  if (!engine) { const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 7; g.gain.value = 0.025; o.connect(g); o2.connect(g); g.connect(master); o.start(); o2.start(); engine = { o, o2, g } }
  const f = 48 + Math.abs(speed) * 4.2
  engine.o.frequency.setTargetAtTime(f, c.currentTime, 0.06); engine.o2.frequency.setTargetAtTime(f * 0.5, c.currentTime, 0.06)
  if (!boostN) { const s = c.createBufferSource(); s.buffer = buf(); s.loop = true; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1800; const g = c.createGain(); g.gain.value = 0; s.connect(f2).connect(g).connect(master); s.start(); boostN = { s, g } }
  boostN.g.gain.setTargetAtTime(boosting ? 0.09 : 0, c.currentTime, 0.05)
}
export function stopEngine() { if (engine) { engine.o.stop(); engine.o2.stop(); engine = null } if (boostN) { boostN.s.stop(); boostN = null } }
