// ── the third island's bosses (Toybox Island), with their forms, backdrops, tips and map icons ──
import { blob, poly, ink, dot, eye, words, washBand } from './art.js'

const R = Math.random
const pink = '#ff6ab0'
const ball = (g, b) => blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : b.color || '#8a5a3a', { seed: b.seed || 7, line: 2.5 })
const aimAt = (B, G, sx, sy, sp) => { const tg = G.target(); const a = Math.atan2((tg ? tg.y - 40 : 430) - sy, (tg ? tg.x : 200) - sx); return [Math.cos(a) * sp, Math.sin(a) * sp] }
const tx = (G, d = 300) => { const tg = G.target(); return tg ? tg.x : d }
// a boss-made walker that marches left
const marcher = (x, draw, o = {}) => ({ x, y: 470, r: 18, hp: 8, vx: -(o.speed || 150), t: 0, update: (e, dt) => { e.t += dt; e.x += e.vx * dt; e.y = 470 - Math.abs(Math.sin(e.t * (o.hop || 8))) * (o.high || 8); if (e.x < -50) e.dead = true }, draw, ...o })
const flyer = (y, draw, o = {}) => ({ x: 1000, y, r: 18, hp: 8, t: 0, base: y, update: (e, dt, G) => { e.t += dt; e.x -= (o.speed || 200) * dt; const tg = G.target(); if (o.home && tg) e.base += Math.sign(tg.y - 20 - e.base) * 90 * dt; e.y = e.base + Math.sin(e.t * 4) * 24; if (e.x < -60) e.dead = true }, draw, ...o })

export const MORE_BOSSES = [
  // ── food: a burger with a big bite ──
  {
    id: 'burger', name: 'Mega Burger', kind: 'Giant food', hp: 720, sky: ['#ffe4c0', '#fff4e4'], intro: 'You want fries with that? TOO BAD!',
    setup(B) { Object.assign(B, { x: 770, y: 470, chipT: 1.4, ringT: 3, bunT: 4, mouth: 0 }) },
    update(B, dt, G) {
      B.chipT -= dt; B.ringT -= dt; B.bunT -= dt; B.mouth = Math.max(0, B.mouth - dt * 24)
      if (B.chipT <= 0) { B.chipT = 1.7 - B.phase * 0.3; B.mouth = 30; for (let k = 0; k < 3; k++) G.bullet({ x: B.x - 100, y: B.y - 140, vx: -(180 + k * 140), vy: -380, grav: 800, r: 14, bounce: 0.6, life: 5, pink: k === 1 && R() < 0.45, draw: pickleChip }) }
      if (B.phase >= 1 && B.ringT <= 0) { B.ringT = 2.4; G.bullet({ x: B.x - 130, y: 448, vx: -400, vy: 0, r: 22, life: 4, draw: onionRing }) }
      if (B.phase === 2 && B.bunT <= 0) { B.bunT = 3.2; const x = tx(G); G.warn({ x, w: 140, t: 1, then: () => { G.bullet({ x, y: -80, vx: 0, vy: 1300, r: 62, life: 0.7, draw: bunSlam }); G.shake(12) } }) }
    },
    draw(g, B, G) {
      const { x, y } = B, m = B.mouth + Math.sin(G.t * 3) * 4
      blob(g, x, y - 36, 125, 38, '#d89a4a', { seed: 1800 })
      blob(g, x, y - 92, 130, 26, '#6a3a22', { seed: 1801 })
      for (let k = 0; k < 5; k++) poly(g, x - 100 + k * 50, y - 110, [[-24, 0], [24, 0], [0, 34]], '#ffc83a', { seed: 1802 + k, line: 2 })
      ink(g, [[x - 130, y - 122], [x - 90, y - 132], [x - 40, y - 120], [x + 10, y - 134], [x + 60, y - 120], [x + 110, y - 132], [x + 130, y - 122]], 12, '#5ab848')
      g.save(); g.translate(0, -m)
      blob(g, x, y - 205, 125, 75, '#e0a050', { seed: 1808 })
      for (let k = 0; k < 9; k++) blob(g, x - 80 + (k * 47) % 160, y - 250 + (k % 3) * 18, 6, 4, '#fff4d8', { seed: 1809 + k, line: 1.2 })
      eye(g, x - 40, y - 200, 16, -1, 0.3, { angry: 0.8, seed: 1820 }); eye(g, x + 22, y - 200, 16, -1, 0.3, { angry: 0.8, seed: 1821 })
      g.restore()
      for (let k = 0; k < 6; k++) poly(g, x - 90 + k * 36, y - 140, [[-8, 0], [8, 0], [0, -14]], '#fffdf4', { seed: 1822 + k, line: 1.5 })
    },
    hits(B) { return [[B.x, B.y - 80, 110], [B.x, B.y - 205 - B.mouth, 100]] },
  },
  // ── food: an ice cream cone ──
  {
    id: 'icecream', name: 'Sundae Sue', kind: 'Giant food', hp: 720, sky: ['#f8d8f0', '#fdf0fa'], intro: 'I scream, you scream... you RUN!', platforms: [[250, 350, 130], [520, 320, 120]],
    setup(B) { Object.assign(B, { x: 780, y: 470, dripT: 1, sprT: 2.5, scoopT: 3, waveT: 4 }) },
    update(B, dt, G) {
      B.dripT -= dt; B.sprT -= dt; B.scoopT -= dt; B.waveT -= dt
      if (B.dripT <= 0) { B.dripT = 1.2 - B.phase * 0.25; for (let k = 0; k < 2; k++) G.bullet({ x: 60 + R() * 600, y: -20, vx: 0, vy: 120, grav: 500, r: 10, pink: R() < 0.2, color: ['#ffb8d8', '#fffdf4', '#8a5a3a'][k % 3], draw: dripDraw }) }
      if (B.sprT <= 0) { B.sprT = 2.6 - B.phase * 0.4; for (let k = 0; k < 7; k++) { const a = Math.PI + (k - 3) * 0.18 - 0.3; G.bullet({ x: B.x - 40, y: B.y - 380, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 6, color: ['#ff6ab0', '#5ab8ff', '#ffd23a', '#7ae05a'][k % 4], draw: sprinkleDraw }) } }
      if (B.phase >= 1 && B.scoopT <= 0) { B.scoopT = 2.8; G.bullet({ x: B.x - 60, y: B.y - 300, vx: -(250 + R() * 200), vy: -260, grav: 800, r: 26, bounce: 0.7, life: 6, pink: R() < 0.3, color: '#ffb8d8', draw: ball }) }
      if (B.phase === 2 && B.waveT <= 0) { B.waveT = 3; G.bullet({ x: B.x - 90, y: 456, vx: -340, vy: 0, r: 20, life: 4, draw: meltWave }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x, y, [[0, 0], [-80, -190], [80, -190]], '#d8a05a', { seed: 1830 })
      for (let k = 0; k < 4; k++) { ink(g, [[x - 70 + k * 30, y - 185], [x - 10 + k * 14, y - 20]], 2, '#a8783a'); ink(g, [[x + 70 - k * 30, y - 185], [x + 10 - k * 14, y - 20]], 2, '#a8783a') }
      blob(g, x, y - 235, 92, 62, '#ffb8d8', { seed: 1831 })
      blob(g, x, y - 310, 80, 56, '#fffdf4', { seed: 1832 })
      blob(g, x, y - 375, 64, 46, '#8a5a3a', { seed: 1833 })
      for (let k = 0; k < 4; k++) blob(g, x - 70 + k * 46, y - 196 + Math.sin(t * 2 + k) * 4, 9, 18, '#ffb8d8', { seed: 1834 + k, line: 2 })
      blob(g, x + 6, y - 430, 18, 18, '#e8304a', { seed: 1838 }); ink(g, [[x + 6, y - 446], [x + 18, y - 470]], 3, '#3a8a2a')
      eye(g, x - 30, y - 316, 14, -1, 0.3, { angry: 0.7, seed: 1839 }); eye(g, x + 22, y - 316, 14, -1, 0.3, { angry: 0.7, seed: 1840 })
      g.beginPath(); g.arc(x - 4, y - 280, 18, Math.PI + 0.3, -0.3); g.lineWidth = 4; g.strokeStyle = '#2a2230'; g.stroke()
    },
    hits(B) { return [[B.x, B.y - 110, 60], [B.x, B.y - 280, 85], [B.x, B.y - 380, 55]] },
  },
  // ── machine: a vacuum cleaner that sucks you in ──
  {
    id: 'vacuum', name: 'Suckzilla the Vacuum', kind: 'Machine', hp: 740, sky: ['#e4dcc8', '#f6f0e4'], intro: 'VRRRRRMMM! Time to clean up... YOU!',
    setup(B) { Object.assign(B, { x: 790, y: 470, bunT: 1.5, pullT: 4, cordT: 3, junkT: 3.5, pulling: 0 }) },
    update(B, dt, G) {
      B.bunT -= dt; B.pullT -= dt; B.cordT -= dt; B.junkT -= dt; B.pulling = Math.max(0, B.pulling - dt)
      if (B.bunT <= 0) { B.bunT = 2.2 - B.phase * 0.4; G.enemy(marcher(B.x - 150, dustBunny, { speed: 170, high: 30, hop: 6 })) }
      if (B.pullT <= 0) { B.pullT = 5 - B.phase * 0.8; B.pulling = 2.4; G.gust(230, 1.8) }
      if (B.phase >= 1 && B.cordT <= 0) { B.cordT = 3.4; G.warn({ y: 452, h: 34, t: 1, horizontal: true, then: () => G.strike(0, 0, { y: 452, h: 34 }) }) }
      if (B.phase === 2 && B.junkT <= 0) { B.junkT = 2.6; for (let k = 0; k < 5; k++) G.bullet({ x: B.x - 120, y: B.y - 60, vx: -(150 + k * 90), vy: -300 - R() * 200, grav: 800, r: 12, bounce: 0.5, life: 5, pink: k === 2, color: ['#e8504a', '#5ab8ff', '#ffd23a', '#7ae05a', '#c85aff'][k], draw: toyBlock }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      if (B.pulling > 0) { g.save(); g.globalAlpha = 0.5; for (let k = 0; k < 6; k++) { const p = ((t * 2 + k / 6) % 1); ink(g, [[x - 140 - p * 500, y - 30 - k * 12], [x - 160 - p * 500, y - 30 - k * 12]], 3, '#8a8a98') } g.restore() }
      poly(g, x - 40, y - 24, [[-110, -26], [70, -26], [70, 24], [-110, 24]], '#5a5a6a', { seed: 1850 })
      for (let k = 0; k < 8; k++) ink(g, [[x - 145 + k * 12, y - 2], [x - 145 + k * 12 + Math.sin(t * 30 + k) * 5, y + 12]], 3, '#ffd23a')
      poly(g, x + 10, y - 50, [[-60, 0], [60, 0], [50, -250], [-50, -250]], '#e8504a', { seed: 1851 })
      blob(g, x + 10, y - 170, 44, 70, '#f4e0c8', { seed: 1852 + (B.pulling > 0 ? 1 : 0), wob: B.pulling > 0 ? 0.2 : 0.06 })
      ink(g, [[x + 10, y - 300], [x + 40, y - 420]], 12, '#5a5a6a'); poly(g, x + 50, y - 430, [[-30, -12], [30, -12], [30, 12], [-30, 12]], '#2a2a3a', { seed: 1854 })
      eye(g, x - 20, y - 250, 15, -1, 0.3, { angry: 0.85, seed: 1855 }); eye(g, x + 34, y - 250, 15, -1, 0.3, { angry: 0.85, seed: 1856 })
      ink(g, [[x + 60, y - 120], [x + 120, y - 60], [x + 110, y]], 5, '#2a2a3a')
    },
    hits(B) { return [[B.x - 40, B.y - 40, 80], [B.x + 10, B.y - 190, 75]] },
  },
  // ── machine: an old TV that changes channels ──
  {
    id: 'tv', name: 'Channel Chaos', kind: 'Machine', hp: 740, sky: ['#d8d0e8', '#f0ecf8'], intro: 'Stay tuned... for your DOOM!',
    setup(B) { Object.assign(B, { x: 770, y: 470, ch: 0, chT: 4.5, fireT: 1, zapT: 2.5, beamT: 4 }) },
    update(B, dt, G) {
      B.chT -= dt; B.fireT -= dt; B.zapT -= dt; B.beamT -= dt
      if (B.chT <= 0) { B.chT = 4.5 - B.phase; B.ch = (B.ch + 1) % 3; G.shake(4) }
      if (B.fireT <= 0) {
        if (B.ch === 0) { B.fireT = 0.5 - B.phase * 0.08; G.bullet({ x: 40 + R() * 640, y: -20, vx: -30, vy: 380, r: 8, pink: R() < 0.15, color: '#5a8aff', draw: rainDrop }) }
        if (B.ch === 1) { B.fireT = 1.4 - B.phase * 0.2; G.bullet({ x: B.x - 120, y: B.y - 250, vx: -(220 + R() * 260), vy: -200, grav: 900, r: 18, bounce: 0.85, life: 6, pink: R() < 0.3, color: '#ffd23a', draw: ball }) }
        if (B.ch === 2) { B.fireT = 1.1 - B.phase * 0.15; const low = R() < 0.5; G.bullet({ x: B.x - 130, y: low ? 448 : 380, vx: -480, vy: 0, r: 14, color: '#fffdf4', draw: sportsBall }) }
      }
      if (B.phase >= 1 && B.zapT <= 0) { B.zapT = 2.6; const [vx, vy] = aimAt(B, G, B.x - 120, B.y - 250, 430); G.bullet({ x: B.x - 120, y: B.y - 250, vx, vy, r: 10, color: '#7ae05a', draw: zap }) }
      if (B.phase === 2 && B.beamT <= 0) { B.beamT = 4; const tg = G.target(), yy = tg && tg.y < 420 ? 380 : 448; G.warn({ y: yy, h: 40, t: 1.1, horizontal: true, then: () => G.strike(0, 0, { y: yy, h: 40 }) }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      for (const s of [-1, 1]) ink(g, [[x + s * 70, y - 140], [x + s * 90, y]], 8, '#5a3a2a')
      poly(g, x, y - 240, [[-140, -110], [140, -110], [140, 100], [-140, 100]], '#a8703a', { seed: 1860 })
      const scr = ['#a8d0f0', '#ffe8a0', '#b8f0b0'][B.ch]
      blob(g, x - 30, y - 240, 90, 78, scr, { seed: 1861 + B.ch, line: 4 })
      g.save(); g.globalAlpha = 0.25; for (let k = 0; k < 8; k++) ink(g, [[x - 110, y - 300 + k * 16 + (t * 60) % 16], [x + 50, y - 300 + k * 16 + (t * 60) % 16]], 2, '#2a2230', k); g.restore()
      eye(g, x - 60, y - 255, 16, -1, 0.3, { angry: 0.8, seed: 1864 }); eye(g, x + 2, y - 255, 16, -1, 0.3, { angry: 0.8, seed: 1865 })
      ink(g, [[x - 60, y - 205], [x - 30, y - 215], [x, y - 205]], 4)
      words(g, ['RAIN', 'TOONS', 'SPORTS'][B.ch], x - 30, y - 300, 18, '#2a2230')
      for (let k = 0; k < 2; k++) blob(g, x + 100, y - 280 + k * 60, 14, 14, '#5a5a6a', { seed: 1866 + k })
      ink(g, [[x - 20, y - 350], [x - 80, y - 440 + Math.sin(t * 3) * 6]], 4, '#5a5a6a'); ink(g, [[x + 20, y - 350], [x + 70, y - 450 + Math.cos(t * 3) * 6]], 4, '#5a5a6a')
    },
    hits(B) { return [[B.x, B.y - 240, 125]] },
  },
  // ── weather: a tornado ──
  {
    id: 'tornado', name: 'Twisty the Tornado', kind: 'Weather', hp: 740, sky: ['#c8ccc0', '#e8eae0'], intro: 'Whoooosh! You are going to OZ... I mean, OUT!',
    setup(B) { Object.assign(B, { x: 760, y: 470, junkT: 1.4, miniT: 3, ringT: 4 }) },
    update(B, dt, G) {
      B.x = 720 + Math.sin(G.t * 0.7) * 130
      B.junkT -= dt; B.miniT -= dt; B.ringT -= dt
      if (B.junkT <= 0) { B.junkT = 1.5 - B.phase * 0.25; const [vx] = aimAt(B, G, B.x, B.y - 300, 360); G.bullet({ x: B.x, y: B.y - 300, vx: Math.min(-120, vx), vy: -260, grav: 700, r: 16, pink: R() < 0.3, spinV: 8, draw: R() < 0.5 ? barrel : leaf }) }
      if (B.phase >= 1 && B.miniT <= 0) { B.miniT = 2.6; G.bullet({ x: B.x - 60, y: 440, vx: -300, vy: 0, r: 24, life: 4, draw: miniTwister }) }
      if (B.phase === 2 && B.ringT <= 0) { B.ringT = 3.2; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + G.t; G.bullet({ x: B.x, y: B.y - 250, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 11, pink: k === 0, draw: leaf }) } }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      for (let k = 0; k < 11; k++) { const yy = y - 10 - k * 36, w = 26 + k * 13; blob(g, x + Math.sin(t * 6 + k * 0.7) * (8 + k * 2), yy, w, 18, k % 2 ? '#9aa0a8' : '#b8bcc0', { seed: 1870 + k, line: 2.5 }) }
      eye(g, x - 32 + Math.sin(t * 6 + 6) * 20, y - 260, 15, -1, 0.3, { angry: 0.8, seed: 1882 }); eye(g, x + 30 + Math.sin(t * 6 + 6) * 20, y - 260, 15, -1, 0.3, { angry: 0.8, seed: 1883 })
      ink(g, [[x - 30 + Math.sin(t * 6 + 5) * 20, y - 210], [x + 30 + Math.sin(t * 6 + 5) * 20, y - 214]], 5)
      for (let k = 0; k < 4; k++) { const a = t * 3 + k * 1.6; leaf(g, { x: x + Math.cos(a) * (120 + k * 20), y: y - 120 - k * 60 + Math.sin(a) * 20, r: 10, t }) }
    },
    hits(B) { return [[B.x, B.y - 120, 60], [B.x, B.y - 290, 110]] },
  },
  // ── nature: a volcano ──
  {
    id: 'volcano', name: 'Mount Grumble', kind: 'Nature', hp: 760, sky: ['#f0c8a8', '#f8e4d4'], intro: 'I have been BOILING for a thousand years!', platforms: [[220, 350, 130], [470, 300, 120]],
    setup(B) { Object.assign(B, { x: 790, y: 470, rockT: 1.4, geyT: 3, rainT: 3, floorT: 5 }) },
    update(B, dt, G) {
      B.rockT -= dt; B.geyT -= dt; B.rainT -= dt; B.floorT -= dt
      if (B.rockT <= 0) { B.rockT = 1.6 - B.phase * 0.3; for (let k = 0; k < 2; k++) G.bullet({ x: B.x, y: B.y - 330, vx: -(160 + R() * 380), vy: -420 - R() * 150, grav: 700, r: 17, pink: R() < 0.25, color: '#5a3a2a', draw: lavaRock }) }
      if (B.geyT <= 0) { B.geyT = 3.4 - B.phase * 0.6; const x = tx(G); G.warn({ x, w: 80, t: 1, then: () => { G.strike(x, 80, { color: '#ff8a2a' }); G.shake(6) } }) }
      if (B.phase >= 1 && B.rainT <= 0) { B.rainT = 2.2; for (let k = 0; k < 3; k++) G.bullet({ x: 40 + R() * 640, y: -30, vx: 0, vy: 320, r: 14, color: '#5a3a2a', draw: lavaRock }) }
      if (B.phase === 2 && B.floorT <= 0) { B.floorT = 5; G.warn({ y: 456, h: 30, t: 1.3, horizontal: true, then: () => G.strike(0, 0, { y: 456, h: 30 }) }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x, y, [[-180, 0], [180, 0], [70, -320], [-70, -320]], '#8a6a5a', { seed: 1890 })
      poly(g, x, y - 320, [[-70, 0], [70, 0], [56, -16], [-56, -16]], '#ff6a2a', { seed: 1891 })
      for (let k = 0; k < 3; k++) ink(g, [[x - 40 + k * 40, y - 320], [x - 50 + k * 45 + Math.sin(t + k) * 4, y - 250 + k * 10], [x - 60 + k * 50, y - 190 + k * 20]], 9, '#ff8a2a')
      for (let k = 0; k < 3; k++) { g.save(); g.globalAlpha = 0.5; blob(g, x + Math.sin(t + k) * 20, y - 360 - ((t * 40 + k * 40) % 120), 26 + k * 6, 20, '#8a8a98', { seed: 1892 + k, line: 1.5 }); g.restore() }
      eye(g, x - 40, y - 190, 17, -1, 0.3, { angry: 0.9, seed: 1895 }); eye(g, x + 30, y - 190, 17, -1, 0.3, { angry: 0.9, seed: 1896 })
      poly(g, x - 5, y - 120, [[-40, 0], [40, 0], [30, 22], [-30, 22]], '#3a1a1a', { seed: 1897 })
    },
    hits(B) { return [[B.x, B.y - 110, 130], [B.x, B.y - 250, 70]] },
  },
  // ── weather: a snowman ──
  {
    id: 'snowman', name: 'Sir Snowsalot', kind: 'Weather', hp: 740, sky: ['#d8e8f8', '#f4f8fc'], intro: 'Chill out. PERMANENTLY!',
    setup(B) { Object.assign(B, { x: 780, y: 470, snowT: 1.2, iceT: 3, rollT: 3.5, blizT: 5 }) },
    update(B, dt, G) {
      B.snowT -= dt; B.iceT -= dt; B.rollT -= dt; B.blizT -= dt
      if (B.snowT <= 0) { B.snowT = 1.3 - B.phase * 0.25; const tg = G.target(), d = Math.max(150, B.x - (tg ? tg.x : 300)); G.bullet({ x: B.x - 80, y: B.y - 260, vx: -d * 0.9, vy: -420, grav: 820, r: 14, pink: R() < 0.3, color: '#fffdf4', draw: ball }) }
      if (B.iceT <= 0) { B.iceT = 3 - B.phase * 0.5; for (const x of [tx(G), 60 + R() * 600]) G.warn({ x, w: 50, t: 0.9, then: () => G.bullet({ x, y: -20, vx: 0, vy: 900, r: 12, life: 1, draw: icicle }) }) }
      if (B.phase >= 1 && B.rollT <= 0) { B.rollT = 3.6; G.bullet({ x: B.x - 120, y: 428, vx: -300, vy: 0, r: 42, life: 5, color: '#fffdf4', spinV: -6, draw: bigSnowball }) }
      if (B.phase === 2 && B.blizT <= 0) { B.blizT = 5; G.gust(-200, 2.4); for (let k = 0; k < 8; k++) G.bullet({ x: 980, y: 120 + R() * 340, vx: -380 - R() * 150, vy: 30, r: 7, color: '#fffdf4', draw: flake }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      blob(g, x, y - 80, 95, 82, '#fffdf4', { seed: 1900 }); blob(g, x, y - 215, 70, 62, '#fffdf4', { seed: 1901 }); blob(g, x, y - 320, 52, 48, '#fffdf4', { seed: 1902 })
      for (let k = 0; k < 3; k++) dot(g, x - 8, y - 245 + k * 30, 6)
      poly(g, x, y - 272, [[-56, -8], [56, -8], [60, 14], [-60, 14]], '#e8304a', { seed: 1903 }); poly(g, x + 30, y - 262, [[-12, 0], [12, 0], [18, 60], [-4, 60]], '#e8304a', { seed: 1904 })
      poly(g, x, y - 368, [[-60, 0], [60, 0], [60, -10], [-60, -10]], '#2a2230', { seed: 1905 }); poly(g, x, y - 378, [[-36, 0], [36, 0], [36, -60], [-36, -60]], '#2a2230', { seed: 1906 })
      eye(g, x - 22, y - 330, 11, -1, 0.3, { angry: 0.8, seed: 1907 }); eye(g, x + 16, y - 330, 11, -1, 0.3, { angry: 0.8, seed: 1908 })
      poly(g, x - 8, y - 312, [[0, -6], [-44, 0], [0, 6]], '#ff8a2a', { seed: 1909 })
      ink(g, [[x - 60, y - 220], [x - 130, y - 270 + Math.sin(t * 4) * 10], [x - 150, y - 290]], 5, '#6a4a2a'); ink(g, [[x + 60, y - 220], [x + 130, y - 250], [x + 145, y - 230]], 5, '#6a4a2a')
    },
    hits(B) { return [[B.x, B.y - 80, 90], [B.x, B.y - 215, 65], [B.x, B.y - 320, 48]] },
  },
  // ── monster: an octopus ──
  {
    id: 'octo', name: 'Inky the Octopus', kind: 'Monster', hp: 760, sky: ['#b8d8e8', '#e4f2f8'], intro: 'Eight arms. Zero hugs. ALL the ink!',
    setup(B) { Object.assign(B, { x: 770, y: 470, inkT: 1.3, slamT: 3, bubT: 2 }) },
    update(B, dt, G) {
      B.inkT -= dt; B.slamT -= dt; B.bubT -= dt
      if (B.inkT <= 0) { B.inkT = 1.6 - B.phase * 0.3; for (const d of [-0.2, 0, 0.2]) { const [vx, vy] = aimAt(B, G, B.x - 80, B.y - 240, 380); const a = Math.atan2(vy, vx) + d; G.bullet({ x: B.x - 80, y: B.y - 240, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 12, pink: d === 0 && R() < 0.3, color: '#3a2a5a', draw: inkBlob }) } }
      if (B.slamT <= 0) { B.slamT = 3.2 - B.phase * 0.6; const x = tx(G); G.warn({ x, w: 90, t: 1, then: () => { G.strike(x, 90, { color: '#9a5aba' }); G.shake(8) } }) }
      if (B.phase >= 1 && B.bubT <= 0) { B.bubT = 1.2; G.bullet({ x: 40 + R() * 620, y: 490, vx: 0, vy: -110, r: 16, life: 6, pink: R() < 0.35, color: '#a8d8f8', draw: bubble }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      for (let k = 0; k < 6; k++) { const s = k - 2.5, w = Math.sin(t * 3 + k) * 20; ink(g, [[x + s * 30, y - 170], [x + s * 50 + w, y - 90], [x + s * 60 - w, y - 20], [x + s * 75, y - 10]], 22, '#9a5aba') }
      blob(g, x, y - 270, 125, 115, '#9a5aba', { seed: 1910 })
      for (let k = 0; k < 5; k++) blob(g, x - 60 + k * 30, y - 330 + (k % 2) * 30, 10, 10, '#c88ae0', { seed: 1911 + k, line: 1.5 })
      eye(g, x - 45, y - 255, 22, -1, 0.3, { angry: 0.7, seed: 1916 }); eye(g, x + 30, y - 255, 22, -1, 0.3, { angry: 0.7, seed: 1917 })
      blob(g, x - 10, y - 200, 18, 12, '#5a2a7a', { seed: 1918 })
    },
    hits(B) { return [[B.x, B.y - 270, 115], [B.x, B.y - 90, 70]] },
  },
  // ── monster: a dragon ──
  {
    id: 'dragon', name: 'Smolder the Dragon', kind: 'Monster', hp: 780, sky: ['#e8d0c0', '#f6ece4'], intro: 'I was having a NAP. Now you will pay!',
    setup(B) { Object.assign(B, { x: 780, y: 470, fbT: 1.5, breathT: 3.5, flapT: 4, rainT: 3 }) },
    update(B, dt, G) {
      B.fbT -= dt; B.breathT -= dt; B.flapT -= dt; B.rainT -= dt
      if (B.fbT <= 0) { B.fbT = 1.6 - B.phase * 0.3; G.bullet({ x: B.x - 130, y: B.y - 300, vx: -(250 + R() * 250), vy: -150, grav: 600, r: 16, pink: R() < 0.3, color: '#ff8a2a', draw: fireball }) }
      if (B.breathT <= 0) { B.breathT = 3.6 - B.phase * 0.6; const yy = R() < 0.5 ? 448 : 380; G.warn({ y: yy, h: 44, t: 1.1, horizontal: true, then: () => G.strike(0, 0, { y: yy, h: 44 }) }) }
      if (B.phase >= 1 && B.flapT <= 0) { B.flapT = 5; G.gust(-240, 1.4) }
      if (B.phase === 2 && B.rainT <= 0) { B.rainT = 2.4; for (let k = 0; k < 5; k++) G.bullet({ x: 40 + k * 140 + R() * 60, y: -30, vx: 0, vy: 340, r: 13, color: '#ff8a2a', draw: fireball }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, flap = Math.sin(t * 4) * 30
      poly(g, x + 40, y - 200, [[0, 0], [160, -120 - flap], [200, -20 - flap], [120, 30]], '#7a3a2a', { seed: 1920 })
      ink(g, [[x + 80, y - 60], [x + 180, y - 40], [x + 220, y - 90]], 22, '#3a8a4a'); poly(g, x + 226, y - 98, [[0, -14], [20, 0], [0, 14]], '#3a8a4a', { seed: 1921 })
      blob(g, x + 20, y - 120, 105, 95, '#3a8a4a', { seed: 1922 }); blob(g, x - 10, y - 110, 60, 70, '#c8e0a0', { seed: 1923 })
      for (const s of [-1, 1]) ink(g, [[x + s * 50, y - 40], [x + s * 60, y]], 20, '#3a8a4a')
      ink(g, [[x - 20, y - 200], [x - 60, y - 260], [x - 70, y - 290]], 34, '#3a8a4a')
      blob(g, x - 90, y - 300, 62, 42, '#3a8a4a', { seed: 1924 })
      for (const s of [0, 1]) poly(g, x - 70 + s * 34, y - 336, [[-8, 0], [8, 0], [4, -30]], '#fff4d8', { seed: 1925 + s })
      eye(g, x - 100, y - 312, 13, -1, 0.2, { angry: 0.9, seed: 1927 })
      dot(g, x - 140, y - 296, 4); for (let k = 0; k < 3; k++) { g.save(); g.globalAlpha = 0.4; blob(g, x - 160 - k * 16, y - 300 - ((t * 30 + k * 12) % 40), 8, 6, '#8a8a98', { seed: 1928 + k, line: 1 }); g.restore() }
      for (let k = 0; k < 4; k++) poly(g, x - 120 + k * 12, y - 280, [[-4, 0], [4, 0], [0, 10]], '#fffdf4', { seed: 1932 + k, line: 1.2 })
    },
    hits(B) { return [[B.x + 20, B.y - 120, 95], [B.x - 90, B.y - 300, 55]] },
  },
  // ── normal guy: a stage magician ──
  {
    id: 'magician', name: 'The Great Presto', kind: 'Normal guy', hp: 740, sky: ['#d8c0d0', '#f0e4ec'], intro: 'For my next trick... I make YOU disappear!',
    setup(B) { Object.assign(B, { x: 780, y: 470, cardT: 1.3, rabT: 2.5, doveT: 3, swordT: 4, tpT: 6, puff: 0 }) },
    update(B, dt, G) {
      B.cardT -= dt; B.rabT -= dt; B.doveT -= dt; B.swordT -= dt; B.tpT -= dt; B.puff = Math.max(0, B.puff - dt)
      if (B.cardT <= 0) { B.cardT = 1.6 - B.phase * 0.3; for (let k = -2; k <= 2; k++) { const [vx, vy] = aimAt(B, G, B.x - 60, B.y - 200, 400); const a = Math.atan2(vy, vx) + k * 0.12; G.bullet({ x: B.x - 60, y: B.y - 200, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, r: 10, pink: k === 0 && R() < 0.35, draw: card }) } }
      if (B.rabT <= 0) { B.rabT = 3 - B.phase * 0.5; G.enemy(marcher(B.x - 90, bunny, { speed: 180, high: 40, hop: 5, hp: 10 })) }
      if (B.phase >= 1 && B.doveT <= 0) { B.doveT = 2.6; for (let k = 0; k < 3; k++) G.bullet({ x: 1000 + k * 60, y: 160 + R() * 280, vx: -330, vy: 0, r: 13, draw: dove }) }
      if (B.phase >= 1 && B.tpT <= 0) { B.tpT = 6; B.puff = 0.5; B.x = B.x > 700 ? 640 : 800; G.shake(4) }
      if (B.phase === 2 && B.swordT <= 0) { B.swordT = 3.4; for (const x of [tx(G), 80 + R() * 500, 80 + R() * 500]) G.warn({ x, w: 46, t: 1, then: () => G.bullet({ x, y: -30, vx: 0, vy: 1000, r: 14, life: 1, draw: sword }) }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      if (B.puff > 0) for (let k = 0; k < 6; k++) blob(g, x + Math.cos(k) * 60, y - 150 + Math.sin(k * 2) * 80, 40, 30, 'rgba(255,255,255,0.8)', { seed: 1940 + k, line: 1.5 })
      poly(g, x, y - 40, [[-90, 40], [90, 40], [40, -200], [-40, -200]], '#8a1a3a', { seed: 1946 })
      for (const s of [-1, 1]) ink(g, [[x + s * 18, y - 60], [x + s * 22, y]], 12)
      poly(g, x, y - 140, [[-40, 60], [40, 60], [34, -80], [-34, -80]], '#2a2230', { seed: 1947 })
      poly(g, x, y - 200, [[-10, 0], [10, 0], [0, 40]], '#fffdf4', { seed: 1948 })
      blob(g, x, y - 255, 40, 44, '#f0c8a0', { seed: 1949 })
      blob(g, x - 6, y - 232, 26, 8, '#2a2230', { seed: 1950, line: 2 })
      eye(g, x - 16, y - 262, 8, -1, 0.2, { angry: 0.6, seed: 1951 }); eye(g, x + 8, y - 262, 8, -1, 0.2, { angry: 0.6, seed: 1952 })
      poly(g, x, y - 296, [[-56, 0], [56, 0], [56, -8], [-56, -8]], '#2a2230', { seed: 1953 }); poly(g, x, y - 302, [[-34, 0], [34, 0], [34, -70], [-34, -70]], '#2a2230', { seed: 1954 }); poly(g, x, y - 318, [[-34, 0], [34, 0], [34, -10], [-34, -10]], '#e8304a', { seed: 1955 })
      ink(g, [[x - 40, y - 180], [x - 90, y - 210 + Math.sin(t * 5) * 10]], 9, '#2a2230'); ink(g, [[x - 90, y - 210 + Math.sin(t * 5) * 10], [x - 140, y - 250 + Math.sin(t * 5) * 14]], 5); dot(g, x - 142, y - 252 + Math.sin(t * 5) * 14, 6, '#fffdf4')
      ink(g, [[x + 40, y - 180], [x + 70, y - 120]], 9, '#2a2230')
    },
    hits(B) { return [[B.x, B.y - 130, 70], [B.x, B.y - 260, 48]] },
  },
  // ── normal guy: a strict substitute teacher ──
  {
    id: 'teacher', name: 'Mrs. Crabapple the Substitute', kind: 'Normal guy', hp: 740, sky: ['#e0e8d0', '#f4f8ec'], intro: 'Pop quiz! Question one: how fast can you DODGE?',
    setup(B) { Object.assign(B, { x: 780, y: 470, chalkT: 1, planeT: 2.5, rulerT: 3, quizT: 4 }) },
    update(B, dt, G) {
      B.chalkT -= dt; B.planeT -= dt; B.rulerT -= dt; B.quizT -= dt
      if (B.chalkT <= 0) { B.chalkT = 1.1 - B.phase * 0.2; const [vx, vy] = aimAt(B, G, B.x - 80, B.y - 220, 520); G.bullet({ x: B.x - 80, y: B.y - 220, vx, vy, r: 8, pink: R() < 0.2, draw: chalk }) }
      if (B.planeT <= 0) { B.planeT = 2.8 - B.phase * 0.4; for (let k = 0; k < 3; k++) G.bullet({ x: B.x - 70, y: B.y - 160 - k * 50, vx: -260, vy: 0, r: 12, t: k, draw: paperPlane, update: (b, d2) => { b.y += Math.sin(b.t * 4) * 120 * d2 } }) }
      if (B.phase >= 1 && B.rulerT <= 0) { B.rulerT = 3.4; G.warn({ y: 452, h: 34, t: 1, horizontal: true, then: () => G.strike(0, 0, { y: 452, h: 34 }) }) }
      if (B.phase === 2 && B.quizT <= 0) { B.quizT = 3; const good = Math.floor(R() * 3); for (let k = 0; k < 3; k++) G.bullet({ x: 120 + k * 220 + R() * 60, y: -30, vx: 0, vy: 220, r: 22, letter: 'ABC'[k], pink: k === good, draw: quizLetter }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x, y - 20, [[-60, 20], [60, 20], [44, -120], [-44, -120]], '#5a7a5a', { seed: 1960 })
      for (const s of [-1, 1]) ink(g, [[x + s * 16, y - 10], [x + s * 18, y]], 10)
      poly(g, x, y - 160, [[-46, 40], [46, 40], [38, -70], [-38, -70]], '#c87a8a', { seed: 1961 })
      blob(g, x, y - 260, 40, 44, '#f0c8a0', { seed: 1962 })
      blob(g, x + 4, y - 312, 30, 22, '#8a8a98', { seed: 1963 }); blob(g, x + 4, y - 340, 18, 16, '#8a8a98', { seed: 1964 })
      for (const s of [-1, 1]) { g.beginPath(); g.arc(x - 6 + s * 16, y - 266, 12, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = '#2a2230'; g.stroke() }
      dot(g, x - 24, y - 266, 4); dot(g, x + 8, y - 266, 4); ink(g, [[x - 28, y - 280], [x - 12, y - 276]], 3); ink(g, [[x + 4, y - 276], [x + 20, y - 280]], 3)
      ink(g, [[x - 16, y - 236], [x + 4, y - 238]], 3)
      ink(g, [[x - 40, y - 190], [x - 80, y - 230 + Math.sin(t * 5) * 8]], 9, '#c87a8a')
      g.save(); g.translate(x - 84, y - 236 + Math.sin(t * 5) * 8); g.rotate(-0.8 + Math.sin(t * 5) * 0.2); poly(g, 0, -40, [[-7, 40], [7, 40], [7, -40], [-7, -40]], '#ffd23a', { seed: 1965 }); g.restore()
      ink(g, [[x + 40, y - 190], [x + 60, y - 130]], 9, '#c87a8a')
    },
    hits(B) { return [[B.x, B.y - 110, 70], [B.x, B.y - 270, 50]] },
  },
  // ── flying: a UFO ──
  {
    id: 'ufo', name: 'Zib from Planet Zorp', kind: 'Flying alien', fly: true, hp: 720, sky: ['#2a2a4a', '#5a5a8a'], intro: 'Greetings, Earth doodle. Prepare to be... BEAMED!',
    setup(B) { Object.assign(B, { x: 780, y: 240, laserT: 1, alienT: 2.5, beamT: 3, ringT: 4 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.y += (((tg?.y ?? 260) - 40) - B.y) * Math.min(1, dt * 0.8); B.x = 780 + Math.sin(G.t * 1.1) * 60
      B.laserT -= dt; B.alienT -= dt; B.beamT -= dt; B.ringT -= dt
      if (B.laserT <= 0) { B.laserT = 0.9 - B.phase * 0.15; const [vx, vy] = aimAt(B, G, B.x - 90, B.y, 520); G.bullet({ x: B.x - 90, y: B.y, vx, vy, r: 8, pink: R() < 0.15, color: '#7ae05a', draw: zap }) }
      if (B.alienT <= 0) { B.alienT = 3; G.enemy(flyer(80 + R() * 380, alien, { speed: 220, home: true })) }
      if (B.phase >= 1 && B.beamT <= 0) { B.beamT = 3; const x = tx(G); G.warn({ x, w: 90, t: 1, then: () => G.strike(x, 90, { color: '#7ae05a' }) }) }
      if (B.phase === 2 && B.ringT <= 0) { B.ringT = 3; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; G.bullet({ x: B.x, y: B.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 10, pink: k === 6, color: '#c85aff', draw: ball }) } }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      blob(g, x, y - 40, 60, 50, 'rgba(200,240,255,0.75)', { seed: 1970 })
      blob(g, x, y - 34, 26, 30, '#7ae05a', { seed: 1971 }); eye(g, x - 6, y - 44, 12, -1, 0.2, { angry: 0.6, seed: 1972 })
      for (const s of [-1, 1]) { ink(g, [[x + s * 10, y - 62], [x + s * 22, y - 90]], 3, '#5ab848'); dot(g, x + s * 22, y - 92, 5, '#5ab848') }
      blob(g, x, y + 4, 140, 34, '#a8a8b8', { seed: 1973 })
      for (let k = 0; k < 6; k++) dot(g, x - 100 + k * 40, y + 8, 7, Math.floor(t * 6 + k) % 2 ? '#ffd23a' : '#ff6ab0')
      g.save(); g.globalAlpha = 0.3; poly(g, x, y + 30, [[-40, 0], [40, 0], [70, 80], [-70, 80]], '#b8ffb0', { seed: 1974, line: 0 }); g.restore()
    },
    hits(B) { return [[B.x, B.y - 10, 100]] },
  },
  // ── flying: a giant bumblebee ──
  {
    id: 'bee', name: 'Bumble Bertha', kind: 'Flying bug', fly: true, hp: 720, sky: ['#f8f0c0', '#fdfae4'], intro: 'Bzzz! This is MY garden, buzz off!',
    setup(B) { Object.assign(B, { x: 770, y: 240, stingT: 1.2, honeyT: 3, workT: 2.5, swirlT: 4 }) },
    update(B, dt, G) {
      B.x = 770 + Math.sin(G.t * 0.9) * 70; B.y = 250 + Math.sin(G.t * 1.6) * 130
      B.stingT -= dt; B.honeyT -= dt; B.workT -= dt; B.swirlT -= dt
      if (B.stingT <= 0) { B.stingT = 1.3 - B.phase * 0.25; for (let k = 0; k < 3; k++) setTimeout(() => { const [vx, vy] = aimAt(B, G, B.x - 100, B.y + 20, 500); G.bullet({ x: B.x - 100, y: B.y + 20, vx, vy, r: 8, draw: stinger }) }, k * 120) }
      if (B.honeyT <= 0) { B.honeyT = 2.6; G.bullet({ x: B.x - 90, y: B.y, vx: -160, vy: (R() - 0.5) * 80, r: 30, life: 8, pink: R() < 0.4, color: '#ffb02a', draw: honey }) }
      if (B.phase >= 1 && B.workT <= 0) { B.workT = 2.2; G.enemy(flyer(80 + R() * 380, workerBee, { speed: 240, home: true })) }
      if (B.phase === 2 && B.swirlT <= 0) { B.swirlT = 3.2; for (let k = 0; k < 14; k++) setTimeout(() => { const a = Math.PI * 0.6 + k * 0.45; G.bullet({ x: B.x, y: B.y, vx: Math.cos(a) * 280 - 120, vy: Math.sin(a) * 280, r: 8, pink: k === 7, color: '#ffe03a', draw: ball }) }, k * 60) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      g.save(); g.globalAlpha = 0.6; for (const s of [-1, 1]) blob(g, x + 20 + s * 10, y - 80 - Math.abs(Math.sin(t * 30)) * 20, 50, 30, '#e8f4ff', { seed: 1980 + s, rot: s * 0.4, line: 2 }); g.restore()
      blob(g, x + 30, y, 110, 75, '#ffd23a', { seed: 1982 })
      for (let k = 0; k < 3; k++) poly(g, x + 0 + k * 45, y, [[-12, -70], [12, -70], [12, 70], [-12, 70]], '#2a2230', { seed: 1983 + k, line: 1 })
      poly(g, x + 150, y, [[0, -10], [40, 0], [0, 10]], '#2a2230', { seed: 1986 })
      blob(g, x - 80, y - 10, 50, 46, '#2a2230', { seed: 1987 })
      eye(g, x - 96, y - 18, 14, -1, 0.2, { angry: 0.8, seed: 1988 }); eye(g, x - 64, y - 18, 14, -1, 0.2, { angry: 0.8, seed: 1989 })
      for (const s of [-1, 1]) { ink(g, [[x - 80 + s * 14, y - 50], [x - 90 + s * 26, y - 86]], 3); dot(g, x - 90 + s * 26, y - 88, 6) }
      for (let k = 0; k < 5; k++) blob(g, x - 80 + Math.cos(k * 1.26) * 26, y - 62 + Math.sin(k * 1.26) * 10, 10, 8, '#ff6ab0', { seed: 1990 + k, line: 1.5 })
    },
    hits(B) { return [[B.x + 30, B.y, 100], [B.x - 80, B.y - 10, 50]] },
  },
]

// ── attack drawings ──
function pickleChip(g, b) { blob(g, b.x, b.y, b.r, b.r * 0.8, b.pink ? pink : '#7ab848', { seed: 2000, line: 2 }); dot(g, b.x - 4, b.y - 2, 2.5, '#c8e8a0'); dot(g, b.x + 4, b.y + 3, 2.5, '#c8e8a0') }
function onionRing(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(-b.t * 10); g.beginPath(); g.arc(0, 0, b.r - 5, 0, Math.PI * 2); g.lineWidth = 12; g.strokeStyle = '#2a2230'; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#e8b060'; g.stroke(); g.restore() }
function bunSlam(g, b) { blob(g, b.x, b.y, 70, 44, '#e0a050', { seed: 2001 }); for (let k = 0; k < 5; k++) blob(g, b.x - 40 + k * 20, b.y - 20 + (k % 2) * 10, 5, 3, '#fff4d8', { seed: 2002 + k, line: 1 }) }
function dripDraw(g, b) { blob(g, b.x, b.y, 8, 12, b.pink ? pink : b.color, { seed: 2010, line: 2 }) }
function sprinkleDraw(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 8); poly(g, 0, 0, [[-3, -8], [3, -8], [3, 8], [-3, 8]], b.color, { seed: 2011, line: 1.5, wash: false }); g.restore() }
function meltWave(g, b) { blob(g, b.x, b.y + 6, 30, 16, '#ffb8d8', { seed: 2012 }); blob(g, b.x + 20, b.y + 10, 20, 10, '#fffdf4', { seed: 2013, line: 1.5 }) }
function dustBunny(g, e) { blob(g, e.x, e.y - 18, 20, 17, '#a8a0a0', { seed: 2020, wob: 0.25 }); for (const s of [-1, 1]) blob(g, e.x + s * 8, e.y - 38, 5, 11, '#a8a0a0', { seed: 2021 + s, line: 2 }); dot(g, e.x - 6, e.y - 20, 3); dot(g, e.x + 4, e.y - 20, 3) }
function toyBlock(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 6); poly(g, 0, 0, [[-12, -12], [12, -12], [12, 12], [-12, 12]], b.pink ? pink : b.color, { seed: 2025 }); dot(g, -4, -4, 3, '#fffdf4'); dot(g, 4, -4, 3, '#fffdf4'); g.restore() }
function rainDrop(g, b) { blob(g, b.x, b.y, 5, 10, b.pink ? pink : '#5a8aff', { seed: 2030, line: 1.5, wash: false }) }
function sportsBall(g, b) { blob(g, b.x, b.y, b.r, b.r, '#fffdf4', { seed: 2031 }); ink(g, [[b.x - 8, b.y - 8], [b.x + 8, b.y + 8]], 2, '#e8304a'); ink(g, [[b.x + 8, b.y - 8], [b.x - 8, b.y + 8]], 2, '#e8304a') }
function zap(g, b) { ink(g, [[b.x - 14, b.y], [b.x - 4, b.y - 6], [b.x + 4, b.y + 6], [b.x + 14, b.y]], 5, b.pink ? pink : b.color || '#7ae05a') }
function barrel(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 7); poly(g, 0, 0, [[-12, -16], [12, -16], [14, 16], [-14, 16]], b.pink ? pink : '#a8703a', { seed: 2035 }); ink(g, [[-13, -4], [13, -4]], 2); ink(g, [[-13, 6], [13, 6]], 2); g.restore() }
function leaf(g, b) { g.save(); g.translate(b.x, b.y); g.rotate((b.t || 0) * 5); blob(g, 0, 0, b.r || 10, (b.r || 10) * 0.5, b.pink ? pink : '#7aa83a', { seed: 2036, line: 1.8 }); g.restore() }
function miniTwister(g, b) { for (let k = 0; k < 5; k++) blob(g, b.x + Math.sin(b.t * 14 + k) * 6, b.y + 18 - k * 12, 8 + k * 5, 6, '#9aa0a8', { seed: 2037 + k, line: 1.8 }) }
function lavaRock(g, b) { blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : '#5a3a2a', { seed: 2045, wob: 0.2 }); blob(g, b.x - 3, b.y - 3, b.r * 0.45, b.r * 0.4, '#ff8a2a', { seed: 2046, line: 0 }) }
function icicle(g, b) { poly(g, b.x, b.y, [[-10, -26], [10, -26], [0, 26]], '#c8e8ff', { seed: 2050 }) }
function bigSnowball(g, b) { blob(g, b.x, b.y, b.r, b.r, '#fffdf4', { seed: 2051 }); g.save(); g.translate(b.x, b.y); g.rotate(-b.t * 7); ink(g, [[-20, -10], [10, -24]], 2, '#c8d8e8'); ink(g, [[0, 14], [24, 4]], 2, '#c8d8e8'); g.restore() }
function flake(g, b) { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI; ink(g, [[b.x - Math.cos(a) * 7, b.y - Math.sin(a) * 7], [b.x + Math.cos(a) * 7, b.y + Math.sin(a) * 7]], 2, '#ffffff') } }
function inkBlob(g, b) { blob(g, b.x, b.y, b.r, b.r * 0.85, b.pink ? pink : '#3a2a5a', { seed: 2055, wob: 0.22 }) }
function bubble(g, b) { g.save(); g.globalAlpha = 0.85; blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : 'rgba(200,235,255,0.6)', { seed: 2056, line: 2 }); g.restore(); dot(g, b.x - 5, b.y - 5, 3, '#ffffff') }
function fireball(g, b) { blob(g, b.x, b.y, b.r * 1.2, b.r, b.pink ? pink : '#ff8a2a', { seed: 2060 }); blob(g, b.x + 3, b.y, b.r * 0.6, b.r * 0.5, '#ffe03a', { seed: 2061, line: 0 }) }
function card(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 9); poly(g, 0, 0, [[-8, -12], [8, -12], [8, 12], [-8, 12]], b.pink ? pink : '#fffdf4', { seed: 2065, line: 2 }); dot(g, 0, 0, 3.5, '#e8304a'); g.restore() }
function bunny(g, e) { blob(g, e.x, e.y - 18, 18, 16, '#fffdf4', { seed: 2066 }); for (const s of [-1, 1]) blob(g, e.x + s * 6, e.y - 42, 5, 14, '#fffdf4', { seed: 2067 + s, line: 2 }); eye(g, e.x - 6, e.y - 22, 4, -1, 0, { angry: 0.7, seed: 2069 }); eye(g, e.x + 4, e.y - 22, 4, -1, 0, { angry: 0.7, seed: 2070 }) }
function dove(g, b) { blob(g, b.x, b.y, 16, 10, '#fffdf4', { seed: 2071 }); ink(g, [[b.x - 4, b.y - 4], [b.x + 6, b.y - 18 - Math.abs(Math.sin(b.t * 14)) * 8]], 4, '#fffdf4'); dot(g, b.x - 12, b.y - 3, 2) }
function sword(g, b) { poly(g, b.x, b.y, [[-5, -40], [5, -40], [5, 20], [0, 34], [-5, 20]], '#c8c8d8', { seed: 2072 }); poly(g, b.x, b.y - 40, [[-16, 0], [16, 0], [16, -6], [-16, -6]], '#c8a83a', { seed: 2073 }) }
function chalk(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 14); poly(g, 0, 0, [[-12, -3], [12, -3], [12, 3], [-12, 3]], b.pink ? pink : '#fffdf4', { seed: 2075, line: 1.5 }); g.restore() }
function paperPlane(g, b) { poly(g, b.x, b.y, [[16, 0], [-14, -8], [-8, 0], [-14, 8]], '#fffdf4', { seed: 2076, line: 2 }) }
function quizLetter(g, b) { blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : '#fffdf4', { seed: 2077 }); words(g, b.letter, b.x, b.y + 2, 26, b.pink ? '#fffdf4' : '#2a2230') }
function alien(g, e) { blob(g, e.x, e.y - 16, 16, 18, '#7ae05a', { seed: 2080 }); eye(g, e.x - 2, e.y - 20, 7, -1, 0, { angry: 0.5, seed: 2081 }); blob(g, e.x, e.y - 2, 22, 7, '#a8a8b8', { seed: 2082, line: 1.5 }) }
function stinger(g, b) { poly(g, b.x, b.y, [[-12, -3], [12, 0], [-12, 3]], '#2a2230', { seed: 2085, line: 1 }) }
function honey(g, b) { blob(g, b.x, b.y, b.r, b.r * 0.85, b.pink ? pink : '#ffb02a', { seed: 2086, wob: 0.18 }); blob(g, b.x - 8, b.y - 8, 6, 5, '#ffe8a0', { seed: 2087, line: 0 }) }
function workerBee(g, e) { blob(g, e.x, e.y - 16, 16, 12, '#ffd23a', { seed: 2088 }); ink(g, [[e.x - 2, e.y - 28], [e.x - 2, e.y - 4]], 4); g.save(); g.globalAlpha = 0.6; blob(g, e.x + 2, e.y - 32 - Math.abs(Math.sin(e.t * 30)) * 6, 9, 6, '#e8f4ff', { seed: 2089, line: 1.5 }); g.restore() }

// ── their transformations (merged into FORMS) ──
const helper = (draw, hp = 10, speed = 150) => ({ draw, hp, speed })
const walkFace = (g, e) => { eye(g, e.x - 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 2100 }); eye(g, e.x + 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 2101 }) }
const friesKid = (g, e) => { poly(g, e.x, e.y - 10, [[-14, 0], [14, 0], [12, -22], [-12, -22]], '#e8304a', { seed: 2110 }); for (let k = 0; k < 4; k++) poly(g, e.x - 9 + k * 6, e.y - 32, [[-2.5, 0], [2.5, 0], [2.5, -18], [-2.5, -18]], '#ffd23a', { seed: 2111 + k, line: 1.2 }); walkFace(g, e) }
const coneKid = (g, e) => { poly(g, e.x, e.y, [[0, 0], [-12, -26], [12, -26]], '#d8a05a', { seed: 2115 }); blob(g, e.x, e.y - 32, 14, 12, '#ffb8d8', { seed: 2116 }); walkFace(g, e) }
const sockKid = (g, e) => { poly(g, e.x, e.y - 20, [[-8, -18], [8, -18], [8, 8], [18, 8], [18, 18], [-8, 18]], '#5ab8ff', { seed: 2117 }); walkFace(g, e) }
const remoteKid = (g, e) => { poly(g, e.x, e.y - 22, [[-10, -22], [10, -22], [10, 22], [-10, 22]], '#2a2a3a', { seed: 2118 }); dot(g, e.x, e.y - 34, 4, '#e8304a'); walkFace(g, e) }
const cowKid = (g, e) => { blob(g, e.x, e.y - 20, 22, 15, '#fffdf4', { seed: 2119 }); blob(g, e.x + 6, e.y - 22, 8, 6, '#2a2230', { seed: 2120, line: 0 }); blob(g, e.x - 20, e.y - 28, 10, 9, '#fffdf4', { seed: 2121 }); dot(g, e.x - 22, e.y - 30, 2.5) }
const rockKid = (g, e) => { blob(g, e.x, e.y - 18, 20, 18, '#8a6a5a', { seed: 2122, wob: 0.18 }); blob(g, e.x, e.y - 34, 8, 6, '#ff8a2a', { seed: 2123, line: 0 }); walkFace(g, e) }
const snowKid = (g, e) => { blob(g, e.x, e.y - 12, 16, 13, '#fffdf4', { seed: 2124 }); blob(g, e.x, e.y - 34, 12, 11, '#fffdf4', { seed: 2125 }); dot(g, e.x - 4, e.y - 36, 2.5); dot(g, e.x + 4, e.y - 36, 2.5); poly(g, e.x - 2, e.y - 31, [[0, -2], [-10, 0], [0, 2]], '#ff8a2a', { seed: 2126, line: 1 }) }
const crabKid = (g, e) => { blob(g, e.x, e.y - 16, 22, 14, '#e8504a', { seed: 2127 }); for (const s of [-1, 1]) blob(g, e.x + s * 24, e.y - 28, 8, 7, '#e8504a', { seed: 2128 + s, line: 2 }); walkFace(g, e) }
const knightKid = (g, e) => { blob(g, e.x, e.y - 22, 16, 22, '#a8a8b8', { seed: 2130 }); ink(g, [[e.x - 10, e.y - 30], [e.x + 10, e.y - 30]], 3); ink(g, [[e.x + 18, e.y - 10], [e.x + 18, e.y - 46]], 3, '#c8c8d8') }
const hatKid = (g, e) => { poly(g, e.x, e.y - 8, [[-18, 0], [18, 0], [18, -6], [-18, -6]], '#2a2230', { seed: 2131 }); poly(g, e.x, e.y - 14, [[-12, 0], [12, 0], [12, -26], [-12, -26]], '#2a2230', { seed: 2132 }); dot(g, e.x - 4, e.y - 26, 3, '#fffdf4'); dot(g, e.x + 4, e.y - 26, 3, '#fffdf4') }
const bookKid = (g, e) => { poly(g, e.x, e.y - 20, [[-16, -18], [16, -18], [16, 18], [-16, 18]], '#5a8aff', { seed: 2133 }); ink(g, [[e.x, e.y - 38], [e.x, e.y - 2]], 2, '#fffdf4'); walkFace(g, e) }
const flyAlien = (g, e) => alien(g, e)
const flyBee = (g, e) => workerBee(g, e)
export const MORE_FORMS = {
  burger: { arena: 'cracks', minion: helper(friesKid, 10, 170), names: ['', 'Double Decker', 'THE TRIPLE STACKER'],
    form(g, B, G, ph) { blob(g, B.x, B.y - 152, 125, 22, '#6a3a22', { seed: 2140 }); if (ph > 1) { blob(g, B.x, B.y - 180, 128, 20, '#5a2a1a', { seed: 2141 }); for (const s of [-1, 1]) ink(g, [[B.x + s * 120, B.y - 120], [B.x + s * 190, B.y - 180 + Math.sin(G.t * 5 + s) * 20]], 12, '#d89a4a') } } },
  icecream: { arena: 'wind', minion: helper(coneKid, 8, 170), names: ['', 'Brain Freeze Sue', 'THE BANANA SPLIT'],
    form(g, B, G, ph) { blob(g, B.x, B.y - 440, 60, 36, '#7ae05a', { seed: 2142 }); if (ph > 1) for (const s of [-1, 1]) blob(g, B.x + s * 120, B.y - 250, 26, 70, '#ffe066', { seed: 2143 + s, rot: s * 0.4 }) } },
  vacuum: { arena: 'dark', minion: helper(sockKid, 10, 180), names: ['', 'Turbo Suckzilla', 'THE MEGA MAID'],
    form(g, B, G, ph) { for (let k = 0; k < 3; k++) blob(g, B.x + 80, B.y - 120 + k * 30, 14, 10, '#ff8a2a', { seed: 2145 + k, line: 1.5 }); if (ph > 1) for (const s of [-1, 1]) ink(g, [[B.x + s * 60, B.y - 200], [B.x + s * 130, B.y - 260], [B.x + s * 150, B.y - 240]], 9, '#5a5a6a') } },
  tv: { arena: 'dark', minion: helper(remoteKid, 10, 180), names: ['', 'Big Screen Chaos', 'THE SMART TV'],
    form(g, B, G, ph) { poly(g, B.x - 30, B.y - 380, [[-70, 0], [70, 0], [50, -24], [-50, -24]], '#5a5a6a', { seed: 2150 }); if (ph > 1) for (const s of [-1, 1]) poly(g, B.x + s * 175, B.y - 240, [[-26, -50], [26, -50], [26, 50], [-26, 50]], '#2a2a3a', { seed: 2151 + s }) } },
  tornado: { arena: 'wind', minion: helper(cowKid, 10, 160), names: ['', 'Thunder Twister', 'THE MEGA STORM'],
    form(g, B, G, ph) { for (let k = 0; k < ph * 2; k++) ink(g, [[B.x - 100 + k * 50, B.y - 420], [B.x - 90 + k * 50, B.y - 460], [B.x - 106 + k * 50, B.y - 456], [B.x - 96 + k * 50, B.y - 500]], 5, '#ffe03a') } },
  volcano: { arena: 'cracks', minion: helper(rockKid, 12, 150), names: ['', 'Erupting Grumble', 'THE SUPER VOLCANO'],
    form(g, B, G, ph) { for (let k = 0; k < 4 + ph * 2; k++) blob(g, B.x - 60 + k * 20, B.y - 340 - Math.abs(Math.sin(G.t * 8 + k)) * 60, 12, 18, k % 2 ? '#ffb02a' : '#ff5a2a', { seed: 2155 + k, line: 1.5 }) } },
  snowman: { arena: 'wind', minion: helper(snowKid, 8, 170), names: ['', 'Icy Snowsalot', 'THE ABOMINABLE SNOWSALOT'],
    form(g, B, G, ph) { for (let k = 0; k < 6; k++) poly(g, B.x - 80 + k * 32, B.y - 160, [[-8, 0], [8, 0], [0, 26]], '#c8e8ff', { seed: 2165 + k, line: 1.5 }); if (ph > 1) for (const s of [-1, 1]) poly(g, B.x + s * 40, B.y - 440, [[-12, 0], [12, 0], [0, -40]], '#c8e8ff', { seed: 2172 + s }) } },
  octo: { arena: 'dark', minion: helper(crabKid, 10, 170), names: ['', 'Inky the Giant Squid', 'THE KRAKEN KING'],
    form(g, B, G, ph) { poly(g, B.x, B.y - 390, [[-40, 0], [40, 0], [30, -40], [10, -20], [0, -46], [-10, -20], [-30, -40]], '#ffd23a', { seed: 2175 }); if (ph > 1) for (const s of [-1, 1]) ink(g, [[B.x + s * 110, B.y - 280], [B.x + s * 200, B.y - 340 + Math.sin(G.t * 4 + s) * 30], [B.x + s * 230, B.y - 300]], 20, '#9a5aba') } },
  dragon: { arena: 'cracks', minion: helper(knightKid, 12, 150), names: ['', 'Smolder Unleashed', 'THE ELDER DRAGON'],
    form(g, B, G, ph) { for (let k = 0; k < 5; k++) poly(g, B.x - 20 + k * 30, B.y - 210 + k * 10, [[-8, 0], [8, 0], [0, -22]], '#e8504a', { seed: 2180 + k }); if (ph > 1) blob(g, B.x - 40, B.y - 300, 46, 30, '#3a8a4a', { seed: 2186 }) } },
  magician: { arena: 'dark', minion: helper(hatKid, 10, 170), names: ['', 'Presto the Sorcerer', 'THE GRAND ILLUSION'],
    form(g, B, G, ph) { for (let k = 0; k < 5; k++) { const a = G.t * 2 + k * 1.26; dot(g, B.x + Math.cos(a) * 110, B.y - 200 + Math.sin(a) * 110, 6, '#c85aff') } if (ph > 1) poly(g, B.x, B.y - 372, [[-30, 0], [30, 0], [0, -60]], '#c85aff', { seed: 2190 }) } },
  teacher: { arena: 'cracks', minion: helper(bookKid, 10, 170), names: ['', 'The Principal', 'THE SUPERINTENDENT'],
    form(g, B, G, ph) { poly(g, B.x, B.y - 360, [[-34, 0], [34, 0], [34, -8], [-34, -8]], '#2a2230', { seed: 2195 }); poly(g, B.x, B.y - 368, [[-40, 0], [40, 0], [0, -18]], '#2a2230', { seed: 2196 }); if (ph > 1) words(g, 'F-', B.x + 90, B.y - 330, 34, '#e8304a') } },
  ufo: { arena: null, minion: helper(flyAlien, 8, 230), names: ['', 'Zib Mothership', 'THE GALAXY DESTROYER'],
    form(g, B, G, ph) { for (const s of [-1, 1]) ink(g, [[B.x + s * 110, B.y + 20], [B.x + s * 140, B.y + 70]], 6, '#8a8aa0'); if (ph > 1) blob(g, B.x, B.y + 4, 175, 22, 'rgba(168,168,184,0.7)', { seed: 2200, line: 2 }) } },
  bee: { arena: null, minion: helper(flyBee, 8, 240), names: ['', 'Bertha the Hornet', 'THE HIVE MOTHER'],
    form(g, B, G, ph) { poly(g, B.x - 80, B.y - 62, [[-26, 0], [26, 0], [20, -22], [8, -8], [0, -26], [-8, -8], [-20, -22]], '#ffd23a', { seed: 2205 }); if (ph > 1) poly(g, B.x + 190, B.y, [[0, -14], [50, 0], [0, 14]], '#e8304a', { seed: 2206 }) } },
}

// ── their painted backgrounds (merged into backdrops) ──
export const MORE_BACKDROPS = {
  burger(g) { // a diner
    for (let k = 0; k < 20; k++) poly(g, k * 50 + 25, 445, [[-25, -15], [25, -15], [25, 15], [-25, 15]], k % 2 ? '#fffdf4' : '#2a2230', { seed: 3000 + k, line: 1, wash: false })
    poly(g, 200, 140, [[-130, -60], [130, -60], [130, 60], [-130, 60]], '#2a2230', { seed: 3021 }); words(g, 'MENU', 200, 110, 24, '#ffd23a'); words(g, 'burger ... 5', 200, 150, 18); words(g, 'fries ... 2', 200, 178, 18)
    words(g, 'EAT', 560, 100, 60, '#ff6ab0')
  },
  icecream(g, t) { // an ice cream parlor
    for (let k = 0; k < 12; k++) poly(g, k * 84 + 42, 40, [[-42, -40], [42, -40], [42, 30], [0, 44], [-42, 30]], k % 2 ? '#ff8ab8' : '#fffdf4', { seed: 3030 + k, line: 2 })
    for (let k = 0; k < 4; k++) { const x = 100 + k * 160; poly(g, x, 420, [[0, 0], [-30, -90], [30, -90]], '#e8c08a', { seed: 3045 + k }); blob(g, x, 320 + Math.sin(t + k) * 3, 36, 30, ['#ffb8d8', '#c8f0b0', '#fff0a0', '#c8b8f8'][k], { seed: 3050 + k }) }
  },
  vacuum(g) { // a living room
    for (let k = 0; k < 12; k++) poly(g, k * 84 + 42, 230, [[-20, -230], [20, -230], [20, 220], [-20, 220]], 'rgba(232,180,140,0.35)', { seed: 3060 + k, line: 0, wash: false })
    poly(g, 240, 400, [[-170, -60], [170, -60], [170, 60], [-170, 60]], '#5a8aba', { seed: 3075 }); blob(g, 100, 380, 30, 60, '#5a8aba', { seed: 3076 }); blob(g, 380, 380, 30, 60, '#5a8aba', { seed: 3077 })
    poly(g, 240, 160, [[-60, -44], [60, -44], [60, 44], [-60, 44]], '#c89a5a', { seed: 3078 }); blob(g, 240, 160, 40, 28, '#a8d8a0', { seed: 3079 })
  },
  tv(g) { // a living room at night
    poly(g, 180, 150, [[-80, -80], [80, -80], [80, 80], [-80, 80]], '#2a3a5a', { seed: 3080 }); blob(g, 200, 120, 22, 22, '#fff4c8', { seed: 3081 }); ink(g, [[100, 150], [260, 150]], 3); ink(g, [[180, 70], [180, 230]], 3)
    for (let k = 0; k < 3; k++) { poly(g, 470, 140 + k * 70, [[-90, 0], [90, 0], [90, 10], [-90, 10]], '#8a5a3a', { seed: 3082 + k }); for (let j = 0; j < 7; j++) poly(g, 395 + j * 24, 128 + k * 70, [[-8, 0], [8, 0], [8, -36], [-8, -36]], ['#e8504a', '#5a8aff', '#ffd23a', '#7ae05a'][(j + k) % 4], { seed: 3090 + j + k * 7, line: 1.5 }) }
    blob(g, 300, 460, 240, 20, '#c87a8a', { seed: 3110, line: 2 })
  },
  tornado(g, t) { // a farm
    poly(g, 140, 470, [[-80, 0], [80, 0], [80, -130], [0, -190], [-80, -130]], '#c8402a', { seed: 3120 }); poly(g, 140, 470, [[-26, 0], [26, 0], [26, -70], [-26, -70]], '#fffdf4', { seed: 3121 })
    for (let k = 0; k < 16; k++) ink(g, [[300 + k * 40, 470], [300 + k * 40, 430]], 4, '#8a6a3a', k); ink(g, [[290, 440], [940, 440]], 4, '#8a6a3a'); ink(g, [[290, 455], [940, 455]], 4, '#8a6a3a')
    for (let k = 0; k < 30; k++) ink(g, [[k * 32, 470], [k * 32 + Math.sin(t * 3 + k) * 8, 420]], 3, '#d8b040', k)
  },
  volcano(g, t) { // a rocky land
    for (let k = 0; k < 4; k++) poly(g, 100 + k * 260, 470, [[-150, 0], [150, 0], [30, -200 - (k % 2) * 60], [-30, -200 - (k % 2) * 60]], '#a89088', { seed: 3130 + k })
    washBand(g, 450, 30, '#ff8a2a', 0.4)
    g.save(); g.globalAlpha = 0.35; for (let k = 0; k < 5; k++) blob(g, (k * 230 + t * 10) % 1100 - 60, 80 + (k % 2) * 40, 90, 30, '#6a6a78', { seed: 3140 + k, line: 0 }); g.restore()
  },
  snowman(g, t) { // snowy hills
    for (let k = 0; k < 5; k++) blob(g, 100 + k * 220, 450, 170, 80, '#fffdf4', { seed: 3150 + k, line: 2 })
    for (const x of [80, 300, 520]) { poly(g, x, 400, [[-40, 0], [40, 0], [0, -70]], '#3a7a4a', { seed: 3160 + x }); poly(g, x, 350, [[-30, 0], [30, 0], [0, -60]], '#3a7a4a', { seed: 3161 + x }); ink(g, [[x, 400], [x, 420]], 6, '#6a4a2a') }
    for (let k = 0; k < 40; k++) dot(g, (k * 97 + Math.sin(t + k) * 20) % 960, (k * 53 + t * 60) % 470, 3, '#ffffff')
  },
  octo(g, t) { // a sea cove
    for (let k = 0; k < 3; k++) washBand(g, 200 + k * 60, 120, ['#7ab0d0', '#6aa0c8', '#5a90b8'][k], 0.5)
    for (let k = 0; k < 8; k++) { const x = 40 + k * 120; ink(g, [[x, 470], [x + Math.sin(t * 2 + k) * 16, 400], [x + Math.sin(t * 2 + k + 1) * 20, 330]], 8, '#3a8a5a', k) }
    for (let k = 0; k < 10; k++) { const y = 470 - ((t * 40 + k * 60) % 470); g.save(); g.globalAlpha = 0.5; blob(g, 60 + k * 90, y, 7, 7, '#e8f4ff', { seed: 3170 + k, line: 1.5 }); g.restore() }
  },
  dragon(g) { // castle ruins
    for (const [x, h] of [[90, 300], [300, 220], [560, 260]]) { poly(g, x, 470, [[-50, 0], [50, 0], [50, -h], [-50, -h]], '#a8a0a0', { seed: 3180 + x }); for (let k = -1; k <= 1; k++) poly(g, x + k * 34, 470 - h, [[-12, 0], [12, 0], [12, -20], [-12, -20]], '#a8a0a0', { seed: 3181 + x + k }) }
    for (const x of [90, 560]) { ink(g, [[x, 170 - (x === 90 ? 0 : -40)], [x, 120 - (x === 90 ? 0 : -40)]], 3); poly(g, x + 18, 128 - (x === 90 ? 0 : -40), [[-18, -8], [18, 0], [-18, 8]], '#e8504a', { seed: 3190 + x }) }
  },
  magician(g, t) { // a stage with curtains
    for (const s of [0, 1]) for (let k = 0; k < 4; k++) poly(g, s ? 900 - k * 40 : 60 + k * 40, 240, [[-26, -240], [26, -240], [20 + Math.sin(t + k) * 4, 230], [-20, 230]], '#a8203a', { seed: 3200 + s * 9 + k })
    poly(g, 480, 20, [[-480, -20], [480, -20], [480, 30], [-480, 30]], '#a8203a', { seed: 3210 })
    g.save(); g.globalAlpha = 0.22; for (const x of [300, 660]) poly(g, x, 240, [[-20, -240], [20, -240], [120, 230], [-120, 230]], '#fff4a0', { seed: 3211 + x, line: 0 }); g.restore()
  },
  teacher(g, t) { // a classroom
    poly(g, 300, 170, [[-230, -100], [230, -100], [230, 100], [-230, 100]], '#2a5a3a', { seed: 3220 }); words(g, '2 + 2 = ?', 300, 140, 36, '#fffdf4'); words(g, 'NO RUNNING', 300, 200, 22, '#ffd23a')
    blob(g, 680, 90, 36, 36, '#fffdf4', { seed: 3221 }); ink(g, [[680, 90], [680 + Math.cos(t) * 24, 90 + Math.sin(t) * 24]], 3); ink(g, [[680, 90], [680, 70]], 4)
    for (let k = 0; k < 3; k++) { poly(g, 120 + k * 200, 400, [[-60, 0], [60, 0], [60, 10], [-60, 10]], '#c89a5a', { seed: 3222 + k }); ink(g, [[70 + k * 200, 410], [70 + k * 200, 470]], 4); ink(g, [[170 + k * 200, 410], [170 + k * 200, 470]], 4) }
  },
  ufo(g, t) { // space
    for (let k = 0; k < 60; k++) dot(g, (k * 137) % 960, (k * 71) % 460, 1.5 + (k % 3), `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 2 + k)})`)
    blob(g, 160, 120, 60, 60, '#e8a05a', { seed: 3230 }); ink(g, [[80, 130], [240, 110]], 4, '#f4d0a0')
    blob(g, 720, 380, 30, 30, '#8ab8ff', { seed: 3231 })
  },
  bee(g, t) { // a flower garden
    for (let k = 0; k < 7; k++) { const x = 60 + k * 140, h = 120 + (k % 3) * 60; ink(g, [[x, 470], [x + Math.sin(t + k) * 6, 470 - h]], 6, '#3a8a4a', k); for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2; blob(g, x + Math.cos(a) * 26, 470 - h + Math.sin(a) * 26, 18, 14, ['#ff8ab8', '#ffe066', '#c8a8ff', '#ff9a6a'][k % 4], { seed: 3240 + k * 6 + j, line: 1.5 }) } blob(g, x, 470 - h, 14, 14, '#ffb02a', { seed: 3290 + k }) }
  },
}

export const MORE_TIPS = {
  burger: 'Jump the onion rings rolling on the floor. When the shadow appears, MOVE: that is the top bun coming down!',
  icecream: 'Watch the top of the screen for drips. The cherry scoop bounces, so jump right after it lands.',
  vacuum: 'When he starts sucking, run AWAY to the left! Jump the cord when it flashes along the floor.',
  tv: 'Every channel attacks differently: RAIN falls from the sky, TOONS bounce, SPORTS fly low or high.',
  tornado: 'Jump the little twisters. In phase 3 the wind blows, so keep running against it.',
  volcano: 'When the floor flashes red, get up on a platform. The lava is coming!',
  snowman: 'The big snowball needs a DOUBLE jump. Icicles fall where the red stripes flash.',
  octo: 'Bubbles float up from the floor, and the pink ones can be bopped for super cards!',
  dragon: 'His fire breath goes high or low. Watch which stripe flashes and get out of it.',
  magician: 'He vanishes in a puff and pops up somewhere else. The rabbits jump high, so shoot them!',
  teacher: 'In the pop quiz, bop the PINK letter. That is the right answer!',
  ufo: 'Fly out of the green column before the beam comes down. Shoot the little aliens.',
  bee: 'Honey globs are slow but big. Shrink your plane and slip right past them!',
}
// where they live on the third island (Toybox Island)
export const MORE_NODES = [
  ['burger', 2200, 200], ['icecream', 2380, 200], ['vacuum', 2560, 200], ['tv', 2740, 200],
  ['tornado', 2290, 320], ['volcano', 2470, 320], ['snowman', 2650, 320], ['octo', 2830, 330],
  ['dragon', 2200, 440], ['magician', 2380, 450], ['teacher', 2560, 450], ['ufo', 2740, 440, true], ['bee', 2470, 125, true],
]

// a tiny version of a boss for its spot on the map
const miniState = {}
export function drawMini(g, boss, x, y, t) {
  let B = miniState[boss.id]
  if (!B) { B = miniState[boss.id] = { phase: 0, hp: 1, max: 1, flash: 0 }; boss.setup(B, { target: () => null, t: 0 }) ; B.x = 0; B.y = boss.fly ? 0 : 0 }
  B.x = 0; B.y = 0
  g.save(); g.translate(x, y + (boss.fly ? -14 : 20)); g.scale(0.15, 0.15)
  try { boss.draw(g, B, { t, target: () => null }) } catch (e) { void e }
  g.restore()
}
