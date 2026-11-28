import { useState } from 'react'
import styles from '../SatisfyingToybox.module.css'
import { playPop } from '../sound.js'

// Toy Pack (GameHub expansion): a rainbow silicone pop-it. Pop every
// bubble, then FLIP it over and pop them all again.
const ROWS = 6
const COLS = 6
const RAINBOW = ['#ff5a5a', '#ff9a3a', '#ffd447', '#5ad16a', '#5ab0ff', '#a05aff']

export default function PopIt() {
  const [down, setDown] = useState(() => new Array(ROWS * COLS).fill(false))
  const [flipped, setFlipped] = useState(false)
  const count = down.filter(Boolean).length
  const press = (i) => {
    if (down[i]) return
    const next = down.slice()
    next[i] = true
    setDown(next)
    playPop(300 + (i % COLS) * 40 + Math.random() * 30, 0.07)
  }
  const flip = () => { setDown(new Array(ROWS * COLS).fill(false)); setFlipped(f => !f); playPop(180, 0.2) }
  return (
    <div className={styles.toyPanel}>
      <div className={styles.toyToolbar}>
        <span className={styles.toyStat}>{count} / {ROWS * COLS} popped</span>
        <button className={styles.toyBtn} onClick={flip}>🔄 Flip it over</button>
      </div>
      <div className={styles.popIt} style={{ transform: flipped ? 'scaleX(-1)' : 'none' }}>
        {down.map((d, i) => (
          <button
            key={i}
            type="button"
            className={`${styles.popBubble} ${d ? styles.popBubbleDown : ''}`}
            style={{ '--c': RAINBOW[Math.floor(i / COLS)] }}
            onPointerDown={() => press(i)}
            aria-label={d ? 'popped' : 'pop it'}
          />
        ))}
      </div>
      {count === ROWS * COLS && <p className={styles.toyMsg}>🎉 All popped! Flip it over and do it again!</p>}
    </div>
  )
}
