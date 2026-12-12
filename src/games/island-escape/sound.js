// ── Island Escape — sounds (Web Audio, no files) ────────────
let ctx = null, master = null, muted = false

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
  jump: () => tone(300, 0.12, { type: 'triangle', slide: 200, vol: 0.08 }),
  swing: () => noise(0.12, { vol: 0.12, freq: 1600 }),
  chop: () => { noise(0.1, { vol: 0.3, freq: 600 }); tone(160, 0.08, { type: 'square', vol: 0.08 }) },
  mine: () => { tone(1400, 0.06, { type: 'square', vol: 0.06 }); noise(0.1, { vol: 0.25, freq: 2400 }) },
  rustle: () => noise(0.2, { vol: 0.14, freq: 2800, q: 0.6 }),
  clank: () => { tone(900, 0.08, { type: 'square', vol: 0.08 }); tone(600, 0.12, { type: 'square', vol: 0.06, delay: 0.04 }) },
  fell: () => { noise(0.7, { vol: 0.3, freq: 300 }); tone(90, 0.6, { type: 'sawtooth', slide: -40, vol: 0.1 }) },
  pickup: () => { tone(660, 0.06, { type: 'triangle', vol: 0.1 }); tone(990, 0.08, { type: 'triangle', vol: 0.08, delay: 0.05 }) },
  craft: () => [0, 0.1, 0.2].forEach(d => { noise(0.06, { vol: 0.2, freq: 1100, delay: d }); tone(300 + d * 800, 0.06, { vol: 0.06, delay: d }) }),
  place: () => { noise(0.2, { vol: 0.3, freq: 400 }); tone(140, 0.15, { type: 'triangle', vol: 0.12 }) },
  levelUp: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.12, delay: i * 0.09 })),
  eat: () => [0, 0.12, 0.24].forEach(d => noise(0.07, { vol: 0.18, freq: 900, delay: d })),
  drink: () => [0, 0.15, 0.3].forEach(d => tone(400, 0.12, { type: 'sine', slide: 300, vol: 0.12, delay: d })),
  bleh: () => tone(180, 0.4, { type: 'sawtooth', slide: -80, vol: 0.1 }),
  hurt: () => tone(300, 0.3, { type: 'sawtooth', slide: -180, vol: 0.14 }),
  hit: () => { noise(0.1, { vol: 0.25, freq: 800 }); tone(220, 0.1, { slide: -100, vol: 0.1 }) },
  kill: () => { tone(400, 0.3, { type: 'triangle', slide: -300, vol: 0.12 }); noise(0.2, { vol: 0.15, freq: 500 }) },
  howl: () => { tone(380, 1.4, { type: 'sine', slide: 260, vol: 0.08 }); tone(390, 1.4, { type: 'sine', slide: 240, vol: 0.05, delay: 0.1 }) },
  roar: () => { tone(80, 1.2, { type: 'sawtooth', slide: -30, vol: 0.2 }); noise(1, { vol: 0.25, freq: 250 }) },
  boom: () => { noise(0.8, { vol: 0.4, freq: 150 }); tone(60, 0.6, { type: 'sawtooth', slide: -25, vol: 0.18 }) },
  splash: () => noise(0.5, { vol: 0.3, freq: 700 }),
  cast: () => { noise(0.2, { vol: 0.1, freq: 2500 }); tone(800, 0.2, { type: 'sine', slide: -500, vol: 0.05 }) },
  bite: () => [0, 0.1].forEach(d => tone(1200, 0.06, { type: 'square', vol: 0.1, delay: d })),
  catch: () => { noise(0.3, { vol: 0.25, freq: 900 }); [660, 880, 1100].forEach((f, i) => tone(f, 0.1, { vol: 0.08, delay: i * 0.07 })) },
  shoot: () => { noise(0.1, { vol: 0.15, freq: 3000 }); tone(500, 0.12, { type: 'triangle', slide: -200, vol: 0.06 }) },
  fire: () => noise(0.5, { vol: 0.12, freq: 500, q: 0.4 }),
  thunder: () => { noise(2.2, { vol: 0.5, freq: 90, q: 0.3 }); noise(0.4, { vol: 0.3, freq: 600, delay: 0.05 }) },
  creak: () => tone(140, 0.5, { type: 'sawtooth', slide: 40, vol: 0.05 }),
  crash: () => { noise(0.6, { vol: 0.4, freq: 400 }); tone(100, 0.4, { type: 'square', slide: -50, vol: 0.12 }) },
  die: () => [400, 330, 260, 196].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.12, delay: i * 0.22 })),
  fanfare: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, { vol: 0.1, delay: i * 0.13 })),
  click: () => tone(800, 0.04, { type: 'square', vol: 0.05 }),
}

// ── ambience: waves (+ rain) ──
let amb = null
export function ambience(level, rain) {
  if (!ctx) return
  if (!amb) {
    if (!nb) noise(0.01, { vol: 0 })
    const mk = (freq) => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); return g }
    amb = { waves: mk(500), rain: mk(4000) }
  }
  const t = ctx.currentTime
  amb.waves.gain.setTargetAtTime(level * (0.05 + 0.04 * Math.sin(t * 0.6)), t, 0.4)
  amb.rain.gain.setTargetAtTime(rain ? 0.06 : 0, t, 0.8)
}
