// ── Checkers, Four in a Row, Reversi, Five in a Row, Mancala and Dots & Boxes: rules and computer players ──
// Every game uses the same shape: init(), legal(s), play(s, m), result(s) → null | { winner: 0 | 1 | 'draw', text }, ai(s, level), and s.turn is 0 or 1.
const pickRand = (a) => a[Math.floor(Math.random() * a.length)]
const depthFor = (level, e, m, h) => (level === 'hard' ? h : level === 'medium' ? m : e)
// a plain minimax with alpha-beta, for any of these games
function minimax(G, s, depth, a, b, me) {
  const r = G.result(s)
  if (r) return r.winner === 'draw' ? 0 : r.winner === me ? 100000 + depth : -100000 - depth
  if (depth === 0) return G.score(s, me)
  const L = G.legal(s)
  if (s.turn === me) { let v = -Infinity; for (const m of L) { v = Math.max(v, minimax(G, G.play(s, m), depth - 1, a, b, me)); a = Math.max(a, v); if (a >= b) break } return v }
  let v = Infinity; for (const m of L) { v = Math.min(v, minimax(G, G.play(s, m), depth - 1, a, b, me)); b = Math.min(b, v); if (a >= b) break } return v
}
function bestMove(G, s, depth) {
  const me = s.turn, L = [...G.legal(s)].sort(() => Math.random() - 0.5)
  let best = L[0], bv = -Infinity
  for (const m of L) { const v = minimax(G, G.play(s, m), depth - 1, -Infinity, Infinity, me); if (v > bv) { bv = v; best = m } }
  return best
}

// ── Checkers: 8×8, red (player 0) moves up; jumps are a must, and keep jumping if you can; reach the end to become a king ──
export const checkers = {
  init() { const b = Array(64).fill(null); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) { if (r < 3) b[r * 8 + c] = { p: 1, k: false }; if (r > 4) b[r * 8 + c] = { p: 0, k: false } } return { b, turn: 0, chain: -1 } },
  jumpsFrom(s, i) {
    const pc = s.b[i]; if (!pc) return []
    const r = i >> 3, c = i & 7, dirs = pc.k ? [-1, 1] : [pc.p === 0 ? -1 : 1], out = []
    for (const dr of dirs) for (const dc of [-1, 1]) { const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc; if (tr < 0 || tr > 7 || tc < 0 || tc > 7) continue; const mid = s.b[mr * 8 + mc]; if (mid && mid.p !== pc.p && !s.b[tr * 8 + tc]) out.push({ from: i, to: tr * 8 + tc, cap: mr * 8 + mc }) }
    return out
  },
  legal(s) {
    if (s.chain >= 0) return checkers.jumpsFrom(s, s.chain)
    const jumps = [], steps = []
    s.b.forEach((pc, i) => {
      if (!pc || pc.p !== s.turn) return
      jumps.push(...checkers.jumpsFrom(s, i))
      const r = i >> 3, c = i & 7, dirs = pc.k ? [-1, 1] : [pc.p === 0 ? -1 : 1]
      for (const dr of dirs) for (const dc of [-1, 1]) { const tr = r + dr, tc = c + dc; if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && !s.b[tr * 8 + tc]) steps.push({ from: i, to: tr * 8 + tc }) }
    })
    return jumps.length ? jumps : steps
  },
  play(s, m) {
    const b = [...s.b], pc = { ...b[m.from] }
    b[m.to] = pc; b[m.from] = null
    let crowned = false
    if (!pc.k && ((pc.p === 0 && m.to >> 3 === 0) || (pc.p === 1 && m.to >> 3 === 7))) { pc.k = true; crowned = true }
    if (m.cap !== undefined) { b[m.cap] = null; const n = { b, turn: s.turn, chain: m.to, last: m }; if (!crowned && checkers.jumpsFrom(n, m.to).length) return n }
    return { b, turn: 1 - s.turn, chain: -1, last: m }
  },
  result(s) { if (!checkers.legal(s).length) return { winner: 1 - s.turn, text: s.b.some(p => p && p.p === s.turn) ? 'No moves left!' : 'All the pieces are captured!' }; return null },
  score(s, me) { let v = 0; for (const pc of s.b) if (pc) v += (pc.p === me ? 1 : -1) * (pc.k ? 3 : 1) * 10; return v },
  ai(s, level) { const L = checkers.legal(s); if (level === 'easy' && Math.random() < 0.4) return pickRand(L); return bestMove(checkers, s, depthFor(level, 2, 4, 6)) },
}

// ── Four in a Row: drop discs, get four in a line ──
const C4W = 7, C4H = 6
function lines(W, H, n) { const L = []; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const cells = []; for (let k = 0; k < n; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= H || cc < 0 || cc >= W) break; cells.push(rr * W + cc) } if (cells.length === n) L.push(cells) } return L }
const C4L = lines(C4W, C4H, 4)
export const four = {
  W: C4W, H: C4H,
  init() { return { b: Array(C4W * C4H).fill(-1), turn: 0 } },
  legal(s) { const out = []; for (let c = 0; c < C4W; c++) if (s.b[c] === -1) out.push(c); return [3, 2, 4, 1, 5, 0, 6].filter(c => out.includes(c)) },
  play(s, col) { const b = [...s.b]; let r = C4H - 1; while (b[r * C4W + col] !== -1) r--; b[r * C4W + col] = s.turn; return { b, turn: 1 - s.turn, last: r * C4W + col } },
  result(s) { for (const L of C4L) { const v = s.b[L[0]]; if (v >= 0 && L.every(i => s.b[i] === v)) return { winner: v, text: 'Four in a row!', line: L } } if (s.b.every(v => v >= 0)) return { winner: 'draw', text: 'The board is full: a draw!' }; return null },
  score(s, me) { let v = 0; for (const L of C4L) { const a = L.filter(i => s.b[i] === me).length, o = L.filter(i => s.b[i] === 1 - me).length; if (!o) v += [0, 1, 5, 40][a] || 0; if (!a) v -= [0, 1, 6, 50][o] || 0 } return v },
  ai(s, level) { const L = four.legal(s); if (level === 'easy' && Math.random() < 0.35) return pickRand(L); return bestMove(four, s, depthFor(level, 2, 4, 6)) },
}

// ── Five in a Row (gomoku) on a 13×13 board ──
const G5 = 13, G5L = lines(G5, G5, 5)
export const five = {
  N: G5,
  init() { return { b: Array(G5 * G5).fill(-1), turn: 0 } },
  legal(s) { const out = []; for (let i = 0; i < s.b.length; i++) if (s.b[i] === -1) out.push(i); return out },
  play(s, i) { const b = [...s.b]; b[i] = s.turn; return { b, turn: 1 - s.turn, last: i } },
  result(s) { for (const L of G5L) { const v = s.b[L[0]]; if (v >= 0 && L.every(i => s.b[i] === v)) return { winner: v, text: 'Five in a row!', line: L } } if (s.b.every(v => v >= 0)) return { winner: 'draw', text: 'A draw!' }; return null },
  ai(s, level) {
    // score each empty spot by the lines it helps (ours) and blocks (theirs)
    const me = s.turn, empty = five.legal(s)
    if (empty.length === s.b.length) return Math.floor(G5 * G5 / 2)
    let best = empty[0], bv = -1
    for (const i of empty) {
      const r = Math.floor(i / G5), c = i % G5; let near = false
      for (let dr = -2; dr <= 2 && !near; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < G5 && cc >= 0 && cc < G5 && s.b[rr * G5 + cc] >= 0) { near = true; break } }
      if (!near) continue
      let v = 0
      for (const L of G5L) { if (!L.includes(i)) continue; const a = L.filter(j => s.b[j] === me).length, o = L.filter(j => s.b[j] === 1 - me).length; if (!o) v += [1, 10, 100, 1500, 100000][a]; if (!a) v += [1, 8, 80, (level === 'easy' ? 200 : 1200), (level === 'easy' ? 3000 : 60000)][o] }
      v += Math.random() * (level === 'easy' ? 400 : level === 'medium' ? 40 : 4)
      if (v > bv) { bv = v; best = i }
    }
    return best
  },
}

// ── Reversi: trap your opponent's discs between yours to flip them ──
const RDIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
const RW = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5, 5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100]
export const reversi = {
  init() { const b = Array(64).fill(-1); b[27] = 1; b[28] = 0; b[35] = 0; b[36] = 1; return { b, turn: 0, passed: 0 } },
  flips(b, i, t) {
    if (b[i] !== -1) return []
    const out = [], r = i >> 3, c = i & 7
    for (const [dr, dc] of RDIRS) { const run = []; let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === 1 - t) { run.push(rr * 8 + cc); rr += dr; cc += dc } if (run.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === t) out.push(...run) }
    return out
  },
  legal(s) { const out = []; for (let i = 0; i < 64; i++) if (reversi.flips(s.b, i, s.turn).length) out.push(i); return out.length ? out : ['pass'] },
  play(s, i) {
    if (i === 'pass') return { b: s.b, turn: 1 - s.turn, passed: s.passed + 1, last: null }
    const b = [...s.b]; for (const j of reversi.flips(b, i, s.turn)) b[j] = s.turn; b[i] = s.turn
    return { b, turn: 1 - s.turn, passed: 0, last: i }
  },
  count(s) { return [s.b.filter(v => v === 0).length, s.b.filter(v => v === 1).length] },
  result(s) {
    const full = s.b.every(v => v >= 0), stuck = s.passed >= 2 || (reversi.legal(s)[0] === 'pass' && reversi.legal({ ...s, turn: 1 - s.turn })[0] === 'pass')
    if (!full && !stuck) return null
    const [a, b] = reversi.count(s)
    return a === b ? { winner: 'draw', text: `${a} to ${b}: a draw!` } : { winner: a > b ? 0 : 1, text: `${Math.max(a, b)} to ${Math.min(a, b)}!` }
  },
  score(s, me) { let v = 0; s.b.forEach((x, i) => { if (x === me) v += RW[i]; else if (x === 1 - me) v -= RW[i] }); return v },
  ai(s, level) { const L = reversi.legal(s); if (L[0] === 'pass') return 'pass'; if (level === 'easy') return Math.random() < 0.5 ? pickRand(L) : L.sort((x, y) => reversi.flips(s.b, y, s.turn).length - reversi.flips(s.b, x, s.turn).length)[0]; return bestMove(reversi, s, depthFor(level, 1, 2, 4)) },
}

// ── Mancala (Kalah): sow the stones around; land in your store for another turn, land in an empty pit to capture ──
// pits 0-5 are player 0's (bottom, left to right), 6 is their store, 7-12 player 1's (top, right to left), 13 is their store
export const mancala = {
  init() { const b = Array(14).fill(4); b[6] = 0; b[13] = 0; return { b, turn: 0 } },
  legal(s) { const base = s.turn === 0 ? 0 : 7, out = []; for (let k = 0; k < 6; k++) if (s.b[base + k] > 0) out.push(base + k); return out },
  play(s, i) {
    const b = [...s.b], me = s.turn, myStore = me === 0 ? 6 : 13, theirStore = me === 0 ? 13 : 6
    let n = b[i]; b[i] = 0; let j = i
    while (n > 0) { j = (j + 1) % 14; if (j === theirStore) continue; b[j]++; n-- }
    const mine = me === 0 ? j >= 0 && j <= 5 : j >= 7 && j <= 12
    if (mine && b[j] === 1 && b[12 - j] > 0) { b[myStore] += b[12 - j] + 1; b[12 - j] = 0; b[j] = 0 }
    let turn = j === myStore ? me : 1 - me
    // game over: whoever still has stones keeps them
    if (b.slice(0, 6).every(v => !v) || b.slice(7, 13).every(v => !v)) { for (let k = 0; k < 6; k++) { b[6] += b[k]; b[k] = 0; b[13] += b[7 + k]; b[7 + k] = 0 } turn = me }
    return { b, turn, last: i, extra: j === myStore }
  },
  result(s) { if (!s.b.slice(0, 6).every(v => !v) && !s.b.slice(7, 13).every(v => !v)) return null; const a = s.b[6], b = s.b[13]; return a === b ? { winner: 'draw', text: `${a} to ${b}: a draw!` } : { winner: a > b ? 0 : 1, text: `${Math.max(a, b)} stones to ${Math.min(a, b)}!` } },
  score(s, me) { return (me === 0 ? s.b[6] - s.b[13] : s.b[13] - s.b[6]) * 10 },
  ai(s, level) { const L = mancala.legal(s); if (level === 'easy' && Math.random() < 0.5) return pickRand(L); return bestMove(mancala, s, depthFor(level, 2, 4, 7)) },
}

// ── Dots & Boxes: draw lines; close a box to claim it and go again ──
const DN = 4 // boxes per side
const H_EDGES = (DN + 1) * DN, EDGES = H_EDGES * 2
// edge ids: horizontal edges first (row r 0..DN, col c 0..DN-1), then vertical (row r 0..DN-1, col c 0..DN)
const hId = (r, c) => r * DN + c, vId = (r, c) => H_EDGES + r * (DN + 1) + c
const boxEdges = (r, c) => [hId(r, c), hId(r + 1, c), vId(r, c), vId(r, c + 1)]
export const dots = {
  N: DN, hId, vId, boxEdges,
  init() { return { e: Array(EDGES).fill(-1), box: Array(DN * DN).fill(-1), turn: 0 } },
  legal(s) { const out = []; s.e.forEach((v, i) => { if (v < 0) out.push(i) }); return out },
  play(s, i) {
    const e = [...s.e], box = [...s.box]; e[i] = s.turn; let got = 0
    for (let r = 0; r < DN; r++) for (let c = 0; c < DN; c++) if (box[r * DN + c] < 0 && boxEdges(r, c).every(k => e[k] >= 0)) { box[r * DN + c] = s.turn; got++ }
    return { e, box, turn: got ? s.turn : 1 - s.turn, last: i }
  },
  count(s) { return [s.box.filter(v => v === 0).length, s.box.filter(v => v === 1).length] },
  result(s) { if (s.e.some(v => v < 0)) return null; const [a, b] = dots.count(s); return a === b ? { winner: 'draw', text: `${a} boxes each: a draw!` } : { winner: a > b ? 0 : 1, text: `${Math.max(a, b)} boxes to ${Math.min(a, b)}!` } },
  ai(s, level) {
    const L = dots.legal(s), sides = (e, r, c) => boxEdges(r, c).filter(k => e[k] >= 0).length
    const after = (i) => { const e = [...s.e]; e[i] = s.turn; let closes = 0, gives = 0; for (let r = 0; r < DN; r++) for (let c = 0; c < DN; c++) { if (!boxEdges(r, c).includes(i)) continue; const n = sides(e, r, c); if (n === 4) closes++; else if (n === 3) gives++ } return { closes, gives } }
    const closing = L.filter(i => after(i).closes)
    if (closing.length && (level !== 'easy' || Math.random() < 0.7)) return pickRand(closing)
    if (level !== 'easy') { const safe = L.filter(i => !after(i).gives); if (safe.length) return pickRand(safe); return L.sort((x, y) => after(x).gives - after(y).gives)[0] }
    return pickRand(L)
  },
}
