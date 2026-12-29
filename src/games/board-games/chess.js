// ── Chess: full rules (castling, en passant, promotion, check, checkmate, stalemate) and a computer player ──
// Board: 64 squares, index = row * 8 + col, row 0 is the top (black's back rank). Pieces: 'wK', 'bP', …
const START = ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', ...Array(32).fill(null), 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR']
export function init() { return { b: [...START], turn: 'w', castle: { wK: true, wQ: true, bK: true, bQ: true }, ep: -1, half: 0, seen: {} } }
const rc = (i) => [i >> 3, i & 7], at = (r, c) => (r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c)
const other = (t) => (t === 'w' ? 'b' : 'w')
function attacked(b, sq, by) {
  const [r, c] = rc(sq)
  const pr = by === 'w' ? 1 : -1
  for (const dc of [-1, 1]) { const i = at(r + pr, c + dc); if (i >= 0 && b[i] === by + 'P') return true }
  for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const i = at(r + dr, c + dc); if (i >= 0 && b[i] === by + 'N') return true }
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const i = at(r + dr, c + dc); if (i >= 0 && b[i] === by + 'K') return true }
  for (const [dr, dc, kinds] of [[1, 0, 'RQ'], [-1, 0, 'RQ'], [0, 1, 'RQ'], [0, -1, 'RQ'], [1, 1, 'BQ'], [1, -1, 'BQ'], [-1, 1, 'BQ'], [-1, -1, 'BQ']]) {
    let rr = r + dr, cc = c + dc
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const p = b[rr * 8 + cc]; if (p) { if (p[0] === by && kinds.includes(p[1])) return true; break } rr += dr; cc += dc }
  }
  return false
}
export const inCheck = (s, t = s.turn) => attacked(s.b, s.b.indexOf(t + 'K'), other(t))
function pseudo(s) {
  const { b, turn: t } = s, out = []
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!p || p[0] !== t) continue
    const [r, c] = rc(i), k = p[1]
    const add = (j, extra) => out.push({ from: i, to: j, ...extra })
    if (k === 'P') {
      const d = t === 'w' ? -1 : 1, start = t === 'w' ? 6 : 1, last = t === 'w' ? 0 : 7
      const one = at(r + d, c)
      if (one >= 0 && !b[one]) { if (r + d === last) for (const pr of 'QRBN') add(one, { promo: pr }); else add(one); const two = at(r + 2 * d, c); if (r === start && !b[two]) add(two, { double: true }) }
      for (const dc of [-1, 1]) { const j = at(r + d, c + dc); if (j < 0) continue; if (b[j] && b[j][0] !== t) { if (r + d === last) for (const pr of 'QRBN') add(j, { promo: pr }); else add(j) } else if (j === s.ep) add(j, { enpassant: true }) }
    } else if (k === 'N' || k === 'K') {
      const steps = k === 'N' ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      for (const [dr, dc] of steps) { const j = at(r + dr, c + dc); if (j >= 0 && (!b[j] || b[j][0] !== t)) add(j) }
      if (k === 'K') {
        const row = t === 'w' ? 7 : 0, opp = other(t)
        if (i === row * 8 + 4 && !attacked(b, i, opp)) {
          if (s.castle[t + 'K'] && !b[row * 8 + 5] && !b[row * 8 + 6] && b[row * 8 + 7] === t + 'R' && !attacked(b, row * 8 + 5, opp) && !attacked(b, row * 8 + 6, opp)) add(row * 8 + 6, { castle: 'K' })
          if (s.castle[t + 'Q'] && !b[row * 8 + 3] && !b[row * 8 + 2] && !b[row * 8 + 1] && b[row * 8] === t + 'R' && !attacked(b, row * 8 + 3, opp) && !attacked(b, row * 8 + 2, opp)) add(row * 8 + 2, { castle: 'Q' })
        }
      }
    } else {
      const dirs = k === 'R' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : k === 'B' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      for (const [dr, dc] of dirs) { let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const j = rr * 8 + cc; if (b[j]) { if (b[j][0] !== t) add(j); break } add(j); rr += dr; cc += dc } }
    }
  }
  return out
}
export function play(s, m) {
  const b = [...s.b], p = b[m.from], t = s.turn, castle = { ...s.castle }
  const capture = !!b[m.to] || m.enpassant
  b[m.to] = m.promo ? t + m.promo : p; b[m.from] = null
  if (m.enpassant) b[m.to + (t === 'w' ? 8 : -8)] = null
  if (m.castle) { const row = t === 'w' ? 7 : 0; if (m.castle === 'K') { b[row * 8 + 5] = b[row * 8 + 7]; b[row * 8 + 7] = null } else { b[row * 8 + 3] = b[row * 8]; b[row * 8] = null } }
  if (p[1] === 'K') { castle[t + 'K'] = false; castle[t + 'Q'] = false }
  for (const [sq, key] of [[63, 'wK'], [56, 'wQ'], [7, 'bK'], [0, 'bQ']]) if (m.from === sq || m.to === sq) castle[key] = false
  const ep = m.double ? (m.from + m.to) / 2 : -1
  const n = { b, turn: other(t), castle, ep, half: p[1] === 'P' || capture ? 0 : s.half + 1, seen: { ...s.seen }, last: m }
  const key = b.join(',') + n.turn; n.seen[key] = (n.seen[key] || 0) + 1
  return n
}
export function legal(s) { return pseudo(s).filter(m => { const n = play(s, m); return !attacked(n.b, n.b.indexOf(s.turn + 'K'), n.turn) }) }
export function result(s) {
  const L = legal(s)
  if (!L.length) return inCheck(s) ? { winner: s.turn === 'w' ? 1 : 0, text: 'Checkmate!' } : { winner: 'draw', text: 'Stalemate: no moves left, so it\'s a draw.' }
  if (s.half >= 100) return { winner: 'draw', text: 'Draw (50 moves without a capture).' }
  if (Object.values(s.seen).some(v => v >= 3)) return { winner: 'draw', text: 'Draw (the same position three times).' }
  const left = s.b.filter(Boolean)
  if (left.length === 2 || (left.length === 3 && left.some(p => p[1] === 'B' || p[1] === 'N'))) return { winner: 'draw', text: 'Draw (not enough pieces to checkmate).' }
  return null
}
// ── the computer ──
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 }
const CENTER = Array.from({ length: 64 }, (_, i) => { const [r, c] = rc(i); return 14 - (Math.abs(3.5 - r) + Math.abs(3.5 - c)) * 4 })
function evaluate(s) {
  let v = 0
  s.b.forEach((p, i) => {
    if (!p) return
    const sign = p[0] === 'w' ? 1 : -1, k = p[1], [r] = rc(i)
    let x = VAL[k]
    if (k === 'N' || k === 'B') x += CENTER[i]
    if (k === 'P') x += (p[0] === 'w' ? 6 - r : r - 1) * 8 + CENTER[i] * 0.4
    if (k === 'K') x += (p[0] === 'w' ? (r === 7 ? 10 : -10) : (r === 0 ? 10 : -10))
    v += sign * x
  })
  return v
}
function search(s, depth, a, bt) {
  const L = legal(s)
  if (!L.length) return inCheck(s) ? -100000 - depth : 0
  if (depth === 0) return (s.turn === 'w' ? 1 : -1) * evaluate(s)
  L.sort((x, y) => (s.b[y.to] ? VAL[s.b[y.to][1]] : 0) - (s.b[x.to] ? VAL[s.b[x.to][1]] : 0))
  let best = -Infinity
  for (const m of L) { const v = -search(play(s, m), depth - 1, -bt, -a); if (v > best) best = v; if (v > a) a = v; if (a >= bt) break }
  return best
}
export function ai(s, level) {
  const L = legal(s).filter(m => !m.promo || m.promo === 'Q')
  if (level === 'easy' && Math.random() < 0.5) { const caps = L.filter(m => s.b[m.to]); return caps.length && Math.random() < 0.6 ? caps[Math.floor(Math.random() * caps.length)] : L[Math.floor(Math.random() * L.length)] }
  const depth = level === 'hard' ? 3 : level === 'medium' ? 2 : 1
  let best = null, bv = -Infinity
  for (const m of L.sort(() => Math.random() - 0.5)) { const v = -search(play(s, m), depth - 1, -Infinity, Infinity); if (v > bv) { bv = v; best = m } }
  return best
}
export const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }
