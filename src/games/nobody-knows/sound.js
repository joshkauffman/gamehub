// ── Nobody Knows — sounds (Web Audio, no files) ────────────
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
  jump: () => tone(320, 0.12, { type: 'triangle', slide: 200, vol: 0.07 }),
  glitch: () => { for (let i = 0; i < 8; i++) tone(200 + Math.random() * 1600, 0.05, { type: 'square', vol: 0.06, delay: i * 0.04 }); noise(0.4, { vol: 0.25, freq: 3000, q: 0.4 }) },
  smash: () => { noise(0.5, { vol: 0.45, freq: 300 }); tone(70, 0.4, { type: 'sawtooth', slide: -30, vol: 0.18 }) },
  crumble: () => { noise(0.8, { vol: 0.35, freq: 600, q: 0.5 }); [0, 0.1, 0.2].forEach(d => tone(120 - d * 100, 0.2, { type: 'square', vol: 0.06, delay: d })) },
  chomp: () => { noise(0.08, { vol: 0.3, freq: 900 }); tone(140, 0.12, { type: 'square', slide: -60, vol: 0.12 }); noise(0.15, { vol: 0.2, freq: 500, delay: 0.1 }) },
  gulp: () => tone(260, 0.3, { type: 'sine', slide: -200, vol: 0.18 }),
  tongue: () => { tone(500, 0.15, { type: 'triangle', slide: 700, vol: 0.08 }); noise(0.1, { vol: 0.15, freq: 2000, delay: 0.1 }) },
  screech: () => { tone(1800, 0.5, { type: 'sawtooth', slide: 800, vol: 0.07 }); tone(2400, 0.4, { type: 'square', slide: -900, vol: 0.04 }) },
  zoom: () => { noise(0.3, { vol: 0.2, freq: 3500, q: 0.6 }); tone(400, 0.3, { type: 'square', slide: 1200, vol: 0.05 }) },
  grab: () => tone(300, 0.15, { type: 'sine', slide: 200, vol: 0.12 }),
  throw: () => noise(0.25, { vol: 0.2, freq: 1500 }),
  whiff: () => noise(0.15, { vol: 0.1, freq: 2500 }),
  climb: () => [0, 0.08].forEach(d => tone(400, 0.05, { type: 'sine', vol: 0.06, delay: d })),
  boo: (big) => { if (big) { tone(90, 0.7, { type: 'sawtooth', slide: -30, vol: 0.2 }); noise(0.6, { vol: 0.25, freq: 250 }) } else { tone(220, 0.5, { type: 'triangle', slide: -120, vol: 0.15 }) } },
  scream: () => tone(900 + Math.random() * 300, 0.35, { type: 'triangle', slide: 400, vol: 0.06 }),
  baa: () => tone(330, 0.4, { type: 'sawtooth', slide: -40, vol: 0.05 }),
  splat: () => noise(0.2, { vol: 0.3, freq: 700 }),
  hurt: () => tone(300, 0.3, { type: 'sawtooth', slide: -180, vol: 0.13 }),
  pop: () => { for (let i = 0; i < 6; i++) tone(600 + i * 200, 0.05, { type: 'square', vol: 0.05, delay: i * 0.03 }) },
  bonk: () => { tone(160, 0.12, { type: 'square', slide: -60, vol: 0.12 }); noise(0.1, { vol: 0.2, freq: 500 }) },
  secret: () => [659, 831, 988, 1319, 988, 1319].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.09, delay: i * 0.1 })),
  friend: () => [880, 1100, 1320].forEach((f, i) => tone(f, 0.08, { type: 'square', vol: 0.06, delay: i * 0.07 })),
  job: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.11, delay: i * 0.09 })),
  stranger: () => { tone(110, 1.6, { type: 'sine', slide: -20, vol: 0.12 }); tone(165, 1.6, { type: 'sine', vol: 0.06, delay: 0.2 }) },
  build: () => tone(1200 + Math.random() * 1200, 0.04, { type: 'sine', vol: 0.025 }),
  rebuilt: () => [300, 400, 500].forEach((f, i) => tone(f, 0.06, { type: 'triangle', vol: 0.04, delay: i * 0.05 })),
  talk: () => [0, 0.06, 0.12].forEach(d => tone(400 + Math.random() * 300, 0.05, { type: 'square', vol: 0.04, delay: d })),
  ending: () => [262, 330, 392, 523, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.1, delay: i * 0.18 })),
  click: () => tone(800, 0.04, { type: 'square', vol: 0.04 }),
  burrow: () => { noise(0.6, { vol: 0.3, freq: 180, q: 0.5 }); tone(60, 0.5, { type: 'sawtooth', slide: -20, vol: 0.12 }) },
  popUp: () => { noise(0.4, { vol: 0.35, freq: 300 }); tone(150, 0.3, { type: 'triangle', slide: 500, vol: 0.14 }) },
  floaty: () => [440, 554, 659, 880].forEach((f, i) => tone(f, 0.4, { type: 'sine', slide: 200, vol: 0.06, delay: i * 0.08 })),
  fire: () => { noise(0.6, { vol: 0.35, freq: 700, q: 0.3 }); tone(120, 0.5, { type: 'sawtooth', slide: -40, vol: 0.06 }) },
  ice: () => { [2000, 2600, 3200, 2400].forEach((f, i) => tone(f, 0.15, { type: 'sine', vol: 0.05, delay: i * 0.05 })); noise(0.4, { vol: 0.15, freq: 5000, q: 0.5 }) },
  tvScream: () => { noise(1.2, { vol: 0.55, freq: 2500, q: 0.2 }); tone(90, 1, { type: 'sawtooth', slide: 600, vol: 0.12 }); tone(95, 1, { type: 'square', slide: 400, vol: 0.06 }) },
  bossStart: () => { [55, 58.3, 82.4].forEach((f, i) => tone(f, 2.4, { type: 'sawtooth', vol: 0.09, delay: i * 0.05 })); noise(1.5, { vol: 0.1, freq: 120 }) },
  step: () => noise(0.12, { vol: 0.18, freq: 160, q: 0.8 }),
  whoosh: () => noise(0.4, { vol: 0.18, freq: 900, q: 0.4 }),
  nothingHit: () => { tone(800, 0.25, { type: 'sine', slide: -700, vol: 0.12 }); tone(1600, 0.2, { type: 'sine', slide: -1400, vol: 0.06, delay: 0.03 }) },
  silence: () => tone(40, 0.05, { type: 'sine', vol: 0.001 }),
  zoomOut: () => { tone(200, 2.6, { type: 'sine', slide: -150, vol: 0.08 }); tone(400, 2.6, { type: 'triangle', slide: -300, vol: 0.04 }) },
  channel: () => { noise(0.15, { vol: 0.25, freq: 3000, q: 0.3 }); tone(1200, 0.05, { type: 'square', vol: 0.05, delay: 0.12 }) },
  laugh: () => [0, 0.12, 0.24].forEach((d, i) => tone(520 - i * 40, 0.09, { type: 'triangle', slide: -60, vol: 0.06, delay: d })),
  strike: () => { noise(0.5, { vol: 0.35, freq: 2500, q: 0.3 }); [2000, 1200, 2600, 800].forEach((f, i) => tone(f, 0.06, { type: 'square', vol: 0.05, delay: i * 0.04 })) },
  pet: () => [660, 880, 990].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.08, delay: i * 0.08 })),
  levelUp: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.09, delay: i * 0.08 })),
  stutter: () => [0, 0.06, 0.12, 0.3].forEach(d => tone(330, 0.04, { type: 'square', vol: 0.05, delay: d })),
  engine: (k) => k === 'skitterer' ? [0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach(d => noise(0.04, { vol: 0.2, freq: 3000, delay: d })) : tone(90, 0.6, { type: 'sawtooth', slide: 60, vol: 0.1 }),
  honk: () => { tone(330, 0.35, { type: 'square', vol: 0.12 }); tone(415, 0.35, { type: 'square', vol: 0.08 }) },
  trick: () => tone(500, 0.2, { type: 'triangle', slide: 700, vol: 0.08 }),
  ring: () => [880, 1320].forEach((f, i) => tone(f, 0.08, { type: 'triangle', vol: 0.08, delay: i * 0.06 })),
  countdown: () => tone(660, 0.15, { type: 'square', vol: 0.08 }),
  die: () => [400, 330, 260].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.1, delay: i * 0.18 })),
  night: () => [0, 0.5].forEach(d => tone(420, 0.35, { type: 'sine', slide: -60, vol: 0.06, delay: d })),
  morning: () => [1200, 1500, 1800, 1500].forEach((f, i) => tone(f, 0.08, { type: 'sine', vol: 0.05, delay: i * 0.09 })),
}
// a faint hum that gets louder the further into the void you go
let hum = null
export function voidHum(level) {
  if (!ctx) return
  if (!hum) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 55; o2.type = 'sine'; o2.frequency.value = 82.5; g.gain.value = 0; o.connect(g); o2.connect(g); g.connect(master); o.start(); o2.start(); hum = g }
  hum.gain.setTargetAtTime(level * 0.08, ctx.currentTime, 0.5)
}
