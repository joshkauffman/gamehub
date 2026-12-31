// ── painted backgrounds: a far layer, a middle layer and a few things up close, all gently moving ──
import { blob, poly, ink, dot, washBand } from './art.js'
import { MORE_BACKDROPS } from './bosses2.js'
import { COUNT_BACKDROP } from './bosses3.js'
import { SEA_BACKDROPS } from './bosses4.js'
import { SEA_BACKDROPS_2 } from './bosses5.js'
import { KRAKEN_BACKDROP } from './bosses6.js'

const sway = (t, k = 1) => Math.sin(t * 0.8 + k) * 3
export function drawBackdrop(g, id, t, W = 960) {
  const B = BACKDROPS[id] || MORE_BACKDROPS[id] || SEA_BACKDROPS[id] || SEA_BACKDROPS_2[id] || (id === 'baron' ? COUNT_BACKDROP : id === 'kraken' ? KRAKEN_BACKDROP : null)
  if (B) B(g, t, W)
}
const BACKDROPS = {
  cake(g, t, W) { // a birthday party
    washBand(g, 300, 200, '#f8c8d8', 0.5, W)
    for (let k = 0; k < 6; k++) { const x = 60 + k * 170, y = 120 + Math.sin(t + k) * 12; ink(g, [[x, y + 40], [x + Math.sin(t + k) * 8, y + 130]], 1.5); blob(g, x, y, 26, 32, ['#ff8ab8', '#7ac8ff', '#ffe066', '#9ae06a'][k % 4], { seed: 800 + k, line: 2 }) }
    ink(g, [[0, 40], [240, 80], [480, 46], [720, 84], [960, 40]], 2)
    for (let k = 0; k < 16; k++) { const x = k * 62 + 20, y = 52 + Math.abs(Math.sin(k * 0.8)) * 26; poly(g, x, y, [[-12, 0], [12, 0], [0, 20]], ['#ff6ab0', '#ffd23a', '#5ab8ff'][k % 3], { seed: 810 + k, line: 1.5, wash: false }) }
    poly(g, 200, 470, [[-150, 0], [150, 0], [140, -40], [-140, -40]], '#e8d0b0', { seed: 830 })
  },
  crow(g, t) { // a clock tower in the sky
    washBand(g, 260, 260, '#c8d8e8', 0.5)
    poly(g, 140, 470, [[-60, 0], [60, 0], [50, -340], [-50, -340]], '#b8a898', { seed: 840 })
    poly(g, 140, 130, [[-70, 0], [0, -80], [70, 0]], '#8a5a4a', { seed: 841 })
    blob(g, 140, 200, 44, 44, '#fffdf4', { seed: 842 }); ink(g, [[140, 200], [140 + Math.cos(t) * 30, 200 + Math.sin(t) * 30]], 3); ink(g, [[140, 200], [140, 175]], 4)
    for (let k = 0; k < 4; k++) { const x = 380 + k * 160, y = 90 + (k % 2) * 60; g.save(); g.translate(x, y); g.rotate(t * (k % 2 ? 0.4 : -0.4)); const pts = []; for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2, r = j % 2 ? 22 : 30; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } g.globalAlpha = 0.45; poly(g, 0, 0, pts, '#c8a83a', { seed: 850 + k, line: 2 }); g.restore() }
  },
  cloud(g, t) { // rainy hills
    for (let k = 0; k < 5; k++) blob(g, 100 + k * 220, 440 + sway(t, k), 170, 90, '#8ab08a', { seed: 860 + k, line: 2 })
    g.save(); g.globalAlpha = 0.35; for (let k = 0; k < 40; k++) { const x = (k * 97 + t * 120) % 1000 - 20, y = (k * 53 + t * 380) % 470; ink(g, [[x, y], [x - 6, y + 22]], 1.5, '#5a7ab8', k) } g.restore()
  },
  ship(g, t) { // a night sea with a big moon
    blob(g, 160, 120, 60, 60, '#fff4c8', { seed: 870 })
    for (let k = 0; k < 4; k++) washBand(g, 380 + k * 30, 140, ['#3a5a8a', '#4a6a9a', '#5a7aa8', '#6a8ab8'][k], 0.6)
    for (let k = 0; k < 10; k++) { const x = (k * 110 + t * 20 * (k % 2 ? 1 : -1)) % 1100 - 60; blob(g, x, 400 + (k % 3) * 25 + Math.sin(t * 2 + k) * 4, 50, 12, '#8ab0d8', { seed: 880 + k, line: 1.5 }) }
  },
  coach(g) { // a school gym
    poly(g, 480, 300, [[-480, -300], [480, -300], [480, 170], [-480, 170]], '#e8d8b8', { seed: 890, line: 0 })
    for (let k = 0; k < 4; k++) poly(g, 480, 220 + k * 36, [[-480, 0], [480, 0], [480, 26], [-480, 26]], k % 2 ? '#c89a5a' : '#b88a4a', { seed: 891 + k, line: 2 })
    for (let k = 0; k < 24; k++) blob(g, 30 + k * 40, 206 + (k % 3) * 36, 10, 12, ['#ff8a8a', '#8ab8ff', '#ffd27a', '#9ae08a'][k % 4], { seed: 900 + k, line: 1.5 })
    ink(g, [[110, 470], [110, 120]], 6, '#8a8a98'); poly(g, 110, 110, [[-40, -30], [40, -30], [40, 20], [-40, 20]], '#fffdf4', { seed: 930 }); ink(g, [[90, 130], [130, 130], [124, 160], [96, 160], [90, 130]], 3, '#e8504a')
  },
  chef(g) { // a restaurant kitchen
    for (let y = 40; y < 380; y += 46) for (let x = 0; x < 960; x += 46) poly(g, x + 23, y + 23, [[-21, -21], [21, -21], [21, 21], [-21, 21]], (x / 46 + y / 46) % 2 ? '#f4f0e8' : '#e0e8f0', { seed: x * 3 + y, line: 1, wash: false })
    poly(g, 300, 150, [[-200, 0], [200, 0], [200, 12], [-200, 12]], '#a8784a', { seed: 940 })
    for (let k = 0; k < 6; k++) poly(g, 140 + k * 64, 118, [[-16, 0], [16, 0], [14, -40], [-14, -40]], ['#e8a030', '#9ae06a', '#e85050', '#c8a8f0'][k % 4], { seed: 941 + k, line: 2 })
    for (let k = 0; k < 4; k++) { ink(g, [[560 + k * 70, 30], [560 + k * 70, 80]], 2); blob(g, 560 + k * 70, 100, 24, 18, '#5a5a6a', { seed: 950 + k }) }
  },
  pickle(g, t) { // giant jars in a pickle field
    for (let k = 0; k < 4; k++) { const x = 90 + k * 210, h = 180 + (k % 2) * 60; poly(g, x, 470, [[-60, 0], [60, 0], [60, -h], [-60, -h]], 'rgba(200,230,200,0.55)', { seed: 960 + k }); blob(g, x, 470 - h * 0.5, 30, 60, '#6aa83a', { seed: 965 + k }); poly(g, x, 470 - h, [[-66, 0], [66, 0], [66, -20], [-66, -20]], '#c8c8d0', { seed: 970 + k }) }
    for (let k = 0; k < 30; k++) ink(g, [[k * 34, 470], [k * 34 + sway(t, k), 440]], 3, '#5a8a3a', k)
  },
  gumball(g, t) { // a candy shop
    for (let k = 0; k < 3; k++) poly(g, 480, 120 + k * 110, [[-480, 0], [480, 0], [480, 14], [-480, 14]], '#c89a6a', { seed: 980 + k })
    for (let k = 0; k < 27; k++) { const row = Math.floor(k / 9), x = 50 + (k % 9) * 100, y = 100 + row * 110; poly(g, x, y, [[-20, 0], [20, 0], [18, -40], [-18, -40]], 'rgba(220,240,255,0.7)', { seed: 990 + k, line: 2 }); for (let j = 0; j < 3; j++) dot(g, x - 8 + j * 8, y - 14 - (j % 2) * 10, 5, ['#ff6ab0', '#5ab8ff', '#ffd23a'][(j + k) % 3]) }
    void t
  },
  sun(g, t) { // a hot desert
    for (let k = 0; k < 4; k++) washBand(g, 330 + k * 34, 160, ['#f8d898', '#f0c878', '#e8b868', '#e0a858'][k], 0.6)
    for (const [x, h] of [[120, 120], [380, 90], [700, 140], [880, 100]]) { poly(g, x, 470, [[-10, 0], [10, 0], [10, -h], [-10, -h]], '#5a9a4a', { seed: 1000 + x }); poly(g, x - 18, 470 - h * 0.6, [[-6, 0], [6, 0], [6, -40], [-6, -40]], '#5a9a4a', { seed: 1001 + x }) }
    g.save(); g.globalAlpha = 0.2; for (let k = 0; k < 6; k++) ink(g, [[k * 170, 430], [k * 170 + 20 + Math.sin(t * 3 + k) * 10, 360]], 3, '#ffffff', k); g.restore()
  },
  dog(g, t) { // a spooky graveyard
    blob(g, 800, 110, 56, 56, '#f4f0e0', { seed: 1010 })
    for (let k = 0; k < 6; k++) { const x = 60 + k * 150; poly(g, x, 470, [[-26, 0], [26, 0], [26, -54], [0, -70], [-26, -54]], '#a8a0b0', { seed: 1011 + k }); ink(g, [[x - 10, 430], [x + 10, 430]], 2.5); ink(g, [[x, 420], [x, 444]], 2.5) }
    for (const x of [250, 650]) { ink(g, [[x, 470], [x, 260]], 8, '#4a3a3a'); ink(g, [[x, 320], [x - 60, 270], [x - 80, 280]], 4, '#4a3a3a'); ink(g, [[x, 300], [x + 50, 250]], 4, '#4a3a3a') }
    g.save(); g.globalAlpha = 0.25; for (let k = 0; k < 4; k++) blob(g, (k * 260 + t * 15) % 1100 - 60, 430, 120, 20, '#ffffff', { seed: 1020 + k, line: 0 }); g.restore()
  },
}
