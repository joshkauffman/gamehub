// ── The Game ───────────────────────────────────────────────────────────
// Designed by a 6-year-old: "a game where it's a game and you play a game".
// You're a kid in a room. There's a TV. You play a game on it — and in that
// game there's a kid in a room with a TV, playing a game… Every game down
// looks older (modern → 16-bit → 8-bit → handheld → black & white → text
// symbols → a text adventure → just a button) and then it starts again,
// deeper. You can't win. It's just a game.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './TheGame.module.css'
import { earn } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const SAVE_KEY = 'the-game-v1'
const STYLES = ['modern', 'bit16', 'bit8', 'handheld', 'bw', 'ascii', 'text', 'button']
const STYLE_NAME = { modern: 'A Game', bit16: 'A Game (16-bit)', bit8: 'A Game (8-bit)', handheld: 'A Game (Pocket Edition)', bw: 'A Game (Black & White)', ascii: 'A Game (made of letters)', text: 'A Game (text adventure)', button: 'A Game' }
const styleOf = (level) => STYLES[(level - 1) % STYLES.length]
const RES = { modern: [640, 360], bit16: [320, 180], bit8: [160, 90], handheld: [160, 90], bw: [128, 72], ascii: [640, 360], text: [640, 360], button: [640, 360] }
const W = 320, H = 180, FLOOR = 160 // the room, in "room units"

// colours by what they are, then squashed into each style's palette
const BASE = { wall: '#c8a8e8', wall2: '#b898d8', floor: '#8a5a3a', floorLine: '#6a4028', bed: '#e04a6a', sheet: '#f0f0ff', wood: '#a0703a', woodDark: '#6a4020', tv: '#2a2a32', screen: '#1a1a22', window: '#8ad8ff', frame: '#ffffff', sky: '#bfe8ff', poster: '#ffe14a', star: '#ffd21a', cat: '#ff9a3a', skin: '#f2c8a0', lamp: '#fff2a0', rug: '#4ab8a8', text: '#1a1a1a' }
const SHIRTS = ['#3a8aff', '#ff5a3a', '#3ac84a', '#ffb81a', '#b84aff', '#ff4ab8', '#1ac8c8', '#888888']
const GB = ['#0f380f', '#306230', '#8bac0f', '#9bbc0f']
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255 }
const quant = (hex, steps) => { const n = parseInt(hex.slice(1), 16), q = (v) => Math.round(Math.round(v / 255 * (steps - 1)) * 255 / (steps - 1)); return `rgb(${q((n >> 16) & 255)},${q((n >> 8) & 255)},${q(n & 255)})` }
function palette(style, level) {
  const out = {}
  for (const [k, v] of Object.entries(BASE)) {
    if (style === 'handheld') out[k] = GB[Math.min(3, Math.floor(lum(v) * 4))]
    else if (style === 'bw') out[k] = lum(v) > 0.5 ? '#ffffff' : '#000000'
    else if (style === 'bit8') out[k] = quant(v, 3)
    else if (style === 'bit16') out[k] = quant(v, 6)
    else out[k] = v
  }
  const shirt = SHIRTS[(level - 1) % SHIRTS.length]
  out.shirt = style === 'handheld' ? GB[1] : style === 'bw' ? '#000000' : style === 'bit8' ? quant(shirt, 3) : style === 'bit16' ? quant(shirt, 6) : shirt
  out.wall = style === 'modern' || style === 'bit16' ? quant(['#c8a8e8', '#a8d8e8', '#e8d0a8', '#c8e8a8', '#e8a8c8'][(level - 1) % 5], style === 'bit16' ? 6 : 256) : out.wall
  return out
}

// ── one level of the game ──
function makeLevel(level) {
  const tvHigh = level % 3 === 2 // sometimes the TV is up on the high shelf
  return {
    level, style: styleOf(level),
    p: { x: 150, y: FLOOR, vx: 0, vy: 0, ground: true, face: 1, sit: false },
    tv: tvHigh ? { x: 252, y: 96, w: 44, h: 30 } : { x: 246, y: 128, w: 50, h: 32 },
    plats: [{ x0: 14, x1: 92, y: 140, bed: true }, { x0: 104, x1: 162, y: 128 }, tvHigh ? { x0: 236, x1: 306, y: 98 } : { x0: 236, x1: 306, y: 130 }, { x0: 176, x1: 218, y: 112 }],
    stars: [[40, 120], [130, 110], [196, 92], [290, tvHigh ? 78 : 112], [178, 150]].map(([x, y]) => ({ x, y, got: false })),
    cat: { x: 70, dir: 1, t: 0, pet: 0 }, lamp: true, t: 0, points: 0, said: 0,
    // the text adventure
    text: ['You are in a room.', 'There is a TV. On the TV, there is a game.', 'There is a cat. The cat is looking at you.'], choice: 0,
  }
}

function drawRoom(ctx, L, res) {
  const [rw, rh] = res, sx = rw / W, sy = rh / H, P = palette(L.style, L.level), t = L.t
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(w * sx), Math.ceil(h * sy)) }
  ctx.imageSmoothingEnabled = false
  R(0, 0, W, FLOOR, L.lamp ? P.wall : P.wall2)
  for (let i = 0; i < 8; i++) R(i * 40 + 20, 0, 2, FLOOR, P.wall2) // wallpaper stripes
  R(0, FLOOR, W, H - FLOOR, P.floor); for (let i = 0; i < 8; i++) R(i * 44, FLOOR + 6, 30, 1, P.floorLine)
  R(100, FLOOR + 2, 90, 10, P.rug)
  // window, poster
  R(30, 30, 50, 40, P.frame); R(33, 33, 44, 34, P.sky); R(54, 30, 2, 40, P.frame); R(30, 49, 50, 2, P.frame)
  R(120, 34, 34, 46, P.poster); R(124, 40, 26, 4, P.text); R(124, 48, 20, 2, P.text); R(124, 54, 24, 2, P.text) // a poster for "THE GAME"
  // bed
  R(14, 140, 78, 20, P.bed); R(14, 136, 78, 8, P.sheet); R(14, 128, 8, 32, P.woodDark); R(18, 132, 16, 6, P.frame)
  // desk + lamp
  R(104, 128, 58, 6, P.wood); R(108, 134, 4, 26, P.woodDark); R(154, 134, 4, 26, P.woodDark)
  R(140, 116, 3, 12, P.text); R(134, 110, 15, 6, L.lamp ? P.lamp : P.woodDark)
  // shelf (a step up)
  R(176, 112, 42, 4, P.wood)
  // TV stand + TV
  const tv = L.tv
  if (tv.y > 110) { R(236, 130, 70, 4, P.wood); R(240, 134, 62, 26, P.woodDark); R(246, 142, 50, 2, P.wood) } // a dresser
  else { R(236, 98, 70, 4, P.wood); R(250, 102, 4, 18, P.woodDark); R(290, 102, 4, 18, P.woodDark) } // a high shelf
  R(tv.x - tv.w / 2 - 3, tv.y - tv.h - 3, tv.w + 6, tv.h + 6, P.tv)
  L.screen = { x: (tv.x - tv.w / 2) * sx, y: (tv.y - tv.h) * sy, w: tv.w * sx, h: tv.h * sy }
  R(tv.x - tv.w / 2, tv.y - tv.h, tv.w, tv.h, P.screen)
  // stars (they don't do anything)
  for (const s of L.stars) if (!s.got) { R(s.x - 3, s.y - 3 + Math.sin(t * 3 + s.x) * 1.5, 6, 6, P.star) }
  // the cat
  const c = L.cat; R(c.x - 8, FLOOR - 8, 16, 8, P.cat); R(c.x + (c.dir > 0 ? 6 : -10), FLOOR - 12, 6, 6, P.cat); R(c.x + (c.dir > 0 ? -12 : 8), FLOOR - 12 + Math.sin(t * 6) * 2, 3, 8, P.cat)
  // you
  const p = L.p, bob = p.ground && Math.abs(p.vx) > 1 ? Math.abs(Math.sin(t * 14)) * 1.5 : 0
  R(p.x - 5, p.y - 26 - bob, 10, 10, P.skin) // head
  R(p.x - 6, p.y - 16 - bob, 12, 10, P.shirt) // shirt
  R(p.x - 5, p.y - 6, 4, 6, P.text); R(p.x + 1, p.y - 6, 4, 6, P.text) // legs
  R(p.x + (p.face > 0 ? 1 : -3), p.y - 23 - bob, 2, 2, P.text) // eye
}

// the same room, made of letters
function drawAscii(ctx, L, res) {
  const [rw, rh] = res, cols = 64, rows = 22, cw = rw / cols, ch = rh / rows
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, rw, rh); ctx.font = `bold ${Math.floor(ch * 0.95)}px monospace`; ctx.textBaseline = 'top'
  const grid = Array.from({ length: rows }, () => Array(cols).fill(' '))
  const put = (x, y, s) => { const c = Math.floor(x / W * cols), r = Math.floor(y / H * rows); for (let i = 0; i < s.length; i++) if (r >= 0 && r < rows && c + i >= 0 && c + i < cols) grid[r][c + i] = s[i] }
  for (let c = 0; c < cols; c++) { grid[rows - 3][c] = '='; grid[0][c] = '-' }
  put(14, 140, '[~~~~~~~~~~~~~]'); put(104, 128, '#=========#'); put(176, 112, '_______'); put(L.tv.x - 24, L.tv.y - 30, '+------+'); put(L.tv.x - 24, L.tv.y - 18, '|GAME..|'); put(L.tv.x - 24, L.tv.y - 6, '+------+')
  put(120, 40, 'THE'); put(120, 52, 'GAME'); put(30, 36, '+--+'); put(30, 48, '|  |'); put(30, 60, '+--+')
  for (const s of L.stars) if (!s.got) put(s.x, s.y, '*')
  put(L.cat.x - 6, FLOOR - 8, L.cat.dir > 0 ? '=^.^=' : '=^.^=')
  put(L.p.x - 4, L.p.y - 22, ' o '); put(L.p.x - 4, L.p.y - 12, '/|\\'); put(L.p.x - 4, L.p.y - 4, '/ \\')
  grid.forEach((row, r) => { ctx.fillStyle = r === rows - 3 ? '#3a3' : '#3f3'; ctx.fillText(row.join(''), 0, r * ch) })
  L.screen = { x: (L.tv.x - 20) / W * rw, y: (L.tv.y - 26) / H * rh, w: 40 / W * rw, h: 22 / H * rh }
}
const TEXT_CHOICES = ['> play the game', '> pet the cat', '> look at the TV', '> jump on the bed']
function drawText(ctx, L, res) {
  const [rw, rh] = res
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, rw, rh); ctx.font = `${Math.floor(rh / 18)}px monospace`; ctx.textBaseline = 'top'
  ctx.fillStyle = '#ddd'; L.text.slice(-6).forEach((line, i) => ctx.fillText(line, 24, 24 + i * rh / 14))
  TEXT_CHOICES.forEach((c, i) => { ctx.fillStyle = i === L.choice ? '#ffe14a' : '#8f8'; ctx.fillText((i === L.choice ? '▶ ' : '  ') + `${i + 1}. ${c}`, 24, rh * 0.62 + i * rh / 12) })
  if (Math.floor(L.t * 2) % 2) { ctx.fillStyle = '#ddd'; ctx.fillRect(24, rh - 36, 14, 4) }
  L.screen = { x: rw * 0.7, y: rh * 0.1, w: rw * 0.22, h: rh * 0.2 }
  ctx.strokeStyle = '#555'; ctx.strokeRect(L.screen.x, L.screen.y, L.screen.w, L.screen.h); ctx.fillStyle = '#555'; ctx.font = `${Math.floor(rh / 30)}px monospace`; ctx.fillText('(the TV)', L.screen.x, L.screen.y + L.screen.h + 4)
}
function drawButton(ctx, L, res) {
  const [rw, rh] = res
  ctx.fillStyle = '#f4f4f4'; ctx.fillRect(0, 0, rw, rh)
  const bw = rw * 0.36, bh = rh * 0.18, bx = rw / 2 - bw / 2, by = rh / 2 - bh / 2
  ctx.fillStyle = '#ccc'; ctx.fillRect(bx + 6, by + 6, bw, bh); ctx.fillStyle = L.hover ? '#4a8aff' : '#3a7aef'; ctx.fillRect(bx, by, bw, bh)
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.floor(bh * 0.32)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Play a game', rw / 2, rh / 2); ctx.textAlign = 'left'
  ctx.fillStyle = '#999'; ctx.font = `${Math.floor(rh / 26)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('(this is the whole game)', rw / 2, by + bh + rh * 0.06); ctx.textAlign = 'left'
  L.screen = { x: bx, y: by, w: bw, h: bh }
}
function drawLevel(ctx, L) {
  const res = RES[L.style]
  if (L.style === 'ascii') drawAscii(ctx, L, res)
  else if (L.style === 'text') drawText(ctx, L, res)
  else if (L.style === 'button') drawButton(ctx, L, res)
  else drawRoom(ctx, L, res)
}

// ── moving around a room ──
function stepRoom(L, k, dt, say) {
  const p = L.p
  L.t += dt
  const want = (k.right ? 1 : 0) - (k.left ? 1 : 0)
  if (want) p.face = want
  p.vx += (want * 70 - p.vx) * Math.min(1, dt * 10)
  if (k.jump && p.ground) { const onBed = p.x > 14 && p.x < 92 && Math.abs(p.y - 140) < 1; p.vy = onBed ? -155 : -126; p.ground = false; if (onBed) say('BOING!') }
  p.vy += 320 * dt
  const ny = p.y + p.vy * dt
  p.x = Math.max(6, Math.min(W - 6, p.x + p.vx * dt))
  p.ground = false
  if (ny >= FLOOR) { p.y = FLOOR; p.vy = 0; p.ground = true }
  else { let landed = false; if (p.vy > 0) for (const pl of L.plats) if (p.x > pl.x0 && p.x < pl.x1 && p.y <= pl.y && ny >= pl.y) { p.y = pl.y; p.vy = 0; p.ground = true; landed = true } if (!landed) p.y = ny }
  for (const s of L.stars) if (!s.got && Math.abs(s.x - p.x) < 8 && Math.abs(s.y - (p.y - 12)) < 16) { s.got = true; L.points++; say(`+1 point! (Points don't do anything.)`) }
  const c = L.cat; c.t += dt; if (c.pet > 0) c.pet -= dt; else { c.x += c.dir * 14 * dt; if (c.x > 220 || c.x < 30 || Math.random() < dt * 0.2) c.dir *= -1 }
  if (k.use) {
    if (Math.abs(c.x - p.x) < 16 && p.y > FLOOR - 4) { c.pet = 2; say(['Meow.', 'Purrrr.', 'The cat is also playing a game.', 'Mrrp?'][Math.floor(Math.random() * 4)]); return 'cat' }
    if (Math.abs(141 - p.x) < 14 && p.y <= 129) { L.lamp = !L.lamp; say(L.lamp ? 'Click. Light!' : 'Click. Dark!'); return 'lamp' }
  }
  return null
}
const nearTv = (L) => { const p = L.p; return Math.abs(L.tv.x - p.x) < L.tv.w / 2 + 10 && Math.abs(L.tv.y - p.y) < 8 }

function loadSave() { try { return { deepest: 0, lost: 0, ...JSON.parse(localStorage.getItem(SAVE_KEY)) } } catch { return { deepest: 0, lost: 0 } } }
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

let actx = null
const beep = (f, d = 0.1, type = 'square', vol = 0.05, slide = 0) => { try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02) } catch { /* no sound */ } }

export default function TheGame() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  if (screen === 'title') return (
    <div className={styles.page}><div className={styles.title}>
      <div className={styles.tvs}><span>📺</span><span>📺</span><span>📺</span></div>
      <h1 className={styles.logo}>THE GAME</h1>
      <p className={styles.tag}>It's a game. You play a game.</p>
      <button className={styles.bigBtn} onClick={() => setScreen('play')}>Play the game</button>
      <div className={styles.controls}>← → / A D walk · SPACE jump · E use (the TV, the cat, the lamp) · ESC stop playing</div>
      {save.deepest > 0 && <p className={styles.small}>Deepest game you've played: game #{save.deepest} · times you lost The Game: {save.lost}</p>}
      <p className={styles.small}>🏆 You can't win.</p>
      <Link className={styles.back} to="/">← Back to GameHub</Link>
    </div></div>
  )
  return <Play save={save} setSave={setSave} onQuit={() => setScreen('lost')} lost={screen === 'lost'} onTitle={() => setScreen('title')} />
}

function Play({ save, setSave, onQuit, lost, onTitle }) {
  const ref = useRef(null), stateRef = useRef(null)
  const [hud, setHud] = useState({ level: 1, points: 0, msg: null, near: false, total: 0 })
  useEffect(() => {
    if (lost) return
    const c = ref.current, ctx = c.getContext('2d')
    const off = {} // an offscreen canvas for each style
    const canvasFor = (key) => { if (!off[key]) { const o = document.createElement('canvas'); [o.width, o.height] = RES[key.split('_')[0]]; off[key] = o } return off[key] }
    const preview = document.createElement('canvas')
    const S = stateRef.current = { stack: [makeLevel(1)], zoom: null, msg: null, msgT: 0, total: 0 }
    const say = (m) => { S.msg = m; S.msgT = 2.2 }
    if (UNLOCK_ALL) window.__tg = S // localhost: handy for testing
    const keys = {}, pressed = {}
    const kd = (e) => { const k = e.key.toLowerCase(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (!keys[k]) pressed[k] = true; keys[k] = true }
    const ku = (e) => { keys[e.key.toLowerCase()] = false }
    let click = null
    const md = (e) => { const r = c.getBoundingClientRect(); click = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); c.addEventListener('mousedown', md)
    let raf = 0, last = performance.now(), prevT = 0, hudT = 0
    const enter = () => { const L = S.stack[S.stack.length - 1]; if (S.zoom) return; S.zoom = { dir: 1, t: 0, from: L }; beep(220, 1.1, 'sine', 0.06, 600) }
    const leave = () => { if (S.zoom) return; if (S.stack.length === 1) { onQuit(); return } S.zoom = { dir: -1, t: 0 }; beep(800, 0.9, 'sine', 0.06, -500) }
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const L = S.stack[S.stack.length - 1]
      const k = { left: keys.arrowleft || keys.a, right: keys.arrowright || keys.d, jump: pressed[' '] || pressed.arrowup || pressed.w, use: pressed.e || pressed.enter }
      if (pressed.escape) leave()
      if (!S.zoom) {
        if (L.style === 'text') {
          L.t += dt
          if (pressed.arrowdown || pressed.s) L.choice = (L.choice + 1) % 4; if (pressed.arrowup || pressed.w) L.choice = (L.choice + 3) % 4
          let pick = pressed.enter || pressed[' '] || pressed.e ? L.choice : null; for (let i = 1; i <= 4; i++) if (pressed[String(i)]) pick = i - 1
          if (click) { const cy = click.y; for (let i = 0; i < 4; i++) if (cy > 0.62 + i / 12 - 0.01 && cy < 0.62 + (i + 1) / 12 - 0.01) pick = i }
          if (pick != null) { L.choice = pick; beep(500, 0.05); const out = [`You play the game. You are now in a game.`, 'You pet the cat. The cat is a cat. It is a good cat.', 'On the TV there is a game. In the game, there is a TV.', 'You jump on the bed. Boing. Nothing happens. It was fun.'][pick]; L.text.push(TEXT_CHOICES[pick], out); if (pick === 0) enter() }
        } else if (L.style === 'button') {
          L.t += dt
          if (click && click.x > 0.32 && click.x < 0.68 && click.y > 0.41 && click.y < 0.59) { beep(660, 0.08); enter() }
          if (pressed.e || pressed.enter || pressed[' ']) enter()
        } else {
          const r = stepRoom(L, k, dt, say)
          if (!r && k.use && nearTv(L)) enter()
          if (k.jump) beep(400, 0.08, 'triangle', 0.04, 300)
        }
      }
      for (const key in pressed) delete pressed[key]
      click = null
      if (S.msgT > 0) S.msgT -= dt
      // render the current game into its own (low-res) canvas
      const oc = canvasFor(L.style), octx = oc.getContext('2d'); drawLevel(octx, L)
      // the TV shows a live picture of the game inside it
      const next = L.next ||= makeLevel(L.level + 1)
      prevT -= dt
      if (prevT <= 0) { prevT = 0.12; next.t += 0.12; const pc = canvasFor(next.style + '_p'); [pc.width, pc.height] = RES[next.style]; drawLevel(pc.getContext('2d'), next); preview.width = pc.width; preview.height = pc.height; preview.getContext('2d').drawImage(pc, 0, 0) }
      if (L.screen && L.style !== 'text') { octx.imageSmoothingEnabled = false; octx.drawImage(preview, L.screen.x, L.screen.y, L.screen.w, L.screen.h) }
      if (L.screen && L.style === 'text') { octx.globalAlpha = 0.6; octx.drawImage(preview, L.screen.x, L.screen.y, L.screen.w, L.screen.h); octx.globalAlpha = 1 }
      ctx.imageSmoothingEnabled = false
      const CW = c.width, CH = c.height
      // zooming into (or out of) the TV
      if (S.zoom) {
        S.zoom.t += dt / 1.2
        const e = Math.min(1, S.zoom.t), ease = e * e * (3 - 2 * e)
        const outer = S.zoom.dir > 0 ? L : S.stack[S.stack.length - 2], inner = S.zoom.dir > 0 ? next : L
        const ocv = canvasFor(outer.style); drawLevel(ocv.getContext('2d'), outer)
        const icv = canvasFor(inner.style + '_z'); [icv.width, icv.height] = RES[inner.style]; drawLevel(icv.getContext('2d'), inner)
        const k2 = S.zoom.dir > 0 ? ease : 1 - ease, [rw, rh] = RES[outer.style], s = outer.screen
        const sx = s.x / rw * CW, sy = s.y / rh * CH, sw = s.w / rw * CW, sh = s.h / rh * CH
        const scale = 1 + k2 * (CW / sw - 1)
        ctx.save(); ctx.translate(CW / 2, CH / 2); ctx.scale(scale, scale); ctx.translate(-(sx + sw / 2), -(sy + sh / 2))
        ctx.drawImage(ocv, 0, 0, CW, CH); ctx.drawImage(icv, sx, sy, sw, sh); ctx.restore()
        if (e >= 1) {
          if (S.zoom.dir > 0) { next.p.x = 150; S.stack.push(next); L.next = null; S.total++; const lvl = next.level; setSave(sv => { const n = { ...sv, deepest: Math.max(sv.deepest, lvl) }; writeSave(n); return n }); if (lvl === 10) earn('the-game-10', 20); say(lvl % 8 === 1 ? `Game #${lvl}. It's games all the way down.` : `You are now playing ${STYLE_NAME[next.style]}. (Game #${lvl})`) }
          else { S.stack.pop(); say(`Back to game #${S.stack[S.stack.length - 1].level}.`) }
          S.zoom = null
        }
      } else ctx.drawImage(oc, 0, 0, CW, CH)
      hudT -= dt; if (hudT <= 0) { hudT = 0.1; const top = S.stack[S.stack.length - 1]; setHud({ level: top.level, style: top.style, points: S.stack.reduce((a, l) => a + l.points, 0), msg: S.msgT > 0 ? S.msg : null, near: !S.zoom && top.style !== 'text' && top.style !== 'button' && nearTv(top), total: S.total }) }
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); c.removeEventListener('mousedown', md) }
  }, [lost]) // eslint-disable-line react-hooks/exhaustive-deps

  if (lost) return (
    <div className={styles.page}><div className={styles.title}>
      <h1 className={styles.logo}>YOU LOST<br />THE GAME</h1>
      <p className={styles.tag}>You stopped playing the game. You can't win The Game… but you can lose it. You just did.</p>
      <LostOnce setSave={setSave} />
      <div className={styles.row}><button className={styles.bigBtn} onClick={onTitle}>Play again</button><Link className={styles.btn} to="/">GameHub</Link></div>
    </div></div>
  )
  return (
    <div className={styles.page}>
      <div className={styles.hud}>
        <span>🎮 Game #{hud.level}: <b>{STYLE_NAME[hud.style] || 'A Game'}</b></span>
        <span>⭐ Points: {hud.points} <small>(they don't do anything)</small></span>
        <span className={styles.cant}>🏆 You can't win.</span>
      </div>
      <canvas ref={ref} width={960} height={540} className={styles.canvas} />
      {hud.near && <div className={styles.prompt}><kbd>E</kbd> play the game on the TV</div>}
      {hud.msg && <div className={styles.msg}>{hud.msg}</div>}
      <div className={styles.depth}>{Array.from({ length: Math.min(hud.level, 30) }, (_, i) => <span key={i} style={{ opacity: 0.35 + 0.65 * (i + 1) / Math.min(hud.level, 30) }}>📺</span>)}{hud.level > 30 && <b> +{hud.level - 30}</b>}<small> ESC: stop playing this game</small></div>
    </div>
  )
}
function LostOnce({ setSave }) { useEffect(() => { setSave(sv => { const n = { ...sv, lost: sv.lost + 1 }; writeSave(n); return n }); beep(300, 0.4, 'sawtooth', 0.05, -200) }, []); return null } // eslint-disable-line react-hooks/exhaustive-deps
