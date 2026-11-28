import { useEffect, useRef, useState } from 'react'
import styles from '../SatisfyingToybox.module.css'
import { playChime } from '../sound.js'

// Toy Pack (GameHub expansion): shake the snow globe and watch the snow
// slowly settle over a tiny town.
const W = 420
const H = 460
const CX = W / 2
const CY = 200
const R = 170
const SCENES = ['🏠🎄⛄', '🏰🌲🦌', '🚀🌙⭐']

export default function SnowGlobe() {
  const canvasRef = useRef(null)
  const flakesRef = useRef([])
  const shakeRef = useRef(0)
  const [scene, setScene] = useState(0)
  const sceneRef = useRef(0)
  sceneRef.current = scene

  const shake = () => {
    shakeRef.current = 1
    const fl = flakesRef.current
    for (const f of fl) { f.vx += (Math.random() - 0.5) * 8; f.vy -= 3 + Math.random() * 5 }
    playChime(880 + Math.random() * 300, 0.6)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    flakesRef.current = Array.from({ length: 220 }, () => {
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * (R - 10)
      return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * 0.2 + 120, vx: 0, vy: 0, s: 1 + Math.random() * 2 }
    })
    let raf
    const tick = () => {
      raf = requestAnimationFrame(tick)
      shakeRef.current *= 0.9
      const sx = Math.sin(performance.now() / 30) * shakeRef.current * 8
      ctx.clearRect(0, 0, W, H)
      // base
      ctx.fillStyle = '#8a5a3a'
      ctx.beginPath(); ctx.ellipse(CX, CY + R - 6, R * 0.85, 30, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillRect(CX - R * 0.85, CY + R - 6, R * 1.7, 70)
      ctx.fillStyle = '#6a3a22'
      ctx.beginPath(); ctx.ellipse(CX, CY + R + 64, R * 0.85, 26, 0, 0, Math.PI * 2); ctx.fill()
      ctx.save()
      ctx.translate(sx, 0)
      // the glass ball
      ctx.save()
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip()
      const g = ctx.createLinearGradient(0, CY - R, 0, CY + R)
      g.addColorStop(0, '#2a4a8a'); g.addColorStop(1, '#8fc0e8')
      ctx.fillStyle = g; ctx.fillRect(CX - R, CY - R, R * 2, R * 2)
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.ellipse(CX, CY + R - 20, R, 60, 0, 0, Math.PI * 2); ctx.fill()
      ctx.font = '64px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(SCENES[sceneRef.current], CX, CY + 60)
      // snow
      ctx.fillStyle = '#ffffff'
      for (const f of flakesRef.current) {
        f.vy += 0.03
        f.vx *= 0.97; f.vy *= 0.97
        f.x += f.vx + Math.sin(f.y * 0.05) * 0.2
        f.y += f.vy
        const dx = f.x - CX, dy = f.y - CY
        const d = Math.hypot(dx, dy)
        if (d > R - 4) { f.x = CX + (dx / d) * (R - 4); f.y = CY + (dy / d) * (R - 4); f.vx *= -0.3; f.vy *= -0.3 }
        if (f.y > CY + R - 30 + Math.abs(dx) * 0.05) { f.y = CY + R - 30 + Math.abs(dx) * 0.05; f.vy = 0; f.vx = 0 }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()
      // shine
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.beginPath(); ctx.ellipse(CX - R * 0.45, CY - R * 0.5, R * 0.18, R * 0.08, -0.7, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className={styles.toyPanel}>
      <div className={styles.toyToolbar}>
        <span className={styles.toyStat}>Click the globe (or the button) to shake it!</span>
        <button className={styles.toyBtn} onClick={shake}>❄️ Shake!</button>
        <button className={styles.toyBtn} onClick={() => setScene(s => (s + 1) % SCENES.length)}>🔁 New scene</button>
      </div>
      <canvas ref={canvasRef} className={styles.packCanvas} style={{ aspectRatio: `${W} / ${H}`, maxWidth: 420, cursor: 'pointer' }} onPointerDown={shake} />
    </div>
  )
}
