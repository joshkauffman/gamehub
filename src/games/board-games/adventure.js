// ── Sweet Trail, Mystery Mansion, Capture the Flag, Conquer the Map and Word Tiles: rules and computer players ──
const rnd = (n) => Math.floor(Math.random() * n)
const pick = (a) => a[rnd(a.length)]
export const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]] } return b }

// ════════ Sweet Trail: draw a color card and hop to the next square of that color ════════
export const TRAIL_COLORS = [{ id: 'red', c: '#e8453c' }, { id: 'orange', c: '#f28a2a' }, { id: 'yellow', c: '#f2c230' }, { id: 'green', c: '#3aa84a' }, { id: 'blue', c: '#3a7ae8' }, { id: 'purple', c: '#a84ae8' }]
export const TREATS = [{ at: 9, e: '🍭', name: 'Lollipop Woods' }, { at: 20, e: '🍦', name: 'Ice Cream Falls' }, { at: 33, e: '🧁', name: 'Cupcake Castle' }, { at: 46, e: '🍫', name: 'Chocolate Hills' }, { at: 58, e: '🍩', name: 'Donut Bay' }]
export const STICKY = [15, 39, 52] // gooey marshmallow: lose a turn
export const TRAIL_LEN = 66 // squares 1..65 then the Candy Castle at 66
export const trailColor = (i) => TRAIL_COLORS[(i - 1) % 6]
export function trailDeck() {
  const d = []
  for (const c of TRAIL_COLORS) { for (let k = 0; k < 6; k++) d.push({ color: c.id }); for (let k = 0; k < 2; k++) d.push({ color: c.id, double: true }) }
  for (const t of TREATS) d.push({ treat: t.at })
  return shuffle(d)
}
export function trailMove(pos, card) {
  if (card.treat) return card.treat
  let p = pos, hops = card.double ? 2 : 1
  while (hops > 0) { p++; if (p >= TRAIL_LEN) return TRAIL_LEN; if (trailColor(p).id === card.color) hops-- }
  return p
}

// ════════ Mystery Mansion: who took the Golden Cake, in which room, with what? ════════
export const SUSPECTS = [{ id: 'cupcake', name: 'Captain Cupcake', e: '🧁', c: '#ff6ab8' }, { id: 'pickle', name: 'Professor Pickle', e: '🥒', c: '#3aa84a' }, { id: 'moon', name: 'Madame Moonbeam', e: '🌙', c: '#a84ae8' }, { id: 'wobbles', name: 'Sir Wobbles', e: '🍮', c: '#f2c230' }, { id: 'zigzag', name: 'Dr. Zigzag', e: '⚡', c: '#3a7ae8' }, { id: 'lolly', name: 'Lady Lollipop', e: '🍭', c: '#e8453c' }]
export const ITEMS = [{ id: 'spoon', name: 'Giant Spoon', e: '🥄' }, { id: 'net', name: 'Butterfly Net', e: '🦋' }, { id: 'skates', name: 'Roller Skates', e: '🛼' }, { id: 'balloon', name: 'Hot Air Balloon', e: '🎈' }, { id: 'magnet', name: 'Super Magnet', e: '🧲' }, { id: 'ladder', name: 'Rope Ladder', e: '🪜' }]
export const ROOMS = [{ id: 'kitchen', name: 'Kitchen', e: '🍳' }, { id: 'library', name: 'Library', e: '📚' }, { id: 'ballroom', name: 'Ballroom', e: '💃' }, { id: 'tree', name: 'Treehouse', e: '🌳' }, { id: 'game', name: 'Game Room', e: '🎮' }, { id: 'garden', name: 'Garden', e: '🌷' }, { id: 'attic', name: 'Attic', e: '🕸️' }, { id: 'pool', name: 'Pool', e: '🏊' }, { id: 'music', name: 'Music Room', e: '🎹' }]
export const ALL_CARDS = [...SUSPECTS.map(x => ({ ...x, kind: 'who' })), ...ITEMS.map(x => ({ ...x, kind: 'what' })), ...ROOMS.map(x => ({ ...x, kind: 'where' }))]
export function mysteryInit(n) {
  const answer = { who: pick(SUSPECTS).id, what: pick(ITEMS).id, where: pick(ROOMS).id }
  const rest = shuffle(ALL_CARDS.filter(c => c.id !== answer.who && c.id !== answer.what && c.id !== answer.where))
  const hands = Array.from({ length: n }, () => []); rest.forEach((c, k) => hands[k % n].push(c.id))
  // every player has a notebook: what they know is NOT the answer, and who showed it
  const notes = hands.map(h => Object.fromEntries(h.map(id => [id, 'mine'])))
  return { answer, hands, notes, turn: 0, out: [], room: Array(n).fill(null), log: [], winner: null, seen: [] }
}
// someone after the guesser, in order, shows one matching card
export function respond(s, from, guess, chooser) {
  const n = s.hands.length
  for (let k = 1; k < n; k++) {
    const p = (from + k) % n, has = [guess.who, guess.what, guess.where].filter(id => s.hands[p].includes(id))
    if (has.length) return { by: p, card: chooser ? chooser(p, has) : pick(has), has }
  }
  return null
}
// the computer: what does it still not know?
export function unknownOf(notes) { return { who: SUSPECTS.filter(x => !notes[x.id]).map(x => x.id), what: ITEMS.filter(x => !notes[x.id]).map(x => x.id), where: ROOMS.filter(x => !notes[x.id]).map(x => x.id) } }

// ════════ Capture the Flag: hidden armies; higher rank wins a battle ════════
export const RANKS = { F: { name: 'Flag', r: 0, e: '🚩', move: false }, B: { name: 'Bomb', r: 0, e: '💣', move: false }, 1: { name: 'Spy', r: 1, e: '🕵️' }, 2: { name: 'Scout', r: 2, e: '🏃' }, 3: { name: 'Miner', r: 3, e: '⛏️' }, 4: { name: 'Soldier', r: 4, e: '🪖' }, 6: { name: 'Knight', r: 6, e: '🛡️' }, 8: { name: 'Captain', r: 8, e: '⚔️' }, 9: { name: 'General', r: 9, e: '🎖️' }, 10: { name: 'Marshal', r: 10, e: '👑' } }
export const ARMY = ['F', 'B', 'B', '1', '2', '2', '2', '3', '3', '4', '4', '6', '6', '8', '9', '10']
export const LAKES = [26, 29, 34, 37] // two little lakes in the middle (8 × 8 board)
export function ctfSetup(p) {
  // flag in the back row with bombs next to it, the rest shuffled
  const rows = p === 0 ? [6, 7] : [1, 0], cells = []
  for (const r of rows) for (let c = 0; c < 8; c++) cells.push(r * 8 + c)
  const back = rows[1], fc = rnd(8), flag = back * 8 + fc, b = Array(64).fill(null)
  b[flag] = { p, k: 'F' }
  const besides = [flag - 1, flag + 1, rows[0] * 8 + fc].filter(i => i >= 0 && Math.floor(i / 8) !== -1 && cells.includes(i) && (Math.floor(i / 8) === back ? Math.abs((i % 8) - fc) === 1 : true))
  const bombs = shuffle(besides).slice(0, 2); bombs.forEach(i => { b[i] = { p, k: 'B' } })
  const left = shuffle(ARMY.filter((_, k) => k > 2 || (k === 2 && bombs.length < 2) || (k === 1 && bombs.length < 1)))
  for (const i of cells) if (!b[i]) b[i] = { p, k: left.pop() }
  return b
}
export function ctfInit() { const a = ctfSetup(0), b = ctfSetup(1); return { b: a.map((x, i) => x || b[i]), turn: 0, seen: {}, log: '', winner: null, lost: [[], []] } }
export function ctfMoves(s, p) {
  const out = []
  s.b.forEach((pc, i) => {
    if (!pc || pc.p !== p || RANKS[pc.k].move === false) return
    const r = Math.floor(i / 8), c = i % 8
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let rr = r + dr, cc = c + dc
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        const j = rr * 8 + cc; if (LAKES.includes(j)) break
        if (s.b[j]) { if (s.b[j].p !== p) out.push({ from: i, to: j }); break }
        out.push({ from: i, to: j })
        if (pc.k !== '2') break // only scouts zoom
        rr += dr; cc += dc
      }
    }
  })
  return out
}
// a battle: returns 'att' (attacker wins), 'def' or 'both'
export function battle(a, d) {
  if (d.k === 'F') return 'att'
  if (d.k === 'B') return a.k === '3' ? 'att' : 'def'
  if (a.k === '1' && d.k === '10') return 'att'
  const ra = RANKS[a.k].r, rd = RANKS[d.k].r
  return ra > rd ? 'att' : ra < rd ? 'def' : 'both'
}
export function ctfPlay(s, m) {
  const b = [...s.b], a = b[m.from], d = b[m.to], seen = { ...s.seen }, lost = s.lost.map(x => [...x])
  let log = '', winner = null
  if (!d) { b[m.to] = a; b[m.from] = null }
  else {
    const r = battle(a, d); seen[m.to] = true; seen[m.from] = true
    log = `${RANKS[a.k].e} ${RANKS[a.k].name} attacked ${RANKS[d.k].e} ${RANKS[d.k].name}: ${r === 'att' ? 'the attacker wins!' : r === 'def' ? 'the defender wins!' : 'both are out!'}`
    if (d.k === 'F') winner = a.p
    if (r === 'att') { b[m.to] = a; b[m.from] = null; lost[d.p].push(d.k) } else if (r === 'def') { b[m.from] = null; lost[a.p].push(a.k) } else { b[m.to] = null; b[m.from] = null; lost[a.p].push(a.k); lost[d.p].push(d.k) }
    // a revealed piece stays revealed when it moves
    if (r === 'att') { delete seen[m.from]; seen[m.to] = true }
  }
  if (!d && s.seen[m.from]) { delete seen[m.from]; seen[m.to] = true }
  const next = { ...s, b, seen, lost, turn: 1 - s.turn, last: m, log }
  if (!winner && !ctfMoves(next, next.turn).length) winner = s.turn
  next.winner = winner
  return next
}
export function ctfAI(s, level) {
  const p = s.turn, M = ctfMoves(s, p); if (!M.length) return null
  if (level === 'easy' && Math.random() < 0.5) return pick(M)
  let best = M[0], bv = -Infinity
  for (const m of M) {
    const a = s.b[m.from], d = s.b[m.to]; let v = 0
    const fwd = p === 1 ? Math.floor(m.to / 8) - Math.floor(m.from / 8) : Math.floor(m.from / 8) - Math.floor(m.to / 8)
    v += fwd * 2
    if (d) {
      if (s.seen[m.to]) { const r = battle(a, d); v += r === 'att' ? 30 + RANKS[d.k].r * 2 : r === 'both' ? 4 : -40 }
      else v += a.k === '2' || a.k === '4' ? 8 : RANKS[a.k].r >= 8 ? -6 : 2 // probe unknown pieces with cheap ones
    }
    // keep big pieces out of danger from known bigger enemies
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = Math.floor(m.to / 8) + dr, c = (m.to % 8) + dc; if (r < 0 || r > 7 || c < 0 || c > 7) continue; const e = s.b[r * 8 + c]; if (e && e.p !== p && s.seen[r * 8 + c] && battle(e, a) === 'att') v -= 12 }
    v += Math.random() * (level === 'hard' ? 2 : 6)
    if (v > bv) { bv = v; best = m }
  }
  return best
}

// ════════ Conquer the Map ════════
export const LANDS = [
  { id: 0, name: 'Candy Coast', x: 12, y: 18, cont: 0 }, { id: 1, name: 'Gumdrop Hills', x: 26, y: 12, cont: 0 }, { id: 2, name: 'Taffy Town', x: 22, y: 30, cont: 0 }, { id: 3, name: 'Sugar Peak', x: 36, y: 24, cont: 0 },
  { id: 4, name: 'Dino Desert', x: 58, y: 14, cont: 1 }, { id: 5, name: 'Fossil Flats', x: 74, y: 12, cont: 1 }, { id: 6, name: 'Volcano Ridge', x: 64, y: 28, cont: 1 }, { id: 7, name: 'Raptor Rock', x: 84, y: 26, cont: 1 },
  { id: 8, name: 'Frosty Fjord', x: 14, y: 52, cont: 2 }, { id: 9, name: 'Igloo Isle', x: 28, y: 62, cont: 2 }, { id: 10, name: 'Snowball Bay', x: 18, y: 76, cont: 2 }, { id: 11, name: 'Penguin Point', x: 36, y: 80, cont: 2 },
  { id: 12, name: 'Robot Ridge', x: 62, y: 54, cont: 3 }, { id: 13, name: 'Gear Gulch', x: 80, y: 50, cont: 3 }, { id: 14, name: 'Laser Lake', x: 70, y: 70, cont: 3 }, { id: 15, name: 'Circuit City', x: 86, y: 76, cont: 3 },
]
export const CONTS = [{ name: 'Candy Land', bonus: 2, c: '#ff8ad8' }, { name: 'Dino Land', bonus: 2, c: '#f2a23a' }, { name: 'Ice Land', bonus: 2, c: '#8ad8ff' }, { name: 'Robot Land', bonus: 2, c: '#b8c0c8' }]
export const LINKS = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [4, 5], [4, 6], [5, 6], [5, 7], [6, 7], [8, 9], [8, 10], [9, 10], [9, 11], [10, 11], [12, 13], [12, 14], [13, 14], [13, 15], [14, 15], [3, 4], [3, 6], [2, 8], [3, 9], [6, 12], [7, 13], [11, 14], [9, 12]]
export const adj = (a) => LINKS.filter(l => l.includes(a)).map(l => (l[0] === a ? l[1] : l[0]))
export function mapInit(n) {
  const order = shuffle(LANDS.map(l => l.id)), owner = Array(16).fill(0), armies = Array(16).fill(1)
  order.forEach((id, k) => { owner[id] = k % n })
  // everyone gets the same number of extra armies, spread randomly
  for (let p = 0; p < n; p++) { const mine = owner.map((o, i) => (o === p ? i : -1)).filter(i => i >= 0); for (let k = 0; k < 20 - mine.length * 1; k++) armies[pick(mine)]++ }
  return { owner, armies, turn: 0, phase: 'reinforce', bank: 0, log: [], out: [], round: 1 }
}
export function reinforcements(s, p) {
  const mine = s.owner.filter(o => o === p).length
  let n = Math.max(3, Math.floor(mine / 3))
  CONTS.forEach((c, k) => { if (LANDS.filter(l => l.cont === k).every(l => s.owner[l.id] === p)) n += c.bonus })
  return n
}
export function rollBattle(att, def) {
  const a = Array.from({ length: Math.min(3, att - 1) }, () => 1 + rnd(6)).sort((x, y) => y - x), d = Array.from({ length: Math.min(2, def) }, () => 1 + rnd(6)).sort((x, y) => y - x)
  let la = 0, ld = 0; for (let k = 0; k < Math.min(a.length, d.length); k++) { if (a[k] > d[k]) ld++; else la++ }
  return { a, d, la, ld }
}

// ════════ Word Tiles ════════
export const WN = 11
export const PREMIUM = (() => {
  const P = Array(WN * WN).fill(null), set = (r, c, v) => { for (const [rr, cc] of [[r, c], [c, r], [WN - 1 - r, c], [c, WN - 1 - r], [r, WN - 1 - c], [WN - 1 - c, r], [WN - 1 - r, WN - 1 - c], [WN - 1 - c, WN - 1 - r]]) P[rr * WN + cc] = v }
  set(0, 0, 'TW'); set(0, 5, 'TW'); for (const k of [1, 2, 3]) set(k, k, 'DW'); set(1, 5, 'TL'); set(2, 4, 'DL'); set(4, 4, 'DL'); set(0, 3, 'DL'); set(3, 0, 'DL'); set(4, 1, 'TL')
  P[5 * WN + 5] = 'STAR'
  return P
})()
export const LETTERS = { a: [9, 1], b: [2, 3], c: [2, 3], d: [4, 2], e: [11, 1], f: [2, 4], g: [3, 2], h: [2, 4], i: [8, 1], j: [1, 8], k: [1, 5], l: [4, 1], m: [2, 3], n: [6, 1], o: [8, 1], p: [2, 3], q: [1, 10], r: [6, 1], s: [4, 1], t: [6, 1], u: [4, 1], v: [2, 4], w: [2, 4], x: [1, 8], y: [2, 4], z: [1, 10] }
export const tileBag = () => shuffle(Object.entries(LETTERS).flatMap(([l, [n]]) => Array(n).fill(l)))
export const val = (l) => LETTERS[l][1]
let DICT = null
export const loadDict = () => import('./words.js').then(m => { DICT = new Set(m.default.split(' ')); return DICT })
export function isWord(w) {
  if (!DICT || w.length < 2) return false
  if (DICT.has(w) || COMMON_SET.has(w)) return true
  const ends = [['s', ''], ['es', ''], ['ies', 'y'], ['ed', ''], ['ed', 'e'], ['d', ''], ['ing', ''], ['ing', 'e'], ['er', ''], ['er', 'e'], ['ers', ''], ['est', ''], ['ly', ''], ['ies', 'ie']]
  for (const [suf, add] of ends) if (w.endsWith(suf) && w.length > suf.length + 1) { const base = w.slice(0, -suf.length) + add; if (DICT.has(base)) return true; if ((suf === 'ing' || suf === 'ed') && base.length > 2 && base[base.length - 1] === base[base.length - 2] && DICT.has(base.slice(0, -1))) return true }
  return false
}
// words the computer likes to play (ones kids know)
export const COMMON = 'at an as am be by do go he if in is it me my no of oh on or so to up us we ox ax hi yo yes yet you zoo zap zip wax fox box mix six fix jam jar jet job jog joy jug yak yam zag quiz quit queen quack ant ape arm art ask bag bat bed bee big bin bit box boy bug bun bus but cab can cap car cat cow cry cub cup cut dad day den dig dog dot dry dug ear eat egg elf end eye fan far fat fed few fig fin fit fly fog for fun fur gap gas gem get gum gut hat hay hen her hid him hip his hit hog hop hot how hug hum hut ice ink jaw key kid kit lab lap leg let lid lip log lot low mad man map mat mom mop mud mug nap net new nod not now nut oak odd off oil old one owl own pad pan paw pay pea pen pet pie pig pin pit pop pot pup put rag ram ran rat raw red rib rid rip rob rod rot row rub rug run sad sat saw say sea see set she shy sip sit sky sly sob son sun tag tan tap tar tea ten the tie tin tip toe ton too top toy try tub two use van vet wag was web wet who why win wig won wow yak yum able acid also arch area army aunt away baby back bake ball band bank bark barn base bath bead beak beam bean bear beat beef bell belt bike bird bite blue boat body bone book boot bowl bulb bump bunk bush cake call calm came camp cape card care cart case cave chip city clap claw clay coat code coin cold comb cone cook cool corn crab crib crow cube cute dark dash deer desk dice dime dirt dish dive door dove down drum duck dust each earn east easy edge face fact fair fall fame farm fast fear feet fern fish five flag flap flat flip flow foam fold food foot fork fort four frog fuel full game gate gift girl give glad glow glue goal goat gold golf good grab gray grin grow hair half hall hand hang harp hawk head heat help herb hero hide high hill hive hold hole home hook hoop hope horn hose hunt idea iron jade jail jazz jump jungle kick kind king kite knee knot lake lamb lamp land lava leaf lime line lion list loud love luck mail make mask meal milk mint mole moon moss moth mule nail name neck nest nose note oven page pail park path peak pear pine pink pipe play plum poem pole pond pony pool rain rake rice ride ring road rock roof room rope rose ruby sail salt sand seed shoe shop sign silk sing sink slip snow soap sock soft song soup star step stop swim tail tall team tent tide tiger toad toes town tree tube tuna vase vest wave wind wing wish wolf wood worm yard yarn zone apple beach bread brick brush camel candy chair chalk chess cloud clown crown dance dream drink eagle earth fairy feast field flame float flute frost fruit ghost giant glass globe grape grass heart horse house juice jelly kitten koala lemon light llama magic mango maple medal melon money mouse music night ocean otter paint panda party peach pearl pizza plane plant queen quilt rainbow river robot rocket salad shark sheep shell smile snack snake space spoon sport stone storm sugar sunny table tiger toast tooth tower train truck tulip water whale wheel world zebra'.split(' ')
const COMMON_SET = new Set(COMMON)
// find the computer's best move: try each word it knows in every spot
export function wtAI(b, rack, level, first) {
  const words = level === 'easy' ? COMMON.filter(w => w.length <= 4) : COMMON
  const opts = []
  for (const w of words) {
    if (w.length > 8) continue
    for (let r = 0; r < WN; r++) for (let c = 0; c < WN; c++) for (const dir of [[0, 1], [1, 0]]) {
      const er = r + dir[0] * (w.length - 1), ec = c + dir[1] * (w.length - 1); if (er >= WN || ec >= WN) continue
      const pr = r - dir[0], pc = c - dir[1], nr = er + dir[0], nc = ec + dir[1]
      if (pr >= 0 && pc >= 0 && b[pr * WN + pc]) continue
      if (nr < WN && nc < WN && b[nr * WN + nc]) continue
      const left = [...rack], place = []; let ok = true, touch = false
      for (let k = 0; k < w.length; k++) { const i = (r + dir[0] * k) * WN + c + dir[1] * k; if (b[i]) { if (b[i] !== w[k]) { ok = false; break } touch = true } else { const j = left.indexOf(w[k]); if (j < 0) { ok = false; break } left.splice(j, 1); place.push({ i, l: w[k] }) } }
      if (!ok || !place.length) continue
      if (first ? !place.some(p => p.i === 5 * WN + 5) && !touch : !touch && !place.some(p => neighbors(p.i).some(n => b[n]))) continue
      const res = checkMove(b, place, first); if (res.ok) opts.push({ place, score: res.score, words: res.words })
    }
  }
  if (!opts.length) return null
  opts.sort((a, b2) => b2.score - a.score)
  if (level === 'hard') return opts[0]
  if (level === 'medium') return opts[Math.min(opts.length - 1, rnd(Math.min(4, opts.length)))]
  return opts[rnd(Math.min(opts.length, 12))]
}
const neighbors = (i) => { const r = Math.floor(i / WN), c = i % WN, o = []; if (r) o.push(i - WN); if (r < WN - 1) o.push(i + WN); if (c) o.push(i - 1); if (c < WN - 1) o.push(i + 1); return o }
// is this a legal move? what words does it make, and how many points?
export function checkMove(b0, place, first) {
  if (!place.length) return { ok: false, why: 'Put some tiles on the board first.' }
  const b = [...b0]; for (const p of place) b[p.i] = p.l
  const rows = new Set(place.map(p => Math.floor(p.i / WN))), cols = new Set(place.map(p => p.i % WN))
  if (rows.size > 1 && cols.size > 1) return { ok: false, why: 'Your tiles have to be in one straight line.' }
  const across = rows.size === 1 && (cols.size > 1 || (() => { const i = place[0].i; return (i % WN > 0 && b[i - 1]) || (i % WN < WN - 1 && b[i + 1]) })())
  const step = across ? 1 : WN
  const sorted = [...place].sort((a, c) => a.i - c.i)
  for (let i = sorted[0].i; i <= sorted[sorted.length - 1].i; i += step) if (!b[i]) return { ok: false, why: 'Your tiles can\'t have gaps.' }
  if (first && !place.some(p => p.i === 5 * WN + 5)) return { ok: false, why: 'The first word has to cover the ⭐ in the middle.' }
  if (!first && !place.some(p => neighbors(p.i).some(n => b0[n]))) return { ok: false, why: 'Your word has to touch the tiles already on the board.' }
  const placed = new Set(place.map(p => p.i)), words = []
  const wordAt = (i, st) => { let s = i; while (true) { const prev = s - st; if (prev < 0 || (st === 1 && Math.floor(prev / WN) !== Math.floor(s / WN)) || !b[prev]) break; s = prev } const cells = []; let k = s; while (k < WN * WN && b[k] && (st !== 1 || Math.floor(k / WN) === Math.floor(s / WN))) { cells.push(k); k += st } return cells }
  const main = wordAt(sorted[0].i, step); if (main.length > 1) words.push(main)
  for (const p of place) { const cross = wordAt(p.i, step === 1 ? WN : 1); if (cross.length > 1) words.push(cross) }
  if (!words.length) return { ok: false, why: 'Make a word of at least 2 letters.' }
  let score = 0
  for (const cells of words) {
    const w = cells.map(i => b[i]).join('')
    if (!isWord(w)) return { ok: false, why: `"${w.toUpperCase()}" isn't in the dictionary.` }
    let s = 0, mult = 1
    for (const i of cells) { let v = val(b[i]); if (placed.has(i)) { const pr = PREMIUM[i]; if (pr === 'DL') v *= 2; if (pr === 'TL') v *= 3; if (pr === 'DW' || pr === 'STAR') mult *= 2; if (pr === 'TW') mult *= 3 } s += v }
    score += s * mult
  }
  if (place.length === 7) score += 35
  return { ok: true, score, words: words.map(cells => cells.map(i => b[i]).join('')) }
}
