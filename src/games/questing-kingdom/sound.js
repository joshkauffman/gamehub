// ── The Questing Kingdom: little synthesized sounds ──
let ctx = null, master = null, muted = false, noiseBuf = null
export function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.45; master.connect(ctx.destination) } catch { return null } }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export const setMuted = (m) => { muted = m; if (master) master.gain.value = m ? 0 : 0.45 }
export const isMuted = () => muted
function tone(f, d = 0.15, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
  const c = audio(); if (!c) return
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.02)
}
function noise(d = 0.2, vol = 0.2, freq = 1200, q = 1, delay = 0, sweep = 0) {
  const c = audio(); if (!c) return
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 }
  const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + d); f.Q.value = q
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d + 0.02)
}
export const sfx = {
  swing: () => noise(0.14, 0.18, 1400, 1, 0, -900), bow: () => { tone(300, 0.08, 'triangle', 0.1, 400); noise(0.1, 0.1, 3000, 2) },
  magic: () => { tone(700, 0.2, 'sine', 0.1, 500); tone(1050, 0.15, 'sine', 0.06, 300, 0.04) }, music: () => [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', 0.08, 0, i * 0.05)),
  hit: (crit) => { tone(crit ? 320 : 200, 0.08, 'square', 0.08, -100); if (crit) tone(700, 0.1, 'square', 0.06, -300, 0.03) },
  hurt: () => { tone(180, 0.2, 'sawtooth', 0.14, -100); noise(0.1, 0.12, 700, 1) },
  die: () => { tone(400, 0.25, 'square', 0.07, -300); noise(0.2, 0.1, 1200, 1) },
  boom: () => { noise(0.5, 0.35, 300, 0.7, 0, -200); tone(70, 0.4, 'sine', 0.3, -40) },
  coin: () => { tone(1319, 0.06, 'square', 0.05); tone(1760, 0.1, 'square', 0.05, 0, 0.06) },
  loot: () => [784, 988, 1319].forEach((f, i) => tone(f, 0.12, 'triangle', 0.1, 0, i * 0.06)),
  epic: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, 0, i * 0.07)),
  level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'square', 0.08, 0, i * 0.1)),
  quest: () => [659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, 0, i * 0.1)),
  click: () => tone(800, 0.05, 'square', 0.05), heal: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.12, 'sine', 0.09, 0, i * 0.06)),
  jump: () => tone(300, 0.12, 'sine', 0.08, 300), dodge: () => noise(0.2, 0.12, 1500, 1, 0, -900), horse: () => { noise(0.08, 0.15, 400, 2); noise(0.08, 0.15, 400, 2, 0.12) },
  neigh: () => { tone(700, 0.6, 'sawtooth', 0.06, -300); tone(900, 0.3, 'sawtooth', 0.04, 200, 0.1) }, roar: () => { tone(90, 1.1, 'sawtooth', 0.2, -40); noise(1, 0.18, 250, 0.8, 0, -100) },
  telegraph: () => tone(180, 0.5, 'sawtooth', 0.05, 60), breath: () => noise(0.5, 0.2, 500, 0.8, 0, 600), dig: () => { noise(0.15, 0.2, 300, 1); noise(0.15, 0.2, 300, 1, 0.25) },
  goat: () => { tone(500, 0.25, 'sawtooth', 0.06, -100); tone(480, 0.2, 'sawtooth', 0.05, -100, 0.28) },
}
