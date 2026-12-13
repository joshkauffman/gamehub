// ── Wizard Wars: little synthesized sounds ──
let ctx = null, master = null, muted = false, noiseBuf = null
export function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination) } catch { return null } }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export const setMuted = (m) => { muted = m; if (master) master.gain.value = m ? 0 : 0.5 }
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
// a cast sound for each magic
const CAST = {
  fire: () => noise(0.3, 0.25, 600, 0.8, 0, 800), ice: () => { tone(1800, 0.15, 'triangle', 0.08, 600); tone(2400, 0.12, 'triangle', 0.06, 0, 0.05) },
  lightning: () => { noise(0.15, 0.3, 3000, 0.5); tone(1200, 0.1, 'sawtooth', 0.08, -900) }, wind: () => noise(0.5, 0.2, 500, 2, 0, 900),
  water: () => { tone(400, 0.2, 'sine', 0.15, -200); noise(0.25, 0.12, 900, 1) }, earth: () => { tone(90, 0.3, 'square', 0.15, -40); noise(0.2, 0.2, 200, 1) },
  plant: () => { tone(300, 0.15, 'triangle', 0.12, 300); tone(450, 0.15, 'triangle', 0.1, 300, 0.08) }, bubble: () => { tone(500, 0.08, 'sine', 0.15, 600); tone(700, 0.08, 'sine', 0.12, 700, 0.07) },
  light: () => { tone(1320, 0.3, 'sine', 0.12); tone(1760, 0.3, 'sine', 0.08, 0, 0.05) }, shadow: () => tone(160, 0.4, 'sawtooth', 0.1, -80),
  bouncy: () => tone(200, 0.25, 'sine', 0.2, 500), cheese: () => { tone(300, 0.1, 'square', 0.1, -100); tone(250, 0.1, 'square', 0.08, -100, 0.1) },
  sound: () => { tone(80, 0.4, 'square', 0.18, -30); noise(0.3, 0.2, 300, 1) }, candy: () => { tone(988, 0.08, 'triangle', 0.1); tone(1319, 0.08, 'triangle', 0.1, 0, 0.06); tone(1568, 0.1, 'triangle', 0.1, 0, 0.12) },
  metal: () => { tone(800, 0.2, 'square', 0.08, -200); tone(1200, 0.15, 'square', 0.05) }, time: () => { for (let i = 0; i < 4; i++) tone(1500, 0.03, 'square', 0.06, 0, i * 0.08) },
}
export const sfx = {
  cast: (spell) => { (CAST[spell.a] || CAST.fire)(); if (spell.b !== spell.a) setTimeout(() => (CAST[spell.b] || CAST.fire)(), 40) },
  hit: (weak) => { tone(weak ? 300 : 220, 0.08, 'square', 0.08, -100); if (weak) tone(600, 0.08, 'square', 0.06, -200, 0.03) },
  resist: () => tone(120, 0.1, 'square', 0.06),
  boom: () => { noise(0.5, 0.35, 300, 0.7, 0, -200); tone(70, 0.4, 'sine', 0.3, -40) },
  die: () => { tone(500, 0.25, 'square', 0.08, -400); noise(0.2, 0.1, 1500, 1) },
  hurt: () => { tone(200, 0.2, 'sawtooth', 0.15, -120); noise(0.1, 0.15, 800, 1) },
  dash: () => noise(0.2, 0.15, 1500, 1, 0, -900),
  shield: () => tone(600, 0.15, 'sine', 0.06, 200),
  block: () => tone(1000, 0.08, 'triangle', 0.1, 400),
  pick: () => { tone(880, 0.08, 'triangle', 0.12); tone(1320, 0.1, 'triangle', 0.12, 0, 0.07) },
  mix: () => { tone(660, 0.1, 'sine', 0.1, 300); tone(990, 0.12, 'sine', 0.08, 300, 0.06) },
  discover: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, 0, i * 0.08)),
  nomana: () => tone(150, 0.12, 'square', 0.06),
  enemyShoot: () => tone(700, 0.1, 'square', 0.04, -300),
  swing: () => noise(0.12, 0.12, 900, 1, 0, -500),
  telegraph: () => tone(180, 0.5, 'sawtooth', 0.06, 60),
  roar: () => { tone(90, 1.1, 'sawtooth', 0.22, -40); noise(1, 0.2, 250, 0.8, 0, -100) },
  wave: () => [392, 523, 659].forEach((f, i) => tone(f, 0.2, 'square', 0.08, 0, i * 0.12)),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, 0, i * 0.22)),
  coin: () => { tone(1319, 0.06, 'square', 0.06); tone(1760, 0.1, 'square', 0.06, 0, 0.06) },
  heal: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.12, 'sine', 0.1, 0, i * 0.06)),
}
