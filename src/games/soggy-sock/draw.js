// ── Soggy Sock — 2D cartoon drawing (canvas) ─────────────────────────────
// One parametric creature painter draws every pet form AND every monster,
// so they all share one cartoon look: thick dark outline, flat colors, big
// chibi heads. Origin is the creature's feet; it faces +x (right).
import { gear } from './constants.js'

const INK = '#2a1e2e'
const LW = 5

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  r = Math.max(0, Math.min(255, Math.round(r + amt * 255)))
  g = Math.max(0, Math.min(255, Math.round(g + amt * 255)))
  b = Math.max(0, Math.min(255, Math.round(b + amt * 255)))
  return `rgb(${r},${g},${b})`
}

function blob(ctx, fill, path, line = true) {
  ctx.beginPath()
  path()
  ctx.fillStyle = fill
  ctx.fill()
  if (line) { ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke() }
}
const ell = (ctx, x, y, rx, ry, rot = 0) => () => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
const circ = (ctx, x, y, r) => () => ctx.arc(x, y, r, 0, Math.PI * 2)

function emoji(ctx, ch, x, y, size, rot = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(ch, 0, 0)
  ctx.restore()
}

// Where hats / armor / weapons attach for each body type.
function layout(spec) {
  if (spec.body === 'sock') return { headTop: [-8, -152], head: [-8, -120, 30], body: [-6, -40, 36, 26], hand: [34, -70], eye: [-8, -118] }
  if (spec.body === 'box') return { headTop: [0, -122], head: [0, -80, 36], body: [0, -60, 52, 58], hand: [56, -55], eye: [0, -85] }
  if (spec.body === 'dome') return { headTop: [0, -118], head: [0, -70, 40], body: [0, -55, 52, 50], hand: [50, -40], eye: [0, -70] }
  if (spec.body === 'shell') return { headTop: [52, -96], head: [52, -66, 28], body: [-6, -40, 56, 32], hand: [40, -25], eye: [58, -70] }
  return { headTop: [0, -146], head: [0, -104, 42], body: [0, -44, 40, 36], hand: [40, -44], eye: [4, -104] }
}

// ── tails (drawn behind, pointing -x) ──
function drawTail(ctx, spec, t) {
  const c = spec.color, k = spec.tail
  const x0 = spec.body === 'shell' ? -58 : -36, y0 = spec.body === 'shell' ? -34 : -40
  const wag = Math.sin(t * 4) * 0.15
  ctx.save()
  ctx.translate(x0, y0)
  ctx.rotate(wag)
  if (k === 'fluffy') blob(ctx, spec.belly, circ(ctx, -14, -6, 16))
  else if (k === 'flame') {
    blob(ctx, c, () => { ctx.moveTo(0, 6); ctx.quadraticCurveTo(-24, 0, -30, -18); ctx.quadraticCurveTo(-14, -10, -6, -6); ctx.closePath() })
    const f = 1 + Math.sin(t * 12) * 0.12
    blob(ctx, '#ff9a2a', () => { ctx.moveTo(-28, -14); ctx.quadraticCurveTo(-52 * f, -20, -40, -56 * f); ctx.quadraticCurveTo(-34, -36, -24, -40); ctx.quadraticCurveTo(-16, -24, -28, -14) })
    blob(ctx, '#ffe04a', () => { ctx.moveTo(-30, -18); ctx.quadraticCurveTo(-42, -26, -36, -42 * f); ctx.quadraticCurveTo(-28, -30, -30, -18) }, false)
  } else if (k === 'fin') blob(ctx, shade(c, -0.08), () => { ctx.moveTo(0, 0); ctx.lineTo(-30, -6); ctx.lineTo(-48, -30); ctx.lineTo(-40, 0); ctx.lineTo(-50, 22); ctx.lineTo(-28, 8); ctx.closePath() })
  else if (k === 'leaf') blob(ctx, '#4cc25a', () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -30, -56, -16); ctx.quadraticCurveTo(-30, 10, 0, 0) })
  else if (k === 'spike') blob(ctx, c, () => { ctx.moveTo(0, -8); ctx.lineTo(-34, 4); ctx.lineTo(0, 8); ctx.closePath() })
  else if (k === 'bolt') blob(ctx, '#ffd23a', () => { ctx.moveTo(0, -6); ctx.lineTo(-18, -20); ctx.lineTo(-14, -8); ctx.lineTo(-36, -24); ctx.lineTo(-26, 0); ctx.lineTo(-30, -8); ctx.lineTo(-8, 8); ctx.closePath() })
  else if (k === 'mech') {
    for (let i = 0; i < 3; i++) blob(ctx, i % 2 ? '#5a6478' : '#9aa4b8', () => ctx.roundRect(-14 - i * 14, -6 + i * 2, 14, 12, 3))
    blob(ctx, '#3ad8ff', circ(ctx, -52, 2, 6))
  } else if (k === 'curly') {
    ctx.lineWidth = 13; ctx.strokeStyle = INK; ctx.lineCap = 'round'
    const path = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, 0, -32, -20); ctx.arc(-20, -20, 12, Math.PI, Math.PI * 2.6) }
    path(); ctx.stroke()
    ctx.lineWidth = 7; ctx.strokeStyle = spec.tail === 'curly' && spec.extras?.includes('rainbowMane') ? '#ff6ad5' : c
    path(); ctx.stroke()
  }
  ctx.restore()
}

// ── wings (behind body) ──
function drawWings(ctx, spec, t, lay) {
  const k = spec.wings
  if (!k || k === 'none') return
  const flap = Math.sin(t * (k === 'mech' ? 2 : 6)) * 0.25
  const [bx, by] = lay.body
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(bx + side * 18, by - 18)
    ctx.scale(side, 1)
    ctx.rotate(-0.3 - flap)
    if (k === 'feather') {
      for (let i = 0; i < 3; i++) blob(ctx, i === 0 ? spec.color : shade(spec.color, 0.08 * i), ell(ctx, 30 + i * 6, -14 - i * 10, 30 - i * 4, 12, -0.5 - i * 0.25))
    } else if (k === 'bat' || k === 'dragon') {
      const s = k === 'dragon' ? 1.5 : 1
      blob(ctx, k === 'dragon' ? shade(spec.color, -0.12) : '#4a1a2a', () => {
        ctx.moveTo(0, 0); ctx.lineTo(30 * s, -50 * s); ctx.lineTo(62 * s, -40 * s)
        ctx.quadraticCurveTo(52 * s, -22 * s, 58 * s, -8 * s); ctx.quadraticCurveTo(42 * s, -12 * s, 38 * s, 2 * s)
        ctx.quadraticCurveTo(24 * s, -6 * s, 18 * s, 8 * s); ctx.closePath()
      })
      if (k === 'dragon') blob(ctx, spec.belly, ell(ctx, 32 * s, -28 * s, 10, 5, -0.8), false)
    } else if (k === 'mech') {
      blob(ctx, '#9aa4b8', () => ctx.roundRect(8, -50, 50, 18, 5))
      blob(ctx, '#5a6478', () => ctx.roundRect(8, -28, 40, 14, 5))
      const fl = 10 + Math.sin(t * 20) * 4
      blob(ctx, '#ff9a2a', () => { ctx.moveTo(10, -14); ctx.lineTo(18, -14); ctx.lineTo(14, -14 + fl) }, false)
    } else if (k === 'cloud') {
      for (let i = 0; i < 4; i++) blob(ctx, '#e8ecff', circ(ctx, 18 + i * 14, -20 - (i % 2) * 10, 16))
    }
    ctx.restore()
  }
}

// ── ears / head tops ──
function drawEars(ctx, spec, lay, t) {
  const [hx, hy, hr] = lay.head
  const c = spec.color, k = spec.ears
  if (!k || k === 'none') return
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(hx + side * hr * 0.55, hy - hr * 0.75)
    ctx.scale(side, 1)
    if (k === 'pointy') { blob(ctx, c, () => { ctx.moveTo(-12, 8); ctx.lineTo(6, -30); ctx.lineTo(16, 6); ctx.closePath() }); blob(ctx, spec.belly, () => { ctx.moveTo(-4, 4); ctx.lineTo(5, -18); ctx.lineTo(10, 4) }, false) }
    else if (k === 'round') { blob(ctx, c, circ(ctx, 4, -4, 14)); blob(ctx, spec.belly, circ(ctx, 4, -4, 7), false) }
    else if (k === 'long') { const fl = Math.sin(t * 3 + side) * 0.08; ctx.rotate(0.15 + fl); blob(ctx, c, ell(ctx, 2, -30, 11, 32)); blob(ctx, '#ffb8d0', ell(ctx, 2, -30, 5, 24), false) }
    else if (k === 'fins') { ctx.translate(hr * 0.35, hr * 0.6); blob(ctx, shade(c, -0.1), () => { ctx.moveTo(0, -10); ctx.lineTo(26, -26); ctx.lineTo(16, 6); ctx.closePath() }) }
    else if (k === 'horns') blob(ctx, '#f4e8c8', () => { ctx.moveTo(-6, 6); ctx.quadraticCurveTo(-4, -26, 18, -36); ctx.quadraticCurveTo(6, -20, 8, 6); ctx.closePath() })
    else if (k === 'antenna') {
      ctx.lineWidth = 4; ctx.strokeStyle = INK
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(4, -18, 14, -30); ctx.stroke()
      blob(ctx, spec.body === 'chibi' && spec.eyes === 'visor' ? '#3ad8ff' : shade(c, -0.15), circ(ctx, 14, -32, 7))
    } else if (k === 'leafy') blob(ctx, '#4cc25a', ell(ctx, 6, -18, 9, 20, 0.4))
    ctx.restore()
  }
  if (k === 'crest') {
    for (let i = -1; i <= 1; i++) blob(ctx, i === 0 ? shade(c, -0.1) : c, ell(ctx, hx + i * 9, hy - hr - 10, 7, 20, i * 0.4))
  }
}

function drawEyes(ctx, spec, lay, t) {
  const [ex, ey] = lay.eye
  const blink = (t % 4) > 3.85
  const k = spec.eyes
  const sp = spec.body === 'shell' ? 12 : 17
  if (k === 'visor') {
    blob(ctx, '#1a2a3a', () => ctx.roundRect(ex - 28, ey - 10, 56, 20, 10))
    ctx.fillStyle = '#3ad8ff'
    ctx.fillRect(ex - 22 + ((t * 30) % 30), ey - 4, 14, 8)
    return
  }
  for (const side of [-1, 1]) {
    const x = ex + side * sp
    if (blink) { ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x - 8, ey); ctx.lineTo(x + 8, ey); ctx.stroke(); continue }
    const r = k === 'cute' ? 11 : 9
    blob(ctx, '#ffffff', ell(ctx, x, ey, r, r * 1.15), true)
    ctx.fillStyle = k === 'angry' ? '#c81a2a' : INK
    ctx.beginPath(); ctx.arc(x + 3, ey + 1, r * 0.6, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.arc(x + 5, ey - 3, r * 0.22, 0, Math.PI * 2); ctx.fill()
    if (k === 'angry' || k === 'cool') {
      ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineCap = 'round'
      ctx.beginPath()
      const tilt = k === 'angry' ? 9 : 4
      // angry = inner ends of the brows pushed down
      ctx.moveTo(x - 11, ey - 14 - (side < 0 ? tilt : 0)); ctx.lineTo(x + 11, ey - 14 - (side < 0 ? 0 : tilt))
      ctx.stroke()
    }
  }
}

function drawMouth(ctx, spec, lay) {
  const [ex, ey] = lay.eye
  const my = ey + (spec.body === 'shell' ? 16 : 22)
  const mx = ex + 2
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineCap = 'round'
  const k = spec.mouth
  if (k === 'smile') { ctx.beginPath(); ctx.arc(mx, my - 4, 9, 0.2, Math.PI - 0.2); ctx.stroke() }
  else if (k === 'frown') { ctx.beginPath(); ctx.arc(mx, my + 6, 8, Math.PI + 0.3, -0.3); ctx.stroke() }
  else if (k === 'fangs' || k === 'teeth') {
    blob(ctx, '#7a1a2a', () => { ctx.moveTo(mx - 14, my - 4); ctx.quadraticCurveTo(mx, my + 14, mx + 14, my - 4); ctx.closePath() })
    ctx.fillStyle = '#ffffff'
    if (k === 'fangs') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(mx + s * 9, my - 3); ctx.lineTo(mx + s * 5, my - 3); ctx.lineTo(mx + s * 7, my + 5); ctx.fill() } }
    else for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(mx + i * 5 - 2.5, my - 3); ctx.lineTo(mx + i * 5 + 2.5, my - 3); ctx.lineTo(mx + i * 5, my + 2); ctx.fill() }
  } else if (k === 'beak') blob(ctx, '#ff9a2a', () => { ctx.moveTo(mx - 10, my - 8); ctx.lineTo(mx + 16, my - 2); ctx.lineTo(mx - 6, my + 6); ctx.closePath() })
}

function drawHorn(ctx, spec, lay, t) {
  const [hx, hy, hr] = lay.head
  if (spec.horn === 'single') blob(ctx, '#f4e8c8', () => { ctx.moveTo(hx + 2, hy - hr + 4); ctx.lineTo(hx + 8, hy - hr - 30); ctx.lineTo(hx + 18, hy - hr + 6); ctx.closePath() })
  else if (spec.horn === 'double') for (const s of [-1, 1]) blob(ctx, '#f4e8c8', () => { ctx.moveTo(hx + s * 10, hy - hr + 6); ctx.lineTo(hx + s * 20, hy - hr - 22); ctx.lineTo(hx + s * 24, hy - hr + 10); ctx.closePath() })
  else if (spec.horn === 'unicorn') {
    blob(ctx, '#ffe46a', () => { ctx.moveTo(hx - 8, hy - hr + 6); ctx.lineTo(hx + 4, hy - hr - 46); ctx.lineTo(hx + 12, hy - hr + 6); ctx.closePath() })
    ctx.strokeStyle = '#ffb81a'; ctx.lineWidth = 2
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(hx - 6 + i * 2, hy - hr - i * 11 + 4); ctx.lineTo(hx + 10 - i * 1.5, hy - hr - i * 11 - 2); ctx.stroke() }
    if (Math.sin(t * 5) > 0.6) emoji(ctx, '✨', hx + 14, hy - hr - 46, 18)
  }
}

// extras that go BEHIND the head/body
function drawExtrasBack(ctx, spec, lay, t) {
  const ex = spec.extras || []
  const [hx, hy, hr] = lay.head
  const [bx, by, brx, bry] = lay.body
  if (ex.includes('flameMane')) {
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 6)
      const f = 1 + Math.sin(t * 10 + i) * 0.15
      const x = hx + Math.cos(a) * hr * 0.95, y = hy + Math.sin(a) * hr * 0.95
      blob(ctx, i % 2 ? '#ff9a2a' : '#ffd23a', () => { ctx.moveTo(x - 9, y); ctx.lineTo(x + Math.cos(a) * 26 * f, y + Math.sin(a) * 26 * f); ctx.lineTo(x + 9, y + 3); ctx.closePath() })
    }
  }
  if (ex.includes('rainbowMane')) {
    const cols = ['#ff5a5a', '#ff9a3a', '#ffd447', '#5ad16a', '#5ab0ff', '#a05aff']
    cols.forEach((c, i) => blob(ctx, c, ell(ctx, hx - hr * 0.6 - i * 4, hy - hr * 0.5 + i * 12, 14, 18, 0.5), i === 0))
  }
  if (ex.includes('dorsal')) blob(ctx, shade(spec.color, -0.12), () => { ctx.moveTo(bx - 16, by - bry + 6); ctx.lineTo(bx - 34, by - bry - 30); ctx.lineTo(bx + 4, by - bry + 2); ctx.closePath() })
  if (ex.includes('spikes')) for (let i = 0; i < 4; i++) blob(ctx, spec.belly, () => { const x = bx - brx + 4 + i * 10; const y = by - bry * 0.6 - i * 6; ctx.moveTo(x - 7, y + 6); ctx.lineTo(x - 10, y - 16); ctx.lineTo(x + 6, y + 2); ctx.closePath() })
  if (ex.includes('antlers')) {
    ctx.lineCap = 'round'
    for (const s of [-1, 1]) {
      const path = () => { ctx.beginPath(); ctx.moveTo(hx + s * 14, hy - hr + 6); ctx.lineTo(hx + s * 30, hy - hr - 36); ctx.moveTo(hx + s * 24, hy - hr - 20); ctx.lineTo(hx + s * 44, hy - hr - 26); ctx.moveTo(hx + s * 28, hy - hr - 32); ctx.lineTo(hx + s * 20, hy - hr - 52) }
      ctx.lineWidth = 11; ctx.strokeStyle = INK; path(); ctx.stroke()
      ctx.lineWidth = 6; ctx.strokeStyle = '#a8784a'; path(); ctx.stroke()
    }
  }
  if (ex.includes('halo')) { ctx.lineWidth = 6; ctx.strokeStyle = '#ffe46a'; ctx.beginPath(); ctx.ellipse(hx, hy - hr - 22 + Math.sin(t * 3) * 3, 26, 8, 0, 0, Math.PI * 2); ctx.stroke() }
}

function drawExtrasFront(ctx, spec, lay, t) {
  const ex = spec.extras || []
  const [hx, hy, hr] = lay.head
  const [bx, by, brx, bry] = lay.body
  if (ex.includes('sprout')) {
    ctx.lineWidth = 4; ctx.strokeStyle = '#2a7a28'
    ctx.beginPath(); ctx.moveTo(hx, hy - hr); ctx.lineTo(hx, hy - hr - 16); ctx.stroke()
    blob(ctx, '#5ad16a', ell(ctx, hx - 10, hy - hr - 18, 10, 6, -0.4)); blob(ctx, '#5ad16a', ell(ctx, hx + 10, hy - hr - 20, 10, 6, 0.4))
  }
  if (ex.includes('flowers')) for (const [dx, dy] of [[-0.5, -0.5], [0.3, -0.9]]) emoji(ctx, '🌸', bx + dx * brx, by + dy * bry, 18)
  if (ex.includes('crownLeaf')) emoji(ctx, '🍃', hx, hy - hr - 6, 24)
  if (ex.includes('rivets')) { ctx.fillStyle = '#e8ecf4'; for (const [dx, dy] of [[-0.6, -0.2], [0.6, -0.2], [-0.5, 0.4], [0.5, 0.4], [-0.6, -0.5], [0.6, -0.5]]) { ctx.beginPath(); ctx.arc(bx + dx * brx, by + dy * bry, 3.5, 0, Math.PI * 2); ctx.fill() } }
  if (ex.includes('core')) { const p = 0.7 + Math.sin(t * 5) * 0.3; ctx.save(); ctx.shadowColor = '#3ad8ff'; ctx.shadowBlur = 18 * p; blob(ctx, '#3ad8ff', circ(ctx, bx, by, 10)); ctx.restore() }
  if (ex.includes('scales')) { ctx.strokeStyle = shade(spec.color, -0.2); ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(bx - brx * 0.6 + (i % 3) * 14, by - bry * 0.5 + Math.floor(i / 3) * 12, 6, 0, Math.PI); ctx.stroke() } }
  if (ex.includes('fuzz')) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blob(ctx, spec.color, circ(ctx, bx + Math.cos(a) * brx * 0.9, by + Math.sin(a) * bry * 0.9, 10), false) } }
  if (ex.includes('stripes')) { ctx.fillStyle = INK; for (let i = -1; i <= 1; i++) ctx.fillRect(bx - brx * 0.8, by + i * 13 - 3, brx * 1.6, 6) }
  if (ex.includes('spots')) { ctx.fillStyle = shade(spec.color, 0.15); for (const [dx, dy, r] of [[-0.4, -0.3, 7], [0.3, -0.5, 5], [0.5, 0.2, 6], [-0.5, 0.4, 4]]) { ctx.beginPath(); ctx.arc(bx + dx * brx, by + dy * bry, r, 0, Math.PI * 2); ctx.fill() } }
  if (ex.includes('claws')) for (const s of [-1, 1]) {
    const x = bx + s * (brx + 16), y = by - 6 + Math.sin(t * 6 + s) * 4
    blob(ctx, spec.color, circ(ctx, x, y, 16))
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x + s * 4, y); ctx.lineTo(x + s * 20, y - 6); ctx.lineTo(x + s * 20, y + 6); ctx.fill()
  }
  if (ex.includes('gnomeHat')) blob(ctx, '#d83a3a', () => { ctx.moveTo(hx - hr - 4, hy - hr * 0.4); ctx.lineTo(hx + 6, hy - hr - 60); ctx.lineTo(hx + hr + 4, hy - hr * 0.4); ctx.closePath() })
  if (ex.includes('beard')) blob(ctx, '#f4f4f4', () => { ctx.moveTo(hx - hr * 0.7, hy + hr * 0.2); ctx.quadraticCurveTo(hx, hy + hr * 1.6, hx + hr * 0.7, hy + hr * 0.2); ctx.quadraticCurveTo(hx, hy + hr * 0.6, hx - hr * 0.7, hy + hr * 0.2) })
  if (ex.includes('crown')) emoji(ctx, '👑', hx, hy - hr - 8, 40)
  if (ex.includes('toast')) { const up = Math.max(0, Math.sin(t * 2)) * 24; emoji(ctx, '🍞', bx - 14, by - bry - 6 - up, 28); emoji(ctx, '🍞', bx + 14, by - bry - 6 - up * 0.7, 28) }
  if (ex.includes('propeller')) { ctx.save(); ctx.translate(hx, hy - hr - 12); ctx.scale(Math.cos(t * 30), 1); blob(ctx, '#9aa4b8', () => ctx.roundRect(-40, -4, 80, 8, 4)); ctx.restore() }
  if (ex.includes('helmet')) blob(ctx, '#9aa4b8', () => { ctx.moveTo(hx - hr, hy); ctx.arc(hx, hy, hr, Math.PI, 0); ctx.closePath() })
  if (ex.includes('sparkles')) for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; emoji(ctx, '✨', bx + Math.cos(a) * 80, by - 50 + Math.sin(a) * 60, 18) }
}

// ── the soggy sock ──
function drawSock(ctx, spec, t) {
  const evil = !!spec.evil
  const sway = Math.sin(t * 1.5) * 0.04
  ctx.save()
  ctx.rotate(sway)
  const body = () => {
    ctx.moveTo(-36, -150)
    ctx.lineTo(-40, -40)
    ctx.quadraticCurveTo(-42, 0, -6, 0)
    ctx.lineTo(48, 0)
    ctx.quadraticCurveTo(72, -2, 66, -26)
    ctx.quadraticCurveTo(60, -46, 26, -48)
    ctx.lineTo(24, -150)
    ctx.closePath()
  }
  blob(ctx, spec.color, body)
  // cuff ribbing
  blob(ctx, spec.belly, () => ctx.roundRect(-40, -160, 68, 26, 8))
  ctx.strokeStyle = shade(spec.belly, -0.12); ctx.lineWidth = 3
  for (let x = -32; x < 24; x += 9) { ctx.beginPath(); ctx.moveTo(x, -156); ctx.lineTo(x, -138); ctx.stroke() }
  // heel + toe patches, a hole
  blob(ctx, shade(spec.color, -0.1), () => { ctx.moveTo(-40, -30); ctx.quadraticCurveTo(-40, 0, -10, 0); ctx.lineTo(-14, -26); ctx.closePath() }, false)
  blob(ctx, shade(spec.color, -0.1), ell(ctx, 56, -22, 12, 18, 0.3), false)
  blob(ctx, '#3a3040', ell(ctx, -10, -64, 7, 5), false)
  // eyes: one big button eye, one small droopy one (or two angry eyes)
  if (evil) {
    for (const x of [-20, 6]) { blob(ctx, '#ffe04a', ell(ctx, x, -108, 9, 7)); ctx.fillStyle = INK; ctx.fillRect(x - 2, -113, 4, 10) }
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-30, -124); ctx.lineTo(-12, -116); ctx.moveTo(16, -124); ctx.lineTo(-2, -116); ctx.stroke()
    blob(ctx, '#7a1a2a', () => { ctx.moveTo(-20, -86); ctx.quadraticCurveTo(-6, -72, 10, -86); ctx.closePath() })
  } else {
    blob(ctx, '#5a8ad8', circ(ctx, -18, -108, 13))
    ctx.fillStyle = INK
    for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { ctx.beginPath(); ctx.arc(-18 + dx, -108 + dy, 2, 0, Math.PI * 2); ctx.fill() }
    blob(ctx, '#ffffff', ell(ctx, 10, -104, 7, 5))
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(11, -102, 3, 0, Math.PI * 2); ctx.fill()
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(2, -114); ctx.lineTo(18, -110); ctx.stroke() // droopy lid
    ctx.beginPath(); ctx.arc(-4, -76, 10, Math.PI + 0.4, -0.4); ctx.stroke() // sad mouth
  }
  ctx.restore()
  // drips
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.7 + i * 0.37) % 1
    const x = -30 + i * 34, y = -10 + ph * 30
    ctx.globalAlpha = 1 - ph
    blob(ctx, evil ? '#8a5aaa' : '#7ac8ff', () => { ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x + 6, y + 2, x, y + 4); ctx.quadraticCurveTo(x - 6, y + 2, x, y - 8) }, false)
    ctx.globalAlpha = 1
  }
  // stink lines
  ctx.strokeStyle = evil ? 'rgba(150,80,200,0.6)' : 'rgba(120,170,60,0.65)'; ctx.lineWidth = 3
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.5 + i / 3) % 1
    const x = -30 + i * 24, y = -165 - ph * 40
    ctx.globalAlpha = 1 - ph
    ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 8, y - 8, x - 8, y - 16, x, y - 24); ctx.stroke()
  }
  ctx.globalAlpha = 1
}

function drawLegs(ctx, spec, lay) {
  const n = spec.legs ?? 2
  if (!n) return
  const [bx, , brx] = lay.body
  const xs = n === 4 ? [-0.75, -0.3, 0.3, 0.75] : [-0.4, 0.4]
  xs.forEach((f, i) => blob(ctx, n === 4 && (i === 0 || i === 3) ? shade(spec.color, -0.1) : spec.color, () => ctx.roundRect(bx + f * brx - 9, -20, 18, 22, 8)))
}

// ── body armor + hats + weapons ──
const ARMOR_COLOR = {
  cardboard: '#c8a06a', ironarmor: '#a8b0c0', leafarmor: '#5aa83a', shellarmor: '#f4c0d0', lavaarmor: '#c83a1a',
  goldarmor: '#ffd23a', vinearmor: '#2a9a3a', feathercape: '#ffd23a', stormcape: '#2a2a6a',
}
const CAPES = new Set(['feathercape', 'stormcape'])

function drawCape(ctx, id, lay, t) {
  if (!id || !CAPES.has(id)) return
  const [bx, by, brx, bry] = lay.body
  const w = Math.sin(t * 3) * 6
  blob(ctx, ARMOR_COLOR[id], () => { ctx.moveTo(bx - brx * 0.6, by - bry); ctx.quadraticCurveTo(bx - brx * 1.6 + w, by, bx - brx * 1.3 + w, by + bry + 6); ctx.lineTo(bx + brx * 0.4, by + bry); ctx.lineTo(bx + brx * 0.5, by - bry); ctx.closePath() })
  if (id === 'stormcape') emoji(ctx, '⚡', bx - brx * 0.9 + w, by + 8, 20)
}

function drawBodyArmor(ctx, id, lay, t) {
  if (!id || CAPES.has(id)) return
  const [bx, by, brx, bry] = lay.body
  const c = ARMOR_COLOR[id] || '#a8b0c0'
  blob(ctx, c, () => { ctx.ellipse(bx, by + 2, brx * 0.92, bry * 0.86, 0, Math.PI * 1.05, Math.PI * 1.95, false); ctx.lineTo(bx + brx * 0.75, by + bry * 0.6); ctx.quadraticCurveTo(bx, by + bry * 1.05, bx - brx * 0.75, by + bry * 0.6); ctx.closePath() })
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath(); ctx.ellipse(bx - brx * 0.35, by - bry * 0.3, brx * 0.18, bry * 0.12, -0.5, 0, Math.PI * 2); ctx.fill()
  if (id === 'cardboard') { ctx.fillStyle = 'rgba(90,60,20,0.6)'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('THIS SIDE UP', bx, by + 6) }
  else if (id === 'goldarmor') { if (Math.sin(t * 4) > 0.5) emoji(ctx, '✨', bx + brx * 0.4, by - bry * 0.3, 18) }
  else emoji(ctx, gear(id)?.emoji || '', bx, by + 4, 22)
}

function drawHat(ctx, id, lay, t) {
  if (!id) return
  const [x, y] = lay.headTop
  if (id === 'piratehat') {
    blob(ctx, '#1a1a22', () => { ctx.moveTo(x - 46, y + 14); ctx.quadraticCurveTo(x, y - 40, x + 46, y + 14); ctx.quadraticCurveTo(x, y + 2, x - 46, y + 14) })
    emoji(ctx, '☠️', x, y - 6, 18)
    return
  }
  if (id === 'propeller') {
    emoji(ctx, '🧢', x, y - 2, 46)
    ctx.save(); ctx.translate(x, y - 26); ctx.scale(Math.cos(t * 25), 1); blob(ctx, '#ff5a5a', () => ctx.roundRect(-24, -3, 48, 6, 3)); ctx.restore()
    return
  }
  if (id === 'bucket') { emoji(ctx, '🪣', x, y - 6, 54, Math.PI); return }
  if (id === 'magmacrown') { emoji(ctx, '👑', x, y - 6, 48); emoji(ctx, '🔥', x, y - 34 - Math.sin(t * 8) * 2, 22); return }
  if (id === 'champcrown') { ctx.save(); ctx.shadowColor = '#ffd23a'; ctx.shadowBlur = 16; emoji(ctx, '👑', x, y - 8, 58); ctx.restore(); return }
  emoji(ctx, gear(id)?.emoji || '🎩', x, y - 6, 48)
}

function drawWeapon(ctx, id, lay, t) {
  if (!id) return
  const [x, y] = lay.hand
  const g = gear(id)
  const rot = -0.5 + Math.sin(t * 2) * 0.08
  if (id === 'flamesword') { emoji(ctx, '🗡️', x + 18, y - 22, 46, rot - 0.8); emoji(ctx, '🔥', x + 34, y - 46, 22); return }
  emoji(ctx, g?.emoji || '🪵', x + 16, y - 20, 44, rot)
}

// Draw a full creature (pet or monster).
// opts: { t, gear:{hat,body,weapon}, silhouette, flash, scale }
export function drawCreature(ctx, spec, x, y, opts = {}) {
  const t = opts.t || 0
  const sc = opts.scale || 1
  const lay = layout(spec)
  const bounce = Math.abs(Math.sin(t * 2.2)) * 4
  const squash = 1 + Math.sin(t * 4.4) * 0.015
  ctx.save()
  ctx.translate(x, y)
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.beginPath(); ctx.ellipse(0, 2, 60 * sc, 12 * sc, 0, 0, Math.PI * 2); ctx.fill()
  ctx.scale(sc * (opts.flip ? -1 : 1), sc)
  ctx.translate(0, -bounce)
  ctx.scale(1 / squash, squash)
  if (spec.aura && !opts.silhouette) {
    const g = ctx.createRadialGradient(0, -80, 10, 0, -80, 150)
    g.addColorStop(0, spec.aura + '88'); g.addColorStop(1, spec.aura + '00')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(0, -80, 150 + Math.sin(t * 3) * 8, 0, Math.PI * 2); ctx.fill()
  }
  if (opts.silhouette) ctx.filter = 'brightness(0)'
  const gr = opts.gear || {}

  if (spec.body === 'sock') {
    drawCape(ctx, gr.body, lay, t)
    drawSock(ctx, spec, t)
    drawBodyArmor(ctx, gr.body, lay, t)
  } else if (spec.body === 'box') {
    blob(ctx, spec.color, () => ctx.roundRect(-52, -118, 104, 116, 18))
    blob(ctx, shade(spec.color, -0.1), () => ctx.roundRect(-52, -118, 104, 22, [18, 18, 0, 0]))
    if (spec.id !== 'toaster') {
      blob(ctx, '#9aa4b8', circ(ctx, 0, -50, 32))
      const g = ctx.createRadialGradient(-8, -58, 4, 0, -50, 26)
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, spec.belly)
      blob(ctx, g, circ(ctx, 0, -50, 24))
      ctx.save(); ctx.translate(0, -50); ctx.rotate(t * 3); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-14, -3, 28, 6); ctx.restore()
    }
    drawExtrasFront(ctx, spec, lay, t)
    drawEyes(ctx, spec, { ...lay, eye: [0, -98] }, t)
    drawMouth(ctx, { ...spec }, { ...lay, eye: [0, spec.id === 'toaster' ? -90 : -106] })
  } else if (spec.body === 'dome') {
    for (let i = -2; i <= 2; i++) {
      const w = Math.sin(t * 4 + i) * 6
      ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(i * 16, -20); ctx.quadraticCurveTo(i * 16 + w, -4, i * 16 - w, 0); ctx.stroke()
      ctx.lineWidth = 5; ctx.strokeStyle = spec.belly; ctx.stroke()
    }
    blob(ctx, spec.color, () => { ctx.moveTo(-54, -20); ctx.quadraticCurveTo(-56, -112, 0, -112); ctx.quadraticCurveTo(56, -112, 54, -20); ctx.quadraticCurveTo(0, -6, -54, -20) })
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(-22, -86, 12, 7, -0.6, 0, Math.PI * 2); ctx.fill()
    drawEyes(ctx, spec, { ...lay, eye: [0, -66] }, t)
    drawMouth(ctx, spec, { ...lay, eye: [0, -66] })
    drawExtrasFront(ctx, spec, { ...lay, head: [0, -70, 42] }, t)
  } else {
    // chibi / shell
    drawCape(ctx, gr.body, lay, t)
    drawTail(ctx, spec, t)
    drawWings(ctx, spec, t, lay)
    drawExtrasBack(ctx, spec, lay, t)
    drawLegs(ctx, spec, lay)
    const [bx, by, brx, bry] = lay.body
    blob(ctx, spec.color, ell(ctx, bx, by, brx, bry))
    if (spec.body === 'shell') {
      blob(ctx, spec.shell, () => { ctx.moveTo(bx - brx, by + 4); ctx.quadraticCurveTo(bx - brx, by - bry * 2.6, bx + brx * 0.55, by - bry * 0.6); ctx.closePath() })
      ctx.strokeStyle = shade(spec.shell, -0.2); ctx.lineWidth = 3
      if (spec.id === 'snail') { ctx.beginPath(); for (let a = 0; a < 12; a += 0.2) ctx.lineTo(bx - brx * 0.3 + Math.cos(a) * a * 2.4, by - bry * 0.9 + Math.sin(a) * a * 2.4); ctx.stroke() }
      else for (const [dx, dy] of [[-0.55, -0.9], [-0.15, -1.2], [0.15, -0.7]]) { ctx.beginPath(); ctx.arc(bx + dx * brx, by + dy * bry, 10, 0, Math.PI * 2); ctx.stroke() }
    } else blob(ctx, spec.belly, ell(ctx, bx + 4, by + 4, brx * 0.6, bry * 0.65), false)
    drawBodyArmor(ctx, gr.body, lay, t)
    drawEars(ctx, spec, lay, t)
    const [hx, hy, hr] = lay.head
    blob(ctx, spec.color, circ(ctx, hx, hy, hr))
    if (spec.body !== 'shell') {
      ctx.fillStyle = shade(spec.color, 0.12)
      ctx.beginPath(); ctx.ellipse(hx + 6, hy + 12, hr * 0.62, hr * 0.42, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(255,120,150,0.35)'
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + 4 + s * 26, hy + 12, 7, 4, 0, 0, Math.PI * 2); ctx.fill() }
    }
    drawHorn(ctx, spec, lay, t)
    drawEyes(ctx, spec, lay, t)
    drawMouth(ctx, spec, lay)
    drawExtrasFront(ctx, spec, lay, t)
  }
  if (!opts.silhouette && spec.body !== 'box' && spec.body !== 'dome') {
    drawHat(ctx, gr.hat, lay, t)
    drawWeapon(ctx, gr.weapon, lay, t)
  }
  ctx.filter = 'none'
  if (opts.flash) {
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = `rgba(255,255,255,${opts.flash})`
    ctx.fillRect(-200, -260, 400, 280)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.restore()
}

// ── backgrounds ──
export function drawBackground(ctx, W, H, place, t) {
  const groundY = H * 0.78
  if (!place) {
    // home: a cozy bedroom
    ctx.fillStyle = '#ffe8c8'; ctx.fillRect(0, 0, W, groundY)
    ctx.fillStyle = '#ffd8a8'
    for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 30, groundY)
    // window
    blob(ctx, '#8ad0ff', () => ctx.roundRect(W * 0.68, H * 0.12, W * 0.22, H * 0.32, 10))
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(W * 0.75 + Math.sin(t * 0.2) * 10, H * 0.22, 18, 0, Math.PI * 2); ctx.arc(W * 0.78 + Math.sin(t * 0.2) * 10, H * 0.21, 22, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W * 0.79, H * 0.12); ctx.lineTo(W * 0.79, H * 0.44); ctx.moveTo(W * 0.68, H * 0.28); ctx.lineTo(W * 0.9, H * 0.28); ctx.stroke()
    // floor
    ctx.fillStyle = '#c8885a'; ctx.fillRect(0, groundY, W, H - groundY)
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2
    for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x - 40, H); ctx.stroke() }
    // rug
    blob(ctx, '#d85a8a', ell(ctx, W * 0.45, groundY + 22, W * 0.26, 26))
    blob(ctx, '#ff9ac1', ell(ctx, W * 0.45, groundY + 22, W * 0.18, 16), false)
    // shoebox bed
    blob(ctx, '#e86a3a', () => ctx.roundRect(W * 0.08, groundY - 50, 120, 60, 6))
    ctx.fillStyle = INK; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SHOES', W * 0.08 + 60, groundY - 16)
    return groundY
  }
  const g = ctx.createLinearGradient(0, 0, 0, groundY)
  g.addColorStop(0, place.sky[0]); g.addColorStop(1, place.sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, groundY)
  const id = place.id
  if (id === 'laundry') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    for (let x = 0; x < W; x += 50) for (let y = 0; y < groundY; y += 50) ctx.fillRect(x + 2, y + 2, 46, 46)
    for (const [fx, c] of [[0.15, '#e8ecf4'], [0.85, '#e8ecf4']]) {
      blob(ctx, c, () => ctx.roundRect(W * fx - 60, groundY - 150, 120, 150, 12))
      blob(ctx, '#9aa4b8', circ(ctx, W * fx, groundY - 72, 40))
      blob(ctx, '#5ab0ff', circ(ctx, W * fx, groundY - 72, 30))
    }
  } else if (id === 'backyard') {
    ctx.fillStyle = '#ffe46a'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.15, 40, 0, Math.PI * 2); ctx.fill()
    for (let i = 0; i < 14; i++) { const x = (i / 14) * W + 20; const h = 120 + (i * 37 % 90); blob(ctx, i % 2 ? '#4a9a2a' : '#5aaa3a', () => { ctx.moveTo(x - 14, groundY); ctx.quadraticCurveTo(x + Math.sin(t + i) * 10, groundY - h, x + 18, groundY - h - 10); ctx.quadraticCurveTo(x + 4, groundY - h / 2, x + 14, groundY); ctx.closePath() }) }
    emoji(ctx, '🌻', W * 0.3, groundY - 140, 60); emoji(ctx, '🌷', W * 0.62, groundY - 90, 44)
  } else if (id === 'beach') {
    ctx.fillStyle = '#ffe46a'; ctx.beginPath(); ctx.arc(W * 0.2, H * 0.16, 44, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#2a8ad8'; ctx.fillRect(0, groundY - 70, W, 70)
    ctx.fillStyle = '#ffffff'
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.arc(x + ((t * 20) % 40), groundY - 70, 10, Math.PI, 0); ctx.fill() }
    emoji(ctx, '🌴', W * 0.9, groundY - 90, 110); emoji(ctx, '🏰', W * 0.08, groundY - 10, 44)
  } else if (id === 'volcano') {
    blob(ctx, '#3a2a2a', () => { ctx.moveTo(W * 0.3, groundY); ctx.lineTo(W * 0.48, H * 0.18); ctx.lineTo(W * 0.58, H * 0.18); ctx.lineTo(W * 0.78, groundY); ctx.closePath() })
    ctx.fillStyle = '#ff6a1a'
    for (let i = 0; i < 5; i++) { const ph = (t * 0.6 + i * 0.2) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(W * 0.53 + Math.sin(i * 3) * 30 * ph, H * 0.18 - ph * 80, 10 - ph * 6, 0, Math.PI * 2); ctx.fill() }
    ctx.globalAlpha = 1
    blob(ctx, '#ff6a1a', () => { ctx.moveTo(W * 0.5, H * 0.18); ctx.quadraticCurveTo(W * 0.46, H * 0.5, W * 0.42, groundY); ctx.lineTo(W * 0.48, groundY); ctx.quadraticCurveTo(W * 0.52, H * 0.4, W * 0.56, H * 0.18) }, false)
  } else if (id === 'junkyard') {
    for (const [fx, h, c] of [[0.12, 140, '#8a7a6a'], [0.35, 90, '#6a6a7a'], [0.75, 160, '#7a6a5a'], [0.95, 100, '#8a8a7a']]) blob(ctx, c, () => { ctx.moveTo(W * fx - 110, groundY); ctx.quadraticCurveTo(W * fx, groundY - h * 1.6, W * fx + 110, groundY); ctx.closePath() })
    emoji(ctx, '🚗', W * 0.16, groundY - 120, 50, 0.4); emoji(ctx, '📺', W * 0.74, groundY - 140, 44, -0.2); emoji(ctx, '⚙️', W * 0.36, groundY - 80, 34, t)
  } else if (id === 'skycastle') {
    for (let i = 0; i < 5; i++) { const x = ((i * 220 + t * 15) % (W + 200)) - 100; blob(ctx, '#ffffff', ell(ctx, x, H * 0.15 + (i % 3) * 40, 70, 22), false) }
    blob(ctx, '#d8dcf0', () => ctx.rect(W * 0.62, H * 0.2, W * 0.26, groundY - H * 0.2))
    for (const fx of [0.62, 0.75, 0.88]) blob(ctx, '#c8cce8', () => { ctx.rect(W * fx - 26, H * 0.12, 52, groundY - H * 0.12) })
    for (const fx of [0.62, 0.75, 0.88]) blob(ctx, '#5a6ad8', () => { ctx.moveTo(W * fx - 32, H * 0.12); ctx.lineTo(W * fx, H * 0.02); ctx.lineTo(W * fx + 32, H * 0.12); ctx.closePath() })
  } else if (id === 'petshow') {
    blob(ctx, '#a82a4a', () => ctx.rect(0, 0, W * 0.12, groundY), false)
    blob(ctx, '#a82a4a', () => ctx.rect(W * 0.88, 0, W * 0.12, groundY), false)
    ctx.fillStyle = 'rgba(255,255,200,0.18)'
    for (const fx of [0.3, 0.7]) { ctx.beginPath(); ctx.moveTo(W * fx, 0); ctx.lineTo(W * fx - 120 + Math.sin(t + fx * 9) * 40, groundY); ctx.lineTo(W * fx + 120 + Math.sin(t + fx * 9) * 40, groundY); ctx.fill() }
    const crowd = ['🐶', '🐱', '🐰', '🐹', '🦊', '🐼', '🐨', '🐯']
    for (let i = 0; i < 12; i++) emoji(ctx, crowd[i % crowd.length], W * 0.14 + i * (W * 0.72 / 11), H * 0.12 + Math.abs(Math.sin(t * 3 + i)) * -6, 30)
    ctx.fillStyle = '#ffd23a'; ctx.font = 'bold 26px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★ ROYAL PET SHOW ★', W / 2, H * 0.28)
  }
  ctx.fillStyle = place.ground; ctx.fillRect(0, groundY, W, H - groundY)
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(0, groundY, W, 6)
  return groundY
}

// Element-colored special-move burst.
export function drawBurst(ctx, x, y, el, p) {
  const col = { fire: '#ff6a3a', water: '#3a9cff', leaf: '#4cc25a', metal: '#c8ccd8', sky: '#ffd23a', rainbow: '#ff6ad5', sock: '#9ac83a' }[el] || '#ffffff'
  const icons = { fire: '🔥', water: '💧', leaf: '🍃', metal: '⚙️', sky: '⚡', rainbow: '🌈', sock: '🤢' }
  ctx.save()
  ctx.globalAlpha = Math.max(0, 1 - p)
  ctx.fillStyle = col
  ctx.beginPath(); ctx.arc(x, y, 30 + p * 90, 0, Math.PI * 2); ctx.fill()
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2
    emoji(ctx, icons[el] || '💥', x + Math.cos(a) * p * 110, y + Math.sin(a) * p * 110, 30)
  }
  ctx.restore()
}
