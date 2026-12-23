// ── Synthesised car sound: V8 engine, tyres, wind, impacts ──
// Everything is built from oscillators and filtered noise (no audio files).
export function createAudio() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  const ctx = new AC()
  const master = ctx.createGain(); master.gain.value = 0.55
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4
  master.connect(comp).connect(ctx.destination)

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  { const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 2 } }
  const noise = () => { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.start(); return n }

  // Engine: firing-frequency harmonics → soft clip → body resonance → lowpass
  const engGain = ctx.createGain(); engGain.gain.value = 0
  const shaper = ctx.createWaveShaper()
  { const k = 2.2, n = 1024, curve = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.tanh(k * x) / Math.tanh(k) } shaper.curve = curve }
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.5
  const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 160; body.Q.value = 1.2; body.gain.value = 7
  const pre = ctx.createGain(); pre.gain.value = 0.5
  pre.connect(shaper).connect(body).connect(lp).connect(engGain).connect(master)
  const harm = [[0.5, 'sawtooth', 0.55], [1, 'sawtooth', 0.9], [1.5, 'square', 0.18], [2, 'sawtooth', 0.35], [3, 'triangle', 0.15]]
  const oscs = harm.map(([mul, type, amp]) => {
    const o = ctx.createOscillator(); o.type = type
    const g = ctx.createGain(); g.gain.value = amp
    o.connect(g).connect(pre); o.start()
    return { o, mul }
  })
  // a little roughness: noise amplitude-modulated near firing frequency
  const rough = noise(), roughBP = ctx.createBiquadFilter(); roughBP.type = 'bandpass'; roughBP.Q.value = 1.5
  const roughG = ctx.createGain(); roughG.gain.value = 0
  rough.connect(roughBP).connect(roughG).connect(pre)
  // intake/induction hiss rises with throttle and rpm
  const intake = noise(), intakeBP = ctx.createBiquadFilter(); intakeBP.type = 'bandpass'; intakeBP.Q.value = 0.8
  const intakeG = ctx.createGain(); intakeG.gain.value = 0
  intake.connect(intakeBP).connect(intakeG).connect(master)

  // Tyre squeal: band-passed noise with a wobbling centre
  const squeal = noise(), sqBP = ctx.createBiquadFilter(); sqBP.type = 'bandpass'; sqBP.Q.value = 9; sqBP.frequency.value = 900
  const sqG = ctx.createGain(); sqG.gain.value = 0
  squeal.connect(sqBP).connect(sqG).connect(master)
  // Road/gravel rumble and wind
  const road = noise(), roadLP = ctx.createBiquadFilter(); roadLP.type = 'lowpass'; roadLP.frequency.value = 220
  const roadG = ctx.createGain(); roadG.gain.value = 0
  road.connect(roadLP).connect(roadG).connect(master)
  const wind = noise(), windBP = ctx.createBiquadFilter(); windBP.type = 'bandpass'; windBP.frequency.value = 700; windBP.Q.value = 0.4
  const windG = ctx.createGain(); windG.gain.value = 0
  wind.connect(windBP).connect(windG).connect(master)
  // Curb rumble: square wave buzz
  const curbO = ctx.createOscillator(); curbO.type = 'square'; curbO.frequency.value = 40
  const curbLP = ctx.createBiquadFilter(); curbLP.type = 'lowpass'; curbLP.frequency.value = 300
  const curbG = ctx.createGain(); curbG.gain.value = 0
  curbO.connect(curbLP).connect(curbG).connect(master); curbO.start()
  // AI cars nearby: one shared distant engine voice
  const aiO = ctx.createOscillator(); aiO.type = 'sawtooth'
  const aiLP = ctx.createBiquadFilter(); aiLP.type = 'lowpass'; aiLP.frequency.value = 600
  const aiG = ctx.createGain(); aiG.gain.value = 0
  aiO.connect(aiLP).connect(aiG).connect(master); aiO.start()

  // electric whine (EV) and nitro / rain beds
  const evO = ctx.createOscillator(); evO.type = 'sine'
  const evO2 = ctx.createOscillator(); evO2.type = 'triangle'
  const evG = ctx.createGain(); evG.gain.value = 0
  evO.connect(evG); evO2.connect(evG); evG.connect(master); evO.start(); evO2.start()
  const nit = noise(), nitBP = ctx.createBiquadFilter(); nitBP.type = 'bandpass'; nitBP.frequency.value = 1800; nitBP.Q.value = 0.7
  const nitG = ctx.createGain(); nitG.gain.value = 0
  nit.connect(nitBP).connect(nitG).connect(master)
  const rain = noise(), rainF = ctx.createBiquadFilter(); rainF.type = 'highpass'; rainF.frequency.value = 900
  const rainG = ctx.createGain(); rainG.gain.value = 0
  rain.connect(rainF).connect(rainG).connect(master)
  let cyl = 8, evMode = false, boosting = false, rainLevel = 0

  const tone = (f, type, dur, vol, at = 0, slide = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05)
  }
  const burst = (dur, freq, vol, type = 'lowpass') => {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur)
    n.connect(f).connect(g).connect(master); n.start(); n.stop(ctx.currentTime + dur + 0.05)
  }

  let t0 = 0
  const set = (p, v, tc = 0.03) => p.setTargetAtTime(v, ctx.currentTime, tc)

  return {
    ctx,
    resume() { if (ctx.state === 'suspended') ctx.resume() },
    update(s) {
      // s: { rpm, throttle, speed, slip, surface, onCurb, aiDist, aiRpm, muted, limiter }
      const now = ctx.currentTime
      if (now - t0 < 0.016) return
      t0 = now
      const fire = s.rpm / 60 * Math.max(1, cyl / 2) // 4-stroke: cyl/2 firing pulses per revolution
      set(evO.frequency, 120 + s.rpm * 0.075, 0.03); set(evO2.frequency, 60 + s.rpm * 0.15, 0.03)
      set(evG.gain, s.muted || !evMode ? 0 : 0.03 + s.throttle * 0.06 + s.rpm / 16000 * 0.05, 0.05)
      set(nitG.gain, s.muted || !boosting ? 0 : 0.28, 0.05)
      set(rainG.gain, s.muted ? 0 : rainLevel * 0.12, 0.3)
      for (const { o, mul } of oscs) set(o.frequency, fire * mul * 0.5, 0.012)
      roughBP.frequency.value = fire
      const thr = s.throttle
      set(lp.frequency, 380 + s.rpm * 0.32 + thr * 2400 + (s.limiter ? -400 : 0), 0.04)
      set(engGain.gain, s.muted || evMode ? 0 : 0.16 + thr * 0.24 + s.rpm / 8000 * 0.12, 0.05)
      set(pre.gain, 0.35 + thr * 0.55, 0.05)
      set(roughG.gain, 0.15 + thr * 0.35, 0.05)
      set(intakeBP.frequency, 800 + s.rpm * 0.45, 0.05)
      set(intakeG.gain, s.muted ? 0 : thr * (s.rpm / 8000) * 0.12, 0.05)
      const sl = Math.min(1, Math.max(0, s.slip))
      sqBP.frequency.value = 750 + Math.sin(now * 23) * 60 + sl * 300
      set(sqG.gain, s.muted || s.surface !== 'asphalt' && s.surface !== 'curb' ? 0 : sl * sl * 0.5, 0.05)
      const sp = s.speed
      set(roadG.gain, s.muted ? 0 : Math.min(0.5, sp / 90 * 0.18 + (s.surface === 'gravel' ? 0.5 : s.surface === 'grass' ? 0.25 : 0) * Math.min(1, sp / 10)), 0.05)
      roadLP.frequency.value = s.surface === 'gravel' ? 900 : s.surface === 'grass' ? 400 : 220
      set(windG.gain, s.muted ? 0 : Math.min(0.35, (sp / 85) ** 2 * 0.3), 0.1)
      windBP.frequency.value = 500 + sp * 8
      curbO.frequency.value = 20 + sp * 1.1
      set(curbG.gain, s.muted || !s.onCurb ? 0 : Math.min(0.25, sp / 40 * 0.25), 0.02)
      set(aiO.frequency, (s.aiRpm || 5000) / 60 * 2, 0.05)
      set(aiG.gain, s.muted ? 0 : Math.max(0, 0.08 * (1 - (s.aiDist ?? 999) / 60)), 0.1)
    },
    shift() {
      // quick pop on upshift
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'square'; o.frequency.value = 90
      g.gain.setValueAtTime(0.15, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
      o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + 0.1)
    },
    crash(strength) {
      const n = ctx.createBufferSource(); n.buffer = noiseBuf
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900
      const g = ctx.createGain(); const v = Math.min(1, strength)
      g.gain.setValueAtTime(0.6 * v, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
      n.connect(f).connect(g).connect(master); n.start(); n.stop(ctx.currentTime + 0.6)
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.3)
      og.gain.setValueAtTime(0.5 * v, ctx.currentTime); og.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
      o.connect(og).connect(master); o.start(); o.stop(ctx.currentTime + 0.4)
    },
    beep(high) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = high ? 1320 : 660
      g.gain.setValueAtTime(0.2, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (high ? 0.6 : 0.25))
      o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + 0.7)
    },
    setVolume(v) { master.gain.value = v },
    setEngine(spec) { cyl = spec.cyl || 8; evMode = spec.cyl === 0; body.frequency.value = spec.mass > 2500 ? 90 : cyl === 4 ? 240 : 160 },
    setBoost(on) { if (on && !boosting) burst(0.6, 1200, 0.35, 'bandpass'); boosting = on },
    setRain(v) { rainLevel = v },
    sfx(name) {
      if (name === 'horn') { tone(311, 'square', 0.7, 0.12); tone(392, 'square', 0.7, 0.1) }
      if (name === 'cannon') { burst(0.9, 500, 0.7); tone(60, 'sine', 0.5, 0.6, 0, 0.4) }
      if (name === 'explode') { burst(1.2, 700, 0.8); tone(50, 'sine', 0.8, 0.7, 0, 0.4) }
      if (name === 'thunder') { burst(2.4, 300, 0.9); burst(0.15, 4000, 0.4, 'highpass') }
      if (name === 'web') { tone(500, 'sawtooth', 0.25, 0.12, 0, 0.3); burst(0.2, 2000, 0.2, 'bandpass') }
      if (name === 'gate') { [660, 880, 1100, 1320].forEach((f, k) => tone(f, 'sine', 0.35, 0.15, k * 0.07)) }
      if (name === 'shield') { tone(440, 'triangle', 0.6, 0.15, 0, 2) }
      if (name === 'god') { [55, 82, 110].forEach(f => tone(f, 'sawtooth', 2.2, 0.12)); burst(2, 200, 0.4) }
      if (name === 'land') { burst(0.25, 300, 0.5); tone(70, 'sine', 0.2, 0.4) }
      if (name === 'spikes') { burst(0.4, 3000, 0.4, 'highpass'); tone(200, 'square', 0.3, 0.1, 0, 0.3) }
      if (name === 'splash') burst(0.5, 1500, 0.3, 'bandpass')
      if (name === 'combo') tone(880, 'sine', 0.15, 0.12)
      if (name === 'drift') { tone(660, 'sine', 0.18, 0.12); tone(990, 'sine', 0.25, 0.12, 0.09) }
    },
    close() { try { ctx.close() } catch { /* already closed */ } },
  }
}
