// ── Pixel Beasts — chiptune sounds (Web Audio, no files) ───────────────
let ctx = null, master = null, muted = false
let engine = null, music = null

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain(); master.gain.value = 0.7
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7 }
export const isMuted = () => muted

function tone(freq, dur, { type = 'square', vol = 0.15, slide = 0, delay = 0 } = {}) {
  if (!ctx) return
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02)
}
let nb = null
function noise(dur, { vol = 0.2, freq = 1200, delay = 0 } = {}) {
  if (!ctx) return
  if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const t = ctx.currentTime + delay
  const s = ctx.createBufferSource(); s.buffer = nb
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02)
}

export const sfx = {
  beep: () => tone(440, 0.18, { vol: 0.2 }),
  go: () => { tone(880, 0.4, { vol: 0.22 }); tone(1320, 0.4, { vol: 0.12 }) },
  item: () => { [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.08, { vol: 0.1, delay: i * 0.05 })) },
  use: () => tone(300, 0.25, { type: 'sawtooth', slide: 600, vol: 0.12 }),
  boost: () => tone(200, 0.4, { type: 'sawtooth', slide: 900, vol: 0.12 }),
  hit: () => { noise(0.3, { vol: 0.3, freq: 600 }); tone(300, 0.3, { slide: -200, vol: 0.12 }) },
  jump: () => tone(300, 0.2, { slide: 400, vol: 0.1 }),
  land: () => noise(0.08, { vol: 0.12, freq: 300 }),
  fall: () => tone(600, 0.8, { type: 'triangle', slide: -520, vol: 0.18 }),
  portal: () => { for (let i = 0; i < 6; i++) tone(400 + i * 180, 0.1, { type: 'triangle', vol: 0.1, delay: i * 0.04 }) },
  egg: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.14, delay: i * 0.08 })) },
  glitch: () => { for (let i = 0; i < 8; i++) tone(100 + Math.random() * 1500, 0.06, { vol: 0.1, delay: i * 0.05 }); noise(0.4, { vol: 0.15, freq: 3000 }) },
  power: () => { tone(150, 0.5, { type: 'sawtooth', slide: 300, vol: 0.15 }); noise(0.3, { vol: 0.12, freq: 900 }) },
  lap: () => { tone(784, 0.15, { vol: 0.14 }); tone(1047, 0.25, { vol: 0.14, delay: 0.15 }) },
  finish: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'square', vol: 0.12, delay: i * 0.13 })) },
  crack: () => { noise(0.15, { vol: 0.3, freq: 2000 }); tone(1200, 0.1, { vol: 0.08 }) },
}

// A constant engine buzz whose pitch follows speed.
export function startEngine() {
  if (!ctx || engine) return
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter()
  o.type = 'sawtooth'; o.frequency.value = 60
  f.type = 'lowpass'; f.frequency.value = 500
  g.gain.value = 0.04
  o.connect(f).connect(g).connect(master); o.start()
  engine = { o, g }
}
export function setEngine(speed, mode) {
  if (!engine) return
  engine.o.frequency.setTargetAtTime(mode === 'fly' ? 90 + speed * 2 : 50 + speed * 3, ctx.currentTime, 0.08)
  engine.g.gain.setTargetAtTime(mode === 'run' ? 0.015 : 0.04, ctx.currentTime, 0.1)
}
export function stopEngine() { if (engine) { engine.o.stop(); engine = null } }

// A looping chiptune: bass + arpeggio, different key per world.
export function startMusic(theme) {
  if (!ctx) return
  stopMusic()
  const root = { candy: 262, lava: 220, cloud: 294, haunted: 196, glitch: 233 }[theme] || 262
  const minor = theme === 'haunted' || theme === 'lava' || theme === 'glitch'
  const scale = minor ? [1, 1.189, 1.335, 1.498, 1.782] : [1, 1.122, 1.26, 1.498, 1.682]
  const prog = [0, 3, 4, 2]
  const bpm = theme === 'glitch' ? 150 : 132
  const step = 60 / bpm / 2
  let n = 0, next = ctx.currentTime + 0.1
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.3) {
      const bar = Math.floor(n / 8) % 4, beat = n % 8
      const chordRoot = root * scale[prog[bar]] / 2
      const t = next
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'triangle'; o.frequency.value = beat % 2 ? chordRoot : chordRoot / 2
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.9)
      o.connect(g).connect(master); o.start(t); o.stop(t + step)
      const a = ctx.createOscillator(), ag = ctx.createGain()
      a.type = 'square'; a.frequency.value = chordRoot * 2 * [1, 1.26, 1.5, 2][beat % 4] * (minor && beat % 4 === 1 ? 0.944 : 1)
      ag.gain.setValueAtTime(0.025, t); ag.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.7)
      a.connect(ag).connect(master); a.start(t); a.stop(t + step)
      n++; next += step
    }
  }, 100)
  music = { timer }
}
export function stopMusic() { if (music) { clearInterval(music.timer); music = null } }
