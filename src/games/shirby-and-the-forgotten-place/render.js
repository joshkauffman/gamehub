// ── Shirby and the Forgotten Place — rendering ────────────────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates it.

import { W, H, GROUND_Y, THEMES, ENEMY_DEFS, POWERS, MEGA_POWERS, getPowerDisplay } from './constants.js'
import { LEVELS } from './levels.js'
import { currentLevel } from './engine.js'
import { shade, bevelBlock, parallaxBand, vignette, sun, cloud, stars, footShadow, hudPill, applyShake, rr, INK } from '../shared/knockoffKit.js'

const BOSS_NAMES = {
  teddy: 'The Moth-Eaten Teddy',
  gnome: 'Gnome Gargantuan',
  cabinet: 'Cabinet Colossus',
  lostfound: 'The Lost & Found',
  lurker: 'The Closet Lurker',
}

const wrap = (v, m) => ((v % m) + m) % m

// Themed parallax scenery for each corner of the Forgotten Place.
function drawBackground(ctx, theme, camX, frame, themeId) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, theme.sky[0]); g.addColorStop(1, theme.sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)

  if (themeId === 'garden') {
    sun(ctx, W - 140, 110, 44)
    for (let i = 0; i < 7; i++) cloud(ctx, wrap(i * 280 - camX * 0.15 + frame * 0.15, W + 300) - 150, 70 + (i % 3) * 45, 0.9 + (i % 2) * 0.3)
    parallaxBand(ctx, W, camX, { factor: 0.2, baseY: GROUND_Y - 40, height: 170, color: '#9ad0c0', kind: 'hills', period: 420, seed: 2 })
    parallaxBand(ctx, W, camX, { factor: 0.45, baseY: GROUND_Y, height: 110, color: '#5aae4a', kind: 'hills', period: 300, seed: 5 })
    // fence posts and flowers in front of the hills
    for (let i = 0; i < 14; i++) {
      const x = wrap(i * 90 - camX * 0.7, W + 90) - 45
      ctx.fillStyle = '#f4ead8'; ctx.fillRect(x, GROUND_Y - 34, 10, 34); ctx.fillRect(x - 30, GROUND_Y - 26, 70, 5)
      ctx.fillStyle = ['#ff6aa8', '#ffd23a', '#fff'][i % 3]; ctx.beginPath(); ctx.arc(x + 40, GROUND_Y - 6, 5, 0, Math.PI * 2); ctx.fill()
    }
  } else if (themeId === 'attic') {
    // slanted roof beams, a round window with moonlight, dust motes
    ctx.fillStyle = 'rgba(200,210,255,0.12)'
    ctx.beginPath(); ctx.moveTo(W * 0.62, 90); ctx.lineTo(W * 0.62 + 70, 90); ctx.lineTo(W * 0.85, GROUND_Y); ctx.lineTo(W * 0.4, GROUND_Y); ctx.fill()
    ctx.fillStyle = '#9ab8e8'; ctx.beginPath(); ctx.arc(W * 0.62 + 35, 90, 34, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 6; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(W * 0.62 + 35, 56); ctx.lineTo(W * 0.62 + 35, 124); ctx.moveTo(W * 0.62 + 1, 90); ctx.lineTo(W * 0.62 + 69, 90); ctx.stroke()
    for (let i = 0; i < 8; i++) {
      const x = wrap(i * 220 - camX * 0.4, W + 220) - 110
      ctx.fillStyle = '#3a2a22'; ctx.fillRect(x, 0, 22, GROUND_Y)
      ctx.fillStyle = '#4a3828'; ctx.fillRect(x, 0, 6, GROUND_Y)
    }
    // stacked boxes and an old trunk silhouette
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * 330 - camX * 0.6, W + 330) - 160
      ctx.fillStyle = '#4a3828'; ctx.fillRect(x, GROUND_Y - 70, 90, 70); ctx.fillRect(x + 15, GROUND_Y - 120, 60, 50)
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.strokeRect(x, GROUND_Y - 70, 90, 70); ctx.strokeRect(x + 15, GROUND_Y - 120, 60, 50)
    }
  } else if (themeId === 'arcade') {
    stars(ctx, W, H * 0.6, frame, 60)
    // a neon grid floor fading into the distance
    ctx.strokeStyle = 'rgba(255,80,220,0.35)'; ctx.lineWidth = 2
    for (let k = 0; k < 10; k++) { const y = GROUND_Y - 150 + k * k * 1.6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
    for (let k = -12; k <= 12; k++) { const x = W / 2 + k * 60 - wrap(camX * 0.3, 60); ctx.beginPath(); ctx.moveTo(W / 2 + (x - W / 2) * 0.2, GROUND_Y - 150); ctx.lineTo(x, GROUND_Y); ctx.stroke() }
    // glowing arcade cabinets
    for (let i = 0; i < 7; i++) {
      const x = wrap(i * 260 - camX * 0.6, W + 260) - 130
      ctx.fillStyle = '#1a0a30'; rr(ctx, x, GROUND_Y - 150, 70, 150, 8); ctx.fill()
      const hue = (i * 70 + frame) % 360
      ctx.fillStyle = `hsl(${hue},90%,60%)`; ctx.fillRect(x + 10, GROUND_Y - 130, 50, 36)
      ctx.fillStyle = `hsl(${(hue + 120) % 360},90%,60%)`; ctx.fillRect(x + 6, GROUND_Y - 146, 58, 10)
    }
  } else if (themeId === 'landfill') {
    sun(ctx, 160, 120, 50, '#ffe08a')
    parallaxBand(ctx, W, camX, { factor: 0.25, baseY: GROUND_Y - 20, height: 190, color: '#7a6a40', kind: 'peaks', period: 260, seed: 9 })
    // junk heaps with bits poking out
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * 300 - camX * 0.55, W + 300) - 150
      ctx.fillStyle = '#5a4a28'; ctx.beginPath(); ctx.ellipse(x, GROUND_Y, 130, 70, 0, Math.PI, 0); ctx.fill()
      ctx.fillStyle = '#8a8a9a'; ctx.fillRect(x - 40, GROUND_Y - 60, 30, 8)
      ctx.fillStyle = '#c84a3a'; ctx.beginPath(); ctx.arc(x + 30, GROUND_Y - 50, 14, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#3a3020'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x - 10, GROUND_Y - 40, 18, Math.PI, Math.PI * 1.8); ctx.stroke()
    }
    // drifting flies
    ctx.fillStyle = 'rgba(30,20,10,0.6)'
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(wrap(i * 90 + Math.sin(frame * 0.07 + i) * 30, W), 200 + Math.cos(frame * 0.05 + i) * 40 + (i % 4) * 30, 2, 0, Math.PI * 2); ctx.fill() }
  } else if (themeId === 'underbed') {
    // a giant bed frame overhead and dust bunnies drifting around
    ctx.fillStyle = '#120a1c'; ctx.fillRect(0, 0, W, 70)
    for (let i = 0; i < 6; i++) { const x = wrap(i * 260 - camX * 0.3, W + 260) - 130; ctx.fillStyle = '#1c1028'; ctx.fillRect(x, 0, 30, 90) }
    ctx.strokeStyle = '#2a1a3a'; ctx.lineWidth = 3
    for (let i = 0; i < 14; i++) { const x = wrap(i * 80 - camX * 0.3, W + 80) - 40; ctx.beginPath(); ctx.moveTo(x, 70); ctx.quadraticCurveTo(x + 40, 84, x + 80, 70); ctx.stroke() }
    for (let i = 0; i < 9; i++) {
      const x = wrap(i * 170 - camX * 0.5 + Math.sin(frame * 0.01 + i) * 20, W + 170) - 85, y = GROUND_Y - 20 - (i % 3) * 8
      ctx.fillStyle = 'rgba(120,110,140,0.35)'; ctx.beginPath(); ctx.arc(x, y, 14 + (i % 3) * 4, 0, Math.PI * 2); ctx.fill()
    }
  } else if (theme.dust || theme.haze) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)'
    for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(wrap(i * 137 - camX * 0.4, W + 60) - 30, (i * 71 + Math.sin(frame * 0.01 + i) * 20) % H, 1.6, 0, Math.PI * 2); ctx.fill() }
  }
  if (theme.eyes) {
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * 240 - camX * 0.35, W + 200) - 100
      const y = 120 + (i % 4) * 70
      if (Math.sin(frame * 0.02 + i * 3) > -0.8) {
        ctx.save(); ctx.shadowColor = '#ffcf60'; ctx.shadowBlur = 10; ctx.fillStyle = '#ffcf60'
        ctx.beginPath(); ctx.ellipse(x, y, 4, 3, 0, 0, Math.PI * 2); ctx.ellipse(x + 16, y, 4, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore()
      }
    }
  }
  if (themeId === 'attic' || theme.dust) {
    ctx.fillStyle = 'rgba(255,250,230,0.35)'
    for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(wrap(i * 137 - camX * 0.2 + frame * 0.2, W), (i * 71 + Math.sin(frame * 0.01 + i) * 20) % GROUND_Y, 1.5, 0, Math.PI * 2); ctx.fill() }
  }
}

function drawGround(ctx, theme, level, camX, themeId) {
  ctx.fillStyle = theme.void
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y)
  for (const seg of level.groundSegments) {
    const x0 = seg.x0 - camX, x1 = seg.x1 - camX
    if (x1 < 0 || x0 > W) continue
    ctx.fillStyle = theme.ground
    ctx.fillRect(x0, GROUND_Y, x1 - x0, H - GROUND_Y)
    // textured soil / floorboards
    ctx.save(); ctx.beginPath(); ctx.rect(x0, GROUND_Y, x1 - x0, H - GROUND_Y); ctx.clip()
    if (themeId === 'attic' || themeId === 'arcade') {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2
      for (let y = GROUND_Y + 30; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke() }
      for (let x = x0 - wrap(seg.x0, 80); x < x1; x += 80) for (let y = GROUND_Y + 14; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(x + (y % 80 ? 40 : 0), y); ctx.lineTo(x + (y % 80 ? 40 : 0), y + 20); ctx.stroke() }
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      for (let i = 0; i < (x1 - x0) / 18; i++) {
        const wx = seg.x0 + i * 18
        const sx = wx - camX + ((wx * 7) % 11), sy = GROUND_Y + 24 + ((wx * 13) % 50)
        ctx.beginPath(); ctx.ellipse(sx, sy, 5, 3, 0, 0, Math.PI * 2); ctx.fill()
      }
    }
    ctx.restore()
    // top layer with a scalloped lip
    ctx.fillStyle = theme.groundTop
    ctx.fillRect(x0, GROUND_Y, x1 - x0, 12)
    ctx.beginPath()
    for (let x = x0; x < x1; x += 16) ctx.arc(x + 8, GROUND_Y + 12, 8, 0, Math.PI)
    ctx.fill()
    ctx.fillStyle = shade(theme.groundTop, 0.25); ctx.fillRect(x0, GROUND_Y, x1 - x0, 3)
    ctx.strokeStyle = INK; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(x0, GROUND_Y + 1); ctx.lineTo(x1, GROUND_Y + 1); ctx.moveTo(x0 + 1, GROUND_Y); ctx.lineTo(x0 + 1, H); ctx.moveTo(x1 - 1, GROUND_Y); ctx.lineTo(x1 - 1, H); ctx.stroke()
  }
}

function drawBlock(ctx, theme, b, camX, frame) {
  const x = b.x - camX, y = b.y - (b.bump > 0 ? Math.sin(b.bump / 8 * Math.PI) * 8 : 0)
  if (x < -50 || x > W + 50) return
  if (b.kind === 'question') {
    bevelBlock(ctx, x, y, b.w, b.h, b.used ? '#8a6a3a' : '#ffb84a', { r: 5, inset: 4 })
    if (!b.used) {
      // a pink star instead of a question mark, gently pulsing
      const s = 1 + Math.sin(frame * 0.1 + b.x) * 0.08
      ctx.save(); ctx.translate(x + b.w / 2, y + b.h / 2); ctx.scale(s, s)
      ctx.fillStyle = '#fff6e0'; ctx.strokeStyle = INK; ctx.lineWidth = 2
      ctx.beginPath()
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 4.5 : 10; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
    }
  } else if (b.kind === 'brick') {
    bevelBlock(ctx, x, y, b.w, b.h, theme.groundTop, { r: 4, inset: 3 })
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x + 4, y + b.h / 2); ctx.lineTo(x + b.w - 4, y + b.h / 2); ctx.moveTo(x + b.w / 2, y + 4); ctx.lineTo(x + b.w / 2, y + b.h / 2); ctx.stroke()
  }
}

function drawEyes(ctx, cx, cy, spread, size) {
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(cx - spread, cy, size, 0, Math.PI * 2); ctx.arc(cx + spread, cy, size, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#1a1a1a'
  ctx.beginPath(); ctx.arc(cx - spread, cy, size * 0.5, 0, Math.PI * 2); ctx.arc(cx + spread, cy, size * 0.5, 0, Math.PI * 2); ctx.fill()
}

function drawEnemy(ctx, e, camX, frame) {
  const x = e.x - camX
  if (x < -50 || x > W + 50) return
  const def = ENEMY_DEFS[e.type]
  const squished = e.squish > 0
  ctx.save()
  ctx.translate(x + e.w / 2, e.y + e.h)
  if (squished) ctx.scale(1.3, 0.35)

  if (def.kind === 'fly') {
    // moth: body + a pair of wings that flap
    const flap = Math.sin(frame * 0.4) * 0.5 + 0.5
    ctx.fillStyle = def.color
    ctx.save(); ctx.scale(1, flap * 0.6 + 0.4)
    ctx.beginPath(); ctx.ellipse(-e.w * 0.4, -e.h * 0.5, e.w * 0.32, e.h * 0.4, 0.3, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(e.w * 0.4, -e.h * 0.5, e.w * 0.32, e.h * 0.4, -0.3, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
    ctx.beginPath(); ctx.ellipse(0, -e.h / 2, e.w * 0.32, e.h / 2, 0, 0, Math.PI * 2); ctx.fill()
    if (e.type === 'whirlwindwisp') {
      // a little spinning cyclone swirl, always turning
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5
      for (let i = 0; i < 3; i++) {
        const a = frame * 0.3 + i * 2.1
        const rr = 6 + i * 4
        ctx.beginPath(); ctx.arc(0, -e.h / 2, rr, a, a + 3.6); ctx.stroke()
      }
    }
    if (e.type === 'lintghost') {
      // a fuzzy dust-bunny-like tuft trailing off the body
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + Math.sin(frame * 0.1 + i) * 0.3
        ctx.beginPath(); ctx.arc(Math.cos(a) * e.w * 0.3, -e.h / 2 + Math.sin(a) * e.h * 0.35, 3, 0, Math.PI * 2); ctx.fill()
      }
    }
  } else if (def.kind === 'bob') {
    ctx.fillStyle = 'rgba(150,220,255,0.25)'
    ctx.beginPath(); ctx.arc(0, -e.h / 2, e.w * 0.75, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = def.color
    ctx.beginPath(); ctx.ellipse(0, -e.h / 2, e.w / 2, e.h / 2.4, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = def.color
    ctx.beginPath(); ctx.moveTo(-e.w / 2, -e.h / 2); ctx.lineTo(-e.w * 0.8, -e.h / 2 - 6); ctx.lineTo(-e.w * 0.8, -e.h / 2 + 6); ctx.closePath(); ctx.fill()
  } else if (e.type === 'spikeball') {
    ctx.fillStyle = def.color
    ctx.beginPath(); ctx.arc(0, -e.h / 2, e.w / 2, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#111'
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + frame * 0.05
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * e.w * 0.4, -e.h / 2 + Math.sin(a) * e.w * 0.4)
      ctx.lineTo(Math.cos(a) * e.w * 0.7, -e.h / 2 + Math.sin(a) * e.w * 0.7)
      ctx.stroke()
    }
  } else if (def.kind === 'erratic') {
    // a flickery, glitchy little blob — jitters its own outline
    const jit = () => (Math.random() - 0.5) * 3
    ctx.fillStyle = def.color
    ctx.globalAlpha = 0.7 + Math.random() * 0.3
    ctx.beginPath(); ctx.ellipse(jit(), -e.h / 2 + jit(), e.w / 2, e.h / 2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.globalAlpha = 1
    if (e.type === 'sockpuppet') {
      // a floppy toe-end flapping loose off the top, like a sock with a
      // mind of its own
      ctx.fillStyle = def.color
      const flop = Math.sin(frame * 0.3) * 6
      ctx.beginPath(); ctx.ellipse(flop, -e.h * 0.95, e.w * 0.28, e.h * 0.22, flop * 0.05, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath(); ctx.ellipse(0, -e.h * 0.15, e.w * 0.3, e.h * 0.12, 0, 0, Math.PI * 2); ctx.fill()
    }
  } else {
    ctx.fillStyle = def.color
    ctx.beginPath(); ctx.ellipse(0, -e.h / 2, e.w / 2, e.h / 2, 0, 0, Math.PI * 2); ctx.fill()
    if (e.type === 'bladebeetle') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.beginPath(); ctx.moveTo(e.w * 0.3, -e.h * 0.7); ctx.lineTo(e.w * 0.9, -e.h * 1.1); ctx.lineTo(e.w * 0.55, -e.h * 0.55); ctx.closePath(); ctx.fill()
    }
    if (e.type === 'pebblegolem') {
      ctx.fillStyle = 'rgba(0,0,0,0.15)'
      ctx.beginPath(); ctx.arc(-e.w * 0.15, -e.h * 0.65, 4, 0, Math.PI * 2); ctx.arc(e.w * 0.1, -e.h * 0.4, 3, 0, Math.PI * 2); ctx.fill()
    }
    if (e.type === 'staticsock') {
      ctx.strokeStyle = '#fff8b0'; ctx.lineWidth = 1.5
      for (let i = 0; i < 3; i++) {
        const a = frame * 0.2 + i * 2
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * e.w * 0.6, -e.h / 2 + Math.sin(a) * e.h * 0.6); ctx.lineTo(Math.cos(a) * e.w * 0.9, -e.h / 2 + Math.sin(a) * e.h * 0.9); ctx.stroke()
      }
    }
    if (e.type === 'bedspring') {
      // a coiled zigzag poking up out of the body, like a mattress spring
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 0; i <= 4; i++) {
        const sx = (i % 2 === 0 ? -1 : 1) * e.w * 0.22
        ctx.lineTo(sx, -e.h * (0.55 + i * 0.16))
      }
      ctx.stroke()
    }
  }
  if (!squished && def.kind !== 'erratic') drawEyes(ctx, 0, -e.h / 2 - e.h * 0.05, e.w * 0.16, 4)
  ctx.restore()
}

// Bosses are drawn as a big round body plus a per-boss "hat/prop" so each
// one reads as its own character without needing four unrelated shapes.
function drawBoss(ctx, boss, camX, frame) {
  if (!boss.alive) return
  const x = boss.x - camX
  if (x < -120 || x > W + 120) return
  const flash = boss.invincible > 0 && Math.floor(boss.invincible / 4) % 2 === 0
  const theme = THEMES[
    boss.shape === 'teddy' ? 'attic' : boss.shape === 'gnome' ? 'garden' : boss.shape === 'cabinet' ? 'arcade'
      : boss.shape === 'lurker' ? 'underbed' : 'landfill'
  ]
  ctx.save()
  ctx.translate(x + boss.w / 2, boss.y + boss.h)
  ctx.fillStyle = flash ? '#ffffff' : theme.groundTop
  ctx.beginPath(); ctx.ellipse(0, -boss.h * 0.55, boss.w * 0.5, boss.h * 0.5, 0, 0, Math.PI * 2); ctx.fill()

  if (boss.shape === 'teddy') {
    ctx.fillStyle = flash ? '#eee' : '#7a5030'
    ctx.beginPath(); ctx.arc(-boss.w * 0.36, -boss.h * 0.95, boss.w * 0.16, 0, Math.PI * 2); ctx.arc(boss.w * 0.36, -boss.h * 0.95, boss.w * 0.16, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#4a3020'
    ctx.beginPath(); ctx.ellipse(0, -boss.h * 0.4, boss.w * 0.14, boss.h * 0.1, 0, 0, Math.PI * 2); ctx.fill()
  } else if (boss.shape === 'gnome') {
    ctx.fillStyle = flash ? '#eee' : '#c9503a'
    ctx.beginPath()
    ctx.moveTo(-boss.w * 0.32, -boss.h * 0.85); ctx.lineTo(0, -boss.h * 1.45); ctx.lineTo(boss.w * 0.32, -boss.h * 0.85)
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.ellipse(0, -boss.h * 0.5, boss.w * 0.22, boss.h * 0.14, 0, 0, Math.PI * 2); ctx.fill()
  } else if (boss.shape === 'cabinet') {
    ctx.fillStyle = flash ? '#eee' : '#1a1030'
    ctx.fillRect(-boss.w * 0.34, -boss.h * 1.05, boss.w * 0.68, boss.h * 0.4)
    ctx.fillStyle = flash ? '#fff' : '#5c9aff'
    ctx.fillRect(-boss.w * 0.26, -boss.h * 0.98, boss.w * 0.52, boss.h * 0.26)
  } else if (boss.shape === 'lostfound') {
    ctx.fillStyle = flash ? '#eee' : '#6b5a2f'
    ctx.beginPath()
    ctx.moveTo(-boss.w * 0.5, -boss.h * 0.85); ctx.lineTo(-boss.w * 0.3, -boss.h * 1.25); ctx.lineTo(boss.w * 0.3, -boss.h * 1.25); ctx.lineTo(boss.w * 0.5, -boss.h * 0.85)
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#1a1408'
    ctx.beginPath(); ctx.ellipse(0, -boss.h * 0.55, boss.w * 0.3, boss.h * 0.18, 0, 0, Math.PI); ctx.fill()
  } else if (boss.shape === 'lurker') {
    // a ragged dark cloak-shape looming up out of the closet, with far too
    // many eyes for one thing to reasonably have
    ctx.fillStyle = flash ? '#eee' : '#140a1e'
    ctx.beginPath()
    ctx.moveTo(-boss.w * 0.52, -boss.h * 0.75)
    ctx.lineTo(-boss.w * 0.42, -boss.h * 1.35); ctx.lineTo(-boss.w * 0.2, -boss.h * 1.1)
    ctx.lineTo(0, -boss.h * 1.5); ctx.lineTo(boss.w * 0.2, -boss.h * 1.1)
    ctx.lineTo(boss.w * 0.42, -boss.h * 1.35); ctx.lineTo(boss.w * 0.52, -boss.h * 0.75)
    ctx.closePath(); ctx.fill()
    if (!flash) {
      ctx.fillStyle = '#ffcf60'
      const extraEyes = [[-0.28, -0.9], [0.3, -0.95], [-0.14, -1.15], [0.16, -1.12]]
      for (const [ex, ey] of extraEyes) {
        ctx.beginPath(); ctx.arc(boss.w * ex, boss.h * ey, 2.4, 0, Math.PI * 2); ctx.fill()
      }
    }
  }

  drawEyes(ctx, 0, -boss.h * 0.58, boss.w * 0.16, boss.shape === 'lostfound' || boss.shape === 'lurker' ? 6 : 5)
  ctx.restore()
}

function drawProjectile(ctx, pr, camX, frame) {
  const x = pr.x - camX
  ctx.save()
  ctx.translate(x, pr.y)
  if (pr.kind === 'star') {
    ctx.rotate(frame * 0.4)
    ctx.fillStyle = pr.weak ? '#c9a6ff' : '#ffd93d'
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a1 = (i / 5) * Math.PI * 2 - Math.PI / 2, a2 = a1 + Math.PI / 5
      ctx.lineTo(Math.cos(a1) * 10, Math.sin(a1) * 10)
      ctx.lineTo(Math.cos(a2) * 4.5, Math.sin(a2) * 4.5)
    }
    ctx.closePath(); ctx.fill()
  } else if (pr.kind === 'frost') {
    ctx.fillStyle = '#8fe0ff'
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.stroke() }
  } else if (pr.kind === 'bubble') {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.fillStyle = 'rgba(150,220,255,0.35)'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  } else if (pr.kind === 'lob') {
    ctx.fillStyle = '#a04ad0'
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill()
  } else if (pr.kind === 'mega') {
    // Each projectile "family" (see pshape in megaFireProjectile, engine.js)
    // gets a genuinely different silhouette, not just a recolored orb.
    const r = pr.big ? 12 : 8
    ctx.fillStyle = pr.color
    if (pr.pshape === 'pierce') {
      // an elongated streak, oriented along its actual flight direction
      const ang = Math.atan2(pr.vy, pr.vx)
      ctx.rotate(ang)
      ctx.globalAlpha = 0.4
      ctx.beginPath(); ctx.ellipse(0, 0, r * 2.6, r * 0.7, 0, 0, Math.PI * 2); ctx.fill()
      ctx.globalAlpha = 1
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.6, r * 0.5, 0, 0, Math.PI * 2); ctx.fill()
    } else if (pr.pshape === 'bounce') {
      // a core dot plus a trailing comic-swoosh arc, like a ball with spin
      ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = pr.color; ctx.lineWidth = 2; ctx.globalAlpha = 0.6
      ctx.beginPath(); ctx.arc(-r * 0.3, 0, r * 1.6, 0.3, 2.2); ctx.stroke()
      ctx.globalAlpha = 1
    } else if (pr.pshape === 'burst') {
      // a core with a wide, faint pulsing danger-ring around it
      const pulse = 1 + Math.sin(frame * 0.3) * 0.15
      ctx.globalAlpha = 0.25
      ctx.beginPath(); ctx.arc(0, 0, r * 2.4 * pulse, 0, Math.PI * 2); ctx.fill()
      ctx.globalAlpha = 1
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
    } else if (pr.pshape === 'fall') {
      // a heavy teardrop with a short trail, falling-rock silhouette
      ctx.beginPath()
      ctx.moveTo(0, -r * 1.6)
      ctx.quadraticCurveTo(r * 1.3, 0, 0, r * 1.1)
      ctx.quadraticCurveTo(-r * 1.3, 0, 0, -r * 1.6)
      ctx.fill()
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.stroke()
    } else if (pr.pshape === 'spread') {
      // a small plain dot — already reads as distinct by arriving in 3s
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.fill()
    } else {
      ctx.globalAlpha = 0.35
      ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2); ctx.fill()
      ctx.globalAlpha = 1
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke()
    }
  }
  ctx.restore()
}

function drawButton(ctx, c, camX, frame) {
  if (c.taken) return
  const x = c.x - camX
  if (x < -30 || x > W + 30) return
  const s = Math.abs(Math.sin(frame * 0.08 + c.x))
  ctx.save()
  ctx.translate(x + c.w / 2, c.y + c.h / 2)
  ctx.scale(0.3 + s * 0.7, 1)
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2)
  ctx.fillStyle = '#ff8fc4'; ctx.fill()
  ctx.strokeStyle = '#b8467e'; ctx.lineWidth = 2; ctx.stroke()
  ctx.restore()
}

function drawParticles(ctx, particles, camX) {
  particles.forEach(pt => {
    ctx.fillStyle = pt.color
    ctx.globalAlpha = Math.max(0, pt.life / 24)
    ctx.fillRect(pt.x - camX - 2, pt.y - 2, 4, 4)
    ctx.globalAlpha = 1
  })
}

// Shirby: a round pink puff with stub arms/feet, big eyes, and blush —
// wears a small hat matching whatever power is equipped (color from
// POWERS[...].hatColor), same "cosmetic overlay on a shared body" idea as
// the Mario knockoff's cape/shield, just built into the one body here.
export function drawPlayer(ctx, p, camX, frame) {
  // A Forgotten Star keeps p.invincible topped up for its whole duration
  // (see stepGame) — without this guard that would read as Shirby just
  // endlessly blinking out instead of a deliberate sparkly-invincible
  // window, so the hit-flicker is suppressed for as long as it's running.
  if (p.invincible > 0 && p.starTimer <= 0 && Math.floor(p.invincible / 4) % 2 === 0 && !p.dead) return
  const x = p.x - camX
  const w = p.w, h = p.h
  ctx.save()
  ctx.translate(x + w / 2, p.y + h / 2)
  if (p.dead) ctx.rotate(Math.PI)
  ctx.scale(p.facing, 1)
  // puffed up with air while floating/flapping
  const puff = !p.dead && (p.floating || p.puffT > 0) && !p.mouthContent ? 1.22 + (p.puffT > 0 ? Math.sin(p.puffT * 0.6) * 0.05 : 0) : 1
  ctx.scale(puff, puff)

  const squash = p.onGround && Math.abs(p.vy) < 1 ? 1 : Math.max(0.82, 1 - Math.abs(p.vy) * 0.01)
  ctx.save()
  ctx.scale(1 / squash, squash)

  // feet
  const walking = Math.abs(p.vx) > 0.3 && p.onGround
  const stride = walking ? Math.sin(frame * 0.5) * 4 : 0
  ctx.fillStyle = '#e0507a'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5
  ctx.beginPath(); ctx.ellipse(-w * 0.22 - stride, h * 0.42, w * 0.16, h * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.ellipse(w * 0.22 + stride, h * 0.42, w * 0.16, h * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

  // body
  ctx.fillStyle = '#ff8fc4'
  ctx.beginPath(); ctx.arc(0, 0, w * 0.48, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-w * 0.16, -h * 0.22, w * 0.14, h * 0.08, -0.5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#ff8fc4'

  // stub arms
  const armSwing = walking ? Math.sin(frame * 0.5 + Math.PI) * 8 : 0
  ctx.fillStyle = '#ff8fc4'
  ctx.beginPath(); ctx.ellipse(-w * 0.42, armSwing * 0.1, w * 0.14, h * 0.16, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.ellipse(w * 0.42, -armSwing * 0.1, w * 0.14, h * 0.16, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

  // blush + eyes
  ctx.fillStyle = 'rgba(255,90,140,0.5)'
  ctx.beginPath(); ctx.ellipse(-w * 0.28, h * 0.08, w * 0.08, h * 0.05, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(w * 0.28, h * 0.08, w * 0.08, h * 0.05, 0, 0, Math.PI * 2); ctx.fill()

  const inhalingWide = p.inhaling
  // Shirby's own look: a curly tuft on top
  ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5; ctx.fillStyle = '#ff6fae'
  ctx.beginPath(); ctx.moveTo(-w * 0.04, -h * 0.46); ctx.quadraticCurveTo(-w * 0.02, -h * 0.72, w * 0.14, -h * 0.66); ctx.quadraticCurveTo(w * 0.04, -h * 0.6, w * 0.1, -h * 0.5); ctx.stroke()
  ctx.beginPath(); ctx.arc(w * 0.14, -h * 0.66, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // big tall shiny eyes, blinking now and then
  const blink = Math.floor(frame / 6) % 40 === 0
  for (const ex of [w * 0.02, w * 0.22]) {
    const eh = blink ? 1.2 : (inhalingWide ? 8 : 6.5), ew = inhalingWide ? 3.6 : 3
    ctx.fillStyle = '#1a1220'; ctx.beginPath(); ctx.ellipse(ex, -h * 0.1, ew, eh, 0, 0, Math.PI * 2); ctx.fill()
    if (!blink) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, -h * 0.1 - eh * 0.45, ew * 0.55, eh * 0.3, 0, 0, Math.PI * 2); ctx.fill()
    }
  }

  // mouth: an inhale pulls into a big "o", otherwise a small smile
  if (inhalingWide) {
    ctx.fillStyle = '#7a1030'
    ctx.beginPath(); ctx.arc(w * 0.3, h * 0.16, w * 0.1, 0, Math.PI * 2); ctx.fill()
  } else if (p.mouthContent) {
    ctx.fillStyle = '#7a1030'
    ctx.beginPath(); ctx.ellipse(w * 0.3, h * 0.16, w * 0.09, h * 0.05, 0, 0, Math.PI * 2); ctx.fill()
  } else {
    ctx.strokeStyle = '#a5335c'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(w * 0.28, h * 0.12, w * 0.08, 0.15, Math.PI - 0.5); ctx.stroke()
  }

  // hat, if a power is equipped. A mega combo gets a genuinely different
  // look from any base power or any other combo — not just a different
  // color: a two-tone hat split between its two parents' actual colors
  // (never blended into a muddy average), a silhouette that varies by
  // tier (heavy = tall and broad, fast = short and sleek, balanced = the
  // standard wedge), and its own unique emoji worn on top. Three
  // independent signals, so no two of the 15 combos read the same.
  const powDisplay = getPowerDisplay(p.power)
  if (powDisplay?.mega) {
    const [aId, bId] = p.power.split('+')
    const a = POWERS[aId], b = POWERS[bId]
    const atk = MEGA_POWERS[p.power].attack
    const peakH = atk.tier === 'heavy' ? 0.85 : atk.tier === 'fast' ? 0.58 : 0.7
    const baseW = atk.tier === 'heavy' ? 0.36 : atk.tier === 'fast' ? 0.24 : 0.3
    ctx.fillStyle = a.hatColor
    ctx.beginPath()
    ctx.moveTo(-w * baseW, -h * 0.32); ctx.lineTo(0, -h * 0.32)
    ctx.lineTo(0, -h * peakH); ctx.lineTo(-w * baseW * 0.4, -h * (peakH - 0.06))
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = b.hatColor
    ctx.beginPath()
    ctx.moveTo(0, -h * 0.32); ctx.lineTo(w * baseW, -h * 0.32)
    ctx.lineTo(w * baseW * 0.4, -h * (peakH - 0.06)); ctx.lineTo(0, -h * peakH)
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = a.accent
    ctx.fillRect(-w * baseW - w * 0.02, -h * 0.36, w * baseW + w * 0.02, h * 0.08)
    ctx.fillStyle = b.accent
    ctx.fillRect(0, -h * 0.36, w * baseW + w * 0.02, h * 0.08)
    // The combo's own emoji, worn on top — un-mirror it (via a second
    // facing-scale that cancels the body's own ctx.scale(p.facing, 1)
    // from earlier) so it never reads backwards facing left.
    ctx.save()
    ctx.translate(0, -h * peakH - h * 0.2)
    ctx.scale(p.facing, 1)
    ctx.font = `${Math.round(w * 0.55)}px sans-serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(powDisplay.emoji, 0, 0)
    ctx.restore()
  } else if (powDisplay) {
    ctx.fillStyle = powDisplay.hatColor
    ctx.beginPath()
    ctx.moveTo(-w * 0.3, -h * 0.32)
    ctx.lineTo(w * 0.3, -h * 0.32)
    ctx.lineTo(w * 0.14, -h * 0.7)
    ctx.lineTo(-w * 0.14, -h * 0.7)
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = powDisplay.accent
    ctx.fillRect(-w * 0.32, -h * 0.36, w * 0.64, h * 0.08)
  }

  // an in-progress power attack gets a quick visual flourish — a mega's
  // flourish varies by its attack shape (see MEGA_POWERS in constants.js)
  // instead of always being the same plain white ring, so it reads as a
  // different move, not just a different color.
  const megaAtk = powDisplay?.mega ? MEGA_POWERS[p.power]?.attack : null
  if (p.attackTimer > 0) {
    if (megaAtk?.shape === 'arc') {
      ctx.strokeStyle = megaAtk.color; ctx.lineWidth = 5
      ctx.beginPath(); ctx.arc(w * 0.5, 0, w * (0.7 + (megaAtk.reachMult ? 0.4 : 0)), -0.7, 0.7); ctx.stroke()
    } else if (megaAtk?.shape === 'magnet') {
      ctx.strokeStyle = megaAtk.color; ctx.lineWidth = 3
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.8 - i * 0.25
        ctx.beginPath(); ctx.arc(0, 0, w * (0.6 + i * 0.35) * (p.attackTimer / 20), 0, Math.PI * 2); ctx.stroke()
      }
      ctx.globalAlpha = 1
    } else if (megaAtk?.shape === 'dash') {
      // three motion-streak lines trailing behind the dash, instead of a
      // ring — the attack IS the movement here, so the flourish should
      // read as "fast," not "a shape drawn around Shirby."
      ctx.strokeStyle = megaAtk.color; ctx.lineWidth = 3
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.7 - i * 0.2
        const yy = (i - 1) * h * 0.28
        ctx.beginPath(); ctx.moveTo(-w * 0.5, yy); ctx.lineTo(-w * (1.1 + i * 0.35), yy); ctx.stroke()
      }
      ctx.globalAlpha = 1
    } else if (megaAtk) {
      ctx.strokeStyle = megaAtk.color; ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(0, 0, w * 1.4 * (1 - p.attackTimer / 16), 0, Math.PI * 2); ctx.stroke()
    } else if (p.power === 'blade') {
      ctx.strokeStyle = '#dcdce8'; ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(w * 0.5, 0, w * 0.7, -0.6, 0.6); ctx.stroke()
    } else if (p.power === 'zap') {
      ctx.strokeStyle = 'rgba(245,224,80,0.7)'; ctx.lineWidth = 3
      ctx.beginPath(); ctx.arc(0, 0, w * 0.9 * (1 - p.attackTimer / 12), 0, Math.PI * 2); ctx.stroke()
    } else if (p.power === 'rock') {
      ctx.strokeStyle = 'rgba(168,152,120,0.7)'; ctx.lineWidth = 3
      ctx.beginPath(); ctx.arc(0, h * 0.4, w * 1.1 * (1 - p.attackTimer / 14), 0, Math.PI * 2); ctx.stroke()
    } else if (p.power === 'gust') {
      ctx.strokeStyle = 'rgba(216,240,255,0.75)'; ctx.lineWidth = 3
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.7 - i * 0.2
        const yy = (i - 1) * h * 0.26
        ctx.beginPath(); ctx.moveTo(-w * 0.45, yy); ctx.lineTo(-w * (1.0 + i * 0.3), yy); ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
  }
  if (p.power === 'ember' && p.emberTick > 0) {
    ctx.fillStyle = 'rgba(255,120,50,0.55)'
    ctx.beginPath(); ctx.ellipse(w * 0.7, 0, w * 0.55, h * 0.22, 0, 0, Math.PI * 2); ctx.fill()
  }
  if (p.power === 'zap') {
    ctx.strokeStyle = 'rgba(245,224,80,0.35)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(0, 0, w * 0.62, 0, Math.PI * 2); ctx.stroke()
  }
  if (p.starTimer > 0) {
    // a ring of little orbiting sparkles instead of the plain hit-flicker
    // this invincibility window would otherwise reuse — Forgotten Star is
    // a pickup, not damage, so it should look celebratory, not hurt.
    const n = 5
    for (let i = 0; i < n; i++) {
      const a = frame * 0.12 + (i / n) * Math.PI * 2
      const sx = Math.cos(a) * w * 0.85, sy = Math.sin(a) * h * 0.55
      ctx.fillStyle = i % 2 === 0 ? '#ffe873' : '#ffffff'
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a * 2)
      ctx.beginPath()
      for (let k = 0; k < 5; k++) {
        const a1 = (k / 5) * Math.PI * 2 - Math.PI / 2, a2 = a1 + Math.PI / 5
        ctx.lineTo(Math.cos(a1) * 4, Math.sin(a1) * 4)
        ctx.lineTo(Math.cos(a2) * 1.8, Math.sin(a2) * 1.8)
      }
      ctx.closePath(); ctx.fill()
      ctx.restore()
    }
  }

  ctx.restore()
  ctx.restore()
}

function hudText(ctx, text, x, y, color, size, align = 'left') {
  ctx.font = `900 ${size}px "Arial Black", "Fredoka", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y)
}
function heart(ctx, cx, cy, r, full) {
  ctx.fillStyle = full ? '#ff5a8a' : 'rgba(255,255,255,0.2)'
  ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.8)
  ctx.bezierCurveTo(cx - r * 1.4, cy - r * 0.6, cx - r * 0.5, cy - r * 1.3, cx, cy - r * 0.4)
  ctx.bezierCurveTo(cx + r * 0.5, cy - r * 1.3, cx + r * 1.4, cy - r * 0.6, cx, cy + r * 0.8)
  ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke()
}

function drawHUD(ctx, state) {
  const level = currentLevel(state)
  const p = state.player
  hudPill(ctx, 10, 8, 250, 34)
  hudText(ctx, String(state.score).padStart(6, '0'), 24, 26, '#fff', 17)
  hudText(ctx, `🔘 ${state.buttonCount}`, 120, 26, '#ffd23a', 15)
  hudText(ctx, `🩷 ×${Math.max(0, state.lives)}`, 190, 26, '#ff8fc4', 15)
  hudPill(ctx, W / 2 - 60, 8, 120, 34)
  hudText(ctx, `WORLD ${level.id}`, W / 2, 26, '#fff', 15, 'center')
  hudPill(ctx, W - 160, 8, 150, 34)
  for (let i = 0; i < 6; i++) heart(ctx, W - 142 + i * 23, 26, 8, i < p.hp)
  // the copied power, shown under the hearts
  if (p.power) {
    const d = getPowerDisplay(p.power)
    hudPill(ctx, W - 160, 48, 150, 28)
    hudText(ctx, d.name || p.power, W - 85, 62, d.color || '#fff', 13, 'center')
  }

  if (state.boss && state.boss.alive) {
    const boss = state.boss
    hudText(ctx, BOSS_NAMES[boss.shape] || 'BOSS', W / 2, 60, '#fff', 14, 'center')
    rr(ctx, W / 2 - 150, 72, 300, 16, 8); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke()
    rr(ctx, W / 2 - 148, 74, 296 * Math.max(0, boss.hp / boss.maxHp), 12, 6); ctx.fillStyle = '#ff5a6a'; ctx.fill()
  }

  if (state.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, state.messageTimer / 20)
    hudText(ctx, state.message, W / 2, state.boss && state.boss.alive ? 110 : 82, '#fff8e0', 18, 'center')
    ctx.globalAlpha = 1
  }
  if (state.status === 'levelTransition') {
    ctx.fillStyle = 'rgba(20,10,30,0.6)'
    ctx.fillRect(0, H / 2 - 60, W, 120)
    hudText(ctx, state.transitionLabel, W / 2, H / 2 - 14, '#ffd23a', 24, 'center')
    const next = LEVELS[state.levelIndex + 1]
    hudText(ctx, next ? `Wandering into World ${next.id}...` : 'The Forgotten Place goes quiet...', W / 2, H / 2 + 22, '#fff', 15, 'center')
  }
}

export function render(ctx, state) {
  ctx.resetFrame?.()
  const level = currentLevel(state)
  const themeId = state.horrorMode ? 'horror' : level.theme
  const theme = THEMES[themeId]
  ctx.save()
  applyShake(ctx, state)
  drawBackground(ctx, theme, state.camX, state.frame, themeId)
  drawGround(ctx, theme, level, state.camX, themeId)
  state.blocks.forEach(b => drawBlock(ctx, theme, b, state.camX, state.frame))
  state.buttons.forEach(c => drawButton(ctx, c, state.camX, state.frame))
  state.enemies.forEach(e => drawEnemy(ctx, e, state.camX, state.frame))
  if (state.boss) drawBoss(ctx, state.boss, state.camX, state.frame)
  state.projectiles.forEach(pr => drawProjectile(ctx, pr, state.camX, state.frame))
  const p = state.player
  if (p.onGround || p.y < GROUND_Y) footShadow(ctx, p.x - state.camX + p.w / 2, GROUND_Y, 18, 0.2)
  drawPlayer(ctx, p, state.camX, state.frame)
  drawParticles(ctx, state.particles, state.camX)
  ctx.restore()
  vignette(ctx, W, H, themeId === 'garden' ? 0.2 : 0.45)
  drawHUD(ctx, state)
}
