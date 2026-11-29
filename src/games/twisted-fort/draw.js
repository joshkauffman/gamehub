// ── Twisted Fort — canvas renderer ──────────────────────────────────────
// Draws a game state OR a network snapshot (same shape) — so the host and
// the guest draw exactly the same picture.
import { W, H, CELL, CORE, ITEM_BY_ID, BOSSES, PLAYER } from './constants.js'
import { PORTALS } from './engine.js'

const INK = '#1a0f24'

function emoji(ctx, ch, x, y, size, rot = 0, alpha = 1) {
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y); ctx.rotate(rot)
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(ch, 0, 0)
  ctx.restore()
}
function blob(ctx, fill, path, lw = 3) {
  ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill()
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke() }
}
const circ = (ctx, x, y, r) => () => ctx.arc(x, y, r, 0, Math.PI * 2)
const ell = (ctx, x, y, rx, ry, rot = 0) => () => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)

// ── the twisted dimension (static part cached once) ──
let bgCache = null
function buildBackground() {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H })
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.7)
  g.addColorStop(0, '#3a1f5a'); g.addColorStop(0.6, '#24123e'); g.addColorStop(1, '#120820')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // a warped checkerboard floor (every tile bent by a swirl)
  for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) {
    if (((x + y) / CELL) % 2) continue
    const cx = x + CELL / 2 - W / 2, cy = y + CELL / 2 - H / 2
    const d = Math.hypot(cx, cy), a = Math.atan2(cy, cx) + d * 0.0016
    ctx.save()
    ctx.translate(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d)
    ctx.rotate(d * 0.0016)
    ctx.fillStyle = `rgba(150, 90, 220, ${0.05 + 0.08 * (1 - d / 800)})`
    ctx.fillRect(-CELL / 2, -CELL / 2, CELL, CELL)
    ctx.restore()
  }
  // swirly cracks
  ctx.strokeStyle = 'rgba(255, 90, 200, 0.12)'; ctx.lineWidth = 3
  for (let k = 0; k < 6; k++) {
    ctx.beginPath()
    for (let t = 0; t < 1; t += 0.02) { const a = k * 1.05 + t * 5, r = 60 + t * 650; ctx.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.7) }
    ctx.stroke()
  }
  // melting clocks + upside-down trees for decoration
  const deco = [[150, 160, '🕰️', 0.6], [1110, 620, '🕰️', -2.6], [1080, 150, '🌲', Math.PI], [210, 650, '🌲', Math.PI + 0.3], [640, 90, '🎠', 0.4], [640, 720, '🪁', 2.8], [360, 300, '🍄', 3], [920, 520, '🍄', -0.5]]
  for (const [x, y, ch, r] of deco) emoji(ctx, ch, x, y, 34, r, 0.35)
  return c
}

function drawPortals(ctx, t) {
  for (const [k, p] of PORTALS.entries()) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 1.5 + k)
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(${i ? 255 : 120}, ${80 + i * 40}, 255, ${0.7 - i * 0.2})`; ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(0, 0, 22 - i * 6, i, i + 4.5); ctx.stroke()
    }
    ctx.restore()
  }
}

// floating eyeballs around the edge that follow the hero
function drawEyes(ctx, t, look) {
  const spots = [[70, 250], [W - 70, 260], [380, 40], [900, 760], [70, 560], [W - 70, 540], [900, 40], [380, 760]]
  spots.forEach(([x, y], k) => {
    const bob = Math.sin(t * 1.2 + k) * 5
    const blink = (t * 0.7 + k * 0.37) % 4 > 3.85
    blob(ctx, '#f4eee0', blink ? ell(ctx, x, y + bob, 13, 2) : circ(ctx, x, y + bob, 13), 2)
    if (!blink) {
      const a = Math.atan2(look.y - y, look.x - x)
      blob(ctx, '#c8304a', circ(ctx, x + Math.cos(a) * 5, y + bob + Math.sin(a) * 5, 6), 0)
      blob(ctx, INK, circ(ctx, x + Math.cos(a) * 6, y + bob + Math.sin(a) * 6, 3), 0)
    }
  })
}

function drawFort(ctx, s, t) {
  const { x, y, r } = CORE
  const hurt = s.core.hp / s.core.maxHp
  if (s.mode === 'escape') {
    // the portal machine you're building
    const frac = s.shards / (s.shardsNeeded || 1)
    ctx.save(); ctx.translate(x, y)
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,0.15)'
    ctx.beginPath(); ctx.arc(0, 0, r + 14, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = '#5af0ff'; ctx.beginPath(); ctx.arc(0, 0, r + 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke()
    if (s.portalOpen) {
      ctx.rotate(t * 3)
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = `hsl(${(i * 60 + t * 200) % 360},90%,65%)`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, r - i * 7, i, i + 4); ctx.stroke() }
    }
    ctx.restore()
  }
  // the blanket fort
  blob(ctx, '#6a4aa8', () => { ctx.moveTo(x - r, y + r * 0.6); ctx.lineTo(x, y - r * 0.9); ctx.lineTo(x + r, y + r * 0.6); ctx.closePath() }, 3)
  blob(ctx, '#ff8ac8', () => { ctx.moveTo(x - r * 0.55, y + r * 0.6); ctx.lineTo(x, y - r * 0.9); ctx.lineTo(x + r * 0.15, y + r * 0.6); ctx.closePath() }, 0)
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 10, y + r * 0.6); ctx.lineTo(x, y - r * 0.9); ctx.stroke() }
  blob(ctx, '#1a0f24', ell(ctx, x, y + r * 0.35, 11, 16), 0) // the door
  // glowing crystal on top
  const glow = 0.6 + Math.sin(t * 3) * 0.3
  ctx.save(); ctx.shadowColor = '#5af0ff'; ctx.shadowBlur = 20 * glow
  blob(ctx, '#9af8ff', () => { ctx.moveTo(x, y - r * 1.35); ctx.lineTo(x + 9, y - r * 1.0); ctx.lineTo(x, y - r * 0.8); ctx.lineTo(x - 9, y - r * 1.0); ctx.closePath() }, 2)
  ctx.restore()
  emoji(ctx, '🚩', x + r * 0.55, y - r * 0.35, 18)
  if (hurt < 0.5) emoji(ctx, '🩹', x - r * 0.4, y + r * 0.1, 16, 0.3)
}

// ── the hero ──
function drawKid(ctx, p, t, alpha = 1) {
  if (p.downT > 0) { emoji(ctx, '💫', p.x, p.y, 26, t * 3); return }
  const sc = p.giantT > 0 ? 2.2 : 1
  const lift = p.flyT > 0 ? 14 : 0
  const a = Math.atan2(p.aimY - p.y, p.aimX - p.x)
  ctx.save()
  ctx.globalAlpha = alpha * (p.hurtT > 0 && Math.floor(t * 20) % 2 ? 0.5 : 1)
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 12 * sc, 13 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.fill()
  ctx.translate(p.x, p.y - lift); ctx.scale(sc, sc)
  // cape flaps behind (away from where you aim)
  const flap = Math.sin(t * (p.flyT > 0 ? 18 : 6)) * 0.25
  ctx.save(); ctx.rotate(a + Math.PI + flap)
  blob(ctx, p.color, () => { ctx.moveTo(0, -8); ctx.lineTo(24, -12); ctx.lineTo(26, 12); ctx.lineTo(0, 8); ctx.closePath() }, 2)
  ctx.restore()
  blob(ctx, p.color, circ(ctx, 0, 4, 10), 2.5) // body
  blob(ctx, '#ffd8b0', circ(ctx, 0, -9, 10), 2.5) // head
  blob(ctx, '#3a2a1a', () => ctx.arc(0, -11, 10, Math.PI * 1.05, Math.PI * 1.95), 0) // hair
  blob(ctx, INK, () => ctx.roundRect(-8, -12, 16, 5, 2), 0) // superhero mask
  for (const s of [-1, 1]) { blob(ctx, '#fff', circ(ctx, s * 4 + Math.cos(a) * 1.5, -10 + Math.sin(a) * 1.5, 1.8), 0) }
  emoji(ctx, '⭐', 0, 4, 9)
  ctx.restore()
  if (p.shieldT > 0) { ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(t * 8) * 0.1; blob(ctx, '#8ae0ff', circ(ctx, p.x, p.y, 80), 0); ctx.globalAlpha = 0.8; ctx.strokeStyle = '#c8f4ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 80, 0, Math.PI * 2); ctx.stroke(); ctx.restore() }
}

// ── monsters ──
function drawEnemy(ctx, e, t) {
  const sc = e.shrinkT ? 0.6 : 1
  const R = e.r
  ctx.save()
  if (e.type === 'staticghost' && !e.vis) ctx.globalAlpha = 0.25
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + R * sc * 0.9, R * sc, R * sc * 0.35, 0, 0, Math.PI * 2); ctx.fill()
  ctx.translate(e.x, e.y - (e.z || 0)); ctx.scale(sc, sc)
  const wob = Math.sin(t * 8 + e.id) * 0.08
  ctx.rotate(e.confuseT ? Math.sin(t * 10) * 0.3 : wob)
  if (e.hurtT > 0) ctx.filter = 'brightness(2.2)'
  if (e.slowT) ctx.filter = (ctx.filter === 'none' ? '' : ctx.filter + ' ') + 'hue-rotate(160deg)'
  const k = R / 16 // drawn at ~16px radius, scaled
  ctx.scale(k, k)
  switch (e.type) {
    case 'teddy': case 'minited': case 'megateddy': {
      for (const s of [-1, 1]) blob(ctx, '#8a5a3a', circ(ctx, s * 11, -12, 6))
      blob(ctx, '#8a5a3a', circ(ctx, 0, 0, 16))
      blob(ctx, '#c89a6a', ell(ctx, 0, 6, 8, 6), 0)
      blob(ctx, INK, circ(ctx, -6, -4, 3), 0); blob(ctx, '#e8e0f0', circ(ctx, 6, -4, 3.5), 1.5) // one button eye
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-5, 8); for (let i = -4; i <= 4; i += 2) ctx.lineTo(i, i % 4 ? 10 : 7); ctx.stroke() // stitched mouth
      ctx.strokeStyle = '#e8d8b8'; ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-8, 2); ctx.moveTo(-12, 2); ctx.lineTo(-8, -2); ctx.stroke() // a patch
      break
    }
    case 'windup': {
      blob(ctx, '#3a5ac8', () => ctx.roundRect(-9, -6, 18, 20, 3))
      blob(ctx, '#ffd8b0', circ(ctx, 0, -11, 8))
      blob(ctx, '#c82a2a', () => ctx.roundRect(-8, -24, 16, 10, 2))
      blob(ctx, INK, circ(ctx, -3, -11, 1.5), 0); blob(ctx, INK, circ(ctx, 3, -11, 1.5), 0)
      ctx.save(); ctx.translate(12, 2); ctx.rotate(t * 8)
      blob(ctx, '#c8c8d0', () => { ctx.ellipse(-5, 0, 5, 3, 0, 0, Math.PI * 2); ctx.moveTo(10, 0); ctx.ellipse(5, 0, 5, 3, 0, 0, Math.PI * 2) }, 1.5)
      ctx.restore()
      break
    }
    case 'doll': {
      blob(ctx, '#ff8ab8', () => { ctx.moveTo(-12, 16); ctx.lineTo(0, -2); ctx.lineTo(12, 16); ctx.closePath() })
      blob(ctx, '#f4e8e0', circ(ctx, 0, -6, 11))
      for (const s of [-1, 1]) blob(ctx, '#f0c040', ell(ctx, s * 13, -6, 4, 8), 2)
      blob(ctx, INK, circ(ctx, -4, -8, 2.5), 0); blob(ctx, INK, circ(ctx, 4, -8, 2.5), 0)
      ctx.strokeStyle = '#c82a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -3, 5, 0.2, Math.PI - 0.2); ctx.stroke()
      break
    }
    case 'jack': case 'jackbox': {
      const spring = e.z ? 16 : 6 + Math.abs(Math.sin(t * 5 + e.id)) * 6
      blob(ctx, '#e83a3a', () => ctx.roundRect(-14, -4, 28, 22, 3))
      ctx.fillStyle = '#ffd23a'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', 0, 13)
      ctx.strokeStyle = '#c8c8d0'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo((i % 2 ? 5 : -5), -4 - (i / 5) * spring); ctx.stroke()
      blob(ctx, '#f4f4f4', circ(ctx, 0, -10 - spring, 9))
      blob(ctx, '#e83a3a', circ(ctx, 0, -8 - spring, 3), 0)
      blob(ctx, '#5a3ac8', () => { ctx.moveTo(-9, -15 - spring); ctx.lineTo(0, -28 - spring); ctx.lineTo(9, -15 - spring); ctx.closePath() }, 1.5)
      blob(ctx, INK, circ(ctx, -3, -12 - spring, 1.5), 0); blob(ctx, INK, circ(ctx, 3, -12 - spring, 1.5), 0)
      break
    }
    case 'glitchblob': case 'kingclone': case 'glitchking': {
      const j = Math.floor(t * 12 + e.id) % 3
      ctx.globalAlpha *= 0.55
      blob(ctx, '#ff2a6a', circ(ctx, -2 + j, 0, 16), 0); blob(ctx, '#2affd0', circ(ctx, 2 - j, 0, 16), 0)
      ctx.globalAlpha /= 0.55
      blob(ctx, '#8a3aff', () => { for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, rr = 15 + Math.sin(a * 3 + t * 6) * 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) } ctx.closePath() })
      ctx.fillStyle = '#fff'; ctx.fillRect(-8, -6, 5, 5); ctx.fillRect(3, -6, 5, 5)
      ctx.fillStyle = INK; ctx.fillRect(-6, -4, 2, 2); ctx.fillRect(5, -4, 2, 2)
      ctx.fillStyle = '#2affd0'; for (let i = 0; i < 3; i++) ctx.fillRect(-14 + ((t * 40 + i * 9 + e.id) % 28), -14 + i * 9, 6, 2)
      if (e.type === 'glitchking') emoji(ctx, '👑', 0, -22, 18)
      break
    }
    case 'pixelbat': {
      const f = Math.sin(t * 20 + e.id) > 0
      ctx.fillStyle = '#2a1a3a'
      for (const [x, y] of [[-4, -4], [0, -4], [-4, 0], [0, 0], [-8, f ? -8 : 0], [4, f ? -8 : 0], [-12, f ? -12 : 4], [8, f ? -12 : 4]]) ctx.fillRect(x, y, 4, 4)
      ctx.fillStyle = '#ff3a3a'; ctx.fillRect(-3, -3, 2, 2); ctx.fillRect(1, -3, 2, 2)
      ctx.scale(2.2, 2.2)
      break
    }
    case 'errorcube': case 'minicube': {
      blob(ctx, '#e8304a', () => ctx.roundRect(-14, -14, 28, 28, 3))
      ctx.fillStyle = '#fff'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.type === 'minicube' ? '!' : 'ERR', 0, 1)
      break
    }
    case 'staticghost': {
      blob(ctx, '#d8e0f0', () => { ctx.arc(0, -2, 14, Math.PI, 0); ctx.lineTo(14, 14); for (let i = 0; i < 4; i++) ctx.lineTo(10 - i * 7, i % 2 ? 14 : 9); ctx.lineTo(-14, 14); ctx.closePath() })
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1
      for (let i = 0; i < 6; i++) { const yy = -14 + ((t * 60 + i * 7) % 28); ctx.beginPath(); ctx.moveTo(-12, yy); ctx.lineTo(12, yy); ctx.stroke() }
      blob(ctx, INK, ell(ctx, -5, -3, 2.5, 4), 0); blob(ctx, INK, ell(ctx, 5, -3, 2.5, 4), 0)
      break
    }
    default: blob(ctx, '#8a3aff', circ(ctx, 0, 0, 16))
  }
  ctx.restore()
  // status bubbles
  const top = e.y - (e.z || 0) - e.r * sc - 10
  if (e.sleepT) emoji(ctx, '💤', e.x + e.r * 0.6, top, 14)
  if (e.stunT) emoji(ctx, '💫', e.x, top, 14, t * 4)
  if (e.confuseT) emoji(ctx, '❓', e.x, top, 14)
  if (e.elite) emoji(ctx, '⭐', e.x - e.r * 0.8, top, 13)
  if (!e.boss && e.hp < e.maxHp) {
    const w = e.r * 2 * sc
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(e.x - w / 2, top + 4, w, 4)
    ctx.fillStyle = '#ff5a6a'; ctx.fillRect(e.x - w / 2, top + 4, w * Math.max(0, e.hp / e.maxHp), 4)
  }
}

// ── cursed stuff ──
function drawItem(ctx, it, t) {
  const def = ITEM_BY_ID[it.type]
  const { x, y } = it
  ctx.save()
  if (it.hurtT > 0) ctx.filter = 'brightness(2)'
  if (it.type === 'wall') {
    blob(ctx, '#7a5aa8', () => ctx.roundRect(x - 19, y - 19, 38, 38, 6))
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.strokeRect(x - 14, y - 14, 28, 28); ctx.setLineDash([])
    for (const s of [-1, 1]) { blob(ctx, '#fff', circ(ctx, x + s * 7, y - 3, 6), 1.5); const wob = Math.sin(t * 5 + it.id + s) * 2; blob(ctx, INK, circ(ctx, x + s * 7 + wob, y - 2, 3), 0) }
  } else if (it.type === 'hands') {
    blob(ctx, 'rgba(40,10,40,0.7)', ell(ctx, x, y + 4, 18, 9), 0)
    for (let k = 0; k < 3; k++) { const up = Math.max(0, Math.sin(t * 3 + k * 2.1)) * 10; emoji(ctx, '🖐️', x - 12 + k * 12, y - up + 2, 16, (k - 1) * 0.4) }
  } else if (it.type === 'portaltrap') {
    ctx.translate(x, y); ctx.rotate(t * 2)
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(160,90,255,${0.9 - i * 0.25})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 16 - i * 5, i, i + 4.6); ctx.stroke() }
  } else {
    blob(ctx, 'rgba(20,10,30,0.55)', ell(ctx, x, y + 12, 17, 6), 0)
    const bob = it.type === 'duck' ? Math.sin(t * 2) * 2 : 0
    if (it.type === 'lamp' || it.type === 'candle' || it.type === 'eyetower') { ctx.save(); ctx.shadowColor = it.type === 'eyetower' ? '#ff5a5a' : '#ffd86a'; ctx.shadowBlur = 16 + Math.sin(t * 4 + it.id) * 6; emoji(ctx, def.icon, x, y + bob, it.type === 'duck' ? 40 : 32); ctx.restore() }
    else emoji(ctx, def.icon, x, y + bob, it.type === 'duck' ? 42 : 32, it.type === 'cannon' && it.aim != null ? 0 : 0)
  }
  ctx.restore()
  if (it.maxHp < 999 && it.hp < it.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 16, y + 20, 32, 4)
    ctx.fillStyle = '#5ad16a'; ctx.fillRect(x - 16, y + 20, 32 * Math.max(0, it.hp / it.maxHp), 4)
  }
}

function drawShot(ctx, s, t) {
  if (s.kind === 'zap') { ctx.save(); ctx.shadowColor = s.color; ctx.shadowBlur = 12; blob(ctx, '#fff', circ(ctx, s.x, s.y, 5), 0); blob(ctx, s.color || '#8ad8ff', circ(ctx, s.x, s.y, 3.5), 0); ctx.restore() }
  else if (s.kind === 'fireball') emoji(ctx, '🔥', s.x, s.y, 26, t * 10)
  else if (s.kind === 'ghostball') emoji(ctx, '👻', s.x, s.y, 18)
  else if (s.kind === 'shrink') { ctx.strokeStyle = '#7aff6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, Math.PI * 2); ctx.stroke() }
  else if (s.kind === 'eyebeam') { ctx.strokeStyle = '#ff3a3a'; ctx.lineWidth = 3; const l = Math.hypot(s.vx, s.vy) || 1; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx / l * 14, s.y - s.vy / l * 14); ctx.stroke() }
}

function drawDrop(ctx, d, t) {
  const bob = Math.sin(t * 4 + d.id) * 3
  if (d.kind === 'coin') { blob(ctx, '#ffd23a', circ(ctx, d.x, d.y + bob, 7), 2); ctx.fillStyle = '#8a3aff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', d.x, d.y + bob + 1) }
  else if (d.kind === 'shard') { ctx.save(); ctx.shadowColor = '#5af0ff'; ctx.shadowBlur = 12; blob(ctx, '#9af8ff', () => { ctx.moveTo(d.x, d.y + bob - 11); ctx.lineTo(d.x + 6, d.y + bob); ctx.lineTo(d.x, d.y + bob + 11); ctx.lineTo(d.x - 6, d.y + bob); ctx.closePath() }, 2); ctx.restore() }
  else if (d.kind === 'box') { ctx.save(); ctx.shadowColor = '#ff5ad8'; ctx.shadowBlur = 16; blob(ctx, '#8a3aff', () => ctx.roundRect(d.x - 13, d.y + bob - 13, 26, 26, 4), 2); ctx.restore(); ctx.fillStyle = '#ffd23a'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', d.x, d.y + bob + 1) }
}

function drawFx(ctx, f, t) {
  const u = f.t / f.life
  ctx.save()
  ctx.globalAlpha = Math.max(0, 1 - u)
  switch (f.kind) {
    case 'beam': ctx.strokeStyle = f.color; ctx.lineWidth = 16 * (1 - u) + 4; ctx.shadowColor = f.color; ctx.shadowBlur = 20; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); break
    case 'bolt': {
      ctx.strokeStyle = f.color || '#ffe46a'; ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 10
      ctx.beginPath(); ctx.moveTo(f.x, f.y)
      for (let i = 1; i < 6; i++) { const k = i / 6; ctx.lineTo(f.x + (f.x2 - f.x) * k + Math.sin(f.id * 7 + i * 3) * 10, f.y + (f.y2 - f.y) * k + Math.cos(f.id * 5 + i * 2) * 10) }
      ctx.lineTo(f.x2, f.y2); ctx.stroke(); break
    }
    case 'punch': emoji(ctx, '💥', f.x, f.y, 40 + u * 30); break
    case 'cone': ctx.fillStyle = f.color; ctx.globalAlpha *= 0.45; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, f.range * (0.4 + u * 0.6), f.a - f.half, f.a + f.half); ctx.closePath(); ctx.fill(); break
    case 'ring': ctx.strokeStyle = f.color; ctx.lineWidth = 8 * (1 - u) + 2; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + u * 0.7), 0, Math.PI * 2); ctx.stroke(); if (f.quack && u < 0.5) emoji(ctx, '💬', f.x + 20, f.y - 40, 22); break
    case 'boom': blob(ctx, '#ff9a2a', circ(ctx, f.x, f.y, f.r * (0.4 + u * 0.6)), 0); blob(ctx, '#ffe46a', circ(ctx, f.x, f.y, f.r * 0.5 * (1 - u)), 0); break
    case 'poof': for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(ctx, i % 2 ? '#ff8ad8' : '#c8a8ff', circ(ctx, f.x + Math.cos(a) * u * (f.boss ? 90 : 30), f.y + Math.sin(a) * u * (f.boss ? 90 : 30), (f.boss ? 10 : 5) * (1 - u)), 0) } break
    case 'glitch': for (let i = 0; i < 10; i++) { ctx.fillStyle = ['#ff2a6a', '#2affd0', '#fff'][i % 3]; const sz = f.big ? 60 : 24; ctx.fillRect(f.x - sz / 2 + ((i * 37 + f.id * 13) % sz), f.y - sz / 2 + ((i * 53 + f.id * 7) % sz), 8, 3) } break
    case 'hit': emoji(ctx, '💢', f.x, f.y, 20); break
  }
  ctx.restore()
}

// ── main draw ──
// s: state or snapshot. ui: { me, hover: {cx, cy, ok, id}, t }
export function drawGame(ctx, s, ui = {}) {
  const t = s.t || 0
  if (!bgCache) bgCache = buildBackground()
  ctx.drawImage(bgCache, 0, 0)
  drawPortals(ctx, t)
  const me = s.players.find(p => p.id === ui.me) || s.players[0]
  drawEyes(ctx, t, me || CORE)
  for (const it of s.items) if (it.type === 'hands' || it.type === 'portaltrap') drawItem(ctx, it, t)
  // build preview
  if (ui.hover) {
    const { cx, cy, ok, id } = ui.hover
    ctx.save()
    ctx.fillStyle = ok ? 'rgba(90,255,140,0.25)' : 'rgba(255,60,60,0.25)'
    ctx.fillRect(cx * CELL, cy * CELL, CELL, CELL)
    ctx.globalAlpha = 0.6
    emoji(ctx, ITEM_BY_ID[id].icon, cx * CELL + CELL / 2, cy * CELL + CELL / 2, 30)
    const def = ITEM_BY_ID[id]
    if (def.range && def.range > 50) { ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(cx * CELL + CELL / 2, cy * CELL + CELL / 2, def.range, 0, Math.PI * 2); ctx.stroke() }
    ctx.restore()
  }
  drawFort(ctx, s, t)
  for (const d of s.drops) drawDrop(ctx, d, t)
  // draw everything with "feet" sorted top-to-bottom so things overlap nicely
  const things = [
    ...s.items.filter(i => i.type !== 'hands' && i.type !== 'portaltrap').map(i => ({ y: i.y, f: () => drawItem(ctx, i, t) })),
    ...s.enemies.map(e => ({ y: e.y, f: () => drawEnemy(ctx, e, t) })),
    ...s.players.map(p => ({ y: p.y, f: () => drawKid(ctx, p, t) })),
    ...(s.clones || []).map(c => ({ y: c.y, f: () => drawKid(ctx, { ...c, aimX: c.x + 1, aimY: c.y, downT: 0, flyT: 0, giantT: 0, shieldT: 0, hurtT: 0 }, t, 0.55) })),
  ].sort((a, b) => a.y - b.y)
  for (const th of things) th.f()
  for (const tn of s.tornados || []) {
    ctx.save(); ctx.translate(tn.x, tn.y)
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = `rgba(220,220,255,${0.7 - i * 0.1})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, -i * 14, 20 + i * 12, 7 + i * 3, 0, t * 8 + i, t * 8 + i + 4); ctx.stroke() }
    ctx.restore()
  }
  for (const sh of s.shots) drawShot(ctx, sh, t)
  for (const f of s.fx) drawFx(ctx, f, t)
  // player name tags in 2-player games
  if (s.players.length > 1) for (const p of s.players) { ctx.fillStyle = p.color; ctx.font = 'bold 12px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.id === ui.me ? 'YOU' : 'FRIEND', p.x, p.y - 34 * (p.giantT > 0 ? 2.2 : 1)) }
  if (s.freezeT > 0) { ctx.fillStyle = 'rgba(140,210,255,0.18)'; ctx.fillRect(0, 0, W, H) }
  if (s.fx.some(f => f.kind === 'flash')) { const f = s.fx.find(f => f.kind === 'flash'); ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - f.t / f.life)})`; ctx.fillRect(0, 0, W, H) }
}

export function bossOf(s) { const b = s.enemies.find(e => e.boss); return b ? { ...b, def: BOSSES[b.type] } : null }
export { PLAYER }
