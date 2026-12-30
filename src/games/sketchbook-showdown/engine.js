// ── Sketchbook Showdown: the fight engine ──
// Runs one boss fight or one run-and-gun level on a canvas, for 1 or 2 players.
import { setBoil, paper, blob, poly, ink, dot, eye, words, washBand, INK } from './art.js'
import { drawHero, drawGhost, SHOTS, heroById } from './heroes.js'
import { bossById } from './bosses.js'
import { RUN_LEVELS } from './levels.js'

export const W = 960, H = 540, FLOOR = 470
const GRAV = 2000, SPEED = 300, JUMP = 820
// who presses what. In 1-player games either set works for player 1.
const KEYS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space', 'KeyK'], shoot: ['KeyJ', 'KeyF'], dash: ['ShiftLeft', 'KeyL'], super: ['KeyE', 'KeyI'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['Period', 'Numpad0'], shoot: ['Slash', 'Numpad1'], dash: ['Comma', 'Numpad2'], super: ['Quote', 'Numpad3'] },
]

export function createFight(canvas, opts) {
  const g = canvas.getContext('2d')
  const mode = opts.mode, boss = mode === 'boss' ? bossById(opts.bossId) : null
  const level = mode === 'run' ? RUN_LEVELS.find(l => l.id === opts.levelId) : null
  const twoP = opts.heroes.length > 1
  const charms = opts.charms || []
  const maxHp = 3 + (charms.includes('heart') ? 1 : 0)
  const players = opts.heroes.map((id, k) => ({ k, id, color: heroById(id).color, x: 160 + k * 70, y: FLOOR, vx: 0, vy: 0, face: 1, air: false, hp: maxHp, inv: 0, cool: 0, dash: 0, dashCd: 0, airDash: true, card: 0, dead: false, ghost: null, run: 0, duck: false, aim: [1, 0], shot: opts.shots[k] || 'spark', jumpHeld: false, bops: 0 }))
  const keys = {}
  const kd = (e) => { keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'Slash', 'Quote'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape') opts.onPause?.() }
  const ku = (e) => { keys[e.code] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  const held = (p, act) => { const sets = twoP ? [KEYS[p.k]] : KEYS; return sets.some(s => s[act].some(c => keys[c])) }
  // world state
  const shots = [], bullets = [], enemies = [], warns = [], strikes = [], hazards = [], puffs = [], coins = []
  let shake = 0, t = 0, camX = 0, phase = 'intro', introT = 2.2, endT = 0, result = null, paused = false
  const B = boss ? { hp: boss.hp, max: boss.hp, phase: 0, flash: 0 } : null
  if (boss) boss.setup(B)
  const platforms = boss?.platforms || level?.platforms || []
  // run levels: enemies and coins placed in the level
  if (level) { for (const e of level.enemies) enemies.push(makeRunEnemy(e)); for (const [x, y] of level.coins) coins.push({ x, y, got: false }) }
  const G = {
    get t() { return t }, floor: FLOOR, W, H,
    target: () => { const live = players.filter(p => !p.dead); return live[Math.floor(t / 4) % Math.max(1, live.length)] || null },
    bullet: (o) => bullets.push({ life: 10, t: 0, spin: 0, ...o }),
    enemy: (o) => enemies.push({ t: 0, ...o }),
    warn: (o) => warns.push({ ...o, left: o.t }),
    strike: (x, w) => strikes.push({ x, w, life: 0.35 }),
    hazard: (x, y, r) => hazards.push([x, y, r]),
    shake: (n) => { shake = Math.max(shake, n) },
  }
  function makeRunEnemy(e) {
    if (e.kind === 'sock') return { ...e, r: 22, hp: 10, vx: -70, t: 0, draw: drawSock, update: (q, dt) => { q.t += dt; q.x += q.vx * dt; if (Math.abs(q.x - e.x) > 140) q.vx *= -1 } }
    if (e.kind === 'toast') return { ...e, r: 22, hp: 8, t: Math.random() * 2, base: e.y, draw: drawToast, update: (q, dt) => { q.t += dt; q.y = q.base - Math.abs(Math.sin(q.t * 2.6)) * 140 } }
    if (e.kind === 'plane') return { ...e, r: 20, hp: 6, t: 0, base: e.y, draw: drawPlane, update: (q, dt) => { q.t += dt; q.y = q.base + Math.sin(q.t * 3) * 40; const pl = players.find(p => !p.dead); if (pl && Math.abs(pl.x - q.x) < 600) q.x -= 130 * dt } }
    if (e.kind === 'pinkbird') return { ...e, r: 18, hp: 99, pink: true, t: 0, base: e.y, draw: drawPinkBird, update: (q, dt) => { q.t += dt; q.y = q.base + Math.sin(q.t * 2) * 20 } }
    return { ...e, r: 20, hp: 10, draw: drawSock, update: () => {} }
  }
  // ── the ground: run levels have pits ──
  const pitAt = (x) => level && level.pits.some(([a, b]) => x > a && x < b)
  const groundY = (x, y, vy) => { let gy = pitAt(x) ? 9999 : FLOOR; if (vy >= 0) for (const [px, py, pw] of platforms) if (x > px - pw / 2 && x < px + pw / 2 && y <= py + 4 && y + vy * 0.02 >= py - 30) gy = Math.min(gy, py); return gy }
  const resize = () => { const r = canvas.getBoundingClientRect(); canvas.width = W; canvas.height = H; void r }
  resize()
  // ── a hero shoots ──
  function fire(p) {
    const S = SHOTS.find(s => s.id === p.shot) || SHOTS[0]
    p.cool = S.rate
    const ax = p.aim[0], ay = p.aim[1], len = Math.hypot(ax, ay) || 1, dx = ax / len, dy = ay / len
    const ox = p.x + dx * 28, oy = p.y - (p.duck ? 30 : 46) + dy * 20
    const base = { x: ox, y: oy, life: 1.6, dmg: S.dmg, owner: p.k, kind: S.id, t: 0 }
    if (S.id === 'spark') shots.push({ ...base, vx: dx * 950, vy: dy * 950, r: 7 })
    if (S.id === 'spread') for (const a of [-0.22, 0, 0.22]) { const c = Math.cos(a), s = Math.sin(a); shots.push({ ...base, vx: (dx * c - dy * s) * 820, vy: (dx * s + dy * c) * 820, r: 6, life: 0.45 }) }
    if (S.id === 'bounce') shots.push({ ...base, vx: dx * 520, vy: dy * 520 - 180, r: 11, grav: 1400, bounce: true, life: 2 })
    if (S.id === 'homing') shots.push({ ...base, vx: dx * 600, vy: dy * 600, r: 7, homing: true, life: 2.2 })
    if (S.id === 'wave') shots.push({ ...base, vx: dx * 420, vy: dy * 420, r: 26, pierce: true, life: 1.8 })
  }
  function superShot(p) {
    if (p.card >= 5) { p.card = 0; p.mega = 1.4; p.inv = Math.max(p.inv, 1.6); G.shake(12); opts.sound?.('secret') }
    else if (p.card >= 1) { p.card -= 1; const dx = p.aim[0] || p.face, dy = p.aim[1]; const l = Math.hypot(dx, dy) || 1; shots.push({ x: p.x + dx * 30, y: p.y - 46, vx: dx / l * 700, vy: dy / l * 700, r: 22, dmg: 26, life: 1.6, owner: p.k, kind: 'ex', pierce: true, t: 0 }); opts.sound?.('boom') }
  }
  function hurt(p) {
    if (p.inv > 0 || p.dead || (p.dash > 0 && charms.includes('smoke'))) return
    p.hp--; p.inv = 1.6; G.shake(6); opts.sound?.('boom'); p.vy = -380
    if (p.hp <= 0) { p.dead = true; p.ghost = { x: p.x, y: p.y - 40 }; if (players.every(q => q.dead)) lose() }
  }
  function lose() { if (phase === 'end') return; phase = 'end'; endT = 0; result = { won: false } }
  function win() {
    if (phase === 'end') return
    phase = 'end'; endT = 0; opts.sound?.('win')
    const time = t, hpLeft = players.reduce((a, p) => a + Math.max(0, p.hp), 0), bops = players.reduce((a, p) => a + p.bops, 0)
    const score = Math.max(0, 100 - Math.max(0, time - (mode === 'boss' ? 70 : 90)) * 0.5) * 0.45 + (hpLeft / (maxHp * players.length)) * 40 + Math.min(3, bops) * 5
    const grade = score >= 88 ? 'A+' : score >= 78 ? 'A' : score >= 66 ? 'B' : score >= 52 ? 'C' : 'D'
    result = { won: true, time, grade, coins: coins.filter(c => c.got).length, bops, hpLeft }
  }
  // ── the loop ──
  let last = performance.now(), raf = 0
  function step() {
    raf = requestAnimationFrame(step)
    const now = performance.now(); let dt = Math.min(1 / 30, (now - last) / 1000); last = now
    if (paused || opts.paused?.()) dt = 0
    t += dt; setBoil(t)
    if (phase === 'intro') { introT -= dt; if (introT <= 0) phase = 'fight' }
    const live = phase === 'fight'
    // ── players ──
    for (const p of players) {
      p.inv = Math.max(0, p.inv - dt); p.cool -= dt; p.dashCd -= dt; if (p.mega > 0) p.mega -= dt
      if (charms.includes('coffee') && live) p.card = Math.min(5, p.card + dt * 0.06)
      if (p.dead) { if (p.ghost) p.ghost.y -= 26 * dt; continue }
      const L = held(p, 'left'), Rt = held(p, 'right'), U = held(p, 'up'), D = held(p, 'down')
      p.duck = D && !p.air && live
      if (p.dash > 0) { p.dash -= dt; p.x += p.face * 760 * dt; p.vy = 0; puffs.push({ x: p.x - p.face * 20, y: p.y - 30, life: 0.3, r: 10 }) }
      else {
        p.vx = live && !p.duck ? ((Rt ? 1 : 0) - (L ? 1 : 0)) * SPEED : 0
        if (p.vx) p.face = Math.sign(p.vx)
        p.x += p.vx * dt
        p.vy += GRAV * dt; p.y += p.vy * dt
      }
      p.run = p.vx ? 1 : 0
      // aim: up, up-forward, forward, and down (in the air)
      p.aim = U && (L || Rt) ? [p.face * 0.7, -0.7] : U ? [0, -1] : D && p.air ? [p.face * 0.7, 0.7] : [p.face, 0]
      const gy = groundY(p.x, p.y, p.vy)
      if (p.y >= gy && p.vy >= 0) { p.y = gy; p.vy = 0; p.air = false; p.airDash = true } else p.air = true
      if (p.y > H + 120) { hurt(p); if (!p.dead) { p.y = FLOOR - 200; p.vy = 0; p.x = level ? lastSafe(p.x) : p.x } }
      // jump / bop
      const J = held(p, 'jump')
      if (J && !p.jumpHeld && live) {
        if (!p.air) { p.vy = -JUMP; p.air = true; opts.sound?.('click') }
        else tryBop(p)
      }
      if (!J && p.vy < -300) p.vy += GRAV * dt * 0.9 // short hops when you let go
      p.jumpHeld = J
      if (held(p, 'dash') && p.dashCd <= 0 && live && (!p.air || p.airDash)) { p.dash = 0.17; p.dashCd = 0.55; if (p.air) p.airDash = false; opts.sound?.('tick') }
      if (held(p, 'shoot') && p.cool <= 0 && live) fire(p)
      if (held(p, 'super') && !p.superHeld && live) superShot(p)
      p.superHeld = held(p, 'super')
      // the camera keeps both of you on screen
      const minX = level ? camX + 30 : 30, maxX = level ? camX + W - 30 : W - 30
      p.x = Math.max(minX, Math.min(level ? (level.length - 30) : maxX, p.x))
      if (!level) p.x = Math.min(W - 30, p.x)
    }
    // a living friend can bop a ghost to bring them back
    for (const p of players) if (p.dead && p.ghost) for (const q of players) if (!q.dead && q.air && held(q, 'jump') && !q.jumpHeldGhost && Math.hypot(q.x - p.ghost.x, q.y - 40 - p.ghost.y) < 50) { p.dead = false; p.hp = 1; p.inv = 2; p.x = p.ghost.x; p.y = p.ghost.y; p.vy = -300; p.ghost = null; q.vy = -JUMP * 0.7; opts.sound?.('secret') }
    // the camera in run levels
    if (level) { const lead = Math.max(...players.filter(p => !p.dead).map(p => p.x), camX + 300); camX = Math.max(camX, Math.min(level.length - W, lead - W * 0.4)) }
    // ── the boss ──
    if (B && live) {
      boss.update(B, dt, G)
      const k = B.hp / B.max, ph = k > 0.66 ? 0 : k > 0.33 ? 1 : 2
      if (ph !== B.phase) { B.phase = ph; G.shake(14); opts.sound?.('boom') }
      B.flash = Math.max(0, B.flash - dt)
    }
    hazards.length = 0 // (bosses add their hazards again every frame)
    // ── shots ──
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt; s.life -= dt
      if (s.homing) { const tg = B ? (boss.hits(B)[0]) : nearestEnemy(s); if (tg) { const dx = tg[0] - s.x, dy = tg[1] - s.y, d = Math.hypot(dx, dy) || 1; s.vx += dx / d * 2600 * dt; s.vy += dy / d * 2600 * dt; const v = Math.hypot(s.vx, s.vy); s.vx = s.vx / v * 640; s.vy = s.vy / v * 640 } }
      if (s.grav) s.vy += s.grav * dt
      s.x += s.vx * dt; s.y += s.vy * dt
      if (s.bounce && s.y > FLOOR - s.r && s.vy > 0 && !pitAt(s.x)) { s.y = FLOOR - s.r; s.vy = -s.vy * 0.75 }
      let gone = s.life <= 0 || s.y > H + 50 || (!level && (s.x < -40 || s.x > W + 40))
      if (B && !gone && live) for (const [hx, hy, hr] of boss.hits(B)) if (Math.hypot(s.x - hx, s.y - hy) < hr + s.r) { B.hp -= s.dmg; B.flash = 0.06; for (const p of players) if (p.k === s.owner) p.card = Math.min(5, p.card + s.dmg * 0.0035); puffs.push({ x: s.x, y: s.y, life: 0.2, r: 8 }); if (!s.pierce) gone = true; else s.dmg *= 0.6; break }
      if (!gone) for (const e of enemies) if (!e.dead && !e.pink && Math.hypot(s.x - e.x, s.y - (e.y - e.r)) < e.r + s.r) { e.hp -= s.dmg; e.flash = 0.08; if (e.hp <= 0) { e.dead = true; puffs.push({ x: e.x, y: e.y - e.r, life: 0.5, r: 30 }); opts.sound?.('tick') } if (!s.pierce) gone = true; break }
      if (gone) shots.splice(i, 1)
    }
    if (B && B.hp <= 0 && live) win()
    // mega super: a giant beam that keeps hitting
    for (const p of players) if (p.mega > 0 && B && live) { B.hp -= 90 * dt; B.flash = 0.05 }
    // ── bullets (the boss's attacks) ──
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; b.t += dt; b.life -= dt; b.spin += dt * 4
      if (live || phase === 'intro') {
        if (b.grav) b.vy += b.grav * dt
        b.x += b.vx * dt; b.y += b.vy * dt
        if (b.y > FLOOR - b.r && b.vy > 0 && (b.bounce || b.onFloor)) { if (b.onFloor) b.onFloor(b); else { b.y = FLOOR - b.r; b.vy = -b.vy * b.bounce; if (Math.abs(b.vy) < 60) b.vy = 0 } }
      }
      for (const p of players) if (!p.dead && overlapsPlayer(p, b.x, b.y, b.r)) { if (b.pink && charms.includes('autobop') && Math.random() < 0.3) { b.dead = true; p.card = Math.min(5, p.card + 1); p.bops++ } else hurt(p) }
      if (b.dead || b.life <= 0 || b.y > H + 120 || b.x < -140 || b.x > (level ? level.length + 200 : W + 140) || (b.y < -200 && b.vy < 0)) bullets.splice(i, 1)
    }
    // ── enemies ──
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i]; e.flash = Math.max(0, (e.flash || 0) - dt)
      if (live && (!level || Math.abs(e.x - camX - W / 2) < W)) e.update?.(e, dt, G)
      for (const p of players) if (!p.dead && !e.dead && !e.pink && overlapsPlayer(p, e.x, e.y - e.r, e.r)) hurt(p)
      if (e.dead && !e.pink) enemies.splice(i, 1)
    }
    for (const [hx, hy, hr] of hazards) for (const p of players) if (!p.dead && overlapsPlayer(p, hx, hy, hr)) hurt(p)
    // ── warnings and lightning strikes ──
    for (let i = warns.length - 1; i >= 0; i--) { const w2 = warns[i]; if (live) w2.left -= dt; if (w2.left <= 0) { warns.splice(i, 1); w2.then?.() } }
    for (let i = strikes.length - 1; i >= 0; i--) { const s = strikes[i]; s.life -= dt; for (const p of players) if (!p.dead && Math.abs(p.x - s.x) < s.w / 2 + 10) hurt(p); if (s.life <= 0) strikes.splice(i, 1) }
    for (let i = puffs.length - 1; i >= 0; i--) { puffs[i].life -= dt; if (puffs[i].life <= 0) puffs.splice(i, 1) }
    // ── run levels: coins and the finish flag ──
    if (level && live) {
      for (const c of coins) if (!c.got) for (const p of players) if (!p.dead && Math.hypot(p.x - c.x, p.y - 40 - c.y) < 40) { c.got = true; opts.sound?.('secret') }
      if (players.some(p => !p.dead && p.x > level.length - 120)) win()
    }
    if (phase === 'end') { endT += dt; if (endT > 3.2 && result && !result.sent) { result.sent = true; opts.onEnd(result) } }
    shake = Math.max(0, shake - dt * 30)
    draw()
  }
  const lastSafe = (x) => { let s = x; while (pitAt(s) && s > 0) s -= 20; return s - 40 }
  const nearestEnemy = (s) => { let best = null, bd = 600; for (const e of enemies) { if (e.dead || e.pink) continue; const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < bd) { bd = d; best = [e.x, e.y - e.r, e.r] } } return best }
  function overlapsPlayer(p, x, y, r) {
    const h = p.duck ? 40 : 70, top = p.y - h
    const cx = Math.max(p.x - 15, Math.min(p.x + 15, x)), cy = Math.max(top, Math.min(p.y, y))
    return Math.hypot(x - cx, y - cy) < r
  }
  function tryBop(p) {
    for (const b of bullets) if (b.pink && !b.dead && Math.hypot(b.x - p.x, b.y - (p.y - 30)) < b.r + 45) { b.dead = true; bopOk(p); return }
    for (const e of enemies) if (e.pink && Math.hypot(e.x - p.x, e.y - e.r - (p.y - 30)) < e.r + 45) { bopOk(p); return }
  }
  function bopOk(p) { p.vy = -JUMP * 0.85; p.card = Math.min(5, p.card + 1); p.bops++; p.inv = Math.max(p.inv, 0.25); puffs.push({ x: p.x, y: p.y - 10, life: 0.35, r: 26, pink: true }); opts.sound?.('heart') }
  // ── drawing ──
  function draw() {
    g.save()
    if (shake) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)
    g.drawImage(paper(W, H), 0, 0)
    const sky = boss?.sky || level?.sky || ['#cfe8d8', '#eef6ea']
    washBand(g, 0, 300, sky[0], 0.55); washBand(g, 200, 200, sky[1], 0.5)
    if (level) { for (let k = 0; k < 8; k++) { const hx = ((k * 420 - camX * 0.3) % 3400 + 3400) % 3400 - 200; blob(g, hx, 400, 220, 120, '#a8d0a0', { seed: 300 + k, line: 2 }) } }
    else blob(g, 480, 470, 600, 50, 'rgba(120,150,110,0.25)', { seed: 301, line: 0, wash: false })
    g.save(); if (level) g.translate(-camX, 0)
    // the ground
    const segs = level ? groundSegments() : [[-20, W + 20]]
    for (const [a, b] of segs) { poly(g, 0, 0, [[a, FLOOR], [b, FLOOR], [b, H + 20], [a, H + 20]], level ? '#9a8a5a' : '#b8a878', { seed: 310 + a, line: 3 }); for (let x = a + 10; x < b; x += 26) ink(g, [[x, FLOOR], [x + 4, FLOOR - 8]], 2, '#4a6a3a', x) }
    for (const [px, py, pw] of platforms) { if (level && Math.abs(px - camX - W / 2) > W) continue; poly(g, px, py, [[-pw / 2, 0], [pw / 2, 0], [pw / 2 - 8, 16], [-pw / 2 + 8, 16]], boss?.id === 'cloud' ? '#e8ecf8' : '#c89a5a', { seed: 320 + px, line: 3 }) }
    if (level) { const fx = level.length - 110; ink(g, [[fx, FLOOR], [fx, FLOOR - 160]], 5); poly(g, fx + 40, FLOOR - 140, [[-40, -20], [40, 0], [-40, 20]], '#ff6ab0', { seed: 330 }); words(g, 'FINISH', fx, FLOOR - 190, 26) }
    for (const c of coins) if (!c.got) { blob(g, c.x, c.y, 13, 13, '#ffd23a', { seed: 340, line: 2.5 }); ink(g, [[c.x, c.y - 6], [c.x, c.y + 6]], 2, '#c8901a') }
    // warnings: dashed columns where something is about to hit
    for (const w2 of warns) { g.save(); g.globalAlpha = 0.35 + Math.sin(t * 20) * 0.15; g.fillStyle = '#ff3a5a'; if (w2.horizontal) g.fillRect(0, w2.y - w2.h / 2, W, w2.h); else g.fillRect(w2.x - w2.w / 2, 0, w2.w, FLOOR); g.restore() }
    for (const s of strikes) { g.save(); g.globalAlpha = s.life / 0.35; ink(g, [[s.x, 0], [s.x - 20, 120], [s.x + 15, 220], [s.x - 15, 330], [s.x + 10, FLOOR]], 14, '#ffe03a'); ink(g, [[s.x, 0], [s.x - 20, 120], [s.x + 15, 220], [s.x - 15, 330], [s.x + 10, FLOOR]], 5, '#fffdf4'); g.restore() }
    if (B) { g.save(); if (B.flash > 0) g.filter = 'brightness(1.6)'; boss.draw(g, B, G); g.restore() }
    for (const e of enemies) { if (e.dead && !e.pink) continue; g.save(); if (e.flash > 0) g.filter = 'brightness(1.7)'; e.draw(g, e, G); g.restore() }
    for (const b of bullets) b.draw(g, b)
    for (const s of shots) drawShot(s)
    for (const p of players) {
      if (p.dead) { if (p.ghost) drawGhost(g, p.ghost.x, p.ghost.y, t, p.color); continue }
      drawHero(g, p.id, { x: p.x, y: p.y, face: p.face, run: p.run, t: t + p.k, air: p.air, duck: p.duck, hurt: p.inv > 0, aim: p.aim, lookX: p.aim[0] * p.face, lookY: p.aim[1] })
      if (twoP) words(g, `P${p.k + 1}`, p.x, p.y - 112, 16, p.k ? '#5a8aff' : '#e8504a')
      if (p.mega > 0) { g.save(); g.globalAlpha = 0.85; const y0 = p.y - 46; poly(g, p.x, y0, [[0, -24], [W * p.face, -60], [W * p.face, 60], [0, 24]], '#ffe46a', { seed: 350, line: 4 }); g.restore() }
    }
    for (const f of puffs) { g.save(); g.globalAlpha = Math.min(1, f.life * 4); blob(g, f.x, f.y, f.r * (1.4 - f.life), f.r * (1.4 - f.life), f.pink ? '#ff8ac8' : '#fffdf4', { seed: 360, line: 2, wash: false }); g.restore() }
    g.restore()
    // ── the HUD: hearts and super cards ──
    players.forEach((p, k) => {
      const x0 = k ? W - 210 : 20
      poly(g, x0 + 30, 500, [[-28, -18], [28, -18], [28, 18], [-28, 18]], p.dead ? '#c8c0c0' : '#fffdf4', { seed: 400 + k, line: 3 })
      words(g, p.dead ? 'X' : `HP ${p.hp}`, x0 + 30, 500, 20, p.hp <= 1 ? '#e8304a' : INK)
      for (let c = 0; c < 5; c++) { const full = Math.min(1, Math.max(0, p.card - c)); poly(g, x0 + 80 + c * 24, 500, [[-9, -14], [9, -14], [9, 14], [-9, 14]], full >= 1 ? '#ff6ab0' : '#fffdf4', { seed: 410 + c, line: 2, wash: false }); if (full > 0 && full < 1) { g.save(); g.fillStyle = '#ff6ab0'; g.globalAlpha = 0.8; g.fillRect(x0 + 71 + c * 24, 514 - 28 * full, 18, 28 * full); g.restore() } }
    })
    if (B) { const k = Math.max(0, B.hp / B.max); poly(g, W / 2, 26, [[-200, -10], [200, -10], [200, 10], [-200, 10]], '#fffdf4', { seed: 420, line: 3, wash: false }); g.fillStyle = '#e8304a'; g.fillRect(W / 2 - 197, 18, 394 * k, 16); words(g, boss.name, W / 2, 52, 18) }
    if (phase === 'intro') { words(g, boss ? `Here comes ${boss.name}!` : level.name, W / 2, 200, 44); if (boss) words(g, `"${boss.intro}"`, W / 2, 255, 26, '#6a4a6a'); words(g, 'READY... GO!', W / 2, 320, 34, '#e8504a') }
    if (phase === 'end' && result) { words(g, result.won ? (boss ? 'KNOCKOUT!' : 'YOU MADE IT!') : 'OH NO!', W / 2, 220, 72, result.won ? '#e8504a' : '#5a5a7a'); if (result.won) words(g, `Grade ${result.grade} · ${result.time.toFixed(0)} seconds`, W / 2, 300, 30) }
    g.restore()
  }
  function groundSegments() { const segs = []; let a = -20; for (const [p1, p2] of [...level.pits].sort((x, y) => x[0] - y[0])) { segs.push([a, p1]); a = p2 } segs.push([a, level.length + 40]); return segs }
  function drawShot(s) {
    if (s.kind === 'spark') { blob(g, s.x, s.y, 9, 5, '#ffe46a', { seed: 500, line: 2, rot: Math.atan2(s.vy, s.vx), wash: false }) }
    else if (s.kind === 'spread') poly(g, s.x, s.y, [[-10, -3], [8, 0], [-10, 3]], '#ffb83a', { seed: 501, line: 2, rot: Math.atan2(s.vy, s.vx), wash: false })
    else if (s.kind === 'bounce') blob(g, s.x, s.y, 11, 11, '#5ad86a', { seed: 502, line: 2.5 })
    else if (s.kind === 'homing') { const pts = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + s.t * 8, r = k % 2 ? 4 : 9; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(g, s.x, s.y, pts, '#ffd23a', { seed: 503, line: 2, wash: false }) }
    else if (s.kind === 'wave') blob(g, s.x, s.y, 26, 18, '#5a6ad8', { seed: 504, line: 3 })
    else blob(g, s.x, s.y, 24, 18, '#ff6ab0', { seed: 505, line: 3 })
  }
  step()
  return {
    destroy() { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) },
    setPaused(v) { paused = v },
    debug: { players, B, bullets, enemies, win, get phase() { return phase } },
  }
}

// ── run-level baddies ──
function drawSock(g, e) { poly(g, e.x, e.y, [[-14, 0], [16, 0], [18, -14], [6, -16], [6, -44], [-14, -44]], '#e8f0ff', { seed: 600 }); for (let k = 0; k < 3; k++) ink(g, [[-14, -10 - k * 10], [6, -10 - k * 10]], 2, '#e8504a'); eye(g, -6, -34, 4, -1, 0, { angry: 0.8, seed: 601 }) }
function drawToast(g, e) { poly(g, e.x, e.y, [[-20, 0], [20, 0], [20, -30], [12, -40], [-12, -40], [-20, -30]], '#d8a050', { seed: 602 }); poly(g, e.x, e.y - 4, [[-15, 0], [15, 0], [15, -26], [-15, -26]], '#f4dca0', { seed: 603, line: 1.5 }); eye(g, e.x - 6, e.y - 22, 4, 0, 1, { seed: 604 }); eye(g, e.x + 6, e.y - 22, 4, 0, 1, { seed: 605 }) }
function drawPlane(g, e) { poly(g, e.x, e.y, [[-26, -6], [22, 0], [-26, 8], [-14, 0]], '#fffdf4', { seed: 606 }); ink(g, [[-14, 0], [22, 0]], 1.5) }
function drawPinkBird(g, e) { blob(g, e.x, e.y - 18, 18, 14, '#ff6ab0', { seed: 607 }); dot(g, e.x + 8, e.y - 22, 3); poly(g, e.x + 18, e.y - 18, [[0, -3], [10, 0], [0, 3]], '#ffb02a', { seed: 608 }) }
