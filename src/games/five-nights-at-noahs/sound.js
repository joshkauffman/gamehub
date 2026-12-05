// ── 5 Nights at Noah's — synthesized sounds (Web Audio, no files) ──────
let ctx = null, master = null, muted = false
let ambience = null

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain(); master.gain.value = 0.8
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.8 }
export function isMuted() { return muted }

function noiseBuf() {
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}
let nb = null
function noise() { const s = ctx.createBufferSource(); s.buffer = nb || (nb = noiseBuf()); s.loop = true; return s }
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec) }

// Low creepy hum + wind for the whole night. Returns stop().
export function startAmbience(kind) {
  if (!ctx) return () => {}
  stopAmbience()
  const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(master)
  out.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2)
  const nodes = []
  const base = { eragon: 55, wings: 49, warriors: 62, hp: 58, dnd: 41 }[kind] || 55
  for (const [f, type, v] of [[base, 'sine', 0.12], [base * 1.5 + 0.7, 'triangle', 0.05], [base * 2.02, 'sine', 0.03]]) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f
    const g = ctx.createGain(); g.gain.value = v
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.1
    const lg = ctx.createGain(); lg.gain.value = v * 0.6
    lfo.connect(lg).connect(g.gain)
    o.connect(g).connect(out); o.start(); lfo.start(); nodes.push(o, lfo)
  }
  const wind = noise(); const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 400; wf.Q.value = 0.6
  const wg = ctx.createGain(); wg.gain.value = 0.05
  const wl = ctx.createOscillator(); wl.frequency.value = 0.13; const wlg = ctx.createGain(); wlg.gain.value = 250
  wl.connect(wlg).connect(wf.frequency)
  wind.connect(wf).connect(wg).connect(out); wind.start(); wl.start(); nodes.push(wind, wl)
  ambience = { out, nodes }
  return stopAmbience
}
export function stopAmbience() {
  if (!ambience || !ctx) return
  const { out, nodes } = ambience
  out.gain.cancelScheduledValues(ctx.currentTime)
  out.gain.setValueAtTime(out.gain.value, ctx.currentTime)
  out.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6)
  setTimeout(() => nodes.forEach(n => { try { n.stop() } catch { /* already stopped */ } }), 800)
  ambience = null
}

// A heavy metal footstep + a little servo whine; louder when Noah is closer.
export function noahStep(dist) {
  if (!ctx) return
  const vol = Math.max(0, 1 - dist / 22)
  if (vol <= 0.02) return
  const t = ctx.currentTime
  const o = ctx.createOscillator(); o.type = 'sine'
  o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.18)
  const g = ctx.createGain(); env(g, t, 0.005, 0.7 * vol, 0.25)
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.3)
  const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 4
  const ng = ctx.createGain(); env(ng, t + 0.02, 0.01, 0.12 * vol, 0.08)
  n.connect(f).connect(ng).connect(master); n.start(t); n.stop(t + 0.15)
  const s = ctx.createOscillator(); s.type = 'square'
  s.frequency.setValueAtTime(700, t + 0.05); s.frequency.linearRampToValueAtTime(980, t + 0.2)
  const sg = ctx.createGain(); env(sg, t + 0.05, 0.02, 0.03 * vol, 0.15)
  const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 1400
  s.connect(sf).connect(sg).connect(master); s.start(t + 0.05); s.stop(t + 0.3)
}

// Noah spots you: a rising mechanical whir and a sting.
export function spotted() {
  if (!ctx) return
  const t = ctx.currentTime
  const o = ctx.createOscillator(); o.type = 'sawtooth'
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.5)
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200
  const g = ctx.createGain(); env(g, t, 0.05, 0.25, 0.6)
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.7)
  for (const fr of [233, 247]) {
    const s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = fr
    const sg = ctx.createGain(); env(sg, t + 0.1, 0.02, 0.18, 0.9)
    s.connect(sg).connect(master); s.start(t + 0.1); s.stop(t + 1.1)
  }
}

export function powerDown() {
  if (!ctx) return
  const t = ctx.currentTime
  const o = ctx.createOscillator(); o.type = 'sawtooth'
  o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.9)
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900
  const g = ctx.createGain(); env(g, t, 0.02, 0.3, 0.9)
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 1)
}

export function bookChime(last) {
  if (!ctx) return
  const t = ctx.currentTime
  const notes = last ? [523, 659, 784, 1047, 1319] : [784, 988, 1175]
  notes.forEach((fr, i) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = fr
    const g = ctx.createGain(); env(g, t + i * 0.08, 0.01, 0.22, 0.5)
    o.connect(g).connect(master); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.6)
  })
}

export function click() {
  if (!ctx) return
  const t = ctx.currentTime
  const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000
  const g = ctx.createGain(); env(g, t, 0.002, 0.25, 0.03)
  n.connect(f).connect(g).connect(master); n.start(t); n.stop(t + 0.05)
}

// THE jump-scare: a blast of noise + a screeching, falling metal scream.
export function jumpscare() {
  if (!ctx) return
  const t = ctx.currentTime
  const n = noise(); const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1800; nf.Q.value = 0.8
  const ng = ctx.createGain(); env(ng, t, 0.005, 0.9, 1.2)
  n.connect(nf).connect(ng).connect(master); n.start(t); n.stop(t + 1.3)
  for (const [f0, f1, type] of [[1400, 300, 'sawtooth'], [1460, 280, 'square'], [700, 120, 'sawtooth']]) {
    const o = ctx.createOscillator(); o.type = type
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 1.1)
    const lfo = ctx.createOscillator(); lfo.frequency.value = 28; const lg = ctx.createGain(); lg.gain.value = 60
    lfo.connect(lg).connect(o.frequency)
    const g = ctx.createGain(); env(g, t, 0.01, 0.3, 1.1)
    o.connect(g).connect(master); o.start(t); o.stop(t + 1.25); lfo.start(t); lfo.stop(t + 1.25)
  }
}

export function sixAM() {
  if (!ctx) return
  const t = ctx.currentTime
  ;[523, 659, 784, 1047].forEach((fr, i) => {
    for (const det of [0, 4]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = fr; o.detune.value = det
      const g = ctx.createGain(); env(g, t + i * 0.22, 0.02, 0.18, 1.2)
      o.connect(g).connect(master); o.start(t + i * 0.22); o.stop(t + i * 0.22 + 1.4)
    }
  })
}
