// ── The Obvious Donkey Kong Knockoff — canvas rendering ────────────────
// Pure drawing: reads state only. Everything is procedurally drawn
// shapes — no sprites or copied assets. A construction site at night:
// red steel girders with cross-bracing, cyan ladders, a city skyline.

import { W, H, HUD_H, PLAY_Y0, TILE, COLS, ROWS, LIVES_START } from './constants.js'
import { shade, vignette, stars, hudPill, rr, INK } from '../shared/knockoffKit.js'

function cellX(col) { return col * TILE }
function cellY(row) { return PLAY_Y0 + row * TILE }

function emoji(ctx, ch, x, y, size) {
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(ch, x, y)
}

function drawBackground(ctx, frame) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#0a0a24'); g.addColorStop(1, '#3a1a3a')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  stars(ctx, W, H, frame, 70)
  ctx.fillStyle = '#f4f0d8'; ctx.beginPath(); ctx.arc(W - 120, 110, 34, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(244,240,216,0.12)'; ctx.beginPath(); ctx.arc(W - 120, 110, 60, 0, Math.PI * 2); ctx.fill()
  // city skyline with windows
  for (let i = 0; i < 16; i++) {
    const x = i * 62 - 10, h = 120 + ((i * 97) % 190)
    ctx.fillStyle = i % 2 ? '#1a1430' : '#221a3a'
    ctx.fillRect(x, H - h, 58, h)
    for (let wy = H - h + 10; wy < H - 10; wy += 18) for (let wx = x + 6; wx < x + 52; wx += 13) {
      if (((wx * 7 + wy * 3 + i) % 5) < 2) { ctx.fillStyle = (wx + wy) % 3 ? '#ffd86a' : '#ffb84a'; ctx.globalAlpha = 0.55; ctx.fillRect(wx, wy, 6, 8); ctx.globalAlpha = 1 }
    }
  }
  // a tall crane behind the girders
  ctx.strokeStyle = '#3a2a4a'; ctx.lineWidth = 6
  ctx.beginPath(); ctx.moveTo(W - 60, H); ctx.lineTo(W - 60, 60); ctx.lineTo(W - 380, 60); ctx.stroke()
  ctx.lineWidth = 2
  for (let y = 70; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(W - 66, y); ctx.lineTo(W - 54, y + 12); ctx.stroke() }
  ctx.fillStyle = frame % 60 < 30 ? '#ff3a3a' : '#5a1a1a'; ctx.beginPath(); ctx.arc(W - 60, 54, 5, 0, Math.PI * 2); ctx.fill()
}

function drawGirders(ctx, state) {
  const tiles = state.tiles
  for (let r = 0; r < ROWS; r++) {
    let runStart = -1
    for (let c = 0; c <= COLS; c++) {
      const solid = c < COLS && (tiles[r][c] === '#' || tiles[r][c] === 'X')
      if (solid && runStart === -1) runStart = c
      if (!solid && runStart !== -1) { drawGirderRun(ctx, runStart, c - 1, r); runStart = -1 }
    }
  }
}

// A steel I-beam: top + bottom flange, a zig-zag web, rivets.
function drawGirderRun(ctx, c0, c1, row) {
  const x0 = cellX(c0), x1 = cellX(c1) + TILE, y = cellY(row)
  const h = 14
  ctx.fillStyle = '#7a1a1a'; ctx.fillRect(x0, y + 2, x1 - x0, h - 4)
  ctx.strokeStyle = '#e8503a'; ctx.lineWidth = 2
  ctx.beginPath()
  for (let x = x0; x < x1; x += 14) { ctx.moveTo(x, y + 3); ctx.lineTo(x + 7, y + h - 3); ctx.lineTo(x + 14, y + 3) }
  ctx.stroke()
  ctx.fillStyle = '#e8503a'; ctx.fillRect(x0, y, x1 - x0, 3); ctx.fillRect(x0, y + h - 3, x1 - x0, 3)
  ctx.fillStyle = '#ff8a6a'; ctx.fillRect(x0, y, x1 - x0, 1)
  ctx.fillStyle = '#ffd0a0'
  for (let x = x0 + 6; x < x1; x += 24) { ctx.beginPath(); ctx.arc(x, y + 1.5, 1.4, 0, Math.PI * 2); ctx.fill() }
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y, x1 - x0, h)
}

function drawLadders(ctx, state) {
  const tiles = state.tiles
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const ch = tiles[r][c]
      if (ch !== 'L' && ch !== 'X') continue
      // only draw from the girder downward (the rows between)
      if (ch === 'X' && !(r + 1 < ROWS && tiles[r + 1][c] === 'L')) continue
      const x = cellX(c), y = cellY(r)
      const y2 = y + TILE
      ctx.fillStyle = '#3ac8e8'
      ctx.fillRect(x + 3, y, 3, TILE); ctx.fillRect(x + TILE - 6, y, 3, TILE)
      ctx.fillStyle = '#9af0ff'
      for (let k = 4; k < TILE; k += 8) ctx.fillRect(x + 6, y + k, TILE - 12, 2.5)
      ctx.strokeStyle = 'rgba(10,8,20,0.6)'; ctx.lineWidth = 1
      ctx.strokeRect(x + 3, y, 3, TILE); ctx.strokeRect(x + TILE - 6, y, 3, TILE)
      void y2
    }
  }
}

function drawRivet(ctx, col, row, taken) {
  if (taken) return
  const x = cellX(col) + TILE / 2, y = cellY(row) + 2
  ctx.fillStyle = '#ffd93d'; ctx.strokeStyle = INK; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = '#8a5a00'; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.stroke()
}

function drawHammerShape(ctx, x, y, angle = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle)
  ctx.fillStyle = '#a86a3a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5
  ctx.fillRect(-1.5, -14, 3, 16); ctx.strokeRect(-1.5, -14, 3, 16)
  rr(ctx, -8, -20, 16, 9, 2); ctx.fillStyle = '#c8c8d0'; ctx.fill(); ctx.stroke()
  ctx.restore()
}
function drawHammer(ctx, col, row, taken, frame) {
  if (taken) return
  const x = cellX(col) + TILE / 2, y = cellY(row) - 4 + Math.sin(frame * 0.1 + col) * 2
  ctx.save(); ctx.shadowColor = '#ffe46a'; ctx.shadowBlur = 10; drawHammerShape(ctx, x, y); ctx.restore()
}

function drawBarrel(ctx, b) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(b.rollPhase * 0.25)
  ctx.fillStyle = '#b8743a'; ctx.strokeStyle = INK; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(0, 0, b.w / 2 + 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(0, 0, b.w / 2 - 3, 0, Math.PI * 2); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-b.w / 2 + 2, 0); ctx.lineTo(b.w / 2 - 2, 0); ctx.moveTo(0, -b.w / 2 + 2); ctx.lineTo(0, b.w / 2 - 2); ctx.stroke()
  ctx.restore()
}

function drawFlame(ctx, f, frame) {
  const cx = f.x + f.w / 2, by = f.y + f.h
  const fl = 1 + Math.sin(frame * 0.4 + f.x) * 0.15
  ctx.save()
  ctx.shadowColor = '#ff8a2a'; ctx.shadowBlur = 14
  ctx.fillStyle = '#ff5a1a'
  ctx.beginPath(); ctx.moveTo(cx - 9, by); ctx.quadraticCurveTo(cx - 11, by - 12, cx - 3, by - 22 * fl); ctx.quadraticCurveTo(cx + 1, by - 14, cx + 4, by - 20 * fl); ctx.quadraticCurveTo(cx + 12, by - 10, cx + 9, by); ctx.closePath(); ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#ffe46a'; ctx.beginPath(); ctx.ellipse(cx, by - 6, 5, 7, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx - 3, by - 9, 1.6, 0, Math.PI * 2); ctx.arc(cx + 3, by - 9, 1.6, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawOilDrum(ctx, state, frame) {
  const x = cellX(1) - 4, y = cellY(ROWS - 2) - 30
  rr(ctx, x, y, 26, 30, 3); ctx.fillStyle = '#2a5ac8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('OIL', x + 13, y + 17)
  ctx.fillStyle = '#9ab8f0'; ctx.fillRect(x, y + 4, 26, 2); ctx.fillRect(x, y + 24, 26, 2)
  if (state.flames.length) for (let k = 0; k < 3; k++) { const fl = Math.sin(frame * 0.4 + k * 2) * 3; ctx.fillStyle = k % 2 ? '#ffd23a' : '#ff6a1a'; ctx.beginPath(); ctx.moveTo(x + 4 + k * 8, y); ctx.lineTo(x + 8 + k * 8, y - 12 - fl); ctx.lineTo(x + 12 + k * 8, y); ctx.fill() }
}

// The big ape: a chunky gorilla who pounds his chest and heaves barrels.
function drawApe(ctx, col, row, frame, throwT) {
  const x = cellX(col) + TILE / 2, y = cellY(row)
  const pound = Math.floor(frame / 12) % 2
  const throwing = throwT > 0
  ctx.save(); ctx.translate(x, y)
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  const fur = '#7a4a22', face = '#e8c08a'
  // legs
  for (const s of [-1, 1]) { ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(s * 16, -8, 10, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  // body
  ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(0, -32, 26, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = face; ctx.beginPath(); ctx.ellipse(0, -28, 15, 15, 0, 0, Math.PI * 2); ctx.fill()
  // arms: pounding chest, or raised overhead to throw
  for (const s of [-1, 1]) {
    ctx.fillStyle = fur
    if (throwing) { ctx.beginPath(); ctx.ellipse(s * 18, -64, 9, 18, s * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    else { ctx.beginPath(); ctx.ellipse(s * (pound ? 12 : 24), -34, 10, 14, s * (pound ? -0.8 : 0.2), 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  }
  if (throwing) { ctx.save(); ctx.translate(0, -78); drawBarrel(ctx, { x: -9, y: -9, w: 18, h: 18, rollPhase: 0 }); ctx.restore() }
  // head
  ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(0, -60, 16, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = face; ctx.beginPath(); ctx.ellipse(0, -56, 11, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-5, -62, 2.2, 0, Math.PI * 2); ctx.arc(5, -62, 2.2, 0, Math.PI * 2); ctx.fill()
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-9, -67); ctx.lineTo(-2, -64); ctx.moveTo(9, -67); ctx.lineTo(2, -64); ctx.stroke()
  ctx.beginPath(); ctx.arc(0, -52, 4, 0.1, Math.PI - 0.1); ctx.stroke()
  ctx.restore()
}

// Biscuit the dog, waiting to be rescued at the top.
function drawGoal(ctx, col, row, frame) {
  const x = cellX(col) + TILE / 2, y = cellY(row)
  const wag = Math.sin(frame * 0.5) * 0.4
  ctx.save(); ctx.translate(x, y - 2)
  ctx.lineWidth = 2; ctx.strokeStyle = INK
  ctx.save(); ctx.translate(-10, -12); ctx.rotate(-0.6 + wag); ctx.fillStyle = '#e8b878'; rr(ctx, -2, -10, 4, 10, 2); ctx.fill(); ctx.stroke(); ctx.restore()
  ctx.fillStyle = '#e8b878'; ctx.beginPath(); ctx.ellipse(0, -10, 11, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.arc(9, -20, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#8a5a2a'; ctx.beginPath(); ctx.ellipse(6, -26, 3, 6, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(12, -21, 1.6, 0, Math.PI * 2); ctx.arc(16, -18, 2, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  emoji(ctx, '❤️', x + 4, y - 44 + Math.sin(frame * 0.1) * 3, 16)
  ctx.fillStyle = '#fff'; ctx.font = '900 11px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('HELP!', x + 4, y - 60)
}

// The hero: a construction worker in a hard hat and overalls.
function drawPlayer(ctx, p, frame) {
  if (p.invulnTimer > 0 && Math.floor(frame / 4) % 2 === 0) return
  const cx = p.x + p.w / 2, by = p.y + p.h
  ctx.save(); ctx.translate(cx, by); ctx.scale(p.facing, 1)
  const S = 1.35 // drawn a bit bigger than the hitbox so it reads clearly
  ctx.scale(S, S)
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  const walk = p.vx !== 0 && p.onGround ? Math.sin(frame * 0.4) : 0
  const climb = p.climbing ? Math.sin(p.y * 0.3) : 0
  // legs
  for (const s of [-1, 1]) { ctx.fillStyle = '#2a4a9a'; rr(ctx, s * 3 - 2.5 + walk * s * 2, -7, 5, 7, 1); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a3418'; rr(ctx, s * 3 - 3 + walk * s * 2, -2, 6, 2.5, 1); ctx.fill() }
  // overalls + shirt
  ctx.fillStyle = '#e8503a'; rr(ctx, -6, -16, 12, 8, 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#2a4a9a'; rr(ctx, -5, -12, 10, 6, 2); ctx.fill(); ctx.stroke()
  // arms
  ctx.fillStyle = '#e8503a'
  if (p.climbing) { for (const s of [-1, 1]) { rr(ctx, s * 6 - 2, -22 + climb * s * 2, 4, 8, 1); ctx.fill(); ctx.stroke() } }
  else { rr(ctx, 4, -15 - walk, 4, 7, 1); ctx.fill(); ctx.stroke() }
  // head + hard hat
  ctx.fillStyle = '#ffd8b0'; ctx.beginPath(); ctx.arc(1, -21, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(3, -21, 1, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(1, -23, 5.5, Math.PI, 0); ctx.fill(); ctx.stroke(); rr(ctx, -5, -24, 13, 2.5, 1); ctx.fill(); ctx.stroke()
  ctx.restore()
  if (p.hammerTimer > 0) {
    const swing = Math.sin(frame * 0.5) * 1.2
    drawHammerShape(ctx, cx + p.facing * 8, by - 26, p.facing * (swing + 0.3))
  }
}

function hudText(ctx, text, x, y, color = '#fff', size = 16, align = 'left') {
  ctx.font = `900 ${size}px "Arial Black", "Fredoka", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y)
}

function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,20,0.6)'; ctx.fillRect(0, 0, W, HUD_H)
  hudText(ctx, `${state.stage.name}${(state.round || 1) > 1 ? `  · ROUND ${state.round}` : ''}`, 14, HUD_H / 2, '#9ae8ff', 15)
  hudText(ctx, `★ ${state.score}`, W / 2, HUD_H / 2, '#ffd93d', 17, 'center')
  for (let i = 0; i < Math.max(LIVES_START, state.lives); i++) {
    const x = W - 20 - i * 22
    ctx.fillStyle = i < state.lives ? '#ffd23a' : 'rgba(255,255,255,0.2)'
    ctx.beginPath(); ctx.arc(x, HUD_H / 2 + 2, 7, Math.PI, 0); ctx.fill()
    ctx.fillRect(x - 9, HUD_H / 2 + 1, 18, 3)
  }
  if (state.player.hammerTimer > 0) {
    const w = 160 * (state.player.hammerTimer / 480)
    hudPill(ctx, W / 2 + 90, 9, 170, 22)
    rr(ctx, W / 2 + 95, 14, w, 12, 6); ctx.fillStyle = '#ffd23a'; ctx.fill()
    hudText(ctx, 'HAMMER!', W / 2 + 175, 20, '#fff', 11, 'center')
  }
  if (!state.stage.goal) {
    const left = state.rivets.filter(r => !r.taken).length
    hudText(ctx, `🔩 ${left} rivets left`, W / 2 - 110, HUD_H / 2, '#fff', 13, 'right')
  }
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0 || !state.message) return
  ctx.globalAlpha = Math.min(1, state.messageTimer / 20)
  hudText(ctx, state.message, W / 2, PLAY_Y0 + 40, '#ffd93d', 22, 'center')
  ctx.globalAlpha = 1
}

export function renderGame(ctx, state) {
  ctx.resetFrame?.()
  drawBackground(ctx, state.frame)
  drawLadders(ctx, state)
  drawGirders(ctx, state)
  drawOilDrum(ctx, state, state.frame)
  for (const h of state.hammersLeft) drawHammer(ctx, h.col, h.row, h.taken, state.frame)
  for (const r of state.rivets) drawRivet(ctx, r.col, r.row, r.taken)
  for (const bo of state.bonuses || []) if (!bo.taken) emoji(ctx, { lunchbox: '🍱', toolbox: '🧰', helmet: '⛑️' }[bo.kind] || '🎁', cellX(bo.col) + TILE / 2, cellY(bo.row) - 12 + Math.sin(state.frame * 0.08 + bo.col) * 2, 22)
  if (state.stage.goal) drawGoal(ctx, state.stage.goal.col, state.stage.goal.row, state.frame)
  drawApe(ctx, state.stage.ape.col, state.stage.ape.row, state.frame, state.apeThrow || 0)
  for (const b of state.barrels) drawBarrel(ctx, b)
  for (const f of state.flames || []) drawFlame(ctx, f, state.frame)
  drawPlayer(ctx, state.player, state.frame)
  for (const pp of state.popups || []) { ctx.globalAlpha = Math.min(1, pp.t / 20); hudText(ctx, pp.text, pp.x + 8, pp.y, '#fff', 12, 'center'); ctx.globalAlpha = 1 }
  vignette(ctx, W, H, 0.35)
  drawHUD(ctx, state)
  drawMessage(ctx, state)
}
void shade
