// Tiny WebAudio sound effects for Twisted Fort — no audio files.
let ac = null
let muted = false
export function setMuted(m) { muted = m }
function ctx() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ac) ac = new AC()
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  return ac
}
function tone(f0, f1, dur, type = 'sine', vol = 0.12, delay = 0) {
  if (muted) return
  const a = ctx(); if (!a) return
  const t = a.currentTime + delay
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t); o.stop(t + dur)
}
const last = {}
export function sfx(kind) {
  // don't machine-gun the same sound
  const now = performance.now()
  if (last[kind] && now - last[kind] < 45) return
  last[kind] = now
  try {
    switch (kind) {
      case 'zap': tone(900, 500, 0.06, 'square', 0.03); break
      case 'pop': tone(500, 140, 0.12, 'triangle', 0.08); break
      case 'coin': tone(1200, 1500, 0.07, 'square', 0.04); break
      case 'shard': tone(800, 1600, 0.15, 'sine', 0.08); break
      case 'place': tone(300, 600, 0.1, 'square', 0.06); break
      case 'power': tone(400, 1100, 0.2, 'sawtooth', 0.07); break
      case 'boom': tone(160, 40, 0.35, 'sawtooth', 0.12); break
      case 'hurt': tone(220, 90, 0.2, 'square', 0.08); break
      case 'coreHit': tone(120, 70, 0.15, 'triangle', 0.1); break
      case 'wave': [330, 392, 494].forEach((f, i) => tone(f, f, 0.15, 'square', 0.06, i * 0.12)); break
      case 'waveDone': [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.15, 'triangle', 0.08, i * 0.1)); break
      case 'boss': [110, 104, 98, 92].forEach((f, i) => tone(f, f * 0.98, 0.35, 'sawtooth', 0.1, i * 0.3)); break
      case 'bossDie': [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f, 0.25, 'square', 0.08, i * 0.12)); break
      case 'box': [600, 800, 1000, 1400].forEach((f, i) => tone(f, f, 0.12, 'sine', 0.08, i * 0.07)); break
      case 'quack': tone(500, 300, 0.18, 'sawtooth', 0.1); tone(480, 280, 0.18, 'sawtooth', 0.08, 0.2); break
      case 'slam': tone(90, 40, 0.5, 'sawtooth', 0.15); break
      case 'boing': tone(200, 700, 0.3, 'sine', 0.1); break
      case 'warp': tone(1200, 200, 0.25, 'sine', 0.07); break
      case 'portal': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.02, 0.3, 'triangle', 0.1, i * 0.12)); break
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.1, i * 0.15)); break
      case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.95, 0.35, 'triangle', 0.1, i * 0.25)); break
      case 'cannon': tone(200, 80, 0.12, 'square', 0.05); break
      case 'break': tone(300, 60, 0.2, 'sawtooth', 0.07); break
    }
  } catch { /* no audio */ }
}
