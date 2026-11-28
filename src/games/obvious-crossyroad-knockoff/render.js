// ── The Obvious Crossy Road Knockoff — canvas rendering ────────────────
// Pure drawing: reads state only. Everything is procedurally drawn
// shapes — no sprites or copied assets.
//
// Single-player renders one full-canvas "viewport"; 2-player splits the
// canvas into two vertical slices side by side, each clipped to its
// own column and drawing from its own camera — both horizontally
// (panned to follow that player's column) and vertically. Both halves
// read the exact same shared `state.lanes`/`state.particles`, so a
// player who wanders into the other player's visible range shows up
// there too.

import {
  W, H, TILE, PLAY_W,
  PLAYER_SIZE, LANE_COLORS,
  SHIELD_DURATION, SPEED_DURATION,
  HUD_H, PLAY_Y0, ROWS,
  SPLIT_HUD_H, SPLIT_VIEW_W, SPLIT_ROWS, SPLIT_PLAY_X0,
  POWERUP_ICON_SIZE,
} from './constants.js'
import { rowToScreenY, colToScreenX } from './engine.js'

function drawTree(ctx, cx, cy) {
  ctx.fillStyle = '#5a3a1f'
  ctx.fillRect(cx - 3, cy, 6, TILE / 2 - 4)
  ctx.fillStyle = '#2a7a28'
  ctx.beginPath(); ctx.arc(cx, cy - TILE * 0.1, TILE * 0.32, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#3a9a38'
  ctx.beginPath(); ctx.arc(cx - 6, cy - TILE * 0.18, TILE * 0.16, 0, Math.PI * 2); ctx.fill()
}

function drawRock(ctx, cx, cy) {
  ctx.fillStyle = '#8a8a92'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 4, 14, 10, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#9a9aa2'
  ctx.beginPath(); ctx.ellipse(cx - 4, cy, 7, 5, 0, 0, Math.PI * 2); ctx.fill()
}

const POWERUP_COLORS = { shield: '#9ad8ff', speed: '#ffe35c', freeze: '#bfe8ff', life: '#ff6a8a' }
const POWERUP_ICONS = { shield: '🛡️', speed: '⚡', freeze: '❄️', life: '❤️' }

function drawPowerup(ctx, cx, cy, type, frame) {
  const bob = Math.sin(frame * 0.08) * 3
  const pulse = 0.6 + 0.4 * Math.sin(frame * 0.15)
  ctx.save()
  ctx.shadowColor = POWERUP_COLORS[type]
  ctx.shadowBlur = 10 * pulse
  ctx.fillStyle = POWERUP_COLORS[type]
  ctx.globalAlpha = 0.35
  ctx.beginPath(); ctx.arc(cx, cy + bob, POWERUP_ICON_SIZE * 0.7, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
  ctx.font = `${POWERUP_ICON_SIZE}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(POWERUP_ICONS[type], cx, cy + bob)
  ctx.restore()
}

function drawVehicle(ctx, screenX, w, colorSeed, y, dir) {
  const cx = screenX + w / 2, cy = y + TILE / 2
  const hue = 200 + colorSeed * 140
  ctx.save()
  ctx.translate(cx, cy)
  if (dir < 0) ctx.scale(-1, 1)
  ctx.fillStyle = `hsl(${hue}, 60%, 48%)`
  ctx.fillRect(-w / 2, -12, w, 24)
  ctx.fillStyle = `hsl(${hue}, 60%, 62%)`
  ctx.fillRect(w / 2 - 16, -9, 12, 18) // windshield end (front, since we scale for direction)
  ctx.fillStyle = '#fff2b0'
  ctx.fillRect(w / 2 - 4, -8, 4, 5) // headlight
  ctx.fillStyle = '#2a2a2a'
  ctx.beginPath(); ctx.arc(-w / 2 + 10, 12, 5, 0, Math.PI * 2); ctx.arc(w / 2 - 10, 12, 5, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawLog(ctx, screenX, w, y) {
  const cy = y + TILE / 2
  ctx.fillStyle = '#8a5a2a'
  ctx.fillRect(screenX, cy - 11, w, 22)
  ctx.strokeStyle = 'rgba(0,0,0,0.2)'
  ctx.lineWidth = 1
  for (let gx = screenX + 8; gx < screenX + w - 4; gx += 14) {
    ctx.beginPath(); ctx.moveTo(gx, cy - 11); ctx.lineTo(gx, cy + 11); ctx.stroke()
  }
  ctx.fillStyle = '#6a4218'
  ctx.beginPath(); ctx.ellipse(screenX + 5, cy, 5, 10, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(screenX + w - 5, cy, 5, 10, 0, 0, Math.PI * 2); ctx.fill()
}

// ── Candy Land world (a GameHub expansion pack) ──
const CANDY_COLORS = {
  grass: { base: '#ffb6d9', alt: '#ffc8e2' },   // strawberry frosting
  road: { base: '#3a2a2a', alt: '#33241f' },    // licorice road
  river: { base: '#6a3a1a', alt: '#7a4422' },   // chocolate river
  rail: { base: '#f2e6c8', alt: '#e8dcbc' },    // wafer track bed
}
function drawLollipop(ctx, cx, cy, seed) {
  ctx.fillStyle = '#f5f5f5'
  ctx.fillRect(cx - 2, cy - 4, 4, TILE / 2)
  const hue = (seed * 97) % 360
  ctx.fillStyle = `hsl(${hue},85%,60%)`
  ctx.beginPath(); ctx.arc(cx, cy - 8, TILE * 0.3, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5
  ctx.beginPath(); ctx.arc(cx, cy - 8, TILE * 0.17, 0.5, Math.PI * 1.7); ctx.stroke()
}
function drawGumdrop(ctx, cx, cy, seed) {
  ctx.fillStyle = `hsl(${(seed * 53) % 360},80%,55%)`
  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 13, 12, 0, Math.PI, 0); ctx.fill()
  ctx.fillRect(cx - 13, cy + 3, 26, 6)
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  for (let i = 0; i < 5; i++) ctx.fillRect(cx - 9 + i * 4, cy - 4 + (i % 2) * 5, 2, 2)
}
function drawCandyCar(ctx, screenX, w, colorSeed, y, dir) {
  // a rolling candy: wrapped bonbon or a donut on wheels
  const cx = screenX + w / 2, cy = y + TILE / 2
  ctx.save()
  ctx.translate(cx, cy)
  if (dir < 0) ctx.scale(-1, 1)
  if (colorSeed < 0.5) {
    const hue = colorSeed * 720
    ctx.fillStyle = `hsl(${hue},80%,60%)`
    ctx.beginPath(); ctx.ellipse(0, 0, w / 2 - 6, 12, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.moveTo(-w / 2 + 8, 0); ctx.lineTo(-w / 2 - 2, -10); ctx.lineTo(-w / 2 - 2, 10); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(w / 2 - 8, 0); ctx.lineTo(w / 2 + 2, -10); ctx.lineTo(w / 2 + 2, 10); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 8 - 3, -10); ctx.lineTo(i * 8 + 3, 10); ctx.stroke() }
  } else {
    ctx.fillStyle = '#d9a066'
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = `hsl(${colorSeed * 360},80%,70%)`
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#3a2a2a'
    ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill()
  }
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.arc(-w / 2 + 10, 12, 4, 0, Math.PI * 2); ctx.arc(w / 2 - 10, 12, 4, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}
function drawWafer(ctx, screenX, w, y) {
  const cy = y + TILE / 2
  ctx.fillStyle = '#f2c070'
  ctx.fillRect(screenX, cy - 11, w, 22)
  ctx.strokeStyle = 'rgba(160,100,30,0.6)'; ctx.lineWidth = 1.5
  for (let gx = screenX + 6; gx < screenX + w - 2; gx += 8) { ctx.beginPath(); ctx.moveTo(gx, cy - 11); ctx.lineTo(gx, cy + 11); ctx.stroke() }
  ctx.beginPath(); ctx.moveTo(screenX, cy); ctx.lineTo(screenX + w, cy); ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(screenX, cy - 13, w, 3) // icing on top
}
function drawCandyRail(ctx, viewport, y) {
  for (let wx = 4; wx < PLAY_W; wx += 24) {
    ctx.fillStyle = wx % 48 === 4 ? '#e83a3a' : '#ffffff'
    ctx.fillRect(colToScreenX(viewport, wx), y + 6, 14, TILE - 12)
  }
  ctx.fillStyle = '#8a5a3a'
  ctx.fillRect(viewport.x0, y + TILE * 0.32, viewport.w, 4)
  ctx.fillRect(viewport.x0, y + TILE * 0.64, viewport.w, 4)
}
function drawGummyTrain(ctx, viewport, y, frame) {
  const cy = y + TILE / 2
  const scroll = (frame * 6) % 60
  for (let x = viewport.x0 - scroll; x < viewport.x0 + viewport.w; x += 60) {
    const hue = ((x - viewport.x0 + scroll) / 60) * 50
    ctx.fillStyle = `hsla(${hue},85%,55%,0.92)`
    ctx.beginPath(); ctx.roundRect?.(x + 2, cy - 16, 56, 32, 10); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.beginPath(); ctx.arc(x + 20, cy - 4, 4, 0, Math.PI * 2); ctx.arc(x + 38, cy - 4, 4, 0, Math.PI * 2); ctx.fill()
  }
}

function drawRailTies(ctx, viewport, y) {
  ctx.fillStyle = '#6a5a3a'
  for (let wx = 4; wx < PLAY_W; wx += 24) {
    ctx.fillRect(colToScreenX(viewport, wx), y + 6, 14, TILE - 12)
  }
  ctx.fillStyle = '#c8c8ce'
  ctx.fillRect(viewport.x0, y + TILE * 0.32, viewport.w, 4)
  ctx.fillRect(viewport.x0, y + TILE * 0.64, viewport.w, 4)
}

function drawTrain(ctx, viewport, y, frame) {
  const cy = y + TILE / 2
  ctx.fillStyle = '#3a3a44'
  ctx.fillRect(viewport.x0, cy - 16, viewport.w, 32)
  ctx.fillStyle = '#6ac8ff'
  const scroll = (frame * 6) % 60
  for (let x = viewport.x0 - scroll; x < viewport.x0 + viewport.w; x += 60) ctx.fillRect(x + 10, cy - 9, 30, 14)
  ctx.fillStyle = '#ffd94a'
  ctx.fillRect(viewport.x0, cy - 18, viewport.w, 3)
  ctx.fillRect(viewport.x0, cy + 15, viewport.w, 3)
}

function drawLanes(ctx, state, viewport) {
  const loRow = Math.floor(viewport.cameraRow) - 1
  const hiRow = Math.ceil(viewport.cameraRow) + viewport.rows
  const frozen = state.freezeTimer > 0
  for (let r = loRow; r <= hiRow; r++) {
    const lane = state.lanes[r]
    if (!lane) continue
    const y = rowToScreenY(viewport, r)
    const candy = state.world === 'candy'
    const colors = (candy ? CANDY_COLORS : LANE_COLORS)[lane.type]
    ctx.fillStyle = r % 2 === 0 ? colors.base : colors.alt
    ctx.fillRect(viewport.x0, y, viewport.w, TILE)

    if (lane.type === 'grass') {
      for (const col of lane.obstacles) {
        const cx = colToScreenX(viewport, col * TILE + TILE / 2), cy = y + TILE / 2
        if (candy) { if ((col + r) % 2 === 0) drawLollipop(ctx, cx, cy, col + r); else drawGumdrop(ctx, cx, cy, col * 3 + r) }
        else if ((col + r) % 2 === 0) drawTree(ctx, cx, cy); else drawRock(ctx, cx, cy)
      }
      if (lane.powerup && !lane.powerup.taken) {
        drawPowerup(ctx, colToScreenX(viewport, lane.powerup.col * TILE + TILE / 2), y + TILE / 2, lane.powerup.type, state.frame)
      }
    } else if (lane.type === 'road') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      for (let wx = 0; wx < PLAY_W; wx += 36) ctx.fillRect(colToScreenX(viewport, wx), y + TILE / 2 - 2, 20, 4)
      for (const v of lane.vehicles) (candy ? drawCandyCar : drawVehicle)(ctx, colToScreenX(viewport, v.x), v.w, v.colorSeed, y, lane.dir)
    } else if (lane.type === 'river') {
      const shimmer = 0.5 + 0.5 * Math.sin(state.frame * 0.06 + r)
      ctx.fillStyle = `rgba(255,255,255,${0.06 + shimmer * 0.05})`
      ctx.fillRect(viewport.x0, y, viewport.w, TILE)
      for (const l of lane.logs) (candy ? drawWafer : drawLog)(ctx, colToScreenX(viewport, l.x), l.w, y)
    } else if (lane.type === 'rail') {
      if (candy) drawCandyRail(ctx, viewport, y); else drawRailTies(ctx, viewport, y)
      const warning = lane.phase > 0 && lane.phase <= lane.warnFrames
      const active = lane.phase <= 0 && lane.phase > -lane.activeFrames
      if (warning && Math.floor(state.frame / 6) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,60,40,0.4)'
        ctx.fillRect(viewport.x0, y, viewport.w, TILE)
      }
      if (active) (candy ? drawGummyTrain : drawTrain)(ctx, viewport, y, state.frame)
    }
  }
  if (frozen) {
    ctx.save()
    ctx.globalAlpha = 0.14 + 0.05 * Math.sin(state.frame * 0.25)
    ctx.fillStyle = '#bfe8ff'
    ctx.fillRect(viewport.x0, viewport.y0, viewport.w, viewport.rows * TILE)
    ctx.restore()
  }
}

function drawCritterBody(ctx, character, squashX, squashY) {
  const colors = character
  ctx.save()
  ctx.scale(squashX, squashY)

  // legs
  ctx.fillStyle = colors.legColor
  ctx.fillRect(-9, 6, 6, 8)
  ctx.fillRect(3, 6, 6, 8)

  // body
  ctx.fillStyle = colors.bodyColor
  ctx.beginPath(); ctx.ellipse(0, -2, 13, 12, 0, 0, Math.PI * 2); ctx.fill()

  // id-specific silhouette details
  if (character.id === 'bunny') {
    ctx.fillStyle = colors.bodyColor
    ctx.beginPath(); ctx.ellipse(-5, -18, 3.5, 10, -0.15, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(5, -18, 3.5, 10, 0.15, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = colors.accentColor
    ctx.beginPath(); ctx.ellipse(-5, -18, 1.6, 7, -0.15, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(5, -18, 1.6, 7, 0.15, 0, Math.PI * 2); ctx.fill()
  } else if (character.id === 'chicken') {
    ctx.fillStyle = colors.accentColor
    ctx.beginPath(); ctx.moveTo(-3, -12); ctx.lineTo(3, -12); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.arc(-6, -13, 3, 0, Math.PI * 2); ctx.arc(6, -13, 3, 0, Math.PI * 2); ctx.fill()
  } else if (character.id === 'frog') {
    ctx.fillStyle = colors.bodyColor
    ctx.beginPath(); ctx.arc(-6, -12, 5, 0, Math.PI * 2); ctx.arc(6, -12, 5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#1a2a14'
    ctx.beginPath(); ctx.arc(-6, -12, 2, 0, Math.PI * 2); ctx.arc(6, -12, 2, 0, Math.PI * 2); ctx.fill()
  } else if (character.id === 'penguin') {
    ctx.fillStyle = '#f2f2f2'
    ctx.beginPath(); ctx.ellipse(0, 1, 8, 9, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = colors.accentColor
    ctx.beginPath(); ctx.moveTo(-2.5, -3); ctx.lineTo(2.5, -3); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill()
  }

  // eyes (skip frog, drawn above already)
  if (character.id !== 'frog') {
    ctx.fillStyle = '#1a1a1a'
    ctx.beginPath(); ctx.arc(-5, -5, 2, 0, Math.PI * 2); ctx.arc(5, -5, 2, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

function drawPlayer(ctx, state, viewport, player) {
  const p = player
  const hopProgress = p.hopTimer > 0 ? 1 - p.hopTimer / p.hopTotalFrames : 1
  const arc = Math.sin(Math.min(1, hopProgress) * Math.PI) * 14
  const squashX = 1 + 0.12 * Math.sin(Math.min(1, hopProgress) * Math.PI)
  const squashY = 1 - 0.1 * Math.sin(Math.min(1, hopProgress) * Math.PI)

  const groundY = rowToScreenY(viewport, p.displayRow)
  const cx = colToScreenX(viewport, p.x + PLAYER_SIZE.w / 2)
  const cy = groundY + TILE / 2 - arc

  ctx.save()
  ctx.globalAlpha = !p.alive ? 0.3 : 1
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.beginPath()
  ctx.ellipse(cx, groundY + TILE - 6, 12 - arc * 0.15, 5 - arc * 0.08, 0, 0, Math.PI * 2)
  ctx.fill()

  // speed-boost motion trail, drawn behind the critter
  if (p.speedTimer > 0 && p.alive) {
    ctx.save()
    ctx.globalAlpha *= 0.35
    ctx.fillStyle = '#ffe35c'
    for (let i = 1; i <= 2; i++) {
      const trailY = cy + i * 5
      ctx.beginPath(); ctx.ellipse(cx, trailY, 11 - i * 2, 9 - i * 2, 0, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
  }

  // shield glow ring
  if (p.shieldTimer > 0 && p.alive) {
    const fade = Math.min(1, p.shieldTimer / 40)
    ctx.save()
    ctx.globalAlpha *= 0.55 + 0.25 * Math.sin(state.frame * 0.3)
    ctx.strokeStyle = '#9ad8ff'
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(cx, cy - 2, 20, 0, Math.PI * 2); ctx.stroke()
    ctx.globalAlpha *= fade
    ctx.restore()
  }
  // respawn grace flicker
  const flashing = p.respawnInvuln > 0 && Math.floor(state.frame / 4) % 2 === 0
  if (flashing) ctx.globalAlpha *= 0.4

  ctx.translate(cx, cy)
  if (p.facing === 'left') ctx.scale(-1, 1)
  drawCritterBody(ctx, p.character, squashX, squashY)
  ctx.restore()
}

function drawHawk(ctx, state, viewport, player) {
  const hawk = player.hawk
  if (!hawk) return
  const t = 1 - hawk.timer / hawk.totalFrames
  const targetY = rowToScreenY(viewport, hawk.targetRow) + TILE / 2
  const targetScreenX = colToScreenX(viewport, hawk.targetX)

  // Growing warning shadow on the ground at the dive target.
  const shadowR = 8 + t * 18
  ctx.save()
  ctx.globalAlpha = 0.35 + 0.3 * t
  ctx.fillStyle = '#1a1208'
  ctx.beginPath(); ctx.ellipse(targetScreenX, targetY + 8, shadowR, shadowR * 0.4, 0, 0, Math.PI * 2); ctx.fill()
  ctx.restore()

  // The hawk itself, swooping down from above the viewport toward the target.
  const hawkY = (viewport.y0 - 40) + t * (targetY + 40 - (viewport.y0 - 40))
  ctx.save()
  ctx.translate(targetScreenX, hawkY)
  ctx.fillStyle = '#3a2a1f'
  ctx.beginPath(); ctx.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#5a4230'
  const flap = Math.sin(state.frame * 0.6) * 10
  ctx.beginPath(); ctx.ellipse(-16, flap, 14, 5, 0.3, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(16, flap, 14, 5, -0.3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#ffb81a'
  ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(3, 12); ctx.lineTo(0, 18); ctx.closePath(); ctx.fill()
  ctx.restore()
}

function drawParticles(ctx, viewport, particles) {
  particles.forEach(pt => {
    ctx.globalAlpha = Math.max(0, pt.life / 24)
    ctx.fillStyle = pt.color
    const y = rowToScreenY(viewport, pt.row) + TILE / 2 + pt.dy
    const x = colToScreenX(viewport, pt.x)
    ctx.fillRect(x - 2, y - 2, 4, 4)
  })
  ctx.globalAlpha = 1
}

const HEART_ICON = '❤️'

function drawLives(ctx, x, y, size, lives) {
  ctx.font = `${size}px sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < lives; i++) ctx.fillText(HEART_ICON, x + i * (size * 0.85), y)
}

function drawToasts(ctx, state, viewport, playerId) {
  const mine = state.toasts.filter(t => t.playerId === playerId)
  const cx = viewport.x0 + viewport.w / 2
  mine.forEach((t, i) => {
    const alpha = Math.min(1, t.timer / 24)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = '700 15px system-ui, sans-serif'
    ctx.textAlign = 'center'
    const y = viewport.y0 + viewport.rows * TILE * 0.35 - i * 22
    const w = ctx.measureText(t.text).width + 24
    ctx.fillStyle = 'rgba(10,10,10,0.75)'
    ctx.fillRect(cx - w / 2, y - 14, w, 26)
    ctx.fillStyle = '#ffe35c'
    ctx.fillText(t.text, cx, y)
    ctx.restore()
  })
}

function drawSingleHUD(ctx, state, player) {
  ctx.fillStyle = 'rgba(10,14,8,0.88)'
  ctx.fillRect(0, 0, W, HUD_H)

  ctx.font = '700 22px system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  ctx.fillText(`${player.maxRowReached}m`, 18, 22)
  drawLives(ctx, 18, 44, 16, player.lives)

  ctx.font = '600 13px system-ui, sans-serif'
  ctx.fillStyle = '#ffd93d'
  ctx.textAlign = 'right'
  ctx.fillText(`BEST ${state.highScore}m`, W - 18, HUD_H / 2)

  drawEffectBadges(ctx, state, player, W - 18, 16)
}

function drawSplitHUD(ctx, state, viewport, player, label) {
  ctx.fillStyle = 'rgba(10,14,8,0.88)'
  ctx.fillRect(viewport.x0, 0, viewport.w, SPLIT_HUD_H)

  ctx.font = '700 15px system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  ctx.fillText(`${label} ${player.maxRowReached}m`, viewport.x0 + 10, SPLIT_HUD_H / 2)
  drawLives(ctx, viewport.x0 + 96, SPLIT_HUD_H / 2, 12, player.lives)

  drawEffectBadges(ctx, state, player, viewport.x0 + viewport.w - 10, SPLIT_HUD_H / 2)
}

function drawEffectBadges(ctx, state, player, rightX, y) {
  const badges = []
  if (player.shieldTimer > 0) badges.push(['🛡️', player.shieldTimer, SHIELD_DURATION])
  if (player.speedTimer > 0) badges.push(['⚡', player.speedTimer, SPEED_DURATION])
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.font = '13px sans-serif'
  let x = rightX
  for (const [icon] of badges) { ctx.fillText(icon, x, y); x -= 22 }
}

function viewportFor(state, idx) {
  if (!state.twoPlayer) return { x0: 0, y0: PLAY_Y0, w: W, rows: ROWS, cameraRow: state.players[0].camera.row, cameraCol: 0 }
  return {
    x0: SPLIT_PLAY_X0[idx], y0: SPLIT_HUD_H, w: SPLIT_VIEW_W, rows: SPLIT_ROWS,
    cameraRow: state.players[idx].camera.row, cameraCol: state.players[idx].camera.col,
  }
}

function renderOneViewport(ctx, state, viewport, ownerPlayer, label) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(viewport.x0, 0, viewport.w, H)
  ctx.clip()

  ctx.fillStyle = (state.world === 'candy' ? CANDY_COLORS : LANE_COLORS).grass.base
  ctx.fillRect(viewport.x0, 0, viewport.w, H)
  drawLanes(ctx, state, viewport)
  drawHawk(ctx, state, viewport, ownerPlayer)
  drawPlayer(ctx, state, viewport, ownerPlayer)
  drawParticles(ctx, viewport, state.particles)
  drawToasts(ctx, state, viewport, ownerPlayer.id)
  ctx.restore()

  if (state.twoPlayer) drawSplitHUD(ctx, state, viewport, ownerPlayer, label)
  else drawSingleHUD(ctx, state, ownerPlayer)
}

export function renderGame(ctx, state) {
  ctx.clearRect(0, 0, W, H)

  if (!state.twoPlayer) {
    renderOneViewport(ctx, state, viewportFor(state, 0), state.players[0], null)
    return
  }

  renderOneViewport(ctx, state, viewportFor(state, 0), state.players[0], 'P1')
  renderOneViewport(ctx, state, viewportFor(state, 1), state.players[1], 'P2')
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(SPLIT_VIEW_W, 0); ctx.lineTo(SPLIT_VIEW_W, H); ctx.stroke()
}
