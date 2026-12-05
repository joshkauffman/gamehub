// ── The Obvious Portal Knockoff — canvas rendering ────────────────────
// Pure drawing: reads state only, no mutation. Everything is
// procedurally drawn shapes — no sprites or copied assets. A clean,
// bright test lab: white portal-able panels, dark concrete, glowing
// portals, bubbling goo.

import { W, H, HUD_H, PLAY_Y0, TILE, COLS, ROWS } from './constants.js'
import { chamberById } from './levels.js'
import { vignette, applyShake, rr, INK } from '../shared/knockoffKit.js'

const BLUE = '#2aa8ff', ORANGE = '#ff8a1f'
function cellRect(row, col) { return { x: col * TILE, y: PLAY_Y0 + row * TILE, w: TILE, h: TILE } }
const tileAt = (state, r, c) => (r >= 0 && r < ROWS && c >= 0 && c < COLS ? state.tiles[r][c] : '#')

function drawBackdrop(ctx, frame) {
  const g = ctx.createLinearGradient(0, PLAY_Y0, 0, H)
  g.addColorStop(0, '#2a3040'); g.addColorStop(1, '#1a1e2a')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // big back-wall panels with seams
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2
  for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, PLAY_Y0); ctx.lineTo(x, H); ctx.stroke() }
  for (let y = PLAY_Y0; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
  // a light strip and an observation window
  ctx.fillStyle = 'rgba(180,220,255,0.06)'; ctx.fillRect(0, PLAY_Y0 + 60, W, 10)
  rr(ctx, W - 250, PLAY_Y0 + 90, 150, 70, 8); ctx.fillStyle = 'rgba(255,220,150,0.12)'; ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.stroke()
  // a camera on a stalk that watches you
  ctx.fillStyle = '#c8ccd8'; ctx.fillRect(W - 60, PLAY_Y0 + 40, 4, 30)
  ctx.beginPath(); ctx.ellipse(W - 58, PLAY_Y0 + 76, 12, 9, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = frame % 90 < 70 ? '#ff3a3a' : '#5a1a1a'; ctx.beginPath(); ctx.arc(W - 63, PLAY_Y0 + 77, 3.5, 0, Math.PI * 2); ctx.fill()
}

function drawTiles(ctx, state, frame) {
  const chamber = chamberById(state.chamberId)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = state.tiles[r][c]
      if (ch === '.') continue
      const { x, y } = cellRect(r, c)
      if (ch === 'D') {
        const id = chamber.doors.find(d => d.cells.some(([dr, dc]) => dr === r && dc === c))?.id
        const open = id && state.openDoors.has(id)
        if (open) {
          ctx.fillStyle = 'rgba(90,200,255,0.08)'; ctx.fillRect(x, y, TILE, TILE)
          ctx.strokeStyle = 'rgba(120,220,255,0.3)'; ctx.setLineDash([4, 6]); ctx.strokeRect(x + 4, y + 2, TILE - 8, TILE - 4); ctx.setLineDash([])
        } else {
          // a glowing force-field door with hazard stripes on the frame
          ctx.fillStyle = '#3a4050'; ctx.fillRect(x + 4, y, TILE - 8, TILE)
          ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y, TILE - 8, TILE); ctx.clip()
          ctx.fillStyle = '#ffb347'
          for (let k = -2; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 4, y + k * 16 + ((frame * 0.3) % 16)); ctx.lineTo(x + TILE - 4, y + k * 16 - 8 + ((frame * 0.3) % 16)); ctx.lineTo(x + TILE - 4, y + k * 16 + ((frame * 0.3) % 16)); ctx.lineTo(x + 4, y + k * 16 + 8 + ((frame * 0.3) % 16)); ctx.fill() }
          ctx.restore()
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x + 4, y, TILE - 8, TILE)
        }
        continue
      }
      if (ch === 'H') {
        // toxic goo with a wobbly surface and bubbles
        const g = ctx.createLinearGradient(0, y, 0, y + TILE)
        g.addColorStop(0, '#8aff3a'); g.addColorStop(1, '#2a8a1a')
        ctx.fillStyle = g
        ctx.beginPath(); ctx.moveTo(x, y + TILE)
        for (let k = 0; k <= 8; k++) ctx.lineTo(x + k * 5, y + 6 + Math.sin(frame * 0.08 + (c * 8 + k) * 0.6) * 3)
        ctx.lineTo(x + TILE, y + TILE); ctx.closePath(); ctx.fill()
        ctx.fillStyle = 'rgba(220,255,180,0.8)'
        const bx = x + ((c * 17 + frame * 0.3) % 34) + 3, by = y + TILE - ((frame * 0.6 + c * 11) % 30)
        ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill()
        ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#8aff3a'; ctx.fillRect(x, y - 18, TILE, 18); ctx.restore()
        continue
      }
      if (ch === 'P') {
        // bright white portal-able panel
        ctx.fillStyle = '#eef1f6'; ctx.fillRect(x, y, TILE, TILE)
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3, y + 3, TILE - 6, 6)
        ctx.strokeStyle = '#b8c0d0'; ctx.lineWidth = 2; ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3)
        ctx.fillStyle = '#c8d0dc'; for (const [dx, dy] of [[6, 6], [TILE - 6, 6], [6, TILE - 6], [TILE - 6, TILE - 6]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 1.5, 0, Math.PI * 2); ctx.fill() }
      } else {
        // dark concrete / metal
        ctx.fillStyle = (r + c) % 2 ? '#4a5262' : '#454c5c'; ctx.fillRect(x, y, TILE, TILE)
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, TILE - 1.5, TILE - 1.5)
        ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 2, y + 2, TILE - 4, 3)
      }
      // ink edge where a solid tile meets open air
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath()
      const air = (rr2, cc2) => { const t = tileAt(state, rr2, cc2); return t === '.' || t === 'H' }
      if (air(r - 1, c)) { ctx.moveTo(x, y + 1); ctx.lineTo(x + TILE, y + 1) }
      if (air(r + 1, c)) { ctx.moveTo(x, y + TILE - 1); ctx.lineTo(x + TILE, y + TILE - 1) }
      if (air(r, c - 1)) { ctx.moveTo(x + 1, y); ctx.lineTo(x + 1, y + TILE) }
      if (air(r, c + 1)) { ctx.moveTo(x + TILE - 1, y); ctx.lineTo(x + TILE - 1, y + TILE) }
      ctx.stroke()
    }
  }
}

function drawButtonsAndGoal(ctx, state, frame) {
  const chamber = chamberById(state.chamberId)
  for (const btn of chamber.buttons) {
    const { x, y } = cellRect(btn.row, btn.col)
    const pressed = state.openDoors.has(btn.doorId)
    ctx.fillStyle = '#5a6070'; rr(ctx, x + 2, y - 6, TILE - 4, 8, 3); ctx.fill()
    ctx.fillStyle = pressed ? '#ffb347' : '#e84a2a'
    ctx.strokeStyle = INK; ctx.lineWidth = 2
    ctx.beginPath(); ctx.ellipse(x + TILE / 2, y - (pressed ? 6 : 10), TILE / 2 - 6, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    if (pressed) { ctx.save(); ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 14; ctx.fillRect(x + 8, y - 4, TILE - 16, 2); ctx.restore() }
  }
  // the exit: an elevator door with a green light
  const g = chamber.goal
  const { x, y } = cellRect(g.row, g.col)
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.08)
  ctx.save()
  const glow = ctx.createRadialGradient(x + TILE / 2, y + TILE / 2, 4, x + TILE / 2, y + TILE / 2, 50)
  glow.addColorStop(0, `rgba(124,252,154,${0.25 + pulse * 0.2})`); glow.addColorStop(1, 'rgba(124,252,154,0)')
  ctx.fillStyle = glow; ctx.fillRect(x - 30, y - 30, TILE + 60, TILE + 60)
  rr(ctx, x - 2, y - 22, TILE + 4, TILE + 22, 6); ctx.fillStyle = '#c8ccd8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = '#7cfc9a'; ctx.fillRect(x + 4, y - 16, TILE - 8, TILE + 14)
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x + TILE / 2 - 1, y - 16, 2, TILE + 14)
  ctx.restore()
  hudText(ctx, 'EXIT', x + TILE / 2, y - 32, '#7cfc9a', 11, 'center')
}

function drawPortal(ctx, portal, color, frame) {
  if (!portal) return
  const cx = portal.col * TILE + TILE / 2 + portal.normal.x * (TILE / 2 - 2)
  const cy = PLAY_Y0 + portal.row * TILE + TILE / 2 + portal.normal.y * (TILE / 2 - 2)
  const horizontal = portal.normal.y !== 0
  const rx = horizontal ? TILE / 2 + 4 : 9
  const ry = horizontal ? 9 : TILE / 2 + 4
  const main = color === 'blue' ? BLUE : ORANGE
  ctx.save()
  ctx.shadowColor = main; ctx.shadowBlur = 18
  ctx.fillStyle = '#0a0a14'
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
  // swirling ring
  ctx.lineWidth = 4; ctx.strokeStyle = main
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke()
  ctx.shadowBlur = 0; ctx.lineWidth = 2; ctx.strokeStyle = color === 'blue' ? '#c8f0ff' : '#ffe0b8'
  for (let k = 0; k < 3; k++) {
    const a = frame * 0.08 + k * 2.1
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.7, ry * 0.7, 0, a, a + 1.2); ctx.stroke()
  }
  ctx.restore()
}

function drawCube(ctx, cube) {
  ctx.save()
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  rr(ctx, cube.x, cube.y, cube.w, cube.h, 5); ctx.fillStyle = '#c8ccd8'; ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#8a92a4'
  for (const [dx, dy] of [[0, 0], [cube.w - 8, 0], [0, cube.h - 8], [cube.w - 8, cube.h - 8]]) { rr(ctx, cube.x + dx, cube.y + dy, 8, 8, 2); ctx.fill() }
  // a friendly star in the middle
  ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5
  const cx = cube.x + cube.w / 2, cy = cube.y + cube.h / 2
  ctx.beginPath()
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? 3.2 : 7.5; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad) }
  ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.restore()
}

// The test subject: orange jumpsuit, white long-fall boots, a portal gun
// that glows the color of the last shot.
function drawPlayer(ctx, p, frame, lastColor, aim) {
  const cx = p.x + p.w / 2, by = p.y + p.h
  const run = p.onGround && Math.abs(p.vx) > 0.5 ? Math.sin(frame * 0.35) : 0
  ctx.save()
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; if (p.onGround) { ctx.beginPath(); ctx.ellipse(cx, by + 1, 13, 3, 0, 0, Math.PI * 2); ctx.fill() }
  // legs + spring boots
  for (const s of [-1, 1]) {
    const sw = run * s * 4
    ctx.fillStyle = '#e8734a'; rr(ctx, cx + s * 5 - 4 + sw, by - 16, 8, 10, 3); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#f4f4f8'; rr(ctx, cx + s * 5 - 5 + sw, by - 8, 10, 8, 3); ctx.fill(); ctx.stroke()
  }
  // body
  ctx.fillStyle = '#ff8a5a'; rr(ctx, cx - 10, by - 30, 20, 17, 6); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#c85a2a'; ctx.fillRect(cx - 9, by - 18, 18, 3)
  // head
  ctx.fillStyle = '#f4c89a'; ctx.beginPath(); ctx.arc(cx, by - 37, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.arc(cx, by - 40, 8, Math.PI * 1.05, Math.PI * 1.95); ctx.fill()
  ctx.beginPath(); ctx.ellipse(cx - p.facing * 7, by - 33, 4, 8, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + p.facing * 3.5, by - 37, 1.6, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  // portal gun, pointed at the mouse
  const gx = cx + p.facing * 6, gy = by - 22
  let ang = p.facing > 0 ? 0 : Math.PI
  if (aim) ang = Math.atan2(aim.y - gy, aim.x - gx)
  ctx.save(); ctx.translate(gx, gy); ctx.rotate(ang)
  if (Math.cos(ang) < 0) ctx.scale(1, -1)
  ctx.lineWidth = 2; ctx.strokeStyle = INK
  rr(ctx, -4, -5, 20, 10, 4); ctx.fillStyle = '#f4f4f8'; ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#3a3a4a'; rr(ctx, 12, -3.5, 8, 7, 2); ctx.fill()
  ctx.fillStyle = lastColor === 'orange' ? ORANGE : BLUE
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8
  ctx.beginPath(); ctx.arc(4, 0, 3, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawShot(ctx, shot) {
  if (!shot || shot.t <= 0) return
  ctx.save()
  ctx.globalAlpha = shot.t / 10
  ctx.strokeStyle = shot.color === 'orange' ? ORANGE : BLUE
  ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 10
  ctx.beginPath(); ctx.moveTo(shot.fromX, shot.fromY); ctx.lineTo(shot.hitX ?? shot.toX, shot.hitY ?? shot.toY); ctx.stroke()
  ctx.restore()
}

function drawCrosshair(ctx, aim, frame) {
  if (!aim) return
  ctx.save()
  ctx.translate(aim.x, aim.y)
  ctx.lineWidth = 3
  ctx.strokeStyle = BLUE; ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI * 0.6, Math.PI * 1.4); ctx.stroke()
  ctx.strokeStyle = ORANGE; ctx.beginPath(); ctx.arc(0, 0, 9, -Math.PI * 0.4, Math.PI * 0.4); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  void frame
}

function hudText(ctx, text, x, y, color, size, align = 'left') {
  ctx.font = `900 ${size}px "Arial Black", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y)
}

function drawHUD(ctx, state, chamberIndex) {
  ctx.fillStyle = 'rgba(16,18,26,0.9)'; ctx.fillRect(0, 0, W, HUD_H)
  const chamber = chamberById(state.chamberId)
  hudText(ctx, `${String(chamberIndex + 1).padStart(2, '0')}  ${chamber.name}`, 14, HUD_H / 2, '#fff', 15)
  ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#aab2c2'
  ctx.fillText('🖱️ left = blue · right = orange · R = reset', W - 14, HUD_H / 2)
  if (chamber.hint) {
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'
    const w = ctx.measureText(chamber.hint).width + 28
    rr(ctx, W / 2 - w / 2, H - 34, w, 24, 12); ctx.fillStyle = 'rgba(16,18,26,0.75)'; ctx.fill()
    ctx.fillStyle = '#d8e0f0'; ctx.textBaseline = 'middle'; ctx.fillText(chamber.hint, W / 2, H - 22)
  }
  if (state.messageTimer > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageTimer / 20)
    hudText(ctx, state.message, W / 2, PLAY_Y0 + 44, state.status === 'cleared' ? '#7cfc9a' : '#fff', 22, 'center')
    ctx.globalAlpha = 1
  }
}

export function renderGame(ctx, state, chamberIndex, aim) {
  ctx.resetFrame?.()
  const frame = state.frame || 0
  ctx.save()
  applyShake(ctx, state)
  drawBackdrop(ctx, frame)
  drawTiles(ctx, state, frame)
  drawButtonsAndGoal(ctx, state, frame)
  drawPortal(ctx, state.portals.blue, 'blue', frame)
  drawPortal(ctx, state.portals.orange, 'orange', frame)
  for (const cube of state.cubes) drawCube(ctx, cube)
  drawShot(ctx, state.lastShot)
  drawPlayer(ctx, state.player, frame, state.lastShot?.color, aim)
  if (state.warpFlash && state.warpFlash.t > 0) {
    const f = state.warpFlash
    ctx.save(); ctx.globalAlpha = f.t / 16; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(f.x, f.y, 30 - f.t, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
  }
  for (const sp of state.splashes || []) {
    ctx.fillStyle = '#8aff3a'
    for (let k = 0; k < 6; k++) { const a = Math.PI + k / 5 * Math.PI; ctx.beginPath(); ctx.arc(sp.x + Math.cos(a) * (30 - sp.t), sp.y + Math.sin(a) * (30 - sp.t) * 1.2, 4, 0, Math.PI * 2); ctx.fill() }
  }
  ctx.restore()
  drawCrosshair(ctx, aim, frame)
  vignette(ctx, W, H, 0.35)
  drawHUD(ctx, state, chamberIndex)
  if (state.lastShotFizzled && state.fizzleTimer > 0) {
    ctx.globalAlpha = state.fizzleTimer / 14
    hudText(ctx, "Won't stick there — only white panels!", W / 2, PLAY_Y0 + 76, '#ffb3a0', 15, 'center')
    ctx.globalAlpha = 1
  }
}
