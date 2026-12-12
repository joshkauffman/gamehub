// ── Bob vs. the Health Food — sounds (Web Audio, no files) ────────────
let ctx = null, master = null, muted = false, music = null

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7 }
export const isMuted = () => muted

function tone(freq, dur, { type = 'square', vol = 0.12, slide = 0, delay = 0 } = {}) {
  if (!ctx) return
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02)
}
let nb = null
function noise(dur, { vol = 0.2, freq = 1200, delay = 0, q = 1 } = {}) {
  if (!ctx) return
  if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const t = ctx.currentTime + delay
  const s = ctx.createBufferSource(); s.buffer = nb
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02)
}

export const sfx = {
  jump: () => tone(300, 0.15, { type: 'triangle', slide: 300, vol: 0.14 }),
  spring: () => { tone(120, 0.5, { type: 'triangle', slide: 900, vol: 0.18 }); tone(240, 0.4, { type: 'square', slide: 600, vol: 0.05, delay: 0.05 }) },
  land: () => noise(0.12, { vol: 0.15, freq: 300 }),
  squish: () => tone(200, 0.1, { type: 'sine', slide: -80, vol: 0.1 }),
  candy: () => { tone(1046, 0.06, { vol: 0.07 }); tone(1568, 0.1, { vol: 0.06, delay: 0.05 }) },
  bigCandy: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, { vol: 0.08, delay: i * 0.07 })),
  gobble: () => { noise(0.25, { vol: 0.2, freq: 500 }); tone(400, 0.25, { type: 'sine', slide: -300, vol: 0.15 }) },
  miss: () => noise(0.25, { vol: 0.12, freq: 900 }),
  spit: () => { noise(0.08, { vol: 0.2, freq: 1500 }); tone(200, 0.12, { type: 'square', slide: 400, vol: 0.08 }) },
  swallow: () => tone(300, 0.3, { type: 'sine', slide: -220, vol: 0.18 }),
  gross: () => { tone(160, 0.5, { type: 'sawtooth', slide: -60, vol: 0.08 }); tone(150, 0.5, { type: 'sawtooth', slide: -40, vol: 0.06, delay: 0.02 }) },
  burp: () => { tone(90, 0.7, { type: 'sawtooth', slide: -30, vol: 0.2 }); noise(0.6, { vol: 0.15, freq: 200 }) },
  hit: () => { noise(0.1, { vol: 0.25, freq: 800 }); tone(220, 0.1, { slide: -100, vol: 0.1 }) },
  poof: () => { noise(0.3, { vol: 0.2, freq: 1200 }); tone(600, 0.2, { type: 'triangle', slide: 600, vol: 0.08 }) },
  hurt: () => { tone(330, 0.3, { type: 'sawtooth', slide: -200, vol: 0.12 }) },
  bonk: () => { tone(110, 0.15, { type: 'square', slide: -40, vol: 0.15 }); noise(0.15, { vol: 0.2, freq: 400 }) },
  boom: () => { noise(0.6, { vol: 0.35, freq: 150 }); tone(70, 0.5, { type: 'sawtooth', slide: -30, vol: 0.15 }) },
  smash: () => { noise(0.9, { vol: 0.4, freq: 2500, q: 0.5 }); [880, 660, 1100, 520].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.08, delay: i * 0.06 })) },
  splash: () => noise(0.5, { vol: 0.3, freq: 700 }),
  throw: () => noise(0.15, { vol: 0.1, freq: 1800 }),
  coin: () => { tone(988, 0.06, { vol: 0.08 }); tone(1319, 0.14, { vol: 0.08, delay: 0.06 }) },
  build: () => [0, 0.15, 0.3, 0.45].forEach((d) => { noise(0.08, { vol: 0.25, freq: 900, delay: d }); tone(180, 0.06, { vol: 0.08, delay: d }) }),
  fanfare: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, { vol: 0.1, delay: i * 0.12 })),
  power: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.12, delay: i * 0.08 })),
  talk: () => tone(500 + Math.random() * 200, 0.05, { type: 'square', vol: 0.04 }),
  beep: () => tone(440, 0.18, { vol: 0.15 }),
  go: () => { tone(880, 0.4, { vol: 0.15 }); tone(1320, 0.4, { vol: 0.08 }) },
  ring: () => tone(1200, 0.12, { type: 'triangle', slide: 400, vol: 0.1 }),
  boing: () => { tone(180, 0.35, { type: 'sine', slide: 700, vol: 0.2 }); tone(360, 0.3, { type: 'triangle', slide: 500, vol: 0.06, delay: 0.03 }) },
  zap: () => { noise(0.35, { vol: 0.3, freq: 3000, q: 0.7 }); tone(1200, 0.25, { type: 'sawtooth', slide: -900, vol: 0.08 }); tone(1800, 0.2, { type: 'square', slide: -1200, vol: 0.04, delay: 0.04 }) },
  whoosh: () => noise(0.9, { vol: 0.25, freq: 600, q: 0.4 }),
  glide: () => tone(500, 0.4, { type: 'sine', slide: -150, vol: 0.06 }),
  shield: () => { tone(900, 0.15, { type: 'triangle', vol: 0.1 }); tone(1350, 0.2, { type: 'triangle', vol: 0.06, delay: 0.05 }) },
  fire: () => { noise(0.45, { vol: 0.3, freq: 900, q: 0.5 }); tone(140, 0.4, { type: 'sawtooth', slide: -60, vol: 0.06 }) },
  wobble: () => tone(220, 0.35, { type: 'sine', slide: 180, vol: 0.12 }),
  rumble: () => { noise(1.4, { vol: 0.35, freq: 90 }); tone(45, 1.2, { type: 'sawtooth', vol: 0.12 }) },
  laser: () => tone(1400, 0.12, { type: 'square', slide: -900, vol: 0.05 }),
  crash: () => { noise(0.6, { vol: 0.35, freq: 500 }); tone(120, 0.3, { type: 'square', slide: -60, vol: 0.12 }) },
  form: () => [300, 450, 600, 900].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.1, delay: i * 0.05 })),
  freeze: () => { tone(1800, 0.25, { type: 'triangle', slide: -1200, vol: 0.08 }); noise(0.3, { vol: 0.15, freq: 4000, q: 0.6 }) },
  shatter: () => { noise(0.45, { vol: 0.35, freq: 3500, q: 0.4 }); [1600, 2200, 1300].forEach((f, i) => tone(f, 0.08, { type: 'triangle', vol: 0.06, delay: i * 0.04 })) },
  snow: () => noise(0.18, { vol: 0.2, freq: 1400 }),
  pop: () => [900, 1300, 700, 1600, 1100].forEach((f, i) => tone(f, 0.05, { type: 'square', vol: 0.07, delay: i * 0.035 })),
  geyser: () => { noise(0.8, { vol: 0.35, freq: 300, q: 0.4 }); tone(120, 0.6, { type: 'sawtooth', slide: 400, vol: 0.08 }) },
  sizzle: () => noise(0.4, { vol: 0.25, freq: 5000, q: 0.5 }),
  sob: () => [520, 480, 440, 400].forEach((f, i) => tone(f, 0.2, { type: 'triangle', slide: -60, vol: 0.08, delay: i * 0.18 })),
  bossRoar: () => { tone(80, 1, { type: 'sawtooth', slide: 40, vol: 0.2 }); noise(1, { vol: 0.2, freq: 250 }) },
  stomp: () => { noise(0.5, { vol: 0.4, freq: 120 }); tone(55, 0.5, { type: 'sine', vol: 0.3 }) },
}

// a bouncy little background tune that changes by area
const SONGS = {
  swamp: { bpm: 104, notes: [55, 0, 59, 0, 62, 60, 59, 0, 55, 0, 57, 0, 59, 57, 55, 0], bass: [43, 43, 47, 47, 45, 45, 43, 43], wave: 'triangle' },
  candy: { bpm: 126, notes: [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74], bass: [48, 48, 53, 53, 55, 55, 48, 48], wave: 'square' },
  sky: { bpm: 112, notes: [76, 0, 79, 81, 83, 0, 81, 79, 76, 0, 74, 76, 79, 0, 0, 0], bass: [52, 52, 57, 57, 55, 55, 50, 50], wave: 'triangle' },
  cave: { bpm: 96, notes: [57, 0, 60, 0, 64, 0, 62, 60, 57, 0, 55, 0, 57, 0, 0, 0], bass: [45, 45, 41, 41, 43, 43, 40, 40], wave: 'triangle' },
  ice: { bpm: 100, notes: [76, 79, 83, 0, 81, 79, 76, 0, 74, 76, 79, 0, 76, 0, 0, 0], bass: [52, 52, 47, 47, 45, 45, 48, 48], wave: 'sine' },
  lava: { bpm: 118, notes: [52, 0, 55, 58, 0, 55, 52, 0, 50, 0, 52, 55, 57, 55, 52, 0], bass: [40, 40, 43, 43, 38, 38, 40, 40], wave: 'square' },
  boss: { bpm: 150, notes: [57, 57, 60, 57, 63, 62, 60, 57, 57, 57, 60, 57, 64, 63, 62, 60], bass: [45, 45, 45, 45, 48, 48, 44, 44], wave: 'sawtooth' },
}
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12)
export function playMusic(name) {
  if (!ctx || music?.name === name) return
  stopMusic()
  const song = SONGS[name]
  if (!song) return
  let step = 0
  const beat = 60 / song.bpm / 2
  const id = setInterval(() => {
    if (!ctx || muted) { step++; return }
    const n = song.notes[step % song.notes.length]
    if (n) tone(midi(n), beat * 0.9, { type: song.wave, vol: 0.035 })
    if (step % 2 === 0) tone(midi(song.bass[(step / 2) % song.bass.length]), beat * 1.8, { type: 'triangle', vol: 0.05 })
    step++
  }, beat * 1000)
  music = { name, id }
}
export function stopMusic() { if (music) { clearInterval(music.id); music = null } }
