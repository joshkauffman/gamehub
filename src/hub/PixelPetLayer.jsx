import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { PIXEL_PETS, PET_JOKES, PET_CHEERS, loadPixelPets, activePixelPet, petSprite } from './pixelPet.js'
import { earn, earnedToday } from './coins.js'
import { loadStats, dayKey } from './playStats.js'
import { CATEGORIES } from '../pages/Home.jsx'
import { sfx } from './sound.js'

// ── The pixel pet that follows your mouse around GameHub and every game ──
// It trots after the pointer, sits when you stop, says things now and then,
// and does its special job (presents, coins, game tips). Marked
// data-hub-overlay so photos leave it out.
const SIZE = 48
export default function PixelPetLayer() {
  const [pet, setPet] = useState(() => { const s = loadPixelPets(); return s.show ? activePixelPet() : null })
  useEffect(() => {
    const re = () => { const s = loadPixelPets(); setPet(s.show ? activePixelPet() : null) }
    window.addEventListener('pixelpet-change', re); window.addEventListener('storage', re)
    return () => { window.removeEventListener('pixelpet-change', re); window.removeEventListener('storage', re) }
  }, [])
  if (!pet) return null
  return <Pet key={pet} id={pet} />
}

const HUB_PAGES = ['/', '/pixel-pets', '/idea-board']
let styleAdded = false
function addStyle() {
  if (styleAdded) return; styleAdded = true
  const st = document.createElement('style')
  st.textContent = '@keyframes pixelpet-spark { from { opacity: 1; transform: translate(-50%, -50%) scale(1) } to { opacity: 0; transform: translate(-50%, 20%) scale(0.3) } }'
  document.head.appendChild(st)
}
function Pet({ id }) {
  const { pathname } = useLocation()
  const P = PIXEL_PETS[id]
  const el = useRef(null), img = useRef(null), trailBox = useRef(null)
  const [bubble, setBubble] = useState(null), [coin, setCoin] = useState(null)
  const timer = useRef(null)
  const say = (text, ms = 4000) => { setBubble(text); clearTimeout(timer.current); timer.current = setTimeout(() => setBubble(null), ms) }
  const pos = useRef({ x: window.innerWidth - 90, y: window.innerHeight - 80, tx: window.innerWidth - 90, ty: window.innerHeight - 80, face: -1 })
  // follow the mouse (walking, hopping, flying or s-l-o-w-l-y)
  useEffect(() => {
    addStyle()
    let lastSpark = 0, sparkN = 0
    const mv = (e) => {
      const p = pos.current; p.tx = Math.min(window.innerWidth - SIZE, Math.max(0, e.clientX + 26)); p.ty = Math.min(window.innerHeight - SIZE, Math.max(0, e.clientY + 18))
      if (P.trail && trailBox.current && performance.now() - lastSpark > 35) { // sparkles behind your mouse
        lastSpark = performance.now()
        const d = document.createElement('i'), sz = 4 + Math.random() * 5
        d.style.cssText = `position:absolute;left:${e.clientX + (Math.random() - 0.5) * 10}px;top:${e.clientY + (Math.random() - 0.5) * 10}px;width:${sz}px;height:${sz}px;background:${P.trail[sparkN++ % P.trail.length]};animation:pixelpet-spark 0.8s forwards;pointer-events:none`
        trailBox.current.appendChild(d); setTimeout(() => d.remove(), 820)
      }
    }
    window.addEventListener('pointermove', mv)
    let raf = 0, t = 0
    const f0 = petSprite(id, 0), f1 = petSprite(id, 1)
    const move = P.move || 'walk', slow = move === 'slow' ? 0.3 : 1
    const tick = () => {
      t++
      const p = pos.current, dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy)
      const walking = d > 4
      let lift = 0
      if (walking) {
        let sp = Math.min(d, (2.5 + d * 0.05) * slow)
        if (move === 'hop') { const ph = (t % 24) / 24; sp *= ph < 0.6 ? 2.2 : 0; lift = ph < 0.6 ? Math.sin(ph / 0.6 * Math.PI) * 12 : 0 }
        if (move === 'fly') sp *= 1.3
        p.x += dx / d * sp; p.y += dy / d * sp; if (Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1
      }
      if (move === 'fly') lift = 14 + Math.sin(t / 14) * 4
      else if (walking && move !== 'hop') lift = Math.abs(Math.sin(t / 7)) * 3
      const frame = move === 'fly' ? Math.floor(t / 6) % 2 : walking ? Math.floor(t / (move === 'slow' ? 16 : 7)) % 2 : Math.floor(t / 40) % 2
      if (img.current) { img.current.src = frame ? f1 : f0; img.current.style.transform = `scaleX(${p.face > 0 ? 1 : -1})` }
      if (el.current) el.current.style.transform = `translate(${p.x}px, ${p.y - lift}px)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', mv) }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  // chatter, presents, coins, jokes and break reminders
  useEffect(() => {
    const day = dayKey(), born = Date.now()
    if (P.gift && earn(`pixelpet-gift-${day}`, P.gift)) setTimeout(() => { say(`🎁 ${P.name} brought you a present: ${P.gift} coins!`, 6000); sfx('win') }, 1500)
    else setTimeout(() => say(P.lines[0], 3000), 1200)
    const talk = () => say(P.jokes && Math.random() < 0.6 ? PET_JOKES[Math.floor(Math.random() * PET_JOKES.length)] : P.lines[Math.floor(Math.random() * P.lines.length)], P.jokes ? 6500 : 3500)
    const chat = setInterval(talk, P.jokes ? 35000 : 55000)
    let coinIv = null, clockIv = null
    if (P.finder) coinIv = setInterval(() => {
      if (earnedToday('pixelpet-coin-') >= 10) return
      const p = pos.current
      setCoin({ x: Math.min(window.innerWidth - 40, Math.max(10, p.x + (Math.random() - 0.5) * 200)), y: Math.min(window.innerHeight - 40, Math.max(10, p.y + (Math.random() - 0.5) * 160)), id: Date.now() })
      say('Psst! I found something shiny! ✨', 3500)
    }, 45000)
    if (P.clock) clockIv = setInterval(() => { const m = Math.round((Date.now() - born) / 60000); say(`⏰ We've been playing for ${m} minutes! Time for a stretch and a drink of water?`, 8000) }, 20 * 60000)
    return () => { clearInterval(chat); clearInterval(coinIv); clearInterval(clockIv); clearTimeout(timer.current) }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  // cheering you on inside games
  useEffect(() => {
    if (!P.cheer || HUB_PAGES.includes(pathname)) return
    const iv = setInterval(() => say('📣 ' + PET_CHEERS[Math.floor(Math.random() * PET_CHEERS.length)], 3000), 40000)
    return () => clearInterval(iv)
  }, [id, pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  // finding games you haven't played (on the GameHub home screen)
  useEffect(() => {
    if (!P.tips || pathname !== '/') return
    const tip = () => {
      const played = loadStats().games || {}
      const all = CATEGORIES.flatMap(c => c.games).filter(g => !played[g.id])
      if (!all.length) { say('You have played EVERY game. Wow!', 5000); return }
      const g = all[Math.floor(Math.random() * all.length)]
      say(`${id === 'robo' ? 'Beep boop! ' : ''}You haven't played ${g.emoji || ''} ${g.title} yet. Try it!`, 7000)
    }
    const first = setTimeout(tip, 4000), iv = setInterval(tip, 40000)
    return () => { clearTimeout(first); clearInterval(iv) }
  }, [id, pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!coin) return; const h = setTimeout(() => setCoin(null), 15000); return () => clearTimeout(h) }, [coin])
  const grab = () => { if (earn(`pixelpet-coin-${coin.id}`, 1)) { say('+1 coin! Good job! 🪙', 2500); sfx('win') } setCoin(null) }
  return <div data-hub-overlay style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9998 }}>
    <div ref={trailBox} style={{ position: 'absolute', inset: 0 }} />
    <div ref={el} style={{ position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE, willChange: 'transform', opacity: P.see ? 0.75 : 1 }}>
      <img ref={img} alt="" src={petSprite(id, 0)} width={SIZE} height={SIZE} style={{ imageRendering: 'pixelated', filter: 'drop-shadow(0 3px 0 rgba(0,0,0,0.35))', display: 'block' }} />
      {bubble && <div style={{ position: 'absolute', bottom: SIZE + 4, left: '50%', transform: 'translateX(-50%)', background: '#fff8e8', color: '#1a1c2c', border: '3px solid #1a1c2c', padding: '4px 8px', font: '16px/1.15 monospace', width: 'max-content', maxWidth: 240, boxShadow: '3px 3px 0 rgba(0,0,0,0.3)' }}>{bubble}</div>}
    </div>
    {coin && <button onClick={grab} aria-label="Grab the coin" style={{ position: 'absolute', left: coin.x, top: coin.y, pointerEvents: 'auto', width: 34, height: 34, borderRadius: '50%', border: '3px solid #8b5a2b', background: 'radial-gradient(circle at 35% 35%, #fff6b0, #ffcd75 45%, #e0a030)', cursor: 'pointer', boxShadow: '0 0 14px #ffcd75', font: 'bold 16px monospace', color: '#8b5a2b' }}>¢</button>}
  </div>
}
