// ── The Obvious Sonic Knockoff — rendering ────────────────────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates it
// (except the screen-shake decay).

import { W, H, HUD_H, ENEMY_DEFS, BOSS_HP } from './constants.js'
import { currentZone } from './engine.js'
import { shade, cloud, parallaxBand, vignette, sun, stars, footShadow, hudPill, applyShake, rr, INK } from '../shared/knockoffKit.js'

const THEMES = {
  green: { sky: ['#3aa8f0', '#c8f0ff'], top: '#5fd84a', soil: '#b8743a', soil2: '#8a5226', far: '#7ab8e8', farSnow: '#eef8ff', mid: '#3aa84a', sun: true, clouds: true, flowers: true, water: '#3a9ae8' },
  rust: { sky: ['#e8904a', '#ffe2a8'], top: '#d88a3a', soil: '#8a4a22', soil2: '#5a2a10', far: '#b8602a', mid: '#7a3a1a', sun: true, pipes: true, clouds: true },
  frost: { sky: ['#8ad0f8', '#f4fbff'], top: '#f4fbff', soil: '#5a8ac8', soil2: '#3a6aa8', far: '#a8c8ea', farSnow: '#ffffff', mid: '#cfe6fa', sun: true, clouds: true, snow: true, ice: true },
  neon: { sky: ['#0a0428', '#3a1060'], top: '#ff3ad8', soil: '#1a1040', soil2: '#100828', far: '#1a0a3a', mid: '#2a1050', night: true, city: true },
  cloud: { sky: ['#ffb8d8', '#fff4e0'], top: '#ffffff', soil: '#f0d0f0', soil2: '#d8b0e0', far: '#ffd8ec', mid: '#ffffff', sun: true, clouds: true, cloudGround: true },
  core: { sky: ['#2a0610', '#7a1a1a'], top: '#ff6a3d', soil: '#4a1a1a', soil2: '#2a0a0a', far: '#3a0a0a', mid: '#5a1a14', lava: true },
}

function drawBackground(ctx, th, camX, frame) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  if (th.night) stars(ctx, W, H, frame, 90)
  if (th.sun) sun(ctx, W * 0.8 - camX * 0.01, 100, 34)
  if (th.city) {
    // neon skyline with blinking windows
    const off = -((camX * 0.15) % 240)
    for (let x = off - 240; x < W + 240; x += 60) {
      const i = Math.round((x - off) / 60) + 40
      const h = 120 + Math.abs(Math.sin(i * 2.3)) * 200
      ctx.fillStyle = '#12082e'; ctx.fillRect(x, H - 80 - h, 52, h + 80)
      for (let wy = H - 70 - h; wy < H - 90; wy += 18) for (let wx = x + 6; wx < x + 46; wx += 12) {
        if (Math.sin(wx * 7 + wy * 3 + Math.floor(frame / 40 + i)) > 0.3) { ctx.fillStyle = ['#ff3ad8', '#3af0ff', '#ffe03a'][(i + wy) % 3]; ctx.fillRect(wx, wy, 6, 8) }
      }
    }
  } else {
    parallaxBand(ctx, W, camX, { factor: 0.1, baseY: H - 100, height: 200, color: th.far, kind: th.lava ? 'peaks' : 'peaks', period: 560, snow: th.farSnow || null, seed: 3 })
  }
  if (th.lava) {
    for (let i = 0; i < 14; i++) { const ph = (frame * 0.008 + i * 0.29) % 1; ctx.fillStyle = `rgba(255,${120 + i * 9},40,${1 - ph})`; ctx.fillRect((i * 83 + Math.sin(frame * 0.02 + i) * 40) % W, H - ph * 360, 3, 3) }
  }
  if (th.water) {
    const wy = H - 110
    ctx.fillStyle = th.water; ctx.fillRect(0, wy, W, H - wy)
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    for (let x = -((camX * 0.2 + frame * 0.5) % 60); x < W; x += 60) ctx.fillRect(x, wy + 10 + Math.sin(x + frame * 0.05) * 3, 26, 3)
  }
  if (th.clouds) for (let i = 0; i < 6; i++) { const span = W + 360; const x = ((i * 330 - camX * 0.2 - frame * 0.2) % span + span) % span - 180; cloud(ctx, x, 60 + (i % 3) * 50, 0.7 + (i % 2) * 0.3, th.cloudGround ? 0.8 : 0.9) }
  if (th.pipes) {
    const off = -((camX * 0.3) % 300)
    for (let x = off - 300; x < W + 300; x += 300) {
      ctx.fillStyle = '#6a3214'; ctx.fillRect(x + 40, H - 300, 40, 300); ctx.fillRect(x + 40, H - 300, 180, 30)
      ctx.fillStyle = '#8a4a22'; ctx.fillRect(x + 46, H - 300, 8, 300)
      const smoke = (((frame * 0.4 + x) % 80) + 80) % 80
      ctx.fillStyle = `rgba(80,60,50,${0.5 - smoke / 160})`; ctx.beginPath(); ctx.arc(x + 60, H - 310 - smoke, 14 + smoke * 0.2, 0, Math.PI * 2); ctx.fill()
    }
  }
  if (!th.city) parallaxBand(ctx, W, camX, { factor: 0.35, baseY: H - 40, height: 90, color: th.mid, kind: 'hills', period: 480, outline: th.cloudGround ? null : shade(th.mid, -0.25), seed: 7 })
  if (th.snow) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 60; i++) ctx.fillRect(((i * 137 + frame * 0.7 - camX * 0.5) % W + W) % W, (i * 71 + frame * (1 + (i % 3) * 0.5)) % H, 2.5, 2.5) }
}

function drawGround(ctx, zone, th, camX, frame) {
  for (const s of zone.groundSegments) {
    const x0 = s.x0 - camX, x1 = s.x1 - camX
    if (x1 < -10 || x0 > W + 10) continue
    // soil body with banded layers
    ctx.save()
    ctx.beginPath(); ctx.moveTo(x0, s.y0); ctx.lineTo(x1, s.y1); ctx.lineTo(x1, H); ctx.lineTo(x0, H); ctx.closePath()
    ctx.fillStyle = th.soil; ctx.fill()
    ctx.clip()
    ctx.fillStyle = th.soil2
    for (let b = 0; b < 8; b++) {
      const yb = Math.min(s.y0, s.y1) + 40 + b * 34
      ctx.beginPath()
      for (let x = Math.floor(x0 / 30) * 30; x <= x1 + 30; x += 30) ctx.lineTo(x, yb + Math.sin((x + camX) * 0.05 + b) * 6)
      ctx.lineTo(x1 + 30, yb + 12); ctx.lineTo(x0 - 30, yb + 12); ctx.closePath(); ctx.fill()
    }
    if (th.ice) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; for (let x = Math.floor((s.x0) / 80) * 80; x < s.x1; x += 80) { const sx = x - camX; ctx.beginPath(); ctx.moveTo(sx, H); ctx.lineTo(sx + 30, Math.max(s.y0, s.y1) + 40); ctx.lineTo(sx + 40, H); ctx.fill() } }
    if (th.city) { ctx.strokeStyle = 'rgba(58,240,255,0.25)'; ctx.lineWidth = 1; for (let x = Math.floor(s.x0 / 40) * 40; x < s.x1; x += 40) { ctx.beginPath(); ctx.moveTo(x - camX, 0); ctx.lineTo(x - camX, H); ctx.stroke() } }
    ctx.restore()
    // the walking surface: thick grass/snow/neon strip that follows the slope
    ctx.beginPath(); ctx.moveTo(x0, s.y0 - 2); ctx.lineTo(x1, s.y1 - 2); ctx.lineTo(x1, s.y1 + 14); ctx.lineTo(x0, s.y0 + 14); ctx.closePath()
    ctx.fillStyle = th.top; ctx.fill()
    if (th.city) { ctx.save(); ctx.shadowColor = th.top; ctx.shadowBlur = 14; ctx.strokeStyle = th.top; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, s.y0); ctx.lineTo(x1, s.y1); ctx.stroke(); ctx.restore() }
    // scallops under the grass
    const n = Math.max(1, Math.floor((x1 - x0) / 18))
    ctx.beginPath()
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, y = s.y0 + (s.y1 - s.y0) * t; ctx.moveTo(x + 9, y + 13); ctx.arc(x, y + 13, 9, 0, Math.PI) }
    ctx.fill()
    ctx.strokeStyle = INK; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(x0, H); ctx.lineTo(x0, s.y0 - 2); ctx.lineTo(x1, s.y1 - 2); ctx.lineTo(x1, H); ctx.stroke()
    // flowers
    if (th.flowers) for (let x = Math.ceil(s.x0 / 140) * 140 + 30; x < s.x1 - 10; x += 140) {
      const t = (x - s.x0) / (s.x1 - s.x0), y = s.y0 + (s.y1 - s.y0) * t, sx = x - camX
      const sway = Math.sin(frame * 0.06 + x) * 2
      ctx.strokeStyle = '#2a7a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + sway, y - 22); ctx.stroke()
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + frame * 0.01; ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.arc(sx + sway + Math.cos(a) * 6, y - 22 + Math.sin(a) * 6, 4, 0, Math.PI * 2); ctx.fill() }
      ctx.fillStyle = '#c0601a'; ctx.beginPath(); ctx.arc(sx + sway, y - 22, 4, 0, Math.PI * 2); ctx.fill()
    }
  }
}

function drawSpring(ctx, sp, camX) {
  const x = sp.x - camX
  if (x < -50 || x > W + 50) return
  const ext = (sp.bounceT || 0) > 0 ? 18 : 6
  ctx.strokeStyle = '#c8c8d0'; ctx.lineWidth = 4
  ctx.beginPath(); for (let i = 0; i <= 4; i++) ctx.lineTo(x + (i % 2 ? 26 : 10), sp.y - 4 - (i / 4) * ext); ctx.stroke()
  rr(ctx, x, sp.y - 8 - ext - 8, 36, 10, 3); ctx.fillStyle = '#ff3a3a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke()
  rr(ctx, x + 4, sp.y - 6, 28, 6, 2); ctx.fillStyle = '#5a5a6a'; ctx.fill(); ctx.stroke()
}

function drawBoost(ctx, bo, camX, frame) {
  const x = bo.x - camX
  if (x < -70 || x > W + 70) return
  rr(ctx, x, bo.y - 8, 60, 10, 4); ctx.fillStyle = '#2a2a3a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke()
  for (let k = 0; k < 3; k++) {
    const on = Math.floor(frame / 6 + k) % 3 === 0
    ctx.fillStyle = on ? '#7af8ff' : '#2a8aa8'
    const cx = x + 14 + k * 16 * bo.dir + (bo.dir < 0 ? 32 : 0)
    ctx.beginPath(); ctx.moveTo(cx, bo.y - 7); ctx.lineTo(cx + 8 * bo.dir, bo.y - 3); ctx.lineTo(cx, bo.y + 1); ctx.closePath(); ctx.fill()
  }
}

function drawRing(ctx, x, y, frame, seed) {
  const spin = Math.cos(frame * 0.1 + seed * 0.3)
  const bob = Math.sin(frame * 0.08 + seed) * 2
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(Math.max(0.2, Math.abs(spin)), 1)
  ctx.lineWidth = 6; ctx.strokeStyle = '#8a5a00'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2); ctx.stroke()
  ctx.lineWidth = 4; ctx.strokeStyle = spin > 0 ? '#ffd93d' : '#f0b020'; ctx.stroke()
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff6b0'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke()
  ctx.restore()
  if ((frame + seed * 13) % 100 < 5) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 7, y - 9 + bob, 2.5, 0, Math.PI * 2); ctx.fill() }
}

// The speedy blue hero — drawn with an ink outline, leaning into a run.
function drawPlayer(ctx, p, frame) {
  const flashing = p.invincible > 0 && Math.floor(frame / 3) % 2 === 0
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2
  const speed = Math.abs(p.vx)
  if (p.onGround) footShadow(ctx, cx, p.y + p.h, p.w * 1.1)
  // speed streaks
  if (speed > 7) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { const yy = cy - 12 + i * 8; ctx.beginPath(); ctx.moveTo(cx - p.facing * 20, yy); ctx.lineTo(cx - p.facing * (40 + speed * 3 + (i % 2) * 14), yy); ctx.stroke() } }
  ctx.save()
  ctx.globalAlpha = flashing ? 0.4 : 1
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  if (p.rolling) {
    ctx.translate(cx, cy)
    ctx.rotate(frame * 0.6 * p.facing)
    const r = p.w / 2 + 1
    ctx.fillStyle = '#2f58e0'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#1a3aae'
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a, a + 0.6); ctx.closePath(); ctx.fill() }
    ctx.fillStyle = '#e8c89a'; ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.35, 0, Math.PI * 2); ctx.fill()
  } else {
    ctx.translate(cx, p.y + p.h)
    ctx.scale(p.facing, 1)
    const lean = Math.min(0.35, speed * 0.035)
    ctx.rotate(lean)
    const run = p.onGround && speed > 0.5
    const legA = run ? Math.sin(frame * (0.25 + speed * 0.04)) : 0
    // legs + big red shoes
    for (const s of [-1, 1]) {
      const sw = legA * s * 8
      ctx.strokeStyle = '#2f58e0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(s * 3, -14); ctx.lineTo(s * 3 + sw, -5); ctx.stroke()
      ctx.lineWidth = 2.5; ctx.strokeStyle = INK
      ctx.fillStyle = '#e8303a'; ctx.beginPath(); ctx.ellipse(s * 3 + sw + 4, -3, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#fff'; ctx.fillRect(s * 3 + sw + 1, -6, 6, 2)
    }
    // quills
    ctx.fillStyle = '#1f44c8'
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-4, -34 + i * 8); ctx.lineTo(-22 - i * 2, -36 + i * 9 + legA * 2); ctx.lineTo(-4, -28 + i * 8); ctx.closePath(); ctx.fill(); ctx.stroke() }
    // body
    ctx.fillStyle = '#2f58e0'; ctx.beginPath(); ctx.ellipse(0, -20, 10, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#e8c89a'; ctx.beginPath(); ctx.ellipse(3, -18, 6, 7, 0, 0, Math.PI * 2); ctx.fill()
    // arms
    ctx.strokeStyle = '#e8c89a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(2, -24); ctx.lineTo(10 - legA * 6, -18); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(11 - legA * 6, -18, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    // head
    ctx.fillStyle = '#2f58e0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(2, -38, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#e8c89a'; ctx.beginPath(); ctx.ellipse(8, -34, 6, 5, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(6, -41, 5, 6, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#1a8a3a'; ctx.beginPath(); ctx.arc(8, -41, 2.5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(14, -36, 2, 0, Math.PI * 2); ctx.fill()
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(9, -31, 3, 0.2, Math.PI - 0.6); ctx.stroke()
  }
  ctx.restore()
  if (p.spindash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    for (let i = 0; i < 5; i++) { const a = frame * 0.6 + i * 1.3; ctx.beginPath(); ctx.arc(cx - p.facing * (16 + Math.sin(a) * 6 + i * 4), p.y + p.h - 4 - Math.abs(Math.cos(a)) * 8, 3 + (i % 2), 0, Math.PI * 2); ctx.fill() }
  }
}

function drawEnemy(ctx, e, def, camX, frame) {
  const x = e.x - camX, y = e.y
  if (x < -40 || x > W + 40 || !e.alive) return
  ctx.save()
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  ctx.translate(x + def.w / 2, y + def.h / 2)
  ctx.scale(e.dir > 0 ? 1 : -1, 1)
  if (e.type === 'crawler') {
    // a ladybug robot on wheels
    for (const s of [-1, 1]) { ctx.fillStyle = '#3a3a4a'; ctx.beginPath(); ctx.arc(s * 9, def.h / 2 - 2, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9a9aa8'; ctx.save(); ctx.translate(s * 9, def.h / 2 - 2); ctx.rotate(frame * 0.3); ctx.fillRect(-1, -4, 2, 8); ctx.restore() }
    ctx.fillStyle = '#e8303a'; ctx.beginPath(); ctx.ellipse(-2, -2, def.w / 2, def.h / 2 - 2, 0, Math.PI, 0); ctx.lineTo(def.w / 2 - 2, 6); ctx.lineTo(-def.w / 2 - 2, 6); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; for (const [dx, dy] of [[-8, -4], [0, -8], [4, 0]]) { ctx.beginPath(); ctx.arc(dx, dy, 2.5, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = '#5a5a6a'; ctx.beginPath(); ctx.arc(def.w / 2 - 2, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffe03a'; ctx.beginPath(); ctx.arc(def.w / 2, -1, 3, 0, Math.PI * 2); ctx.fill()
  } else if (e.type === 'hopper') {
    // a frog-bot on a spring
    const st = (e.vy || 0) < 0 ? 1.2 : 0.9
    ctx.scale(1 / st, st)
    ctx.strokeStyle = '#c8c8d0'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.lineTo(i % 2 ? 4 : -4, def.h / 2 - i * 3); ctx.stroke()
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK
    ctx.fillStyle = '#3aa84a'; ctx.beginPath(); ctx.ellipse(0, -2, def.w / 2, def.h / 2 - 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    for (const s of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 6, -10, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(s * 6 + 1.5, -10, 2, 0, Math.PI * 2); ctx.fill() }
  } else {
    // a buzzing wasp-drone
    for (const s of [-1, 1]) { ctx.save(); ctx.rotate(s * (0.3 + Math.sin(frame * 0.8) * 0.4)); ctx.fillStyle = 'rgba(220,240,255,0.85)'; ctx.beginPath(); ctx.ellipse(-2, -def.h / 2 - 2, 6, 11, s * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore() }
    ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.ellipse(0, 0, def.w / 2, def.h / 2 - 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; ctx.fillRect(-5, -def.h / 2 + 3, 4, def.h - 6); ctx.fillRect(3, -def.h / 2 + 3, 4, def.h - 6)
    ctx.beginPath(); ctx.moveTo(-def.w / 2, 0); ctx.lineTo(-def.w / 2 - 8, 3); ctx.lineTo(-def.w / 2, 5); ctx.fill()
    ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(def.w / 2 - 4, -2, 3.5, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

function drawBoss(ctx, boss, camX, frame) {
  if (!boss || !boss.alive) return
  const x = boss.x - camX
  const flash = boss.invincible > 0 && Math.floor(boss.invincible / 4) % 2 === 0
  ctx.save()
  ctx.translate(x + boss.w / 2, boss.y + boss.h / 2 + Math.sin(frame * 0.08) * 4)
  ctx.lineWidth = 3; ctx.strokeStyle = INK
  // hover-pod with a grumpy egg-shaped pilot
  ctx.fillStyle = 'rgba(255,170,60,0.6)'; ctx.beginPath(); ctx.moveTo(-12, 30); ctx.lineTo(0, 46 + Math.random() * 8); ctx.lineTo(12, 30); ctx.fill()
  ctx.fillStyle = flash ? '#fff' : '#c8ccd8'; ctx.beginPath(); ctx.ellipse(0, 10, 46, 22, 0, 0, Math.PI); ctx.lineTo(-46, 10); ctx.fill(); ctx.stroke()
  ctx.fillStyle = flash ? '#fff' : '#e8303a'; ctx.fillRect(-46, 4, 92, 8); ctx.strokeRect(-46, 4, 92, 8)
  ctx.fillStyle = 'rgba(160,220,255,0.55)'; ctx.beginPath(); ctx.arc(0, 4, 28, Math.PI, 0); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#f4d8b0'; ctx.beginPath(); ctx.ellipse(0, -6, 13, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#e8a030'; ctx.beginPath(); ctx.ellipse(0, -2, 16, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = INK; ctx.fillRect(-9, -12, 6, 3); ctx.fillRect(3, -12, 6, 3)
  ctx.restore()
  const barW = 140
  rr(ctx, x + boss.w / 2 - barW / 2, boss.y - 26, barW, 10, 5); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill()
  rr(ctx, x + boss.w / 2 - barW / 2, boss.y - 26, barW * Math.max(0, boss.hp / BOSS_HP), 10, 5); ctx.fillStyle = '#ff5c5c'; ctx.fill()
}

function drawParticles(ctx, particles, camX, frame) {
  particles.forEach(pt => {
    const x = pt.x - camX
    ctx.globalAlpha = Math.max(0, pt.life / (pt.ring ? 40 : 24))
    if (pt.ring) drawRing(ctx, x, pt.y, frame, pt.x)
    else { ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(x, pt.y, 3, 0, Math.PI * 2); ctx.fill() }
  })
  ctx.globalAlpha = 1
}

function drawGoal(ctx, zone, camX, frame) {
  if (zone.goalX == null) return
  const x = zone.goalX - camX
  if (x < -60 || x > W + 60) return
  const gy = (() => { for (const s of zone.groundSegments) if (zone.goalX >= s.x0 && zone.goalX <= s.x1) return s.y0 + (s.y1 - s.y0) * ((zone.goalX - s.x0) / (s.x1 - s.x0 || 1)); return 460 })()
  ctx.fillStyle = '#9a9aa8'; ctx.fillRect(x - 3, gy - 120, 6, 120); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x - 3, gy - 120, 6, 120)
  ctx.save(); ctx.translate(x, gy - 140); ctx.scale(Math.cos(frame * 0.06), 1)
  ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.stroke()
  ctx.fillStyle = '#e8303a'; ctx.font = '900 26px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, 2)
  ctx.restore()
}

function hudText(ctx, text, x, y, color = '#fff', size = 18, align = 'left') {
  ctx.font = `900 ${size}px "Arial Black", "Fredoka", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y)
}

function drawHUD(ctx, state) {
  hudPill(ctx, 10, 8, 120, 36)
  drawRing(ctx, 32, 26, state.frame, 0)
  hudText(ctx, `${state.ringCount}`, 52, 27, state.ringCount === 0 && state.frame % 40 < 20 ? '#ff6a6a' : '#ffd93d', 20)
  hudPill(ctx, 140, 8, 160, 36); hudText(ctx, `★ ${state.score}`, 154, 27, '#fff', 17)
  hudPill(ctx, W - 110, 8, 100, 36); hudText(ctx, `♥ × ${state.lives}`, W - 96, 27, '#ff7a8a', 17)
  hudPill(ctx, W / 2 - 130, 8, 260, 36); hudText(ctx, currentZone(state).name.toUpperCase(), W / 2, 27, '#9ae8ff', 14, 'center')
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0) return
  ctx.globalAlpha = Math.min(1, state.messageTimer / 30)
  const s = 1 + Math.max(0, (state.messageTimer - 70) / 40)
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s)
  hudText(ctx, state.message, 0, 0, '#ffd93d', 34, 'center')
  ctx.restore()
  ctx.globalAlpha = 1
}

export function render(ctx, state) {
  const zone = currentZone(state)
  const th = THEMES[zone.theme] || THEMES.green
  const camX = state.camX
  ctx.resetFrame?.()
  ctx.save()
  applyShake(ctx, state)
  drawBackground(ctx, th, camX, state.frame)
  drawGround(ctx, zone, th, camX, state.frame)
  ;(zone.boosts || []).forEach(b => drawBoost(ctx, b, camX, state.frame))
  ;(zone.springs || []).forEach(sp => drawSpring(ctx, sp, camX))
  state.rings.forEach(r => { if (!r.taken) drawRing(ctx, r.x - camX, r.y, state.frame, r.id) })
  drawGoal(ctx, zone, camX, state.frame)
  state.enemies.forEach(e => drawEnemy(ctx, e, ENEMY_DEFS[e.type], camX, state.frame))
  drawBoss(ctx, state.boss, camX, state.frame)
  ;(state.bossShots || []).forEach(s => { ctx.fillStyle = '#ff6a3d'; ctx.beginPath(); ctx.arc(s.x - camX + 5, s.y + 5, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke() })
  const p = state.player
  drawPlayer(ctx, { ...p, x: p.x - camX }, state.frame)
  drawParticles(ctx, state.particles, camX, state.frame)
  ctx.restore()
  vignette(ctx, W, H, th.night || th.lava ? 0.45 : 0.2)
  drawHUD(ctx, state)
  drawMessage(ctx, state)
}
void HUD_H
