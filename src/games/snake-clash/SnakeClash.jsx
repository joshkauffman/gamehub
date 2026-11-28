import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import styles from './SnakeClash.module.css'
import { ownedPacks } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

// ── Constants ─────────────────────────────────────────────────────────
const ARENA      = 4000
const FOOD_N     = 260
const POWERUP_N  = 9
const SPD        = 2.8
const SPD_BST    = 5.2
const TURN       = 0.065
const BST_DRAIN  = 0.2   // length lost per boosting frame

// ── Snake palettes (AI/boss) ────────────────────────────────────────────
// b = body dark, h = body light/highlight, o = outline
const PAL = [
  { b:'#CC2200', h:'#FF5533', o:'#881100', name:'You'     },  // 0 player fallback
  { b:'#0044BB', h:'#3377FF', o:'#002277', name:'Kraken'  },  // 1
  { b:'#007722', h:'#22CC55', o:'#004411', name:'Yabuc'   },  // 2
  { b:'#771199', h:'#BB44EE', o:'#440066', name:'Chiplus' },  // 3
  { b:'#BB6600', h:'#FFBB22', o:'#774400', name:'edik_k'  },  // 4
  { b:'#BB1155', h:'#FF4488', o:'#770033', name:'shipilov'},  // 5
  { b:'#005577', h:'#1199BB', o:'#003344', name:'SolenA'  },  // 6
  { b:'#AA4400', h:'#FF7733', o:'#662200', name:'Minivan' },  // 7
  { b:'#111122', h:'#334466', o:'#000000', name:'BOSS'    },  // 8
]

// ── Buyable player skins ─────────────────────────────────────────────
// Each skin (besides Classic) grants a passive ability while equipped.
// accent: extra flourish drawn for the player's snake only
const SKINS = [
  { id:'classic',   name:'Classic',      cost:0,
    colors:{ b:'#CC2200', h:'#FF5533', o:'#881100' },
    ability:null, abilityLabel:'No special ability' },
  { id:'poolparty', name:'Pool Party',   cost:150,
    colors:{ b:'#FF2E88', h:'#3DE0D8', o:'#7A1054' }, accent:'shades',
    ability:'slick', abilityLabel:'Slick — 40% less boost drain' },
  { id:'toxic',     name:'Toxic Slime',  cost:400,
    colors:{ b:'#3DBB00', h:'#B6FF33', o:'#1F5E00' }, accent:'glow',
    ability:'regen', abilityLabel:'Regen — slowly regrows length' },
  { id:'angel',     name:'Angel',        cost:900,
    colors:{ b:'#F5F5FF', h:'#FFE9A8', o:'#C9A227' }, accent:'halo',
    ability:'guardian', abilityLabel:'Guardian — shield on spawn' },
  { id:'clockwork', name:'Clockwork',    cost:1600,
    colors:{ b:'#8B5A2B', h:'#D2A24C', o:'#3A2410' }, accent:'gears',
    ability:'precision', abilityLabel:'Precision — sharper turning' },
  { id:'galaxy',    name:'Galaxy',       cost:2600,
    colors:{ b:'#3B1E6B', h:'#8B5FE6', o:'#170A33' }, accent:'stars',
    ability:'gravity', abilityLabel:'Gravity — bigger pickup range' },
  // ── Snake Party Pack (a GameHub expansion): free once you own the pack ──
  { id:'rainbowsnake', name:'Rainbow Snake', cost:0, pack:'packSnake',
    colors:{ b:'#FF3B3B', h:'#3BC8FF', o:'#5a2a8a' }, accent:'rainbow',
    ability:'slick', abilityLabel:'Slick — 40% less boost drain' },
  { id:'pizzasnake', name:'Pizza Snake', cost:0, pack:'packSnake',
    colors:{ b:'#F2C04B', h:'#F7D77A', o:'#B0702A' }, accent:'pizza',
    ability:'regen', abilityLabel:'Regen — slowly regrows length' },
  { id:'robosnake', name:'Robo Snake', cost:0, pack:'packSnake',
    colors:{ b:'#9AA4AE', h:'#C8D0D8', o:'#3A4048' }, accent:'robot',
    ability:'precision', abilityLabel:'Precision — sharper turning' },
]

// ── Rocky Lagoon arena (Snake Party Pack): islands of rock to steer around ──
function mkRocks() {
  const rocks = []
  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let t = 0; t < 400 && rocks.length < 22; t++) {
    const r = 60 + rnd() * 90
    const x = 250 + rnd() * (ARENA - 500)
    const y = 250 + rnd() * (ARENA - 500)
    if (Math.hypot(x - ARENA / 2, y - ARENA / 2) < 420) continue
    if (rocks.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 160)) continue
    rocks.push({ x, y, r })
  }
  return rocks
}
const ROCKS = mkRocks()
const inRock = (rocks, x, y, pad = 0) => rocks.some(o => (x - o.x) ** 2 + (y - o.y) ** 2 < (o.r + pad) ** 2)
function drawRock(ctx, o) {
  ctx.fillStyle = 'rgba(240,220,160,0.75)'
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 14, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#7a6a5a'; ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#9a8a7a'
  ctx.beginPath(); ctx.arc(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.55, 0, Math.PI * 2); ctx.fill()
  ctx.font = `${Math.round(o.r * 0.5)}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('🌴', o.x + o.r * 0.2, o.y - o.r * 0.1)
}

// ── Map power-ups ────────────────────────────────────────────────────
const POWERUP_TYPES = [
  { id:'shield', icon:'🛡️', label:'Shield',      dur:420, color:'#5AD1FF' },
  { id:'speed',  icon:'⚡', label:'Speed Boost', dur:360, color:'#FFD23F' },
  { id:'magnet', icon:'🧲', label:'Magnet',      dur:480, color:'#FF6FB3' },
  { id:'multi',  icon:'✨', label:'Score x2',    dur:420, color:'#B57BFF' },
]

const FRUITS = ['🍎','🍌','🍉','🍓','🍇','🍑','🍊','🍋','🍒','🥝','🍍','🍈']

// ── Helpers ───────────────────────────────────────────────────────────

function adiff(a, b) {
  return ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI
}

function segR(snake) {
  return Math.min(9 + Math.floor(snake.segs.length / 55) * 1.3, 22)
}

function mkFood(n) {
  return Array.from({ length: n }, () => ({
    x: 120 + Math.random() * (ARENA - 240),
    y: 120 + Math.random() * (ARENA - 240),
    emoji: FRUITS[Math.floor(Math.random() * FRUITS.length)],
    pts: 10 + Math.floor(Math.random() * 20),
    r: 18,
  }))
}

function spawnPowerup() {
  const t = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)]
  return {
    x: 150 + Math.random() * (ARENA - 300),
    y: 150 + Math.random() * (ARENA - 300),
    type: t.id, icon: t.icon, color: t.color, label: t.label, dur: t.dur, r: 22,
  }
}

function mkPowerups(n) {
  return Array.from({ length: n }, () => spawnPowerup())
}

function mkSnake({ player, boss, ci, x, y, len, score = 0, pal = null }) {
  const a = Math.random() * Math.PI * 2
  const ability = pal?.ability || null
  return {
    segs: Array.from({ length: len }, (_, i) => ({
      x: x - Math.cos(a) * i * SPD,
      y: y - Math.sin(a) * i * SPD,
    })),
    angle: a, ci, pal,
    player: !!player, boss: !!boss,
    name: player ? 'You' : boss ? 'BOSS' : PAL[ci].name,
    alive: true, tlen: len, score,
    wangle: a, wtimer: 0, respawn: 0,
    effects: { shield: ability === 'guardian' ? 180 : 0, speed: 0, magnet: 0, multi: 0 },
  }
}

function mkState(pal, arena = 'open') {
  const mid = ARENA / 2
  const rocks = arena === 'rocks' ? ROCKS : []
  const snakes = [
    mkSnake({ player:true, ci:0, x:mid, y:mid, len:30, score:0, pal }),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2
      const d = 500 + Math.random() * 700
      const len = 80 + Math.floor(Math.random() * 280)
      return mkSnake({ ci:i+1, x:mid+Math.cos(a)*d, y:mid+Math.sin(a)*d, len, score:len*2 })
    }),
    mkSnake({ boss:true, ci:8, x:mid+800, y:mid-600, len:700, score:1400 }),
  ]
  return {
    snakes, rocks,
    foods: mkFood(FOOD_N).filter(f => !inRock(rocks, f.x, f.y, 20)),
    powerups: mkPowerups(POWERUP_N).filter(pw => !inRock(rocks, pw.x, pw.y, 30)),
    camX: mid, camY: mid,
    timer: 180, lastSec: Date.now(),
    dead: false, deadT: 0, over: false, frame: 0,
    banner: null, bannerTimer: 0,
  }
}

// ── Draw helpers ──────────────────────────────────────────────────────

function drawWater(ctx, camX, camY, W, H, frame) {
  // Fill visible arena slice + small margin
  ctx.fillStyle = '#5BC8F0'
  ctx.fillRect(0, 0, ARENA, ARENA)
  // Animated wave lines (only in visible window)
  const t = frame * 0.6
  const x0 = Math.max(0, camX - W / 2 - 20)
  const x1 = Math.min(ARENA, camX + W / 2 + 20)
  const y0 = Math.floor(Math.max(0, camY - H / 2 - 80) / 80) * 80
  const y1 = Math.min(ARENA, camY + H / 2 + 80)
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 1.5
  for (let row = y0; row <= y1; row += 80) {
    ctx.beginPath()
    for (let x = x0; x <= x1; x += 10) {
      const y = row + Math.sin((x + t) * 0.038) * 7 + Math.sin((x - t*0.6) * 0.022) * 4
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
}

function drawFood(ctx, f) {
  ctx.font = '24px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(f.emoji, f.x, f.y)
}

function drawPowerup(ctx, p, frame) {
  const pulse = 1 + Math.sin(frame * 0.08 + p.x) * 0.12
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 26 * pulse)
  glow.addColorStop(0, p.color + 'aa'); glow.addColorStop(1, p.color + '00')
  ctx.fillStyle = glow
  ctx.beginPath(); ctx.arc(p.x, p.y, 26 * pulse, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = p.color; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.stroke()
  ctx.font = '20px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(p.icon, p.x, p.y)
}

function drawSnakeBody(ctx, snake, W, H, camX, camY) {
  if (!snake.alive || snake.segs.length < 2) return
  const { segs, ci } = snake
  const pal = snake.pal || PAL[ci]
  const r = segR(snake)
  ctx.lineWidth = 1.5
  for (let i = segs.length - 1; i >= 1; i--) {
    const s = segs[i]
    const sx = s.x - camX + W * 0.5
    const sy = s.y - camY + H * 0.5
    if (sx < -r * 3 || sx > W + r * 3 || sy < -r * 3 || sy > H + r * 3) continue

    if (pal.accent === 'glow') {
      const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 2.2)
      glow.addColorStop(0, pal.h + '55'); glow.addColorStop(1, pal.h + '00')
      ctx.fillStyle = glow
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 2.2, 0, Math.PI * 2); ctx.fill()
    }

    ctx.fillStyle = pal.accent === 'rainbow' ? `hsl(${(i * 9 + Date.now() / 12) % 360}, 90%, 60%)` : (i % 2 === 0) ? pal.b : pal.h
    ctx.strokeStyle = pal.o
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2)
    ctx.fill(); ctx.stroke()
    if (pal.accent === 'pizza' && i % 3 === 0) {
      ctx.fillStyle = '#C8352A'
      ctx.beginPath(); ctx.arc(s.x + r * 0.2, s.y - r * 0.15, r * 0.35, 0, Math.PI * 2); ctx.fill()
    }
    if (pal.accent === 'robot' && i % 2 === 1) {
      ctx.fillStyle = '#3A4048'
      for (const [dx, dy] of [[-0.45, -0.45], [0.45, 0.45]]) { ctx.beginPath(); ctx.arc(s.x + dx * r, s.y + dy * r, r * 0.13, 0, Math.PI * 2); ctx.fill() }
    }

    if (pal.accent === 'gears' && i % 2 === 0) {
      ctx.fillStyle = pal.o
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.28, 0, Math.PI * 2); ctx.fill()
    }
    if (pal.accent === 'stars' && i % 5 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.beginPath(); ctx.arc(s.x - r * 0.3, s.y - r * 0.3, r * 0.16, 0, Math.PI * 2); ctx.fill()
    }
  }

  if (snake.effects && snake.effects.shield > 0) {
    ctx.save()
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(Date.now() / 120)
    ctx.strokeStyle = '#5AD1FF'; ctx.lineWidth = 3
    for (let i = segs.length - 1; i >= 1; i -= 4) {
      const s = segs[i]
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 1.5, 0, Math.PI * 2); ctx.stroke()
    }
    ctx.restore()
  }
}

function drawSnakeHead(ctx, snake) {
  if (!snake.alive || !snake.segs.length) return
  const { segs, ci, angle, name, player, boss, score, effects } = snake
  const pal = snake.pal || PAL[ci]
  const head = segs[0]
  const r = segR(snake)

  if (pal.accent === 'glow') {
    ctx.strokeStyle = pal.h + '99'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.arc(head.x, head.y, r * 1.9, 0, Math.PI * 2); ctx.stroke()
  }

  ctx.fillStyle = pal.h
  ctx.strokeStyle = pal.o
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(head.x, head.y, r * 1.25, 0, Math.PI * 2)
  ctx.fill(); ctx.stroke()

  // Eyes
  const eR = r * 0.33, eDist = r * 0.72
  for (const side of [-1, 1]) {
    const ex = head.x + Math.cos(angle + side * 1.15) * eDist
    const ey = head.y + Math.sin(angle + side * 1.15) * eDist
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(ex, ey, eR, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#111'
    ctx.beginPath()
    ctx.arc(ex + Math.cos(angle) * eR * 0.35, ey + Math.sin(angle) * eR * 0.35, eR * 0.55, 0, Math.PI * 2)
    ctx.fill()
  }

  if (pal.accent === 'halo') {
    ctx.save()
    ctx.strokeStyle = '#FFD966'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.ellipse(head.x, head.y - r * 1.9, r * 0.85, r * 0.32, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  if (pal.accent === 'robot') {
    // a blinking antenna light
    ctx.strokeStyle = '#3A4048'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(head.x, head.y - r * 1.2); ctx.lineTo(head.x, head.y - r * 2); ctx.stroke()
    ctx.fillStyle = Math.sin(Date.now() / 150) > 0 ? '#ff3b3b' : '#ffaa3b'
    ctx.beginPath(); ctx.arc(head.x, head.y - r * 2.1, r * 0.25, 0, Math.PI * 2); ctx.fill()
  }
  if (pal.accent === 'pizza') {
    ctx.font = `${Math.round(r * 1.1)}px Arial`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('🍕', head.x, head.y - r * 1.7)
  }
  if (pal.accent === 'shades') {
    ctx.font = `${Math.round(r * 1.3)}px Arial`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('🕶️', head.x, head.y)
  }

  if (effects && effects.shield > 0) {
    ctx.save()
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(Date.now() / 100)
    ctx.strokeStyle = '#5AD1FF'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(head.x, head.y, r * 2.1, 0, Math.PI * 2); ctx.stroke()
    ctx.restore()
  }

  // Name + score badge above head
  const labelY = head.y - r * 3.2
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const label     = boss ? '👑 BOSS' : name
  const scoreStr  = String(score)
  ctx.font = 'bold 12px Arial'
  const tw = Math.max(ctx.measureText(label).width, ctx.measureText(scoreStr).width) + 14
  ctx.fillStyle = 'rgba(0,0,0,0.58)'
  ctx.fillRect(head.x - tw / 2, labelY - 15, tw, 30)
  ctx.fillStyle = boss ? '#ffdd44' : player ? '#ffffaa' : '#ffffff'
  ctx.fillText(label, head.x, labelY - 5)
  ctx.font = '11px Arial'
  ctx.fillStyle = 'rgba(255,255,255,0.82)'
  ctx.fillText(scoreStr, head.x, labelY + 9)
  ctx.restore()
}

// ── Menu / shop ─────────────────────────────────────────────────────────

function drawSkinPreview(ctx, cx, cy, pal) {
  const r = 16
  for (let i = 4; i >= 1; i--) {
    const x = cx - i * (r * 1.4)
    ctx.fillStyle = (i % 2 === 0) ? pal.b : pal.h
    ctx.strokeStyle = pal.o
    ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    if (pal.accent === 'gears' && i % 2 === 0) {
      ctx.fillStyle = pal.o
      ctx.beginPath(); ctx.arc(x, cy, r * 0.28, 0, Math.PI * 2); ctx.fill()
    }
    if (pal.accent === 'stars' && i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.beginPath(); ctx.arc(x - r * 0.3, cy - r * 0.3, r * 0.16, 0, Math.PI * 2); ctx.fill()
    }
  }

  if (pal.accent === 'glow') {
    ctx.strokeStyle = pal.h + '99'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2); ctx.stroke()
  }

  ctx.fillStyle = pal.h; ctx.strokeStyle = pal.o; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

  const eR = r * 0.33, eDist = r * 0.72
  for (const side of [-1, 1]) {
    const ex = cx + eDist * 0.7, ey = cy + side * eDist * 0.55
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, eR, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(ex + eR * 0.35, ey, eR * 0.55, 0, Math.PI * 2); ctx.fill()
  }

  if (pal.accent === 'halo') {
    ctx.strokeStyle = '#FFD966'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 1.9, r * 0.85, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke()
  }
  if (pal.accent === 'shades') {
    ctx.font = `${Math.round(r * 1.3)}px Arial`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('🕶️', cx, cy)
  }
}

function drawMenuScreen(ctx, W, H, skinIdx, unlocked, high, coins, flashTimer, packOwned, arena) {
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#1a6688'); bg.addColorStop(1, '#0a2c40')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = 'bold 50px Arial'
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillText('SNAKE CLASH', W / 2 + 2, H * 0.15 + 2)
  ctx.fillStyle = '#ffffff'; ctx.fillText('SNAKE CLASH', W / 2, H * 0.15)

  ctx.font = 'bold 15px Arial'
  if (high > 0) {
    ctx.fillStyle = '#FFD700'
    ctx.fillText(`Best score: ${high}`, W / 2, H * 0.15 + 30)
  }
  ctx.fillStyle = '#FFE066'
  ctx.fillText(`🪙 ${coins}`, W / 2, H * 0.15 + 52)

  const skin  = SKINS[skinIdx] || SKINS[0]
  const pal   = { ...skin.colors, accent: skin.accent }
  const owned = unlocked.includes(skin.id)
  const cy    = H * 0.46

  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(W / 2 - 175, cy - 90, 350, 220)

  drawSkinPreview(ctx, W / 2, cy - 32, pal)

  ctx.font = '12px Arial'; ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.fillText('SKIN   (◀ / ▶ to browse)', W / 2, cy + 24)
  ctx.font = 'bold 22px Arial'; ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillText('◀', W / 2 - 145, cy - 10)
  ctx.fillText('▶', W / 2 + 145, cy - 10)
  ctx.font = 'bold 18px Arial'; ctx.fillStyle = '#ffffff'
  ctx.fillText(skin.name, W / 2, cy + 48)

  ctx.font = '12px Arial'; ctx.fillStyle = '#9BE7FF'
  ctx.fillText(skin.abilityLabel || 'No special ability', W / 2, cy + 68)

  if (skin.pack && !packOwned) {
    ctx.font = 'bold 13px Arial'; ctx.fillStyle = '#ffb0d0'
    ctx.fillText('🎁 Get the Snake Party Pack in the GameHub Shop!', W / 2, cy + 94)
  } else if (owned || skin.pack) {
    ctx.font = 'bold 13px Arial'; ctx.fillStyle = '#7CFF9E'
    ctx.fillText('OWNED — click / Enter to play', W / 2, cy + 94)
  } else {
    const afford = coins >= skin.cost
    ctx.font = 'bold 13px Arial'
    ctx.fillStyle = afford ? '#FFD700' : 'rgba(255,150,150,0.9)'
    ctx.fillText(`🪙 ${skin.cost} — click / Enter to buy`, W / 2, cy + 94)
  }

  if (flashTimer > 0) {
    ctx.font = 'bold 13px Arial'
    ctx.fillStyle = `rgba(255,80,80,${Math.min(1, flashTimer / 30)})`
    ctx.fillText('Not enough coins!', W / 2, cy + 114)
  }

  const dotY = cy + 132, spacing = 20
  const startX = W / 2 - ((SKINS.length - 1) * spacing) / 2
  for (let i = 0; i < SKINS.length; i++) {
    const unl = unlocked.includes(SKINS[i].id)
    const sel = i === skinIdx
    ctx.beginPath()
    ctx.arc(startX + i * spacing, dotY, sel ? 5.5 : 3.5, 0, Math.PI * 2)
    ctx.fillStyle = unl ? (sel ? '#FFD700' : 'rgba(255,255,255,0.72)') : 'rgba(255,255,255,0.28)'
    ctx.fill()
  }

  if (packOwned) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(W / 2 - 175, H * 0.775, 350, 34)
    ctx.font = 'bold 15px Arial'; ctx.fillStyle = '#ffffff'
    ctx.fillText(`🗺️ Arena: ${arena === 'rocks' ? '🌴 Rocky Lagoon' : '🌊 Open Water'}   (A / click to switch)`, W / 2, H * 0.775 + 17)
  }
  ctx.font = 'bold 13px Arial'; ctx.fillStyle = packOwned ? '#7CFF9E' : 'rgba(255,224,102,0.75)'
  ctx.fillText(packOwned ? '🎁 Snake Party Pack installed!' : '🎁 Snake Party Pack: 3 skins + a new arena (🪙 60 in the GameHub Shop)', W / 2, H * 0.94)
  const pulse = 0.55 + 0.45 * Math.sin(Date.now() / 480)
  ctx.font = '14px Arial'; ctx.fillStyle = `rgba(255,255,255,${pulse})`
  ctx.fillText('Power-ups in the arena: 🛡️ Shield  ⚡ Speed  🧲 Magnet  ✨ Score x2', W / 2, H * 0.87)
}

// ── Component ─────────────────────────────────────────────────────────

export default function SnakeClash() {
  const canvasRef   = useRef(null)
  const rafRef      = useRef(null)
  const mouseRef    = useRef({ x: 0, y: 0 })
  const boostRef    = useRef(false)
  const sizeRef     = useRef({ w: window.innerWidth, h: window.innerHeight })
  const stateRef    = useRef(null)
  const phaseRef    = useRef('menu') // 'menu' | 'playing'
  const skinIdxRef  = useRef(0)
  const unlockedRef = useRef(['classic'])
  const highRef     = useRef(0)
  const coinsRef    = useRef(0)
  const flashRef    = useRef(0)
  const packOwned   = useRef(ownedPacks('snake-clash').includes('packSnake'))
  const arenaRef    = useRef(packOwned.current ? (localStorage.getItem('snakeClashArena') || 'open') : 'open')
  function toggleArena() {
    if (!packOwned.current) return
    arenaRef.current = arenaRef.current === 'rocks' ? 'open' : 'rocks'
    try { localStorage.setItem('snakeClashArena', arenaRef.current) } catch {}
  }

  // Load persisted skin/unlock/coin data
  useEffect(() => {
    try {
      highRef.current  = parseInt(localStorage.getItem('snakeClashHigh')  || '0', 10) || 0
      coinsRef.current = parseInt(localStorage.getItem('snakeClashCoins') || '0', 10) || 0
      const skins = JSON.parse(localStorage.getItem('snakeClashSkins') || '["classic"]')
      unlockedRef.current = UNLOCK_ALL ? SKINS.map(s => s.id) : Array.isArray(skins) ? skins : ['classic']
      const savedId = localStorage.getItem('snakeClashSkin')
      const idx = SKINS.findIndex(s => s.id === savedId && (unlockedRef.current.includes(s.id) || (s.pack && packOwned.current)))
      if (idx >= 0) skinIdxRef.current = idx
    } catch {}
  }, [])

  // Canvas resize
  useEffect(() => {
    const canvas = canvasRef.current
    function onResize() {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
      sizeRef.current = { w: window.innerWidth, h: window.innerHeight }
    }
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  function prevSkin() {
    skinIdxRef.current = (skinIdxRef.current - 1 + SKINS.length) % SKINS.length
  }

  function nextSkin() {
    skinIdxRef.current = (skinIdxRef.current + 1) % SKINS.length
  }

  function startGame() {
    const skin = SKINS[skinIdxRef.current] || SKINS[0]
    stateRef.current = mkState({ ...skin.colors, accent: skin.accent || null, ability: skin.ability || null }, arenaRef.current)
    phaseRef.current  = 'playing'
  }

  // Buy the currently-browsed skin if unowned, or play with it if owned
  function selectAction() {
    const skin  = SKINS[skinIdxRef.current] || SKINS[0]
    if (skin.pack && !packOwned.current) return
    const owned = unlockedRef.current.includes(skin.id) || !!skin.pack
    if (owned) {
      try { localStorage.setItem('snakeClashSkin', skin.id) } catch {}
      startGame()
    } else if (coinsRef.current >= skin.cost) {
      coinsRef.current -= skin.cost
      unlockedRef.current = [...unlockedRef.current, skin.id]
      try {
        localStorage.setItem('snakeClashSkins', JSON.stringify(unlockedRef.current))
        localStorage.setItem('snakeClashCoins', String(coinsRef.current))
      } catch {}
    } else {
      flashRef.current = 45
    }
  }

  // Input
  useEffect(() => {
    const canvas = canvasRef.current
    const onMove     = e => { mouseRef.current = { x: e.clientX, y: e.clientY } }
    const onDown     = () => { boostRef.current = true }
    const onUp       = () => { boostRef.current = false }
    const onKey      = e => {
      if (e.code === 'Space') { e.preventDefault(); boostRef.current = true }
      if (phaseRef.current === 'menu') {
        if (e.code === 'ArrowLeft')  prevSkin()
        if (e.code === 'ArrowRight') nextSkin()
        if (e.code === 'Enter')      selectAction()
        if (e.code === 'KeyA')       toggleArena()
      }
    }
    const onKeyUp    = e => { if (e.code === 'Space') boostRef.current = false }
    const onTouchMv  = e => {
      if (e.touches[0]) mouseRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    canvas.addEventListener('touchmove',  onTouchMv,  { passive: true })
    canvas.addEventListener('touchstart', onDown,      { passive: true })
    canvas.addEventListener('touchend',   onUp,        { passive: true })
    return () => {
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
      canvas.removeEventListener('touchmove', onTouchMv)
      canvas.removeEventListener('touchstart', onDown)
      canvas.removeEventListener('touchend', onUp)
    }
  }, [])

  // Game loop
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')

    function nearestFood(hx, hy, range, foods) {
      const r2 = range * range
      let best = null, bd = r2
      for (const f of foods) {
        const d = (f.x - hx) ** 2 + (f.y - hy) ** 2
        if (d < bd) { best = f; bd = d }
      }
      return best
    }

    function awardCoins(amount) {
      if (amount <= 0) return
      coinsRef.current += amount
      try { localStorage.setItem('snakeClashCoins', String(coinsRef.current)) } catch {}
    }

    function killSnake(g, sn) {
      if (!sn.alive) return
      sn.alive = false
      for (let k = 0; k < sn.segs.length; k += 3) {
        g.foods.push({
          x: sn.segs[k].x, y: sn.segs[k].y,
          emoji: FRUITS[Math.floor(Math.random() * FRUITS.length)],
          pts: 15, r: 18,
        })
      }
      if (sn.player) {
        awardCoins(Math.floor(sn.score / 8))
        g.dead = true; g.deadT = 210
      } else {
        sn.respawn = 200 + Math.floor(Math.random() * 160)
      }
    }

    function spawnFood() {
      return {
        x: 120 + Math.random() * (ARENA - 240),
        y: 120 + Math.random() * (ARENA - 240),
        emoji: FRUITS[Math.floor(Math.random() * FRUITS.length)],
        pts: 10 + Math.floor(Math.random() * 20), r: 18,
      }
    }

    function step() {
      const { w: W, h: H } = sizeRef.current

      if (phaseRef.current === 'menu') {
        if (flashRef.current > 0) flashRef.current--
        drawMenuScreen(ctx, W, H, skinIdxRef.current, unlockedRef.current, highRef.current, coinsRef.current, flashRef.current, packOwned.current, arenaRef.current)
        rafRef.current = requestAnimationFrame(step)
        return
      }

      const g = stateRef.current
      if (!g) { rafRef.current = requestAnimationFrame(step); return }
      g.frame++
      if (g.bannerTimer > 0) g.bannerTimer--

      // Countdown
      const now = Date.now()
      if (now - g.lastSec >= 1000 && !g.over && !g.dead) {
        g.timer = Math.max(0, g.timer - 1)
        g.lastSec = now
        if (g.timer === 0) {
          g.over = true
          const p = g.snakes.find(s => s.player)
          if (p) awardCoins(Math.floor(p.score / 8))
        }
      }

      // Dead → auto restart (same equipped skin)
      if (g.dead) {
        g.deadT--
        if (g.deadT <= 0) {
          const skin = SKINS[skinIdxRef.current] || SKINS[0]
          stateRef.current = mkState({ ...skin.colors, accent: skin.accent || null, ability: skin.ability || null }, arenaRef.current)
          rafRef.current = requestAnimationFrame(step)
          return
        }
      }

      if (!g.over && !g.dead) {
        // Respawn dead AI
        for (const sn of g.snakes) {
          if (!sn.alive && !sn.player) {
            sn.respawn--
            if (sn.respawn <= 0) {
              const a = Math.random() * Math.PI * 2
              const d = 800 + Math.random() * 500
              const sx = ARENA/2 + Math.cos(a)*d, sy = ARENA/2 + Math.sin(a)*d
              sn.segs  = Array.from({ length: 60 }, (_, i) => ({ x: sx-Math.cos(a)*i*SPD, y: sy-Math.sin(a)*i*SPD }))
              sn.tlen  = 60; sn.score = 120; sn.angle = a; sn.alive = true
              sn.effects = { shield: 0, speed: 0, magnet: 0, multi: 0 }
            }
          }
        }

        // Update each alive snake
        for (const sn of g.snakes) {
          if (!sn.alive) continue
          for (const k in sn.effects) if (sn.effects[k] > 0) sn.effects[k]--

          const head        = sn.segs[0]
          const manualBoost = sn.player && boostRef.current && sn.segs.length > 40
          const speedActive = manualBoost || sn.effects.speed > 0
          let ta = sn.angle

          if (sn.player) {
            const dx = mouseRef.current.x - W / 2
            const dy = mouseRef.current.y - H / 2
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) ta = Math.atan2(dy, dx)
          } else {
            // Wander with food seeking and edge avoidance
            sn.wtimer--
            if (sn.wtimer <= 0) {
              sn.wangle += (Math.random() - 0.5) * 1.4
              sn.wtimer  = 20 + Math.floor(Math.random() * 60)
            }
            ta = sn.wangle
            const f = nearestFood(head.x, head.y, sn.boss ? 280 : 190, g.foods)
            if (f) ta = Math.atan2(f.y - head.y, f.x - head.x)
            const M = 280
            for (const o of g.rocks) {
              if ((head.x - o.x) ** 2 + (head.y - o.y) ** 2 < (o.r + 110) ** 2) { ta = Math.atan2(head.y - o.y, head.x - o.x); sn.wangle = ta; break }
            }
            if (head.x < M || head.x > ARENA-M || head.y < M || head.y > ARENA-M) {
              ta = Math.atan2(ARENA/2 - head.y, ARENA/2 - head.x)
              sn.wangle = ta
            }
          }

          // Steer (Clockwork's Precision ability turns sharper)
          const turnRate = sn.pal?.ability === 'precision' ? TURN * 1.6 : TURN
          const da = adiff(ta, sn.angle)
          sn.angle += Math.sign(da) * Math.min(Math.abs(da), turnRate)

          // Move
          const spd = speedActive ? SPD_BST : sn.boss ? 2.0 : SPD
          let nx  = Math.max(5, Math.min(ARENA - 5, head.x + Math.cos(sn.angle) * spd))
          let ny  = Math.max(5, Math.min(ARENA - 5, head.y + Math.sin(sn.angle) * spd))
          // bonk off the rocks (no dying, just a bounce)
          for (const o of g.rocks) {
            const min = o.r + segR(sn)
            const d = Math.hypot(nx - o.x, ny - o.y)
            if (d < min) {
              nx = o.x + ((nx - o.x) / (d || 1)) * min
              ny = o.y + ((ny - o.y) / (d || 1)) * min
              const away = Math.atan2(ny - o.y, nx - o.x)
              sn.angle = away + adiff(sn.angle, away) * 0.4
            }
          }
          sn.segs.unshift({ x: nx, y: ny })
          if (manualBoost) {
            const drainMult = sn.pal?.ability === 'slick' ? 0.6 : 1
            sn.tlen = Math.max(30, sn.tlen - BST_DRAIN * drainMult)
          }
          if (sn.pal?.ability === 'regen') sn.tlen += 0.035
          while (sn.segs.length > Math.ceil(sn.tlen)) sn.segs.pop()

          // Eat food
          const magnetBonus = (sn.effects.magnet > 0 ? 55 : 0) + (sn.pal?.ability === 'gravity' ? 25 : 0)
          const er2 = (segR(sn) + 16 + magnetBonus) ** 2
          const mult = sn.effects.multi > 0 ? 2 : 1
          for (let i = g.foods.length - 1; i >= 0; i--) {
            const f = g.foods[i]
            if ((nx - f.x) ** 2 + (ny - f.y) ** 2 < er2) {
              sn.tlen += 12; sn.score += f.pts * mult
              g.foods.splice(i, 1)
              g.foods.push(spawnFood())
            }
          }

          // Grab power-ups
          const pr2 = (segR(sn) + 20) ** 2
          for (let i = g.powerups.length - 1; i >= 0; i--) {
            const p = g.powerups[i]
            if ((nx - p.x) ** 2 + (ny - p.y) ** 2 < pr2) {
              sn.effects[p.type] = (sn.effects[p.type] || 0) + p.dur
              g.powerups.splice(i, 1)
              g.powerups.push(spawnPowerup())
              if (sn.player) { g.banner = p; g.bannerTimer = 100 }
            }
          }

          // Collision: head vs other snake bodies
          if (!sn.alive) continue
          const kr2 = (segR(sn) + 5) ** 2
          for (const other of g.snakes) {
            if (!other.alive || other === sn) continue
            let hitJ = -1
            const n = Math.min(other.segs.length, 600)
            for (let j = 0; j < n; j++) {
              const os = other.segs[j]
              if ((nx - os.x) ** 2 + (ny - os.y) ** 2 < kr2) { hitJ = j; break }
            }
            if (hitJ < 0) continue

            if (sn.score > other.score) {
              if (other.effects.shield > 0) {
                // other is shielded — collision has no effect
              } else {
                // sn is bigger — sever other at the hit point, tail becomes food
                const dropped = other.segs.splice(hitJ)
                other.tlen = other.segs.length
                for (let k = 0; k < dropped.length; k += 2) {
                  g.foods.push({
                    x: dropped[k].x, y: dropped[k].y,
                    emoji: FRUITS[Math.floor(Math.random() * FRUITS.length)],
                    pts: 12, r: 18,
                  })
                }
                sn.score += Math.floor(dropped.length * 2)
                sn.tlen  += Math.floor(dropped.length * 0.35)
                if (other.segs.length < 12) killSnake(g, other)
              }
            } else if (sn.effects.shield <= 0) {
              // sn is smaller or equal, and unshielded — sn dies
              killSnake(g, sn)
            }
            break
          }
        }
      }

      // Camera
      const player = g.snakes.find(sn => sn.player)
      if (player && player.alive) {
        g.camX += (player.segs[0].x - g.camX) * 0.12
        g.camY += (player.segs[0].y - g.camY) * 0.12
      }

      // High score (based on player's current run score)
      if (player && player.score > highRef.current) {
        highRef.current = player.score
        try { localStorage.setItem('snakeClashHigh', String(player.score)) } catch {}
      }

      // ── DRAW ──────────────────────────────────────────────────────

      // Screen background (outside arena)
      ctx.fillStyle = '#1a6688'
      ctx.fillRect(0, 0, W, H)

      ctx.save()
      ctx.translate(W / 2 - g.camX, H / 2 - g.camY)

      // Water background
      drawWater(ctx, g.camX, g.camY, W, H, g.frame)

      // Rocks (Rocky Lagoon)
      for (const o of g.rocks) {
        const ox = o.x - g.camX + W / 2, oy = o.y - g.camY + H / 2
        if (ox < -o.r - 40 || ox > W + o.r + 40 || oy < -o.r - 40 || oy > H + o.r + 40) continue
        drawRock(ctx, o)
      }

      // Arena border
      ctx.strokeStyle = 'rgba(0,80,160,0.55)'; ctx.lineWidth = 8
      ctx.strokeRect(0, 0, ARENA, ARENA)
      ctx.strokeStyle = 'rgba(0,60,130,0.25)'; ctx.lineWidth = 28
      ctx.strokeRect(-8, -8, ARENA + 16, ARENA + 16)

      // Food
      for (const f of g.foods) {
        const fx = f.x - g.camX + W / 2
        const fy = f.y - g.camY + H / 2
        if (fx < -40 || fx > W + 40 || fy < -40 || fy > H + 40) continue
        drawFood(ctx, f)
      }

      // Power-ups
      for (const p of g.powerups) {
        const px = p.x - g.camX + W / 2
        const py = p.y - g.camY + H / 2
        if (px < -40 || px > W + 40 || py < -40 || py > H + 40) continue
        drawPowerup(ctx, p, g.frame)
      }

      // Snake bodies (enemies first, player last = on top)
      for (const sn of g.snakes) if (sn.alive && !sn.player) drawSnakeBody(ctx, sn, W, H, g.camX, g.camY)
      if (player && player.alive) drawSnakeBody(ctx, player, W, H, g.camX, g.camY)

      // Heads on top of all bodies
      for (const sn of g.snakes) if (sn.alive && !sn.player) drawSnakeHead(ctx, sn)
      if (player && player.alive) drawSnakeHead(ctx, player)

      ctx.restore()

      // ── HUD ───────────────────────────────────────────────────────

      // Score (top left)
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillRect(10, 10, 130, 58)
      ctx.font = 'bold 14px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffdd44'; ctx.fillText('SCORE', 20, 28)
      ctx.font = 'bold 26px Arial'; ctx.fillStyle = '#ffffff'
      ctx.fillText(player ? player.score : 0, 20, 52)

      // Leaderboard (top right)
      const alive = g.snakes.filter(sn => sn.alive).sort((a, b) => b.score - a.score)
      const lbW = 190, lbX = W - lbW - 10, lbY = 10
      const lbH = 18 + Math.min(alive.length, 8) * 24 + 6
      ctx.fillStyle = 'rgba(0,0,60,0.7)'
      ctx.fillRect(lbX, lbY, lbW, lbH)
      ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = '#aaddff'; ctx.fillText('LEADERBOARD', lbX + lbW / 2, lbY + 10)
      for (let i = 0; i < Math.min(alive.length, 8); i++) {
        const sn  = alive[i]
        const pal = sn.pal || PAL[sn.ci]
        const py  = lbY + 20 + i * 24 + 10
        if (sn.player) {
          ctx.fillStyle = 'rgba(255,100,40,0.28)'
          ctx.fillRect(lbX, py - 10, lbW, 22)
        }
        ctx.font = '11px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
        ctx.fillStyle = '#888'; ctx.fillText(i + 1, lbX + 6, py)
        ctx.fillStyle = sn.boss ? '#ffdd44' : pal.h
        ctx.font = 'bold 12px Arial'
        ctx.fillText(sn.boss ? '👑 BOSS' : sn.name, lbX + 26, py)
        ctx.textAlign = 'right'; ctx.fillStyle = '#fff'
        ctx.fillText(sn.score, lbX + lbW - 6, py)
      }

      // Boost indicator (bottom left)
      const boosting = (boostRef.current || (player?.effects?.speed > 0)) && player && player.alive
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillRect(10, H - 50, 220, 40)
      ctx.font = '13px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      ctx.fillStyle = boosting ? '#ffcc33' : 'rgba(255,255,255,0.5)'
      ctx.fillText(boosting ? '⚡ SPEED BOOST' : 'Hold click / space to boost', 18, H - 30)

      // Active power-up effects (above boost bar)
      if (player && player.alive) {
        const active = POWERUP_TYPES.filter(t => player.effects[t.id] > 0)
        if (active.length) {
          const bw = 58
          active.forEach((t, i) => {
            const bx = 10 + i * (bw + 6), by = H - 96
            ctx.fillStyle = 'rgba(0,0,0,0.55)'
            ctx.fillRect(bx, by, bw, 34)
            ctx.font = '16px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
            ctx.fillText(t.icon, bx + 18, by + 17)
            ctx.font = '11px Arial'; ctx.fillStyle = '#fff'
            ctx.fillText(Math.ceil(player.effects[t.id] / 60) + 's', bx + 42, by + 17)
          })
        }
      }

      // Timer (bottom right)
      const mins = String(Math.floor(g.timer / 60)).padStart(1, '0')
      const secs = String(g.timer % 60).padStart(2, '0')
      ctx.fillStyle = 'rgba(0,0,80,0.75)'
      ctx.fillRect(W - 110, H - 50, 100, 40)
      ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = '#aaddff'; ctx.fillText('TIME', W - 60, H - 42)
      ctx.font = `bold 20px Arial`
      ctx.fillStyle = g.timer < 30 ? '#ff4422' : '#ffffff'
      ctx.fillText(`${mins}:${secs}`, W - 60, H - 23)

      // Power-up pickup banner
      if (g.bannerTimer > 0 && g.banner) {
        const a = Math.min(1, g.bannerTimer / 20) * Math.min(1, (100 - g.bannerTimer + 20) / 20)
        ctx.fillStyle = `rgba(0,0,0,${0.72 * a})`
        ctx.fillRect(W / 2 - 150, 12, 300, 40)
        ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillStyle = g.banner.color
        ctx.fillText(`${g.banner.icon} ${g.banner.label} activated!`, W / 2, 32)
      }

      // Dead overlay
      if (g.dead) {
        ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, H)
        ctx.font = 'bold 60px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillStyle = '#ff4422'; ctx.fillText('YOU DIED', W / 2, H / 2 - 28)
        ctx.font = '22px Arial'; ctx.fillStyle = '#fff'
        ctx.fillText('Respawning…', W / 2, H / 2 + 26)
      }

      // Game over
      if (g.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, H)
        ctx.font = 'bold 54px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillStyle = '#FFD700'; ctx.fillText("TIME'S UP!", W / 2, H / 2 - 70)
        const top = g.snakes.filter(sn => sn.alive).sort((a, b) => b.score - a.score)[0]
        if (top) {
          const pal = top.pal || PAL[top.ci]
          ctx.font = 'bold 30px Arial'; ctx.fillStyle = pal.h
          ctx.fillText(`🏆 ${top.name} wins!`, W / 2, H / 2 - 15)
          ctx.font = '22px Arial'; ctx.fillStyle = '#cccccc'
          ctx.fillText(`Score: ${top.score}`, W / 2, H / 2 + 24)
        }
        ctx.font = '17px Arial'; ctx.fillStyle = 'rgba(255,255,255,0.6)'
        ctx.fillText('Click for menu', W / 2, H / 2 + 78)
      }

      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [])

  function handleClick(e) {
    const { w: W } = sizeRef.current

    if (phaseRef.current === 'menu') {
      const { h: H } = sizeRef.current
      if (packOwned.current && e.clientY > H * 0.775 && e.clientY < H * 0.775 + 34) { toggleArena(); return }
      if (e.clientX < W * 0.18) { prevSkin(); return }
      if (e.clientX > W * 0.82) { nextSkin(); return }
      selectAction()
      return
    }

    const g = stateRef.current
    if (g && g.over) {
      phaseRef.current = 'menu'
      stateRef.current = null
    }
  }

  return (
    <div className={styles.wrapper}>
      <canvas ref={canvasRef} className={styles.canvas} onClick={handleClick} />
      <Link to="/" className={styles.homeLink}>← GameHub</Link>
    </div>
  )
}
