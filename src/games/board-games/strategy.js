// ── Nine Men's Morris, Go, Dominoes and Chinese Checkers: rules and computer players ──
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

// ════════ Nine Men's Morris ════════
// 24 points on three squares. MP = their spots on a 7×7 grid.
export const MP = [[0, 0], [0, 3], [0, 6], [1, 1], [1, 3], [1, 5], [2, 2], [2, 3], [2, 4], [3, 0], [3, 1], [3, 2], [3, 4], [3, 5], [3, 6], [4, 2], [4, 3], [4, 4], [5, 1], [5, 3], [5, 5], [6, 0], [6, 3], [6, 6]]
export const MILLS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23], [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]]
const ADJ = (() => { const a = Array.from({ length: 24 }, () => new Set()); for (const m of MILLS) { a[m[0]].add(m[1]); a[m[1]].add(m[0]); a[m[1]].add(m[2]); a[m[2]].add(m[1]) } return a.map(s => [...s]) })()
const inMill = (b, i) => b[i] >= 0 && MILLS.some(m => m.includes(i) && m.every(j => b[j] === b[i]))
export const morris = {
  init() { return { b: Array(24).fill(-1), hand: [9, 9], turn: 0, quiet: 0 } },
  onBoard: (s, p) => s.b.filter(v => v === p).length,
  removable(b, p) { const theirs = b.map((v, i) => (v === 1 - p ? i : -1)).filter(i => i >= 0); const free = theirs.filter(i => !inMill(b, i)); return free.length ? free : theirs },
  legal(s) {
    const p = s.turn, out = [], base = []
    if (s.hand[p] > 0) { for (let i = 0; i < 24; i++) if (s.b[i] < 0) base.push({ from: null, to: i }) }
    else { const fly = morris.onBoard(s, p) === 3; for (let i = 0; i < 24; i++) if (s.b[i] === p) for (const j of (fly ? [...Array(24).keys()] : ADJ[i])) if (s.b[j] < 0) base.push({ from: i, to: j }) }
    for (const m of base) {
      const b = [...s.b]; if (m.from !== null) b[m.from] = -1; b[m.to] = p
      if (inMill(b, m.to)) for (const r of morris.removable(b, p)) out.push({ ...m, rm: r }); else out.push(m)
    }
    return out
  },
  play(s, m) {
    const b = [...s.b], p = s.turn, hand = [...s.hand]
    if (m.from !== null) b[m.from] = -1; else hand[p]--
    b[m.to] = p; if (m.rm !== undefined) b[m.rm] = -1
    return { b, hand, turn: 1 - p, last: m, quiet: m.rm !== undefined ? 0 : s.quiet + 1 }
  },
  result(s) {
    for (const p of [0, 1]) if (s.hand[p] === 0 && morris.onBoard(s, p) < 3) return { winner: 1 - p, text: 'Only 2 pieces left!' }
    if (!morris.legal(s).length) return { winner: 1 - s.turn, text: 'Blocked: no moves left!' }
    if (s.quiet > 80) return { winner: 'draw', text: 'A draw (no mills for a long time).' }
    return null
  },
  score(s, me) {
    const o = 1 - me, cnt = (p) => morris.onBoard(s, p) + s.hand[p]
    let mills = 0; for (const m of MILLS) { const v = m.map(i => s.b[i]); if (v.every(x => x === me)) mills++; else if (v.every(x => x === o)) mills--; else if (v.filter(x => x === me).length === 2 && v.includes(-1)) mills += 0.4; else if (v.filter(x => x === o).length === 2 && v.includes(-1)) mills -= 0.5 }
    return (cnt(me) - cnt(o)) * 20 + mills * 5
  },
}

// ════════ Go (9 × 9) ════════
export const GN = 9
const nb = (i) => { const r = Math.floor(i / GN), c = i % GN, o = []; if (r) o.push(i - GN); if (r < GN - 1) o.push(i + GN); if (c) o.push(i - 1); if (c < GN - 1) o.push(i + 1); return o }
function group(b, i) { const col = b[i], seen = new Set([i]), stack = [i], libs = new Set(); while (stack.length) { const k = stack.pop(); for (const n of nb(k)) { if (b[n] < 0) libs.add(n); else if (b[n] === col && !seen.has(n)) { seen.add(n); stack.push(n) } } } return { stones: [...seen], libs } }
export const go = {
  init() { return { b: Array(GN * GN).fill(-1), turn: 0, caps: [0, 0], passes: 0, prev: null } },
  tryPlay(s, i) {
    if (s.b[i] >= 0) return null
    const b = [...s.b], p = s.turn; b[i] = p; let got = 0
    for (const n of nb(i)) if (b[n] === 1 - p) { const g = group(b, n); if (!g.libs.size) { for (const k of g.stones) b[k] = -1; got += g.stones.length } }
    if (!group(b, i).libs.size) return null // no suicide
    const key = b.join('')
    if (s.prev === key) return null // ko: can't repeat the board from before
    const caps = [...s.caps]; caps[p] += got
    return { b, turn: 1 - p, caps, passes: 0, prev: s.b.join(''), last: i, got }
  },
  legal(s) { const out = []; for (let i = 0; i < GN * GN; i++) if (go.tryPlay(s, i)) out.push(i); out.push('pass'); return out },
  play(s, m) { if (m === 'pass') return { ...s, turn: 1 - s.turn, passes: s.passes + 1, prev: s.b.join(''), last: 'pass' }; return go.tryPlay(s, m) },
  territory(s) {
    const owner = Array(GN * GN).fill(-1), seen = new Set()
    for (let i = 0; i < GN * GN; i++) {
      if (s.b[i] >= 0 || seen.has(i)) continue
      const area = [i], stack = [i], border = new Set(); seen.add(i)
      while (stack.length) { const k = stack.pop(); for (const n of nb(k)) { if (s.b[n] >= 0) border.add(s.b[n]); else if (!seen.has(n)) { seen.add(n); stack.push(n); area.push(n) } } }
      if (border.size === 1) { const o = [...border][0]; for (const k of area) owner[k] = o }
    }
    return owner
  },
  count(s) { const t = go.territory(s); const sc = [0, 6.5]; s.b.forEach((v, i) => { if (v >= 0) sc[v]++; else if (t[i] >= 0) sc[t[i]]++ }); return sc },
  result(s) { if (s.passes < 2) return null; const [a, b] = go.count(s); return { winner: a > b ? 0 : 1, text: `Black ${a} · White ${b} (White gets 6½ extra for going second)` } },
  ai(s, level) {
    const p = s.turn, moves = go.legal(s).filter(m => m !== 'pass'), stones = s.b.filter(v => v >= 0).length
    if (!moves.length) return 'pass'
    let best = 'pass', bv = level === 'easy' ? -50 : 2
    for (const i of moves) {
      const n = go.tryPlay(s, i); let v = n.got * 12
      // don't fill our own eye
      if (nb(i).every(k => s.b[k] === p)) v -= 40
      const my = group(n.b, i); if (my.libs.size === 1) v -= 14 + my.stones.length * 3; else v += Math.min(my.libs.size, 4)
      // rescue our stones that are in danger, and threaten theirs
      for (const k of nb(i)) { if (s.b[k] === p && group(s.b, k).libs.size === 1) v += 10; if (s.b[k] === 1 - p) { const g = group(n.b, k); if (g.libs.size === 1) v += 6 + g.stones.length } }
      const r = Math.floor(i / GN), c = i % GN, edge = Math.min(r, c, GN - 1 - r, GN - 1 - c)
      v += stones < 10 ? [0, 2, 4, 3, 3][edge] : edge === 0 ? -1 : 0
      if (stones > 6 && !nb(i).some(k => s.b[k] >= 0) && !nb(i).flatMap(nb).some(k => s.b[k] >= 0)) v -= 2
      v += Math.random() * (level === 'hard' ? 1 : level === 'medium' ? 3 : 8)
      if (v > bv) { bv = v; best = i }
    }
    // pass once the board is settled
    if (s.last === 'pass' && bv < 6) return 'pass'
    return best
  },
}

// ════════ Dominoes (double-six, the draw game) ════════
export const dominoSet = () => { const t = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) t.push([a, b]); return shuffle(t) }
export function dominoInit(n) {
  const set = dominoSet(), per = n === 2 ? 7 : 5
  const hands = Array.from({ length: n }, (_, k) => set.slice(k * per, k * per + per)), yard = set.slice(n * per)
  // whoever has the highest double starts
  let start = 0, hi = -1; hands.forEach((h, k) => h.forEach(([a, b]) => { if (a === b && a > hi) { hi = a; start = k } }))
  return { hands, yard, line: [], turn: start, passes: 0, log: [] }
}
export const ends = (s) => (s.line.length ? [s.line[0][0], s.line[s.line.length - 1][1]] : null)
export function dominoMoves(s, p) {
  const e = ends(s), out = []
  s.hands[p].forEach((t, k) => { if (!e) out.push({ k, side: 'R' }); else { if (t[0] === e[0] || t[1] === e[0]) out.push({ k, side: 'L' }); if (t[0] === e[1] || t[1] === e[1]) out.push({ k, side: 'R' }) } })
  return out
}
export function dominoPlay(s, p, m) {
  const hands = s.hands.map(h => [...h]), t = hands[p].splice(m.k, 1)[0], line = [...s.line], e = ends(s)
  if (!e) line.push(t)
  else if (m.side === 'L') line.unshift(t[1] === e[0] ? t : [t[1], t[0]])
  else line.push(t[0] === e[1] ? t : [t[1], t[0]])
  return { ...s, hands, line, turn: (p + 1) % hands.length, passes: 0 }
}
export const pips = (h) => h.reduce((a, [x, y]) => a + x + y, 0)
export function dominoAI(s, p, level) {
  const M = dominoMoves(s, p); if (!M.length) return null
  if (level === 'easy') return pick(M)
  const h = s.hands[p]
  // play heavy tiles first, and keep numbers we have lots of
  return M.sort((a, b) => { const ta = h[a.k], tb = h[b.k]; const sa = ta[0] + ta[1] + (ta[0] === ta[1] ? 4 : 0), sb = tb[0] + tb[1] + (tb[0] === tb[1] ? 4 : 0); return sb - sa })[0]
}

// ════════ Chinese Checkers (a star with 121 holes) ════════
// cube coordinates (q, r, s) with q + r + s = 0; the star is two big triangles overlapping
export const HOLES = (() => { const out = []; for (let q = -8; q <= 8; q++) for (let r = -8; r <= 8; r++) { const s = -q - r; if (Math.abs(s) > 8) continue; if ((q >= -4 && r >= -4 && s >= -4) || (q <= 4 && r <= 4 && s <= 4)) out.push([q, r, s]) } return out })()
export const KEY = (h) => h.join(',')
const IDX = new Map(HOLES.map((h, i) => [KEY(h), i]))
const DIRS = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]]
// six corners: [axis, sign] — a hole is in corner (a, sg) when its coordinate on axis a is beyond 4 in that direction
export const CORNERS = [[1, -1], [0, 1], [2, -1], [1, 1], [0, -1], [2, 1]] // top, top-right, bottom-right, bottom, bottom-left, top-left (going round)
export const inCorner = (h, c) => { const [a, sg] = CORNERS[c]; return sg > 0 ? h[a] > 4 : h[a] < -4 }
export const opposite = (c) => (c + 3) % 6
export const seatsFor = (n) => ({ 2: [0, 3], 3: [0, 2, 4], 4: [1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] })[n]
export function ccInit(n) {
  const seats = seatsFor(n), b = Array(HOLES.length).fill(-1)
  seats.forEach((c, p) => HOLES.forEach((h, i) => { if (inCorner(h, c)) b[i] = p }))
  return { b, seats, turn: 0, done: [] }
}
export function ccMovesFrom(s, i) {
  const h = HOLES[i], out = new Map()
  for (const d of DIRS) { const j = IDX.get(KEY([h[0] + d[0], h[1] + d[1], h[2] + d[2]])); if (j !== undefined && s.b[j] < 0) out.set(j, false) }
  const seen = new Set([i]), stack = [i]
  while (stack.length) {
    const k = stack.pop(), hk = HOLES[k]
    for (const d of DIRS) {
      const mid = IDX.get(KEY([hk[0] + d[0], hk[1] + d[1], hk[2] + d[2]])), land = IDX.get(KEY([hk[0] + 2 * d[0], hk[1] + 2 * d[1], hk[2] + 2 * d[2]]))
      if (mid !== undefined && land !== undefined && s.b[mid] >= 0 && s.b[land] < 0 && !seen.has(land)) { seen.add(land); stack.push(land); out.set(land, true) }
    }
  }
  return [...out.keys()]
}
export function ccPlay(s, from, to) { const b = [...s.b]; b[to] = b[from]; b[from] = -1; const n = { ...s, b, last: [from, to] }; const p = s.turn; if (!n.done.includes(p) && ccWon(n, p)) n.done = [...n.done, p]; let t = p; for (let k = 0; k < s.seats.length; k++) { t = (t + 1) % s.seats.length; if (!n.done.includes(t)) break } n.turn = t; return n }
// you win when all 10 of yours are in the goal, or the goal is completely full and at least one of them is yours (so nobody can block you forever)
export function ccWon(s, p) { const goal = opposite(s.seats[p]), cells = HOLES.map((h, i) => i).filter(i => inCorner(HOLES[i], goal)); const mineIn = cells.filter(i => s.b[i] === p).length; return mineIn === 10 || (mineIn > 0 && cells.every(i => s.b[i] >= 0)) }
const progress = (h, goal) => { const [a, sg] = CORNERS[goal]; return h[a] * sg }
export function ccAI(s, level) {
  const p = s.turn, goal = opposite(s.seats[p]), mine = s.b.map((v, i) => (v === p ? i : -1)).filter(i => i >= 0)
  const back = Math.min(...mine.map(i => progress(HOLES[i], goal)))
  let best = null, bv = -Infinity
  for (const i of mine) for (const j of ccMovesFrom(s, i)) {
    const gain = progress(HOLES[j], goal) - progress(HOLES[i], goal)
    let v = gain * 10
    if (level !== 'easy' && progress(HOLES[i], goal) === back) v += 4 // bring the slowpokes along
    if (inCorner(HOLES[i], goal) && !inCorner(HOLES[j], goal)) v -= 30 // don't leave home once there
    if (level === 'hard' && inCorner(HOLES[j], goal)) v += 3
    v += Math.random() * (level === 'easy' ? 12 : 2)
    if (v > bv) { bv = v; best = [i, j] }
  }
  return best
}

// the computer for Nine Men's Morris looks a few moves ahead
function mmx(s, d, a, b, me) {
  const r = morris.result(s); if (r) return r.winner === 'draw' ? 0 : r.winner === me ? 1e5 + d : -1e5 - d
  if (!d) return morris.score(s, me)
  const L = morris.legal(s)
  if (s.turn === me) { let v = -Infinity; for (const m of L) { v = Math.max(v, mmx(morris.play(s, m), d - 1, a, b, me)); a = Math.max(a, v); if (a >= b) break } return v }
  let v = Infinity; for (const m of L) { v = Math.min(v, mmx(morris.play(s, m), d - 1, a, b, me)); b = Math.min(b, v); if (a >= b) break } return v
}
morris.ai = (s, level) => { const L = shuffle(morris.legal(s)); if (level === 'easy' && Math.random() < 0.4) return pick(L); const d = level === 'hard' ? 3 : 2; let bm = L[0], bv = -Infinity; for (const m of L) { const v = mmx(morris.play(s, m), d - 1, -Infinity, Infinity, s.turn); if (v > bv) { bv = v; bm = m } } return bm }
go.canPass = true
