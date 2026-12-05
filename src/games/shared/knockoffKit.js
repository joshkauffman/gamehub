// ── Knockoff Kit — shared polish for the 2D canvas "Obvious … Knockoff" games ──
// 1. Crisp, screen-filling canvases (devicePixelRatio backing store; the CSS
//    in each game makes the element fill the window at 16:9).
// 2. A fixed-timestep loop, so games run at the same speed on a 60Hz, 120Hz
//    or slow screen (they used to step once per animation frame).
// 3. Drawing helpers for a chunkier, more "real game" look: outlined shapes,
//    bevelled blocks, shaded clouds, parallax mountains/hills, vignette.

// ── canvas + loop ──
export function setupCanvas(canvas, W, H) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.imageSmoothingEnabled = true
  // Each frame should start from the dpr transform (renderers sometimes
  // forget to restore after their own translate/scale).
  ctx.resetFrame = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}

// Calls step() at a fixed 60 steps/second (catching up after slow frames,
// but never more than 5 steps at once) and draw() once per screen frame.
// step() may return false to stop the loop.
export function fixedLoop(step, draw, hz = 60) {
  const dt = 1000 / hz
  let acc = 0, last = performance.now(), raf = 0, stopped = false
  const frame = (now) => {
    if (stopped) return
    acc += Math.min(250, now - last)
    last = now
    let n = 0
    while (acc >= dt && n < 5) {
      if (step() === false) { stopped = true; break }
      acc -= dt; n++
    }
    if (n === 5) acc = 0
    draw()
    if (!stopped) raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  return () => { stopped = true; cancelAnimationFrame(raf) }
}

// ── colour ──
export function shade(hex, amt) {
  let c = hex.replace('#', '')
  if (c.length === 3) c = c.split('').map(x => x + x).join('')
  const n = parseInt(c, 16)
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)))
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`
}

export const INK = '#1a1220'

// ── shapes ──
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h)
}

// A chunky bevelled block: light top/left edge, dark bottom/right, outline.
export function bevelBlock(ctx, x, y, w, h, base, { r = 4, outline = INK, lw = 2, inset = 4 } = {}) {
  rr(ctx, x, y, w, h, r)
  ctx.fillStyle = base; ctx.fill()
  ctx.fillStyle = shade(base, 0.16)
  ctx.fillRect(x + 2, y + 2, w - 4, inset)
  ctx.fillRect(x + 2, y + 2, inset, h - 4)
  ctx.fillStyle = shade(base, -0.18)
  ctx.fillRect(x + 2, y + h - inset - 2, w - 4, inset)
  ctx.fillRect(x + w - inset - 2, y + 2, inset, h - 4)
  if (outline) { rr(ctx, x, y, w, h, r); ctx.lineWidth = lw; ctx.strokeStyle = outline; ctx.stroke() }
}

// Fluffy cloud with a shaded underside and soft outline.
export function cloud(ctx, x, y, s = 1, alpha = 0.95) {
  ctx.save()
  ctx.globalAlpha = alpha
  const puffs = [[0, 0, 24], [26, -12, 20], [50, -4, 22], [72, 4, 16], [-20, 6, 16]]
  ctx.fillStyle = 'rgba(120,150,190,0.35)'
  ctx.beginPath(); for (const [dx, dy, r] of puffs) { ctx.moveTo(x + (dx + r) * s, y + (dy + 6) * s); ctx.arc(x + dx * s, y + (dy + 6) * s, r * s, 0, Math.PI * 2) } ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); for (const [dx, dy, r] of puffs) { ctx.moveTo(x + (dx + r) * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2) } ctx.fill()
  ctx.restore()
}

// Repeating parallax silhouette (mountains or hills). kind: 'peaks' | 'hills'
export function parallaxBand(ctx, W, camX, { factor, baseY, height, color, period = 420, kind = 'hills', snow = null, outline = null, seed = 1 }) {
  const off = -((camX * factor) % period)
  ctx.beginPath()
  ctx.moveTo(-period, baseY + 400)
  for (let x = off - period; x <= W + period; x += period / 4) {
    const i = Math.round((x - off) / (period / 4)) + seed * 7
    const hgt = height * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + seed)))
    if (kind === 'peaks') {
      ctx.lineTo(x, baseY)
      ctx.lineTo(x + period / 8, baseY - hgt)
    } else {
      ctx.quadraticCurveTo(x + period / 8, baseY - hgt * 1.6, x + period / 4, baseY)
    }
  }
  ctx.lineTo(W + period, baseY + 400)
  ctx.closePath()
  ctx.fillStyle = color; ctx.fill()
  if (outline) { ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke() }
  if (snow && kind === 'peaks') {
    ctx.fillStyle = snow
    for (let x = off - period; x <= W + period; x += period / 4) {
      const i = Math.round((x - off) / (period / 4)) + seed * 7
      const hgt = height * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + seed)))
      const px = x + period / 8, py = baseY - hgt
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - hgt * 0.18, py + hgt * 0.22); ctx.lineTo(px + hgt * 0.18, py + hgt * 0.22); ctx.closePath(); ctx.fill()
    }
  }
}

export function vignette(ctx, W, H, strength = 0.35) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, `rgba(0,0,0,${strength})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}

export function sun(ctx, x, y, r, color = '#fff3a0') {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3)
  g.addColorStop(0, color); g.addColorStop(0.3, color + '88'); g.addColorStop(1, color + '00')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
}

export function stars(ctx, W, H, t, count = 60, seed = 3) {
  for (let i = 0; i < count; i++) {
    // two independent hashes, so the stars scatter instead of lining up
    const hx = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
    const hy = Math.sin(i * 39.3468 + seed * 11.135) * 24634.6345
    const x = (hx - Math.floor(hx)) * W
    const y = (hy - Math.floor(hy)) * H * 0.7
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.03 + i))
    ctx.fillStyle = `rgba(255,255,255,${tw})`
    ctx.fillRect(x, y, 2, 2)
  }
}

// Soft drop shadow ellipse under a character standing at (cx, footY).
export function footShadow(ctx, cx, footY, w, alpha = 0.28) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`
  ctx.beginPath(); ctx.ellipse(cx, footY, w / 2, Math.max(3, w * 0.14), 0, 0, Math.PI * 2); ctx.fill()
}

// A HUD pill: dark translucent rounded box with outline.
export function hudPill(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, h / 2)
  ctx.fillStyle = 'rgba(10,8,20,0.55)'; ctx.fill()
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke()
}

// Screen shake: call addShake(state, amount) on impacts; shakeOffset() at render.
export function addShake(state, amt) { state.shake = Math.max(state.shake || 0, amt) }
export function applyShake(ctx, state) {
  const s = state.shake || 0
  if (s <= 0.2) { state.shake = 0; return }
  ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2)
  state.shake = s * 0.85
}
