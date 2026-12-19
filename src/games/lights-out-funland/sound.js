// ── Lights Out at Funland: creepy carnival sounds, a song for every area ──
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

// a breath from one side: pan -1 = left, 1 = right
function breathAt(pan, vol, fast) {
  const c = audio(); if (!c) return
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 }
  for (const [delay, d, f] of [[0, fast ? 0.35 : 0.6, 700], [fast ? 0.42 : 0.75, fast ? 0.3 : 0.55, 500]]) {
    const t = c.currentTime + delay, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : null
    s.buffer = noiseBuf; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 0.9
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22 * vol, t + d * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + d)
    s.connect(fl).connect(g); if (pn) { pn.pan.value = pan; g.connect(pn).connect(master) } else g.connect(master)
    s.start(t); s.stop(t + d + 0.05)
  }
}
export const sfx = {
  breath: (pan, vol, fast) => breathAt(pan, vol, fast),
  grind: (v = 1) => { noise(0.6, 0.12 * v, 180, 2, 0, -60); tone(55, 0.5, 'sawtooth', 0.04 * v, 10) },
  deepGroan: () => { tone(70, 1.6, 'sawtooth', 0.1, -25); tone(105, 1.4, 'sine', 0.06, -30, 0.2) },
  glassSmash: () => { noise(0.5, 0.4, 4500, 0.8, 0, -2000); for (let i = 0; i < 6; i++) tone(2500 + Math.random() * 2000, 0.15, 'sine', 0.04, -800, i * 0.04) },
  bubbles: (v = 1) => { for (let i = 0; i < 4; i++) tone(400 + Math.random() * 500, 0.08, 'sine', 0.03 * v, 300, i * 0.09) },
  listenerShriek: () => { noise(0.7, 0.25, 3000, 2, 0, -2200); tone(900, 0.6, 'sawtooth', 0.06, -600) },
  mirrorCrack: () => { noise(0.08, 0.3, 5000, 3); noise(0.3, 0.2, 3000, 1, 0.05, -1500); [2600, 2100, 3100].forEach((f, i) => tone(f, 0.25, 'sine', 0.04, -300, i * 0.04)) },
  clack: (v = 1) => noise(0.04, 0.12 * v, 1800, 5),
  coasterScream: () => { tone(500, 0.9, 'sawtooth', 0.07, 500); noise(0.8, 0.12, 2500, 1, 0, 1000) },
  popup: () => { noise(0.15, 0.35, 900, 1); tone(140, 0.4, 'square', 0.12, -60); [1200, 900, 1500].forEach((f, i) => tone(f, 0.12, 'square', 0.06, 0, 0.05 + i * 0.08)) },
  click: () => tone(700, 0.05, 'square', 0.04),
  glow: (up) => tone(up ? 700 : 500, 0.12, 'sine', 0.06, up ? 400 : -250),
  flash: () => { noise(0.5, 0.3, 5000, 0.5, 0, -4000); tone(2000, 0.4, 'sine', 0.1, -1500) },
  noEnergy: () => tone(200, 0.2, 'square', 0.05, -80),
  flutter: () => noise(0.08, 0.05, 2500 + Math.random() * 1500, 4),
  tired: () => { tone(500, 0.3, 'triangle', 0.05, -250) },
  land: () => noise(0.05, 0.04, 800, 2),
  hum: () => { tone(120, 1.1, 'sawtooth', 0.04, 0); tone(240, 1.1, 'sine', 0.03, 30) },
  lampOn: () => { noise(0.15, 0.15, 3000, 2); tone(880, 0.25, 'triangle', 0.08); tone(1320, 0.4, 'sine', 0.05, 0, 0.1) },
  areaLit: () => [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.08, 0, i * 0.09)),
  jar: () => { noise(0.1, 0.2, 3500, 3); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.25, 'sine', 0.06, 0, 0.1 + i * 0.07)) },
  ticket: () => { tone(1568, 0.06, 'square', 0.04); tone(2093, 0.1, 'square', 0.04, 0, 0.06) },
  clue: () => [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, 0, i * 0.12)),
  hide: () => { noise(0.2, 0.12, 500, 1); tone(300, 0.15, 'sine', 0.04, -100) },
  buy: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.15, 'triangle', 0.07, 0, i * 0.06)),
  heartbeat: (fast) => { tone(55, 0.14, 'sine', fast ? 0.35 : 0.25); tone(50, 0.14, 'sine', fast ? 0.3 : 0.2, 0, 0.2) },
  whisper: () => { for (let i = 0; i < 4; i++) noise(0.25 + Math.random() * 0.3, 0.05, 2500 + Math.random() * 2500, 3, i * 0.3) },
  creak: () => { const f = 100 + Math.random() * 90; tone(f, 0.8, 'sawtooth', 0.025, 60); tone(f * 1.5, 0.6, 'sawtooth', 0.015, 40, 0.1) },
  giggle: (v = 1) => [1400, 1650, 1400, 1800].forEach((f, i) => tone(f, 0.09, 'sine', 0.05 * v, 0, i * 0.11)),
  musicStop: () => { tone(400, 1.2, 'triangle', 0.08, -350); tone(300, 1.2, 'triangle', 0.06, -260) },
  // the hunters
  thud: (v = 1) => { tone(60, 0.25, 'sine', 0.22 * v, -20); noise(0.12, 0.1 * v, 200, 1) },
  grinnyHum: (v = 1) => [392, 392, 440, 392, 523, 494].forEach((f, i) => tone(f * 0.5, 0.35, 'triangle', 0.05 * v, 0, i * 0.38)),
  grinnyLaugh: () => { for (let i = 0; i < 5; i++) tone(180 - i * 8, 0.18, 'sawtooth', 0.09, -40, i * 0.2) },
  neigh: (v = 1) => { tone(700, 0.7, 'sawtooth', 0.07 * v, -300); tone(900, 0.4, 'sawtooth', 0.05 * v, 250, 0.1) },
  hooves: (v = 1) => { noise(0.05, 0.12 * v, 500, 3); noise(0.05, 0.12 * v, 450, 3, 0.09) },
  cane: (v = 1) => { noise(0.04, 0.2 * v, 3200, 6); tone(2400, 0.05, 'square', 0.03 * v) },
  ringVoice: () => { [220, 247, 220, 196, 262].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.06, 15, i * 0.17)) },
  spotlight: () => { tone(90, 1.4, 'sawtooth', 0.05, 30); noise(0.3, 0.08, 1500, 2) },
  spotted: () => { tone(880, 0.15, 'square', 0.08); tone(1175, 0.3, 'square', 0.08, 0, 0.15) },
  stunned: () => { tone(300, 0.6, 'sawtooth', 0.1, -150); noise(0.4, 0.1, 600, 1, 0, -300) },
  scream: () => { noise(1.1, 0.5, 2000, 0.4, 0, -1200); tone(120, 1, 'sawtooth', 0.35, -60); tone(1300, 0.7, 'square', 0.15, 700) },
  whoosh: () => noise(0.5, 0.1, 700, 0.8, 0, 700),
  gate: () => { noise(0.9, 0.2, 300, 1, 0, 200); tone(90, 0.8, 'sawtooth', 0.07, 30) },
}

// ── music: a broken calliope for each area ──
const N = (m) => 440 * Math.pow(2, (m - 69) / 12)
const wob = () => 1 + (Math.random() - 0.5) * 0.012 // out of tune
const SONGS = {
  plaza: { bpm: 60, beat(i) {
    if (i % 8 === 0) pad(N(36), 9, 0.04, 'sine', 0, -6)
    if (i % 16 === 4) { const m = [72, 76, 79, 76][Math.floor(i / 16) % 4]; tone(N(m) * wob(), 1.4, 'triangle', 0.025, -6, 0, musicBus) }
    if (Math.random() < 0.15) noise(3, 0.02, 400, 0.5, 0, 200, musicBus)
  } },
  // a sad, slowed-down carnival tune
  midway: { bpm: 92, beat(i) {
    const mel = [67, 72, 76, 79, 76, 72, 74, 71, 67, 71, 74, 77, 76, 74, 72, null], m = mel[i % 16]
    if (m) tone(N(m) * wob(), 0.38, 'square', 0.022, 0, 0, musicBus)
    if (i % 4 === 0) tone(N(48) * wob(), 0.3, 'triangle', 0.05, 0, 0, musicBus)
    if (i % 4 === 2) { tone(N(60) * wob(), 0.2, 'triangle', 0.03, 0, 0, musicBus); tone(N(64) * wob(), 0.2, 'triangle', 0.03, 0, 0, musicBus) }
  } },
  // a waltz: 3 beats, slowly winding down
  carousel: { bpm: 120, beat(i) {
    const bar = Math.floor(i / 3), ch = [[48, 64, 67], [43, 62, 65], [45, 64, 69], [41, 60, 65]][bar % 4]
    if (i % 3 === 0) tone(N(ch[0]) * wob(), 0.4, 'triangle', 0.06, 0, 0, musicBus)
    else { tone(N(ch[1]) * wob(), 0.2, 'triangle', 0.03, 0, 0, musicBus); tone(N(ch[2]) * wob(), 0.2, 'triangle', 0.03, 0, 0, musicBus) }
    const mel = [76, 79, 84, 83, 79, 76, 74, 77, 81, 79, 76, 72], m = mel[i % 12]
    if (i % 2 === 0) tone(N(m) * wob(), 0.5, 'sine', 0.035, 0, 0, musicBus)
  } },
  // the circus march, played too slow, with a drum roll
  bigtop: { bpm: 100, beat(i) {
    const mel = [72, 71, 72, 74, 76, 74, 72, 67, 69, 71, 72, 74, 72, 71, 69, 67], m = mel[i % 16]
    tone(N(m - 12) * wob(), 0.35, 'sawtooth', 0.02, 0, 0, musicBus)
    if (i % 2 === 0) tone(N(i % 4 ? 43 : 36), 0.3, 'triangle', 0.06, 0, 0, musicBus)
    if (i % 16 === 15) for (let k = 0; k < 8; k++) noise(0.05, 0.05, 900, 2, k * 0.05, 0, musicBus)
  } },
  // being chased
  chase: { bpm: 168, beat(i) {
    tone(N([40, 40, 43, 40, 46, 45, 43, 41][Math.floor(i / 2) % 8] - 12), 0.14, 'sawtooth', 0.1, 0, 0, musicBus)
    tone(N([76, 75, 76, 72][i % 4] + (Math.floor(i / 16) % 2)), 0.1, 'square', 0.03, 0, 0, musicBus)
    if (i % 4 === 0) noise(0.1, 0.12, 160, 1, 0, 0, musicBus)
  } },
  silence: { bpm: 30, beat() {} },
  // storybook land: a music-box lullaby that keeps slowing down
  storybook: { bpm: 72, beat(i) {
    const mel = [76, 79, 84, 79, 76, 72, 74, 76, 74, 71, 67, 71, 74, 72, null, null], m = mel[i % 16]
    if (m) tone(N(m) * (1 - (i % 32) * 0.0008), 0.6, 'triangle', 0.035, 0, 0, musicBus)
    if (i % 8 === 0) pad(N(48), 5, 0.03, 'sine')
  } },
  // the aquarium: deep water, bubbles, a whale-like moan
  aquarium: { bpm: 46, beat(i) {
    if (i % 8 === 0) pad(N(31), 10, 0.06, 'sine', 0, -10)
    if (Math.random() < 0.35) tone(500 + Math.random() * 600, 0.08, 'sine', 0.02, 300, 0, musicBus)
    if (i % 16 === 10) tone(N(50), 3, 'sine', 0.03, -60, 0, musicBus)
  } },
  // backstage: the mascot show jingle, slowed down and out of tune
  mascots: { bpm: 84, beat(i) {
    const mel = [72, 72, 76, 79, 81, 79, 76, null, 77, 77, 74, 71, 72, null, null, null], m = mel[i % 16]
    if (m) tone(N(m - 12) * (1 + Math.sin(i) * 0.015), 0.35, 'sawtooth', 0.02, 0, 0, musicBus)
    if (i % 4 === 0) tone(N(36), 0.3, 'triangle', 0.05, 0, 0, musicBus)
  } },
  // the funhouse: a wonky, cheerful organ that is NOT okay
  funhouse: { bpm: 132, beat(i) {
    const mel = [72, 74, 76, 72, 79, null, 77, 76, 74, 71, 67, null, 69, 71, 72, null], m = mel[i % 16]
    if (m) tone(N(m) * (1 + Math.sin(i * 1.3) * 0.02), 0.18, 'square', 0.022, 0, 0, musicBus)
    if (i % 2 === 0) tone(N(i % 4 ? 43 : 36) * wob(), 0.15, 'triangle', 0.05, 0, 0, musicBus)
    if (i % 16 === 14) tone(N(84), 0.4, 'sine', 0.03, -400, 0, musicBus)
  } },
  // the dark ride: almost silence. A drone, a far-off bell, a drip
  darkride: { bpm: 40, beat(i) {
    if (i % 8 === 0) pad(N(30), 12, 0.05, 'sawtooth', 0, -12)
    if (i % 12 === 6) tone(N(67) * wob(), 2.5, 'sine', 0.02, -6, 0, musicBus)
    if (Math.random() < 0.25) tone(2400 + Math.random() * 800, 0.06, 'sine', 0.025, -1200, 0, musicBus)
  } },
  // the coaster: the clank of the lift chain and a frantic tune
  coaster: { bpm: 150, beat(i) {
    noise(0.03, 0.05, 1500, 5, 0, 0, musicBus)
    const mel = [64, 67, 71, 72, 71, 67, 64, 62, 60, 64, 67, 69, 67, 64, 62, 59], m = mel[i % 16]
    if (i % 2 === 0) tone(N(m) * wob(), 0.2, 'triangle', 0.03, 0, 0, musicBus)
    if (i % 4 === 0) tone(N(40), 0.25, 'sawtooth', 0.05, 0, 0, musicBus)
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
