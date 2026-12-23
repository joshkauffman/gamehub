// ── Hollow-ish Night: little synth sounds and a slow, spooky drone per area ──
export function createSound() {
  let ctx = null, master = null, musicGain = null, drone = null, bellT = null, area = 0, muted = false
  const ensure = () => {
    if (ctx) return ctx
    try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch { return null }
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination)
    musicGain = ctx.createGain(); musicGain.gain.value = 0.18; musicGain.connect(master)
    return ctx
  }
  const tone = (freq, dur, { type = 'sine', vol = 0.2, slide = 0, at = 0, filter = 0 } = {}) => {
    const c = ensure(); if (!c || muted) return
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    let node = o
    if (filter) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; o.connect(f); node = f }
    node.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02)
  }
  const noise = (dur, { vol = 0.2, freq = 2000, type = 'bandpass', at = 0 } = {}) => {
    const c = ensure(); if (!c || muted) return
    const t = c.currentTime + at, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n)
    const s = c.createBufferSource(); s.buffer = buf
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq
    const g = c.createGain(); g.gain.value = vol
    s.connect(f).connect(g).connect(master); s.start(t)
  }
  const SFX = {
    slash: () => noise(0.09, { vol: 0.25, freq: 5000, type: 'highpass' }),
    hit: () => { tone(160, 0.12, { type: 'square', vol: 0.12, slide: -80 }); noise(0.06, { vol: 0.2, freq: 1200 }) },
    kill: () => { tone(220, 0.25, { type: 'sawtooth', vol: 0.1, slide: -160, filter: 1200 }); noise(0.2, { vol: 0.15, freq: 600 }) },
    jump: () => tone(300, 0.1, { vol: 0.06, slide: 200 }),
    djump: () => { tone(500, 0.12, { vol: 0.08, slide: 300 }); noise(0.1, { vol: 0.08, freq: 3000 }) },
    land: () => noise(0.05, { vol: 0.06, freq: 400 }),
    dash: () => noise(0.18, { vol: 0.2, freq: 1500 }),
    hurt: () => { tone(300, 0.3, { type: 'sawtooth', vol: 0.15, slide: -220, filter: 1500 }); noise(0.15, { vol: 0.2, freq: 800 }) },
    die: () => { tone(200, 1.2, { type: 'sawtooth', vol: 0.15, slide: -170, filter: 800 }) },
    shell: () => tone(1400 + Math.random() * 300, 0.07, { vol: 0.05 }),
    clink: () => tone(2200, 0.08, { type: 'triangle', vol: 0.08 }),
    break: () => { noise(0.35, { vol: 0.3, freq: 300, type: 'lowpass' }); tone(90, 0.3, { vol: 0.15, slide: -40 }) },
    item: () => [0, 4, 7, 12, 16].forEach((n, k) => tone(440 * 2 ** (n / 12), 0.4, { type: 'triangle', vol: 0.08, at: k * 0.08 })),
    cast: () => { tone(220, 0.35, { type: 'sawtooth', vol: 0.1, slide: -120, filter: 900 }); noise(0.25, { vol: 0.15, freq: 700 }) },
    blast: () => { noise(0.5, { vol: 0.35, freq: 200, type: 'lowpass' }); tone(70, 0.5, { vol: 0.25, slide: -30 }) },
    boing: () => tone(180, 0.3, { vol: 0.12, slide: 500 }),
    hook: () => { noise(0.15, { vol: 0.12, freq: 4000, type: 'highpass' }); tone(900, 0.15, { type: 'triangle', vol: 0.05, slide: 600 }) },
    swarm: () => { noise(0.9, { vol: 0.35, freq: 300 }); tone(110, 0.9, { type: 'sawtooth', vol: 0.12, slide: -50, filter: 600 }) },
    unswarm: () => tone(400, 0.3, { type: 'triangle', vol: 0.08, slide: 200 }),
    heal: () => [0, 7, 12].forEach((n, k) => tone(523 * 2 ** (n / 12), 0.3, { vol: 0.07, at: k * 0.06 })),
    buy: () => [0, 7].forEach((n, k) => tone(880 * 2 ** (n / 12), 0.15, { type: 'triangle', vol: 0.08, at: k * 0.07 })),
    bossdown: () => { noise(1.4, { vol: 0.4, freq: 250, type: 'lowpass' }); [0, 3, 7, 12].forEach((n, k) => tone(220 * 2 ** (n / 12), 1.2, { type: 'triangle', vol: 0.1, at: 0.3 + k * 0.15 })) },
    stomp: () => { noise(0.3, { vol: 0.35, freq: 180, type: 'lowpass' }); tone(60, 0.3, { vol: 0.25, slide: -20 }) },
    puff: () => noise(0.3, { vol: 0.15, freq: 900 }),
    rumble: () => noise(0.6, { vol: 0.2, freq: 120, type: 'lowpass' }),
    crystal: () => { tone(1800, 0.3, { type: 'triangle', vol: 0.08 }); tone(2400, 0.3, { type: 'triangle', vol: 0.06, at: 0.05 }) },
    whoosh: () => noise(0.4, { vol: 0.2, freq: 700 }),
  }
  // area drone: two detuned notes + a slow bell melody in a minor key
  const KEYS = [110, 98, 82.4, 103.8, 92.5, 73.4]
  const SCALE = [0, 2, 3, 7, 8, 10, 12]
  function startDrone(k) {
    const c = ensure(); if (!c) return
    stopDrone()
    const base = KEYS[k % KEYS.length]
    const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(1, c.currentTime + 3)
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 250; lfo.connect(lg).connect(f.frequency); lfo.start()
    const os = [base, base * 1.5, base * 1.004].map((fr, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'sine' : 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); return o })
    f.connect(g).connect(musicGain)
    drone = { g, os, lfo }
    const bell = () => { if (!muted) { const n = SCALE[Math.floor(Math.random() * SCALE.length)], fr = base * 4 * 2 ** (n / 12); const t = c.currentTime, o = c.createOscillator(), gg = c.createGain(); o.type = 'sine'; o.frequency.value = fr; gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.25, t + 0.02); gg.gain.exponentialRampToValueAtTime(0.0001, t + 3); o.connect(gg).connect(musicGain); o.start(t); o.stop(t + 3.1) } bellT = setTimeout(bell, 1800 + Math.random() * 3200) }
    bellT = setTimeout(bell, 1500)
  }
  function stopDrone() { if (drone && ctx) { const d = drone, t = ctx.currentTime; d.g.gain.linearRampToValueAtTime(0, t + 1.5); setTimeout(() => { d.os.forEach(o => o.stop()); d.lfo.stop() }, 1700) } drone = null; clearTimeout(bellT) }
  return {
    sfx: (n) => SFX[n]?.(),
    area(k) { if (k === area && drone) return; area = k; if (ctx) startDrone(k) },
    resume() { const c = ensure(); if (c?.state === 'suspended') c.resume(); if (!drone && c) startDrone(area) },
    mute(m) { muted = m; if (musicGain) musicGain.gain.value = m ? 0 : 0.18 },
    close() { stopDrone(); try { ctx?.close() } catch { /* already closed */ } },
  }
}
