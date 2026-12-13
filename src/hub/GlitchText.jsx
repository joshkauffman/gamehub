// ── Glitch text: words that won't hold still ────────────────────────────
// Shows `text` as warped, ever-changing letters that never settle into the
// real thing (used for Nobody Knows, whose name and description nobody can
// read). Every letter is a random glyph that keeps swapping, jumping and
// tilting. Screen readers still get the real text, and the hub's search
// still matches it, because only the rendering is scrambled.
import { useEffect, useMemo, useState } from 'react'

const GLYPHS = 'ABDEFGHJKMNPQRSTWXYZabdefghkmnpqrstwxyzÆØÐÞßĦŁŊŒƎƐƔƩƱΓΔΘΛΞΠΣΦΨΩБДЖЗИЛФЦЧШЩЪЫЬЭЮЯѢѪҖҨӜӬ#%&@§¶¥¤?!<>/\\|{}[]~^░▒▓█▚▞▙▟▛▜◢◣◤◥ʬʭƷƸǂǁ҂ϟϠϡ⌘⍟⍰⎔'
const MARKS = ['̀', '́', '̂', '̃', '̆', '̊', '̖', '̗', '̜', '̣', '̰', '̴', '̵', '̶']
const rnd = (n) => Math.floor(Math.random() * n)
function scramble(text) {
  return Array.from(text, (ch) => {
    if (ch === ' ' && Math.random() < 0.85) return { c: ' ' }
    let c = GLYPHS[rnd(GLYPHS.length)]
    if (Math.random() < 0.3) c += MARKS[rnd(MARKS.length)]
    if (Math.random() < 0.08) c += MARKS[rnd(MARKS.length)]
    return { c, y: (Math.random() - 0.5) * 6, r: (Math.random() - 0.5) * 24, s: 0.8 + Math.random() * 0.45, k: (Math.random() - 0.5) * 30, h: Math.random() < 0.12 ? (Math.random() < 0.5 ? '#ff2a6a' : '#2ad8ff') : null, o: Math.random() < 0.06 ? 0.2 : 1 }
  })
}

export default function GlitchText({ text, className, speed = 110 }) {
  const [chars, setChars] = useState(() => scramble(text))
  const slow = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, [])
  useEffect(() => {
    // every tick, a bunch of the letters change (not all at once, so it shimmers)
    const id = setInterval(() => setChars(prev => {
      const next = scramble(text)
      return prev.length === next.length ? prev.map((p, i) => (Math.random() < 0.55 ? next[i] : p)) : next
    }), slow ? speed * 8 : speed)
    return () => clearInterval(id)
  }, [text, speed, slow])
  return (
    <span className={className} aria-label={text} role="img" style={{ display: 'inline', wordBreak: 'break-all' }}>
      <span aria-hidden="true">
        {chars.map((ch, i) => ch.c === ' '
          ? ' '
          : <span key={i} style={{ display: 'inline-block', transform: `translateY(${ch.y}px) rotate(${ch.r}deg) scaleY(${ch.s}) skewX(${ch.k}deg)`, color: ch.h || undefined, opacity: ch.o, textShadow: '1px 0 rgba(255,42,106,0.55), -1px 0 rgba(42,216,255,0.55)' }}>{ch.c}</span>)}
      </span>
    </span>
  )
}
