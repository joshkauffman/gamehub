// ── Sketchbook Showdown: the fight engine ──
// Runs one boss fight or one run-and-gun level on a canvas, for 1 or 2 players.
import { setBoil, paper, blob, poly, ink, dot, eye, words, washBand, burst, INK } from './art.js'
import { drawBackdrop } from './backdrops.js'
import { FORMS } from './forms.js'
import { TRICKS } from './tricks.js'
import { drawHero, drawGhost, SHOTS, heroById, SUPERS } from './heroes.js'
import { bossById } from './bosses.js'
import { RUN_LEVELS } from './levels.js'

export const W = 960, H = 540, FLOOR = 470
const GRAV = 2000, SPEED = 300, JUMP = 820
// who presses what. In 1-player games either set works for player 1.
const KEYS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space', 'KeyK'], shoot: ['KeyJ', 'KeyF'], dash: ['ShiftLeft', 'KeyL'], super: ['KeyE', 'KeyI'], lock: ['KeyC', 'KeyO'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['Period', 'Numpad0'], shoot: ['Slash', 'Numpad1'], dash: ['Comma', 'Numpad2'], super: ['Quote', 'Numpad3'], lock: ['Semicolon', 'Numpad4'] },
]

export function createFight(canvas, opts) {
  const g = canvas.getContext('2d')
  const mode = opts.mode, boss = mode === 'boss' ? bossById(opts.bossId) : null
  const level = mode === 'run' ? RUN_LEVELS.find(l => l.id === opts.levelId) : null
  const twoP = opts.heroes.length > 1
  const charms = opts.charms || []
  const maxHp = 3 + (charms.includes('heart') ? 1 : 0)
  const startCards = charms.includes('pearl') ? 2 : 0, runSpeed = charms.includes('fins') ? 1.2 : 1
  const players = opts.heroes.map((id, k) => ({ k, id, color: heroById(id).color, x: 160 + k * 70, y: FLOOR, vx: 0, vy: 0, face: 1, air: false, hp: maxHp, inv: 0, cool: 0, dash: 0, dashCd: 0, airDash: true, card: startCards, dead: false, ghost: null, run: 0, duck: false, aim: [1, 0], shot: opts.shots[k] || 'spark', jumpHeld: false, bops: 0, supers: 0, sx: 1, sy: 1, jumps: 0 }))
  const keys = {}
  const kd = (e) => { keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'Slash', 'Quote'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape') opts.onPause?.() }
  const ku = (e) => { keys[e.code] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  const held = (p, act) => { const sets = twoP ? [KEYS[p.k]] : KEYS; return sets.some(s => s[act].some(c => keys[c])) }
  // world state
  const shots = [], bullets = [], enemies = [], warns = [], strikes = [], hazards = [], puffs = [], coins = []
  let shake = 0, t = 0, camX = 0, phase = boss ? 'card' : 'intro', introT = 1.6, cardT = 2.6, endT = 0, result = null, paused = false, freeze = 0, trap = 0, flashT = 0, phaseText = null
  const expert = !!opts.expert
  const parts = [] // sparks and bits that fly out when things get hit
  const BOSS_HP = boss ? Math.round(boss.hp * (expert ? 1.35 : 1)) : 0
  const B = boss ? { hp: BOSS_HP, max: BOSS_HP, phase: 0, flash: 0 } : null
  // bosses are drawn bigger than they were first made, and grow each phase (flying ones a bit less)
  const FORM = boss ? FORMS[boss.id] : null, FLY = !!boss?.fly || !!level?.swim
  const WET = !!boss?.underwater || !!level?.underwater, GRV = WET ? GRAV * 0.78 : GRAV // under the sea, jumps are floatier
  let SCALE = FLY || boss?.noGrow ? 1 : 1.18
  // how tall the boss is, so growing never pushes its head off the top of the screen
  let TALL = 0
  const scaleWant = () => {
    if (boss.noGrow) return 1
    if (FLY) return 1 + B.phase * 0.12
    const want = 1.18 + B.phase * 0.14
    if (B.y < 300) return want // bosses up in the sky have room to grow
    if (!TALL) TALL = Math.max(200, ...boss.hits(B).map(([, y, r]) => B.y - y + r)) + 60
    return Math.min(want, Math.max(1, (B.y - 30) / TALL))
  }
  const bossHits = () => boss.hits(B).map(([x, y, r]) => [B.x + (x - B.x) * SCALE, B.y + (y - B.y) * SCALE, r * SCALE])
  // arena changes: cracks in the floor, darkness, wind
  const cracks = [] // { x, w, warm (seconds until it burns) }
  let dark = 0, wind = 0, windT = 0, gust = null, minionT = 4, darkCanvas = null
  if (boss) boss.setup(B)
  // ── the boss's trick (see tricks.js) ──
  const TRICK = boss ? TRICKS[boss.id] : null
  const TR = { open: 0, targets: [] }
  function spawnTargets() { TR.targets = TRICK.targets.map(o => ({ ...o, r: o.r || 24, hp: o.hp || 14, a: o.a || 0, flash: 0, px: 0, py: 0 })); placeTargets(); for (const tg of TR.targets) puffs.push({ x: tg.px, y: tg.py, life: 0.5, r: 30 }) }
  function placeTargets() { for (const tg of TR.targets) { if (tg.attach) { tg.px = B.x + tg.x * SCALE; tg.py = B.y + tg.y * SCALE } else if (tg.orbit) { tg.px = B.x + Math.cos(tg.a) * tg.orbit.r; tg.py = B.y + tg.orbit.cy + Math.sin(tg.a) * tg.orbit.r * 0.45 } else { tg.px = tg.x; tg.py = tg.y } } }
  const shielded = () => !!TRICK && !(TR.forced > 0) && TRICK.type !== 'weak' && TRICK.type !== 'info' && (TRICK.type === 'when' ? !TRICK.open(B) : TR.open <= 0)
  const weakSpots = () => TRICK.spots(B).map(([x, y, r]) => [B.x + (x - B.x) * SCALE, B.y + (y - B.y) * SCALE, r * SCALE])
  function shieldDown() { TR.open = TRICK.openFor; phaseText = { text: 'SHIELD DOWN!', life: 1.3 }; opts.sound?.('boom'); for (let j = 0; j < 24; j++) spark(B.x, B.y - 150, ['#9ae8ff', '#fffdf4'][j % 2], 500) }
  if (TRICK?.type === 'break') spawnTargets()
  function clink(s) { spark(s.x, s.y, '#c8d8e8', 220, 3); puffs.push({ x: s.x, y: s.y, life: 0.15, r: 6 }) }
  const platforms = boss?.platforms || level?.platforms || []
  // run levels: enemies and coins placed in the level
  if (level) { for (const e of level.enemies) enemies.push(makeRunEnemy(e)); for (const [x, y] of level.coins) coins.push({ x, y, got: false }) }
  const G = {
    get t() { return t }, floor: FLOOR, W, H,
    target: () => { const live = players.filter(p => !p.dead); return live[Math.floor(t / 4) % Math.max(1, live.length)] || null },
    bullet: (o) => bullets.push({ life: 10, t: 0, spin: 0, ...o }),
    enemy: (o) => enemies.push({ t: 0, ...o }),
    warn: (o) => warns.push({ ...o, left: o.t }),
    strike: (x, w, o = {}) => strikes.push({ x, w, life: 0.35, ...o }),
    hazard: (x, y, r) => hazards.push([x, y, r]),
    shake: (n) => { shake = Math.max(shake, n) },
    gust: (vx, dur) => { gust = { vx, life: dur } },
    say: (text) => { phaseText = { text, life: 1.6 } },
  }
  function makeRunEnemy(e) {
    if (e.kind === 'sock') return { ...e, r: 22, hp: 10, vx: -70, t: 0, draw: drawSock, update: (q, dt) => { q.t += dt; q.x += q.vx * dt; if (Math.abs(q.x - e.x) > 140) q.vx *= -1 } }
    if (e.kind === 'toast') return { ...e, r: 22, hp: 8, t: Math.random() * 2, base: e.y, draw: drawToast, update: (q, dt) => { q.t += dt; q.y = q.base - Math.abs(Math.sin(q.t * 2.6)) * 140 } }
    if (e.kind === 'plane') return { ...e, r: 20, hp: 6, t: 0, base: e.y, draw: drawPlane, update: (q, dt) => { q.t += dt; q.y = q.base + Math.sin(q.t * 3) * 40; const pl = players.find(p => !p.dead); if (pl && Math.abs(pl.x - q.x) < 600) q.x -= 130 * dt } }
    if (e.kind === 'jelly') return { ...e, r: 20, hp: 8, t: Math.random() * 3, base: e.y, draw: drawJellyE, update: (q, dt) => { q.t += dt; q.y = q.base + Math.sin(q.t * 1.6) * 70 } }
    if (e.kind === 'fish') return { ...e, r: 18, hp: 6, t: 0, base: e.y, draw: drawFishE, update: (q, dt) => { q.t += dt; const pl = players.find(p => !p.dead); if (pl && Math.abs(pl.x - q.x) < 700) q.x -= 160 * dt; q.y = q.base + Math.sin(q.t * 3) * 20 } }
    if (e.kind === 'puffer') return { ...e, r: 22, hp: 14, t: 0, base: e.y, draw: drawPufferE, update: (q, dt) => { q.t += dt; q.r = 20 + Math.abs(Math.sin(q.t * 1.3)) * 18; q.y = q.base + Math.sin(q.t) * 30 } }
    if (e.kind === 'urchin') return { ...e, r: 18, hp: 30, t: 0, draw: drawUrchinE, update: (q, dt) => { q.t += dt } }
    if (e.kind === 'pinkbubble') return { ...e, r: 18, hp: 99, pink: true, t: 0, base: e.y, draw: drawPinkBubble, update: (q, dt) => { q.t += dt; q.y = q.base + Math.sin(q.t * 2) * 24 } }
    if (e.kind === 'pinkbird') return { ...e, r: 18, hp: 99, pink: true, t: 0, base: e.y, draw: drawPinkBird, update: (q, dt) => { q.t += dt; q.y = q.base + Math.sin(q.t * 2) * 20 } }
    return { ...e, r: 20, hp: 10, draw: drawSock, update: () => {} }
  }
  // ── the ground: run levels have pits ──
  const pitAt = (x) => level && level.pits.some(([a, b]) => x > a && x < b)
  // where your feet land: the floor, or the top of a platform you were above last frame (so falling fast can't skip through it)
  const groundY = (x, prevY, y, vy) => { let gy = pitAt(x) ? 9999 : FLOOR; if (vy >= 0) for (const [px, py, pw] of platforms) if (x > px - pw / 2 - 12 && x < px + pw / 2 + 12 && prevY <= py + 26 && y >= py - 30) gy = Math.min(gy, py); return gy } // (+26: a ledge helper, if your feet get close to the top you hop up onto it)
  const resize = () => { const r = canvas.getBoundingClientRect(); canvas.width = W; canvas.height = H; void r }
  resize()
  // ── a hero shoots ──
  function fire(p) {
    const S = SHOTS.find(s => s.id === p.shot) || SHOTS[0]
    p.cool = S.rate * (p.rushUntil > t ? 0.33 : 1)
    const ax = p.aim[0], ay = p.aim[1], len = Math.hypot(ax, ay) || 1, dx = ax / len, dy = ay / len
    const ox = p.x + dx * 28, oy = p.y - (p.duck ? 30 : 46) + dy * 20
    const base = { x: ox, y: oy, life: 1.6, dmg: S.dmg, owner: p.k, kind: S.id, t: 0 }
    if (S.id === 'spark') shots.push({ ...base, vx: dx * 950, vy: dy * 950, r: 7 })
    if (S.id === 'luckydice') { const n = 1 + Math.floor(Math.random() * 6); shots.push({ ...base, vx: dx * 820, vy: dy * 820 - 60, grav: 300, r: 11, face: n, dmg: n === 6 ? 16 : n * 1.8, kind: 'luckydice' }) }
    if (S.id === 'harpoon') shots.push({ ...base, vx: dx * 1250, vy: dy * 1250, r: 9, pierce: true, life: 0.9, kind: 'harpoon' })
    if (S.id === 'inkspray') for (const a of [-0.3, -0.1, 0.1, 0.3]) { const c = Math.cos(a), sn = Math.sin(a); shots.push({ ...base, vx: (dx * c - dy * sn) * (700 + Math.random() * 200), vy: (dx * sn + dy * c) * (700 + Math.random() * 200), r: 6, life: 0.34, kind: 'inkspray' }) }
    if (S.id === 'starfish') shots.push({ ...base, vx: dx * 640, vy: dy * 640 - 80, r: 12, life: 2.2, edges: true, kind: 'starfish' })
    if (S.id === 'golden') shots.push({ ...base, vx: dx * 1000, vy: dy * 1000, r: 8, kind: 'golden' })
    if (S.id === 'spread') for (const a of [-0.22, 0, 0.22]) { const c = Math.cos(a), s = Math.sin(a); shots.push({ ...base, vx: (dx * c - dy * s) * 820, vy: (dx * s + dy * c) * 820, r: 6, life: 0.45 }) }
    if (S.id === 'bounce') shots.push({ ...base, vx: dx * 520, vy: dy * 520 - 180, r: 11, grav: 1400, bounce: true, life: 2 })
    if (S.id === 'homing') shots.push({ ...base, vx: dx * 600, vy: dy * 600, r: 7, homing: true, life: 2.2 })
    if (S.id === 'wave') shots.push({ ...base, vx: dx * 420, vy: dy * 420, r: 26, pierce: true, life: 1.8 })
    if (S.id === 'laser') shots.push({ ...base, vx: dx * 1500, vy: dy * 1500, r: 6, pierce: true, life: 0.8 })
    if (S.id === 'blast') for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) { const c = Math.cos(a), s = Math.sin(a); shots.push({ ...base, vx: (dx * c - dy * s) * 900, vy: (dx * s + dy * c) * 900, r: 7, life: 0.42 }) }
    if (S.id === 'boomerang') shots.push({ ...base, vx: dx * 900, vy: dy * 900, ux: dx, uy: dy, boom: true, r: 13, pierce: true, life: 1.4 })
    if (S.id === 'zigzag') shots.push({ ...base, vx: dx * 820, vy: dy * 820, cx: ox, cy: oy, wig: 1, amp: 16, sharp: true, r: 8, life: 1.2 })
    if (S.id === 'twirl') for (const w of [1, -1]) shots.push({ ...base, vx: dx * 760, vy: dy * 760, cx: ox, cy: oy, wig: w, amp: 20, r: 6, life: 1.3 })
    if (S.id === 'bubble') shots.push({ ...base, vx: dx * 460, vy: dy * 460 - 20, float: true, r: 16, life: 2.6 })
    if (S.id === 'splitter') shots.push({ ...base, vx: dx * 700, vy: dy * 700, split: true, r: 12, life: 1.4 })
    if (S.id === 'rocket') shots.push({ ...base, vx: dx * 200, vy: dy * 200, accel: true, r: 12, life: 1.8 })
  }
  function superShot(p) {
    if (p.card >= 5) { p.card = 0; p.supers++; megaSuper(p) }
    else if (p.card >= 1) { p.card -= 1; p.supers++; const dx = p.aim[0] || p.face, dy = p.aim[1]; const l = Math.hypot(dx, dy) || 1; shots.push({ x: p.x + dx * 30, y: p.y - 46, vx: dx / l * 700, vy: dy / l * 700, r: 22, dmg: 26, life: 1.6, owner: p.k, kind: 'ex', pierce: true, t: 0 }); opts.sound?.('boom') }
  }
  function arenaChange(ph) {
    if (!FORM?.arena || FLY) return
    if (ph === 1 && !platforms.length) { platforms.push([230, 350, 130], [560, 300, 130]); B.addedPlatforms = true }
    if (ph === 2) {
      if (FORM.arena === 'cracks') for (const cx of [180, 420, 640]) cracks.push({ x: cx + (Math.random() - 0.5) * 60, w: 90, warm: 1.6 })
      if (FORM.arena === 'dark') dark = 0.01
      if (FORM.arena === 'wind') wind = 1
    }
  }
  // each hero's big super
  function megaSuper(p) {
    p.inv = Math.max(p.inv, 1.6); G.shake(14); opts.sound?.('secret'); flashT = 0.2
    phaseText = { text: SUPERS[p.id].name + '!', life: 1.4 }
    const tx = B ? B.x : camX + W * 0.7, ty = B ? B.y - 160 : 300
    if (p.id === 'bulb') p.mega = 1.4
    else if (p.id === 'scribs') for (let k = 0; k < 26; k++) shots.push({ x: tx - 160 + Math.random() * 320, y: -40 - k * 30, vx: 0, vy: 900, r: 10, dmg: 6, life: 2.5, owner: p.k, kind: 'spread', pierce: true, mega: true, t: 0 })
    else if (p.id === 'volt') for (let k = 0; k < 8; k++) setTimeout(() => { if (!B || phase !== 'fight') return; G.strike(B.x + (Math.random() - 0.5) * 120, 60); B.hp -= 14; B.flash = 0.1; G.shake(8) }, k * 160)
    else if (p.id === 'rubby') { for (const b of bullets) b.dead = true; if (B) B.hp -= 80; for (const e of enemies) if (!e.pink) e.hp = 0, e.dead = true; for (let j = 0; j < 30; j++) spark(p.x + j * 30, 300 + Math.sin(j) * 100, '#ff8ab8', 200) }
    else if (p.id === 'clocky') { freeze = 3; if (B) B.hp -= 20 }
    else if (p.id === 'splotch') { if (B) B.hp -= 100; for (let j = 0; j < 40; j++) spark(tx, ty, ['#8a5cff', '#c85aff', '#5a3aa8'][j % 3], 700, 8) }
    else if (p.id === 'stix') { trap = 3; if (B) B.hp -= 60 }
    else if (p.id === 'button') for (let k = 0; k < 30; k++) shots.push({ x: p.x, y: p.y - 50, vx: (Math.random() - 0.3) * 600 * p.face, vy: -200 - Math.random() * 400, r: 7, dmg: 4, life: 3, owner: p.k, kind: 'homing', homing: true, mega: true, t: 0 })
    else if (p.id === 'mug') { if (B) B.hp -= 95; for (let j = 0; j < 44; j++) spark(tx, ty, ['#7a4a2a', '#a8603a', '#fffdf4'][j % 3], 700, 8) }
    else if (p.id === 'marble') for (let k = 0; k < 24; k++) shots.push({ x: tx - 220 + Math.random() * 300, y: -40 - k * 26, vx: (Math.random() - 0.5) * 200, vy: 500, grav: 1400, bounce: true, r: 11, dmg: 5, life: 3, owner: p.k, kind: 'bounce', mega: true, t: 0 })
    else if (p.id === 'sock') shots.push({ x: p.x + 30, y: p.y - 60, vx: 900 * (p.face || 1), vy: 0, r: 46, dmg: 110, life: 1.6, owner: p.k, kind: 'fist', mega: true, t: 0 })
    else if (p.id === 'jelly') { G.shake(30); if (B) B.hp -= 70; for (const e of enemies) if (!e.pink) e.hp = 0, e.dead = true; for (const e of enemies) puffs.push({ x: e.x, y: e.y - 20, life: 0.5, r: 30 }) }
    else if (p.id === 'key') { TR.forced = 8; if (B) B.hp -= 30; phaseText = { text: 'UNLOCKED!', life: 1.4 } }
    else if (p.id === 'spoon') { p.rushUntil = t + 5 }
    else if (p.id === 'dice') { const n = 1 + Math.floor(Math.random() * 6); phaseText = { text: n === 6 ? 'LUCKY 6!!!' : 'You rolled a ' + n + '!', life: 1.6 }; if (B) B.hp -= n === 6 ? 170 : n * 22; for (let j = 0; j < 10 * n; j++) spark(tx, ty, ['#fffdf4', '#e8304a'][j % 2], 600, 6) }
    else if (p.id === 'shelly') shots.push({ x: p.x + 30, y: p.y - 50, vx: 760 * (p.face || 1), vy: 0, r: 40, dmg: 52, life: 2, owner: p.k, kind: 'pearl', pierce: true, mega: true, t: 0 })
    else if (p.id === 'anchor') { if (B) { G.warn({ x: B.x, w: 160, t: 0.6, then: () => { if (!B || phase !== 'fight') return; B.hp -= 120; B.flash = 0.2; G.shake(24); for (let j = 0; j < 30; j++) spark(B.x, B.y - 60, ['#8a8aa0', '#fffdf4'][j % 2], 600, 7) } }) } }
    else if (p.id === 'ducky') for (let k = 0; k < 20; k++) shots.push({ x: -40 - k * 46, y: 440 - (k % 3) * 40, vx: 520, vy: 0, r: 14, dmg: 6, life: 5, owner: p.k, kind: 'duck', pierce: true, mega: true, t: 0 })
    else if (p.id === 'bottle') for (let k = 0; k < 8; k++) shots.push({ x: p.x, y: p.y - 50, vx: (Math.random() - 0.2) * 500, vy: -300 - Math.random() * 300, r: 10, dmg: 13, life: 3, owner: p.k, kind: 'missile', homing: true, mega: true, t: 0 })
    else if (p.id === 'gummy') { for (const q of players) if (!q.dead) q.hp = Math.min(maxHp, q.hp + 1); if (B) B.hp -= 40; for (let j = 0; j < 30; j++) spark(p.x, p.y - 40, '#ff6a8a', 400, 6) }
  }
  function spark(x, y, color, speed = 300, size = 4) { const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.5 + Math.random() * 0.4, color, size: size * (0.6 + Math.random() * 0.8) }) }
  function hurt(p) {
    if (p.inv > 0 || p.dead || (p.dash > 0 && charms.includes('smoke'))) return
    p.hp--; p.inv = 1.6; G.shake(8); opts.sound?.('boom'); p.vy = -380; for (let j = 0; j < 12; j++) spark(p.x, p.y - 40, '#ff3a5a', 320)
    if (p.hp <= 0) { p.dead = true; p.ghost = { x: p.x, y: p.y - 40 }; if (players.every(q => q.dead)) lose() }
  }
  function lose() { if (phase === 'end') return; phase = 'end'; endT = 0; result = { won: false } }
  function win() {
    if (phase === 'end') return
    phase = 'end'; endT = 0; phaseText = null; opts.sound?.('win')
    const time = t, hpLeft = players.reduce((a, p) => a + Math.max(0, p.hp), 0), bops = players.reduce((a, p) => a + p.bops, 0)
    const score = Math.max(0, 100 - Math.max(0, time - (mode === 'boss' ? 70 : 90)) * 0.5) * 0.45 + (hpLeft / (maxHp * players.length)) * 40 + Math.min(3, bops) * 5
    const grade = score >= 88 ? 'A+' : score >= 78 ? 'A' : score >= 66 ? 'B' : score >= 52 ? 'C' : 'D'
    result = { won: true, time, grade, coins: coins.filter(c => c.got).length, bops, hpLeft, supers: players.reduce((a, p) => a + p.supers, 0), expert }
    for (let j = 0; j < 60; j++) spark(B ? B.x : W / 2 + camX, B ? B.y - 150 : 250, ['#ffe03a', '#ff6ab0', '#5ab8ff', '#9ae06a'][j % 4], 900, 7)
  }
  // ── the loop ──
  let last = performance.now(), raf = 0
  function step() {
    raf = requestAnimationFrame(step)
    const now = performance.now(); let dt = Math.min(1 / 30, (now - last) / 1000); last = now
    if (paused || opts.paused?.()) dt = 0
    t += dt; setBoil(t)
    if (phase === 'card') { cardT -= dt; if (cardT <= 0) phase = 'intro' }
    if (phase === 'intro') { introT -= dt; if (introT <= 0) phase = 'fight' }
    freeze = Math.max(0, freeze - dt); trap = Math.max(0, trap - dt); flashT = Math.max(0, flashT - dt)
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 900 * dt; if (q.life <= 0) parts.splice(i, 1) }
    if (phaseText) { phaseText.life -= dt; if (phaseText.life <= 0) phaseText = null }
    const live = phase === 'fight'
    // ── players ──
    for (const p of players) {
      p.inv = Math.max(0, p.inv - dt); p.cool -= dt; p.dashCd -= dt; if (p.mega > 0) p.mega -= dt
      if (charms.includes('coffee') && live) p.card = Math.min(5, p.card + dt * 0.06)
      if (p.dead) { if (p.ghost) p.ghost.y -= 26 * dt; continue }
      const L = held(p, 'left'), Rt = held(p, 'right'), U = held(p, 'up'), D = held(p, 'down')
      const lock = held(p, 'lock') && !p.air && live
      p.duck = D && !p.air && live && !lock
      if (FLY) {
        // the paper airplane: fly anywhere; hold dash to shrink small (faster, harder to hit)
        p.small = held(p, 'dash') && live
        const sp = p.small ? 420 : 330
        p.vx = live ? ((Rt ? 1 : 0) - (L ? 1 : 0)) * sp : 0; p.vy = live ? ((D ? 1 : 0) - (U ? 1 : 0)) * sp : 0
        p.x += p.vx * dt; p.y += p.vy * dt; p.face = 1; p.air = true
        p.x = level ? Math.max(camX + 40, Math.min(Math.min(level.length - 30, camX + W - 60), p.x)) : Math.max(40, Math.min(W - 60, p.x)); p.y = Math.max(70, Math.min(FLOOR + 10, p.y))
        p.aim = [1, 0]; p.run = 0
        const J2 = held(p, 'jump'); if (J2 && !p.jumpHeld && live) tryBop(p); p.jumpHeld = J2
        if (held(p, 'shoot') && p.cool <= 0 && live) { const n0 = shots.length; fire(p); for (let k = n0; k < shots.length; k++) { shots[k].y = p.y - 30 + (shots[k].y - (p.y - 46)); if (p.small) shots[k].dmg *= 0.6 } if (p.small) p.cool *= 1.3 }
        if (held(p, 'super') && !p.superHeld && live) { if (p.card >= 5) { p.card = 0; p.supers++; megaSuper(p) } else if (p.card >= 1) { p.card -= 1; p.supers++; shots.push({ x: p.x + 20, y: p.y - 20, vx: 380, vy: 60, grav: 900, r: 24, dmg: 28, life: 1.6, owner: p.k, kind: 'ex', pierce: true, t: 0 }); opts.sound?.('boom') } }
        p.superHeld = held(p, 'super')
        continue
      }
      const prevY = p.y
      if (p.dash > 0) { p.dash -= dt; p.x += p.face * 760 * dt; p.vy = 0; puffs.push({ x: p.x - p.face * 20, y: p.y - 30, life: 0.3, r: 10 }) }
      else {
        p.vx = live && !p.duck && !lock ? ((Rt ? 1 : 0) - (L ? 1 : 0)) * SPEED * runSpeed * (level?.ride ? 1.45 : 1) : 0
        if (p.vx) p.face = Math.sign(p.vx)
        if (lock && (L || Rt)) p.face = Rt ? 1 : -1
        p.x += p.vx * dt
        p.y += p.vy * dt + 0.5 * GRV * dt * dt; p.vy += GRV * dt // (exact for gravity: a jump is the same height at any frame rate)
      }
      p.run = p.vx ? 1 : 0
      // aim: up, up-forward, forward, and down (in the air)
      p.aim = U && (L || Rt) ? [p.face * 0.7, -0.7] : U ? [0, -1] : D && (L || Rt) && (p.air || lock) ? [p.face * 0.7, 0.7] : D && (p.air || lock) ? [0, 1] : [p.face, 0]
      const gy = groundY(p.x, prevY, p.y, p.vy)
      if (p.y >= gy - 0.5 && p.vy >= 0) { if (p.air && p.vy > 300) { p.sx = 1.25; p.sy = 0.75; puffs.push({ x: p.x, y: p.y - 4, life: 0.25, r: 14 }) } p.y = gy; p.vy = 0; p.air = false; p.airDash = true; p.jumps = 0 } else p.air = true
      p.sx += (1 - p.sx) * Math.min(1, dt * 12); p.sy += (1 - p.sy) * Math.min(1, dt * 12)
      if (!FLY && p.y > H + 120) { hurt(p); if (!p.dead) { p.y = FLOOR - 200; p.vy = 0; p.x = level ? lastSafe(p.x) : p.x } }
      // jump / bop
      const J = held(p, 'jump')
      if (J && !p.jumpHeld && live) {
        if (!p.air) { p.vy = -JUMP; p.air = true; p.sx = 0.8; p.sy = 1.22; opts.sound?.('click') }
        else if (!tryBop(p) && p.jumps < 1) { p.jumps++; p.vy = -JUMP * 0.82; p.sx = 0.85; p.sy = 1.15; puffs.push({ x: p.x, y: p.y, life: 0.3, r: 18 }); opts.sound?.('click') }
      }
      if (!J && p.vy < -420) p.vy += GRV * dt * 0.35 // a little shorter when you let go early (but a quick tap still reaches the platforms)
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
    if (level && level.auto) { if (live) camX = Math.min(level.length - W, camX + level.auto * dt) } // the screen keeps moving: keep up!
    else if (level) { const lead = Math.max(...players.filter(p => !p.dead).map(p => p.x), camX + 300); camX = Math.max(camX, Math.min(level.length - W, lead - W * 0.4)) }
    // ── the boss ──
    if (B && live) {
      if (freeze <= 0 && trap <= 0) boss.update(B, dt * (expert ? 1.3 : 1), G)
      const k = B.hp / B.max, ph = k > 0.66 ? 0 : k > 0.33 ? 1 : 2
      if (ph !== B.phase) { B.phase = ph; G.shake(18); flashT = 0.25; opts.sound?.('boom'); if (!boss.noPhaseText) phaseText = { text: FORM?.names?.[ph] ? FORM.names[ph] + '!' : ['', 'GRRR!', 'NOW I\'M MAD!'][ph], life: 1.6 }; arenaChange(ph); for (let j = 0; j < 26; j++) spark(B.x, B.y - 150, ['#ffe03a', '#ff6ab0', '#fffdf4'][j % 3], 520) }
      B.flash = Math.max(0, B.flash - dt)
    }
    hazards.length = 0 // (bosses add their hazards again every frame)
    if (B) SCALE += (scaleWant() - SCALE) * Math.min(1, dt * 2)
    if (TRICK && B) { if (TR.forced > 0 && live) TR.forced -= dt; if (live && TR.open > 0) { TR.open -= dt; if (TR.open <= 0 && TRICK.type === 'break') spawnTargets() } for (const tg of TR.targets) { if (tg.orbit && live) tg.a += tg.orbit.speed * dt; tg.flash = Math.max(0, tg.flash - dt) } placeTargets() }
    if (B && live && FORM && B.phase >= 1 && freeze <= 0 && trap <= 0) {
      minionT -= dt
      if (minionT <= 0) { minionT = B.phase === 2 ? 3 : 4.5; const M2 = FORM.minion; if (FLY) G.enemy({ x: 1000, y: 80 + Math.random() * 380, r: 20, hp: M2.hp, t: 0, update: (e, d2) => { e.t += d2; e.x -= M2.speed * d2; e.y += Math.sin(e.t * 3) * 60 * d2; if (e.x < -60) e.dead = true }, draw: M2.draw }); else G.enemy({ x: B.x - 140, y: FLOOR, r: 20, hp: M2.hp, t: 0, update: (e, d2) => { e.t += d2; const tg = G.target(); if (tg) e.x += Math.sign(tg.x - e.x) * M2.speed * d2; e.y = FLOOR - Math.abs(Math.sin(e.t * 8)) * 6 }, draw: M2.draw }) }
    }
    for (const c of cracks) { if (live) c.warm -= dt; if (c.warm <= 0) for (const p of players) if (!p.dead && !p.air && Math.abs(p.x - c.x) < c.w / 2) hurt(p) }
    if (dark > 0) dark = Math.min(1, dark + dt)
    if (wind && live) { windT += dt; const push = Math.sin(windT * 0.7) * 170; for (const p of players) if (!p.dead && p.dash <= 0) p.x += push * dt }
    if (gust) { gust.life -= dt; for (const p of players) if (!p.dead) p.x += gust.vx * dt; if (gust.life <= 0) gust = null }
    // ── shots ──
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt; s.life -= dt
      if (s.homing) { const live2 = TRICK?.type === 'break' && TR.open <= 0 && !s.mega ? TR.targets.filter(q => !q.dead) : [], tg = live2.length ? (([q]) => [q.px, q.py])(live2.sort((a2, b2) => Math.hypot(a2.px - s.x, a2.py - s.y) - Math.hypot(b2.px - s.x, b2.py - s.y))) : B ? (bossHits()[0]) : nearestEnemy(s); if (tg) { const dx = tg[0] - s.x, dy = tg[1] - s.y, d = Math.hypot(dx, dy) || 1; s.vx += dx / d * 2600 * dt; s.vy += dy / d * 2600 * dt; const v = Math.hypot(s.vx, s.vy); s.vx = s.vx / v * 640; s.vy = s.vy / v * 640 } }
      if (s.accel) { const v = Math.hypot(s.vx, s.vy) || 1, k = Math.min(1500, v * (1 + 3.5 * dt)) / v; s.vx *= k; s.vy *= k; if (Math.random() < 0.5) puffs.push({ x: s.x - s.vx * 0.02, y: s.y - s.vy * 0.02, life: 0.25, r: 7 }) }
      if (s.float) { s.vy -= 55 * dt; s.vx *= 1 - 0.25 * dt }
      if (s.boom && s.t > 0.3) { s.vx -= s.ux * 2600 * dt; s.vy -= s.uy * 2600 * dt }
      if (s.grav) s.vy += s.grav * dt
      if (s.wig) { // zigzag and twirl: wiggle around a line that flies straight
        s.cx += s.vx * dt; s.cy += s.vy * dt
        const v = Math.hypot(s.vx, s.vy) || 1, px = -s.vy / v, py = s.vx / v
        const w = Math.sin(s.t * (s.sharp ? 30 : 16)), off = (s.sharp ? Math.sign(w) * Math.min(1, Math.abs(w) * 3) : w) * s.amp * s.wig
        s.x = s.cx + px * off; s.y = s.cy + py * off
      } else { s.x += s.vx * dt; s.y += s.vy * dt }
      if (s.edges) { if (s.y < 20 && s.vy < 0) s.vy *= -1; if (s.y > FLOOR - 8 && s.vy > 0) s.vy *= -1; if (!level && s.x > W - 12 && s.vx > 0) s.vx *= -1 }
      if (s.split && s.t > 0.3) { s.life = 0; for (const a of [-0.3, 0, 0.3]) { const c = Math.cos(a), sn = Math.sin(a); shots.push({ x: s.x, y: s.y, vx: (s.vx * c - s.vy * sn), vy: (s.vx * sn + s.vy * c), r: 7, dmg: 3, life: 0.9, owner: s.owner, kind: 'pea', t: 0 }) } }
      if (s.bounce && s.y > FLOOR - s.r && s.vy > 0 && !pitAt(s.x)) { s.y = FLOOR - s.r; s.vy = -s.vy * 0.75 }
      let gone = s.life <= 0 || s.y > H + 50 || (!level && (s.x < -40 || s.x > W + 40))
      if (B && !gone && live && boss.blocks && !s.mega && s.kind !== 'ex') for (const [bx, by, br] of boss.blocks(B)) if (Math.hypot(s.x - bx, s.y - by) < br + s.r) { clink(s); gone = true; break }
      if (TRICK?.type === 'break' && !gone && live && TR.open <= 0) for (const tg of TR.targets) if (!tg.dead && Math.hypot(s.x - tg.px, s.y - tg.py) < tg.r + s.r) { tg.hp -= s.dmg; tg.flash = 0.08; spark(s.x, s.y, '#ffe03a', 200, 3); if (tg.hp <= 0) { tg.dead = true; puffs.push({ x: tg.px, y: tg.py, life: 0.5, r: 34 }); for (let j = 0; j < 14; j++) spark(tg.px, tg.py, ['#ffe03a', '#fffdf4', '#ff6ab0'][j % 3], 420); opts.sound?.('tick'); if (TR.targets.every(q => q.dead)) shieldDown() } if (!s.pierce) gone = true; break }
      const weakHit = B && !gone && live && TRICK?.type === 'weak' && !(TR.forced > 0) && weakSpots().some(([x, y, r]) => Math.hypot(s.x - x, s.y - y) < r + s.r)
      if (B && !gone && live) for (const [hx, hy, hr] of (weakHit ? [[s.x, s.y, 99]] : bossHits())) if (Math.hypot(s.x - hx, s.y - hy) < hr + s.r) { if (s.kind !== 'ex' && !s.mega && !weakHit && (shielded() || (TRICK?.type === 'weak' && !(TR.forced > 0)))) { if (TRICK.type === 'break') { if (!s.clinked) clink(s); s.clinked = true; break } clink(s); gone = true; break } B.hp -= s.dmg * (freeze > 0 ? 2 : 1); B.flash = 0.06; if (Math.random() < 0.5) spark(s.x, s.y, '#ffe03a', 260, 3); for (const p of players) if (p.k === s.owner) p.card = Math.min(5, p.card + s.dmg * 0.0035); puffs.push({ x: s.x, y: s.y, life: 0.2, r: 8 }); if (!s.pierce) gone = true; else s.dmg *= 0.6; break }
      if (!gone) for (const e of enemies) if (!e.dead && !e.pink && Math.hypot(s.x - e.x, s.y - (e.y - e.r)) < e.r + s.r) { e.hp -= s.dmg; e.flash = 0.08; if (e.hp <= 0) { e.dead = true; puffs.push({ x: e.x, y: e.y - e.r, life: 0.5, r: 30 }); for (let j = 0; j < 10; j++) spark(e.x, e.y - e.r, ['#ffe03a', '#fffdf4', '#ff8a2a'][j % 3], 380); opts.sound?.('tick') } if (!s.pierce) gone = true; break }
      if (gone) shots.splice(i, 1)
    }
    if (B && B.hp <= 0 && live) win()
    // mega super: a giant beam that keeps hitting
    for (const p of players) if (p.mega > 0 && B && live) { B.hp -= 90 * dt; B.flash = 0.05; if (Math.random() < 0.4) spark(B.x - 60, B.y - 160 + (Math.random() - 0.5) * 120, '#fff4a0', 400) }
    // ── bullets (the boss's attacks) ──
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; b.t += dt; b.life -= dt; b.spin += dt * 4
      if ((live || phase === 'intro') && freeze <= 0) {
        if (b.grav) b.vy += b.grav * dt
        b.update?.(b, dt)
        b.x += b.vx * dt; b.y += b.vy * dt
        if (b.y > FLOOR - b.r && b.vy > 0 && (b.bounce || b.onFloor)) { if (b.onFloor) b.onFloor(b); else { b.y = FLOOR - b.r; b.vy = -b.vy * b.bounce; if (Math.abs(b.vy) < 60) b.vy = 0 } }
      }
      if (live) for (const p of players) if (!p.dead && overlapsPlayer(p, b.x, b.y, b.r)) { if (b.pink && charms.includes('autobop') && Math.random() < 0.3) { b.dead = true; p.card = Math.min(5, p.card + 1); p.bops++ } else hurt(p) }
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
    for (let i = strikes.length - 1; i >= 0; i--) { const s = strikes[i]; s.life -= dt; for (const p of players) if (!p.dead && (s.h ? (p.y > s.y - s.h / 2 && p.y - (p.duck ? 40 : 70) < s.y + s.h / 2) : Math.abs(p.x - s.x) < s.w / 2 + 10)) hurt(p); if (s.life <= 0) strikes.splice(i, 1) }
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
    const h = FLY ? (p.small ? 14 : 30) : p.duck ? 40 : 70, top = p.y - h - (FLY ? 15 : 0)
    const cx = Math.max(p.x - 15, Math.min(p.x + 15, x)), cy = Math.max(top, Math.min(p.y, y))
    return Math.hypot(x - cx, y - cy) < r
  }
  function tryBop(p) {
    for (const b of bullets) if (b.pink && !b.dead && Math.hypot(b.x - p.x, b.y - (p.y - 30)) < b.r + 45) { b.dead = true; bopOk(p); return true }
    for (const e of enemies) if (e.pink && Math.hypot(e.x - p.x, e.y - e.r - (p.y - 30)) < e.r + 45) { bopOk(p); return true }
    return false
  }
  function bopOk(p) {
    if (TRICK?.type === 'bop' && TR.open <= 0 && phase === 'fight') shieldDown()
  p.vy = -JUMP * 0.85; p.jumps = 0; p.card = Math.min(5, p.card + 1); p.bops++; for (let j = 0; j < 14; j++) spark(p.x, p.y - 10, '#ff6ab0', 360); p.inv = Math.max(p.inv, 0.25); puffs.push({ x: p.x, y: p.y - 10, life: 0.35, r: 26, pink: true }); opts.sound?.('heart') }
  // ── drawing ──
  function draw() {
    g.save()
    if (shake) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)
    g.drawImage(paper(W, H), 0, 0)
    const sky = boss?.sky || level?.sky || ['#cfe8d8', '#eef6ea']
    washBand(g, 0, 300, sky[0], 0.55); washBand(g, 200, 200, sky[1], 0.5)
    if (boss) drawBackdrop(g, boss.id, t)
    if (FLY && !WET) for (let k = 0; k < 9; k++) { const x = ((k * 240 - t * (60 + (k % 3) * 50)) % 1300 + 1300) % 1300 - 150, y = 60 + (k * 97) % 380; g.save(); g.globalAlpha = 0.6; blob(g, x, y, 70 + (k % 3) * 30, 28, '#ffffff', { seed: 1620 + k, line: 2 }); g.restore() }
    if (level) for (let k = 0; k < 8; k++) {
      const hx = ((k * 420 - camX * 0.3) % 3400 + 3400) % 3400 - 200
      if (level.id === 'kitchen') { poly(g, hx, 470, [[-150, 0], [150, 0], [150, -230], [-150, -230]], '#e8c8a8', { seed: 300 + k, line: 2 }); poly(g, hx - 70, 330, [[-50, -40], [50, -40], [50, 40], [-50, 40]], '#d8b090', { seed: 310 + k, line: 2 }); poly(g, hx + 70, 330, [[-50, -40], [50, -40], [50, 40], [-50, 40]], '#d8b090', { seed: 320 + k, line: 2 }); dot(g, hx - 30, 330, 5); dot(g, hx + 30, 330, 5) }
      else if (level.id === 'clouds') { blob(g, hx, 380 - (k % 3) * 40, 200, 70, '#f4f8ff', { seed: 300 + k, line: 2 }); blob(g, hx + 90, 340 - (k % 3) * 40, 90, 50, '#ffffff', { seed: 330 + k, line: 2 }) }
      else if (level.underwater) { for (let j = 0; j < 3; j++) ink(g, [[hx + j * 40, 470], [hx + j * 40 + Math.sin(t + k + j) * 14, 370], [hx + j * 40 + 6, 270 + j * 20]], 9, ['#3a8a5a', '#4a9a62', '#2e7a4a'][j], k + j); blob(g, hx + 140, 450, 70, 40, ['#ff8a9a', '#ffa05a', '#c88aff'][k % 3], { seed: 300 + k, line: 2 }) }
      else blob(g, hx, 400, 220, 120, '#a8d0a0', { seed: 300 + k, line: 2 })
    }
    else blob(g, 480, 470, 600, 50, 'rgba(120,150,110,0.25)', { seed: 301, line: 0, wash: false })
    g.save(); if (level) g.translate(-camX, 0)
    // the ground
    const segs = level ? groundSegments() : [[-20, W + 20]]
    for (const [a, b] of segs) { poly(g, 0, 0, [[a, FLOOR], [b, FLOOR], [b, H + 20], [a, H + 20]], level?.id === 'kitchen' ? '#c8b8a8' : level?.id === 'clouds' ? '#e8f0fc' : level?.underwater ? '#e0d0a8' : level ? '#9a8a5a' : '#b8a878', { seed: 310 + a, line: 3 }); if (!level || level.id === 'woods') for (let x = a + 10; x < b; x += 26) ink(g, [[x, FLOOR], [x + 4, FLOOR - 8]], 2, '#4a6a3a', x); else if (level.id === 'kitchen') for (let x = a; x < b; x += 60) ink(g, [[x, FLOOR], [x, H]], 1.5, '#a89888', x) }
    for (const c of cracks) { g.save(); if (c.warm > 0) { g.globalAlpha = 0.5 + Math.sin(t * 20) * 0.3; ink(g, [[c.x - c.w / 2, FLOOR + 4], [c.x - 10, FLOOR + 12], [c.x + 8, FLOOR + 2], [c.x + c.w / 2, FLOOR + 10]], 4) } else { poly(g, c.x, FLOOR + 8, [[-c.w / 2, -6], [c.w / 2, -6], [c.w / 2 - 8, 14], [-c.w / 2 + 8, 14]], '#ff6a2a', { seed: 1600, line: 3 }); for (let k = 0; k < 3; k++) blob(g, c.x - 30 + k * 30, FLOOR - 10 - Math.abs(Math.sin(t * 7 + k)) * 18, 9, 14, '#ffb02a', { seed: 1601 + k, line: 1.5 }) } g.restore() }
    for (const [px, py, pw] of platforms) { if (level && Math.abs(px - camX - W / 2) > W) continue; poly(g, px, py, [[-pw / 2, 0], [pw / 2, 0], [pw / 2 - 8, 16], [-pw / 2 + 8, 16]], boss?.id === 'cloud' ? '#e8ecf8' : '#c89a5a', { seed: 320 + px, line: 3 }) }
    if (level) { const fx = level.length - 110; ink(g, [[fx, FLOOR], [fx, FLOOR - 160]], 5); poly(g, fx + 40, FLOOR - 140, [[-40, -20], [40, 0], [-40, 20]], '#ff6ab0', { seed: 330 }); words(g, 'FINISH', fx, FLOOR - 190, 26) }
    for (const c of coins) if (!c.got) { blob(g, c.x, c.y, 13, 13, '#ffd23a', { seed: 340, line: 2.5 }); ink(g, [[c.x, c.y - 6], [c.x, c.y + 6]], 2, '#c8901a') }
    // warnings: dashed columns where something is about to hit
    for (const w2 of warns) { g.save(); g.globalAlpha = 0.35 + Math.sin(t * 20) * 0.15; g.fillStyle = '#ff3a5a'; if (w2.horizontal) g.fillRect(0, w2.y - w2.h / 2, W, w2.h); else g.fillRect(w2.x - w2.w / 2, 0, w2.w, FLOOR); g.restore() }
    for (const s of strikes) {
      g.save(); g.globalAlpha = s.life / 0.35
      if (s.h) { poly(g, 0, s.y, [[0, -s.h / 2], [W + (level ? level.length : 0), -s.h / 2], [W + (level ? level.length : 0), s.h / 2], [0, s.h / 2]], '#ff3a5a', { seed: 345, line: 3 }); ink(g, [[0, s.y], [W, s.y]], 6, '#fffdf4') }
      else { const zig = [[s.x, 0], [s.x - 20, 120], [s.x + 15, 220], [s.x - 15, 330], [s.x + 10, FLOOR]]; ink(g, zig, 14, s.color || '#ffe03a'); ink(g, zig, 5, '#fffdf4') }
      g.restore()
    }
    if (B) { g.save(); if (B.flash > 0) g.filter = 'brightness(1.6)'; if (freeze > 0) g.filter = 'saturate(0.2) brightness(1.1)'; const br = Math.sin(t * 2.2) * 0.02, hit = B.flash > 0 ? 0.03 : 0; g.translate(B.x, B.y); g.scale(SCALE * (1 - br + hit), SCALE * (1 + br - hit)); g.translate(-B.x, -B.y); boss.draw(g, B, G); if (FORM && B.phase >= 1) FORM.form(g, B, G, B.phase); g.restore(); drawTrick(); if (trap > 0) for (let k = 0; k < 4; k++) poly(g, B.x, B.y - 80 - k * 70, [[-130, -10], [130, 6], [130, 22], [-130, 8]], 'rgba(220,235,250,0.85)', { seed: 1100 + k, rot: (k % 2 ? 0.2 : -0.2), line: 2 }) }
    for (const e of enemies) { if (e.dead && !e.pink) continue; g.save(); if (e.flash > 0) g.filter = 'brightness(1.7)'; e.draw(g, e, G); g.restore() }
    for (const b of bullets) b.draw(g, b)
    for (const s of shots) drawShot(s)
    for (const p of players) {
      if (p.dead) { if (p.ghost) drawGhost(g, p.ghost.x, p.ghost.y, t, p.color); continue }
      if (FLY) drawPlane(p)
      else if (level?.ride) { drawSeahorse(p); drawHero(g, p.id, { x: p.x - 4 * p.face, y: p.y - 34, face: p.face, run: 0, t: t + p.k, air: true, duck: p.duck, hurt: p.inv > 0, aim: p.aim, lookX: p.aim[0] * p.face, lookY: p.aim[1], sx: p.sx, sy: p.sy }) }
      else drawHero(g, p.id, { x: p.x, y: p.y, face: p.face, run: p.run, t: t + p.k, air: p.air, duck: p.duck, hurt: p.inv > 0, aim: p.aim, lookX: p.aim[0] * p.face, lookY: p.aim[1], sx: p.sx, sy: p.sy })
      if (twoP) words(g, `P${p.k + 1}`, p.x, p.y - 112, 18, p.k ? '#5a8aff' : '#e8504a')
      if (p.mega > 0) { g.save(); g.globalAlpha = 0.85; const y0 = p.y - 46; poly(g, p.x, y0, [[0, -24], [W * p.face, -60], [W * p.face, 60], [0, 24]], '#ffe46a', { seed: 350, line: 4 }); g.restore() }
    }
    if (WET) { // under the sea: light rays, a blue tint and bubbles floating up
      g.save(); g.globalAlpha = 0.07; for (let k = 0; k < 5; k++) { const x = k * 220 + Math.sin(t * 0.4 + k) * 30; poly(g, x, 0, [[-24, 0], [24, 0], [110, 470], [50, 470]], '#ffffff', { seed: 1650 + k, line: 0, wash: false }) } g.restore()
      g.save(); g.fillStyle = 'rgba(30,110,190,0.10)'; g.fillRect(0, 0, W, H); g.globalAlpha = 0.6; for (let k = 0; k < 26; k++) { const x = (k * 137) % W + Math.sin(t * 2 + k) * 8, y = H - ((t * (40 + (k % 4) * 15) + k * 71) % H); g.beginPath(); g.arc(x, y, 2 + (k % 3), 0, Math.PI * 2); g.strokeStyle = '#e8ffff'; g.lineWidth = 1.5; g.stroke() } g.restore()
    }
    if (dark > 0) { // the lights go out: you can only see around the heroes (and the boss's eyes)
      g.save(); const dc = darkCanvas || (darkCanvas = Object.assign(document.createElement('canvas'), { width: W, height: H })); const d2 = dc.getContext('2d'); d2.globalCompositeOperation = 'source-over'; d2.clearRect(0, 0, W, H)
      d2.fillStyle = `rgba(14,10,24,${0.82 * dark})`; d2.fillRect(0, 0, W, H); d2.globalCompositeOperation = 'destination-out'
      for (const p of players) if (!p.dead) { const gr = d2.createRadialGradient(p.x - camX, p.y - 50, 20, p.x - camX, p.y - 50, 170); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d2.fillStyle = gr; d2.fillRect(0, 0, W, H) }
      if (B) { const gr = d2.createRadialGradient(B.x, B.y - 150, 30, B.x, B.y - 150, 220); gr.addColorStop(0, 'rgba(0,0,0,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d2.fillStyle = gr; d2.fillRect(0, 0, W, H) }
      g.drawImage(dc, camX, 0); g.restore()
    }
    if (wind) { g.save(); g.globalAlpha = 0.4; for (let k = 0; k < 14; k++) { const y = 60 + (k * 37) % 400, x = ((k * 211 + windT * 600 * Math.sign(Math.sin(windT * 0.7) || 1)) % 1100 + 1100) % 1100 - 70; ink(g, [[x, y], [x + 60, y + 4], [x + 90, y - 6]], 2.5, '#fffdf4', k) } g.restore() }
    for (const q of parts) { g.save(); g.globalAlpha = Math.min(1, q.life * 3); burst(g, q.x, q.y, q.size * 2, q.color, 4, 1); g.restore() }
    for (const f of puffs) { g.save(); g.globalAlpha = Math.min(1, f.life * 4); blob(g, f.x, f.y, f.r * (1.4 - f.life), f.r * (1.4 - f.life), f.pink ? '#ff8ac8' : '#fffdf4', { seed: 360, line: 2, wash: false }); g.restore() }
    g.restore()
    // ── the HUD: hearts and super cards ──
    players.forEach((p, k) => {
      const x0 = k ? W - 210 : 20
      for (let h = 0; h < maxHp; h++) drawHeart(g, x0 + 12 + h * 22, 500, h < p.hp && !p.dead ? (p.hp <= 1 ? '#ff3a5a' : '#e8304a') : '#d8d0c8')
      if (twoP) words(g, `P${p.k + 1}`, x0 + 12, 474, 15, p.k ? '#5a8aff' : '#e8504a')
      for (let c = 0; c < 5; c++) { const full = Math.min(1, Math.max(0, p.card - c)); poly(g, x0 + 104 + c * 24, 500, [[-9, -14], [9, -14], [9, 14], [-9, 14]], full >= 1 ? '#ff6ab0' : '#fffdf4', { seed: 410 + c, line: 2, wash: false }); if (full > 0 && full < 1) { g.save(); g.fillStyle = '#ff6ab0'; g.globalAlpha = 0.8; g.fillRect(x0 + 95 + c * 24, 514 - 28 * full, 18, 28 * full); g.restore() } }
    })
    if (B) { const k = Math.max(0, B.hp / B.max); poly(g, W / 2, 26, [[-200, -11], [200, -11], [200, 11], [-200, 11]], '#fffdf4', { seed: 420, line: 3, wash: false }); g.fillStyle = '#e8304a'; g.fillRect(W / 2 - 197, 17, 394 * k, 18); words(g, (B.label || boss.name) + (expert ? ' (EXPERT)' : ''), W / 2, 56, 22); if (TRICK) { const op = !shielded() && TRICK.type !== 'info' && (TRICK.type !== 'weak' || TR.forced > 0); words(g, op ? (TRICK.type === 'when' ? 'NOW! Shoot him!' : 'SHIELD DOWN! Shoot now!') : TRICK.hint, W / 2, 84, 18, op ? '#7ae05a' : '#ffd23a'); if (op && TR.open > 0) { g.fillStyle = '#7ae05a'; g.fillRect(W / 2 - 100, 96, 200 * TR.open / TRICK.openFor, 6) } } }
    if (phaseText) { const a = Math.min(1, phaseText.life * 2); g.save(); g.globalAlpha = a; words(g, phaseText.text, W / 2, 140, 56, '#ffe03a'); g.restore() }
    if (flashT > 0) { g.save(); g.globalAlpha = flashT * 2.4; g.fillStyle = '#fffdf4'; g.fillRect(0, 0, W, H); g.restore() }
    if (phase === 'card') drawCard()
    if (phase === 'intro') { const k = 1 - introT / 1.6; words(g, boss ? 'READY?' : level.name, W / 2, 220, 64 + k * 10, '#ffe03a'); if (k > 0.55) words(g, 'GO!', W / 2, 300, 90, '#ff6ab0') }
    if (phase === 'end' && result) { const pop = Math.min(1, endT * 3); if (result.won) burst(g, W / 2, 220, 220 * pop, '#ffe03a', 14, 3); words(g, result.won ? (boss ? 'KNOCKOUT!' : 'YOU MADE IT!') : 'OH NO!', W / 2, 220, 84 * (0.6 + pop * 0.4), result.won ? '#ff6ab0' : '#fffdf4') }
    g.restore()
  }
  // the big title card before a boss fight
  function drawCard() {
    const k = Math.min(1, (2.6 - cardT) * 3), out = cardT < 0.3 ? cardT / 0.3 : 1
    g.save(); g.globalAlpha = out
    g.fillStyle = 'rgba(42,34,48,0.55)'; g.fillRect(0, 0, W, H)
    g.translate(W / 2, H / 2); g.scale(0.7 + k * 0.3, 0.7 + k * 0.3); g.rotate(-0.03); g.translate(-W / 2, -H / 2)
    poly(g, W / 2, H / 2, [[-380, -200], [380, -200], [390, 200], [-390, 200]], '#fffdf4', { seed: 1200, line: 6 })
    poly(g, W / 2, H / 2, [[-356, -178], [356, -178], [364, 178], [-364, 178]], null, { seed: 1201, line: 3 })
    words(g, boss.kind.toUpperCase(), W / 2, H / 2 - 135, 22, '#8a5cff')
    words(g, boss.name, W / 2, H / 2 - 60, boss.name.length > 22 ? 42 : 54, '#e8504a')
    words(g, `"${boss.intro}"`, W / 2, H / 2 + 10, 24, INK)
    if (TRICK) { words(g, 'TRICK:', W / 2, H / 2 + 52, 20, '#8a5cff'); words(g, TRICK.hint, W / 2, H / 2 + 80, 24, '#3aa84a') }
    words(g, expert ? 'EXPERT MODE' : 'Get ready to fight!', W / 2, H / 2 + 135, 28, expert ? '#ff6ab0' : '#3a8aff')
    g.restore()
  }
  function drawTrick() {
    if (!TRICK) return
    if (TRICK.type === 'break' && TR.open <= 0) for (const tg of TR.targets) if (!tg.dead) { g.save(); g.globalAlpha = 0.55 + Math.sin(t * 5) * 0.2; blob(g, tg.px, tg.py, tg.r + 14, tg.r + 14, '#fffbd0', { seed: 4101, line: 0, wash: false }); g.restore(); g.save(); if (tg.flash > 0) g.filter = 'brightness(1.7)'; TRICK.draw(g, tg, G); g.restore(); g.save(); g.globalAlpha = 0.6 + Math.sin(t * 6) * 0.3; g.setLineDash([6, 6]); g.beginPath(); g.arc(tg.px, tg.py, tg.r + 10, t, t + Math.PI * 2); g.strokeStyle = '#ffd23a'; g.lineWidth = 3; g.stroke(); g.restore() }
    if (shielded()) { g.save(); g.globalAlpha = 0.28 + Math.sin(t * 4) * 0.06; for (const [x, y, r] of bossHits()) blob(g, x, y, r + 16, r + 16, '#9ae8ff', { seed: 4100, line: 3, wash: false }); g.restore() }
    if (TRICK.type === 'weak') for (const [x, y, r] of weakSpots()) { g.save(); g.globalAlpha = 0.65 + Math.sin(t * 6) * 0.3; g.setLineDash([8, 6]); g.beginPath(); g.arc(x, y, r, -t, -t + Math.PI * 2); g.strokeStyle = '#ffd23a'; g.lineWidth = 4; g.stroke(); g.restore() }
  }
  // a seahorse to ride (Seahorse Stampede)
  function drawSeahorse(p) {
    const f = p.face || 1, gal = Math.sin(t * 14) * (p.air ? 0 : 4)
    g.save(); g.translate(p.x, p.y); g.scale(f, 1); if (p.inv > 0 && Math.floor(t * 20) % 2) g.globalAlpha = 0.45
    ink(g, [[-20, -10], [-30, 0 + gal], [-24, 10], [-14, 4]], 7, '#ff8ab8')
    blob(g, 0, -26, 22, 20, '#ff8ab8', { seed: 1660 }); for (let k = 0; k < 4; k++) dot(g, -6 + k * 5, -18, 2, '#ffd8e8')
    ink(g, [[10, -40], [18, -56], [14, -66]], 10, '#ff8ab8'); blob(g, 22, -70, 14, 10, '#ff8ab8', { seed: 1661 }); poly(g, 34, -70, [[0, -3], [12, 0], [0, 4]], '#ff8ab8', { seed: 1662, line: 2 }); dot(g, 24, -74, 2.5)
    for (let k = 0; k < 4; k++) poly(g, 2 - k * 6, -52 + k * 10, [[0, 0], [-8, -4], [-2, 6]], '#ffb8d8', { seed: 1663 + k, line: 1.5 })
    g.restore()
  }
  // a paper airplane with the hero riding it (under the sea: a bubble scooter)
  function drawPlane(p) {
    const k = p.small ? 0.55 : 1, tilt = Math.max(-0.35, Math.min(0.35, p.vy / 1200))
    g.save(); g.translate(p.x, p.y - 30); g.rotate(tilt); g.scale(k, k)
    if (p.inv > 0 && Math.floor(t * 20) % 2) g.globalAlpha = 0.45
    if (WET) { blob(g, 0, 6, 40, 14, '#ffd23a', { seed: 1670 + p.k, line: 3 }); blob(g, 10, -14, 22, 16, 'rgba(200,240,255,0.55)', { seed: 1672, line: 2 }); g.save(); g.translate(-44, 6); g.rotate(t * 30); for (let n = 0; n < 3; n++) poly(g, 0, 0, [[0, 0], [12 * Math.cos(n * 2.1), 12 * Math.sin(n * 2.1)], [12 * Math.cos(n * 2.1 + 0.6), 12 * Math.sin(n * 2.1 + 0.6)]], '#8a8a98', { seed: 1673 + n, line: 1.2 }); g.restore(); for (let n = 0; n < 3; n++) { g.beginPath(); g.arc(-56 - n * 12 - Math.random() * 6, 4 + Math.sin(t * 9 + n) * 4, 3 + n, 0, Math.PI * 2); g.strokeStyle = '#e8ffff'; g.lineWidth = 1.5; g.stroke() } g.save(); g.translate(4, -6); g.scale(0.5, 0.5); drawHero(g, p.id, { x: 0, y: 0, face: 1, t: t + p.k, aim: [1, 0] }); g.restore(); g.restore(); return }
    poly(g, 0, 0, [[-46, -10], [44, 4], [-46, 18], [-28, 4]], '#fffdf4', { seed: 1610 + p.k, line: 3 })
    poly(g, 0, 0, [[-28, 4], [44, 4], [-40, -4]], '#e8e0cc', { seed: 1612 + p.k, line: 2 })
    ink(g, [[-46, 4], [-62 - Math.random() * 10, 2]], 2, 'rgba(90,140,210,0.6)')
    g.save(); g.translate(-8, 2); g.scale(0.5, 0.5); drawHero(g, p.id, { x: 0, y: 0, face: 1, t: t + p.k, aim: [1, 0] }); g.restore()
    g.restore()
  }
  function drawHeart(g2, x, y, color) { poly(g2, x, y, [[0, 10], [-10, 0], [-10, -6], [-5, -10], [0, -6], [5, -10], [10, -6], [10, 0]], color, { seed: 430, line: 2.5, smooth: true }) }
  function groundSegments() { const segs = []; let a = -20; for (const [p1, p2] of [...level.pits].sort((x, y) => x[0] - y[0])) { segs.push([a, p1]); a = p2 } segs.push([a, level.length + 40]); return segs }
  function drawShot(s) {
    if (s.kind === 'golden') blob(g, s.x, s.y, 10, 6, '#ffc83a', { seed: 506, line: 2.5, rot: Math.atan2(s.vy, s.vx), wash: false })
    else if (s.kind === 'spark') { blob(g, s.x, s.y, 9, 5, '#ffe46a', { seed: 500, line: 2, rot: Math.atan2(s.vy, s.vx), wash: false }) }
    else if (s.kind === 'spread') poly(g, s.x, s.y, [[-10, -3], [8, 0], [-10, 3]], '#ffb83a', { seed: 501, line: 2, rot: Math.atan2(s.vy, s.vx), wash: false })
    else if (s.kind === 'bounce') blob(g, s.x, s.y, 11, 11, '#5ad86a', { seed: 502, line: 2.5 })
    else if (s.kind === 'homing') { const pts = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + s.t * 8, r = k % 2 ? 4 : 9; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(g, s.x, s.y, pts, '#ffd23a', { seed: 503, line: 2, wash: false }) }
    else if (s.kind === 'wave') blob(g, s.x, s.y, 26, 18, '#5a6ad8', { seed: 504, line: 3 })
    else if (s.kind === 'laser') { const v = Math.hypot(s.vx, s.vy) || 1; ink(g, [[s.x - s.vx / v * 34, s.y - s.vy / v * 34], [s.x, s.y]], 9, '#2a2230'); ink(g, [[s.x - s.vx / v * 32, s.y - s.vy / v * 32], [s.x, s.y]], 5, '#c8ff3a') }
    else if (s.kind === 'blast') blob(g, s.x, s.y, 7, 5, ['#e8504a', '#5ab8ff', '#ffd23a', '#7ae05a'][Math.floor(s.x) % 4], { seed: 507, line: 2, rot: Math.atan2(s.vy, s.vx), wash: false })
    else if (s.kind === 'boomerang') { g.save(); g.translate(s.x, s.y); g.rotate(s.t * 18); poly(g, 0, 0, [[-14, -6], [14, -6], [14, 6], [-14, 6]], '#ff8ab8', { seed: 508, line: 2.5 }); poly(g, 7, 0, [[-7, -6], [7, -6], [7, 6], [-7, 6]], '#5a8aff', { seed: 509, line: 2 }); g.restore() }
    else if (s.kind === 'zigzag') { ink(g, [[s.x - 10, s.y - 6], [s.x - 2, s.y + 4], [s.x + 4, s.y - 4], [s.x + 12, s.y + 6]], 5, '#2a2230'); ink(g, [[s.x - 10, s.y - 6], [s.x - 2, s.y + 4], [s.x + 4, s.y - 4], [s.x + 12, s.y + 6]], 2.5, '#9ae8ff') }
    else if (s.kind === 'twirl') { const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + s.t * 10, r = k % 2 ? 3 : 8; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(g, s.x, s.y, pts, s.wig > 0 ? '#ff8ae8' : '#9a8aff', { seed: 510, line: 2, wash: false }) }
    else if (s.kind === 'bubble') { g.save(); g.globalAlpha = 0.85; blob(g, s.x, s.y, 16, 16, 'rgba(200,235,255,0.55)', { seed: 511, line: 2.5 }); g.restore(); dot(g, s.x - 5, s.y - 6, 3.5, '#ffffff') }
    else if (s.kind === 'splitter') blob(g, s.x, s.y, 12, 12, '#6ac83a', { seed: 512, line: 2.5 })
    else if (s.kind === 'pea') blob(g, s.x, s.y, 7, 7, '#8ae05a', { seed: 513, line: 2 })
    else if (s.kind === 'luckydice') { g.save(); g.translate(s.x, s.y); g.rotate(s.t * 12); poly(g, 0, 0, [[-10, -10], [10, -10], [10, 10], [-10, 10]], s.face === 6 ? '#ffd23a' : '#fffdf4', { seed: 518, line: 2.5 }); const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[s.face]; for (const [a, b] of P) dot(g, a * 5, b * 5, 1.8, s.face === 1 ? '#e8304a' : '#2a2230'); g.restore() }
    else if (s.kind === 'harpoon') { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); ink(g, [[-34, 0], [10, 0]], 4, '#8a6a3a'); poly(g, 14, 0, [[-8, -7], [10, 0], [-8, 7]], '#c8c8d8', { seed: 519, line: 2 }); g.restore() }
    else if (s.kind === 'inkspray') blob(g, s.x, s.y, 6, 5, '#3a2a5a', { seed: 520, line: 1.5, wash: false })
    else if (s.kind === 'starfish') { const pts = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + s.t * 9, r = k % 2 ? 6 : 14; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(g, s.x, s.y, pts, '#ff8a6a', { seed: 521, line: 2.5 }) }
    else if (s.kind === 'pearl') { blob(g, s.x, s.y, 40, 40, '#fff4f8', { seed: 522, line: 4 }); blob(g, s.x - 12, s.y - 12, 12, 10, '#ffffff', { seed: 523, line: 0 }) }
    else if (s.kind === 'duck') { blob(g, s.x, s.y, 16, 12, '#ffd23a', { seed: 524, line: 2.5 }); blob(g, s.x + 8, s.y - 14, 9, 9, '#ffd23a', { seed: 525, line: 2 }); poly(g, s.x + 18, s.y - 12, [[0, -3], [8, 0], [0, 4]], '#ff8a2a', { seed: 526, line: 1.5 }); dot(g, s.x + 10, s.y - 16, 2) }
    else if (s.kind === 'missile') { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); poly(g, 0, 0, [[-12, -6], [8, -6], [14, 0], [8, 6], [-12, 6]], 'rgba(138,216,168,0.9)', { seed: 527, line: 2 }); blob(g, -16, 0, 6, 4, '#ffb02a', { seed: 528, line: 1 }); g.restore() }
    else if (s.kind === 'fist') { g.save(); g.translate(s.x, s.y); blob(g, 0, 0, 46, 38, '#e8504a', { seed: 516, line: 4 }); for (let k = 0; k < 3; k++) poly(g, -10, -30 + k * 20, [[-36, 0], [36, 0], [36, 7], [-36, 7]], '#fffdf4', { seed: 517 + k, line: 1.5 }); dot(g, 18, -10, 6); dot(g, 30, -10, 6); g.restore() }
    else if (s.kind === 'rocket') { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); poly(g, 0, 0, [[-16, -6], [10, -6], [20, 0], [10, 6], [-16, 6]], '#e8504a', { seed: 514, line: 2.5 }); blob(g, -22, 0, 8 + Math.random() * 4, 5, '#ffb02a', { seed: 515, line: 1.5 }); g.restore() }
    else blob(g, s.x, s.y, 24, 18, '#ff6ab0', { seed: 505, line: 3 })
  }
  step()
  return {
    destroy() { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) },
    setPaused(v) { paused = v },
    debug: { players, B, bullets, enemies, shots, win, TR, shielded: () => shielded(), drop: () => { if (TRICK && TRICK.type !== 'when') shieldDown() }, get phase() { return phase } },
  }
}

// ── run-level baddies ──
function drawSock(g, e) { poly(g, e.x, e.y, [[-14, 0], [16, 0], [18, -14], [6, -16], [6, -44], [-14, -44]], '#e8f0ff', { seed: 600 }); for (let k = 0; k < 3; k++) ink(g, [[-14, -10 - k * 10], [6, -10 - k * 10]], 2, '#e8504a'); eye(g, -6, -34, 4, -1, 0, { angry: 0.8, seed: 601 }) }
function drawToast(g, e) { poly(g, e.x, e.y, [[-20, 0], [20, 0], [20, -30], [12, -40], [-12, -40], [-20, -30]], '#d8a050', { seed: 602 }); poly(g, e.x, e.y - 4, [[-15, 0], [15, 0], [15, -26], [-15, -26]], '#f4dca0', { seed: 603, line: 1.5 }); eye(g, e.x - 6, e.y - 22, 4, 0, 1, { seed: 604 }); eye(g, e.x + 6, e.y - 22, 4, 0, 1, { seed: 605 }) }
function drawPlane(g, e) { poly(g, e.x, e.y, [[-26, -6], [22, 0], [-26, 8], [-14, 0]], '#fffdf4', { seed: 606 }); ink(g, [[-14, 0], [22, 0]], 1.5) }
function drawPinkBird(g, e) { blob(g, e.x, e.y - 18, 18, 14, '#ff6ab0', { seed: 607 }); dot(g, e.x + 8, e.y - 22, 3); poly(g, e.x + 18, e.y - 18, [[0, -3], [10, 0], [0, 3]], '#ffb02a', { seed: 608 }) }

// ── Sunken City baddies ──
function drawJellyE(g, e) { g.save(); g.globalAlpha = 0.9; blob(g, e.x, e.y - 26, 20, 16, '#d8b8ff', { seed: 640 }); g.restore(); for (let k = 0; k < 4; k++) ink(g, [[e.x - 12 + k * 8, e.y - 14], [e.x - 12 + k * 8 + Math.sin(e.t * 6 + k) * 4, e.y + 10]], 2.5, '#ff8ae8'); dot(g, e.x - 5, e.y - 28, 2.5); dot(g, e.x + 5, e.y - 28, 2.5) }
function drawFishE(g, e) { blob(g, e.x, e.y - 18, 20, 12, '#ff9a3a', { seed: 641 }); poly(g, e.x + 20, e.y - 18, [[0, 0], [12, -10], [12, 10]], '#ff9a3a', { seed: 642, line: 2 }); for (let k = 0; k < 3; k++) poly(g, e.x - 16 + k * 5, e.y - 12, [[-2, 0], [2, 0], [0, 4]], '#fffdf4', { seed: 643 + k, line: 1 }); eye(g, e.x - 8, e.y - 22, 4, -1, 0, { angry: 0.8, seed: 646 }) }
function drawPufferE(g, e) { blob(g, e.x, e.y - e.r, e.r, e.r, '#ffd23a', { seed: 647 }); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ink(g, [[e.x + Math.cos(a) * e.r, e.y - e.r + Math.sin(a) * e.r], [e.x + Math.cos(a) * (e.r + 7), e.y - e.r + Math.sin(a) * (e.r + 7)]], 2) } eye(g, e.x - 7, e.y - e.r - 4, 4, -1, 0, { angry: 0.6, seed: 648 }); eye(g, e.x + 7, e.y - e.r - 4, 4, -1, 0, { angry: 0.6, seed: 649 }) }
function drawUrchinE(g, e) { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + Math.sin(e.t * 2) * 0.05; ink(g, [[e.x, e.y - 18], [e.x + Math.cos(a) * 30, e.y - 18 + Math.sin(a) * 30]], 3, '#3a1a4a') } blob(g, e.x, e.y - 18, 16, 16, '#6a3a8a', { seed: 650 }) }
function drawPinkBubble(g, e) { g.save(); g.globalAlpha = 0.85; blob(g, e.x, e.y - 18, 18, 18, '#ff8ac8', { seed: 651, line: 2.5 }); g.restore(); dot(g, e.x - 6, e.y - 25, 4, '#ffffff') }
