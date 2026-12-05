// ── The Obvious Metroid Knockoff — rendering ──────────────────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates it.

import { W, H, HUD_H, PLAY_X0, PLAY_Y0, TILE, COLS, ROWS, BIOMES, ITEM_DEFS, GUN_HEIGHT_FRAC } from './constants.js'
import { WORLD } from './levels.js'
import { shade, bevelBlock, parallaxBand, vignette, stars, applyShake, rr, INK } from '../shared/knockoffKit.js'

// Background: biome gradient + distant cave silhouettes + glowing bits.
function drawBackground(ctx, biome, frame) {
  const t = BIOMES[biome] || BIOMES.caves
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, t.sky[0]); g.addColorStop(1, t.sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  if (biome === 'surface') {
    stars(ctx, W, H, frame, 90)
    ctx.fillStyle = '#c8d8ff'; ctx.beginPath(); ctx.arc(W * 0.8, 120, 46, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = t.sky[0]; ctx.beginPath(); ctx.arc(W * 0.8 - 16, 110, 40, 0, Math.PI * 2); ctx.fill()
    parallaxBand(ctx, W, 0, { factor: 0, baseY: H - 60, height: 180, color: '#123048', kind: 'peaks', period: 300, seed: 6 })
  }
  // far-away rock pillars and drips
  ctx.fillStyle = shade(t.wallDeep, -0.04)
  for (let i = 0; i < 9; i++) {
    const x = i * 120 + ((i * 37) % 50)
    const h = 140 + (i * 53) % 160
    ctx.beginPath(); ctx.moveTo(x - 30, HUD_H); ctx.lineTo(x, HUD_H + h); ctx.lineTo(x + 30, HUD_H); ctx.fill()
    ctx.beginPath(); ctx.moveTo(x + 40, H); ctx.lineTo(x + 70, H - h * 0.8); ctx.lineTo(x + 100, H); ctx.fill()
  }
  // floating spores / embers
  for (let i = 0; i < 26; i++) {
    const x = (i * 97 + Math.sin(frame * 0.01 + i) * 40 + W) % W
    const y = HUD_H + ((i * 61 - frame * (biome === 'thermal' || biome === 'reactor' ? 0.6 : 0.25)) % (H - HUD_H) + (H - HUD_H)) % (H - HUD_H)
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(frame * 0.03 + i))
    ctx.fillStyle = t.accent
    ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill()
  }
  ctx.globalAlpha = 1
}

const isSolid = (tiles, r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && tiles[r][c] !== '.'

// Rock tiles with bevels and texture; edges facing open air get a lit rim
// (moss on the surface, crystals in the caves, embers in the hot rooms).
function drawTiles(ctx, tiles, biome, frame) {
  const t = BIOMES[biome] || BIOMES.caves
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = tiles[r][c]
      if (ch === '.') continue
      const x = PLAY_X0 + c * TILE, y = PLAY_Y0 + r * TILE
      if (ch === '#') {
        ctx.fillStyle = (r + c) % 2 ? t.wall : shade(t.wall, 0.03)
        ctx.fillRect(x, y, TILE, TILE)
        // rock speckles
        ctx.fillStyle = shade(t.wall, -0.08)
        const seed = r * 31 + c * 17
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x + ((seed * (k + 3)) % 30) + 5, y + ((seed * (k + 7)) % 30) + 5, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill() }
        // lit rims on exposed faces
        const open = { up: !isSolid(tiles, r - 1, c), down: !isSolid(tiles, r + 1, c), left: !isSolid(tiles, r, c - 1), right: !isSolid(tiles, r, c + 1) }
        ctx.fillStyle = shade(t.wall, 0.12)
        if (open.left) ctx.fillRect(x, y, 3, TILE)
        if (open.down) { ctx.fillStyle = shade(t.wall, -0.15); ctx.fillRect(x, y + TILE - 4, TILE, 4) }
        if (open.up) {
          ctx.fillStyle = t.accent
          ctx.globalAlpha = biome === 'surface' ? 0.9 : 0.75
          ctx.fillRect(x, y, TILE, 4)
          if (biome === 'surface') { for (let k = 0; k < 3; k++) { ctx.fillRect(x + 6 + k * 12, y - 4, 3, 5) } }
          else if (biome === 'caves' || biome === 'deep') { if ((r * 7 + c * 3) % 5 === 0) { ctx.globalAlpha = 0.6 + Math.sin(frame * 0.05 + c) * 0.3; ctx.beginPath(); ctx.moveTo(x + 14, y); ctx.lineTo(x + 20, y - 16); ctx.lineTo(x + 26, y); ctx.fill() } }
          ctx.globalAlpha = 1
        }
        if (open.up || open.left || open.right || open.down) {
          ctx.strokeStyle = INK; ctx.lineWidth = 2
          ctx.beginPath()
          if (open.up) { ctx.moveTo(x, y + 1); ctx.lineTo(x + TILE, y + 1) }
          if (open.down) { ctx.moveTo(x, y + TILE - 1); ctx.lineTo(x + TILE, y + TILE - 1) }
          if (open.left) { ctx.moveTo(x + 1, y); ctx.lineTo(x + 1, y + TILE) }
          if (open.right) { ctx.moveTo(x + TILE - 1, y); ctx.lineTo(x + TILE - 1, y + TILE) }
          ctx.stroke()
        }
      } else if (ch === 'B') {
        bevelBlock(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#9a7a4a', { r: 3, inset: 3 })
        ctx.strokeStyle = '#4a3418'; ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.moveTo(x + 6, y + 8); ctx.lineTo(x + 18, y + 20); ctx.lineTo(x + 32, y + 10); ctx.moveTo(x + 18, y + 20); ctx.lineTo(x + 12, y + 34); ctx.lineTo(x + 26, y + 30); ctx.stroke()
      } else if (ch === 'K') {
        bevelBlock(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#6a4a8a', { r: 3, inset: 3 })
        ctx.save(); ctx.shadowColor = '#ffb85c'; ctx.shadowBlur = 10 + Math.sin(frame * 0.1 + r) * 5
        ctx.fillStyle = '#ffb85c'; ctx.beginPath(); ctx.moveTo(x + TILE / 2, y + 9); ctx.lineTo(x + TILE - 10, y + TILE / 2); ctx.lineTo(x + TILE / 2, y + TILE - 9); ctx.lineTo(x + 10, y + TILE / 2); ctx.closePath(); ctx.fill(); ctx.restore()
      } else if (ch === 'D') {
        bevelBlock(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#2a5a8a', { r: 3, inset: 3 })
        ctx.fillStyle = 'rgba(160,220,255,0.7)'
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + 10, y + 20 + k * 9 - 3); ctx.lineTo(x + 28, y + 20 + k * 9); ctx.lineTo(x + 10, y + 20 + k * 9 + 3); ctx.fill() }
      } else if (ch === 'L') {
        const glow = 0.5 + 0.5 * Math.sin(frame * 0.1 + c)
        const lg = ctx.createLinearGradient(0, y, 0, y + TILE)
        lg.addColorStop(0, `rgb(255,${180 + glow * 60},60)`); lg.addColorStop(1, '#a8200a')
        ctx.fillStyle = lg; ctx.fillRect(x, y, TILE, TILE)
        ctx.fillStyle = 'rgba(255,240,160,0.8)'
        ctx.beginPath(); ctx.arc(x + ((frame + c * 13) % 40), y + 6 + Math.sin(frame * 0.2 + c) * 2, 3, 0, Math.PI * 2); ctx.fill()
        ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#ff7a3a'; ctx.fillRect(x, y - 14, TILE, 14); ctx.restore()
      }
    }
  }
}

// Upgrades float over a little glowing pedestal.
function drawItem(ctx, item, frame) {
  const def = ITEM_DEFS[item.type]
  const bobY = Math.sin(frame * 0.08 + item.bob) * 4
  const cx = item.x + item.w / 2, cy = item.y + item.h / 2 + bobY
  ctx.save()
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34)
  halo.addColorStop(0, def.color + 'aa'); halo.addColorStop(1, def.color + '00')
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill()
  ctx.translate(cx, cy); ctx.rotate(frame * 0.03)
  ctx.fillStyle = def.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.5
  ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ctx.lineTo(Math.cos(a) * (k % 2 ? 7 : 13), Math.sin(a) * (k % 2 ? 7 : 13)) } ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

// The bounty hunter: chunky orange power suit, rounded helmet, visor, cannon.
function drawPlayer(ctx, p, frame) {
  ctx.save()
  const flashing = p.invincible > 0 && Math.floor(frame / 4) % 2 === 0
  ctx.globalAlpha = flashing ? 0.45 : 1
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  const cx = p.x + p.w / 2
  if (p.boosting) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#5c9dff'; for (let k = 1; k <= 3; k++) { rr(ctx, p.x - p.facing * k * 12, p.y, p.w, p.h, 8); ctx.fill() } ctx.restore() }
  if (p.morphed) {
    const r = p.w / 2, cy = p.y + p.h / 2
    ctx.translate(cx, cy); ctx.rotate(p.x * 0.08)
    ctx.fillStyle = '#e8661f'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#a8431a'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, k * Math.PI / 2, k * Math.PI / 2 + 0.5); ctx.closePath(); ctx.fill() }
    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  } else {
    const suit = '#e8661f', dark = '#a8431a', gold = '#ffcf4a'
    const gunY = p.y + p.h * GUN_HEIGHT_FRAC
    const run = p.onGround && Math.abs(p.vx) > 0.5 ? Math.sin(frame * 0.3) : 0
    ctx.translate(cx, 0); ctx.scale(p.facing, 1)
    const bx = (v) => v // local x
    // legs
    for (const s of [-1, 1]) { const sw = run * s * 6; ctx.fillStyle = dark; rr(ctx, bx(s * 6 - 6 + sw * 0.5), p.y + p.h - 24, 11, 16, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = suit; rr(ctx, bx(s * 6 - 8 + sw), p.y + p.h - 10, 15, 10, 3); ctx.fill(); ctx.stroke() }
    // torso
    ctx.fillStyle = suit; rr(ctx, -12, p.y + p.h * 0.3, 24, p.h * 0.36, 7); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#7a2d0a'; ctx.fillRect(-10, p.y + p.h * 0.56, 20, 4)
    // pauldrons
    for (const s of [-1, 1]) { ctx.fillStyle = gold; ctx.beginPath(); ctx.ellipse(s * 12, p.y + p.h * 0.34, 10, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    // helmet + visor
    ctx.fillStyle = '#e8661f'; ctx.beginPath(); ctx.arc(0, p.y + 12, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#5bffb0'; ctx.beginPath(); ctx.ellipse(4, p.y + 13, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(2, p.y + 10, 4, 2)
    // arm cannon
    ctx.fillStyle = '#d8d8e4'; rr(ctx, 6, gunY - 6, 20, 12, 5); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#5bffb0'; ctx.beginPath(); ctx.arc(26, gunY, 3.5, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

function drawEnemy(ctx, e, frame) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2
  ctx.save()
  if (e.hitFlash > 0) ctx.filter = 'brightness(2.4)'
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  if (e.type === 'crawler') {
    // spiky shell bug with skittering legs
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 6, cy + 2); ctx.lineTo(cx + k * 8 + Math.sin(frame * 0.4 + k) * 3, e.y + e.h + 2); ctx.stroke() }
    ctx.fillStyle = '#d9534f'; ctx.beginPath(); ctx.ellipse(cx, cy, e.w / 2, e.h / 2, 0, Math.PI, 0); ctx.lineTo(cx + e.w / 2, cy + 3); ctx.lineTo(cx - e.w / 2, cy + 3); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffd8a0'; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 8 - 3, cy - e.h * 0.35); ctx.lineTo(cx + k * 8, cy - e.h * 0.8); ctx.lineTo(cx + k * 8 + 3, cy - e.h * 0.35); ctx.fill(); ctx.stroke() }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.vx > 0 ? cx + 7 : cx - 7, cy - 2, 3, 0, Math.PI * 2); ctx.fill()
  } else if (e.type === 'drifter') {
    // a glowing jellyfish
    const pulse = Math.sin(frame * 0.1 + e.x) * 2
    ctx.strokeStyle = '#d8a8ff'; ctx.lineWidth = 2
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 4, cy + 4); ctx.quadraticCurveTo(cx + k * 5 + Math.sin(frame * 0.15 + k) * 5, cy + 14, cx + k * 4, cy + 22); ctx.stroke() }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5
    ctx.save(); ctx.shadowColor = '#b16bff'; ctx.shadowBlur = 14
    ctx.fillStyle = 'rgba(190,130,255,0.85)'; ctx.beginPath(); ctx.ellipse(cx, cy, e.w / 2 + pulse, e.h / 2, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 4, cy - 5, 2.5, 0, Math.PI * 2); ctx.arc(cx + 4, cy - 5, 2.5, 0, Math.PI * 2); ctx.fill()
  } else if (e.type === 'turret') {
    bevelBlock(ctx, e.x, e.y, e.w, e.h, '#6a6a7a', { r: 5, inset: 3 })
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(cx + (e.facing === 'left' ? -2 : 2), cy, 3.5, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

// The reactor guardian: a huge eye in a brain-jar with lashing tentacles.
function drawBoss(ctx, b, frame) {
  if (!b) return
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2
  ctx.save()
  ctx.lineWidth = 3; ctx.strokeStyle = INK
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.sin(frame * 0.05) * 0.3
    ctx.strokeStyle = '#7a1a2a'; ctx.lineWidth = 8
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + Math.cos(a) * b.w * 0.6, cy + Math.sin(a) * b.w * 0.6 + Math.sin(frame * 0.1 + k) * 10, cx + Math.cos(a + 0.4) * b.w * 0.85, cy + Math.sin(a + 0.4) * b.w * 0.85); ctx.stroke()
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 3
  if (b.flash > 0) ctx.filter = 'brightness(2)'
  const g = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, b.w / 2)
  g.addColorStop(0, '#ffb0b0'); g.addColorStop(1, '#7a0a1a')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, b.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx, cy, b.w * 0.32, b.h * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(cx + Math.sin(frame * 0.04) * 8, cy, b.w * 0.14, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + Math.sin(frame * 0.04) * 8, cy, b.w * 0.07, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(160,220,255,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, b.w / 2 + 10, Math.PI * 1.1, Math.PI * 1.9); ctx.lineTo(cx, cy); ctx.fill()
  ctx.restore()
  const barW = 160
  rr(ctx, cx - barW / 2, b.y - 26, barW, 10, 5); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill()
  rr(ctx, cx - barW / 2, b.y - 26, barW * Math.max(0, b.hp / b.maxHp), 10, 5); ctx.fillStyle = '#ff5c5c'; ctx.fill()
}

function drawProjectiles(ctx, state, frame) {
  ctx.save()
  ctx.shadowColor = '#9dffb0'; ctx.shadowBlur = 12; ctx.fillStyle = '#d8ffe0'
  state.beams.forEach(b => { ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + 3, b.h / 2 + 1, 0, 0, Math.PI * 2); ctx.fill() })
  ctx.shadowColor = '#ffb85c'
  state.missiles.forEach(m => {
    const dir = m.vx >= 0 ? 1 : -1
    ctx.fillStyle = '#ffd8a0'; ctx.beginPath(); ctx.ellipse(m.x + m.w / 2, m.y + m.h / 2, m.w / 2 + 2, m.h / 2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = `rgba(255,${120 + (frame % 4) * 30},40,0.9)`; ctx.beginPath(); ctx.arc(m.x + m.w / 2 - dir * (m.w / 2 + 6), m.y + m.h / 2, 5, 0, Math.PI * 2); ctx.fill()
  })
  ctx.shadowColor = '#ff8a3d'; ctx.fillStyle = '#ff8a3d'
  state.enemyShots.forEach(es => { ctx.beginPath(); ctx.arc(es.x, es.y, es.w / 2 + 1, 0, Math.PI * 2); ctx.fill() })
  ctx.shadowBlur = 0
  state.bombs.forEach(bm => {
    const pulse = bm.fuse % 10 < 5
    ctx.fillStyle = pulse ? '#ffe35c' : '#8a6a1a'; ctx.strokeStyle = INK; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(bm.x + bm.w / 2, bm.y + bm.h / 2, bm.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  })
  ctx.restore()
}

function drawParticles(ctx, particles) {
  particles.forEach(pt => {
    const a = Math.max(0, pt.life / 22)
    ctx.globalAlpha = a
    ctx.fillStyle = pt.color
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 2 + a * 3, 0, Math.PI * 2); ctx.fill()
  })
  ctx.globalAlpha = 1
}

function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,16,0.92)'
  ctx.fillRect(0, 0, W, HUD_H)
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.beginPath(); ctx.moveTo(0, HUD_H); ctx.lineTo(W, HUD_H); ctx.stroke()

  const p = state.player
  ctx.font = 'bold 12px monospace'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#9dffb0'
  ctx.textAlign = 'left'
  ctx.fillText('ENERGY', 14, 20)
  const barW = 150, barX = 14, barY = 30
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.fillRect(barX, barY, barW, 12)
  const pct = Math.max(0, p.energy / p.maxEnergy)
  ctx.fillStyle = pct > 0.3 ? '#5cff8a' : '#ff5c5c'
  ctx.fillRect(barX, barY, barW * pct, 12)
  ctx.fillStyle = '#fff'
  ctx.font = '11px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(`${Math.ceil(p.energy)}/${p.maxEnergy}`, barX + barW / 2, barY + 6)

  ctx.textAlign = 'left'
  ctx.font = 'bold 12px monospace'
  ctx.fillStyle = '#ffb85c'
  const missileText = p.abilities.missiles ? `MISSILES ${p.missilesCount}/${p.maxMissiles}` : 'MISSILES —'
  ctx.fillText(missileText, 190, 20)

  const abilityIcons = [
    ['morph', '◎'], ['bombs', '✺'], ['highJump', '▲'], ['speedBooster', '»'], ['thermal', '◆'],
  ]
  let ax = 190
  ctx.font = '13px monospace'
  abilityIcons.forEach(([key, icon]) => {
    ctx.fillStyle = p.abilities[key] ? '#5cf0ff' : 'rgba(255,255,255,0.2)'
    ctx.fillText(icon, ax, 36)
    ax += 20
  })

  ctx.textAlign = 'center'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillStyle = '#fff'
  ctx.fillText(state.roomName || '', W / 2, 20)
  ctx.font = '11px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText('press M for map', W / 2, 38)

  ctx.textAlign = 'right'
  ctx.font = 'bold 12px monospace'
  ctx.fillStyle = '#fff'
  ctx.fillText(`SCORE ${state.score}`, W - 14, 24)
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0) return
  const alpha = Math.min(1, state.messageTimer / 30)
  ctx.globalAlpha = alpha
  ctx.fillStyle = 'rgba(5,8,16,0.85)'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  const pad = 20
  const w = Math.min(W - 40, ctx.measureText(state.message).width + pad * 2)
  ctx.fillRect(W / 2 - w / 2, H - 70, w, 34)
  ctx.fillStyle = '#9dffb0'
  ctx.fillText(state.message, W / 2, H - 53)
  ctx.globalAlpha = 1
}

function drawMap(ctx, state) {
  ctx.fillStyle = 'rgba(2,4,10,0.92)'
  ctx.fillRect(0, 0, W, H)
  const keys = Object.keys(WORLD)
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const k of keys) {
    const r = WORLD[k]
    minX = Math.min(minX, r.gx); maxX = Math.max(maxX, r.gx)
    minY = Math.min(minY, r.gy); maxY = Math.max(maxY, r.gy)
  }
  const cell = 70
  const gw = (maxX - minX + 1) * cell, gh = (maxY - minY + 1) * cell
  const ox = W / 2 - gw / 2, oy = H / 2 - gh / 2 + 10

  ctx.font = 'bold 18px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.fillText('MAP', W / 2, 36)
  ctx.font = '12px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText('press M to close', W / 2, 56)

  for (const k of keys) {
    const r = WORLD[k]
    if (!state.visitedRooms.has(k)) continue
    const x = ox + (r.gx - minX) * cell, y = oy + (r.gy - minY) * cell
    const isCurrent = k === state.roomKey
    ctx.fillStyle = isCurrent ? '#5cf0ff' : (r.isBoss ? '#ff5c5c' : 'rgba(157,255,176,0.55)')
    ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8)
    ctx.strokeStyle = isCurrent ? '#fff' : 'rgba(255,255,255,0.3)'
    ctx.lineWidth = isCurrent ? 2 : 1
    ctx.strokeRect(x + 4, y + 4, cell - 8, cell - 8)
    for (const dir of ['up', 'down', 'left', 'right']) {
      const nk = r.neighbors[dir]
      if (!nk || !state.visitedRooms.has(nk)) continue
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 3
      ctx.beginPath()
      if (dir === 'up') { ctx.moveTo(x + cell / 2, y + 4); ctx.lineTo(x + cell / 2, y - 4) }
      if (dir === 'down') { ctx.moveTo(x + cell / 2, y + cell - 4); ctx.lineTo(x + cell / 2, y + cell + 4) }
      if (dir === 'left') { ctx.moveTo(x + 4, y + cell / 2); ctx.lineTo(x - 4, y + cell / 2) }
      if (dir === 'right') { ctx.moveTo(x + cell - 4, y + cell / 2); ctx.lineTo(x + cell + 4, y + cell / 2) }
      ctx.stroke()
    }
    if (r.isBoss) {
      ctx.font = '16px sans-serif'
      ctx.fillStyle = '#fff'
      ctx.fillText('☠', x + cell / 2, y + cell / 2 + 6)
    }
  }
}

export function render(ctx, state) {
  ctx.resetFrame?.()
  ctx.save()
  applyShake(ctx, state)
  drawBackground(ctx, state.biome, state.frame)
  drawTiles(ctx, state.tiles, state.biome, state.frame)
  state.items.forEach(it => drawItem(ctx, it, state.frame))
  state.enemies.forEach(e => drawEnemy(ctx, e, state.frame))
  drawBoss(ctx, state.boss, state.frame)
  drawProjectiles(ctx, state, state.frame)
  drawPlayer(ctx, state.player, state.frame)
  drawParticles(ctx, state.particles)
  ctx.restore()
  vignette(ctx, W, H, 0.4)
  drawHUD(ctx, state)
  drawMessage(ctx, state)
  if (state.mapOpen) drawMap(ctx, state)
}
