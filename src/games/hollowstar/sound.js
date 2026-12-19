// ── Hollowstar: synthesized sounds + a different creepy song for every island ──
let ctx = null, master = null, musicBus = null, muted = false, noiseBuf = null
export function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination)
      musicBus = ctx.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master)
    } catch { return null }
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export const setMuted = (m) => { muted = m; if (master) master.gain.value = m ? 0 : 0.5 }
export const isMuted = () => muted

function tone(f, d = 0.15, type = 'sine', vol = 0.2, slide = 0, delay = 0, bus) {
  const c = audio(); if (!c) return
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(bus || master); o.start(t); o.stop(t + d + 0.05)
}
// a soft swelling note (for pads)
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

export const sfx = {
  click: () => tone(700, 0.05, 'square', 0.04),
  swing: () => noise(0.14, 0.16, 1500, 1, 0, -1000),
  stab: () => { noise(0.08, 0.14, 2500, 2, 0, -1500); tone(500, 0.05, 'square', 0.04) },
  bolt: () => { tone(260, 0.07, 'triangle', 0.1, 500); noise(0.1, 0.1, 3200, 2) },
  magic: () => { tone(660, 0.25, 'sine', 0.1, 600); tone(990, 0.2, 'triangle', 0.05, 400, 0.04) },
  ghostOrb: () => { tone(440, 0.35, 'sine', 0.1, -200); tone(445, 0.35, 'sine', 0.08, -210) },
  hit: (crit) => { tone(crit ? 330 : 190, 0.08, 'square', 0.08, -100); noise(0.06, 0.1, 900, 1); if (crit) tone(880, 0.12, 'square', 0.06, -400, 0.03) },
  immune: () => { tone(1200, 0.15, 'sine', 0.05, 300); tone(1800, 0.2, 'sine', 0.03, 200, 0.05) },
  hurt: () => { tone(160, 0.25, 'sawtooth', 0.14, -80); noise(0.12, 0.14, 600, 1) },
  die: () => { tone(300, 0.4, 'sawtooth', 0.08, -220); noise(0.3, 0.1, 900, 1, 0, -600) },
  bones: () => { for (let i = 0; i < 6; i++) noise(0.04, 0.15, 2000 + Math.random() * 2000, 4, i * 0.05) },
  rebuild: () => { for (let i = 0; i < 8; i++) noise(0.04, 0.12, 1500 + i * 200, 4, i * 0.07) },
  coin: () => { tone(1319, 0.06, 'square', 0.05); tone(1760, 0.12, 'square', 0.05, 0, 0.06) },
  pickup: () => [880, 1320].forEach((f, i) => tone(f, 0.1, 'triangle', 0.07, 0, i * 0.05)),
  chest: () => { noise(0.3, 0.12, 400, 1, 0, 300); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, 0, 0.2 + i * 0.07)) },
  level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'square', 0.07, 0, i * 0.1)),
  quest: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, 0, i * 0.09)),
  seal: () => { [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.6, 'triangle', 0.09, 0, i * 0.12)); noise(1.5, 0.08, 3000, 0.5, 0.2, -2000) },
  lantern: (on) => { noise(0.12, 0.1, on ? 2500 : 900, 2); tone(on ? 600 : 300, 0.08, 'sine', 0.05) },
  ignite: () => { noise(0.6, 0.18, 600, 0.7, 0, 1800); tone(200, 0.5, 'sine', 0.06, 200) },
  blowout: () => noise(0.8, 0.2, 1500, 0.7, 0, -1300),
  flash: () => { noise(0.6, 0.3, 4000, 0.5, 0, -3000); tone(1500, 0.5, 'sine', 0.1, -1000) },
  freeze: () => { for (let i = 0; i < 5; i++) tone(2000 + i * 300, 0.25, 'sine', 0.04, -500, i * 0.04) },
  blink: () => { tone(400, 0.2, 'sine', 0.1, 1400); noise(0.2, 0.08, 3000, 2) },
  vanish: () => { tone(1200, 0.5, 'sine', 0.07, -1000); noise(0.4, 0.06, 2000, 1, 0, -1500) },
  mark: () => [300, 450, 600].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.05, 0, i * 0.06)),
  heal: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.14, 'sine', 0.08, 0, i * 0.06)),
  drink: () => { for (let i = 0; i < 3; i++) tone(300 + i * 50, 0.08, 'sine', 0.07, 200, i * 0.12) },
  craft: () => { noise(0.4, 0.1, 500, 1, 0, 600); [784, 988].forEach((f, i) => tone(f, 0.15, 'triangle', 0.08, 0, 0.3 + i * 0.08)) },
  step: () => noise(0.05, 0.04, 300 + Math.random() * 200, 2),
  jump: () => tone(250, 0.1, 'sine', 0.05, 150),
  land: () => noise(0.08, 0.08, 250, 1),
  whoosh: () => noise(0.5, 0.08, 800, 0.8, 0, 600),
  woof: () => { tone(320, 0.09, 'sawtooth', 0.1, -120); tone(300, 0.1, 'sawtooth', 0.1, -120, 0.16) },
  hiss: () => noise(0.5, 0.14, 4500, 1.5),
  howl: () => { tone(380, 1.4, 'sine', 0.07, 200); tone(384, 1.4, 'triangle', 0.04, 210) },
  groan: () => { tone(110, 0.9, 'sawtooth', 0.06, -30); tone(116, 0.9, 'sawtooth', 0.04, -20) },
  shriek: () => { tone(1200, 0.5, 'sawtooth', 0.08, 800); noise(0.5, 0.12, 3000, 1, 0, 1500) },
  giggle: () => [1400, 1600, 1400, 1700].forEach((f, i) => tone(f, 0.08, 'sine', 0.05, 0, i * 0.1)),
  scare: () => { noise(0.9, 0.45, 2500, 0.4, 0, -1500); tone(90, 0.9, 'sawtooth', 0.3, -40); tone(1100, 0.6, 'square', 0.12, 900) },
  stomp: () => { noise(0.6, 0.4, 150, 0.8, 0, -80); tone(50, 0.6, 'sine', 0.35, -20) },
  roar: () => { tone(80, 1.2, 'sawtooth', 0.18, -30); noise(1.1, 0.16, 300, 0.8, 0, -150) },
  eye: () => { tone(200, 0.5, 'sine', 0.08, 300); noise(0.3, 0.06, 900, 2) },
  creak: () => { const f = 120 + Math.random() * 80; tone(f, 0.7, 'sawtooth', 0.025, 60); tone(f * 1.5, 0.6, 'sawtooth', 0.015, 40, 0.1) },
  whisper: () => { for (let i = 0; i < 4; i++) noise(0.25 + Math.random() * 0.3, 0.05, 2500 + Math.random() * 2500, 3, i * 0.3) },
  heartbeat: () => { tone(55, 0.15, 'sine', 0.3); tone(50, 0.15, 'sine', 0.25, 0, 0.22) },
  bell: () => { tone(392, 2.5, 'sine', 0.08); tone(784, 1.8, 'sine', 0.03); tone(1176, 1.2, 'sine', 0.02) },
  wisp: () => tone(700, 0.25, 'sine', 0.06, -300),
  discover: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.7, 'sine', 0.07, 0, i * 0.18)),
  secret: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.08)),
  block: () => { tone(900, 0.12, 'square', 0.08, -300); noise(0.1, 0.15, 3000, 3) },
  charge: () => { noise(0.4, 0.2, 400, 1, 0, 800); tone(120, 0.4, 'sawtooth', 0.1, 80) },
  flame: () => noise(0.12, 0.06, 900 + Math.random() * 600, 0.8),
  grapple: () => { tone(1200, 0.15, 'square', 0.05, -600); noise(0.3, 0.08, 2500, 2, 0.05, -1500) },
  trap: () => { tone(500, 0.06, 'square', 0.1); tone(250, 0.12, 'square', 0.1, -100, 0.05) },
  snap: () => { noise(0.08, 0.3, 2000, 2); tone(160, 0.2, 'square', 0.1, -60) },
  holy: () => [880, 1109, 1319, 1760].forEach((f, i) => tone(f, 0.5, 'sine', 0.06, 0, i * 0.05)),
  transform: () => { tone(200, 1.2, 'sawtooth', 0.1, 300); tone(380, 1.4, 'sine', 0.07, 200, 0.3) },
  chomp: () => { noise(0.08, 0.3, 700, 2); noise(0.08, 0.3, 700, 2, 0.12); tone(90, 0.2, 'square', 0.12, -30) },
  explode: () => { noise(0.6, 0.35, 400, 0.7, 0, -300); tone(80, 0.4, 'sine', 0.25, -40) },
  splash: () => { noise(0.8, 0.3, 1500, 0.6, 0, -1000); noise(1.2, 0.15, 5000, 1, 0.2, -3000) },
  steam: () => noise(1.5, 0.2, 5000, 0.8, 0, -2000),
  crack: () => { noise(0.15, 0.3, 1200, 2); noise(0.2, 0.25, 600, 2, 0.1) },
  paint: () => { noise(0.2, 0.15, 800, 2, 0, -400); tone(300, 0.15, 'sine', 0.06, -150) },
  ring: (i) => { const f = [392, 494, 587, 698][i] || 440; tone(f, 2, 'sine', 0.12); tone(f * 2.76, 1, 'sine', 0.03); tone(f * 5.4, 0.5, 'sine', 0.015) },
  wrong: () => { tone(150, 0.5, 'square', 0.1, -40); tone(155, 0.5, 'square', 0.1, -40) },
  door: () => { noise(0.8, 0.2, 300, 1, 0, 200); tone(80, 0.7, 'sawtooth', 0.06, 30) },
  swap: () => { tone(500, 0.2, 'triangle', 0.08, 500); tone(1000, 0.2, 'triangle', 0.08, -500, 0.15) },
  place: () => { noise(0.1, 0.12, 500, 1); tone(600, 0.1, 'triangle', 0.06) },
  dreamOrb: () => { tone(300, 0.6, 'sine', 0.08, 600); tone(303, 0.6, 'sine', 0.06, 590) },
  eyeBurn: () => noise(0.15, 0.05, 3000, 3),
  eyePop: () => { noise(0.3, 0.3, 1500, 1, 0, -1200); tone(600, 0.4, 'square', 0.08, -500) },
  wake: () => { tone(60, 3, 'sawtooth', 0.2, 40); tone(90, 3, 'sawtooth', 0.12, 30); noise(2.5, 0.2, 200, 0.6, 0, 400) },
  lightsOut: () => { tone(400, 1.2, 'sine', 0.12, -350); noise(1, 0.15, 800, 1, 0, -700) },
  blinkTp: () => { tone(900, 0.15, 'sine', 0.06, -700); noise(0.15, 0.08, 4000, 3) },
  starHit: () => [1319, 1568, 1976].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, 0, i * 0.04)),
  ending: () => [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 1.6, 'sine', 0.06, 0, i * 0.22)),
}

// ── music: a little generator per place ──
// Each song is a function called every "beat"; it schedules a few notes.
const N = (m) => 440 * Math.pow(2, (m - 69) / 12) // midi → Hz
const SONGS = {
  // home: a gentle, slightly sad music box
  home: { bpm: 76, beat(i) {
    const prog = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], ch = prog[Math.floor(i / 8) % 4]
    tone(N(ch[i % 3] + 12), 0.9, 'triangle', 0.05, 0, 0, musicBus)
    if (i % 8 === 0) pad(N(ch[0] - 12), 4, 0.05)
    if (i % 4 === 2 && Math.random() < 0.5) tone(N(ch[(i + 1) % 3] + 24), 0.5, 'sine', 0.025, 0, 0.1, musicBus)
  } },
  // void: dreamy space chords + sparkles
  void: { bpm: 60, beat(i) {
    const chords = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]], ch = chords[Math.floor(i / 8) % 4]
    if (i % 8 === 0) ch.forEach((m, k) => pad(N(m), 8.5, 0.035, 'sine', k * 0.08, k * 6 - 9))
    if (Math.random() < 0.45) tone(N(ch[Math.floor(Math.random() * 4)] + 24), 1.4, 'sine', 0.02, 0, Math.random() * 0.5, musicBus)
  } },
  // town: a broken, detuned music box over a low drone
  town: { bpm: 70, beat(i) {
    const mel = [64, 63, 64, 59, 62, 60, 57, null, 52, 57, 60, 64, 63, null, 59, null], m = mel[i % 16]
    if (m) { const off = Math.random() < 0.2 ? 0.6 : 0; tone(N(m + 12) * (1 + off / 100), 0.8, 'triangle', 0.045, 0, 0, musicBus) }
    if (i % 16 === 0) { pad(N(33), 9, 0.07, 'sawtooth'); pad(N(40), 9, 0.03, 'sine') }
    if (i % 16 === 12 && Math.random() < 0.5) sfx.bell()
  } },
  // forest: low drone, wind and owl hoots
  forest: { bpm: 54, beat(i) {
    if (i % 8 === 0) { pad(N(38), 9, 0.07, 'sawtooth', 0, -5); pad(N(45), 9, 0.03, 'sine', 0, 7) }
    if (i % 4 === 0) noise(4, 0.03, 500 + Math.random() * 400, 0.6, 0, 200, musicBus)
    if (Math.random() < 0.08) { tone(N(64), 0.35, 'sine', 0.04, -30, 0, musicBus); tone(N(62), 0.5, 'sine', 0.04, -30, 0.45, musicBus) }
    if (i % 16 === 6) tone(N(74), 1.5, 'sine', 0.02, 0, 0, musicBus)
  } },
  // boss: pulsing bass + a tense ostinato
  boss: { bpm: 132, beat(i) {
    const b = [38, 38, 41, 38, 38, 44, 43, 41][Math.floor(i / 4) % 8]
    if (i % 2 === 0) tone(N(b - 12), 0.18, 'sawtooth', 0.09, 0, 0, musicBus)
    tone(N([62, 65, 62, 68][i % 4] + (Math.floor(i / 16) % 2 ? 1 : 0)), 0.12, 'square', 0.025, 0, 0, musicBus)
    if (i % 8 === 0) noise(0.15, 0.08, 150, 1, 0, 0, musicBus)
  } },
  // castle: a slow, sad organ
  castle: { bpm: 58, beat(i) {
    const ch = [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]][Math.floor(i / 8) % 4]
    if (i % 8 === 0) ch.forEach((m, k) => { pad(N(m), 8.5, 0.035, 'square', k * 0.02); pad(N(m) * 1.002, 8.5, 0.02, 'sawtooth') })
    if (i % 2 === 1 && Math.random() < 0.5) tone(N(ch[Math.floor(Math.random() * 4)] + 12), 0.9, 'triangle', 0.03, 0, 0, musicBus)
  } },
  // caves: deep drums, bubbling lava
  caves: { bpm: 96, beat(i) {
    if (i % 4 === 0) tone(55, 0.5, 'sine', 0.2, -25, 0, musicBus)
    if (i % 8 === 6) tone(65, 0.3, 'sine', 0.12, -25, 0, musicBus)
    if (i % 16 === 0) pad(N(31), 10, 0.06, 'sawtooth')
    if (Math.random() < 0.15) noise(0.15, 0.05, 200 + Math.random() * 300, 3, 0, 300, musicBus)
  } },
  // vault: dripping water and far-off bells
  vault: { bpm: 50, beat(i) {
    if (i % 8 === 0) pad(N(34), 10, 0.06, 'sawtooth', 0, -8)
    if (Math.random() < 0.3) tone(2000 + Math.random() * 1500, 0.08, 'sine', 0.03, -800, 0, musicBus)
    if (i % 16 === 8) { tone(N(55), 3, 'sine', 0.04, 0, 0, musicBus); tone(N(55) * 2.76, 1.5, 'sine', 0.01, 0, 0, musicBus) }
  } },
  // the Dreaming Deep: a music box that's slightly out of tune, played backwards-ish
  deep: { bpm: 66, beat(i) {
    const mel = [76, 74, 71, 74, 72, 69, 67, 69, 71, 72, 74, 76, 79, 76, 74, null], m = mel[i % 16]
    if (m) pad(N(m) * (1 + Math.sin(i * 0.7) * 0.006), 1.3, 0.04, 'sine')
    if (i % 8 === 0) { pad(N(40), 9, 0.05, 'sine', 0, -10); pad(N(47), 9, 0.03, 'sine', 0, 10) }
    if (Math.random() < 0.2) tone(N(88 + Math.floor(Math.random() * 6)), 1.2, 'sine', 0.012, -40, 0, musicBus)
  } },
  // the final fight
  finale: { bpm: 140, beat(i) {
    const b = [40, 40, 43, 40, 45, 44, 43, 41][Math.floor(i / 4) % 8]
    if (i % 2 === 0) tone(N(b - 12), 0.2, 'sawtooth', 0.09, 0, 0, musicBus)
    tone(N([64, 67, 71, 67, 72, 71, 67, 64][i % 8] + (Math.floor(i / 32) % 2) * 2), 0.14, 'square', 0.022, 0, 0, musicBus)
    if (i % 16 === 0) pad(N(52), 7, 0.04, 'sawtooth')
    if (i % 4 === 0) noise(0.12, 0.07, 150, 1, 0, 0, musicBus)
  } },
  // locked islands: just a cold hum
  locked: { bpm: 40, beat(i) { if (i % 8 === 0) { pad(N(36), 12, 0.06, 'sawtooth'); pad(N(37), 12, 0.04, 'sawtooth') } } },
  // secret islands: a warm, magical little tune
  secret: { bpm: 84, beat(i) {
    const mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74], m = mel[i % 16]
    tone(N(m), 0.5, 'sine', 0.04, 0, 0, musicBus)
    if (i % 4 === 0) pad(N([48, 53, 55, 48][Math.floor(i / 4) % 4]), 3, 0.05)
  } },
}
let song = null, songName = null, beatI = 0, timer = null
export function setMusic(name) {
  if (name === songName) return
  songName = name; song = SONGS[name] || null; beatI = 0
  if (timer) { clearInterval(timer); timer = null }
  if (!song) return
  const c = audio(); if (!c) return
  if (musicBus) { musicBus.gain.cancelScheduledValues(c.currentTime); musicBus.gain.setValueAtTime(0.0001, c.currentTime); musicBus.gain.linearRampToValueAtTime(0.55, c.currentTime + 2) }
  const step = () => { if (!song || muted) { beatI++; return } try { song.beat(beatI++) } catch { /* ignore */ } }
  step(); timer = setInterval(step, 60000 / song.bpm)
}
export function stopMusic() { if (timer) clearInterval(timer); timer = null; song = null; songName = null }
