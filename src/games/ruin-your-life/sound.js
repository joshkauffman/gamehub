// ── Ruin Your Life: city sounds (all made on the fly, no files) ──
let ctx = null, master = null, muted = false, noiseBuf = null, engine = null, music = null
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
function noise(d = 0.2, vol = 0.2, freq = 1200, delay = 0, sweep = 0) {
  const c = audio(); if (!c) return
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 }
  const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d + 0.05)
}
export const sfx = {
  click: () => tone(660, 0.06, 'square', 0.06),
  step: () => noise(0.05, 0.05, 500),
  jump: () => tone(300, 0.15, 'square', 0.07, 300),
  land: () => noise(0.1, 0.12, 300),
  punch: () => { noise(0.08, 0.25, 900); tone(140, 0.08, 'square', 0.1, -60) },
  bonk: () => { tone(520, 0.12, 'square', 0.12, -300); tone(900, 0.1, 'triangle', 0.08, 0, 0.05) },
  whoosh: () => noise(0.18, 0.12, 1800, 0, -1200),
  goo: () => tone(200, 0.18, 'sawtooth', 0.08, 400),
  splat: () => { noise(0.12, 0.18, 600); tone(120, 0.15, 'sine', 0.12, -40) },
  slip: () => { tone(800, 0.3, 'sine', 0.1, -600) },
  coin: () => { tone(988, 0.08, 'square', 0.08); tone(1318, 0.18, 'square', 0.08, 0, 0.08) },
  buy: () => { tone(660, 0.08, 'square', 0.08); tone(880, 0.08, 'square', 0.08, 0, 0.08); tone(1320, 0.2, 'square', 0.08, 0, 0.16) },
  nope: () => tone(160, 0.2, 'square', 0.1, -40),
  door: () => { noise(0.15, 0.12, 400); tone(220, 0.1, 'triangle', 0.08, 0, 0.1) },
  horn: () => { tone(392, 0.35, 'square', 0.1); tone(494, 0.35, 'square', 0.08) },
  crash: () => { noise(0.45, 0.35, 500, 0, -350); tone(80, 0.3, 'square', 0.15, -40) },
  siren: () => { tone(880, 0.25, 'square', 0.06, -300); tone(580, 0.25, 'square', 0.06, 300, 0.25) },
  ghost: () => { tone(440, 1.4, 'sine', 0.14, -300); tone(660, 1.4, 'sine', 0.08, -400, 0.2) },
  alive: () => { tone(330, 0.12, 'triangle', 0.12); tone(494, 0.12, 'triangle', 0.12, 0, 0.1); tone(660, 0.3, 'triangle', 0.12, 0, 0.2) },
  talk: () => { for (let k = 0; k < 4; k++) tone(200 + Math.random() * 200, 0.05, 'square', 0.04, 0, k * 0.06) },
  happy: () => { tone(660, 0.1, 'triangle', 0.1); tone(880, 0.2, 'triangle', 0.1, 0, 0.1) },
  mad: () => { tone(220, 0.15, 'sawtooth', 0.1); tone(180, 0.2, 'sawtooth', 0.1, 0, 0.12) },
  bark: () => { tone(400, 0.08, 'square', 0.1, -150); tone(380, 0.1, 'square', 0.1, -150, 0.15) },
  star: () => { tone(1200, 0.08, 'square', 0.06); tone(1500, 0.12, 'square', 0.06, 0, 0.07) },
  job: () => { [523, 659, 784, 1046].forEach((f, k) => tone(f, 0.15, 'square', 0.08, 0, k * 0.09)) },
  ruin: () => { [392, 370, 349, 330].forEach((f, k) => tone(f, 0.2, 'sawtooth', 0.07, 0, k * 0.15)) },
  thunder: () => noise(1.6, 0.3, 150, 0, -80),
}
// the car engine: a hum that rises with speed
export function engineOn(on) {
  const c = audio(); if (!c) return
  if (on && !engine) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 50; g.gain.value = 0.03; o.connect(g).connect(master); o.start(); engine = { o, g } }
  if (!on && engine) { engine.g.gain.setTargetAtTime(0, c.currentTime, 0.05); const e = engine; setTimeout(() => e.o.stop(), 300); engine = null }
}
export function engineSpeed(v) { if (engine && ctx) engine.o.frequency.setTargetAtTime(45 + Math.abs(v) * 5, ctx.currentTime, 0.08) }
// music: chill at night, a beat when you're being chased, a jingle in the ice cream truck
let beatT = 0, step = 0
export function musicTick(dt, mode) {
  if (!ctx || muted || !mode) return
  beatT -= dt
  if (beatT > 0) return
  const fast = mode === 'chase'
  beatT = fast ? 0.18 : mode === 'icecream' ? 0.22 : 0.45
  step++
  if (mode === 'icecream') { const tune = [784, 659, 784, 880, 784, 659, 523, 587]; tone(tune[step % 8], 0.18, 'triangle', 0.06); return }
  const bass = fast ? [110, 110, 131, 98] : [110, 98, 87, 98]
  if (step % 2 === 0) tone(bass[(step >> 1) % 4], fast ? 0.15 : 0.4, fast ? 'square' : 'triangle', fast ? 0.07 : 0.05)
  if (fast) { if (step % 2 === 1) noise(0.04, 0.08, 6000); if (step % 4 === 0) noise(0.1, 0.12, 200) }
  else if (step % 8 === 3) tone([440, 523, 587, 659][Math.floor(Math.random() * 4)], 0.6, 'sine', 0.03)
}
