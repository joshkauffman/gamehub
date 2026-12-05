// ── The Obvious Mario Knockoff — rendering ────────────────────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates it.

import { W, H, GROUND_Y, THEMES } from './constants.js'
import { shade, bevelBlock, cloud, parallaxBand, vignette, sun, stars, footShadow, hudPill, applyShake, rr, INK } from '../shared/knockoffKit.js'
import { LEVELS } from './levels.js'
import { currentLevel } from './engine.js'
import { CHARACTERS } from './characters.js'

function drawBackground(ctx, theme, camX, frame) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, theme.sky[0])
  g.addColorStop(1, theme.sky[1])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  if (theme.night) stars(ctx, W, H, frame, 80)
  if (theme.sun) sun(ctx, W * 0.78 - camX * 0.02, 90, theme.night ? 26 : 34, theme.night ? '#f4f0d8' : '#fff3a0')
  // far layer: mountains / dunes / castle towers, slowest parallax
  if (theme.mountains) parallaxBand(ctx, W, camX, { factor: 0.12, baseY: GROUND_Y - 40, height: 170, color: theme.mountains, kind: 'peaks', period: 520, snow: theme.snow, seed: 2 })
  if (theme.dunes) parallaxBand(ctx, W, camX, { factor: 0.15, baseY: GROUND_Y - 10, height: 70, color: theme.dunes, kind: 'hills', period: 600, seed: 4 })
  if (theme.towers) {
    ctx.fillStyle = theme.towers
    const off = -((camX * 0.15) % 380)
    for (let x = off - 380; x < W + 380; x += 380) {
      ctx.fillRect(x + 40, GROUND_Y - 260, 70, 260); ctx.fillRect(x + 200, GROUND_Y - 200, 90, 200)
      for (let k = 0; k < 4; k++) { ctx.fillRect(x + 36 + k * 20, GROUND_Y - 278, 12, 18); ctx.fillRect(x + 196 + k * 24, GROUND_Y - 218, 14, 18) }
      ctx.fillStyle = 'rgba(255,170,60,0.55)'; ctx.fillRect(x + 66, GROUND_Y - 220, 14, 22); ctx.fillRect(x + 236, GROUND_Y - 160, 14, 22); ctx.fillStyle = theme.towers
    }
  }
  if (theme.cave) {
    // stalactites + glowing crystals for underground worlds
    const off = -((camX * 0.3) % 160)
    for (let x = off - 160; x < W + 160; x += 160) {
      ctx.fillStyle = theme.cave
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 20, 70 + (x % 3) * 10); ctx.lineTo(x + 40, 0); ctx.closePath(); ctx.fill()
      ctx.beginPath(); ctx.moveTo(x + 70, 0); ctx.lineTo(x + 84, 40); ctx.lineTo(x + 98, 0); ctx.closePath(); ctx.fill()
      const glow = 0.5 + Math.sin(frame * 0.05 + x) * 0.3
      ctx.fillStyle = `rgba(120,200,255,${glow * 0.6})`
      ctx.beginPath(); ctx.moveTo(x + 120, GROUND_Y); ctx.lineTo(x + 128, GROUND_Y - 34); ctx.lineTo(x + 136, GROUND_Y); ctx.closePath(); ctx.fill()
    }
  }
  if (theme.clouds) {
    for (let i = 0; i < 7; i++) {
      const span = W + 360
      const x = ((i * 310 - camX * 0.25 - frame * 0.15) % span + span) % span - 180
      cloud(ctx, x, 70 + (i % 3) * 46, 0.7 + (i % 2) * 0.35, theme.night ? 0.35 : 0.95)
    }
  }
  // near layer: rolling hills with bushes
  if (theme.hills) {
    parallaxBand(ctx, W, camX, { factor: 0.35, baseY: GROUND_Y + 4, height: 80, color: theme.hills, kind: 'hills', period: 460, outline: shade(theme.hills, -0.25), seed: 5 })
    const off = -((camX * 0.55) % 300)
    for (let x = off - 300; x < W + 300; x += 300) {
      ctx.fillStyle = shade(theme.hills, 0.05)
      ctx.beginPath(); ctx.arc(x + 40, GROUND_Y + 2, 22, Math.PI, 0); ctx.arc(x + 70, GROUND_Y + 2, 28, Math.PI, 0); ctx.arc(x + 100, GROUND_Y + 2, 20, Math.PI, 0); ctx.fill()
    }
  }
  if (theme.lava) {
    const glow = ctx.createLinearGradient(0, GROUND_Y - 120, 0, H)
    glow.addColorStop(0, 'rgba(255,90,20,0)'); glow.addColorStop(1, 'rgba(255,90,20,0.35)')
    ctx.fillStyle = glow; ctx.fillRect(0, GROUND_Y - 120, W, H)
    for (let i = 0; i < 12; i++) { const ph = (frame * 0.01 + i * 0.37) % 1; ctx.fillStyle = `rgba(255,${150 + i * 8},60,${1 - ph})`; ctx.fillRect((i * 97 + Math.sin(frame * 0.02 + i) * 30) % W, H - ph * 300, 3, 3) }
  }
  if (theme.snowfall) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    for (let i = 0; i < 50; i++) { const x = ((i * 131 + frame * 0.6 - camX * 0.4) % W + W) % W, y = ((i * 89 + frame * (1 + (i % 3) * 0.4)) % H); ctx.fillRect(x, y, 2.5, 2.5) }
  }
  if (theme.fog) {
    ctx.fillStyle = theme.fogColor || 'rgba(255,90,20,0.12)'
    for (let i = 0; i < 5; i++) {
      const x = ((i * 260 - camX * 0.4) % (W + 200) + (W + 200)) % (W + 200) - 100
      ctx.beginPath(); ctx.arc(x, H - 20, 90, Math.PI, 0); ctx.fill()
    }
  }
}

function drawGround(ctx, theme, level, camX, frame) {
  // Void under any gap gets the theme's tint (lava for the castle, sky for
  // the sky world) so pits read as a hazard, not a glitch.
  ctx.fillStyle = theme.void
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y)
  if (theme.lava) {
    for (let x = -((frame * 1.2) % 40); x < W; x += 40) { ctx.fillStyle = '#ff6a1a'; ctx.beginPath(); ctx.arc(x, GROUND_Y + 34 + Math.sin(frame * 0.08 + x) * 3, 22, Math.PI, 0); ctx.fill() }
    ctx.fillStyle = '#ffb02a'; ctx.fillRect(0, GROUND_Y + 40, W, H)
  }
  for (const seg of level.groundSegments) {
    const x0 = seg.x0 - camX, x1 = seg.x1 - camX
    if (x1 < 0 || x0 > W) continue
    // dirt body with pebbles
    ctx.fillStyle = theme.ground
    ctx.fillRect(x0, GROUND_Y, x1 - x0, H - GROUND_Y)
    ctx.fillStyle = shade(theme.ground, -0.12)
    for (let x = Math.floor(seg.x0 / 40) * 40; x < seg.x1; x += 40) {
      const sx = x - camX
      if (sx < -40 || sx > W) continue
      for (let k = 0; k < 3; k++) { const px = sx + ((x * 7 + k * 13) % 34) + 3, py = GROUND_Y + 22 + ((x * 3 + k * 23) % 50); ctx.beginPath(); ctx.ellipse(px, py, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill() }
    }
    ctx.fillStyle = shade(theme.ground, -0.2); ctx.fillRect(x0, GROUND_Y + 14, x1 - x0, 4)
    // grass / snow / sand top with a scalloped edge
    ctx.fillStyle = theme.groundTop
    ctx.fillRect(x0, GROUND_Y, x1 - x0, 14)
    ctx.beginPath()
    for (let x = x0; x < x1; x += 16) ctx.arc(x + 8, GROUND_Y + 14, 8, 0, Math.PI)
    ctx.fill()
    ctx.fillStyle = shade(theme.groundTop, 0.18); ctx.fillRect(x0, GROUND_Y, x1 - x0, 4)
    if (theme.tufts) {
      ctx.strokeStyle = shade(theme.groundTop, -0.15); ctx.lineWidth = 2
      for (let x = Math.ceil(seg.x0 / 70) * 70; x < seg.x1; x += 70) { const sx = x - camX + ((x * 13) % 30); ctx.beginPath(); ctx.moveTo(sx, GROUND_Y); ctx.lineTo(sx - 3, GROUND_Y - 7); ctx.moveTo(sx + 4, GROUND_Y); ctx.lineTo(sx + 5, GROUND_Y - 9); ctx.stroke() }
    }
    // dark outline on the cliff edges
    ctx.strokeStyle = INK; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(x0, H); ctx.lineTo(x0, GROUND_Y); ctx.lineTo(x1, GROUND_Y); ctx.lineTo(x1, H); ctx.stroke()
  }
}

function drawBlock(ctx, theme, b, camX, frame) {
  const x = b.x - camX, y = b.y - (b.bump > 0 ? Math.sin(b.bump / 8 * Math.PI) * 8 : 0)
  if (x < -50 || x > W + 50) return
  if (b.kind === 'question') {
    bevelBlock(ctx, x, y, b.w, b.h, b.used ? '#8a6a3a' : theme.block, { r: 5 })
    if (!b.used) {
      for (const [dx, dy] of [[5, 5], [b.w - 7, 5], [5, b.h - 7], [b.w - 7, b.h - 7]]) { ctx.fillStyle = shade(theme.block, -0.3); ctx.fillRect(x + dx, y + dy, 3, 3) }
      const bob = Math.sin(frame * 0.12) * 1.5
      ctx.font = 'bold 24px "Arial Black", sans-serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = shade(theme.block, -0.35); ctx.fillText('?', x + b.w / 2 + 2, y + b.h / 2 + 3 + bob)
      ctx.fillStyle = '#fff8e0'; ctx.fillText('?', x + b.w / 2, y + b.h / 2 + 1 + bob)
      // a little travelling shine
      const sh = (frame * 2 + b.x) % 160
      if (sh < 40) { ctx.save(); rr(ctx, x, y, b.w, b.h, 5); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x + sh - 10, y); ctx.lineTo(x + sh, y); ctx.lineTo(x + sh - 20, y + b.h); ctx.lineTo(x + sh - 30, y + b.h); ctx.fill(); ctx.restore() }
    }
  } else if (b.kind === 'brick' || b.kind === 'stair') {
    if (b.kind === 'brick' && b.used) return
    if (b.kind === 'stair') { bevelBlock(ctx, x, y, b.w, b.h, shade(theme.brick, -0.05), { r: 2 }); return }
    ctx.fillStyle = theme.brick
    ctx.fillRect(x, y, b.w, b.h)
    ctx.fillStyle = shade(theme.brick, -0.25)
    // mortar lines in a running-bond pattern
    ctx.fillRect(x, y + b.h / 2 - 1, b.w, 2)
    ctx.fillRect(x + b.w / 2 - 1, y, 2, b.h / 2)
    ctx.fillRect(x + b.w / 4 - 1, y + b.h / 2, 2, b.h / 2); ctx.fillRect(x + b.w * 3 / 4 - 1, y + b.h / 2, 2, b.h / 2)
    ctx.fillStyle = shade(theme.brick, 0.15); ctx.fillRect(x + 2, y + 2, b.w - 4, 3)
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, b.w - 2, b.h - 2)
  }
}

function drawPipe(ctx, p, camX, frame) {
  const x = p.x - camX
  if (x < -100 || x > W + 100) return
  const body = ctx.createLinearGradient(x, 0, x + p.w, 0)
  body.addColorStop(0, '#1f7a35'); body.addColorStop(0.25, '#5fe07f'); body.addColorStop(0.45, '#3fc75f'); body.addColorStop(1, '#16602a')
  ctx.fillStyle = body
  ctx.fillRect(x + 4, p.y + 14, p.w - 8, p.h - 14)
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x + 4, p.y + 14, p.w - 8, p.h - 14)
  const lip = ctx.createLinearGradient(x - 6, 0, x + p.w + 6, 0)
  lip.addColorStop(0, '#1f7a35'); lip.addColorStop(0.25, '#6af08a'); lip.addColorStop(0.45, '#3fc75f'); lip.addColorStop(1, '#16602a')
  ctx.fillStyle = lip
  rr(ctx, x - 6, p.y, p.w + 12, 20, 4); ctx.fill(); ctx.stroke()

  // Enterable pipes get a bouncing "press down" hint so it reads as a door,
  // not just an obstacle.
  if (p.enterable) {
    const bob = Math.sin(frame * 0.1) * 4
    ctx.fillStyle = '#fff8e0'; ctx.strokeStyle = INK; ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x + p.w / 2 - 10, p.y - 18 + bob)
    ctx.lineTo(x + p.w / 2 + 10, p.y - 18 + bob)
    ctx.lineTo(x + p.w / 2, p.y - 5 + bob)
    ctx.closePath(); ctx.fill(); ctx.stroke()
  }
}

// Walking mushroom-guys plus the newer types: hoppers (springy), flyers
// (winged, bob up and down) and spikies (DON'T stomp those).
function drawEnemy(ctx, e, camX, frame) {
  const x = e.x - camX
  if (x < -40 || x > W + 40) return
  const squished = e.squish > 0
  if (!e.flying) footShadow(ctx, x + e.w / 2, (e.baseY ?? e.y) + e.h, e.w * 0.9)
  ctx.save()
  ctx.translate(x + e.w / 2, e.y + e.h)
  if (squished) ctx.scale(1.35, 0.35)
  else if (e.kind === 'hopper') { const st = e.vy < 0 ? 1.15 : 0.95; ctx.scale(1 / st, st) }
  const walk = Math.sin(frame * 0.3 + e.x * 0.1)
  const dir = e.vx > 0 ? 1 : -1
  const colors = { walker: ['#9a5f38', '#f2d6a8'], hopper: ['#3fae4a', '#d8f8b0'], flyer: ['#7a5ad8', '#e8d8ff'], spiky: ['#d83a3a', '#ffd8c8'] }[e.kind || 'walker']
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  // feet
  if (!e.flying) for (const s of [-1, 1]) { ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.ellipse(s * 8 + (squished ? 0 : walk * 3 * s), -3, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  // wings
  if (e.flying) for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * e.w * 0.45, -e.h * 0.6); ctx.rotate(s * (0.4 + Math.sin(frame * 0.5) * 0.5)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * 8, 0, 11, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore() }
  // body/cap
  ctx.fillStyle = colors[0]
  ctx.beginPath(); ctx.ellipse(0, -e.h * 0.58, e.w * 0.56, e.h * 0.42, 0, Math.PI, 0); ctx.lineTo(e.w * 0.4, -e.h * 0.25); ctx.lineTo(-e.w * 0.4, -e.h * 0.25); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle = colors[1]
  rr(ctx, -e.w * 0.36, -e.h * 0.4, e.w * 0.72, e.h * 0.34, 6); ctx.fill(); ctx.stroke()
  if (e.kind === 'spiky') { ctx.fillStyle = '#fff4e8'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 6 - 4, -e.h * 0.9 + Math.abs(k) * 3); ctx.lineTo(k * 6, -e.h * 1.18 + Math.abs(k) * 3); ctx.lineTo(k * 6 + 4, -e.h * 0.9 + Math.abs(k) * 3); ctx.closePath(); ctx.fill(); ctx.stroke() } }
  if (!squished) {
    // angry eyes + brows looking where it's going
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * 5.5 + dir * 1.5, -e.h * 0.62, 4, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke()
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * 5.5 + dir * 2.8, -e.h * 0.6, 2.2, 0, Math.PI * 2); ctx.fill()
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(s * 10, -e.h * 0.84); ctx.lineTo(s * 2, -e.h * 0.76); ctx.stroke()
    }
  }
  ctx.restore()
}

// A big spiky shell-backed boss — bigger, angrier cousin of the regular
// enemies, with back spikes and horns. Flashes white after a hit.
function drawBoss(ctx, boss, camX, frame) {
  if (!boss.alive) return
  const x = boss.x - camX
  if (x < -100 || x > W + 100) return
  const flash = boss.invincible > 0 && Math.floor(boss.invincible / 4) % 2 === 0
  footShadow(ctx, x + boss.w / 2, boss.y + boss.h, boss.w * 1.1, 0.35)
  ctx.save()
  ctx.translate(x + boss.w / 2, boss.y + boss.h)
  const bounce = Math.abs(Math.sin(frame * 0.12)) * 3
  ctx.translate(0, -bounce)
  ctx.scale(boss.vx > 0 ? -1 : 1, 1)
  ctx.lineWidth = 3.5; ctx.strokeStyle = INK
  const body = flash ? '#ffffff' : '#3a8b2f', shell = flash ? '#eeeeee' : '#c86a2a'
  // shell with spikes
  for (let i = -2; i <= 2; i++) { ctx.fillStyle = flash ? '#ddd' : '#f4ead8'; ctx.beginPath(); ctx.moveTo(i * boss.w * 0.15 - 7, -boss.h * 0.82); ctx.lineTo(i * boss.w * 0.15, -boss.h * 1.08); ctx.lineTo(i * boss.w * 0.15 + 7, -boss.h * 0.82); ctx.closePath(); ctx.fill(); ctx.stroke() }
  ctx.fillStyle = shell; ctx.beginPath(); ctx.ellipse(6, -boss.h * 0.55, boss.w * 0.5, boss.h * 0.38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = shade('#c86a2a', -0.3); ctx.lineWidth = 2
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(6 + i * 18, -boss.h * 0.6, 10, 0, Math.PI * 2); ctx.stroke() }
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5
  // head
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(-boss.w * 0.38, -boss.h * 0.62, boss.w * 0.28, boss.h * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  for (const s of [-1, 1]) { ctx.fillStyle = '#f0d060'; ctx.beginPath(); ctx.moveTo(-boss.w * 0.38 + s * 10, -boss.h * 0.82); ctx.lineTo(-boss.w * 0.38 + s * 16, -boss.h * 1.02); ctx.lineTo(-boss.w * 0.38 + s * 3, -boss.h * 0.84); ctx.closePath(); ctx.fill(); ctx.stroke() }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-boss.w * 0.46, -boss.h * 0.66, 7, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#c0272d'; ctx.beginPath(); ctx.arc(-boss.w * 0.48, -boss.h * 0.65, 3.5, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-boss.w * 0.58, -boss.h * 0.78); ctx.lineTo(-boss.w * 0.38, -boss.h * 0.72); ctx.stroke()
  ctx.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-boss.w * 0.6 + k * 8, -boss.h * 0.5); ctx.lineTo(-boss.w * 0.57 + k * 8, -boss.h * 0.43); ctx.lineTo(-boss.w * 0.54 + k * 8, -boss.h * 0.5); ctx.closePath(); ctx.fill() }
  // legs
  for (const s of [-1, 1]) { ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(s * 18, -6, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  ctx.restore()
}

function drawMuncher(ctx, m, camX, frame) {
  const x = m.x - camX
  if (x < -40 || x > W + 40) return
  const chomp = Math.sin(frame * 0.25 + m.x) * 0.15
  ctx.save()
  ctx.translate(x + m.w / 2, m.y + m.h)
  ctx.fillStyle = '#173a12'
  ctx.fillRect(-3, -m.h, 6, m.h * 0.4)
  ctx.fillStyle = '#111'
  ctx.beginPath(); ctx.arc(0, -m.h * 0.85, m.w * 0.42, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ;[-1, 0, 1].forEach(i => {
    const wobble = 1 + chomp * i
    ctx.beginPath()
    ctx.moveTo(i * m.w * 0.2, -m.h * 0.85 - 2)
    ctx.lineTo(i * m.w * 0.2 - 4 * wobble, -m.h * 0.85 + 9)
    ctx.lineTo(i * m.w * 0.2 + 4 * wobble, -m.h * 0.85 + 9)
    ctx.closePath(); ctx.fill()
  })
  ctx.fillStyle = '#ff3b3b'
  ctx.beginPath()
  ctx.arc(-m.w * 0.16, -m.h * 0.95, 3, 0, Math.PI * 2)
  ctx.arc(m.w * 0.16, -m.h * 0.95, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawCoin(ctx, c, camX, frame) {
  if (c.taken) return
  const x = c.x - camX
  if (x < -30 || x > W + 30) return
  const s = Math.cos(frame * 0.09 + c.x * 0.02)
  const bob = Math.sin(frame * 0.07 + c.x) * 2
  ctx.save()
  ctx.translate(x + c.w / 2, c.y + c.h / 2 + bob)
  ctx.scale(Math.max(0.18, Math.abs(s)), 1)
  ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2)
  ctx.fillStyle = s > 0 ? '#ffd93d' : '#f0b020'; ctx.fill()
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#8a5a00'; ctx.stroke()
  ctx.fillStyle = '#fff6b0'; ctx.fillRect(-2, -7, 4, 14)
  ctx.restore()
  if ((frame + c.x) % 90 < 6) { ctx.fillStyle = '#fff'; ctx.fillRect(x + c.w / 2 + 6, c.y - 2 + bob, 3, 3) }
}

function drawPowerup(ctx, pu, camX, frame) {
  const x = pu.x - camX
  if (x < -50 || x > W + 50) return
  if (pu.type === 'shield') {
    const pulse = 1 + Math.sin(frame * 0.15) * 0.08
    ctx.save()
    ctx.translate(x + pu.w / 2, pu.y + pu.h / 2)
    ctx.scale(pulse, pulse)
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(120,200,255,0.35)'; ctx.fill()
    ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 2.5; ctx.stroke()
    ctx.beginPath(); ctx.arc(-5, -5, 4, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill()
    ctx.restore()
    return
  }
  if (pu.type === 'sneaker') {
    ctx.save()
    ctx.translate(x + pu.w / 2, pu.y + pu.h / 2)
    ctx.fillStyle = '#2fd0c0'
    ctx.beginPath(); ctx.ellipse(0, 4, 14, 8, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#1a8a7d'
    ctx.fillRect(-14, 4, 28, 5)
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(20, -10); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-20 - i * 4, -2 + i * 4); ctx.lineTo(-12 - i * 4, -2 + i * 4); ctx.stroke()
    }
    ctx.restore()
    return
  }
  if (pu.type === 'feather') {
    ctx.save()
    ctx.translate(x + pu.w / 2, pu.y + pu.h / 2)
    ctx.rotate(Math.sin(frame * 0.08) * 0.3)
    ctx.fillStyle = '#f5d97a'
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#c9a53c'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke()
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(i * 6, -2); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(i * 6, 6); ctx.stroke()
    }
    ctx.restore()
    return
  }
  if (pu.type === 'star') {
    const hue = (frame * 6) % 360
    ctx.fillStyle = `hsl(${hue},90%,60%)`
    ctx.save()
    ctx.translate(x + pu.w / 2, pu.y + pu.h / 2)
    ctx.rotate(frame * 0.15)
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a1 = (i / 5) * Math.PI * 2 - Math.PI / 2
      const a2 = a1 + Math.PI / 5
      ctx.lineTo(Math.cos(a1) * 14, Math.sin(a1) * 14)
      ctx.lineTo(Math.cos(a2) * 6, Math.sin(a2) * 6)
    }
    ctx.closePath(); ctx.fill()
    ctx.restore()
    return
  }
  if (pu.type === '1up') {
    ctx.fillStyle = '#3fae4a'
    ctx.beginPath(); ctx.arc(x + pu.w / 2, pu.y + pu.h * 0.4, pu.w / 2, Math.PI, 0); ctx.fill()
    ctx.fillStyle = '#fff2d9'; ctx.fillRect(x + 4, pu.y + pu.h * 0.4, pu.w - 8, pu.h * 0.4)
    ctx.fillStyle = '#fff'
    ;[0.28, 0.72].forEach(f => { ctx.beginPath(); ctx.arc(x + pu.w * f, pu.y + pu.h * 0.25, 4, 0, Math.PI * 2); ctx.fill() })
    return
  }
  const capColor = pu.type === 'fireflower' ? '#ff5a3c' : '#e8503c'
  ctx.fillStyle = capColor
  ctx.beginPath(); ctx.arc(x + pu.w / 2, pu.y + pu.h * 0.4, pu.w / 2, Math.PI, 0)
  ctx.fill()
  if (pu.type === 'fireflower') {
    ctx.fillStyle = '#ffd93d'
    ;[0.3, 0.5, 0.7].forEach(f => { ctx.beginPath(); ctx.arc(x + pu.w * f, pu.y + pu.h * 0.28, 4, 0, Math.PI * 2); ctx.fill() })
  }
  ctx.fillStyle = '#fff2d9'
  ctx.fillRect(x + 4, pu.y + pu.h * 0.4, pu.w - 8, pu.h * 0.4)
  ctx.fillStyle = '#fff'
  ;[0.28, 0.72].forEach(f => { ctx.beginPath(); ctx.arc(x + pu.w * f, pu.y + pu.h * 0.25, 4, 0, Math.PI * 2); ctx.fill() })
}

function drawFireball(ctx, fb, camX, frame) {
  const x = fb.x - camX
  ctx.save()
  ctx.translate(x, fb.y)
  ctx.rotate(frame * 0.5)
  ctx.fillStyle = fb.owner === 'boss' ? '#a04ad0' : '#ff7a1a'
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = fb.owner === 'boss' ? '#e0b8ff' : '#ffd93d'
  ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawFlag(ctx, level, camX, frame) {
  if (level.flagX == null) return
  const x = level.flagX - camX
  // pole with a shiny ball on top
  ctx.fillStyle = '#e8e8f0'; ctx.fillRect(x, GROUND_Y - 300, 7, 300)
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, GROUND_Y - 300, 7, 300)
  ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.arc(x + 3.5, GROUND_Y - 306, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // waving checkered flag
  ctx.save(); ctx.translate(x + 7, GROUND_Y - 290)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const wave = Math.sin(frame * 0.15 + i * 0.8) * 3
    ctx.fillStyle = (i + j) % 2 ? '#fff' : '#e8503c'
    ctx.fillRect(i * 11, j * 10 + wave, 11, 10)
  }
  ctx.restore()
  // a little fort past the pole, purely decorative
  const cx = x + 140
  bevelBlock(ctx, cx, GROUND_Y - 140, 220, 140, '#9a9aa8', { r: 2, inset: 6 })
  bevelBlock(ctx, cx + 70, GROUND_Y - 210, 80, 72, '#8a8a98', { r: 2 })
  for (let k = 0; k < 6; k++) bevelBlock(ctx, cx + k * 38, GROUND_Y - 160, 26, 22, '#9a9aa8', { r: 2, inset: 3 })
  for (let k = 0; k < 3; k++) bevelBlock(ctx, cx + 70 + k * 30, GROUND_Y - 228, 20, 20, '#8a8a98', { r: 2, inset: 3 })
  ctx.fillStyle = '#2a1a10'; rr(ctx, cx + 92, GROUND_Y - 74, 36, 74, 16); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#ffd86a'; ctx.fillRect(cx + 102, GROUND_Y - 190, 16, 22); ctx.strokeRect(cx + 102, GROUND_Y - 190, 16, 22)
}

// A cape flap trailing off the back of whatever body shape drew, and a
// shield bubble ring around the whole sprite — both generic overlays used
// regardless of which character body is underneath them.
function drawCapeFlap(ctx, bodyW, bodyY, bodyH, frame) {
  const flap = Math.sin(frame * 0.3) * 6
  ctx.fillStyle = '#f5d97a'
  ctx.beginPath()
  ctx.moveTo(-bodyW / 2 - 2, bodyY + 2)
  ctx.lineTo(-bodyW / 2 - 16 - flap, bodyY + bodyH * 0.5)
  ctx.lineTo(-bodyW / 2 - 2, bodyY + bodyH)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#c9a53c'; ctx.lineWidth = 1.5; ctx.stroke()
}

function drawShieldRing(ctx, w, h) {
  ctx.strokeStyle = 'rgba(150,220,255,0.9)'
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.arc(0, 0, Math.max(w, h) * 0.62, 0, Math.PI * 2); ctx.stroke()
  ctx.fillStyle = 'rgba(150,220,255,0.15)'
  ctx.fill()
}

// A side-view plumber-guy, drawn as layered rounded shapes rather than a
// pixel bitmap — cap+brim, poofy sideburn hair, big nose, mustache,
// overalls with a bib button, one visible sleeve/glove, and two-tone shoes.
// Recolors for the fire form (white overalls, red shirt) and flashes
// through a color cycle while starred. bodyScale/headScale let the same
// routine read as bulkier (Wario) or lankier (Waluigi) without new geometry.
function drawPlumberBody(ctx, p, w, h, frame, character, starred, accentCycle) {
  const baseCap = character.cap
  const capColor = starred ? accentCycle : baseCap
  const overallColor = p.powerState === 'fire' ? '#f4f0e6' : character.overall
  const overallDark = p.powerState === 'fire' ? '#d8d0bc' : character.overallDark
  const skin = '#f2c299'
  const hairMustache = character.hair
  const headScale = character.headScale || 1

  const headH = h * 0.34
  const bodyH = h * 0.5
  const legH = h * 0.16
  const bodyW = w * 0.82 * (character.bodyScale || 1)

  // legs — a light walk-cycle wiggle while moving
  const walking = Math.abs(p.vx) > 0.3 && p.onGround
  const stride = walking ? Math.sin(frame * 0.5) * (w * 0.12) : 0
  ctx.fillStyle = p.sneakerTimer > 0 ? '#2fd0c0' : hairMustache
  ctx.fillRect(-bodyW / 2 - stride * 0.3, h / 2 - legH, bodyW * 0.42, legH)
  ctx.fillRect(bodyW / 2 - bodyW * 0.42 + stride * 0.3, h / 2 - legH, bodyW * 0.42, legH)

  // body / overalls
  const bodyY = h / 2 - legH - bodyH
  ctx.fillStyle = overallColor
  ctx.beginPath()
  ctx.roundRect(-bodyW / 2, bodyY, bodyW, bodyH, 6)
  ctx.fill()
  // bib + strap
  ctx.fillStyle = overallDark
  ctx.fillRect(-bodyW * 0.12, bodyY, bodyW * 0.36, bodyH * 0.42)
  ctx.fillRect(bodyW * 0.08, bodyY - 3, bodyW * 0.12, 8)
  ctx.fillStyle = '#ffd93d'
  ctx.beginPath(); ctx.arc(bodyW * 0.06, bodyY + bodyH * 0.2, 2.6, 0, Math.PI * 2); ctx.fill()
  // shirt sleeve (front arm) + glove
  const armSwing = walking ? Math.sin(frame * 0.5 + Math.PI) * 6 : (p.onGround ? 0 : -14)
  ctx.fillStyle = starred ? capColor : baseCap
  if (p.powerState === 'fire') ctx.fillStyle = starred ? capColor : '#e8503c'
  ctx.save()
  ctx.translate(bodyW * 0.3, bodyY + bodyH * 0.12)
  ctx.rotate((armSwing * Math.PI) / 180)
  ctx.fillRect(-4, 0, 9, bodyH * 0.42)
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(0.5, bodyH * 0.42, 5.5, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  // back sleeve peek
  ctx.fillStyle = p.powerState === 'fire' ? '#e8503c' : baseCap
  ctx.fillRect(-bodyW / 2 - 2, bodyY, 8, bodyH * 0.32)

  // head — scaled around its own center so a bigger/smaller head doesn't
  // shift bodyY/bodyW (which the cape/shield overlays rely on downstream).
  const headY = bodyY - headH * 0.72
  ctx.save()
  ctx.translate(0, headY + headH / 2)
  ctx.scale(headScale, headScale)
  ctx.translate(0, -(headY + headH / 2))
  ctx.fillStyle = skin
  ctx.beginPath()
  ctx.roundRect(-w * 0.34, headY, w * 0.68, headH, 8)
  ctx.fill()
  // sideburn / hair poof at the back of the head
  ctx.fillStyle = hairMustache
  ctx.beginPath(); ctx.arc(-w * 0.22, headY + headH * 0.55, w * 0.14, 0, Math.PI * 2); ctx.fill()
  // cap dome + brim
  ctx.fillStyle = capColor
  ctx.beginPath()
  ctx.roundRect(-w * 0.36, headY - headH * 0.5, w * 0.72, headH * 0.62, 7)
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(w * 0.02, headY - headH * 0.06, w * 0.42, headH * 0.22, 4)
  ctx.fill()
  // nose
  ctx.fillStyle = skin
  ctx.beginPath(); ctx.arc(w * 0.3, headY + headH * 0.6, w * 0.13, 0, Math.PI * 2); ctx.fill()
  // eye
  ctx.fillStyle = '#1a1a1a'
  ctx.beginPath(); ctx.arc(w * 0.08, headY + headH * 0.42, 2.4, 0, Math.PI * 2); ctx.fill()
  // mustache
  ctx.fillStyle = hairMustache
  ctx.beginPath()
  ctx.ellipse(w * 0.16, headY + headH * 0.78, w * 0.24, headH * 0.16, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  return { bodyW, bodyY, bodyH }
}

// A dress-and-crown frame for the royal cast (Peach/Daisy/Rosalina) — a
// bell-shaped skirt instead of overalls, flowing hair instead of a cap.
function drawRoyalBody(ctx, p, w, h, frame, character, starred, accentCycle) {
  const dressColor = p.powerState === 'fire' ? '#f4f0e6' : character.dress
  const dressDark = p.powerState === 'fire' ? '#d8d0bc' : character.dressDark
  const skin = '#f2c299'
  const hair = character.hair
  const crownColor = starred ? accentCycle : character.crown

  const headH = h * 0.32
  const bodyH = h * 0.54
  const legH = h * 0.1
  const bodyW = w * 0.92

  const walking = Math.abs(p.vx) > 0.3 && p.onGround
  const stride = walking ? Math.sin(frame * 0.5) * (w * 0.08) : 0

  // feet peeking under the dress hem
  ctx.fillStyle = p.sneakerTimer > 0 ? '#2fd0c0' : '#fff5e8'
  ctx.fillRect(-w * 0.14 - stride * 0.3, h / 2 - legH, w * 0.14, legH)
  ctx.fillRect(stride * 0.3, h / 2 - legH, w * 0.14, legH)

  // dress — a bell shape flaring from the waist to the hem
  const bodyY = h / 2 - legH - bodyH
  const waistY = bodyY + bodyH * 0.3
  ctx.fillStyle = dressColor
  ctx.beginPath()
  ctx.moveTo(-bodyW * 0.18, waistY)
  ctx.lineTo(bodyW * 0.18, waistY)
  ctx.lineTo(bodyW / 2, bodyY + bodyH)
  ctx.lineTo(-bodyW / 2, bodyY + bodyH)
  ctx.closePath()
  ctx.fill()
  // bodice
  ctx.fillStyle = dressDark
  ctx.beginPath()
  ctx.roundRect(-bodyW * 0.2, bodyY, bodyW * 0.4, bodyH * 0.34, 4)
  ctx.fill()
  // brooch
  ctx.fillStyle = '#ffd93d'
  ctx.beginPath(); ctx.arc(0, bodyY + bodyH * 0.16, 2.6, 0, Math.PI * 2); ctx.fill()

  // sleeve/arm (front)
  const armSwing = walking ? Math.sin(frame * 0.5 + Math.PI) * 6 : (p.onGround ? 0 : -14)
  ctx.fillStyle = dressColor
  ctx.save()
  ctx.translate(bodyW * 0.28, bodyY + bodyH * 0.14)
  ctx.rotate((armSwing * Math.PI) / 180)
  ctx.fillRect(-4, 0, 8, bodyH * 0.34)
  ctx.fillStyle = skin
  ctx.beginPath(); ctx.arc(0.5, bodyH * 0.34, 5, 0, Math.PI * 2); ctx.fill()
  ctx.restore()

  // head
  const headY = bodyY - headH * 0.7
  ctx.fillStyle = skin
  ctx.beginPath()
  ctx.roundRect(-w * 0.32, headY, w * 0.64, headH, 8)
  ctx.fill()
  // hair framing the face and flowing past the shoulders
  ctx.fillStyle = hair
  ctx.beginPath(); ctx.ellipse(-w * 0.2, headY + headH * 0.75, w * 0.16, headH * 0.55, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath()
  ctx.roundRect(-w * 0.34, headY - headH * 0.08, w * 0.7, headH * 0.4, 6)
  ctx.fill()
  // crown
  ctx.fillStyle = crownColor
  ctx.beginPath()
  ctx.moveTo(-w * 0.24, headY - headH * 0.06)
  ctx.lineTo(-w * 0.14, headY - headH * 0.32)
  ctx.lineTo(-w * 0.02, headY - headH * 0.1)
  ctx.lineTo(w * 0.1, headY - headH * 0.34)
  ctx.lineTo(w * 0.2, headY - headH * 0.06)
  ctx.closePath()
  ctx.fill()
  // eye
  ctx.fillStyle = '#1a1a1a'
  ctx.beginPath(); ctx.arc(w * 0.08, headY + headH * 0.42, 2.2, 0, Math.PI * 2); ctx.fill()
  // small smile
  ctx.strokeStyle = '#a5652f'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.arc(w * 0.14, headY + headH * 0.58, 3, 0.1, Math.PI - 0.4); ctx.stroke()

  return { bodyW, bodyY, bodyH }
}

// A big spotted mushroom-cap frame for Toad/Toadette — the "hat" is most of
// the head, with a small face and a plain vest instead of overalls.
function drawMushroomBody(ctx, p, w, h, frame, character, starred, accentCycle) {
  const capColor = starred ? accentCycle : character.cap
  const vestColor = p.powerState === 'fire' ? '#f4f0e6' : character.vest
  const skin = character.skin

  const headH = h * 0.4
  const bodyH = h * 0.44
  const legH = h * 0.16
  const bodyW = w * 0.8

  const walking = Math.abs(p.vx) > 0.3 && p.onGround
  const stride = walking ? Math.sin(frame * 0.5) * (w * 0.12) : 0
  ctx.fillStyle = p.sneakerTimer > 0 ? '#2fd0c0' : '#7a4a22'
  ctx.fillRect(-bodyW / 2 - stride * 0.3, h / 2 - legH, bodyW * 0.42, legH)
  ctx.fillRect(bodyW / 2 - bodyW * 0.42 + stride * 0.3, h / 2 - legH, bodyW * 0.42, legH)

  // vest
  const bodyY = h / 2 - legH - bodyH
  ctx.fillStyle = vestColor
  ctx.beginPath()
  ctx.roundRect(-bodyW / 2, bodyY, bodyW, bodyH, 8)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillRect(-bodyW * 0.1, bodyY, bodyW * 0.2, bodyH * 0.5)

  // arm
  const armSwing = walking ? Math.sin(frame * 0.5 + Math.PI) * 6 : (p.onGround ? 0 : -14)
  ctx.fillStyle = vestColor
  ctx.save()
  ctx.translate(bodyW * 0.32, bodyY + bodyH * 0.1)
  ctx.rotate((armSwing * Math.PI) / 180)
  ctx.fillRect(-4, 0, 8, bodyH * 0.4)
  ctx.fillStyle = skin
  ctx.beginPath(); ctx.arc(0.5, bodyH * 0.4, 5, 0, Math.PI * 2); ctx.fill()
  ctx.restore()

  const headY = bodyY - headH * 0.5

  // pigtails (Toadette), drawn before the cap so the cap overlaps their base
  if (character.pigtails) {
    ctx.fillStyle = '#f5a63a'
    ctx.beginPath(); ctx.arc(-w * 0.34, headY + headH * 0.2, w * 0.09, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(w * 0.34, headY + headH * 0.1, w * 0.09, 0, Math.PI * 2); ctx.fill()
  }

  // face peeking under the cap
  ctx.fillStyle = skin
  ctx.beginPath()
  ctx.roundRect(-w * 0.26, headY + headH * 0.35, w * 0.52, headH * 0.4, 6)
  ctx.fill()

  // mushroom cap dome + rim
  ctx.fillStyle = capColor
  ctx.beginPath()
  ctx.ellipse(0, headY, w * 0.4, headH * 0.42, 0, Math.PI, 0)
  ctx.fill()
  ctx.fillRect(-w * 0.4, headY, w * 0.8, headH * 0.18)
  // spots
  ctx.fillStyle = character.spots
  ;[[-w * 0.2, headY - headH * 0.12], [w * 0.12, headY - headH * 0.2], [w * 0.28, headY - headH * 0.02]].forEach(([sx, sy]) => {
    ctx.beginPath(); ctx.arc(sx, sy, w * 0.06, 0, Math.PI * 2); ctx.fill()
  })

  // eyes
  ctx.fillStyle = '#1a1a1a'
  ctx.beginPath()
  ctx.arc(-w * 0.02, headY + headH * 0.5, 2, 0, Math.PI * 2)
  ctx.arc(w * 0.14, headY + headH * 0.5, 2, 0, Math.PI * 2)
  ctx.fill()

  return { bodyW, bodyY, bodyH }
}

// A dinosaur frame for Yoshi — egg-shaped torso, snout, saddle, stubby
// boot-feet, no cap or overalls concept at all.
function drawYoshiBody(ctx, p, w, h, frame, character, starred, accentCycle) {
  const mainColor = p.powerState === 'fire' ? '#f4f0e6' : character.main
  const saddleColor = starred ? accentCycle : character.saddle
  const belly = character.belly

  const legH = h * 0.16
  const bodyH = h * 0.56
  const bodyW = w * 0.9
  const bodyY = h / 2 - legH - bodyH

  const walking = Math.abs(p.vx) > 0.3 && p.onGround
  const stride = walking ? Math.sin(frame * 0.5) * (w * 0.1) : 0

  // stubby boot-feet
  ctx.fillStyle = p.sneakerTimer > 0 ? '#2fd0c0' : '#e8503c'
  ctx.beginPath(); ctx.ellipse(-bodyW * 0.24 - stride * 0.2, h / 2 - legH * 0.3, bodyW * 0.16, legH * 0.5, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(bodyW * 0.24 + stride * 0.2, h / 2 - legH * 0.3, bodyW * 0.16, legH * 0.5, 0, 0, Math.PI * 2); ctx.fill()

  // tail nub
  ctx.fillStyle = mainColor
  ctx.beginPath(); ctx.ellipse(-bodyW * 0.5, bodyY + bodyH * 0.7, bodyW * 0.14, bodyH * 0.18, -0.4, 0, Math.PI * 2); ctx.fill()

  // egg-shaped torso
  ctx.beginPath()
  ctx.ellipse(0, bodyY + bodyH * 0.55, bodyW * 0.46, bodyH * 0.5, 0, 0, Math.PI * 2)
  ctx.fill()
  // belly patch
  ctx.fillStyle = belly
  ctx.beginPath()
  ctx.ellipse(bodyW * 0.02, bodyY + bodyH * 0.68, bodyW * 0.28, bodyH * 0.3, 0, 0, Math.PI * 2)
  ctx.fill()
  // saddle
  ctx.fillStyle = saddleColor
  ctx.beginPath()
  ctx.roundRect(-bodyW * 0.22, bodyY + bodyH * 0.16, bodyW * 0.44, bodyH * 0.18, 4)
  ctx.fill()

  // head + snout
  const headCx = bodyW * 0.34
  const headCy = bodyY + bodyH * 0.14
  ctx.fillStyle = mainColor
  ctx.beginPath(); ctx.ellipse(headCx, headCy, bodyW * 0.26, bodyH * 0.24, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath()
  ctx.roundRect(headCx + bodyW * 0.06, headCy + bodyH * 0.02, bodyW * 0.26, bodyH * 0.14, 6)
  ctx.fill()
  // eye
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(headCx + bodyW * 0.08, headCy - bodyH * 0.06, 5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#1a1a1a'
  ctx.beginPath(); ctx.arc(headCx + bodyW * 0.1, headCy - bodyH * 0.06, 2.2, 0, Math.PI * 2); ctx.fill()

  return { bodyW, bodyY, bodyH, mouthX: headCx + bodyW * 0.32, mouthY: headCy + bodyH * 0.09 }
}

// The tongue flick, timed against p.tongueTimer counting down from
// TONGUE_DURATION — extends fast, holds briefly, then snaps back.
function drawTongue(ctx, mouthX, mouthY, timer) {
  const t = timer / 14
  const len = 44 * Math.sin(Math.min(t * 1.6, 1) * Math.PI)
  ctx.strokeStyle = '#ff6fae'; ctx.lineWidth = 6; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.lineTo(mouthX + len, mouthY); ctx.stroke()
  ctx.fillStyle = '#ff6fae'
  ctx.beginPath(); ctx.arc(mouthX + len, mouthY, 4.5, 0, Math.PI * 2); ctx.fill()
}

const BODY_DRAWERS = { plumber: drawPlumberBody, royal: drawRoyalBody, mushroom: drawMushroomBody, yoshi: drawYoshiBody }

export function drawPlayer(ctx, p, camX, frame, character = CHARACTERS[0]) {
  if (p.invincible > 0 && p.starTimer <= 0 && Math.floor(p.invincible / 4) % 2 === 0 && !p.dead) return
  const x = p.x - camX
  const w = p.w, h = p.h
  ctx.save()
  ctx.translate(x + w / 2, p.y + h / 2)
  if (p.dead) ctx.rotate(Math.PI)
  ctx.scale(p.facing, 1)

  const starColors = ['#ff4d4d', '#ffd93d', '#4dd2ff', '#7bff4d', '#ff4dde']
  const starred = p.starTimer > 0
  const accentCycle = starColors[Math.floor(frame / 4) % starColors.length]

  const drawBody = BODY_DRAWERS[character.body] || drawPlumberBody
  const { bodyW, bodyY, bodyH, mouthX, mouthY } = drawBody(ctx, p, w, h, frame, character, starred, accentCycle)

  // cape and shield are cosmetic overlays shared by every body type
  if (p.powerState === 'cape') drawCapeFlap(ctx, bodyW, bodyY, bodyH, frame)
  if (p.tongueTimer > 0 && mouthX != null) drawTongue(ctx, mouthX, mouthY, p.tongueTimer)
  if (p.shield) drawShieldRing(ctx, w, h)

  ctx.restore()
}

function drawParticles(ctx, particles, camX) {
  particles.forEach(pt => {
    const a = Math.max(0, pt.life / 24)
    ctx.globalAlpha = a
    ctx.fillStyle = pt.color
    ctx.beginPath(); ctx.arc(pt.x - camX, pt.y, 2 + a * 3, 0, Math.PI * 2); ctx.fill()
    ctx.globalAlpha = 1
  })
}

function hudText(ctx, text, x, y, color = '#fff', size = 18, align = 'left') {
  ctx.font = `900 ${size}px "Arial Black", "Fredoka", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = color; ctx.fillText(text, x, y)
}

function drawHUD(ctx, state) {
  const level = currentLevel(state)
  hudPill(ctx, 10, 8, 170, 34); hudText(ctx, `★ ${String(state.score).padStart(6, '0')}`, 24, 26, '#fff')
  hudPill(ctx, 190, 8, 110, 34)
  ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.ellipse(210, 25, 8, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
  hudText(ctx, `× ${state.coinCount}`, 224, 26, '#ffd93d')
  hudPill(ctx, 310, 8, 110, 34); hudText(ctx, `♥ × ${Math.max(0, state.lives)}`, 324, 26, '#ff7a8a')
  hudPill(ctx, W - 270, 8, 130, 34); hudText(ctx, `⏱ ${state.time}`, W - 256, 26, state.time < 40 ? '#ff6a6a' : '#fff')
  hudPill(ctx, W - 130, 8, 120, 34); hudText(ctx, `WORLD ${level.id}`, W - 70, 26, '#9ae8ff', 15, 'center')

  if (state.boss && state.boss.alive) {
    const boss = state.boss
    hudText(ctx, 'BOSS', W / 2, 60, '#ff8a6a', 14, 'center')
    rr(ctx, W / 2 - 150, 70, 300, 16, 8); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill()
    rr(ctx, W / 2 - 148, 72, 296 * Math.max(0, boss.hp / boss.maxHp), 12, 6); ctx.fillStyle = '#e8503c'; ctx.fill()
    rr(ctx, W / 2 - 150, 70, 300, 16, 8); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke()
  }

  if (state.messageTimer > 0) hudText(ctx, state.message, W / 2, 110, '#fff8e0', 18, 'center')
  if (state.status === 'levelTransition') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(0, H / 2 - 60, W, 120)
    hudText(ctx, state.transitionLabel, W / 2, H / 2 - 14, '#ffd93d', 28, 'center')
    const next = LEVELS[state.levelIndex + 1]
    hudText(ctx, next ? `Next up: World ${next.id}${next.name ? ` — ${next.name}` : ''}` : 'Loading the ending...', W / 2, H / 2 + 24, '#fff', 16, 'center')
  }
}

export function render(ctx, state) {
  const level = currentLevel(state)
  // A whole-hub cheat (press H): every course renders with the horror
  // palette regardless of its own theme, until toggled back off.
  const theme = state.horrorMode ? THEMES.horror : THEMES[level.theme]
  ctx.resetFrame?.()
  ctx.save()
  applyShake(ctx, state)
  drawBackground(ctx, theme, state.camX, state.frame)
  drawGround(ctx, theme, level, state.camX, state.frame)
  state.pipes.forEach(p => drawPipe(ctx, p, state.camX, state.frame))
  state.blocks.forEach(b => drawBlock(ctx, theme, b, state.camX, state.frame))
  state.munchers.forEach(m => drawMuncher(ctx, m, state.camX, state.frame))
  state.coins.forEach(c => drawCoin(ctx, c, state.camX, state.frame))
  state.powerups.forEach(pu => drawPowerup(ctx, pu, state.camX, state.frame))
  state.fireballs.forEach(fb => drawFireball(ctx, fb, state.camX, state.frame))
  state.enemies.forEach(e => drawEnemy(ctx, e, state.camX, state.frame))
  if (state.boss) drawBoss(ctx, state.boss, state.camX, state.frame)
  drawFlag(ctx, level, state.camX, state.frame)
  const p = state.player
  if (!p.dead && p.onGround) footShadow(ctx, p.x - state.camX + p.w / 2, p.y + p.h, p.w)
  // ink outline around whichever character body is drawn
  ctx.save()
  ctx.filter = 'drop-shadow(2px 0 0 #1a1220) drop-shadow(-2px 0 0 #1a1220) drop-shadow(0 2px 0 #1a1220) drop-shadow(0 -2px 0 #1a1220)'
  drawPlayer(ctx, p, state.camX, state.frame, state.character)
  ctx.restore()
  drawParticles(ctx, state.particles, state.camX)
  ctx.restore()
  vignette(ctx, W, H, theme.night || theme.cave ? 0.45 : 0.22)
  drawHUD(ctx, state)
}
