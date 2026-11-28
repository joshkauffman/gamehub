import { useEffect, useRef, useState } from 'react'
import styles from '../SatisfyingToybox.module.css'
import { playPop } from '../sound.js'

// Toy Pack (GameHub expansion): drag the wand to blow shimmery bubbles,
// then click them to pop.
const W = 640
const H = 400

export default function BubbleWand() {
  const canvasRef = useRef(null)
  const bubblesRef = useRef([])
  const [popped, setPopped] = useState(0)

  useEffect(() => {
    const canvas = canvasRef.current
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    let blowing = false
    let last = null
    const pos = (e) => {
      const r = canvas.getBoundingClientRect()
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }
    }
    const tryPop = (p) => {
      const bs = bubblesRef.current
      for (let i = bs.length - 1; i >= 0; i--) {
        const b = bs[i]
        if (Math.hypot(b.x - p.x, b.y - p.y) < b.r) {
          bs.splice(i, 1)
          playPop(700 - b.r * 6, 0.06)
          setPopped(n => n + 1)
          return true
        }
      }
      return false
    }
    const onDown = (e) => { const p = pos(e); if (!tryPop(p)) { blowing = true; last = p } }
    const onMove = (e) => {
      if (!blowing) return
      const p = pos(e)
      const sp = Math.hypot(p.x - last.x, p.y - last.y)
      if (sp > 6 && bubblesRef.current.length < 70) {
        bubblesRef.current.push({ x: p.x, y: p.y, r: 10 + Math.random() * 26, vx: (p.x - last.x) * 0.05, vy: -0.4 - Math.random() * 0.6, hue: Math.random() * 360, t: 0 })
        last = p
      }
    }
    const onUp = () => { blowing = false }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    let raf
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const g = ctx.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#9fdcff'); g.addColorStop(1, '#e8f7ff')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#7fd06a'
      ctx.fillRect(0, H - 30, W, 30)
      for (const b of bubblesRef.current) {
        b.t += 0.016
        b.x += b.vx + Math.sin(b.t * 2 + b.hue) * 0.3
        b.y += b.vy
        b.vx *= 0.99
        const grd = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r)
        grd.addColorStop(0, 'rgba(255,255,255,0.05)')
        grd.addColorStop(0.8, `hsla(${(b.hue + b.t * 80) % 360},90%,70%,0.25)`)
        grd.addColorStop(1, `hsla(${(b.hue + 120 + b.t * 80) % 360},90%,60%,0.65)`)
        ctx.fillStyle = grd
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.85)'
        ctx.beginPath(); ctx.ellipse(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.2, b.r * 0.12, -0.6, 0, Math.PI * 2); ctx.fill()
      }
      bubblesRef.current = bubblesRef.current.filter(b => b.y > -b.r && b.x > -b.r && b.x < W + b.r)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <div className={styles.toyPanel}>
      <div className={styles.toyToolbar}>
        <span className={styles.toyStat}>Drag to blow bubbles · click a bubble to pop it · {popped} popped</span>
      </div>
      <canvas ref={canvasRef} className={styles.packCanvas} style={{ aspectRatio: `${W} / ${H}` }} />
    </div>
  )
}
