// ── The Obvious Guitar Hero Knockoff — canvas rendering ───────────────
// Pure drawing: reads state only. A concert stage with lights and a
// bouncing crowd, and a note highway drawn in perspective so the gems
// come rushing toward you.

import { W, H, HUD_H, LANES, NOTE_TRAVEL_SECONDS, NOTE_R, HEALTH_MAX } from './constants.js'
import { STAR_MAX, multiplier } from './engine.js'
import { rr, INK, shade } from '../shared/knockoffKit.js'

// Highway geometry: a trapezoid from a far edge (top) to the strike line.
const HW_TOP_Y = 120, HW_BOTTOM_Y = H - 64
const HW_TOP_W = 250, HW_BOTTOM_W = 600
const CX = W / 2
const STAR_BLUE = '#5ce8ff'

// t: 0 at the far end, 1 at the strike line (can go past 1 a little).
function persp(t) { return Math.pow(Math.max(0, t), 1.7) }
function rowAt(t) {
  const k = persp(t)
  return { y: HW_TOP_Y + (HW_BOTTOM_Y - HW_TOP_Y) * k, w: HW_TOP_W + (HW_BOTTOM_W - HW_TOP_W) * k, s: 0.35 + 0.65 * k }
}
function laneX(lane, laneCount, t) {
  const { w } = rowAt(t)
  return CX - w / 2 + (lane + 0.5) * (w / laneCount)
}

function drawStage(ctx, state) {
  const time = state.songTime
  const beat = (time * state.song.bpm) / 60
  const pulse = Math.max(0, 1 - (beat % 1) * 2.5)
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, state.starActive ? '#0a2a4a' : '#160a2a'); g.addColorStop(1, '#05030a')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // sweeping spotlights
  const cols = state.starActive ? ['rgba(92,232,255,', 'rgba(160,240,255,'] : ['rgba(255,80,200,', 'rgba(255,200,80,']
  for (let k = 0; k < 4; k++) {
    const a = Math.sin(time * 0.8 + k * 1.7) * 0.5
    const sx = 120 + k * 240
    ctx.save(); ctx.translate(sx, 0); ctx.rotate(a)
    const lg = ctx.createLinearGradient(0, 0, 0, H)
    lg.addColorStop(0, cols[k % 2] + (0.25 + pulse * 0.15) + ')'); lg.addColorStop(1, cols[k % 2] + '0)')
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(120, H); ctx.lineTo(-120, H); ctx.closePath(); ctx.fill()
    ctx.restore()
  }
  // speaker stacks on both sides
  for (const sx of [30, W - 150]) {
    for (let k = 0; k < 3; k++) {
      rr(ctx, sx, 150 + k * 96, 120, 90, 8); ctx.fillStyle = '#1a1622'; ctx.fill(); ctx.strokeStyle = '#3a3448'; ctx.lineWidth = 3; ctx.stroke()
      const r = 30 + pulse * 3
      ctx.fillStyle = '#0a080e'; ctx.beginPath(); ctx.arc(sx + 60, 195 + k * 96, r, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#4a4458'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + 60, 195 + k * 96, r * 0.45, 0, Math.PI * 2); ctx.stroke()
    }
  }
  // the crowd: bobbing heads and raised hands, jumping harder with your combo
  const hype = Math.min(1, state.combo / 30) + (state.starActive ? 0.5 : 0)
  for (let i = 0; i < 34; i++) {
    const x = (i * 29 + (i % 3) * 7) % W
    const bob = Math.abs(Math.sin(beat * Math.PI + i)) * (4 + hype * 12)
    const y = H - 10 - bob - (i % 2) * 14
    ctx.fillStyle = i % 2 ? '#0e0a18' : '#140e22'
    ctx.beginPath(); ctx.arc(x, y - 30, 13, 0, Math.PI * 2); ctx.fill()
    ctx.fillRect(x - 16, y - 18, 32, 40)
    if ((i * 7) % 5 < 1 + hype * 3) { ctx.fillRect(x + 10, y - 60 - bob, 6, 34); ctx.beginPath(); ctx.arc(x + 13, y - 62 - bob, 6, 0, Math.PI * 2); ctx.fill() }
  }
}

function drawHighway(ctx, state, laneCount) {
  const time = state.songTime
  ctx.save()
  // the board
  ctx.beginPath()
  ctx.moveTo(CX - HW_TOP_W / 2, HW_TOP_Y); ctx.lineTo(CX + HW_TOP_W / 2, HW_TOP_Y)
  ctx.lineTo(CX + HW_BOTTOM_W / 2, HW_BOTTOM_Y + 40); ctx.lineTo(CX - HW_BOTTOM_W / 2, HW_BOTTOM_Y + 40); ctx.closePath()
  const g = ctx.createLinearGradient(0, HW_TOP_Y, 0, HW_BOTTOM_Y)
  g.addColorStop(0, 'rgba(20,14,30,0.4)'); g.addColorStop(1, state.starActive ? 'rgba(20,60,90,0.95)' : 'rgba(30,22,44,0.95)')
  ctx.fillStyle = g; ctx.fill()
  ctx.clip()
  // scrolling fret bars, one per beat
  const spb = 60 / state.song.bpm
  for (let b = Math.floor(time / spb) - 1; b < (time + NOTE_TRAVEL_SECONDS) / spb + 1; b++) {
    const t = 1 - (b * spb - time) / NOTE_TRAVEL_SECONDS
    if (t < 0 || t > 1.2) continue
    const { y, w } = rowAt(t)
    ctx.strokeStyle = b % 4 === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)'
    ctx.lineWidth = b % 4 === 0 ? 3 : 1.5
    ctx.beginPath(); ctx.moveTo(CX - w / 2, y); ctx.lineTo(CX + w / 2, y); ctx.stroke()
  }
  // lane strings
  for (let l = 0; l <= laneCount; l++) {
    const xt = CX - HW_TOP_W / 2 + l * HW_TOP_W / laneCount, xb = CX - HW_BOTTOM_W / 2 + l * HW_BOTTOM_W / laneCount
    ctx.strokeStyle = l === 0 || l === laneCount ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.15)'
    ctx.lineWidth = l === 0 || l === laneCount ? 4 : 2
    ctx.beginPath(); ctx.moveTo(xt, HW_TOP_Y); ctx.lineTo(xb, HW_BOTTOM_Y + 40); ctx.stroke()
  }
  // fade the far end into the dark (inside the board only)
  const fade = ctx.createLinearGradient(0, HW_TOP_Y, 0, HW_TOP_Y + 80)
  fade.addColorStop(0, 'rgba(5,3,10,0.9)'); fade.addColorStop(1, 'rgba(5,3,10,0)')
  ctx.fillStyle = fade; ctx.fillRect(CX - HW_BOTTOM_W / 2, HW_TOP_Y - 2, HW_BOTTOM_W, 82)
  ctx.restore()
}

function drawStrikeLine(ctx, state, laneCount) {
  const y = HW_BOTTOM_Y
  for (let l = 0; l < laneCount; l++) {
    const lane = LANES[l]
    const x = laneX(l, laneCount, 1)
    const pressed = state.laneFlash[l] > 0
    const burst = state.laneBurst[l]
    // fret button
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(x, y + 6, NOTE_R + 8, (NOTE_R + 8) * 0.45, 0, 0, Math.PI * 2); ctx.fill()
    ctx.lineWidth = 5; ctx.strokeStyle = lane.color
    ctx.fillStyle = pressed ? lane.color : '#1a1424'
    ctx.beginPath(); ctx.ellipse(x, y, NOTE_R + 6, (NOTE_R + 6) * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = pressed ? '#fff' : shade(lane.color, -0.4)
    ctx.beginPath(); ctx.ellipse(x, y, NOTE_R * 0.45, NOTE_R * 0.2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
    // key label
    ctx.font = '900 14px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText(lane.label, x, y + 36)
    // a flame burst on a hit
    if (burst > 0) {
      const k = burst / 14
      ctx.save()
      ctx.globalAlpha = k
      const fg = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 70)
      fg.addColorStop(0, '#fff'); fg.addColorStop(0.3, state.starActive ? STAR_BLUE : '#ffd23a'); fg.addColorStop(1, 'rgba(255,80,0,0)')
      ctx.fillStyle = fg
      ctx.beginPath(); ctx.moveTo(x - 26, y)
      for (let f = 0; f <= 6; f++) ctx.lineTo(x - 26 + f * (52 / 6), y - 20 - (f % 2 ? 30 : 70) * (1 - k * 0.3) - Math.random() * 10)
      ctx.lineTo(x + 26, y); ctx.closePath(); ctx.fill()
      ctx.restore()
    }
  }
}

// A note gem: a chunky colored puck with a white rim, scaled by distance.
function drawGem(ctx, x, y, s, color, star, chord) {
  const rx = NOTE_R * s, ry = NOTE_R * 0.5 * s
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(x, y + ry * 0.7, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
  const body = star ? STAR_BLUE : color
  ctx.fillStyle = shade(body, -0.35); ctx.beginPath(); ctx.ellipse(x, y + ry * 0.35, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
  ctx.lineWidth = Math.max(2, 4 * s); ctx.strokeStyle = '#fff'; ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(x, y, rx * 0.4, ry * 0.4, 0, 0, Math.PI * 2); ctx.fill()
  if (star) {
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = (k % 2 ? 0.18 : 0.42) * rx; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55) }
    ctx.closePath(); ctx.fill()
  }
  void chord
  ctx.restore()
}

function drawNotes(ctx, state, laneCount) {
  const time = state.songTime
  // far notes first so near ones draw on top
  const visible = state.notes.filter(n => !(n.judged && n.hit) && n.time - time < NOTE_TRAVEL_SECONDS && time - n.time < 0.25)
  visible.sort((a, b) => b.time - a.time)
  // chord connector bars
  for (const n of visible) {
    if (!n.chord) continue
    const t = 1 - (n.time - time) / NOTE_TRAVEL_SECONDS
    const { y, s } = rowAt(t)
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3 * s
    ctx.beginPath(); ctx.moveTo(laneX(n.lane - 2, laneCount, t), y); ctx.lineTo(laneX(n.lane, laneCount, t), y); ctx.stroke()
  }
  for (const n of visible) {
    const t = 1 - (n.time - time) / NOTE_TRAVEL_SECONDS
    const { y, s } = rowAt(t)
    ctx.globalAlpha = n.judged ? 0.35 : 1
    drawGem(ctx, laneX(n.lane, laneCount, t), y, s, LANES[n.lane].color, !!n.star && !state.starPhrasesBroken.has(n.star), n.chord)
    ctx.globalAlpha = 1
  }
}

function hudText(ctx, text, x, y, color, size, align = 'left') {
  ctx.font = `900 ${size}px "Arial Black", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y)
}

// Rock meter: a needle gauge from red (booed off) to green (crowd loves you).
function drawRockMeter(ctx, state) {
  const cx = W - 92, cy = HW_BOTTOM_Y - 10, r = 62
  ctx.save()
  ctx.lineWidth = 14
  const segs = [['#ff3a3a', Math.PI, Math.PI * 1.33], ['#ffd23a', Math.PI * 1.33, Math.PI * 1.66], ['#3ae86a', Math.PI * 1.66, Math.PI * 2]]
  for (const [c, a0, a1] of segs) { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke() }
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, r + 8, Math.PI, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r - 8, Math.PI, Math.PI * 2); ctx.stroke()
  const a = Math.PI + Math.PI * (state.health / HEALTH_MAX)
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  hudText(ctx, 'ROCK', cx, cy + 18, '#fff', 12, 'center')
}

function drawMultiplier(ctx, state) {
  const m = multiplier(state)
  const cx = 92, cy = HW_BOTTOM_Y - 130
  ctx.save()
  ctx.fillStyle = 'rgba(10,6,20,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill()
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.stroke()
  const prog = m >= 4 && !state.starActive ? 1 : (state.combo % 10) / 10
  ctx.strokeStyle = state.starActive ? STAR_BLUE : ['#fff', '#ffd23a', '#3ae86a', '#c86bff'][Math.min(3, Math.floor(state.combo / 10))]
  ctx.beginPath(); ctx.arc(cx, cy, 38, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke()
  ctx.restore()
  hudText(ctx, `x${m}`, cx, cy - 2, state.starActive ? STAR_BLUE : '#fff', 30, 'center')
  hudText(ctx, state.combo > 0 ? `${state.combo} streak` : '', cx, cy + 62, '#ffd23a', 13, 'center')
  // star power meter under it
  const bx = cx - 50, by = cy + 80, bw = 100
  rr(ctx, bx, by, bw, 12, 6); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke()
  if (state.star > 0) { rr(ctx, bx, by, bw * (state.star / STAR_MAX), 12, 6); ctx.fillStyle = STAR_BLUE; ctx.fill() }
  ctx.fillStyle = '#fff'; ctx.fillRect(bx + bw / 2 - 1, by - 2, 2, 16)
  if (state.star >= STAR_MAX / 2 && !state.starActive && Math.floor(state.songTime * 4) % 2 === 0) hudText(ctx, 'SHIFT = STAR POWER!', cx, by + 26, STAR_BLUE, 10, 'center')
}

function drawHUD(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, HUD_H)
  g.addColorStop(0, 'rgba(5,3,10,0.95)'); g.addColorStop(1, 'rgba(5,3,10,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HUD_H + 20)
  hudText(ctx, `${state.song.emoji || '🎸'} ${state.song.name}`, 18, 26, '#fff', 18)
  hudText(ctx, state.song.difficulty ? state.song.difficulty.toUpperCase() : '', 18, 48, '#ffd23a', 11)
  hudText(ctx, String(state.score).padStart(7, '0'), W - 18, 30, '#fff', 26, 'right')
  // song progress
  const p = Math.max(0, Math.min(1, state.songTime / state.song.duration))
  rr(ctx, W / 2 - 120, 18, 240, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill()
  rr(ctx, W / 2 - 120, 18, 240 * p, 8, 4); ctx.fillStyle = '#ff5ac8'; ctx.fill()
  if (state.songTime < 0) hudText(ctx, Math.ceil(-state.songTime) > 0 ? `${Math.ceil(-state.songTime)}` : '', W / 2, H / 2 - 40, '#fff', 64, 'center')
}

function drawJudgment(ctx, state) {
  if (state.judgmentTimer <= 0 || !state.judgment) return
  const k = state.judgmentTimer / 24
  ctx.globalAlpha = Math.min(1, k * 2)
  const color = state.judgment === 'Miss' ? '#ff5c5c' : state.judgment === 'PERFECT!' ? '#ffd93d' : '#9dffb0'
  ctx.save(); ctx.translate(W / 2, HW_BOTTOM_Y - 120 - (1 - k) * 20); const sc = 1 + (k > 0.8 ? (k - 0.8) * 2 : 0); ctx.scale(sc, sc)
  hudText(ctx, state.judgment, 0, 0, color, 28, 'center')
  ctx.restore()
  ctx.globalAlpha = 1
}

export function render(ctx, state) {
  ctx.resetFrame?.()
  const laneCount = { easy: 3, medium: 4, hard: 5 }[state.song.difficulty] || 5
  drawStage(ctx, state)
  drawHighway(ctx, state, laneCount)
  drawNotes(ctx, state, laneCount)
  drawStrikeLine(ctx, state, laneCount)
  drawMultiplier(ctx, state)
  drawRockMeter(ctx, state)
  drawHUD(ctx, state)
  drawJudgment(ctx, state)
  if (state.starActive) {
    ctx.save(); ctx.globalAlpha = 0.12 + Math.sin(state.songTime * 8) * 0.05; ctx.fillStyle = STAR_BLUE; ctx.fillRect(0, 0, W, H); ctx.restore()
  }
}
