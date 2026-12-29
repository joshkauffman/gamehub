// ── Yacht Dice, Money Town, Backgammon, Sea Battle and Code Breaker: rules and computer players ──
const rnd = (n) => Math.floor(Math.random() * n)
export const d6 = () => 1 + rnd(6)
const pick = (a) => a[rnd(a.length)]

// ════════ Yacht Dice: five dice, three rolls, fill the scorecard ════════
export const CATS = [
  { id: 'ones', name: 'Ones', hint: 'add up the 1s' }, { id: 'twos', name: 'Twos', hint: 'add up the 2s' }, { id: 'threes', name: 'Threes', hint: 'add up the 3s' },
  { id: 'fours', name: 'Fours', hint: 'add up the 4s' }, { id: 'fives', name: 'Fives', hint: 'add up the 5s' }, { id: 'sixes', name: 'Sixes', hint: 'add up the 6s' },
  { id: 'three', name: 'Three of a kind', hint: 'all dice added' }, { id: 'four', name: 'Four of a kind', hint: 'all dice added' }, { id: 'full', name: 'Full house', hint: '3 + 2 of a kind = 25' },
  { id: 'small', name: 'Small straight', hint: '4 in a row = 30' }, { id: 'large', name: 'Large straight', hint: '5 in a row = 40' }, { id: 'yacht', name: 'Yacht!', hint: 'all 5 the same = 50' }, { id: 'chance', name: 'Chance', hint: 'all dice added' },
]
export function catScore(id, dice) {
  const cnt = [0, 0, 0, 0, 0, 0, 0]; for (const d of dice) cnt[d]++
  const sum = dice.reduce((a, b) => a + b, 0), max = Math.max(...cnt), has = (n) => cnt[n] > 0
  const run = (len) => { for (let s = 1; s + len - 1 <= 6; s++) { let ok = true; for (let k = 0; k < len; k++) if (!has(s + k)) ok = false; if (ok) return true } return false }
  switch (id) {
    case 'ones': return cnt[1]; case 'twos': return cnt[2] * 2; case 'threes': return cnt[3] * 3; case 'fours': return cnt[4] * 4; case 'fives': return cnt[5] * 5; case 'sixes': return cnt[6] * 6
    case 'three': return max >= 3 ? sum : 0; case 'four': return max >= 4 ? sum : 0
    case 'full': return cnt.includes(3) && cnt.includes(2) ? 25 : 0
    case 'small': return run(4) ? 30 : 0; case 'large': return run(5) ? 40 : 0
    case 'yacht': return max === 5 ? 50 : 0; case 'chance': return sum
  }
  return 0
}
export function totals(card) {
  const up = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'].reduce((a, k) => a + (card[k] ?? 0), 0)
  const low = CATS.slice(6).reduce((a, c) => a + (card[c.id] ?? 0), 0)
  const bonus = up >= 63 ? 35 : 0
  return { up, bonus, low, total: up + bonus + low }
}
// the computer: keep the dice that help most, then pick the best box
export function yachtKeep(dice, card, rollsLeft) {
  const cnt = [0, 0, 0, 0, 0, 0, 0]; for (const d of dice) cnt[d]++
  const best = Math.max(...cnt), face = cnt.lastIndexOf(best)
  const uniq = [...new Set(dice)].sort()
  // chasing a straight?
  const straightOpen = card.large === undefined || card.small === undefined
  for (const seq of [[1, 2, 3, 4, 5], [2, 3, 4, 5, 6], [1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]]) if (straightOpen && seq.filter(x => uniq.includes(x)).length >= 4 && best < 3) { const keep = new Set(); return dice.map(d => { if (seq.includes(d) && !keep.has(d)) { keep.add(d); return true } return false }) }
  if (best >= 2 || rollsLeft === 0) return dice.map(d => d === face)
  return dice.map(d => d >= 5)
}
export function yachtChoose(dice, card) {
  let best = null, bv = -Infinity
  for (const c of CATS) {
    if (card[c.id] !== undefined) continue
    let v = catScore(c.id, dice)
    const up = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'].indexOf(c.id)
    if (up >= 0) v = v - (up + 1) * 3 + 6 // getting 3 of each upper number reaches the bonus
    if (c.id === 'chance') v -= 12
    if (v === 0 && ['yacht', 'large', 'four'].includes(c.id)) v = -2 // dump zeros in hard boxes first
    if (v > bv) { bv = v; best = c.id }
  }
  return best
}

// ════════ Money Town: buy streets, collect rent, build houses ════════
// 32 spaces around a square board. Kinds: start, street, bus, surprise, tax, timeout, picnic, gotimeout
const ST = (name, group, price) => ({ kind: 'street', name, group, price })
export const GROUPS = [
  { color: '#8a5a32', house: 50 }, { color: '#6ad8f0', house: 50 }, { color: '#e85ab8', house: 100 }, { color: '#f28a2a', house: 100 },
  { color: '#e8453c', house: 150 }, { color: '#f2d23a', house: 150 }, { color: '#3aa84a', house: 200 }, { color: '#2a4ab8', house: 200 },
]
export const SPACES = [
  { kind: 'start', name: 'START', note: 'Collect $200 when you pass' },
  ST('Pickle Lane', 0, 60), { kind: 'surprise', name: 'Surprise!' }, ST('Mud Pie Road', 0, 80), { kind: 'tax', name: 'Shop Tax', amt: 100 },
  ST('Bubble Street', 1, 100), { kind: 'bus', name: 'North Bus Stop', price: 200 }, ST('Kite Court', 1, 120),
  { kind: 'timeout', name: 'TIME OUT', note: 'Just visiting' },
  ST('Cupcake Way', 2, 140), ST('Rainbow Row', 2, 160), { kind: 'surprise', name: 'Surprise!' }, ST('Gumdrop Drive', 2, 180),
  { kind: 'bus', name: 'East Bus Stop', price: 200 }, ST('Tiger Trail', 3, 200), ST('Lava Lane', 3, 220),
  { kind: 'picnic', name: 'PICNIC SPOT', note: 'Take a rest' },
  ST('Rocket Road', 4, 240), { kind: 'surprise', name: 'Surprise!' }, ST('Comet Corner', 4, 260), ST('Starlight Ave', 4, 280),
  { kind: 'bus', name: 'South Bus Stop', price: 200 }, ST('Golden Gate St', 5, 300), ST('Sunny Square', 5, 320),
  { kind: 'gotimeout', name: 'GO TO TIME OUT' },
  ST('Jungle Boulevard', 6, 340), ST('Dragon Drive', 6, 360), { kind: 'tax', name: 'Fancy Tax', amt: 150 },
  { kind: 'bus', name: 'West Bus Stop', price: 200 }, ST('Crystal Castle Rd', 7, 380), { kind: 'surprise', name: 'Surprise!' }, ST('GameHub Plaza', 7, 400),
]
const TIMEOUT = SPACES.findIndex(s => s.kind === 'timeout')
export const SURPRISES = [
  { text: 'You found $50 in the couch!', money: 50 }, { text: 'Your lemonade stand made $100!', money: 100 }, { text: 'Birthday! Everyone gives you $20.', fromAll: 20 },
  { text: 'Oops, your dog ate the homework. Pay $50 for a new book.', money: -50 }, { text: 'Zoom to START and collect $200!', goto: 0 }, { text: 'Go to TIME OUT!', timeout: true },
  { text: 'You won the dance contest! Collect $150.', money: 150 }, { text: 'Take a trip to GameHub Plaza!', goto: SPACES.length - 1 }, { text: 'Pay $25 to every player for pizza.', toAll: 25 },
  { text: 'Get out of TIME OUT free card! Keep it.', freeCard: true }, { text: 'Move back 3 spaces.', move: -3 }, { text: 'Fix your houses: $25 for each house you own.', perHouse: 25 },
]
export function mtInit(n, humans) {
  return { players: Array.from({ length: n }, (_, k) => ({ money: 1500, pos: 0, out: false, timeout: 0, tries: 0, free: 0, cpu: k >= humans })), own: {}, houses: {}, turn: 0, phase: 'roll', dice: [1, 1], doubles: 0, log: ['Everybody starts with $1,500. Roll the dice!'], round: 1 }
}
export const groupOf = (i) => SPACES[i].group
export const ownsGroup = (s, p, g) => SPACES.every((sp, i) => sp.kind !== 'street' || sp.group !== g || s.own[i] === p)
export function rentFor(s, i, diceSum) {
  const sp = SPACES[i], o = s.own[i]
  if (sp.kind === 'bus') { const n = SPACES.filter((x, j) => x.kind === 'bus' && s.own[j] === o).length; return [0, 25, 50, 100, 200][n] }
  const base = Math.round(sp.price / 10) + 2, h = s.houses[i] || 0
  if (h) return base * [1, 5, 12, 25][h]
  return ownsGroup(s, o, sp.group) ? base * 2 : base
  void diceSum
}
export const worth = (s, p) => s.players[p].money + Object.entries(s.own).filter(([, o]) => o === p).reduce((a, [i]) => a + (SPACES[i].price || 0) + (s.houses[i] || 0) * (GROUPS[SPACES[i].group]?.house || 0), 0)

// ════════ Backgammon ════════
// points 0..23. White (player 0) moves from 23 down to 0 and bears off below 0; Black (player 1) moves 0 up to 23 and bears off above 23.
// board[i] = number of checkers (+ for white, − for black). bar[p], off[p].
export function bgInit() { const b = Array(24).fill(0); b[23] = 2; b[12] = 5; b[7] = 3; b[5] = 5; b[0] = -2; b[11] = -5; b[16] = -3; b[18] = -5; return { b, bar: [0, 0], off: [0, 0], turn: 0, dice: [], rolled: false } }
const mine = (v, p) => (p === 0 ? v > 0 : v < 0)
const count = (v) => Math.abs(v)
const allHome = (s, p) => s.bar[p] === 0 && s.b.every((v, i) => !mine(v, p) || (p === 0 ? i <= 5 : i >= 18))
export function bgMovesFor(s, die) {
  const p = s.turn, dir = p === 0 ? -1 : 1, out = []
  const canLand = (j) => { const v = s.b[j]; return !(p === 0 ? v < -1 : v > 1) }
  if (s.bar[p] > 0) { const j = p === 0 ? 24 - die : die - 1; if (canLand(j)) out.push({ from: 'bar', to: j, die }); return out }
  const home = allHome(s, p)
  for (let i = 0; i < 24; i++) {
    if (!mine(s.b[i], p)) continue
    const j = i + dir * die
    if (j >= 0 && j < 24) { if (canLand(j)) out.push({ from: i, to: j, die }) }
    else if (home) {
      const exact = p === 0 ? i === die - 1 : i === 24 - die
      const farthest = p === 0 ? !s.b.some((v, k) => k > i && k <= 5 && mine(v, p)) : !s.b.some((v, k) => k < i && k >= 18 && mine(v, p))
      if (exact || farthest) out.push({ from: i, to: 'off', die })
    }
  }
  return out
}
export function bgLegal(s) { const seen = new Set(), out = []; for (const d of s.dice) { if (seen.has(d)) continue; seen.add(d); out.push(...bgMovesFor(s, d)) } return out }
export function bgPlay(s, m) {
  const b = [...s.b], bar = [...s.bar], off = [...s.off], p = s.turn, sign = p === 0 ? 1 : -1
  let hit = false
  if (m.from === 'bar') bar[p]--; else b[m.from] -= sign
  if (m.to === 'off') off[p]++
  else { if (b[m.to] === -sign) { b[m.to] = 0; bar[1 - p]++; hit = true } b[m.to] += sign }
  const dice = [...s.dice]; dice.splice(dice.indexOf(m.die), 1)
  return { ...s, b, bar, off, dice, hit, last: m }
}
export const bgWinner = (s) => (s.off[0] === 15 ? 0 : s.off[1] === 15 ? 1 : null)
export function bgRoll(s) { const a = d6(), b = d6(); return { ...s, dice: a === b ? [a, a, a, a] : [a, b], rolled: true, shown: [a, b] } }
export function bgEnd(s) { return { ...s, turn: 1 - s.turn, dice: [], rolled: false } }
// the computer picks each move by looking at how the board looks after it
function bgScore(s, p) {
  let v = s.off[p] * 12 - s.bar[p] * 14 + s.bar[1 - p] * 10, pip = 0
  for (let i = 0; i < 24; i++) {
    const x = s.b[i]
    if (mine(x, p)) { pip += p === 0 ? (i + 1) * count(x) : (24 - i) * count(x); if (count(x) === 1) v -= 4; if (count(x) >= 2) v += 3 }
  }
  return v - pip * 0.15
}
export function bgAI(s, level) {
  const L = bgLegal(s); if (!L.length) return null
  if (level === 'easy' && Math.random() < 0.5) return pick(L)
  let best = L[0], bv = -Infinity
  for (const m of L) { const n = bgPlay(s, m); const v = bgScore(n, s.turn) + (n.hit ? 8 : 0) + Math.random() * (level === 'hard' ? 0.5 : 3); if (v > bv) { bv = v; best = m } }
  return best
}

// ════════ Sea Battle ════════
export const FLEET = [{ name: 'Carrier', n: 5 }, { name: 'Battleship', n: 4 }, { name: 'Cruiser', n: 3 }, { name: 'Submarine', n: 3 }, { name: 'Patrol boat', n: 2 }]
export function placeFleet() {
  const grid = Array(100).fill(-1), ships = []
  FLEET.forEach((f, k) => {
    for (let tries = 0; tries < 500; tries++) {
      const horiz = Math.random() < 0.5, r = rnd(horiz ? 10 : 11 - f.n), c = rnd(horiz ? 11 - f.n : 10)
      const cells = Array.from({ length: f.n }, (_, j) => (horiz ? r * 10 + c + j : (r + j) * 10 + c))
      if (cells.every(i => grid[i] === -1)) { cells.forEach(i => { grid[i] = k }); ships.push({ ...f, cells }); break }
    }
  })
  return { grid, ships, shots: Array(100).fill(0) } // shots: 0 none, 1 miss, 2 hit
}
export const sunk = (B, k) => B.ships[k].cells.every(i => B.shots[i] === 2)
export const allSunk = (B) => B.ships.every((_, k) => sunk(B, k))
export function fire(B, i) { const shots = [...B.shots]; shots[i] = B.grid[i] >= 0 ? 2 : 1; const n = { ...B, shots }; return { B: n, hit: shots[i] === 2, sank: shots[i] === 2 && sunk(n, B.grid[i]) ? B.ships[B.grid[i]].name : null } }
export function seaAI(B, level) {
  const open = []; for (let i = 0; i < 100; i++) if (!B.shots[i]) open.push(i)
  if (level !== 'easy') {
    // finish off hit ships that aren't sunk yet
    const hits = []; for (let i = 0; i < 100; i++) if (B.shots[i] === 2 && !sunk(B, B.grid[i])) hits.push(i)
    const near = []
    for (const h of hits) for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const r = Math.floor(h / 10) + dr, c = (h % 10) + dc; if (r >= 0 && r < 10 && c >= 0 && c < 10 && !B.shots[r * 10 + c]) near.push(r * 10 + c) }
    if (near.length) {
      if (level === 'hard' && hits.length >= 2) { const sameRow = hits.every(h => Math.floor(h / 10) === Math.floor(hits[0] / 10)); const inLine = near.filter(i => (sameRow ? Math.floor(i / 10) === Math.floor(hits[0] / 10) : i % 10 === hits[0] % 10)); if (inLine.length) return pick(inLine) }
      return pick(near)
    }
    if (level === 'hard') { const checker = open.filter(i => (Math.floor(i / 10) + (i % 10)) % 2 === 0); if (checker.length) return pick(checker) }
  }
  return pick(open)
}

// ════════ Code Breaker: guess the secret 4-color code ════════
export const PEGS = ['#e8453c', '#3a7ae8', '#3aa84a', '#f2c230', '#b84ae8', '#f28a2a']
export const newCode = (repeat = true) => { if (repeat) return Array.from({ length: 4 }, () => rnd(6)); const a = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5); return a.slice(0, 4) }
export function grade(code, guess) {
  let exact = 0; const c = [], g = []
  for (let k = 0; k < 4; k++) { if (code[k] === guess[k]) exact++; else { c.push(code[k]); g.push(guess[k]) } }
  let near = 0; for (const x of g) { const j = c.indexOf(x); if (j >= 0) { near++; c.splice(j, 1) } }
  return { exact, near }
}
