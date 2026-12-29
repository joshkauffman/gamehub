// ── Snakes & Ladders and Ludo: dice games for 2 to 4 players (any of them can be the computer) ──
export const COLORS = [{ name: 'Red', c: '#e8453c' }, { name: 'Blue', c: '#3a7ae8' }, { name: 'Green', c: '#3aa84a' }, { name: 'Yellow', c: '#f2c230' }]
export const roll = () => 1 + Math.floor(Math.random() * 6)

// ── Snakes & Ladders: 1 to 100; ladders take you up, snakes slide you down; land exactly on 100 to win ──
export const JUMPS = { 4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91, 17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78 }
export function snakesMove(pos, d) {
  let to = pos + d, bounced = false
  if (to > 100) { to = 100 - (to - 100); bounced = true }
  const jump = JUMPS[to]
  return { landed: to, to: jump || to, ladder: jump > to, snake: jump && jump < to, bounced, win: (jump || to) === 100 }
}
// square number → row/col on a 10×10 board (1 is bottom-left, rows snake back and forth)
export function snakesCell(n) { const k = n - 1, row = Math.floor(k / 10), col = row % 2 === 0 ? k % 10 : 9 - (k % 10); return { r: 9 - row, c: col } }

// ── Ludo: get all 4 pieces round the board and home ──
// Each piece has a step count: -1 = in the yard, 0..50 = on the shared loop (relative to its own start), 51..56 = the home path, 57 = home.
// The shared loop has 52 squares. Player k starts at loop square 13k.
export const SAFE = [0, 8, 13, 21, 26, 34, 39, 47]
export const loopSq = (player, step) => (step + 13 * player) % 52
export function ludoMoves(pieces, player, d) {
  const mine = pieces[player], out = []
  mine.forEach((st, k) => {
    if (st === 57) return
    if (st === -1) { if (d === 6) out.push({ k, to: 0 }) ; return }
    const to = st + d; if (to > 57) return
    out.push({ k, to })
  })
  return out
}
export function ludoApply(pieces, player, m) {
  const P = pieces.map(a => [...a]); P[player][m.k] = m.to
  let captured = null
  if (m.to <= 50) {
    const sq = loopSq(player, m.to)
    if (!SAFE.includes(sq)) for (let o = 0; o < P.length; o++) { if (o === player) continue; P[o].forEach((st, j) => { if (st >= 0 && st <= 50 && loopSq(o, st) === sq) { P[o][j] = -1; captured = o } }) }
  }
  return { pieces: P, captured, home: m.to === 57 }
}
export function ludoAI(pieces, player, d, level) {
  const M = ludoMoves(pieces, player, d); if (!M.length) return null
  if (level === 'easy') return M[Math.floor(Math.random() * M.length)]
  let best = M[0], bv = -Infinity
  for (const m of M) {
    const r = ludoApply(pieces, player, m), st = pieces[player][m.k]
    let v = 0
    if (r.captured !== null) v += 50
    if (r.home) v += 40
    if (st === -1) v += 30
    if (m.to > 50 && st <= 50) v += 25
    if (m.to <= 50 && SAFE.includes(loopSq(player, m.to))) v += 10
    // danger: someone could land on us next turn
    if (m.to <= 50 && !SAFE.includes(loopSq(player, m.to))) for (let o = 0; o < pieces.length; o++) if (o !== player) for (const os of pieces[o]) if (os >= 0 && os <= 50) { const gap = (loopSq(player, m.to) - loopSq(o, os) + 52) % 52; if (gap >= 1 && gap <= 6) v -= 15 }
    v += m.to * 0.5 + Math.random()
    if (v > bv) { bv = v; best = m }
  }
  return best
}
// Ludo board drawing: the 52 loop squares and each player's home path on a 15×15 grid
export const LOOP = (() => {
  // start just outside red's yard (bottom-left arm going up), clockwise around the cross
  const p = []
  for (let r = 13; r >= 9; r--) p.push([r, 6])
  for (let c = 5; c >= 0; c--) p.push([8, c])
  p.push([7, 0])
  for (let c = 0; c <= 5; c++) p.push([6, c])
  for (let r = 5; r >= 0; r--) p.push([r, 6])
  p.push([0, 7])
  for (let r = 0; r <= 5; r++) p.push([r, 8])
  for (let c = 9; c <= 14; c++) p.push([6, c])
  p.push([7, 14])
  for (let c = 14; c >= 9; c--) p.push([8, c])
  for (let r = 9; r <= 14; r++) p.push([r, 8])
  p.push([14, 7])
  p.push([14, 6])
  return p
})()
export const HOME_PATH = [
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
]
export const YARD = [[[11, 2], [11, 4], [13, 2], [13, 4]], [[2, 2], [2, 4], [4, 2], [4, 4]], [[2, 10], [2, 12], [4, 10], [4, 12]], [[11, 10], [11, 12], [13, 10], [13, 12]]]
// where a piece is drawn
export function ludoCell(player, step, k) {
  if (step === -1) return YARD[player][k]
  if (step === 57) return [7, 7]
  if (step > 50) return HOME_PATH[player][step - 51]
  return LOOP[loopSq(player, step)]
}
