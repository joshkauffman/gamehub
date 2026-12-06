// ── Pixelvale Legends ──────────────────────────────────────────────────
// A 16-bit, old-school side-scrolling action RPG: pick a race and a
// class, then run and jump left-to-right through five lands (two levels
// each), stomping and fighting monsters in real time with your class's
// attack and skills, and beat the boss at the end of every land.

import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './PixelvaleLegends.module.css'
import { RACES, CLASSES, SKILLS, ITEMS, GEAR, LANDS, XP_FOR, SAVE_KEY, BOSSES } from './data.js'
import { newHero, statsFor, skillsFor } from './hero.js'
import { startLevel, step, TS, ROWS, LEVEL_COUNT, levelInfo } from './platformer.js'
import { heroSprite, monsterSprite, objectSprite, sideTile, coinSprite, THEMES, shade } from './pixel.js'

const VW = 384, VH = 216 // the "console" resolution, scaled up with crisp pixels

// ── tiny chiptune sfx ──
let actx = null
function blip(freq, dur = 0.08, type = 'square', vol = 0.07, slide = 0) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)()
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02)
  } catch { /* no audio */ }
}
const SFX = {
  move: () => blip(660, 0.04), ok: () => blip(880, 0.07), back: () => blip(330, 0.07),
  jump: () => blip(260, 0.14, 'square', 0.06, 380), swing: () => blip(500, 0.06, 'sawtooth', 0.04, -300), hit: () => blip(140, 0.1, 'square', 0.08, -60),
  hurt: () => blip(220, 0.25, 'sawtooth', 0.08, -150), stomp: () => blip(180, 0.12, 'square', 0.08, 300), coin: () => { blip(988, 0.05); setTimeout(() => blip(1319, 0.1), 50) },
  bonk: () => blip(120, 0.08, 'square', 0.06), skill: () => blip(400, 0.3, 'triangle', 0.08, 600), heal: () => [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.1, 'triangle', 0.09), i * 70)),
  lvl: () => [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.12, 'triangle', 0.1), i * 90)), clear: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => blip(f, 0.14, 'square', 0.07), i * 110)),
  boss: () => [110, 104, 98, 92].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'sawtooth', 0.09), i * 260)), fall: () => blip(600, 0.6, 'triangle', 0.08, -500), slam: () => blip(70, 0.3, 'sawtooth', 0.1, -20),
}

function loadGame() { try { const h = JSON.parse(localStorage.getItem(SAVE_KEY)); if (h && h.level == null) return null; return h } catch { return null } }
function saveGame(hero) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(hero)) } catch { /* ignore */ } }

function blit(ctx, img, x, y, flip = false, scale = 1) {
  ctx.save()
  if (flip) { ctx.translate(Math.round(x + img.width * scale), Math.round(y)); ctx.scale(-scale, scale) } else { ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale, scale) }
  ctx.drawImage(img, 0, 0)
  ctx.restore()
}

// ── character creation ──
function Create({ onDone, onBack }) {
  const [name, setName] = useState('Hero')
  const [race, setRace] = useState('human')
  const [cls, setCls] = useState('warrior')
  const prevRef = useRef(null)
  useEffect(() => {
    const c = prevRef.current, ctx = c.getContext('2d')
    ctx.imageSmoothingEnabled = false
    let raf = 0, t = 0
    const tick = () => {
      raf = requestAnimationFrame(tick); t += 1 / 60
      ctx.fillStyle = '#7ac8ff'; ctx.fillRect(0, 0, c.width, c.height)
      for (let x = 0; x < c.width; x += 16) { ctx.drawImage(sideTile('top', 'meadow'), x, 80); ctx.drawImage(sideTile('fill', 'meadow'), x, 96) }
      const pose = Math.floor(t * 3) % 4 === 3 ? 'attack' : Math.floor(t * 5) % 2 ? 'walk1' : 'walk2'
      blit(ctx, heroSprite(race, cls, pose), 28, 8, false, 2.3)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [race, cls])
  const C = CLASSES[cls], R = RACES[race]
  const st = statsFor({ race, cls, lvl: 1, gear: { weapon: 0, armor: 0 } })
  const ranged = ['bow', 'staff', 'scythe', 'lute'].includes(C.weapon)
  return (
    <div className={styles.screen}>
      <h1 className={styles.title}>CREATE YOUR HERO</h1>
      <div className={styles.createRow}>
        <div className={styles.window}>
          <canvas ref={prevRef} width={128} height={108} className={styles.previewCanvas} />
          <input className={styles.nameInput} value={name} maxLength={10} onChange={e => setName(e.target.value)} />
          <div className={styles.statGrid}>
            <span>HP {st.maxHp}</span><span>MP {st.maxMp}</span><span>ATK {st.atk}</span><span>MAG {st.mag}</span><span>DEF {st.def}</span><span>SPD {st.spd}</span>
          </div>
        </div>
        <div className={styles.pickCol}>
          <div className={styles.window}>
            <h3>RACE</h3>
            <div className={styles.choiceGrid}>{Object.entries(RACES).map(([id, r]) => <button key={id} className={`${styles.choice} ${race === id ? styles.on : ''}`} onClick={() => { setRace(id); SFX.move() }}>{r.name}</button>)}</div>
            <p className={styles.desc}>{R.desc} <b>Race skill:</b> {SKILLS[R.skill].name}.</p>
          </div>
          <div className={styles.window}>
            <h3>CLASS</h3>
            <div className={styles.choiceGrid}>{Object.entries(CLASSES).map(([id, c]) => <button key={id} className={`${styles.choice} ${cls === id ? styles.on : ''}`} onClick={() => { setCls(id); SFX.move() }}>{c.icon} {c.name}</button>)}</div>
            <p className={styles.desc}>{C.desc} <b>Attack:</b> {ranged ? (C.weapon === 'bow' ? 'shoots arrows' : C.weapon === 'lute' ? 'shoots music notes' : 'shoots magic bolts') : `swings ${C.weapon === 'fists' ? 'fists' : C.weapon === 'daggers' ? 'daggers' : 'a ' + C.weapon}`}. <b>Skills:</b> {C.skills.map(([s, l]) => `${SKILLS[s].name} (Lv${l})`).join(', ')}.</p>
          </div>
        </div>
      </div>
      <div className={styles.row}>
        <button className={styles.bigBtn} onClick={() => { SFX.ok(); onDone(newHero(name.trim() || 'Hero', race, cls)) }}>▶ BEGIN THE ADVENTURE</button>
        <button className={styles.btn} onClick={onBack}>Back</button>
      </div>
    </div>
  )
}

// ── the shop ──
function Shop({ hero, onClose }) {
  const [, force] = useState(0)
  const [msg, setMsg] = useState(null)
  useEffect(() => { const k = (e) => { if (e.code === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const buy = (price0, fn, label) => { const price = devPrice(price0); if (hero.gold < price) { setMsg('Not enough gold!'); SFX.back(); return } hero.gold -= price; fn(); setMsg(`Bought ${label}!`); SFX.coin(); saveGame(hero); force(x => x + 1) }
  return (
    <div className={styles.overlay}>
      <div className={`${styles.window} ${styles.shopWin}`}>
        <h2>🧙 MERCHANT  <span className={styles.gold}>{hero.gold} G</span></h2>
        <p className={styles.desc}>"Welcome, traveler! Potions, bombs, better gear — take a look."</p>
        <div className={styles.shopGrid}>
          {Object.entries(ITEMS).map(([id, it]) => (
            <button key={id} className={styles.shopItem} onClick={() => buy(it.price, () => { hero.items[id] = (hero.items[id] || 0) + 1 }, it.name)}>
              <span>{it.icon} {it.name}</span><small>{it.desc} (have {hero.items[id] || 0})</small><b>{UNLOCK_ALL ? 'FREE' : `${it.price} G`}</b>
            </button>
          ))}
          {['weapon', 'armor'].map(slot => {
            const next = GEAR[slot][hero.gear[slot] + 1]
            const cur = GEAR[slot][hero.gear[slot]]
            return next ? (
              <button key={slot} className={styles.shopItem} onClick={() => buy(next.price, () => { hero.gear[slot]++; Object.assign(hero, { ...statsFor(hero), hp: hero.hp, mp: hero.mp }) }, `${next.name} ${slot}`)}>
                <span>{slot === 'weapon' ? '🗡️' : '🛡️'} {next.name} {slot === 'weapon' ? CLASSES[hero.cls].weapon : 'armor'}</span>
                <small>{slot === 'weapon' ? `ATK +${next.atk} (now ${cur.name})` : `DEF +${next.def} (now ${cur.name})`}</small><b>{next.price} G</b>
              </button>
            ) : <div key={slot} className={styles.shopItem}><span>{slot === 'weapon' ? '🗡️' : '🛡️'} {cur.name} {slot}</span><small>The best there is!</small></div>
          })}
        </div>
        {msg && <p className={styles.msg}>{msg}</p>}
        <button className={styles.btn} onClick={onClose}>Leave (Esc)</button>
      </div>
    </div>
  )
}

// ── hero sheet ──
function HeroSheet({ hero, onClose, onQuit }) {
  useEffect(() => { const k = (e) => { if (e.code === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className={styles.overlay}>
      <div className={`${styles.window} ${styles.shopWin}`}>
        <h2>{hero.name} — Lv {hero.lvl} {RACES[hero.race].name} {CLASSES[hero.cls].name}</h2>
        <div className={styles.statGrid}>
          <span>HP {Math.ceil(hero.hp)}/{hero.maxHp}</span><span>MP {Math.floor(hero.mp)}/{hero.maxMp}</span><span>ATK {hero.atk}</span><span>MAG {hero.mag}</span><span>DEF {hero.def}</span><span>SPD {hero.spd}</span>
          <span>XP {hero.xp}/{XP_FOR(hero.lvl)}</span><span>GOLD {hero.gold}</span><span>{GEAR.weapon[hero.gear.weapon].name} weapon</span><span>{GEAR.armor[hero.gear.armor].name} armor</span>
        </div>
        <h3>SKILLS (K to use · Q or 1-6 to switch)</h3>
        <div className={styles.skillList}>{skillsFor(hero).map(id => <div key={id}><b>{SKILLS[id].name}</b> ({SKILLS[id].mp} MP) — {SKILLS[id].desc}</div>)}</div>
        <h3>ITEMS (F drinks a potion)</h3>
        <div className={styles.skillList}>{Object.entries(hero.items).filter(([, n]) => n > 0).map(([id, n]) => <div key={id}>{ITEMS[id].icon} {ITEMS[id].name} ×{n}</div>)}</div>
        <div className={styles.row}><button className={styles.btn} onClick={onClose}>Back (Esc)</button>{onQuit && <button className={styles.btn} onClick={onQuit}>Quit to the map</button>}</div>
      </div>
    </div>
  )
}

const MON_COLORS = { slime: '#5ad84a', goblin: '#8ac84a', bee: '#ffd23a', wolf: '#5a5a7a', spider: '#4a3a5a', shroom: '#d83a3a', bat: '#ff6a1a', golem: '#a83a1a', imp: '#5ac8ff', yeti: '#e8f0ff', skeleton: '#e8e4d0', ghost: '#c8d8ff', gargoyle: '#7a7a8a' }

function drawLevel(ctx, s, hero, cam, t) {
  const theme = s.L.theme, T = THEMES[theme]
  // sky
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1])
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH)
  // two layers of parallax scenery
  const far = shade(T.side, theme === 'meadow' || theme === 'peaks' ? 0.35 : -0.25)
  const near = shade(T.top2, theme === 'castle' || theme === 'caves' ? -0.3 : -0.1)
  if (theme === 'meadow') for (let k = 0; k < 5; k++) { const cx = ((k * 140 - cam * 0.1 + t * 6) % (VW + 120) + VW + 120) % (VW + 120) - 60; ctx.fillStyle = '#ffffff'; ctx.fillRect(cx, 30 + (k % 3) * 18, 36, 8); ctx.fillRect(cx + 6, 24 + (k % 3) * 18, 20, 8) }
  for (let layer = 0; layer < 2; layer++) {
    const f = layer ? 0.5 : 0.2, col = layer ? near : far
    const off = cam * f
    ctx.fillStyle = col
    if (theme === 'caves' || theme === 'castle') {
      for (let x = -(off % 40) - 40; x < VW + 40; x += 40) { const i = Math.floor((x + off) / 40); const h2 = 20 + ((i * 37) % 30 + 30) % 30; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 12, h2 + (layer ? 10 : 30)); ctx.lineTo(x + 24, 0); ctx.fill() }
      if (theme === 'castle' && !layer) for (let x = -(off % 96) - 96; x < VW + 96; x += 96) { ctx.fillRect(x, 70, 30, 160); for (let k = 0; k < 3; k++) ctx.fillRect(x + k * 11, 62, 8, 8); ctx.fillStyle = '#ffd23a55'; ctx.fillRect(x + 12, 90, 6, 10); ctx.fillStyle = col }
      continue
    }
    for (let x = -(off % 4) - 4; x < VW + 4; x += 4) {
      const wx = x + off
      const hgt = theme === 'peaks' ? 50 + Math.abs(((wx * 0.6) % 120) - 60) * (layer ? 0.6 : 1.3) : 40 + Math.sin(wx * 0.02) * 16 + Math.sin(wx * 0.05) * 8 + (layer ? -10 : 20)
      ctx.fillRect(Math.round(x), VH - hgt - (layer ? 20 : 40), 4, hgt + 60)
      if (theme === 'peaks' && !layer && hgt > 115) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x), VH - hgt - 40, 4, 8); ctx.fillStyle = col }
    }
    if (theme === 'woods' && layer) for (let x = -(off % 56) - 56; x < VW + 56; x += 56) { ctx.fillStyle = '#1e4a22'; ctx.fillRect(x + 22, 60, 8, 140); ctx.beginPath(); ctx.arc(x + 26, 60, 22, 0, Math.PI * 2); ctx.fill() }
  }
  // tiles
  const c0 = Math.floor(cam / TS) - 1, c1 = c0 + Math.ceil(VW / TS) + 2
  const grid = s.L.grid
  for (let y = 0; y < ROWS; y++) for (let x = c0; x <= c1; x++) {
    const ch = (grid[y] || [])[x]
    if (!ch || ch === '.') continue
    const bump = s.bumps[`${x},${y}`] ? -3 : 0
    let img
    if (ch === 'G') img = sideTile(grid[y - 1]?.[x] === 'G' ? 'fill' : 'top', theme)
    else if (ch === 'B') img = sideTile('brick', theme)
    else if (ch === '?') img = sideTile('q', theme, Math.floor(t * 3) % 2)
    else if (ch === 'U') img = sideTile('used', theme)
    else if (ch === 'R') img = sideTile('rock', theme)
    else if (ch === '-') img = sideTile('plat', theme)
    else if (ch === '^') img = sideTile('spike', theme)
    else if (ch === 'L') img = sideTile('lava', theme, Math.floor(t * 4) % 4)
    else if (ch === 'W') img = sideTile('water', theme, Math.floor(t * 4) % 4)
    if (img) ctx.drawImage(img, x * TS - cam, y * TS + bump)
  }
  // merchant, checkpoint, goal
  const L = s.L
  blit(ctx, objectSprite('merchant', theme), L.merchant.x - 16 - cam, L.merchant.y - 32)
  if (L.checkpoint) blit(ctx, objectSprite('statue', theme, s.checkpoint ? Math.floor(t * 3) % 2 : 0), L.checkpoint.x - 16 - cam, L.checkpoint.y - 32)
  if (L.goal) {
    const gx = L.goal.x - cam, gy = L.goal.y
    ctx.fillStyle = '#e8e8f0'; ctx.fillRect(gx, gy - 120, 3, 120)
    ctx.fillStyle = '#ffd23a'; ctx.fillRect(gx - 1, gy - 124, 5, 5)
    ctx.fillStyle = CLASSES[hero.cls].colors[1]; ctx.beginPath(); ctx.moveTo(gx + 3, gy - 116); ctx.lineTo(gx + 26, gy - 108 + Math.sin(t * 6) * 2); ctx.lineTo(gx + 3, gy - 100); ctx.fill()
    ctx.fillStyle = '#8a6a5a'; ctx.fillRect(gx + 40, gy - 48, 56, 48); ctx.fillStyle = '#6a4a3a'
    for (let k = 0; k < 4; k++) ctx.fillRect(gx + 40 + k * 16, gy - 56, 8, 8)
    ctx.fillStyle = '#1a1220'; ctx.fillRect(gx + 60, gy - 22, 16, 22)
  }
  // coins + dropped items
  ctx.font = '10px sans-serif'
  for (const c of s.coins) { if (c.taken) continue; const x = c.x - cam; if (x < -10 || x > VW + 10) continue; if (c.item) ctx.fillText(ITEMS[c.item].icon, x - 5, c.y + 4); else blit(ctx, coinSprite(Math.floor(t * 8 + c.x) % 4), x - 5, c.y - 6) }
  // monsters
  for (const e of s.enemies) {
    if (!e.alive) continue
    const x = e.x - cam
    if (x < -40 || x > VW + 40) continue
    const spr = monsterSprite(e.type, MON_COLORS[e.type], Math.floor(t * 4 + e.x) % 2, 0.75)
    ctx.save()
    if (e.flash > 0) ctx.filter = 'brightness(3)'
    if (e.stun > 0) ctx.globalAlpha = 0.7
    blit(ctx, spr, x - spr.width / 2, e.y - spr.height + 1, (e.flyer ? e.vx : e.dir) > 0)
    ctx.restore()
    if (e.hp < e.maxHp) { ctx.fillStyle = '#1a1220'; ctx.fillRect(x - 9, e.y - spr.height - 3, 18, 3); ctx.fillStyle = '#ff4a4a'; ctx.fillRect(x - 8, e.y - spr.height - 2, 16 * Math.max(0, e.hp / e.maxHp), 1) }
    if (e.stun > 0) { ctx.fillStyle = '#ffe46a'; ctx.fillRect(x - 6 + Math.sin(t * 10) * 4, e.y - spr.height - 6, 2, 2) }
  }
  // boss
  if (s.boss && s.boss.alive) {
    const b = s.boss, x = b.x - cam
    const spr = monsterSprite(b.id, b.d.color, Math.floor(t * 3) % 2, b.d.size * 0.75 * (b.phase2 ? 1.15 : 1))
    ctx.save(); if (b.flash > 0) ctx.filter = 'brightness(2.5)'
    const windup = b.state === 'charge' && b.stateT > 1.0 / Math.sqrt(b.hp < b.maxHp / 2 ? 1.35 : 1) ? (Math.floor(t * 30) % 2 ? 2 : -2) : 0
    if (windup) ctx.filter = 'brightness(1.6)'
    blit(ctx, spr, x - spr.width / 2 + windup, b.y - spr.height + 2, b.dir > 0)
    ctx.restore()
  }
  // player (flickers while invincible)
  const p = s.p
  if (!(p.inv > 0 && Math.floor(t * 16) % 2 === 0)) blit(ctx, heroSprite(hero.race, hero.cls, p.pose), p.x - 16 - cam, p.y - 31, p.face < 0)
  if (p.minion > 0) blit(ctx, monsterSprite('skeleton', '#e8e4d0', Math.floor(t * 4) % 2, 0.55), p.x - p.face * 22 - 10 - cam, p.y - 20, p.face > 0)
  if (p.buffs.defUp || p.buffs.allUp) { ctx.strokeStyle = 'rgba(120,200,255,0.7)'; ctx.beginPath(); ctx.arc(p.x - cam, p.y - 12, 16, 0, Math.PI * 2); ctx.stroke() }
  // your shots
  for (const sh of s.shots) {
    const x = sh.x - cam
    if (sh.kind === 'arrow') { ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x - 6, sh.y, 12, 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(sh.vx > 0 ? x + 5 : x - 7, sh.y - 1, 2, 3) }
    else if (sh.kind === 'big') { ctx.fillStyle = sh.color; ctx.beginPath(); ctx.arc(x, sh.y, 6 + Math.sin(t * 20), 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, sh.y - 1, 2, 2) }
    else if (sh.kind === 'note') { ctx.fillStyle = '#ff8ae8'; ctx.fillRect(x, sh.y - 6, 1, 7); ctx.fillRect(x - 3, sh.y, 4, 3) }
    else if (sh.kind === 'bone') { ctx.fillStyle = '#f0e8d0'; ctx.fillRect(x - 4, sh.y, 8, 2) }
    else { ctx.fillStyle = hero.cls === 'necromancer' ? '#9aff6a' : '#5ad8ff'; ctx.fillRect(x - 3, sh.y - 2, 6, 5); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, sh.y - 1, 2, 2) }
  }
  // monster + boss attacks
  for (const sh of s.enemyShots) {
    const x = sh.x - cam
    if (sh.kind === 'root') { if (sh.warn > 0) { ctx.fillStyle = `rgba(255,60,60,${0.4 + Math.sin(t * 20) * 0.3})`; ctx.fillRect(x - 7, sh.y - 3, 14, 3) } else { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x - 4, sh.y - 30, 8, 30); ctx.fillStyle = '#4a8a2a'; ctx.fillRect(x - 6, sh.y - 32, 12, 4) } }
    else if (sh.kind === 'wave') { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 6, sh.y - 8, 12, 8); ctx.fillStyle = '#a8d8ff'; ctx.fillRect(x - 4, sh.y - 12, 8, 4) }
    else { ctx.fillStyle = { fire: '#ff7a1a', orb: '#b06aff', ice: '#a8e8ff', acorn: '#8a5a2a', boulder: '#c8d8e8' }[sh.kind] || '#fff'; ctx.beginPath(); ctx.arc(x, sh.y, sh.kind === 'boulder' ? 6 : 4, 0, Math.PI * 2); ctx.fill() }
  }
  // effects
  for (const f of s.fx) {
    const x = f.x - cam, k = f.t / 0.4
    ctx.globalAlpha = Math.max(0, 1 - k)
    if (f.kind === 'slash') { ctx.strokeStyle = f.color || '#fff'; ctx.lineWidth = f.big ? 3 : 2; ctx.beginPath(); if (f.face > 0) ctx.arc(x - 6, f.y, f.big ? 22 : 14, -1.2, 0.9); else ctx.arc(x + 6, f.y, f.big ? 22 : 14, Math.PI - 0.9, Math.PI + 1.2); ctx.stroke() }
    else if (f.kind === 'blast') { ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, f.y, f.r * k + 6, 0, Math.PI * 2); ctx.stroke() }
    else if (f.kind === 'sparkle') { ctx.fillStyle = '#ffffa0'; for (let i = 0; i < 6; i++) ctx.fillRect(x + Math.cos(i + f.t * 10) * 14, f.y + Math.sin(i * 2 + f.t * 10) * 14 - k * 10, 2, 2) }
    else if (f.kind === 'poof') { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) ctx.fillRect(x + Math.cos(i) * k * 14, f.y + Math.sin(i) * k * 14, 3, 3) }
    else if (f.kind === 'shock') { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 40 * k - 10, f.y - 3, 20 + 80 * k, 3) }
    ctx.globalAlpha = 1
  }
  ctx.lineWidth = 1
  // floating numbers
  ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'
  for (const tx of s.texts) { const y = tx.y - tx.t * 20; ctx.fillStyle = '#1a1220'; ctx.fillText(tx.text, tx.x - cam + 1, y + 1); ctx.fillStyle = tx.color; ctx.fillText(tx.text, tx.x - cam, y) }
  ctx.textAlign = 'left'
}

// ── a level (side view) ──
function Level({ hero, index, onExit }) {
  const canvasRef = useRef(null)
  const [ui, setUi] = useState({})
  const [panel, setPanel] = useState(null) // null | shop | sheet | dead | clear | won
  const [banner, setBanner] = useState(null)
  const panelRef = useRef(panel)
  panelRef.current = panel
  const sRef = useRef(null)
  if (!sRef.current) sRef.current = startLevel(hero, index)

  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    const keys = new Set(), tapped = new Set()
    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if (!e.repeat) tapped.add(e.code)
      keys.add(e.code)
      if (panelRef.current) return
      const s = sRef.current
      if (e.code === 'Escape') setPanel('sheet')
      if ((e.code === 'KeyE' || e.code === 'Enter') && Math.abs(s.p.x - s.L.merchant.x) < 24) setPanel('shop')
      if (e.code === 'KeyQ' && !e.repeat) { s.skillIdx = (s.skillIdx + 1) % skillsFor(hero).length; SFX.move() }
      const d = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code)
      if (d >= 0 && d < skillsFor(hero).length) { s.skillIdx = d; SFX.move() }
    }
    const onKeyUp = (e) => keys.delete(e.code)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    if (import.meta.env.DEV) window.__pv = { get s() { return sRef.current }, hero }
    let last = performance.now(), raf = 0, hudT = 0, t = 0, cam = 0, shake = 0
    const has = (...k) => k.some(c => keys.has(c))
    const tap = (...k) => k.some(c => tapped.has(c))
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt
      const s = sRef.current
      if (!panelRef.current) {
        step(s, {
          left: has('ArrowLeft', 'KeyA'), right: has('ArrowRight', 'KeyD'), down: has('ArrowDown', 'KeyS'),
          jump: has('Space', 'ArrowUp', 'KeyW', 'KeyZ'), jumpPressed: tap('Space', 'ArrowUp', 'KeyW', 'KeyZ'),
          attack: has('KeyJ', 'KeyX'), skill: tap('KeyK', 'KeyC'), item: tap('KeyF'),
        }, dt)
      }
      tapped.clear()
      for (const ev of s.events) {
        const f = { jump: SFX.jump, swing: SFX.swing, hit: SFX.hit, hurt: SFX.hurt, stomp: SFX.stomp, coin: SFX.coin, bonk: SFX.bonk, skill: SFX.skill, item: SFX.heal, fall: SFX.fall, slam: SFX.slam, checkpoint: SFX.heal }[ev.type]
        if (f) f()
        if (ev.type === 'hurt' || ev.type === 'slam') shake = 0.25
        if (ev.type === 'levelUp') { SFX.lvl(); const learned = ev.ups.flatMap(u => u.learned); setBanner({ k: Math.random(), text: `⭐ LEVEL ${ev.ups[ev.ups.length - 1].lvl}!${learned.length ? ' New skill: ' + learned.map(x => SKILLS[x].name).join(', ') : ''}` }) }
        if (ev.type === 'bossWake') { SFX.boss(); setBanner({ k: Math.random(), text: `⚠ ${ev.name} ⚠` }) }
        if (ev.type === 'bossMove') setBanner({ k: Math.random(), text: ev.text })
        if (ev.type === 'checkpoint') setBanner({ k: Math.random(), text: '✨ Checkpoint — healed!' })
        if (ev.type === 'noItem') setBanner({ k: Math.random(), text: 'No potions! Buy some from the merchant.' })
      }
      s.events.length = 0
      if (s.status === 'dead' && !panelRef.current) { panelRef.current = 'dead'; setPanel('dead') }
      if ((s.status === 'clear' || s.status === 'won') && !panelRef.current) { SFX.clear(); panelRef.current = s.status; setPanel(s.status) }
      // camera follows you, a little ahead
      const focus = s.bossAwake && s.boss?.alive ? Math.max(s.p.x - VW * 0.25, Math.min(s.p.x + VW * 0.25, (s.p.x + s.boss.x) / 2)) - VW / 2 : s.p.x - VW * 0.4
      const target = Math.max(0, Math.min(s.L.W * TS - VW, focus))
      cam += (target - cam) * Math.min(1, dt * 8)
      if (shake > 0) shake -= dt
      drawLevel(ctx, s, hero, Math.round(cam + (shake > 0 ? (Math.random() - 0.5) * 4 : 0)), t)
      hudT -= dt
      if (hudT <= 0) {
        hudT = 0.1
        const list = skillsFor(hero)
        setUi({ hp: Math.ceil(hero.hp), maxHp: hero.maxHp, mp: Math.floor(hero.mp), maxMp: hero.maxMp, lvl: hero.lvl, xp: hero.xp, gold: hero.gold, skill: list[s.skillIdx % list.length], skills: list, potions: (hero.items.potion || 0) + (hero.items.hiPotion || 0), boss: s.bossAwake && s.boss?.alive ? { name: s.boss.d.name, hp: s.boss.hp / s.boss.maxHp } : null, nearShop: Math.abs(s.p.x - s.L.merchant.x) < 24 })
      }
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const s = sRef.current
  const info = levelInfo(index)
  const respawn = () => {
    hero.hp = hero.maxHp; hero.mp = hero.maxMp; hero.gold = Math.floor(hero.gold * 0.75)
    if (s.bossAwake && s.boss) {
      // a boss fight restarts fresh at the arena door
      Object.assign(s.boss, { hp: s.boss.maxHp, phase2: false, split: false, alive: true, x: s.L.arena.x1 - 130, state: 'intro', stateT: 1.5 })
      s.enemies.forEach(e => { if (e.x > s.L.arena.x0) e.alive = false })
      s.enemyShots = []
      Object.assign(s.p, { x: s.L.arena.x0 + 4 * TS, y: s.L.arena.floor, vx: 0, vy: 0, inv: 2, hurt: 0 })
    } else {
      const cp = s.checkpoint || s.L.start
      Object.assign(s.p, { x: cp.x, y: cp.y, vx: 0, vy: 0, inv: 2, hurt: 0 })
    }
    s.status = 'playing'
    setPanel(null)
  }
  return (
    <div className={styles.stage}>
      <canvas ref={canvasRef} width={VW} height={VH} className={styles.screenCanvas} />
      <div className={`${styles.window} ${styles.statusBox}`}>
        <b>{hero.name}</b> <span className={styles.lv}>Lv{ui.lvl}</span> <span className={styles.gold2}>{ui.gold} G</span>
        <div className={styles.barRow}>HP<div className={styles.bar}><i style={{ width: `${(ui.hp / ui.maxHp) * 100}%`, background: ui.hp < ui.maxHp * 0.3 ? '#ff4a4a' : '#5aff6a' }} /></div><small>{ui.hp}/{ui.maxHp}</small></div>
        <div className={styles.barRow}>MP<div className={styles.bar}><i style={{ width: `${(ui.mp / ui.maxMp) * 100}%`, background: '#5ab8ff' }} /></div><small>{ui.mp}/{ui.maxMp}</small></div>
        <div className={styles.barRow}>XP<div className={styles.bar}><i style={{ width: `${(ui.xp / XP_FOR(ui.lvl || 1)) * 100}%`, background: '#ffd23a' }} /></div><small>🧪×{ui.potions}</small></div>
      </div>
      <div className={`${styles.window} ${styles.landName}`}>{info.name}{info.boss ? ' 👑' : ''}</div>
      {ui.skill && (
        <div className={`${styles.window} ${styles.skillBar}`}>
          {ui.skills.map((id, i) => <span key={id} className={id === ui.skill ? styles.skillOn : ''}>{i + 1}·{SKILLS[id].name} <small>{SKILLS[id].mp}</small></span>)}
        </div>
      )}
      {ui.boss && <div className={`${styles.window} ${styles.bossBar}`}><b>{ui.boss.name}</b><div className={styles.bar}><i style={{ width: `${ui.boss.hp * 100}%`, background: '#ff4a4a' }} /></div></div>}
      {ui.nearShop && !panel && <div className={`${styles.window} ${styles.prompt}`}>E — Shop</div>}
      {!panel && <div className={styles.hint}>←→ run · SPACE jump (stomp!) · J attack · K skill (Q / 1-6 switch) · F potion · ↓ drop down · Esc menu</div>}
      {banner && <div key={banner.k} className={`${styles.window} ${styles.toast}`} onAnimationEnd={() => setBanner(null)}>{banner.text}</div>}
      {panel === 'shop' && <Shop hero={hero} onClose={() => setPanel(null)} />}
      {panel === 'sheet' && <HeroSheet hero={hero} onClose={() => setPanel(null)} onQuit={() => { hero.hp = hero.maxHp; hero.mp = hero.maxMp; saveGame(hero); onExit('quit') }} />}
      {panel === 'dead' && (
        <div className={styles.overlay}><div className={`${styles.window} ${styles.shopWin}`}>
          <h2>YOU FAINTED…</h2>
          <p className={styles.desc}>You wake up {s.bossAwake ? 'at the boss door' : s.checkpoint ? 'at the checkpoint statue' : 'at the start of the level'} with full HP — but a quarter of your gold is gone.</p>
          <div className={styles.row}><button className={styles.bigBtn} autoFocus onClick={respawn}>Keep going!</button><button className={styles.btn} onClick={() => { hero.hp = hero.maxHp; hero.mp = hero.maxMp; hero.gold = Math.floor(hero.gold * 0.75); saveGame(hero); onExit('quit') }}>Back to the map</button></div>
        </div></div>
      )}
      {(panel === 'clear' || panel === 'won') && (
        <div className={styles.overlay}><div className={`${styles.window} ${styles.shopWin}`}>
          <h2>{s.bossReward ? `👑 ${BOSSES[info.land.boss].name} DEFEATED!` : '🏁 LEVEL CLEAR!'}</h2>
          {s.bossReward && <p className={styles.desc}>+{s.bossReward.xp} XP · +{s.bossReward.gold} gold · a Big Potion!{s.bossReward.ups.length ? ` ⭐ Now level ${hero.lvl}!` : ''}</p>}
          <p className={styles.desc}>Gold now: {hero.gold}. {panel === 'clear' && !s.bossReward ? 'Next up: the boss of this land!' : ''}</p>
          <button className={styles.bigBtn} autoFocus onClick={() => onExit(panel)}>{panel === 'won' ? 'See the ending ▶' : 'Onward ▶'}</button>
        </div></div>
      )}
    </div>
  )
}

// ── the adventure map ──
function WorldMap({ hero, onPlay, onShop, onSheet, onQuit, panelOpen }) {
  const next = Math.min(hero.level, LEVEL_COUNT - 1)
  useEffect(() => {
    if (panelOpen) return
    const k = (e) => { if (e.code === 'Enter') { e.preventDefault(); onPlay(next) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [next, onPlay, panelOpen])
  return (
    <div className={styles.screen}>
      <h1 className={styles.title}>THE ADVENTURE MAP</h1>
      <div className={styles.mapGrid}>
        {LANDS.map((land, li) => (
          <div key={land.id} className={`${styles.window} ${styles.mapLand}`} style={{ background: `linear-gradient(${THEMES[land.theme].sky[0]}, ${THEMES[land.theme].top2})` }}>
            <b>{land.name}</b>
            <div className={styles.mapNodes}>
              {[0, 1].map(k => {
                const idx = li * 2 + k
                const done = hero.cleared.includes(idx), open = idx <= hero.level || UNLOCK_ALL
                return <button key={k} disabled={!open} className={`${styles.node} ${done ? styles.nodeDone : ''} ${idx === next ? styles.nodeNext : ''}`} onClick={() => onPlay(idx)}>{done ? '★ ' : open ? '' : '🔒 '}{li + 1}-{k + 1}{k === 1 ? ' 👑' : ''}</button>
              })}
            </div>
            <small>Boss: {BOSSES[land.boss].name}</small>
          </div>
        ))}
      </div>
      <div className={styles.row}>
        <button className={styles.bigBtn} onClick={() => onPlay(next)}>▶ PLAY {levelInfo(next).name}</button>
        <button className={styles.btn} onClick={onShop}>🧙 Shop ({hero.gold} G)</button>
        <button className={styles.btn} onClick={onSheet}>📜 Hero</button>
        <button className={styles.btn} onClick={onQuit}>Save & quit</button>
      </div>
    </div>
  )
}

export default function PixelvaleLegends() {
  const [screen, setScreen] = useState('title') // title | create | map | level | win
  const [hero, setHero] = useState(null)
  const [levelIdx, setLevelIdx] = useState(0)
  const [levelKey, setLevelKey] = useState(0)
  const [panel, setPanel] = useState(null)
  const saved = loadGame()
  const play = (i) => { SFX.ok(); hero.hp = hero.maxHp; hero.mp = hero.maxMp; setPanel(null); setLevelIdx(i); setLevelKey(k => k + 1); setScreen('level') }
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.screen}>
          <h1 className={styles.logo}>PIXELVALE<br /><span>LEGENDS</span></h1>
          <p className={styles.tagline}>A 16-bit side-scrolling adventure: choose your race and class, run and jump through five lands, fight monsters, and defeat the Shadow King.</p>
          <div className={`${styles.window} ${styles.titleMenu}`}>
            {saved && <button className={styles.cmd} onClick={() => { setHero(saved); setScreen('map') }}>▶ CONTINUE <small>{saved.name} · Lv{saved.lvl} {CLASSES[saved.cls].name} · {levelInfo(Math.min(saved.level, LEVEL_COUNT - 1)).name}</small></button>}
            <button className={styles.cmd} onClick={() => setScreen('create')}>✦ NEW GAME</button>
          </div>
          <p className={styles.hint2}>←→ run · SPACE jump (stomp monsters!) · J attack · K skill · F potion</p>
          <Link to="/" className={styles.backLink}>← Back to GameHub</Link>
        </div>
      )}
      {screen === 'create' && <Create onBack={() => setScreen('title')} onDone={(h) => { saveGame(h); setHero(h); setScreen('map') }} />}
      {screen === 'map' && hero && (
        <>
          <WorldMap hero={hero} onPlay={play} panelOpen={!!panel} onShop={() => setPanel('shop')} onSheet={() => setPanel('sheet')} onQuit={() => { saveGame(hero); setScreen('title') }} />
          {panel === 'shop' && <Shop hero={hero} onClose={() => { setPanel(null); saveGame(hero) }} />}
          {panel === 'sheet' && <HeroSheet hero={hero} onClose={() => setPanel(null)} />}
        </>
      )}
      {screen === 'level' && hero && (
        <Level key={levelKey} hero={hero} index={levelIdx} onExit={(how) => {
          if (how === 'clear' || how === 'won') {
            if (!hero.cleared.includes(levelIdx)) hero.cleared.push(levelIdx)
            const info = levelInfo(levelIdx)
            if (info.boss && !hero.beaten.includes(info.land.id)) hero.beaten.push(info.land.id)
            hero.level = Math.max(hero.level, Math.min(LEVEL_COUNT - 1, levelIdx + 1))
          }
          hero.hp = hero.maxHp; hero.mp = hero.maxMp
          saveGame(hero)
          setScreen(how === 'won' ? 'win' : 'map')
        }} />
      )}
      {screen === 'win' && hero && (
        <div className={styles.screen}>
          <h1 className={styles.logo}>THE END<br /><span>…OR IS IT?</span></h1>
          <div className={`${styles.window} ${styles.shopWin}`}>
            <p className={styles.desc}>The Shadow King shatters into a thousand pixels, and light floods back into all five lands. {hero.name} the {RACES[hero.race].name} {CLASSES[hero.cls].name} is a LEGEND of Pixelvale!</p>
            <p className={styles.desc}>Final level: {hero.lvl}. Try a different race and class next time — every combo plays differently!</p>
            <button className={styles.bigBtn} onClick={() => setScreen('map')}>Back to the map</button>
          </div>
        </div>
      )}
    </div>
  )
}
