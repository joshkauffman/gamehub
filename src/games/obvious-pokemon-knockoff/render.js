// ── The Obvious Pokémon Knockoff — rendering ──────────────────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates
// it. The battle move/catch/run buttons are plain DOM, laid out by the
// React component — this file only draws the two creatures, their HP
// bars, and the message box.

import { W, H, HUD_H, PLAY_X0, PLAY_Y0, TILE, COLS, ROWS, BIOMES } from './constants.js'
import { SPECIES, xpToNext } from './creatures.js'
import { shade, bevelBlock, vignette, cloud, rr, INK } from '../shared/knockoffKit.js'
import { WORLDS, PORTALS, TRAINERS, STARTER_ORBS } from './levels.js'

function drawBackground(ctx, biome) {
  const t = BIOMES[biome] || BIOMES.route
  ctx.fillStyle = t.ground
  ctx.fillRect(0, 0, W, H)
}

const hash = (r, c) => ((r * 73856093) ^ (c * 19349663)) >>> 0
const isCh = (tiles, r, c, ch) => r >= 0 && r < ROWS && c >= 0 && c < COLS && tiles[r][c] === ch

function drawTiles(ctx, tiles, biome, frame) {
  const t = BIOMES[biome] || BIOMES.route
  const outdoor = biome === 'route' || biome === 'shore' || biome === 'town'
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = PLAY_X0 + c * TILE, y = PLAY_Y0 + r * TILE
      const h = hash(r, c)
      ctx.fillStyle = (r + c) % 2 ? t.ground : t.groundAlt
      ctx.fillRect(x, y, TILE, TILE)
      if (biome === 'town') {
        // cobbled path
        ctx.strokeStyle = 'rgba(120,90,40,0.25)'; ctx.lineWidth = 1.5
        ctx.strokeRect(x + 2 + (r % 2) * 10, y + 2, 18, 17); ctx.strokeRect(x + 2 + ((r + 1) % 2) * 10, y + 21, 18, 17)
      } else if (outdoor) {
        if (h % 5 === 0) { ctx.strokeStyle = shade(t.ground, -0.12); ctx.lineWidth = 2; const gx = x + 8 + h % 22, gy = y + 14 + (h >> 4) % 18; ctx.beginPath(); ctx.moveTo(gx - 3, gy); ctx.lineTo(gx - 1, gy - 6); ctx.moveTo(gx + 2, gy); ctx.lineTo(gx + 3, gy - 6); ctx.stroke() }
        if (h % 13 === 0) { ctx.fillStyle = ['#fff6a0', '#ff9ad0', '#ffffff'][h % 3]; ctx.beginPath(); ctx.arc(x + 12 + h % 16, y + 14 + (h >> 3) % 14, 3, 0, Math.PI * 2); ctx.fill() }
      } else if (biome === 'indoor') {
        ctx.strokeStyle = 'rgba(90,60,30,0.25)'; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.moveTo(x, y + 0.5); ctx.lineTo(x + TILE, y + 0.5); ctx.moveTo(x + (r % 2 ? 20 : 0) + 0.5, y); ctx.lineTo(x + (r % 2 ? 20 : 0) + 0.5, y + TILE); ctx.stroke()
      } else if (biome === 'cave' && h % 9 === 0) {
        ctx.fillStyle = 'rgba(160,120,255,0.25)'; ctx.beginPath(); ctx.arc(x + 20, y + 20, 3, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = tiles[r][c]
      const x = PLAY_X0 + c * TILE, y = PLAY_Y0 + r * TILE
      if (ch === '#') {
        const edge = r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1
        if ((biome === 'route' || biome === 'shore') || (edge && biome === 'town')) {
          // a hedge of round trees
          ctx.fillStyle = shade(t.wall, -0.15); ctx.fillRect(x, y, TILE, TILE)
          ctx.fillStyle = t.wall === '#2a6a5a' ? '#2a8a6a' : '#2f8a30'; ctx.strokeStyle = INK; ctx.lineWidth = 2
          ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, TILE * 0.48, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(x + TILE * 0.38, y + TILE * 0.36, TILE * 0.16, 0, Math.PI * 2); ctx.fill()
        } else if (biome === 'town') {
          // a building: roof on the top row, wall + windows below
          const roof = !isCh(tiles, r - 1, c, '#')
          if (roof) {
            ctx.fillStyle = '#d84a3a'; ctx.fillRect(x, y, TILE, TILE)
            ctx.fillStyle = '#b8382a'; for (let k = 0; k < 4; k++) ctx.fillRect(x, y + k * 10 + 8, TILE, 2)
            ctx.fillStyle = '#ff7a5a'; ctx.fillRect(x, y, TILE, 3)
          } else {
            ctx.fillStyle = '#f0e4c8'; ctx.fillRect(x, y, TILE, TILE)
            ctx.fillStyle = '#7ac8ff'; ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 2
            ctx.fillRect(x + 10, y + 10, 20, 16); ctx.strokeRect(x + 10, y + 10, 20, 16)
            ctx.beginPath(); ctx.moveTo(x + 20, y + 10); ctx.lineTo(x + 20, y + 26); ctx.stroke()
          }
          ctx.strokeStyle = INK; ctx.lineWidth = 2
          if (!isCh(tiles, r, c - 1, '#')) { ctx.beginPath(); ctx.moveTo(x + 1, y); ctx.lineTo(x + 1, y + TILE); ctx.stroke() }
          if (!isCh(tiles, r, c + 1, '#')) { ctx.beginPath(); ctx.moveTo(x + TILE - 1, y); ctx.lineTo(x + TILE - 1, y + TILE); ctx.stroke() }
          if (!isCh(tiles, r + 1, c, '#')) { ctx.beginPath(); ctx.moveTo(x, y + TILE - 1); ctx.lineTo(x + TILE, y + TILE - 1); ctx.stroke() }
          if (roof) { ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.lineTo(x + TILE, y + 1); ctx.stroke() }
        } else {
          bevelBlock(ctx, x, y, TILE, TILE, t.wall, { r: 2, inset: 4 })
          if (biome === 'cave' && hash(r, c) % 6 === 0) { ctx.fillStyle = '#b08aff'; ctx.beginPath(); ctx.moveTo(x + 14, y + 30); ctx.lineTo(x + 20, y + 12); ctx.lineTo(x + 26, y + 30); ctx.fill() }
        }
      } else if (ch === 'G') {
        ctx.fillStyle = biome === 'cave' ? '#3a3a5a' : '#2f8a2a'
        ctx.fillRect(x, y, TILE, TILE)
        const sway = Math.sin(frame * 0.06 + c * 1.3 + r) * 2.5
        for (let row = 0; row < 2; row++) {
          for (let i = 0; i < 3; i++) {
            const bx = x + 7 + i * 13 + row * 6, by = y + 20 + row * 18
            ctx.fillStyle = biome === 'cave' ? (row ? '#6a5a9a' : '#5a4a8a') : (row ? '#5ad84a' : '#3fb838')
            ctx.strokeStyle = INK; ctx.lineWidth = 1.5
            ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 3 + sway, by - 16); ctx.lineTo(bx, by - 6); ctx.lineTo(bx + 3 + sway, by - 18); ctx.lineTo(bx + 6, by); ctx.closePath(); ctx.fill(); ctx.stroke()
          }
        }
      } else if (ch === 'H') {
        const pulse = 0.5 + 0.5 * Math.sin(frame * 0.06)
        const g = ctx.createRadialGradient(x + TILE / 2, y + TILE / 2, 2, x + TILE / 2, y + TILE / 2, 30)
        g.addColorStop(0, `rgba(255,140,190,${0.5 + pulse * 0.3})`); g.addColorStop(1, 'rgba(255,140,190,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 30, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2
        rr(ctx, x + 8, y + 8, 24, 24, 6); ctx.fill(); ctx.stroke()
        ctx.fillStyle = '#ff4a7a'; ctx.fillRect(x + 17, y + 12, 6, 16); ctx.fillRect(x + 12, y + 17, 16, 6)
      }
    }
  }
}

function drawPortals(ctx, state) {
  const pulse = 0.5 + 0.5 * Math.sin(state.frame * 0.08)
  for (const portal of PORTALS) {
    if (portal.fromWorld !== state.world || portal.fromKey !== state.roomKey) continue
    const cx = PLAY_X0 + (portal.col + 1) * TILE, cy = PLAY_Y0 + portal.row * TILE + TILE / 2
    ctx.save()
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26)
    g.addColorStop(0, `rgba(255,232,160,${0.5 + pulse * 0.3})`)
    g.addColorStop(1, 'rgba(255,232,160,0)')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

// A person sprite: used for the player and for trainers.
function drawPerson(ctx, cx, footY, opts, frame) {
  const { shirt = '#d83a5a', hat = '#d83a5a', facing = 'down', moving = false, hair = '#5a3a2a' } = opts
  const step = moving ? Math.sin(frame * 0.35) : 0
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, footY, 12, 4, 0, 0, Math.PI * 2); ctx.fill()
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.fillStyle = '#2a3a6a'
  rr(ctx, cx - 8, footY - 10 + step * 1.5, 7, 10, 2); ctx.fill(); ctx.stroke()
  rr(ctx, cx + 1, footY - 10 - step * 1.5, 7, 10, 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = shirt; rr(ctx, cx - 10, footY - 24, 20, 15, 5); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#ffd8b0'; ctx.beginPath(); ctx.arc(cx, footY - 31, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  if (facing !== 'up') {
    const ex = facing === 'left' ? -3 : facing === 'right' ? 3 : 0
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx - 3.5 + ex, footY - 30, 1.5, 0, Math.PI * 2); ctx.arc(cx + 3.5 + ex, footY - 30, 1.5, 0, Math.PI * 2); ctx.fill()
  } else { ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(cx, footY - 31, 8, 0, Math.PI * 2); ctx.fill() }
  // cap with a brim that points the way you face
  ctx.fillStyle = hat
  ctx.beginPath(); ctx.arc(cx, footY - 34, 9.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
  const bx = facing === 'left' ? -10 : facing === 'right' ? 4 : -6
  if (facing !== 'up') { rr(ctx, cx + bx, footY - 36, 12, 4, 2); ctx.fill(); ctx.stroke() }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, footY - 39, 2.5, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawTrainers(ctx, state) {
  for (const t of TRAINERS) {
    if (t.world !== state.world || t.roomKey !== state.roomKey) continue
    if (state.defeatedTrainers.has(t.id)) continue
    const x = PLAY_X0 + t.col * TILE, y = PLAY_Y0 + t.row * TILE
    const cx = x + TILE / 2
    drawPerson(ctx, cx, y + TILE - 2, { shirt: t.look || '#3a5ac2', hat: shade(t.look || '#3a5ac2', -0.2), facing: 'down' }, state.frame)
    const bob = Math.sin(state.frame * 0.12) * 2
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2
    rr(ctx, cx - 9, y - 30 + bob, 18, 18, 5); ctx.fill(); ctx.stroke()
    ctx.fillStyle = t.isBoss || t.isGym ? '#e83a3a' : INK; ctx.font = '900 14px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('!', cx, y - 20 + bob)
  }
}

function drawStarterOrbs(ctx, state) {
  if (state.world !== 'lab' || state.starterChosen) return
  for (const orb of STARTER_ORBS) {
    const def = SPECIES[orb.speciesId]
    const cx = PLAY_X0 + orb.col * TILE + TILE / 2, cy = PLAY_Y0 + orb.row * TILE + TILE / 2 + Math.sin(state.frame * 0.08 + orb.col) * 4
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(cx, PLAY_Y0 + orb.row * TILE + TILE, 14, 4, 0, 0, Math.PI * 2); ctx.fill()
    drawCatchOrb(ctx, cx, cy, 14, def.color)
    ctx.restore()
    ctx.font = '900 12px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = INK
    ctx.strokeText(def.name, cx, cy + 30); ctx.fillStyle = '#fff'; ctx.fillText(def.name, cx, cy + 30)
  }
}

// A catch orb: two-tone ball with a button in the middle.
function drawCatchOrb(ctx, cx, cy, r, top = '#e83a3a') {
  ctx.save(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = top; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.closePath(); ctx.fill()
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(cx - r * 0.4, cy - r * 0.5, r * 0.18, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawPlayer(ctx, p, frame) {
  drawPerson(ctx, p.x + p.w / 2, p.y + p.h + 2, { shirt: '#e8503a', hat: '#e83a3a', facing: p.facing, moving: p.vx !== 0 || p.vy !== 0 }, frame)
}

const WORLD_LABELS = { overworld: 'OVERWORLD', lab: 'LAB', gym: 'GYM', cave: 'DUSK CAVE' }
void bevelBlock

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
    ctx.fillStyle = isCurrent ? '#5cf0ff' : 'rgba(157,255,176,0.55)'
    ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8)
    ctx.strokeStyle = isCurrent ? '#fff' : 'rgba(255,255,255,0.3)'
    ctx.lineWidth = isCurrent ? 2 : 1
    ctx.strokeRect(x + 4, y + 4, cell - 8, cell - 8)
  }
}

function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,5,0.92)'
  ctx.fillRect(0, 0, W, HUD_H)
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.beginPath(); ctx.moveTo(0, HUD_H); ctx.lineTo(W, HUD_H); ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 12px monospace'
  ctx.fillStyle = '#ffd54a'
  ctx.fillText(`PARTY ${state.party.length}/3${state.badge ? '   🏅' : ''}`, 16, 18)
  state.party.forEach((c, i) => {
    const x = 16 + i * 120
    ctx.font = '700 11px sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'
    ctx.fillText(`${SPECIES[c.speciesId].name.split(' ')[0]} L${c.level || 5}`, x, 34)
    rr(ctx, x, 42, 100, 5, 2.5); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill()
    const pct = Math.max(0, c.hp / c.maxHp)
    if (pct > 0) { rr(ctx, x, 42, 100 * pct, 5, 2.5); ctx.fillStyle = pct > 0.5 ? '#3ad86a' : pct > 0.2 ? '#ffc83a' : '#ff4a4a'; ctx.fill() }
  })

  ctx.textAlign = 'center'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillStyle = '#fff'
  ctx.fillText(state.roomName || '', W / 2, 18)
  ctx.font = '10px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText('press M for map', W / 2, 34)

  ctx.textAlign = 'right'
  ctx.font = 'bold 12px monospace'
  ctx.fillStyle = '#fff'
  ctx.fillText(`SCORE ${state.score}`, W - 14, 24)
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

// ── Battle scene ────────────────────────────────────────────────────

const TYPE_COLOR = { ember: '#ff6a3d', aqua: '#3dafff', leaf: '#5cd85c', normal: '#c8c0b0' }

// Original creature art built from the species' shape, color and type:
// a body, big eyes, feet, and a type feature (flame tail, fin, leaf
// sprout). Evolved forms (no evolvesTo, catchRate 0) get horns.
function drawCreature(ctx, cx, cy, def, size, frame, facing = 1, opts = {}) {
  const bob = Math.sin(frame * 0.07) * 3
  ctx.save()
  ctx.translate(cx, cy + bob)
  ctx.scale(facing, 1)
  if (opts.flash) ctx.filter = 'brightness(3)'
  ctx.globalAlpha = opts.alpha ?? 1
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  const dark = shade(def.color, -0.25), light = shade(def.color, 0.25)
  const grown = !def.evolvesTo && def.catchRate === 0
  // type feature behind the body
  if (def.type === 'ember') {
    const fl = Math.sin(frame * 0.3) * 4
    ctx.fillStyle = '#ffb03a'
    ctx.beginPath(); ctx.moveTo(-size * 0.7, size * 0.2); ctx.quadraticCurveTo(-size * 1.5, -size * 0.2, -size * 1.2 + fl, -size * 1.0); ctx.quadraticCurveTo(-size * 1.0, -size * 0.3, -size * 0.6, -size * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffe46a'; ctx.beginPath(); ctx.arc(-size * 1.1 + fl * 0.5, -size * 0.55, size * 0.15, 0, Math.PI * 2); ctx.fill()
  } else if (def.type === 'aqua') {
    ctx.fillStyle = light
    ctx.beginPath(); ctx.moveTo(-size * 0.2, -size * 0.8); ctx.quadraticCurveTo(-size * 0.1, -size * 1.5, size * 0.5, -size * 1.3); ctx.quadraticCurveTo(size * 0.2, -size * 1.0, size * 0.25, -size * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-size * 0.8, size * 0.3); ctx.quadraticCurveTo(-size * 1.5, size * 0.1, -size * 1.4, -size * 0.4); ctx.quadraticCurveTo(-size * 1.1, size * 0.0, -size * 0.7, -size * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (def.type === 'leaf') {
    ctx.strokeStyle = '#2a6a1a'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(0, -size * 0.8); ctx.lineTo(0, -size * 1.15); ctx.stroke()
    ctx.strokeStyle = INK; ctx.lineWidth = 3
    for (const s of [-1, 1]) { ctx.fillStyle = '#7ae85a'; ctx.beginPath(); ctx.ellipse(s * size * 0.3, -size * 1.2, size * 0.32, size * 0.15, s * -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  }
  // wings
  if (def.shape === 'wing') {
    const flap = Math.sin(frame * 0.25) * 0.3
    ctx.fillStyle = light
    for (const s of [-1, 1]) {
      ctx.save(); ctx.rotate(s * (0.3 + flap))
      ctx.beginPath(); ctx.ellipse(s * size * 1.0, -size * 0.3, size * 0.7, size * 0.38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.restore()
    }
  }
  // feet
  ctx.fillStyle = dark
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * size * 0.45, size * 0.85, size * 0.28, size * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  // body
  const g = ctx.createRadialGradient(-size * 0.3, -size * 0.4, size * 0.1, 0, 0, size * 1.1)
  g.addColorStop(0, light); g.addColorStop(1, def.color)
  ctx.fillStyle = g
  ctx.beginPath()
  if (def.shape === 'square') { rr(ctx, -size, -size * 0.8, size * 2, size * 1.65, size * 0.4) }
  else { ctx.ellipse(0, 0, size, size * 0.9, 0, 0, Math.PI * 2) }
  ctx.fill(); ctx.stroke()
  // belly
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(size * 0.05, size * 0.35, size * 0.5, size * 0.38, 0, 0, Math.PI * 2); ctx.fill()
  // horns on grown-up forms
  if (grown) {
    ctx.fillStyle = '#fff4d0'
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * size * 0.25, -size * 0.75); ctx.lineTo(s * size * 0.45, -size * 1.25); ctx.lineTo(s * size * 0.6, -size * 0.65); ctx.closePath(); ctx.fill(); ctx.stroke() }
  }
  // eyes (look toward the facing direction)
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(size * 0.25 + s * size * 0.3, -size * 0.2, size * 0.2, size * 0.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(size * 0.32 + s * size * 0.3, -size * 0.17, size * 0.1, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(size * 0.29 + s * size * 0.3, -size * 0.22, size * 0.04, 0, Math.PI * 2); ctx.fill()
  }
  // mouth + cheeks
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(size * 0.3, size * 0.12, size * 0.12, 0.2, Math.PI - 0.2); ctx.stroke()
  ctx.fillStyle = 'rgba(255,120,140,0.5)'; ctx.beginPath(); ctx.arc(size * 0.75, size * 0.05, size * 0.1, 0, Math.PI * 2); ctx.arc(-size * 0.15, size * 0.05, size * 0.1, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawHpBox(ctx, x, y, w, name, level, hp, maxHp, type, xpFrac) {
  rr(ctx, x, y, w, xpFrac != null ? 62 : 52, 12); ctx.fillStyle = 'rgba(255,252,240,0.96)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
  ctx.font = '900 15px "Arial Black", sans-serif'; ctx.fillStyle = INK
  ctx.fillText(name, x + 12, y + 22)
  ctx.textAlign = 'right'; ctx.font = '900 13px "Arial Black", sans-serif'
  ctx.fillText(`Lv ${level || 5}`, x + w - 12, y + 22)
  rr(ctx, x + w - 92, y + 6, 0, 0, 0)
  // type chip
  ctx.textAlign = 'left'
  ctx.fillStyle = TYPE_COLOR[type] || '#aaa'; rr(ctx, x + 12, y + 30, 44, 14, 7); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = '900 9px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(type.toUpperCase(), x + 34, y + 41)
  const pct = Math.max(0, hp / maxHp)
  const bx = x + 64, bw = w - 76
  rr(ctx, bx, y + 31, bw, 12, 6); ctx.fillStyle = '#3a3440'; ctx.fill()
  if (pct > 0) { rr(ctx, bx + 2, y + 33, (bw - 4) * pct, 8, 4); ctx.fillStyle = pct > 0.5 ? '#3ad86a' : pct > 0.2 ? '#ffc83a' : '#ff4a4a'; ctx.fill() }
  ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = '700 10px sans-serif'
  if (xpFrac != null) {
    ctx.fillText(`${Math.ceil(hp)}/${maxHp}`, x + w - 12, y + 56)
    rr(ctx, x + 12, y + 50, w - 90, 5, 2.5); ctx.fillStyle = '#d8d0c0'; ctx.fill()
    rr(ctx, x + 12, y + 50, (w - 90) * Math.min(1, xpFrac), 5, 2.5); ctx.fillStyle = '#3a8aff'; ctx.fill()
  }
}

// HP bars ease toward the value in the current battle line's snapshot.
const shown = new WeakMap()
function eased(b, key, target) {
  let m = shown.get(b); if (!m) { m = {}; shown.set(b, m) }
  if (m[key] == null || Math.abs(m[key] - target) > 999) m[key] = target
  m[key] += (target - m[key]) * 0.12
  if (Math.abs(target - m[key]) < 0.05) m[key] = target
  return m[key]
}

export function drawBattle(ctx, state) {
  const b = state.battle
  if (!b) return
  const frame = state.frame
  const biome = state.biome || 'route'
  const sky = { cave: ['#2a2240', '#4a3a6a'], indoor: ['#f0d8b0', '#d8b878'], shore: ['#8ad8ff', '#d8f4ff'], town: ['#8ac8ff', '#e0f0ff'] }[biome] || ['#8ac8ff', '#e0f4ff']
  const g = ctx.createLinearGradient(0, HUD_H, 0, H)
  g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, HUD_H, W, H - HUD_H)
  if (biome !== 'cave' && biome !== 'indoor') {
    cloud(ctx, ((frame * 0.2) % (W + 200)) - 100, 110, 1)
    cloud(ctx, ((frame * 0.12 + 500) % (W + 200)) - 100, 160, 0.7)
    ctx.fillStyle = 'rgba(90,170,80,0.5)'; ctx.beginPath(); ctx.moveTo(0, 330); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 320 + Math.sin(x * 0.01) * 18); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill()
  }
  // grass platforms
  const plat = (cx, cy, rx) => {
    ctx.fillStyle = biome === 'cave' ? '#5a4a7a' : '#7acb5a'; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, rx * 0.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(cx, cy - 4, rx * 0.75, rx * 0.14, 0, 0, Math.PI * 2); ctx.fill()
  }
  plat(W * 0.72, 250, 130); plat(W * 0.27, 400, 150)

  const line = b.log[0]
  const snap = line && typeof line === 'object' ? line : null
  const fx = snap?.fx
  const t = 1 - Math.max(0, b.pendingTimer) / 50 // 0 → 1 across this line
  const lunge = Math.sin(Math.min(1, t * 2.5) * Math.PI) * 40

  // enemy
  const eSpecies = snap ? snap.eSpecies : b.enemy.speciesId
  const enemyDef = SPECIES[eSpecies]
  let ex = W * 0.72, ey = 200, eAlpha = 1, eFlash = false
  if (fx === 'pAtk') eFlash = t > 0.3 && t < 0.7 && Math.floor(frame / 3) % 2 === 0
  if (fx === 'eAtk') { ex -= lunge; ey += lunge * 0.4 }
  if (fx === 'eFaint') { ey += t * 60; eAlpha = 1 - t }
  if (fx === 'eIn') eAlpha = Math.min(1, t * 3)
  const caught = fx === 'caught' || (b.outcome === 'caught' && !snap)
  if (!caught && fx !== 'throw') drawCreature(ctx, ex, ey, enemyDef, 46, frame, -1, { alpha: eAlpha, flash: eFlash })
  if (fx === 'throw' || fx === 'caught' || fx === 'broke') {
    const k = fx === 'throw' ? Math.min(1, t * 1.6) : 1
    const ox = W * 0.3 + (W * 0.72 - W * 0.3) * k, oy = 360 - Math.sin(k * Math.PI) * 220 + (200 - 360) * k
    const wob = fx === 'throw' && k >= 1 ? Math.sin(frame * 0.6) * 0.3 : 0
    ctx.save(); ctx.translate(ox, oy + 20); ctx.rotate(wob + (k < 1 ? k * 12 : 0)); drawCatchOrb(ctx, 0, 0, 16); ctx.restore()
    if (fx === 'caught') for (let k2 = 0; k2 < 3; k2++) { ctx.fillStyle = '#ffe46a'; ctx.beginPath(); ctx.arc(ox + Math.cos(frame * 0.1 + k2 * 2) * 34, oy + 10 + Math.sin(frame * 0.1 + k2 * 2) * 20, 4, 0, Math.PI * 2); ctx.fill() }
  }
  const ehp = eased(b, 'e' + eSpecies, snap ? snap.ehp : b.enemy.hp)
  const emax = snap ? snap.emax : b.enemy.maxHp
  drawHpBox(ctx, 40, HUD_H + 24, 320, (b.kind === 'trainer' ? '' : '') + enemyDef.name, snap ? snap.elevel : b.enemy.level, ehp, emax, enemyDef.type, null)
  if (b.kind === 'trainer') {
    const left = (b.enemyQueue ? b.enemyQueue.length : 0) + (b.enemy.hp > 0 ? 1 : 0)
    for (let i = 0; i < (b.teamSize || 1); i++) drawCatchOrb(ctx, 60 + i * 22, HUD_H + 100, 8, i < left ? '#e83a3a' : '#888')
  }

  // player
  const pi = snap ? snap.pi : b.activeIndex
  const pc = state.party[pi]
  if (pc) {
    const pSpecies = snap ? snap.pSpecies : pc.speciesId
    const playerDef = SPECIES[pSpecies]
    let px = W * 0.27, py = 350, pAlpha = 1, pFlash = false
    if (fx === 'pAtk') { px += lunge; py -= lunge * 0.4 }
    if (fx === 'eAtk') pFlash = t > 0.3 && t < 0.7 && Math.floor(frame / 3) % 2 === 0
    if (fx === 'pFaint') { py += t * 60; pAlpha = 1 - t }
    if (fx === 'pIn') pAlpha = Math.min(1, t * 3)
    if (fx === 'evolve' || fx === 'levelup') {
      const glow = ctx.createRadialGradient(px, py, 10, px, py, 120)
      glow.addColorStop(0, fx === 'evolve' ? 'rgba(255,255,255,0.9)' : 'rgba(120,200,255,0.6)'); glow.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, 120, 0, Math.PI * 2); ctx.fill()
      pFlash = fx === 'evolve' && Math.floor(frame / 6) % 2 === 0
    }
    drawCreature(ctx, px, py, playerDef, 58, frame, 1, { alpha: pAlpha, flash: pFlash })
    const php = eased(b, 'p' + pi + pSpecies, snap ? snap.php : pc.hp)
    drawHpBox(ctx, W - 380, 300, 340, playerDef.name, snap ? snap.plevel : pc.level, php, snap ? snap.pmax : pc.maxHp, playerDef.type, (pc.xp || 0) / xpToNext(pc.level || 5))
  }

  // message box
  const boxY = H - 104
  rr(ctx, 20, boxY, W - 40, 88, 16); ctx.fillStyle = 'rgba(255,252,240,0.97)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke()
  rr(ctx, 28, boxY + 8, W - 56, 72, 10); ctx.strokeStyle = '#e8503a'; ctx.lineWidth = 2; ctx.stroke()
  const text = snap ? snap.text : (typeof line === 'string' ? line : b.phase === 'choose' ? `What will ${pc ? SPECIES[pc.speciesId].name : 'you'} do?` : '')
  if (text) {
    ctx.fillStyle = INK; ctx.font = '700 20px "Fredoka", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.fillText(text, 48, boxY + 44)
  }
}

export function render(ctx, state) {
  ctx.resetFrame?.()
  if (state.mode === 'battle') {
    drawBattle(ctx, state)
  } else {
    drawBackground(ctx, state.biome)
    drawTiles(ctx, state.tiles, state.biome, state.frame)
    drawPortals(ctx, state)
    drawStarterOrbs(ctx, state)
    drawTrainers(ctx, state)
    drawPlayer(ctx, state.player, state.frame)
    vignette(ctx, W, H, state.biome === 'cave' ? 0.55 : 0.25)
  }
  drawHUD(ctx, state)
  if (state.mode !== 'battle') drawMessage(ctx, state)
  if (state.mapOpen) drawMap(ctx, state)
}
