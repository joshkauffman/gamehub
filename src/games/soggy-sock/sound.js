// Tiny WebAudio blips for Soggy Sock — no audio files.
let ac = null
function ctx() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ac) ac = new AC()
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  return ac
}
function tone(f0, f1, dur, type = 'sine', vol = 0.15, delay = 0) {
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
export function sfx(kind) {
  try {
    if (kind === 'pet') tone(600, 900, 0.15)
    else if (kind === 'eat') { tone(300, 200, 0.08, 'triangle'); tone(320, 220, 0.08, 'triangle', 0.15, 0.12) }
    else if (kind === 'level') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.15, 'square', 0.06, i * 0.09))
    else if (kind === 'evolve') [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.01, 0.3, 'triangle', 0.12, i * 0.14))
    else if (kind === 'hit') tone(200, 60, 0.15, 'sawtooth', 0.12)
    else if (kind === 'special') { tone(900, 100, 0.4, 'sawtooth', 0.1); tone(300, 600, 0.3, 'sine', 0.1) }
    else if (kind === 'coin') { tone(988, 988, 0.06, 'square', 0.06); tone(1319, 1319, 0.15, 'square', 0.06, 0.06) }
    else if (kind === 'step') tone(180, 120, 0.06, 'triangle', 0.1)
    else if (kind === 'battle') [330, 392, 330].forEach((f, i) => tone(f, f, 0.1, 'square', 0.07, i * 0.1))
    else if (kind === 'boss') [196, 185, 175, 165].forEach((f, i) => tone(f, f, 0.25, 'sawtooth', 0.09, i * 0.22))
    else if (kind === 'equip') tone(400, 800, 0.12, 'square', 0.06)
    else if (kind === 'nap') tone(400, 200, 0.6, 'sine', 0.1)
  } catch { /* audio unavailable */ }
}
