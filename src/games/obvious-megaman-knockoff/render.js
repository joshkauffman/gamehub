// ── The Obvious Mega Man Knockoff — rendering ─────────────────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates it
// (except the screen-shake decay).

import { W, H, HUD_H, GROUND_Y, WEAPON_AMMO_MAX, CHARGE_FRAMES } from './constants.js'
import { stageById } from './levels.js'
import { WEAPONS, bossForStage } from './bossData.js'
import { shade, bevelBlock, parallaxBand, vignette, stars, footShadow, hudPill, applyShake, rr, INK } from '../shared/knockoffKit.js'

const THEMES = {
  ember: { sky: ['#2a0a06', '#9a3a14'], ground: '#5a2a14', top: '#e86a2a', plat: '#8a4a2a', far: '#3a1208', mid: '#5a1e0c', glow: '#ff8a3a', deco: 'furnace' },
  circuit: { sky: ['#041a10', '#145a3a'], ground: '#123a2a', top: '#3fe07a', plat: '#2a6a4a', far: '#08281a', mid: '#0e3a26', glow: '#5cff9a', deco: 'circuit' },
  scrap: { sky: ['#1a1a24', '#6a6a78'], ground: '#3a3a42', top: '#9a9aa8', plat: '#5a5a66', far: '#2a2a34', mid: '#40404c', glow: '#ffb84a', deco: 'crane' },
  glacier: { sky: ['#123a6a', '#cfefff'], ground: '#2a4a6a', top: '#bfefff', plat: '#5a8ab0', far: '#7aa8d8', mid: '#a8d0f0', glow: '#bfeeff', deco: 'ice', snow: '#ffffff' },
  fortress: { sky: ['#0a0418', '#3a1050'], ground: '#2a1a3a', top: '#b05aff', plat: '#4a2a6a', far: '#180a28', mid: '#26103a', glow: '#d08aff', deco: 'fortress', night: true },
}

function drawBackground(ctx, th, camX, frame) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  if (th.night) stars(ctx, W, H, frame, 70)
  parallaxBand(ctx, W, camX, { factor: 0.1, baseY: GROUND_Y - 20, height: 200, color: th.far, kind: 'peaks', period: 520, snow: th.snow || null, seed: 2 })
  const off = -((camX * 0.3) % 320)
  for (let x = off - 320; x < W + 320; x += 320) {
    if (th.deco === 'furnace') {
      ctx.fillStyle = th.mid; ctx.fillRect(x + 30, GROUND_Y - 240, 70, 240); ctx.fillRect(x + 20, GROUND_Y - 250, 90, 16)
      const fl = 0.6 + Math.sin(frame * 0.2 + x) * 0.3
      ctx.fillStyle = `rgba(255,140,40,${fl})`; ctx.fillRect(x + 48, GROUND_Y - 120, 34, 40)
      ctx.fillStyle = `rgba(90,60,50,0.5)`; ctx.beginPath(); ctx.arc(x + 65, GROUND_Y - 265 - ((frame * 0.5 + x) % 60 + 60) % 60, 16, 0, Math.PI * 2); ctx.fill()
      // conveyor girder
      ctx.fillStyle = th.mid; ctx.fillRect(x + 140, GROUND_Y - 150, 160, 12)
      for (let k = 0; k < 6; k++) { ctx.fillRect(x + 140 + k * 30, GROUND_Y - 150, 4, 150) }
    } else if (th.deco === 'circuit') {
      ctx.strokeStyle = th.mid; ctx.lineWidth = 6
      ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x + 100, 120); ctx.lineTo(x + 140, 160); ctx.lineTo(x + 140, GROUND_Y); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x + 200, 60); ctx.lineTo(x + 200, 240); ctx.lineTo(x + 280, 320); ctx.stroke()
      const pulse = (frame * 3 + x) % 400
      ctx.fillStyle = th.glow; ctx.shadowColor = th.glow; ctx.shadowBlur = 12
      ctx.beginPath(); ctx.arc(x + Math.min(100, pulse), 120, 4, 0, Math.PI * 2); ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = th.mid; ctx.fillRect(x + 180, 230, 40, 40)
    } else if (th.deco === 'crane') {
      ctx.fillStyle = th.mid; ctx.fillRect(x + 60, GROUND_Y - 320, 14, 320); ctx.fillRect(x + 60, GROUND_Y - 320, 200, 12)
      for (let k = 0; k < 10; k++) { ctx.strokeStyle = th.mid; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 60 + k * 20, GROUND_Y - 320); ctx.lineTo(x + 70 + k * 20, GROUND_Y - 308); ctx.stroke() }
      const swing = Math.sin(frame * 0.02 + x) * 10
      ctx.strokeStyle = th.mid; ctx.beginPath(); ctx.moveTo(x + 230, GROUND_Y - 308); ctx.lineTo(x + 230 + swing, GROUND_Y - 200); ctx.stroke()
      ctx.fillStyle = th.mid; ctx.fillRect(x + 210 + swing, GROUND_Y - 200, 40, 30)
      ctx.fillStyle = th.glow; ctx.globalAlpha = 0.6 + Math.sin(frame * 0.1 + x) * 0.4; ctx.beginPath(); ctx.arc(x + 67, GROUND_Y - 326, 4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1
    } else if (th.deco === 'ice') {
      ctx.fillStyle = th.mid
      for (const [dx, h] of [[40, 160], [100, 220], [170, 120], [250, 190]]) { ctx.beginPath(); ctx.moveTo(x + dx - 26, GROUND_Y); ctx.lineTo(x + dx, GROUND_Y - h); ctx.lineTo(x + dx + 26, GROUND_Y); ctx.closePath(); ctx.fill() }
    } else if (th.deco === 'fortress') {
      ctx.fillStyle = th.mid; ctx.fillRect(x + 40, GROUND_Y - 300, 100, 300); ctx.fillRect(x + 200, GROUND_Y - 220, 80, 220)
      for (let k = 0; k < 5; k++) ctx.fillRect(x + 36 + k * 22, GROUND_Y - 318, 14, 18)
      ctx.fillStyle = `rgba(208,138,255,${0.5 + Math.sin(frame * 0.08 + x) * 0.4})`; ctx.fillRect(x + 80, GROUND_Y - 250, 20, 30); ctx.fillRect(x + 230, GROUND_Y - 170, 20, 30)
      ctx.strokeStyle = th.glow; ctx.lineWidth = 2; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x + 90, GROUND_Y - 300); for (let k = 0; k < 5; k++) ctx.lineTo(x + 90 + (k % 2 ? 12 : -12), GROUND_Y - 330 - k * 14); ctx.stroke(); ctx.globalAlpha = 1
    }
  }
  if (th.snow) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 50; i++) ctx.fillRect(((i * 137 + frame * 0.6 - camX * 0.4) % W + W) % W, (i * 71 + frame * (1 + (i % 3) * 0.4)) % H, 2.5, 2.5) }
}

// Metal floor panels with rivets, hazard stripes at the edges.
function drawStage(ctx, stage, th, camX, frame) {
  ctx.fillStyle = '#05070c'
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y)
  if (th.deco === 'ember' || th.deco === 'furnace') { ctx.fillStyle = `rgba(255,${100 + Math.sin(frame * 0.1) * 30},30,0.8)`; ctx.fillRect(0, H - 30, W, 30) }
  for (const [x0, x1] of stage.groundSegments) {
    const x = x0 - camX, w = x1 - x0
    if (x + w < 0 || x > W) continue
    ctx.fillStyle = th.ground; ctx.fillRect(x, GROUND_Y, w, H - GROUND_Y)
    // panel seams + rivets
    for (let px = Math.floor(x0 / 60) * 60; px < x1; px += 60) {
      const sx = px - camX
      ctx.fillStyle = shade(th.ground, -0.15); ctx.fillRect(sx, GROUND_Y + 16, 2, H - GROUND_Y)
      ctx.fillStyle = shade(th.ground, 0.15)
      for (const ry of [GROUND_Y + 26, GROUND_Y + 60]) { ctx.beginPath(); ctx.arc(sx + 10, ry, 2.5, 0, Math.PI * 2); ctx.arc(sx + 50, ry, 2.5, 0, Math.PI * 2); ctx.fill() }
    }
    ctx.fillStyle = th.top; ctx.fillRect(x, GROUND_Y, w, 12)
    ctx.fillStyle = shade(th.top, 0.2); ctx.fillRect(x, GROUND_Y, w, 3)
    // hazard stripes on the ledge ends
    for (const ex of [x, x + w - 24]) { ctx.save(); ctx.beginPath(); ctx.rect(ex, GROUND_Y + 12, 24, 14); ctx.clip(); for (let k = -2; k < 6; k++) { ctx.fillStyle = k % 2 ? '#ffd23a' : INK; ctx.beginPath(); ctx.moveTo(ex + k * 8, GROUND_Y + 26); ctx.lineTo(ex + k * 8 + 8, GROUND_Y + 12); ctx.lineTo(ex + k * 8 + 16, GROUND_Y + 12); ctx.lineTo(ex + k * 8 + 8, GROUND_Y + 26); ctx.fill() } ctx.restore() }
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, GROUND_Y); ctx.lineTo(x + w, GROUND_Y); ctx.lineTo(x + w, H); ctx.stroke()
  }
  for (const p of stage.platforms) {
    const x = p.x - camX
    if (x + p.w < 0 || x > W) continue
    bevelBlock(ctx, x, p.y, p.w, p.h + 4, th.plat, { r: 3, inset: 3 })
    ctx.fillStyle = th.top; ctx.fillRect(x + 2, p.y + 2, p.w - 4, 3)
  }
}

function drawPickups(ctx, state, camX, frame) {
  for (const pk of state.pickups || []) {
    if (pk.taken) continue
    const x = pk.x - camX, bob = Math.sin(frame * 0.1 + pk.x) * 3
    if (x < -30 || x > W + 30) continue
    const big = pk.kind === 'bigEnergy'
    const c = pk.kind === 'ammo' ? '#ffe94a' : '#5cff8a'
    const s = big ? 1.4 : 1
    ctx.save(); ctx.translate(x + 10, pk.y + 10 + bob); ctx.scale(s, s)
    ctx.shadowColor = c; ctx.shadowBlur = 12
    rr(ctx, -8, -10, 16, 20, 5); ctx.fillStyle = '#e8e8f0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
    ctx.shadowBlur = 0
    rr(ctx, -5, -6, 10, 12, 3); ctx.fillStyle = c; ctx.fill()
    ctx.restore()
  }
}

// The blue robot hero: rounded helmet, arm cannon glowing in the weapon colour.
function drawPlayer(ctx, p, weaponId, frame) {
  const flashing = p.invincible > 0 && Math.floor(frame / 3) % 2 === 0
  const charging = (p.charge || 0) > 10
  const full = (p.charge || 0) >= CHARGE_FRAMES
  if (p.onGround) footShadow(ctx, p.x + p.w / 2, p.y + p.h, p.w * 1.1)
  ctx.save()
  ctx.globalAlpha = flashing ? 0.4 : 1
  ctx.translate(p.x + p.w / 2, p.y + p.h)
  ctx.scale(p.facing, 1)
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  const body = '#3a78e8', dark = '#1f4ab8'
  const run = p.onGround && Math.abs(p.vx) > 0.5 ? Math.sin(frame * 0.35) : 0
  const air = !p.onGround
  // legs + boots
  for (const s of [-1, 1]) {
    const sw = air ? s * 4 : run * s * 7
    ctx.fillStyle = dark; rr(ctx, s * 6 - 5 + sw * 0.4, -16, 10, 12, 3); ctx.fill(); ctx.stroke()
    ctx.fillStyle = body; rr(ctx, s * 6 - 7 + sw, -7, 14, 8, 3); ctx.fill(); ctx.stroke()
  }
  // torso
  ctx.fillStyle = body; rr(ctx, -10, -30, 20, 16, 5); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#bfe0ff'; rr(ctx, -6, -27, 12, 8, 3); ctx.fill()
  // arm cannon
  const wc = WEAPONS[weaponId].color
  ctx.fillStyle = body; rr(ctx, 6, -28, 16, 11, 4); ctx.fill(); ctx.stroke()
  ctx.fillStyle = wc; ctx.beginPath(); ctx.arc(22, -22.5, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // helmet + face
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, -40, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#ffdcb8'; ctx.beginPath(); ctx.ellipse(4, -38, 7, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#5ad8ff'; ctx.fillRect(-12, -45, 6, 8)
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(6, -40, 2.6, 3.6, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#1a3a8a'; ctx.beginPath(); ctx.arc(7, -40, 1.6, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  if (charging) {
    const cx = p.x + p.w / 2 + p.facing * 22, cy = p.y + p.h - 22
    const col = full ? `hsl(${(frame * 20) % 360},90%,70%)` : 'rgba(157,255,176,0.7)'
    ctx.strokeStyle = col; ctx.lineWidth = 2
    for (let i = 0; i < 3; i++) { const r = 6 + ((frame * 0.8 + i * 6) % 18); ctx.globalAlpha = 1 - r / 24; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke() }
    ctx.globalAlpha = 1
  }
}

function drawEnemy(ctx, e, camX, frame) {
  if (!e.alive) return
  const x = e.x - camX, y = e.y
  if (x < -40 || x > W + 40) return
  const flash = e.hitFlash > 0
  ctx.save()
  ctx.translate(x + e.w / 2, y + e.h / 2)
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  if (flash) ctx.filter = 'brightness(2.5)'
  if (e.type === 'walker') {
    // a hard-hat robot shuffling along
    const step = Math.sin(frame * 0.3 + e.x) * 3
    for (const s of [-1, 1]) { ctx.fillStyle = '#3a3a4a'; rr(ctx, s * 7 - 4, e.h / 2 - 8 + (s > 0 ? step : -step) * 0.3, 8, 8, 2); ctx.fill(); ctx.stroke() }
    ctx.fillStyle = '#c85aa0'; rr(ctx, -e.w / 2 + 2, -e.h / 2 + 6, e.w - 4, e.h - 12, 5); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.ellipse(0, -e.h / 2 + 7, e.w / 2 + 2, 9, 0, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; ctx.fillRect(-7, -2, 14, 5); ctx.fillStyle = '#ff3a3a'; ctx.fillRect(-5 + (e.dir > 0 ? 4 : 0), -1, 4, 3)
  } else if (e.type === 'flyer') {
    // propeller-drone with one big eye
    ctx.save(); ctx.scale(Math.cos(frame * 0.7), 1); ctx.fillStyle = '#9a9aa8'; rr(ctx, -16, -e.h / 2 - 8, 32, 4, 2); ctx.fill(); ctx.restore()
    ctx.fillStyle = '#4ac8d8'; ctx.beginPath(); ctx.arc(0, 0, e.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(e.dir > 0 ? 2 : -2, 0, 3, 0, Math.PI * 2); ctx.fill()
  } else if (e.type === 'hopper') {
    const st = (e.vy || 0) < 0 ? 1.2 : 0.9
    ctx.scale(1 / st, st)
    ctx.strokeStyle = '#c8c8d0'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.lineTo(i % 2 ? 5 : -5, e.h / 2 - i * 3); ctx.stroke()
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5
    ctx.fillStyle = '#ff8a3a'; ctx.beginPath(); ctx.arc(0, -2, e.w / 2 - 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; ctx.fillRect(-8, -6, 16, 6); ctx.fillStyle = '#5cff8a'; ctx.fillRect(-6, -5, 4, 4); ctx.fillRect(2, -5, 4, 4)
  } else {
    // wall turret with a barrel pointing where it fires
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[e.facing] || [-1, 0]
    ctx.fillStyle = '#6a6a3a'; ctx.beginPath(); ctx.moveTo(dir[0] * 4, dir[1] * 4); ctx.lineTo(dir[0] * 18 + dir[1] * 5, dir[1] * 18 + dir[0] * 5); ctx.lineTo(dir[0] * 18 - dir[1] * 5, dir[1] * 18 - dir[0] * 5); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#9a9a5a'; rr(ctx, -e.w / 2, -e.h / 2, e.w, e.h, 6); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(0, 0, 4 + (e.attackCooldown < 20 ? 2 : 0), 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

// Each Robot Master gets its own look.
function drawBoss(ctx, boss, bossDef, camX, frame) {
  if (!boss || !boss.alive) return
  const x = boss.x - camX
  const flash = boss.invincible > 0 && Math.floor(boss.invincible / 3) % 2 === 0
  footShadow(ctx, x + boss.w / 2, 460, boss.w * 1.2, 0.35)
  ctx.save()
  ctx.translate(x + boss.w / 2, boss.y + boss.h / 2)
  if (flash) ctx.filter = 'brightness(2.4)'
  ctx.lineWidth = 3; ctx.strokeStyle = INK
  const c = bossDef.color
  const face = (ex, ey) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex - 7, ey, 5, 6, 0, 0, Math.PI * 2); ctx.ellipse(ex + 7, ey, 5, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(ex - 6, ey + 1, 2.4, 0, Math.PI * 2); ctx.arc(ex + 8, ey + 1, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 13, ey - 9); ctx.lineTo(ex - 2, ey - 5); ctx.moveTo(ex + 13, ey - 9); ctx.lineTo(ex + 2, ey - 5); ctx.stroke() }
  if (bossDef.id === 'blaze') {
    // beetle shell with flame horns
    ctx.fillStyle = shade(c, -0.2); ctx.beginPath(); ctx.ellipse(0, 6, 32, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -2, 30, 22, 0, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 22); ctx.stroke()
    for (let k = 0; k < 3; k++) { const f = 1 + Math.sin(frame * 0.3 + k) * 0.2; ctx.fillStyle = k % 2 ? '#ffd23a' : '#ff6a2a'; ctx.beginPath(); ctx.moveTo(-10 + k * 10, -22); ctx.lineTo(-6 + k * 10, -40 * f); ctx.lineTo(-2 + k * 10, -22); ctx.fill() }
    face(0, 8)
  } else if (bossDef.id === 'volt') {
    // coiled snake-bot with crackling sparks
    ctx.fillStyle = c; for (let k = 3; k >= 0; k--) { ctx.beginPath(); ctx.ellipse(Math.sin(frame * 0.1 + k) * 8, 24 - k * 14, 26 - k * 3, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    ctx.beginPath(); ctx.ellipse(0, -26, 22, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    face(0, -28)
    ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = 2; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(-30 + k * 60, -20); for (let j = 0; j < 4; j++) ctx.lineTo(-30 + k * 60 + (j % 2 ? 6 : -6), -26 - j * 6 - (frame % 6)); ctx.stroke() }
  } else if (bossDef.id === 'saw') {
    // a boxy shark with a spinning saw fin
    ctx.save(); ctx.translate(0, -30); ctx.rotate(frame * 0.4); ctx.fillStyle = '#e0e0e8'; ctx.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.lineTo(Math.cos(a) * (k % 2 ? 14 : 20), Math.sin(a) * (k % 2 ? 14 : 20)) } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
    ctx.fillStyle = c; rr(ctx, -32, -22, 64, 50, 12); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-20 + k * 10, 14); ctx.lineTo(-15 + k * 10, 22); ctx.lineTo(-10 + k * 10, 14); ctx.fill() }
    face(0, -4)
  } else if (bossDef.id === 'frost') {
    // falcon with icy wings
    for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); ctx.rotate(Math.sin(frame * 0.2) * 0.3); ctx.fillStyle = '#bfeeff'; ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(56, -30); ctx.lineTo(48, -10); ctx.lineTo(60, -4); ctx.lineTo(18, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore() }
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 4, 24, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(0, 4); ctx.lineTo(6, -8); ctx.fill(); ctx.stroke()
    face(0, -16)
  } else {
    // Doc Brainbolt: a big glass dome with a brain, on a walker
    for (const s of [-1, 1]) { ctx.fillStyle = '#5a3a7a'; rr(ctx, s * 18 - 6, 18, 12, 18, 3); ctx.fill(); ctx.stroke() }
    ctx.fillStyle = '#3a2a5a'; rr(ctx, -36, -4, 72, 26, 8); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(180,230,255,0.45)'; ctx.beginPath(); ctx.arc(0, -4, 32, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ff9ad8'; ctx.beginPath(); ctx.ellipse(0, -16, 20, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#d0609a'; ctx.lineWidth = 2; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(k * 8, -16, 6, 0.5, Math.PI); ctx.stroke() }
    ctx.strokeStyle = INK; ctx.lineWidth = 3
    face(0, 8)
    ctx.strokeStyle = '#d08aff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + Math.sin(frame * 0.3) * 0.5; ctx.beginPath(); ctx.arc(0, -4, 38, Math.PI, 0); ctx.stroke(); ctx.globalAlpha = 1
  }
  ctx.restore()
}

function drawProjectiles(ctx, state, camX, frame) {
  state.playerShots.forEach(s => {
    ctx.save()
    ctx.shadowColor = s.glow; ctx.shadowBlur = s.charged ? 24 : 12
    ctx.fillStyle = s.charged ? `hsl(${(frame * 20) % 360},90%,75%)` : s.color
    ctx.beginPath(); ctx.ellipse(s.x - camX + s.w / 2, s.y + s.h / 2, s.w / 2 + 2, s.h / 2 + 1, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s.x - camX + s.w / 2, s.y + s.h / 2, s.w / 4, s.h / 4, 0, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  })
  state.enemyShots.forEach(s => {
    const x = s.x - camX
    ctx.save()
    ctx.fillStyle = s.color || '#ff5c5c'; ctx.strokeStyle = INK; ctx.lineWidth = 2
    if (s.icicle) { ctx.beginPath(); ctx.moveTo(x - 6, s.y - 9); ctx.lineTo(x + 6, s.y - 9); ctx.lineTo(x, s.y + 12); ctx.closePath(); ctx.fill(); ctx.stroke() }
    else if (s.saw) { ctx.translate(x, s.y); ctx.rotate(frame * 0.5); ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ctx.lineTo(Math.cos(a) * (k % 2 ? 6 : 10), Math.sin(a) * (k % 2 ? 6 : 10)) } ctx.closePath(); ctx.fill(); ctx.stroke() }
    else { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(x, s.y, s.w / 2 + 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    ctx.restore()
  })
}

function drawParticles(ctx, particles, camX) {
  particles.forEach(pt => {
    const a = Math.max(0, pt.life / 22)
    ctx.globalAlpha = a
    ctx.fillStyle = pt.color
    ctx.beginPath(); ctx.arc(pt.x - camX, pt.y, 2 + a * 3, 0, Math.PI * 2); ctx.fill()
  })
  ctx.globalAlpha = 1
}

function hudText(ctx, text, x, y, color = '#fff', size = 16, align = 'left') {
  ctx.font = `900 ${size}px "Arial Black", "Fredoka", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y)
}

// Classic vertical "pip" meters for energy and weapon ammo.
function pipMeter(ctx, x, y, value, max, color) {
  const n = 14, filled = Math.ceil((value / max) * n)
  rr(ctx, x - 4, y - 4, 22, n * 9 + 6, 6); ctx.fillStyle = 'rgba(8,8,16,0.75)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
  for (let i = 0; i < n; i++) {
    const on = n - i <= filled
    ctx.fillStyle = on ? color : 'rgba(255,255,255,0.12)'
    ctx.fillRect(x, y + i * 9, 14, 6)
    if (on) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x, y + i * 9, 14, 2) }
  }
}

function drawHUD(ctx, state) {
  const p = state.player
  const pct = Math.max(0, p.energy / p.maxEnergy)
  pipMeter(ctx, 18, 60, p.energy, p.maxEnergy, pct > 0.3 ? '#ffe9a0' : '#ff5c5c')
  const weaponDef = WEAPONS[state.equippedWeapon]
  if (state.equippedWeapon !== 'buster') pipMeter(ctx, 46, 60, state.weaponAmmo[state.equippedWeapon] || 0, WEAPON_AMMO_MAX, weaponDef.color)
  hudPill(ctx, 80, 10, 200, 32); hudText(ctx, weaponDef.name, 94, 26, weaponDef.color, 14)
  hudPill(ctx, W - 180, 10, 170, 32); hudText(ctx, `★ ${state.score}`, W - 166, 26, '#fff', 15)
  if (state.bossActive && state.boss && state.boss.alive) {
    const bossDef = bossForStage(state.stageId)
    pipMeter(ctx, W - 38, 60, state.boss.hp, state.boss.maxHp, bossDef.color)
    hudText(ctx, bossDef.name.toUpperCase(), W - 50, 52, '#ff9a8a', 12, 'right')
  }
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0) return
  ctx.globalAlpha = Math.min(1, state.messageTimer / 30)
  hudText(ctx, state.message, W / 2, H / 2 - 40, '#ffd93d', 22, 'center')
  ctx.globalAlpha = 1
}

export function render(ctx, state) {
  const stage = stageById(state.stageId)
  const th = THEMES[stage.theme] || THEMES.ember
  const bossDef = bossForStage(state.stageId)
  const camX = state.camX
  ctx.resetFrame?.()
  ctx.save()
  applyShake(ctx, state)
  drawBackground(ctx, th, camX, state.frame)
  drawStage(ctx, stage, th, camX, state.frame)
  drawPickups(ctx, state, camX, state.frame)
  state.enemies.forEach(e => drawEnemy(ctx, e, camX, state.frame))
  drawBoss(ctx, state.boss, bossDef, camX, state.frame)
  drawProjectiles(ctx, state, camX, state.frame)
  const p = state.player
  drawPlayer(ctx, { ...p, x: p.x - camX }, state.equippedWeapon, state.frame)
  drawParticles(ctx, state.particles, camX)
  ctx.restore()
  vignette(ctx, W, H, th.night ? 0.45 : 0.3)
  drawHUD(ctx, state)
  drawMessage(ctx, state)
}
void HUD_H
