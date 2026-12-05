// ── The Obvious Zelda Knockoff — rendering ────────────────────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates it.

import { W, H, HUD_H, PLAY_X0, PLAY_Y0, PLAY_W, PLAY_H, TILE, COLS, ROWS, BIOMES, ITEM_DEFS } from './constants.js'
import { WORLDS, PORTALS } from './levels.js'
import { WEAPON_DEFS } from './weapons.js'
import { shade, bevelBlock, vignette, hudPill, applyShake, rr, INK } from '../shared/knockoffKit.js'

const SLOTS = ['melee', 'item1', 'item2', 'item3']

// A glowing patch over every portal trigger in the current room — the
// only visible hint for where a cave mouth or dungeon doorway actually
// leads, since the tile underneath it looks like ordinary ground.
function drawPortals(ctx, state) {
  const pulse = 0.5 + 0.5 * Math.sin(state.frame * 0.08)
  for (const portal of PORTALS) {
    if (portal.fromWorld !== state.world || portal.fromKey !== state.roomKey) continue
    const cx = PLAY_X0 + (portal.col + 1) * TILE, cy = PLAY_Y0 + portal.row * TILE + TILE / 2
    ctx.save()
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30)
    g.addColorStop(0, `rgba(255,232,160,${0.55 + pulse * 0.3})`)
    g.addColorStop(1, 'rgba(255,232,160,0)')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

function drawBackground(ctx, biome) {
  const t = BIOMES[biome] || BIOMES.field
  ctx.fillStyle = t.ground
  ctx.fillRect(0, 0, W, H)
}

const OUTDOOR = new Set(['field', 'forest', 'shore'])
const solidAt = (tiles, r, c, ch) => r >= 0 && r < ROWS && c >= 0 && c < COLS && tiles[r][c] === ch
// cheap stable hash so decorations don't flicker
const hash = (r, c) => ((r * 73856093) ^ (c * 19349663)) >>> 0

function drawGroundCell(ctx, x, y, r, c, biome, t, frame) {
  const h = hash(r, c)
  ctx.fillStyle = (r + c) % 2 ? t.ground : t.groundAlt
  ctx.fillRect(x, y, TILE, TILE)
  if (OUTDOOR.has(biome)) {
    // grass tufts, the odd flower, little stones
    ctx.strokeStyle = shade(t.ground, -0.12); ctx.lineWidth = 2
    for (let k = 0; k < 2; k++) {
      const gx = x + 6 + ((h >> (k * 4)) % 28), gy = y + 10 + ((h >> (k * 5 + 2)) % 24)
      ctx.beginPath(); ctx.moveTo(gx - 3, gy); ctx.lineTo(gx - 1, gy - 6); ctx.moveTo(gx, gy); ctx.lineTo(gx + 1, gy - 7); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 5); ctx.stroke()
    }
    if (h % 11 === 0) {
      const fx = x + 10 + (h % 20), fy = y + 12 + ((h >> 3) % 18)
      ctx.fillStyle = ['#fff6a0', '#ff9ad0', '#ffffff', '#a0d8ff'][h % 4]
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + frame * 0.005; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 3, fy + Math.sin(a) * 3, 2.2, 0, Math.PI * 2); ctx.fill() }
      ctx.fillStyle = '#ffb000'; ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fill()
    }
    if (biome === 'shore' && h % 7 === 0) { ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.beginPath(); ctx.ellipse(x + 20, y + 24, 12, 6, 0, 0, Math.PI * 2); ctx.fill() }
  } else {
    // flagstones
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5
    ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3)
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(x + 2, y + 2, TILE - 4, 3)
    if (h % 9 === 0) { ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(x + 8, y + 10); ctx.lineTo(x + 18, y + 20); ctx.lineTo(x + 14, y + 30); ctx.stroke() }
  }
}

function drawTiles(ctx, tiles, biome, frame) {
  const t = BIOMES[biome] || BIOMES.field
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawGroundCell(ctx, PLAY_X0 + c * TILE, PLAY_Y0 + r * TILE, r, c, biome, t, frame)
  // water first (so its foam rim sits under trees/rocks)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (tiles[r][c] !== 'W') continue
    const x = PLAY_X0 + c * TILE, y = PLAY_Y0 + r * TILE
    ctx.fillStyle = '#2a7ad8'; ctx.fillRect(x, y, TILE, TILE)
    ctx.strokeStyle = 'rgba(200,240,255,0.55)'; ctx.lineWidth = 2
    for (let k = 0; k < 2; k++) {
      const wy = y + 12 + k * 16, off = Math.sin(frame * 0.05 + c + k * 2) * 5
      ctx.beginPath(); ctx.moveTo(x + 6 + off, wy); ctx.quadraticCurveTo(x + 12 + off, wy - 4, x + 18 + off, wy); ctx.stroke()
    }
    ctx.fillStyle = 'rgba(235,250,255,0.85)'
    if (!solidAt(tiles, r - 1, c, 'W')) ctx.fillRect(x, y, TILE, 4)
    if (!solidAt(tiles, r + 1, c, 'W')) ctx.fillRect(x, y + TILE - 4, TILE, 4)
    if (!solidAt(tiles, r, c - 1, 'W')) ctx.fillRect(x, y, 4, TILE)
    if (!solidAt(tiles, r, c + 1, 'W')) ctx.fillRect(x + TILE - 4, y, 4, TILE)
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = tiles[r][c]
      const x = PLAY_X0 + c * TILE, y = PLAY_Y0 + r * TILE
      if (ch === '#') {
        if (OUTDOOR.has(biome)) {
          // a chunky boulder / cliff block
          ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x + TILE / 2, y + TILE - 3, TILE / 2, 6, 0, 0, Math.PI * 2); ctx.fill()
          bevelBlock(ctx, x + 1, y + 1, TILE - 2, TILE - 3, '#8a7a6a', { r: 8, inset: 4 })
          ctx.strokeStyle = 'rgba(40,30,20,0.4)'; ctx.lineWidth = 2
          ctx.beginPath(); ctx.moveTo(x + 10, y + 12); ctx.lineTo(x + 18, y + 18); ctx.stroke()
        } else {
          // brick wall
          ctx.fillStyle = t.wall; ctx.fillRect(x, y, TILE, TILE)
          ctx.fillStyle = shade(t.wall, 0.08)
          ctx.save(); ctx.beginPath(); ctx.rect(x, y, TILE, TILE); ctx.clip()
          for (let k = 0; k < 2; k++) {
            const off = ((r * 2 + k) % 2) * 10
            for (let bx = x - 10 + off; bx < x + TILE; bx += 20) ctx.fillRect(bx + 1, y + k * 20 + 1, 18, 18)
          }
          ctx.restore()
          ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x, y, TILE, 2)
        }
      } else if (ch === 'T') {
        const sway = Math.sin(frame * 0.02 + c * 0.7) * 1.2
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + TILE / 2, y + TILE - 4, TILE * 0.42, 7, 0, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#6a4424'; ctx.strokeStyle = INK; ctx.lineWidth = 2
        rr(ctx, x + TILE / 2 - 4, y + TILE * 0.55, 8, TILE * 0.42, 2); ctx.fill(); ctx.stroke()
        const leaf = biome === 'forest' ? '#1f6a2a' : '#2a8a30'
        ctx.fillStyle = leaf
        ctx.beginPath()
        ctx.arc(x + TILE / 2 + sway, y + TILE * 0.36, TILE * 0.36, 0, Math.PI * 2)
        ctx.arc(x + TILE * 0.28 + sway, y + TILE * 0.5, TILE * 0.22, 0, Math.PI * 2)
        ctx.arc(x + TILE * 0.72 + sway, y + TILE * 0.5, TILE * 0.22, 0, Math.PI * 2)
        ctx.fill(); ctx.stroke()
        ctx.fillStyle = shade(leaf, 0.2)
        ctx.beginPath(); ctx.arc(x + TILE * 0.4 + sway, y + TILE * 0.28, TILE * 0.13, 0, Math.PI * 2); ctx.fill()
        if (hash(r, c) % 5 === 0) { ctx.fillStyle = '#ff4a4a'; ctx.beginPath(); ctx.arc(x + TILE * 0.62 + sway, y + TILE * 0.42, 3, 0, Math.PI * 2); ctx.fill() }
      } else if (ch === 'B') {
        bevelBlock(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#8a7458', { r: 4, inset: 4 })
        ctx.strokeStyle = '#3a2f24'; ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + TILE / 2, y + TILE / 2); ctx.lineTo(x + TILE - 8, y + 10)
        ctx.moveTo(x + TILE / 2, y + TILE / 2); ctx.lineTo(x + 10, y + TILE - 6)
        ctx.stroke()
      } else if (ch === 'K') {
        bevelBlock(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#6a5a8a', { r: 3, inset: 3 })
        ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2 - 3, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.fillRect(x + TILE / 2 - 2, y + TILE / 2, 4, 9); ctx.strokeRect(x + TILE / 2 - 2, y + TILE / 2, 4, 9)
      }
    }
  }
  // flickering torches in the corners of indoor rooms
  if (!OUTDOOR.has(biome)) {
    for (const [cx, cy] of [[PLAY_X0 + TILE * 1.5, PLAY_Y0 + TILE * 1.5], [PLAY_X0 + PLAY_W - TILE * 1.5, PLAY_Y0 + TILE * 1.5], [PLAY_X0 + TILE * 1.5, PLAY_Y0 + PLAY_H - TILE * 1.5], [PLAY_X0 + PLAY_W - TILE * 1.5, PLAY_Y0 + PLAY_H - TILE * 1.5]]) {
      const fl = Math.sin(frame * 0.3 + cx) * 2
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 70)
      g.addColorStop(0, 'rgba(255,190,90,0.35)'); g.addColorStop(1, 'rgba(255,190,90,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#5a4a3a'; ctx.fillRect(cx - 4, cy, 8, 10)
      ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.ellipse(cx, cy - 4, 5, 9 + fl, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffe46a'; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 2.5, 5 + fl * 0.5, 0, 0, Math.PI * 2); ctx.fill()
    }
  }
}

function defForItem(item, character) {
  if (item.type.startsWith('weapon_')) {
    const slot = item.type.replace('weapon_', '')
    return WEAPON_DEFS[character.weapons[slot]]
  }
  return ITEM_DEFS[item.type]
}

function drawItem(ctx, item, frame, character) {
  const def = defForItem(item, character)
  const bobY = Math.sin(frame * 0.08 + item.bob) * 4
  const cx = item.x + item.w / 2, cy = item.y + item.h / 2 + bobY
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, item.y + item.h + 6, 12, 4, 0, 0, Math.PI * 2); ctx.fill()
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30)
  halo.addColorStop(0, 'rgba(255,255,220,0.7)'); halo.addColorStop(1, 'rgba(255,255,220,0)')
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill()
  if (item.type === 'heart_container') {
    ctx.fillStyle = def.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.5
    drawHeartShape(ctx, cx, cy, 13); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(cx - 5, cy - 5, 3, 0, Math.PI * 2); ctx.fill()
  } else if (item.type === 'small_key') {
    ctx.fillStyle = def.color; ctx.strokeStyle = INK; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(cx, cy - 6, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillRect(cx - 2, cy - 1, 4, 14); ctx.strokeRect(cx - 2, cy - 1, 4, 14)
    ctx.fillRect(cx + 2, cy + 7, 5, 3)
  } else {
    // weapon pickups sit on a little treasure chest lid with their icon
    bevelBlock(ctx, cx - 15, cy - 13, 30, 26, def.color, { r: 6, inset: 3 })
    ctx.font = '18px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(def.icon || '✦', cx, cy + 1)
  }
  ctx.restore()
}

function drawDrop(ctx, d, frame) {
  if (d.t < 120 && Math.floor(frame / 5) % 2) return
  const cx = d.x + 9, cy = d.y + 9 + Math.sin(frame * 0.15 + d.x) * 2
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2
  if (d.kind === 'heart') { ctx.fillStyle = '#ff4d6a'; drawHeartShape(ctx, cx, cy, 8); ctx.stroke() }
  else {
    const big = d.kind === 'bigGem'
    ctx.fillStyle = big ? '#ff5cd8' : '#3ae88a'
    const s = big ? 11 : 8
    ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s * 0.6, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s * 0.6, cy); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(cx - 1.5, cy - s * 0.6, 2, s * 0.6)
  }
  ctx.restore()
}

// A pointy-capped adventurer, drawn bigger and outlined. Clothing colors
// come from the chosen character.
export function drawPlayer(ctx, p, frame, character) {
  const colors = character.colors
  ctx.save()
  const flashing = p.invincible > 0 && Math.floor(frame / 4) % 2 === 0
  ctx.globalAlpha = flashing ? 0.45 : 1
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2
  const moving = Math.abs(p.vx) + Math.abs(p.vy) > 0.1
  const step = moving ? Math.sin(frame * 0.35) : 0
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, p.y + p.h + 2, 13, 5, 0, 0, Math.PI * 2); ctx.fill()
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  const top = p.y - 8, bob = Math.abs(step) * -1.5
  // boots
  ctx.fillStyle = colors.boots
  rr(ctx, cx - 10, p.y + p.h - 7 + step * 2, 8, 8, 3); ctx.fill(); ctx.stroke()
  rr(ctx, cx + 2, p.y + p.h - 7 - step * 2, 8, 8, 3); ctx.fill(); ctx.stroke()
  // tunic
  ctx.fillStyle = colors.tunic
  ctx.beginPath(); ctx.moveTo(cx - 9, top + 18 + bob); ctx.lineTo(cx + 9, top + 18 + bob); ctx.lineTo(cx + 12, p.y + p.h - 4); ctx.lineTo(cx - 12, p.y + p.h - 4); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#8a5a2a'; ctx.fillRect(cx - 10, p.y + p.h - 12 + bob, 20, 4)
  ctx.fillStyle = colors.accent; ctx.fillRect(cx - 3, p.y + p.h - 13 + bob, 6, 6)
  // head
  ctx.fillStyle = '#f2c89a'; ctx.beginPath(); ctx.arc(cx, top + 12 + bob, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // eyes (hidden when facing up)
  if (p.facing !== 'up') {
    const ex = p.facing === 'left' ? -3 : p.facing === 'right' ? 3 : 0
    ctx.fillStyle = INK
    ctx.beginPath(); ctx.ellipse(cx - 4 + ex, top + 13 + bob, 1.6, 2.4, 0, 0, Math.PI * 2); ctx.ellipse(cx + 4 + ex, top + 13 + bob, 1.6, 2.4, 0, 0, Math.PI * 2); ctx.fill()
  }
  // floppy pointed cap
  ctx.fillStyle = colors.cap
  const tip = p.facing === 'left' ? 1 : -1
  ctx.beginPath()
  ctx.moveTo(cx - 11, top + 10 + bob)
  ctx.quadraticCurveTo(cx, top - 4 + bob, cx + 11, top + 10 + bob)
  ctx.quadraticCurveTo(cx + tip * 14, top + 4 + bob, cx + tip * 20, top + 16 + bob + Math.sin(frame * 0.2) * 1.5)
  ctx.quadraticCurveTo(cx + tip * 6, top + 6 + bob, cx - 11, top + 10 + bob)
  ctx.closePath(); ctx.fill(); ctx.stroke()

  if (p.meleeSwing > 0 && p.meleeWeaponId) {
    const def = WEAPON_DEFS[p.meleeWeaponId]
    const t = 1 - p.meleeSwing / def.active
    const sweep = (t - 0.5) * Math.PI * 0.95
    const angle = facingAngle(p.facing) + sweep
    const hilt = 6, blade = def.reach + 12
    ctx.save()
    ctx.translate(cx, cy)
    // swoosh trail
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, hilt + blade + 6, facingAngle(p.facing) - Math.PI * 0.475, angle); ctx.closePath(); ctx.fill()
    ctx.globalAlpha = 1
    ctx.rotate(angle)
    ctx.lineWidth = 1.5
    ctx.fillStyle = def.hiltColor; ctx.fillRect(0, -2.5, hilt, 5); ctx.strokeRect(0, -2.5, hilt, 5)
    ctx.fillStyle = def.guardColor; ctx.fillRect(hilt - 2, -5.5, 4, 11); ctx.strokeRect(hilt - 2, -5.5, 4, 11)
    ctx.fillStyle = def.color
    ctx.beginPath(); ctx.moveTo(hilt + 2, -3); ctx.lineTo(hilt + 2 + blade, -3); ctx.lineTo(hilt + 2 + blade + 8, 0); ctx.lineTo(hilt + 2 + blade, 3); ctx.lineTo(hilt + 2, 3); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

function facingAngle(facing) {
  if (facing === 'right') return 0
  if (facing === 'down') return Math.PI / 2
  if (facing === 'left') return Math.PI
  return -Math.PI / 2 // up
}

function drawEnemy(ctx, e, frame) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2
  ctx.save()
  if (e.hitFlash > 0) ctx.filter = 'brightness(2.5)'
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, e.y + e.h + 2, e.w / 2, 4, 0, 0, Math.PI * 2); ctx.fill()
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  if (e.type === 'blob') {
    const sq = Math.sin(frame * 0.15 + e.x) * 2
    const g = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, e.w / 2 + 2)
    g.addColorStop(0, '#9ad0ff'); g.addColorStop(1, '#3a5ad8')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.moveTo(e.x - sq / 2, e.y + e.h); ctx.quadraticCurveTo(e.x - 2, e.y + sq, cx, e.y + sq); ctx.quadraticCurveTo(e.x + e.w + 2, e.y + sq, e.x + e.w + sq / 2, e.y + e.h); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 5, cy + 1, 3.5, 0, Math.PI * 2); ctx.arc(cx + 5, cy + 1, 3.5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx - 5, cy + 2, 1.8, 0, Math.PI * 2); ctx.arc(cx + 5, cy + 2, 1.8, 0, Math.PI * 2); ctx.fill()
  } else if (e.type === 'bat') {
    const flap = Math.sin(frame * 0.5 + e.x) * 6
    ctx.fillStyle = '#6a3a8a'
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + s * 16, cy - 6 - flap); ctx.lineTo(cx + s * 12, cy + 2); ctx.lineTo(cx + s * 18, cy + 6 - flap * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke() }
    ctx.fillStyle = '#8a4aaa'; ctx.beginPath(); ctx.arc(cx, cy, e.w / 2 - 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffe46a'; ctx.beginPath(); ctx.arc(cx - 3, cy - 1, 2, 0, Math.PI * 2); ctx.arc(cx + 3, cy - 1, 2, 0, Math.PI * 2); ctx.fill()
  } else if (e.type === 'skeleton') {
    const walk = Math.sin(frame * 0.25 + e.x) * 2
    ctx.fillStyle = '#e8e2d0'
    rr(ctx, cx - 7, e.y + 14, 14, 10, 3); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#8a8270'; ctx.lineWidth = 1.5
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx - 6, e.y + 16 + k * 3); ctx.lineTo(cx + 6, e.y + 16 + k * 3); ctx.stroke() }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(cx - 4, e.y + 24); ctx.lineTo(cx - 5 + walk, e.y + e.h + 1); ctx.moveTo(cx + 4, e.y + 24); ctx.lineTo(cx + 5 - walk, e.y + e.h + 1); ctx.stroke()
    ctx.fillStyle = '#f4efe0'; ctx.beginPath(); ctx.arc(cx, e.y + 8, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx - 3.5, e.y + 8, 2.6, 0, Math.PI * 2); ctx.arc(cx + 3.5, e.y + 8, 2.6, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#ff4a4a'; ctx.beginPath(); ctx.arc(cx - 3.5, e.y + 8, 1, 0, Math.PI * 2); ctx.arc(cx + 3.5, e.y + 8, 1, 0, Math.PI * 2); ctx.fill()
    // a little bone sword
    ctx.fillStyle = '#c8c8d0'; ctx.fillRect(cx + 9, e.y + 6, 3, 16); ctx.strokeRect(cx + 9, e.y + 6, 3, 16)
  } else if (e.type === 'pebblefoot') {
    // a rock turtle that spits pebbles in the direction it faces
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[e.facing] || [-1, 0]
    ctx.fillStyle = '#d88a3a'; ctx.beginPath(); ctx.arc(cx + dir[0] * 13, cy + dir[1] * 13, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + dir[0] * 15, cy + dir[1] * 15, 1.8, 0, Math.PI * 2); ctx.fill()
    const g = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, e.w / 2)
    g.addColorStop(0, '#b89a6a'); g.addColorStop(1, '#6a5030')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, e.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = 'rgba(40,25,10,0.5)'; ctx.lineWidth = 2
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5); ctx.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12); ctx.stroke() }
  }
  ctx.restore()
  drawBurnFlicker(ctx, e.burnTicksLeft, cx, cy, e.w)
}

// A small flickering flame over anything with an active Scorch Bolt
// burn — the only visible tell that damage is still coming in after
// the bolt itself is long gone.
function drawBurnFlicker(ctx, burnTicksLeft, cx, cy, w) {
  if (!burnTicksLeft) return
  ctx.save()
  ctx.globalAlpha = 0.7
  ctx.fillStyle = '#ff7a3a'
  const top = cy - w / 2 - 6
  ctx.beginPath()
  ctx.moveTo(cx, top - 6)
  ctx.quadraticCurveTo(cx - 5, top, cx - 2, top + 6)
  ctx.quadraticCurveTo(cx + 5, top + 2, cx, top - 6)
  ctx.fill()
  ctx.restore()
}

function drawBoss(ctx, b, frame) {
  if (!b) return
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2
  ctx.save()
  if (b.flash > 0) ctx.filter = 'brightness(2.2)'
  ctx.lineWidth = 3; ctx.strokeStyle = INK
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cx, b.y + b.h + 6, b.w / 2, 10, 0, 0, Math.PI * 2); ctx.fill()
  if (b.kind === 'shadow') {
    // the Shadow King: a hooded wraith with a crown and glowing eyes
    ctx.save(); ctx.shadowColor = '#8a5aff'; ctx.shadowBlur = 24
    ctx.fillStyle = '#241a3a'
    ctx.beginPath(); ctx.moveTo(cx, b.y - 10)
    ctx.quadraticCurveTo(cx + b.w * 0.65, b.y + 10, cx + b.w / 2, b.y + b.h)
    for (let k = 0; k <= 6; k++) ctx.lineTo(cx + b.w / 2 - k * (b.w / 6), b.y + b.h - (k % 2 ? 14 : 0) + Math.sin(frame * 0.2 + k) * 3)
    ctx.quadraticCurveTo(cx - b.w * 0.65, b.y + 10, cx, b.y - 10)
    ctx.fill(); ctx.restore(); ctx.stroke()
    ctx.fillStyle = '#ffd54a'
    ctx.beginPath(); ctx.moveTo(cx - 20, b.y + 4); for (let k = 0; k <= 4; k++) ctx.lineTo(cx - 20 + k * 10, b.y + (k % 2 ? 4 : -10)); ctx.lineTo(cx + 20, b.y + 10); ctx.lineTo(cx - 20, b.y + 10); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#0a0612'; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 22, 18, 0, 0, Math.PI * 2); ctx.fill()
    ctx.save(); ctx.shadowColor = '#c86bff'; ctx.shadowBlur = 12; ctx.fillStyle = '#e0b0ff'
    ctx.beginPath(); ctx.ellipse(cx - 8, cy - 4, 4, 6, 0, 0, Math.PI * 2); ctx.ellipse(cx + 8, cy - 4, 4, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore()
  } else {
    // the Gloom Blob: a big purple jelly with a wobbly crown
    const sq = Math.sin(frame * 0.08) * 4
    const g = ctx.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, b.w / 2 + 6)
    g.addColorStop(0, '#e0a0ff'); g.addColorStop(1, '#4a0a6a')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, b.w / 2 + sq, b.h / 2 - sq, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 15, cy - 4, 11, 0, Math.PI * 2); ctx.arc(cx + 15, cy - 4, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    const px = Math.sin(frame * 0.03) * 3
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx - 15 + px, cy - 2, 5, 0, Math.PI * 2); ctx.arc(cx + 15 + px, cy - 2, 5, 0, Math.PI * 2); ctx.fill()
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy + 14, 10, 0.2, Math.PI - 0.2); ctx.stroke()
    ctx.fillStyle = '#ffd54a'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(cx - 18, b.y + 4 + sq); for (let k = 0; k <= 4; k++) ctx.lineTo(cx - 18 + k * 9, b.y + sq + (k % 2 ? 2 : -12)); ctx.lineTo(cx + 18, b.y + 10 + sq); ctx.lineTo(cx - 18, b.y + 10 + sq); ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  ctx.restore()
  drawBurnFlicker(ctx, b.burnTicksLeft, cx, cy, b.w)
  const barW = 220, bx = W / 2 - barW / 2, by = PLAY_Y0 + 10
  hudPill(ctx, bx - 8, by - 4, barW + 16, 22)
  rr(ctx, bx, by + 2, barW * Math.max(0, b.hp / b.maxHp), 10, 5); ctx.fillStyle = b.kind === 'shadow' ? '#b06bff' : '#ff5c8a'; ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = '900 11px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(b.kind === 'shadow' ? 'THE SHADOW KING' : 'THE GLOOM BLOB', W / 2, by + 26)
}

function drawProjectiles(ctx, state) {
  if (state.returning) {
    const bm = state.returning
    ctx.save()
    ctx.translate(bm.x, bm.y)
    ctx.rotate(state.frame * 0.6)
    ctx.fillStyle = bm.color
    ctx.fillRect(-8, -2, 16, 4)
    ctx.fillRect(-2, -8, 4, 16)
    ctx.restore()
  }
  state.bolts.forEach(a => { ctx.fillStyle = a.color; ctx.fillRect(a.x, a.y, a.w, a.h) })
  // Burst orbs: a glowing, flickering ball with a trailing tail toward
  // where it came from — reads as a lobbed fireball rather than a
  // straight-line bolt or a returning boomerang.
  state.orbs.forEach(o => {
    ctx.save()
    const back = Math.hypot(o.vx, o.vy) || 1
    const tx = -o.vx / back, ty = -o.vy / back
    const grad = ctx.createLinearGradient(o.x, o.y, o.x + tx * 18, o.y + ty * 18)
    grad.addColorStop(0, o.color)
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.strokeStyle = grad
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + tx * 18, o.y + ty * 18); ctx.stroke()
    ctx.shadowColor = o.color
    ctx.shadowBlur = 12
    ctx.fillStyle = o.color
    ctx.beginPath(); ctx.arc(o.x, o.y, 7, 0, Math.PI * 2); ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath(); ctx.arc(o.x, o.y, 3, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  })
  ctx.fillStyle = '#8a6a4a'
  state.enemyShots.forEach(es => { ctx.beginPath(); ctx.arc(es.x, es.y, es.w / 2, 0, Math.PI * 2); ctx.fill() })
  state.bombs.forEach(bm => {
    const pulse = bm.fuse % 10 < 5
    ctx.fillStyle = pulse ? bm.color : '#333'
    ctx.beginPath(); ctx.arc(bm.x + bm.w / 2, bm.y + bm.h / 2, bm.w / 2, 0, Math.PI * 2); ctx.fill()
  })
}

// A hazard is a lingering tick-damage area — drawn as a flickering
// translucent patch so it reads as "still dangerous to stand in"
// rather than a one-off effect. A cone (Flame Rod) is a directional
// wedge anchored to the player; a zone (Firebomb's burn patch) is a
// fixed circle on the ground where it landed.
function drawHazards(ctx, state) {
  const flicker = 0.55 + 0.35 * Math.sin(state.frame * 0.4)
  for (const hz of state.hazards) {
    ctx.save()
    ctx.globalAlpha = flicker * Math.min(1, hz.framesLeft / 10)
    ctx.fillStyle = hz.color
    if (hz.shape === 'cone' && hz.rect) {
      ctx.shadowColor = hz.color
      ctx.shadowBlur = 10
      ctx.fillRect(hz.rect.x, hz.rect.y, hz.rect.w, hz.rect.h)
    } else if (hz.shape === 'zone') {
      ctx.shadowColor = hz.color
      ctx.shadowBlur = 14
      ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
  }
}

function drawParticles(ctx, particles) {
  particles.forEach(pt => {
    ctx.globalAlpha = Math.max(0, pt.life / 20)
    ctx.fillStyle = pt.color
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4)
  })
  ctx.globalAlpha = 1
}

function drawHearts(ctx, p) {
  const total = p.maxHearts / 2
  for (let i = 0; i < total; i++) {
    const cx = 24 + i * 22, cy = 24
    const filled = p.hearts >= (i + 1) * 2
    const half = !filled && p.hearts > i * 2
    ctx.fillStyle = 'rgba(255,255,255,0.15)'
    drawHeartShape(ctx, cx, cy, 9)
    if (filled || half) {
      ctx.save()
      if (half) { ctx.beginPath(); ctx.rect(cx - 10, cy - 10, 10, 20); ctx.clip() }
      ctx.fillStyle = '#ff4d6a'
      drawHeartShape(ctx, cx, cy, 9)
      ctx.restore()
    }
  }
}
function drawHeartShape(ctx, cx, cy, r) {
  ctx.beginPath()
  ctx.moveTo(cx, cy + r * 0.8)
  ctx.bezierCurveTo(cx - r * 1.4, cy - r * 0.6, cx - r * 0.5, cy - r * 1.3, cx, cy - r * 0.4)
  ctx.bezierCurveTo(cx + r * 0.5, cy - r * 1.3, cx + r * 1.4, cy - r * 0.6, cx, cy + r * 0.8)
  ctx.fill()
}

function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,5,0.92)'
  ctx.fillRect(0, 0, W, HUD_H)
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.beginPath(); ctx.moveTo(0, HUD_H); ctx.lineTo(W, HUD_H); ctx.stroke()

  drawHearts(ctx, state.player)

  const p = state.player
  ctx.font = 'bold 11px monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  let ax = 230
  SLOTS.forEach(slot => {
    const def = WEAPON_DEFS[state.character.weapons[slot]]
    ctx.fillStyle = p.abilities[slot] ? '#ffd54a' : 'rgba(255,255,255,0.2)'
    ctx.font = '14px sans-serif'
    ctx.fillText(def.icon, ax, 28)
    ax += 24
  })
  if (p.smallKeys > 0) {
    ctx.fillStyle = '#ffd54a'
    ctx.font = 'bold 12px monospace'
    ctx.fillText(`KEYS ${p.smallKeys}`, ax + 6, 28)
  }

  ctx.textAlign = 'center'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillStyle = '#fff'
  ctx.fillText(state.roomName || '', W / 2, 18)
  ctx.font = '10px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText('press M for map', W / 2, 34)

  ctx.textAlign = 'right'
  ctx.font = '900 13px "Arial Black", sans-serif'
  ctx.fillStyle = '#5cffb0'
  ctx.fillText(`💎 ${state.score}`, W - 14, 20)
  ctx.fillStyle = '#ffd54a'
  ctx.fillText(`☀️ ${state.shards || 0}/2`, W - 14, 40)
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0) return
  const alpha = Math.min(1, state.messageTimer / 30)
  ctx.globalAlpha = alpha
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  const pad = 20
  const w = Math.min(W - 40, ctx.measureText(state.message).width + pad * 2)
  ctx.fillStyle = 'rgba(10,8,5,0.85)'
  ctx.fillRect(W / 2 - w / 2, H - 60, w, 32)
  ctx.fillStyle = '#ffd54a'
  ctx.fillText(state.message, W / 2, H - 44)
  ctx.globalAlpha = 1
}

const WORLD_LABELS = { overworld: 'OVERWORLD', cave: 'CAVE', dungeon: 'DUNGEON', temple: 'SHADOW TEMPLE' }

function drawMap(ctx, state) {
  ctx.fillStyle = 'rgba(2,4,10,0.92)'
  ctx.fillRect(0, 0, W, H)
  const world = WORLDS[state.world]
  const keys = Object.keys(world)
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const k of keys) {
    const r = world[k]
    minX = Math.min(minX, r.gx); maxX = Math.max(maxX, r.gx)
    minY = Math.min(minY, r.gy); maxY = Math.max(maxY, r.gy)
  }
  const cell = 70
  const gw = (maxX - minX + 1) * cell, gh = (maxY - minY + 1) * cell
  const ox = W / 2 - gw / 2, oy = H / 2 - gh / 2 + 10

  ctx.font = 'bold 18px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.fillText(WORLD_LABELS[state.world] || 'MAP', W / 2, 36)
  ctx.font = '12px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText('press M to close', W / 2, 56)

  for (const k of keys) {
    const r = world[k]
    const fullKey = `${state.world}:${k}`
    if (!state.visitedRooms.has(fullKey)) continue
    const x = ox + (r.gx - minX) * cell, y = oy + (r.gy - minY) * cell
    const isCurrent = k === state.roomKey
    ctx.fillStyle = isCurrent ? '#5cf0ff' : (r.isBoss ? '#ff5c5c' : 'rgba(157,255,176,0.55)')
    ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8)
    ctx.strokeStyle = isCurrent ? '#fff' : 'rgba(255,255,255,0.3)'
    ctx.lineWidth = isCurrent ? 2 : 1
    ctx.strokeRect(x + 4, y + 4, cell - 8, cell - 8)
    for (const dir of ['up', 'down', 'left', 'right']) {
      const nk = r.neighbors[dir]
      if (!nk || !state.visitedRooms.has(`${state.world}:${nk}`)) continue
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
  drawBackground(ctx, state.biome)
  drawTiles(ctx, state.tiles, state.biome, state.frame)
  drawPortals(ctx, state)
  state.items.forEach(it => drawItem(ctx, it, state.frame, state.character))
  ;(state.drops || []).forEach(d => drawDrop(ctx, d, state.frame))
  drawHazards(ctx, state)
  state.enemies.forEach(e => drawEnemy(ctx, e, state.frame))
  drawBoss(ctx, state.boss, state.frame)
  drawProjectiles(ctx, state)
  drawPlayer(ctx, state.player, state.frame, state.character)
  drawParticles(ctx, state.particles)
  ctx.restore()
  vignette(ctx, W, H, state.biome === 'field' || state.biome === 'shore' ? 0.25 : 0.5)
  drawHUD(ctx, state)
  drawMessage(ctx, state)
  if (state.mapOpen) drawMap(ctx, state)
}
