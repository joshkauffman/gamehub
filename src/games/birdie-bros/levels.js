// ── Birdie Bros: building the goblins' towers for each level ──
// Every level is built from pieces (towers, pyramids, forts, bridges) and gets harder as you go.
import { WORLDS, LEVELS_PER_WORLD } from './data.js'

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
// block: { mat, x, y (center), w, h }   goblin: { x, y, r, kind: 'gob' | 'helmet' | 'big' | 'boss' }
export function makeLevel(w, l) {
  const R = rng(w * 100 + l * 7 + 11), W = WORLDS[w], boss = l === LEVELS_PER_WORLD
  const blocks = [], gobs = [], hills = []
  const d = w * 2 + l / 2 // difficulty
  const mat = () => W.mats[Math.floor(R() * W.mats.length)]
  const gobKind = () => { const r = R(); return r < 0.12 + d * 0.03 ? 'big' : r < 0.35 + d * 0.04 ? 'helmet' : 'gob' }
  const gob = (x, y, kind = gobKind()) => gobs.push({ x, y: y + (kind === 'big' ? 0.75 : kind === 'helmet' ? 0.5 : 0.45), r: kind === 'big' ? 0.75 : kind === 'helmet' ? 0.5 : 0.45, kind })
  const block = (m, x, y, bw, bh) => blocks.push({ mat: m, x, y, w: bw, h: bh })
  // a tower: columns and planks, floor after floor, with goblins on each floor
  const tower = (x0, floors, width, base = 0) => {
    let y = base
    for (let f = 0; f < floors; f++) {
      const m = f === 0 && R() < 0.5 ? 'stone' : mat(), m2 = mat()
      block(m === 'tnt' ? 'wood' : m, x0 + 0.2, y + 1.1, 0.4, 2.2); block(m === 'tnt' ? 'wood' : m, x0 + width - 0.2, y + 1.1, 0.4, 2.2)
      if (R() < 0.6) gob(x0 + width / 2, y); else if (R() < 0.3) block('tnt', x0 + width / 2, y + 0.4, 0.8, 0.8)
      block(m2 === 'tnt' ? 'wood' : m2, x0 + width / 2, y + 2.35, width + 0.5, 0.3)
      y += 2.5
    }
    gob(x0 + width / 2, y)
    return y
  }
  const pyramid = (x0, rows, base = 0) => { for (let r = 0; r < rows; r++) for (let k = 0; k < rows - r; k++) { const m = mat(); block(m, x0 + r * 0.5 + k * 1.02 + 0.5, base + r * 1.02 + 0.5, 1, 1) } gob(x0 + rows * 0.51, base + rows * 1.02) }
  const fort = (x0, base = 0) => { const m = mat() === 'tnt' ? 'stone' : mat(); for (let k = 0; k < 3; k++) { block(m, x0 + 0.5, base + 0.5 + k * 1.02, 1, 1); block(m, x0 + 4.1, base + 0.5 + k * 1.02, 1, 1) } block(mat() === 'tnt' ? 'wood' : mat(), x0 + 2.3, base + 3.2, 5, 0.35); gob(x0 + 2.9, base, R() < 0.5 ? 'helmet' : 'gob'); gob(x0 + 1.6, base + 3.4); gob(x0 + 3, base + 3.4); if (R() < 0.5) block('tnt', x0 + 1.5, base + 0.4, 0.8, 0.8) }
  const bridge = (x0, base = 0) => { const yA = tower(x0, 2, 2.4, base); tower(x0 + 6.4, 2, 2.4, base); block('wood', x0 + 4.4, yA + 0.15, 4.6, 0.3); gob(x0 + 4.4, yA + 0.3, 'gob') }
  if (boss) {
    // the boss's big castle, with the boss on top
    hills.push({ x: 34, w: 18, h: 1.2 })
    const b = 1.2
    fort(26.5, b); tower(32.5, 2, 3.4, b); fort(37.5, b)
    const top = b + 5
    block('stone', 34.2, top + 0.15, 4.6, 0.3)
    gobs.push({ x: 34.2, y: top + 0.3 + 1.5, r: 1.5, kind: 'boss' })
  } else {
    // one, two or three structures, harder and taller as you go
    const count = 1 + Math.min(2, Math.floor((l + w) / 3)), xs = [24, 31, 38].slice(0, count)
    const span = count === 1 ? [30] : count === 2 ? [26, 36] : xs
    for (const x of span) {
      const pick = Math.floor(R() * (l < 2 ? 2 : 4))
      const raise = pick !== 3 && R() < 0.25 + w * 0.05 ? 1 + Math.floor(R() * 2) : 0
      if (raise) hills.push({ x: x + 2.4, w: 8, h: raise })
      const floors = 1 + Math.min(2, Math.floor(d / 3 + R() * 2)) // (towers taller than 3 floors wobble over on their own)
      if (pick === 0) tower(x, floors, 3, raise)
      else if (pick === 1) pyramid(x, 2 + Math.min(3, Math.floor(d / 3)), raise)
      else if (pick === 2) fort(x, raise)
      else if (x < 36) bridge(x, raise); else tower(x, floors, 2.6, raise)
    }
  }
  const birds = Math.min(6, Math.max(3, Math.ceil(gobs.length * 0.6) + 1 + (boss ? 2 : 0)))
  return { w, l, boss, blocks, gobs, hills, birds }
}
