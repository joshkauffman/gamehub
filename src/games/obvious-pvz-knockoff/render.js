// ── The Obvious Plants vs. Zombies Knockoff — rendering ───────────────
// Pure canvas drawing. Reads state produced by engine.js; never mutates it.

import { W, H, SHOP_H, GRID_X0, GRID_Y0, ROWS, COLS, CELL_W, CELL_H } from './constants.js'
import { PLANTS } from './plantData.js'
import { ZOMBIES } from './zombieData.js'
import { shade, vignette, stars, applyShake, rr, INK } from '../shared/knockoffKit.js'

const THEMES = {
  day: { sky: ['#7ac8ff', '#c8ecff'], grassA: '#5cb83a', grassB: '#4ea832', dark: null },
  dusk: { sky: ['#ff8a5a', '#ffd08a'], grassA: '#4ea838', grassB: '#43962e', dark: 'rgba(80,30,60,0.18)' },
  night: { sky: ['#0a1030', '#2a2a5a'], grassA: '#2f7a4a', grassB: '#286a40', dark: 'rgba(10,10,50,0.35)' },
  blood: { sky: ['#2a0a1a', '#6a1a2a'], grassA: '#3a6a3a', grassB: '#325c32', dark: 'rgba(80,0,20,0.28)' },
}

function drawYard(ctx, theme, frame) {
  const t = THEMES[theme] || THEMES.day
  const g = ctx.createLinearGradient(0, 0, 0, SHOP_H + 20)
  g.addColorStop(0, t.sky[0]); g.addColorStop(1, t.sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SHOP_H + 20)
  if (theme === 'night' || theme === 'blood') stars(ctx, W, SHOP_H, frame, 40)
  // fence along the back of the yard
  ctx.fillStyle = theme === 'day' ? '#f4ead8' : '#b8aa98'; ctx.strokeStyle = INK; ctx.lineWidth = 2
  for (let x = 40; x < W; x += 26) {
    ctx.beginPath(); ctx.moveTo(x, SHOP_H + 10); ctx.lineTo(x, SHOP_H - 26); ctx.lineTo(x + 10, SHOP_H - 34); ctx.lineTo(x + 20, SHOP_H - 26); ctx.lineTo(x + 20, SHOP_H + 10); ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  ctx.fillRect(30, SHOP_H - 16, W, 6); ctx.strokeRect(30, SHOP_H - 16, W, 6)
  // lawn
  ctx.fillStyle = shade(t.grassB, -0.15); ctx.fillRect(0, GRID_Y0 - 10, W, H - GRID_Y0 + 10)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = GRID_X0 + c * CELL_W, y = GRID_Y0 + r * CELL_H
      ctx.fillStyle = (r + c) % 2 === 0 ? t.grassA : t.grassB
      ctx.fillRect(x, y, CELL_W, CELL_H)
      // mowing stripes + tufts
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x, y, CELL_W, CELL_H / 2)
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2
      const h = (r * 7 + c * 13) % 5
      ctx.beginPath(); ctx.moveTo(x + 20 + h * 9, y + 60); ctx.lineTo(x + 22 + h * 9, y + 52); ctx.moveTo(x + 26 + h * 9, y + 60); ctx.lineTo(x + 27 + h * 9, y + 50); ctx.stroke()
    }
  }
  // the house's porch on the left
  ctx.fillStyle = '#c87a4a'; ctx.fillRect(0, SHOP_H - 40, GRID_X0 - 8, H)
  ctx.fillStyle = '#a85a3a'; for (let y = SHOP_H - 30; y < H; y += 16) ctx.fillRect(0, y, GRID_X0 - 8, 3)
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(GRID_X0 - 8, SHOP_H - 40); ctx.lineTo(GRID_X0 - 8, H); ctx.stroke()
  // a street on the far right where zombies come from
  ctx.fillStyle = '#5a5a6a'; ctx.fillRect(GRID_X0 + COLS * CELL_W + 6, GRID_Y0 - 10, W, H)
  ctx.fillStyle = '#e8d84a'; for (let y = GRID_Y0; y < H; y += 40) ctx.fillRect(W - 16, y, 4, 22)
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(GRID_X0 + 0.5, GRID_Y0 + 0.5, COLS * CELL_W - 1, ROWS * CELL_H - 1)
}

function drawHoverHighlight(ctx, hover, selected, state) {
  if (!hover) return
  const x = GRID_X0 + hover.col * CELL_W, y = GRID_Y0 + hover.row * CELL_H
  const occupied = !!state.grid[hover.row][hover.col]
  const bad = selected === 'shovel' ? !occupied : occupied
  ctx.fillStyle = bad ? 'rgba(255,60,60,0.25)' : 'rgba(255,255,255,0.28)'
  ctx.fillRect(x, y, CELL_W, CELL_H)
  if (!bad && selected && selected !== 'shovel') {
    ctx.globalAlpha = 0.5
    drawPlant(ctx, { type: selected, x: x + CELL_W / 2, y: y + CELL_H / 2, hp: 1, maxHp: 1, armTimer: 0, fuse: 99 }, 0)
    ctx.globalAlpha = 1
  }
}

function drawMower(ctx, mower, row) {
  if (mower.state === 'used') return
  const y = GRID_Y0 + row * CELL_H + CELL_H / 2
  ctx.save(); ctx.translate(mower.x, y)
  ctx.lineWidth = 2; ctx.strokeStyle = INK
  ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-26, -28); ctx.stroke()
  rr(ctx, -18, -10, 34, 18, 5); ctx.fillStyle = '#e83a3a'; ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#ffd23a'; ctx.fillRect(-6, -14, 12, 5)
  ctx.fillStyle = '#3a3a4a'
  for (const wx of [-10, 10]) { ctx.beginPath(); ctx.arc(wx, 10, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  ctx.restore()
}

function eyes(ctx, x, y, r = 3.5, look = 1) {
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 6, y, r + 1.5, 0, Math.PI * 2); ctx.arc(x + 6, y, r + 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x - 6 + look, y, r * 0.6, 0, Math.PI * 2); ctx.arc(x + 6 + look, y, r * 0.6, 0, Math.PI * 2); ctx.fill()
}

function drawPlant(ctx, p, frame) {
  const def = PLANTS[p.type]
  const sway = Math.sin(frame * 0.05 + p.x * 0.05) * 0.06
  const chomped = p.chompedT > 0
  ctx.save()
  ctx.translate(p.x, p.y + 18)
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 14, 24, 7, 0, 0, Math.PI * 2); ctx.fill()
  if (chomped) ctx.translate(Math.sin(frame) * 1.5, 0)
  ctx.rotate(sway)
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  const stem = () => {
    ctx.strokeStyle = '#2a7a2a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(-4, -4, 0, -18); ctx.stroke()
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK
    ctx.fillStyle = '#4ac83a'
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 12, 8, 12, 5, s * -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  }
  if (p.type === 'shooter' || p.type === 'twin' || p.type === 'frost') {
    stem()
    const recoil = p.fireCooldown > (def.fireRate - 8) ? -4 : 0
    const heads = p.type === 'twin' ? [[-6, -34], [8, -22]] : [[0, -28]]
    for (const [hx, hy] of heads) {
      ctx.fillStyle = def.color
      ctx.beginPath(); ctx.arc(hx + recoil, hy, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      rr(ctx, hx + 10 + recoil, hy - 8, 14, 16, 5); ctx.fill(); ctx.stroke()
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(hx + 24 + recoil, hy, 3, 5, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + 3 + recoil, hy - 5, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx + 4.5 + recoil, hy - 5, 2.2, 0, Math.PI * 2); ctx.fill()
      if (p.type === 'frost') { ctx.fillStyle = '#e0f8ff'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(hx - 12 + k * 7, hy - 12); ctx.lineTo(hx - 9 + k * 7, hy - 22); ctx.lineTo(hx - 6 + k * 7, hy - 12); ctx.fill() } }
      else { ctx.fillStyle = shade(def.color, 0.25); ctx.beginPath(); ctx.ellipse(hx - 14 + recoil, hy - 8, 6, 3, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    }
  } else if (p.type === 'sun') {
    stem()
    const spin = frame * 0.01
    ctx.fillStyle = '#ffd93d'
    for (let k = 0; k < 12; k++) {
      const a = spin + k / 12 * Math.PI * 2
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 18, -28 + Math.sin(a) * 18, 9, 5, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    }
    const glow = p.sunCooldown < 60
    ctx.fillStyle = glow ? '#ffb84a' : '#c87a2a'; ctx.beginPath(); ctx.arc(0, -28, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    eyes(ctx, 0, -31, 2.2, 0)
    ctx.beginPath(); ctx.arc(0, -25, 5, 0.2, Math.PI - 0.2); ctx.stroke()
  } else if (p.type === 'wall') {
    const hurt = 1 - p.hp / p.maxHp
    ctx.fillStyle = '#c8945a'
    ctx.beginPath(); ctx.ellipse(0, -14, 26, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(120,70,30,0.35)'; for (const [dx, dy] of [[-12, -30], [10, -2], [-8, 4]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill() }
    eyes(ctx, 0, -20, 3, -1)
    ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.stroke()
    if (hurt > 0.33) { ctx.strokeStyle = '#5a3418'; ctx.beginPath(); ctx.moveTo(10, -40); ctx.lineTo(4, -28); ctx.lineTo(12, -22); ctx.stroke() }
    if (hurt > 0.66) { ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-6, 6); ctx.lineTo(-12, 14); ctx.stroke() }
  } else if (p.type === 'mine') {
    const armed = p.armTimer <= 0
    ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(0, 8, 22, 7, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#c88a4a'; ctx.beginPath(); ctx.ellipse(0, armed ? -4 : 4, 16, 12, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    if (armed) {
      ctx.fillStyle = frame % 30 < 15 ? '#ff3a3a' : '#8a1a1a'; ctx.beginPath(); ctx.arc(0, -16, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -6); ctx.stroke()
      eyes(ctx, 0, -6, 2, 1)
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3
      ctx.beginPath(); ctx.arc(0, -4, 20, -Math.PI / 2, -Math.PI / 2 + (1 - p.armTimer / def.armFrames) * Math.PI * 2); ctx.stroke()
    }
  } else if (p.type === 'chomper') {
    stem()
    const chewing = p.chew > 0
    const open = p.biteT > 0 ? 0.1 : chewing ? 0.15 + Math.abs(Math.sin(frame * 0.15)) * 0.15 : 0.55 + Math.sin(frame * 0.08) * 0.1
    ctx.fillStyle = def.color
    ctx.save(); ctx.translate(4, -32)
    const m = open * 0.9 // mouth half-angle, opening to the right toward the zombies
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 22, m, Math.PI * 2 - m); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#5a0a3a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 18, -m, m); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#fff'
    for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) {
      const r1 = 8 + k * 5
      ctx.beginPath(); ctx.moveTo(Math.cos(m) * r1, sgn * Math.sin(m) * r1); ctx.lineTo(Math.cos(m) * (r1 + 2.5) - sgn * Math.sin(m) * 0, sgn * (Math.sin(m) * (r1 + 2.5) - 5)); ctx.lineTo(Math.cos(m) * (r1 + 5), sgn * Math.sin(m) * (r1 + 5)); ctx.fill()
    }
    ctx.fillStyle = '#ff9ad0'; for (const [dx, dy] of [[-10, -12], [-12, 8], [-2, -16]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-2, -10, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-1, -10, 2, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
    if (chewing) { ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('nom', 0, -60 - (frame % 30) * 0.3) }
  } else if (p.type === 'cherry') {
    const fuse = Math.max(0, p.fuse || 0)
    const swell = 1 + (1 - fuse / (def.fuse || 40)) * 0.35
    ctx.strokeStyle = '#2a7a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-12, -20); ctx.quadraticCurveTo(0, -48, 2, -50); ctx.quadraticCurveTo(4, -48, 14, -16); ctx.stroke()
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK
    for (const s of [-1, 1]) {
      ctx.fillStyle = fuse % 8 < 4 ? '#e83a3a' : '#ff6a5a'
      ctx.beginPath(); ctx.arc(s * 13, -10, 14 * swell, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(s * 13 - 5, -15, 3.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(s * 13 - 8, -14); ctx.lineTo(s * 13 - 2, -11); ctx.moveTo(s * 13 + 8, -14); ctx.lineTo(s * 13 + 2, -11); ctx.stroke()
    }
  } else if (p.type === 'spike') {
    const poke = p.pokeT > 0 ? 6 : 0
    ctx.fillStyle = '#6a5a4a'; ctx.beginPath(); ctx.ellipse(0, 8, 36, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#e8e0d0'
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * 10 - 4, 6); ctx.lineTo(k * 10, -6 - poke - (k % 2 ? 0 : 3)); ctx.lineTo(k * 10 + 4, 6); ctx.closePath(); ctx.fill(); ctx.stroke() }
  }
  ctx.restore()
  // a little health bar once a plant's been bitten
  if (p.hp < p.maxHp && p.maxHp < 900) {
    rr(ctx, p.x - 20, p.y + 38, 40, 5, 2.5); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill()
    rr(ctx, p.x - 20, p.y + 38, 40 * Math.max(0, p.hp / p.maxHp), 5, 2.5); ctx.fillStyle = '#7adf3f'; ctx.fill()
  }
}

// Zombies: greenish, rumpled suit, outstretched arms, a wobbly shuffle.
function drawZombie(ctx, z, frame) {
  const def = ZOMBIES[z.type]
  const giant = !!def.giant
  const S = giant ? 1.7 : 1
  const walk = Math.sin((z.walkT || 0) * 0.35)
  let jumpY = 0
  if (z.jumpT > 0) jumpY = -Math.sin((1 - z.jumpT / 36) * Math.PI) * 70
  ctx.save()
  ctx.translate(z.x, z.y + 30)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 4, 22 * S, 6, 0, 0, Math.PI * 2); ctx.fill()
  ctx.translate(0, jumpY)
  ctx.scale(S, S)
  if (z.hitFlash > 0) ctx.filter = 'brightness(1.8)'
  const slowed = z.slowTimer > 0
  const skin = slowed ? '#9ad8e8' : (def.headColor === '#d8a890' ? '#b8c890' : '#a8c08a')
  const suit = slowed ? '#6a9ab8' : def.color
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  // vaulting pole
  if (def.vaults && !z.vaulted) { ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, -20); ctx.lineTo(24, -54); ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK }
  // legs
  ctx.fillStyle = '#4a4a5a'
  rr(ctx, -9 + walk * 4, -26, 8, 26, 3); ctx.fill(); ctx.stroke()
  rr(ctx, 1 - walk * 4, -26, 8, 26, 3); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#3a2a1a'; rr(ctx, -12 + walk * 4, -4, 12, 6, 2); ctx.fill(); rr(ctx, -2 - walk * 4, -4, 12, 6, 2); ctx.fill()
  // body
  ctx.fillStyle = suit; rr(ctx, -14, -60, 28, 38, 6); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-4, -60); ctx.lineTo(0, -48); ctx.lineTo(4, -60); ctx.fill()
  ctx.fillStyle = '#c83a3a'; ctx.beginPath(); ctx.moveTo(-2, -56); ctx.lineTo(2, -56); ctx.lineTo(1, -42); ctx.lineTo(-1, -42); ctx.fill()
  // arms reaching forward (to the left)
  const reach = z.eating ? Math.sin(frame * 0.3) * 6 : Math.sin(frame * 0.05 + z.x) * 2
  ctx.fillStyle = suit
  rr(ctx, -34 + reach, -56, 26, 9, 4); ctx.fill(); ctx.stroke()
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(-36 + reach, -51.5, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // flag
  if (def.flag) {
    ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, -40); ctx.lineTo(10, -100); ctx.stroke()
    ctx.fillStyle = '#c83a3a'; ctx.strokeStyle = INK; ctx.lineWidth = 2
    const wave = Math.sin(frame * 0.2) * 4
    ctx.beginPath(); ctx.moveTo(10, -100); ctx.quadraticCurveTo(24, -96 + wave, 38, -100); ctx.lineTo(38, -80); ctx.quadraticCurveTo(24, -76 + wave, 10, -80); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('☠', 24, -86)
  }
  // head
  const tilt = Math.sin((z.walkT || 0) * 0.17) * 0.12
  ctx.save(); ctx.translate(0, -70); ctx.rotate(tilt)
  ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(-2, 0, 16, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-9, -3, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(2, -4, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-10, -2, 1.8, 0, Math.PI * 2); ctx.arc(0, -3, 2.2, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(4, 7); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.fillRect(-8, 7, 3, 3); ctx.fillRect(-1, 7, 3, 3)
  if (def.hat === 'cone') {
    ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(0, -40); ctx.lineTo(12, -8); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.fillRect(-8, -22, 15, 4)
  } else if (def.hat === 'bucket') {
    ctx.fillStyle = '#a8a8b8'; rr(ctx, -16, -26, 28, 22, 3); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-12, -24, 5, 18)
  } else if (giant) {
    ctx.fillStyle = '#5a3a2a'; ctx.beginPath(); ctx.ellipse(-2, -12, 15, 6, 0, Math.PI, 0); ctx.fill()
  } else {
    ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-4, -20); ctx.moveTo(0, -14); ctx.lineTo(2, -21); ctx.stroke()
  }
  ctx.restore()
  // the giant swings a big wooden post
  if (giant) {
    const raise = z.smashT > 0 ? Math.sin((1 - z.smashT / 50) * Math.PI) * 1.6 : 0.2
    ctx.save(); ctx.translate(8, -54); ctx.rotate(-raise - 0.4)
    ctx.fillStyle = '#8a5a3a'; rr(ctx, -6, -54, 12, 60, 3); ctx.fill(); ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
  // health bar on hurt zombies
  if (z.hp < z.maxHp) {
    const barW = giant ? 70 : 34
    const by = z.y - (giant ? 110 : 64) + jumpY
    rr(ctx, z.x - barW / 2, by, barW, 6, 3); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill()
    rr(ctx, z.x - barW / 2, by, barW * Math.max(0, z.hp / z.maxHp), 6, 3); ctx.fillStyle = '#ff5c5c'; ctx.fill()
  }
}

function drawCorpse(ctx, c) {
  ctx.save(); ctx.globalAlpha = c.t / 40
  ctx.translate(c.x, c.y + 26); ctx.rotate(-Math.PI / 2 * Math.min(1, (40 - c.t) / 12))
  ctx.fillStyle = '#8a9a7a'; ctx.strokeStyle = INK; ctx.lineWidth = 2
  rr(ctx, -6, -40, 22, 40, 5); ctx.fill(); ctx.stroke()
  ctx.restore()
}

function drawProjectile(ctx, pr) {
  ctx.save()
  ctx.strokeStyle = INK; ctx.lineWidth = 2
  ctx.fillStyle = pr.type === 'frostpea' ? '#a8e8ff' : '#7adf3f'
  if (pr.type === 'frostpea') { ctx.shadowColor = '#5cc8ff'; ctx.shadowBlur = 10 }
  ctx.beginPath(); ctx.arc(pr.x, pr.y - 10, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(pr.x - 2, pr.y - 13, 2.2, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function drawSun(ctx, s, frame) {
  ctx.save()
  ctx.translate(s.x, s.y)
  const fade = s.landed && s.timer > 280 && Math.floor(frame / 5) % 2 ? 0.4 : 1
  ctx.globalAlpha = fade
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34)
  g.addColorStop(0, 'rgba(255,240,120,0.7)'); g.addColorStop(1, 'rgba(255,240,120,0)')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill()
  ctx.rotate(frame * 0.03)
  ctx.fillStyle = '#ffcf2a'
  for (let k = 0; k < 10; k++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(-5, -15); ctx.lineTo(0, -26); ctx.lineTo(5, -15); ctx.fill() }
  ctx.fillStyle = '#ffe46a'; ctx.strokeStyle = '#d89a1a'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.restore()
}

function drawParticles(ctx, particles) {
  particles.forEach(pt => {
    ctx.globalAlpha = Math.max(0, pt.life / 22)
    ctx.fillStyle = pt.color
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2); ctx.fill()
  })
  ctx.globalAlpha = 1
}

function drawBooms(ctx, booms) {
  for (const b of booms) {
    const k = 1 - b.t / 30
    ctx.save()
    ctx.globalAlpha = 1 - k
    const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r * (0.5 + k))
    g.addColorStop(0, '#fff6c0'); g.addColorStop(0.4, '#ffb03a'); g.addColorStop(1, 'rgba(255,60,20,0)')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.5 + k), 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

function hudText(ctx, text, x, y, color, size, align = 'center') {
  ctx.font = `900 ${size}px "Arial Black", sans-serif`
  ctx.textAlign = align; ctx.textBaseline = 'middle'
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y)
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0) return
  ctx.globalAlpha = Math.min(1, state.messageTimer / 30)
  const huge = state.message.includes('HUGE')
  const s = huge ? 1 + Math.sin(state.frame * 0.2) * 0.04 : 1
  ctx.save(); ctx.translate(W / 2, H / 2 - 20); ctx.scale(s, s)
  hudText(ctx, state.message, 0, 0, huge ? '#ff5a4a' : '#ffe46a', huge ? 30 : 24)
  ctx.restore()
  ctx.globalAlpha = 1
}

// Wave progress meter with a little zombie head marching along it.
function drawProgress(ctx, state) {
  const x = W - 230, y = 14, w = 200
  rr(ctx, x, y, w, 16, 8); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke()
  const frac = Math.min(1, (state.waveIndex + (state.wavePending ? 0.5 : 1)) / state.totalWaves)
  rr(ctx, x + w - w * frac, y, w * frac, 16, 8); ctx.fillStyle = '#7adf3f'; ctx.fill()
  ctx.fillStyle = '#c83a3a'; ctx.fillRect(x + 4, y - 8, 3, 22); ctx.fillRect(x + 7, y - 8, 12, 8)
  ctx.fillStyle = '#a8c08a'; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x + w - w * frac, y + 8, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  hudText(ctx, `${state.level.name} · Wave ${Math.min(state.totalWaves, state.waveIndex + 1)}/${state.totalWaves}`, x + w / 2, y + 30, '#fff', 12)
}

export function render(ctx, state, hover) {
  ctx.resetFrame?.()
  const frame = state.frame
  ctx.save()
  applyShake(ctx, state)
  drawYard(ctx, state.level.theme, frame)
  drawHoverHighlight(ctx, hover, state.selectedPlant, state)
  for (let r = 0; r < ROWS; r++) drawMower(ctx, state.mowers[r], r)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (state.grid[r][c]) drawPlant(ctx, state.grid[r][c], frame)
  state.corpses.forEach(c => drawCorpse(ctx, c))
  // draw zombies back-to-front so lower rows overlap upper ones
  state.zombies.slice().sort((a, b) => a.row - b.row).forEach(z => drawZombie(ctx, z, frame))
  state.projectiles.forEach(pr => drawProjectile(ctx, pr))
  drawBooms(ctx, state.booms)
  drawParticles(ctx, state.particles)
  ctx.restore()
  const t = THEMES[state.level.theme]
  if (t && t.dark) { ctx.fillStyle = t.dark; ctx.fillRect(0, 0, W, H) }
  // fog creeps over the right side of the lawn at night
  if (state.level.id === 'foggy') {
    for (let k = 0; k < 6; k++) {
      const fx = W - 300 + Math.sin(frame * 0.004 + k) * 40 + (k % 3) * 60, fy = GRID_Y0 + 40 + k * 80
      const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 160)
      g.addColorStop(0, 'rgba(200,210,230,0.55)'); g.addColorStop(1, 'rgba(200,210,230,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, 160, 0, Math.PI * 2); ctx.fill()
    }
  }
  state.suns.forEach(s => drawSun(ctx, s, frame))
  vignette(ctx, W, H, 0.3)
  drawProgress(ctx, state)
  drawMessage(ctx, state)
}
