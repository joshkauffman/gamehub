// ── Glow Bug Galaxy: 8-bit music and sounds (WebAudio, nothing to download) ──
let ctx = null, master = null, muted = false, timer = null, song = null, step = 0
export function audio() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); if (!master) { master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination) } } catch { /* no audio */ } return ctx }
export const setMuted = (m) => { muted = m; if (master) master.gain.value = m ? 0 : 0.5 }
export const isMuted = () => muted
function tone(f, d = 0.12, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  if (!audio() || !f) return
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.03)
}
const chime = (fs, gap = 0.07, type = 'square', vol = 0.04) => fs.forEach((f, i) => tone(f, 0.16, type, vol, 0, i * gap))
export const sfx = {
  jump: () => tone(330, 0.12, 'square', 0.04, 330), land: () => tone(120, 0.08, 'triangle', 0.05), flap: () => tone(500, 0.06, 'triangle', 0.02, 200),
  coin: () => chime([988, 1319], 0.05), gem: () => chime([784, 1047, 1319], 0.05, 'triangle'), star: () => chime([523, 659, 784, 1047, 1319, 1568], 0.07),
  chest: () => chime([392, 523, 659, 784, 1047], 0.06), dig: () => { tone(140, 0.15, 'sawtooth', 0.05, -60); tone(200, 0.1, 'square', 0.03, -100, 0.1) },
  lantern: () => chime([523, 784, 1047], 0.09, 'triangle'), portal: () => tone(200, 0.6, 'sine', 0.06, 900), solve: () => chime([523, 659, 784, 1047, 784, 1047], 0.08),
  lever: () => tone(180, 0.1, 'square', 0.05, -60), whoosh: () => tone(300, 0.4, 'sawtooth', 0.03, 400), hurt: () => tone(180, 0.25, 'sawtooth', 0.06, -80),
  battle: () => chime([262, 330, 392, 523, 392, 523, 659], 0.06), levelup: () => chime([523, 659, 784, 1047, 1319], 0.09),
  card: () => tone(660, 0.08, 'square', 0.04, 220), hit: () => tone(160, 0.12, 'square', 0.06, -80), heal: () => chime([659, 880], 0.06, 'triangle'), shieldUp: () => tone(440, 0.15, 'triangle', 0.05, 220),
  win: () => chime([523, 659, 784, 1047, 784, 1047, 1319], 0.1), lose: () => chime([392, 330, 262, 196], 0.18, 'triangle'),
  note0: () => tone(392, 0.35, 'square', 0.05), note1: () => tone(494, 0.35, 'square', 0.05), note2: () => tone(587, 0.35, 'square', 0.05), note3: () => tone(784, 0.35, 'square', 0.05),
  talk: () => chime([600, 760], 0.05, 'triangle', 0.03), buy: () => chime([784, 988], 0.05),
}
// ── chiptune songs: a melody, a bass line and a little drum ──
const N = (n) => n == null ? 0 : 440 * Math.pow(2, (n - 69) / 12)
const SONGS = [
  { tempo: 150, mel: [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74], bass: [48, 48, 55, 55, 50, 50, 57, 57] }, // meadow
  { tempo: 165, mel: [79, 81, 83, 86, 84, 83, 81, 79, 76, 79, 81, 79, 76, 74, 72, null], bass: [43, 43, 48, 48, 45, 45, 50, 50] }, // candy
  { tempo: 130, mel: [69, 70, 73, 74, 76, 74, 73, 70, 69, null, 73, 74, 70, 69, 66, null], bass: [45, 45, 45, 45, 50, 50, 46, 46] }, // desert
  { tempo: 120, mel: [76, null, 79, 83, 81, null, 79, 76, 74, null, 72, 74, 76, null, null, null], bass: [52, 52, 48, 48, 50, 50, 47, 47] }, // snow
  { tempo: 140, mel: [72, 74, 76, 79, 81, 79, 76, 74, 72, 76, 74, 72, 69, 72, 74, null], bass: [48, 53, 55, 53, 48, 53, 55, 53] }, // ocean
  { tempo: 155, mel: [69, 72, 74, 72, 76, 74, 72, 69, 67, 69, 72, 74, 76, 79, 76, 74], bass: [45, 45, 52, 52, 43, 43, 50, 50] }, // jungle
  { tempo: 145, mel: [67, 72, 76, 79, 77, 76, 74, 72, 74, 76, 77, 79, 81, 79, 77, 76], bass: [48, 48, 53, 53, 55, 55, 48, 48] }, // city
  { tempo: 175, mel: [79, 84, 79, 76, 79, 84, 88, 86, 84, 81, 79, 77, 76, 77, 79, null], bass: [48, 55, 48, 55, 53, 60, 55, 62] }, // park
  { tempo: 110, mel: [57, 58, 57, null, 60, 58, 57, 55, 53, null, 55, 57, 52, null, null, null], bass: [33, 33, 34, 34, 36, 36, 34, 34] }, // volcano
  { tempo: 125, mel: [84, 86, 88, 91, 88, 86, 84, 79, 81, 84, 86, 84, 81, 79, 76, null], bass: [48, 48, 53, 53, 55, 55, 52, 52] }, // sky
  { tempo: 105, mel: [57, null, 60, 63, 62, null, 60, 57, 55, null, 57, 58, 57, null, null, null], bass: [33, 33, 36, 36, 31, 31, 34, 34] }, // underground
  { tempo: 190, mel: [76, 76, 79, 76, 81, 79, 76, 74, 76, 79, 83, 81, 79, 76, 74, 72], bass: [40, 52, 40, 52, 43, 55, 45, 57] }, // battle
  { tempo: 200, mel: [64, 67, 70, 73, 76, 73, 70, 67, 66, 69, 72, 75, 78, 75, 72, 69], bass: [28, 40, 28, 40, 30, 42, 31, 43] }, // the Card Master
]
export function setMusic(i) {
  if (song === i) return
  song = i; step = 0; if (timer) clearInterval(timer); timer = null
  if (i == null || !SONGS[i]) return
  const S2 = SONGS[i], ms = 60000 / S2.tempo / 2
  timer = setInterval(() => {
    if (muted || !ctx || ctx.state !== 'running') { step++; return }
    const m = S2.mel[step % S2.mel.length], b = S2.bass[Math.floor(step / 2) % S2.bass.length]
    if (m) tone(N(m), ms / 1000 * 0.9, 'square', 0.022)
    if (step % 2 === 0) tone(N(b), ms / 1000 * 1.8, 'triangle', 0.04)
    if (step % 4 === 2) tone(90, 0.05, 'sawtooth', 0.015, -40)
    step++
  }, ms)
}
export function stopMusic() { if (timer) clearInterval(timer); timer = null; song = null }
