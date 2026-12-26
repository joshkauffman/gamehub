// ── Night of the Living Zombie Cats: sounds and music ─────────────────
let ctx = null, master = null, musicBus = null, muted = false, noiseBuf = null, musicVol = 0.5
export function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination)
      musicBus = ctx.createGain(); musicBus.gain.value = musicVol; musicBus.connect(master)
    } catch { return null }
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export const setMuted = (m) => { muted = m; if (master) master.gain.value = m ? 0 : 0.55 }
export const isMuted = () => muted
function tone(f, d = 0.15, type = 'sine', vol = 0.2, slide = 0, delay = 0, bus) {
  const c = audio(); if (!c) return
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(bus || master); o.start(t); o.stop(t + d + 0.05)
}
function pad(f, d, vol, type = 'sine', delay = 0, detune = 0) {
  const c = audio(); if (!c) return
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.value = f; o.detune.value = detune
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + d * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(musicBus); o.start(t); o.stop(t + d + 0.05)
}
function noise(d = 0.2, vol = 0.2, freq = 1200, q = 1, delay = 0, sweep = 0, bus) {
  const c = audio(); if (!c) return
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 }
  const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + d); f.Q.value = q
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(bus || master); s.start(t); s.stop(t + d + 0.05)
}
// a sound from somewhere in the world: quieter when far away
export function far(fn, dist, max = 30) { const v = Math.max(0, 1 - dist / max); if (v > 0.05) fn(v) }

const N = (m) => 440 * Math.pow(2, (m - 69) / 12)
export const sfx = {
  click: () => tone(700, 0.05, 'square', 0.06),
  step: (v = 1) => noise(0.05, 0.05 * v, 500, 2),
  jump: () => tone(380, 0.15, 'triangle', 0.1, 300),
  land: () => noise(0.08, 0.1, 300, 1),
  climb: () => noise(0.06, 0.07, 1800, 3),
  meow: (v = 1, p = 1) => { tone(700 * p, 0.35, 'triangle', 0.08 * v, 300 * p); tone(900 * p, 0.25, 'sine', 0.05 * v, -350 * p, 0.12) },
  zombieMeow: (v = 1, p = 1) => { tone(260 * p, 0.7, 'sawtooth', 0.06 * v, 120); tone(195 * p, 0.6, 'square', 0.03 * v, -60, 0.15); noise(0.5, 0.05 * v, 600, 2) },
  hiss: (v = 1) => noise(0.5, 0.18 * v, 4000, 0.6, 0, -1500),
  purr: () => { for (let i = 0; i < 6; i++) tone(55 + (i % 2) * 6, 0.12, 'sawtooth', 0.05, 0, i * 0.12) },
  scratch: () => { noise(0.12, 0.3, 3500, 2, 0, -2000); noise(0.12, 0.25, 3000, 2, 0.1, -1800); tone(160, 0.2, 'square', 0.08, -80) },
  hatThrow: () => noise(0.3, 0.1, 1500, 2, 0, 1500),
  hatWhoosh: () => noise(0.12, 0.08, 2500, 3),
  bonk: () => { tone(300, 0.12, 'square', 0.12, -200); noise(0.06, 0.12, 900, 2) },
  snap: () => { noise(0.05, 0.35, 2500, 1); tone(220, 0.12, 'square', 0.1, -120) },
  boing: () => tone(160, 0.5, 'triangle', 0.15, 600),
  squeak: () => { tone(1400, 0.12, 'square', 0.07, 600); tone(1200, 0.1, 'square', 0.06, 500, 0.14) },
  poof: () => { noise(0.4, 0.25, 900, 0.7, 0, 1500); [880, 1100, 1320].forEach((f, i) => tone(f, 0.15, 'sine', 0.05, 0, 0.1 + i * 0.06)) },
  cure: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, 0, i * 0.07)); noise(0.6, 0.06, 6000, 1, 0.1) },
  pickup: () => { tone(880, 0.07, 'square', 0.07); tone(1320, 0.1, 'square', 0.07, 0, 0.06) },
  craft: () => { noise(0.08, 0.2, 1200, 2); noise(0.08, 0.2, 900, 2, 0.12); tone(660, 0.2, 'triangle', 0.1, 0, 0.25); tone(990, 0.3, 'triangle', 0.1, 0, 0.35) },
  place: () => { noise(0.1, 0.15, 500, 1); tone(330, 0.08, 'square', 0.06) },
  hurt: () => { tone(200, 0.3, 'sawtooth', 0.15, -120); noise(0.2, 0.2, 2500, 1) },
  pull: () => { noise(0.4, 0.1, 600, 1, 0, 1800); tone(500, 0.3, 'sine', 0.08, 700, 0.2) },
  trumpet: () => { tone(233, 0.8, 'sawtooth', 0.14, -40); tone(117, 0.8, 'square', 0.06, -20) },
  splat: () => { noise(0.25, 0.3, 700, 0.6, 0, -400); tone(120, 0.2, 'sine', 0.1, -60) },
  roll: () => { for (let i = 0; i < 8; i++) noise(0.1, 0.06, 200, 2, i * 0.1) },
  bell: () => { tone(1800, 0.4, 'sine', 0.1); tone(2400, 0.3, 'sine', 0.05, 0, 0.02); tone(1800, 0.4, 'sine', 0.1, 0, 0.2) },
  ollie: () => { noise(0.05, 0.2, 2000, 2); tone(300, 0.1, 'square', 0.05, 200) },
  skate: (v = 1) => noise(0.12, 0.04 * v, 400, 0.8),
  spit: () => { noise(0.15, 0.2, 800, 1, 0, -400); tone(180, 0.15, 'sine', 0.08, -80) },
  bark: (v = 1) => { for (let i = 0; i < 3; i++) { tone(140 - i * 15, 0.22, 'sawtooth', 0.12 * v, -60, i * 0.25); noise(0.15, 0.12 * v, 700, 1, i * 0.25) } },
  owl: (v = 1) => { tone(400, 0.4, 'sine', 0.05 * v, -40); tone(380, 0.6, 'sine', 0.05 * v, -50, 0.5) },
  rooster: () => { tone(600, 0.15, 'sawtooth', 0.08, 200); tone(800, 0.5, 'sawtooth', 0.08, -300, 0.18) },
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.22, 'square', 0.08, 0, i * 0.12)),
  faint: () => { tone(500, 1.2, 'triangle', 0.12, -400) },
  joke: () => { tone(300, 0.06, 'square', 0.04); tone(420, 0.06, 'square', 0.04, 0, 0.07) },
  rimshot: () => { noise(0.06, 0.2, 3000, 1); noise(0.08, 0.15, 300, 1, 0.12); noise(0.5, 0.12, 7000, 0.5, 0.22) },
  thunder: (v = 1) => { noise(1.8, 0.35 * v, 140, 0.5, 0, -60); noise(0.4, 0.25 * v, 900, 0.6, 0, -600); noise(1.2, 0.2 * v, 80, 0.8, 0.3) },
  rain: () => { for (let i = 0; i < 6; i++) noise(0.05, 0.025, 5000 + Math.random() * 3000, 2, Math.random() * 0.5) },
  laugh: (v = 1, p = 1) => { for (let i = 0; i < 4; i++) tone((260 - i * 18) * p, 0.16, 'sawtooth', 0.09 * v, 60, i * 0.19) },
  zap: () => { tone(1600, 0.18, 'square', 0.06, -1200); noise(0.15, 0.1, 5000, 3) },
  grapple: () => { noise(0.35, 0.12, 2200, 2, 0, 1800); tone(900, 0.1, 'square', 0.05, 0, 0.3) },
  smoke: () => noise(0.35, 0.18, 1800, 0.6, 0, -1200),
  slurp: () => { noise(0.3, 0.15, 400, 2, 0, 300); tone(140, 0.25, 'sine', 0.08, 60) },
  glitch: () => { for (let i = 0; i < 5; i++) tone(200 + Math.random() * 1600, 0.04, 'square', 0.05, 0, i * 0.05) },
  woof: (v = 1) => { tone(420, 0.12, 'sawtooth', 0.08 * v, -150); noise(0.08, 0.08 * v, 1200, 1) },
}

// day: a bouncy, spooky-cute tune. night: tense. chase: frantic.
const SONGS = {
  day: { bpm: 112, beat(i) {
    const mel = [67, null, 70, 72, 74, null, 72, 70, 67, null, 65, 67, 70, null, null, null], m = mel[i % 16]
    if (m) tone(N(m), 0.2, 'triangle', 0.04, 0, 0, musicBus)
    if (i % 4 === 0) tone(N(43), 0.25, 'sine', 0.08, 0, 0, musicBus)
    if (i % 4 === 2) tone(N(50), 0.2, 'sine', 0.06, 0, 0, musicBus)
    if (i % 2 === 1) noise(0.03, 0.025, 6000, 2, 0, 0, musicBus)
  } },
  night: { bpm: 76, beat(i) {
    if (i % 8 === 0) pad(N(38), 6, 0.06, 'sawtooth', 0, -8)
    const mel = [62, null, 65, null, 63, null, 62, null, 58, null, 61, null, 60, null, null, null], m = mel[i % 16]
    if (m) tone(N(m + 12), 0.5, 'sine', 0.03, 0, 0, musicBus)
    if (i % 4 === 0) tone(N(26), 0.4, 'triangle', 0.08, 0, 0, musicBus)
  } },
  chase: { bpm: 160, beat(i) {
    tone(N(i % 2 ? 38 : 50), 0.12, 'square', 0.05, 0, 0, musicBus)
    const mel = [74, 73, 74, 70, 74, 73, 74, 77], m = mel[i % 8]
    if (i % 2 === 0) tone(N(m), 0.14, 'sawtooth', 0.025, 0, 0, musicBus)
    if (i % 4 === 0) noise(0.05, 0.08, 200, 1, 0, 0, musicBus)
  } },
}
let song = null, songName = null, beatI = 0, timer = null
export function setMusic(name) {
  if (name === songName) return
  songName = name; song = SONGS[name] || null; beatI = 0
  if (timer) { clearInterval(timer); timer = null }
  if (!song) return
  const c = audio(); if (!c) return
  if (musicBus) { musicBus.gain.cancelScheduledValues(c.currentTime); musicBus.gain.setValueAtTime(0.0001, c.currentTime); musicBus.gain.linearRampToValueAtTime(musicVol, c.currentTime + 1.2) }
  const step = () => { if (!song || muted) { beatI++; return } try { song.beat(beatI++) } catch { /* ignore */ } }
  step(); timer = setInterval(step, 60000 / song.bpm)
}
export function stopMusic() { if (timer) clearInterval(timer); timer = null; song = null; songName = null }
