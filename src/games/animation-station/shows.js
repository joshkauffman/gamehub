// ── Animation Station: the pixel cartoons in the theater ────────────────────
// Every animation (the ones here and the ones you make) is a list of frames.
// A frame is 32 × 32 pixels; each pixel is a number for a colour in PALETTE
// (0 = empty, so the background shows through).
export const SIZE = 32
export const PALETTE = [null,
  '#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179',
  '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86', '#8b5a2b', '#ff8fc8']
export const C = { ink: 1, plum: 2, red: 3, orange: 4, yellow: 5, lime: 6, green: 7, teal: 8, navy: 9, blue: 10, sky: 11, cyan: 12, white: 13, gray: 14, slate: 15, brown: 16, pink: 17 }

export const blank = () => new Uint8Array(SIZE * SIZE)
export function px(f, x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) f[y * SIZE + x] = c }
export function rect(f, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(f, x + i, y + j, c) }
export function circ(f, cx, cy, r, c, sy = 1) { for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) if (x * x + (y / sy) * (y / sy) <= r * r + r * 0.5) px(f, cx + x, cy + y, c) }
const fill = (f, c) => f.fill(c)
const star = (f, x, y, c) => { px(f, x, y, c); px(f, x - 1, y, c); px(f, x + 1, y, c); px(f, x, y - 1, c); px(f, x, y + 1, c) }

// ── the shows ──
function bouncyBall() {
  const frames = []
  const ys = [4, 6, 9, 13, 18, 23, 25, 23, 18, 13, 9, 6]
  ys.forEach((y, i) => {
    const f = blank(); fill(f, C.sky)
    rect(f, 0, 28, 32, 4, C.green); rect(f, 0, 28, 32, 1, C.lime)
    const squash = i === 6
    const near = (y - 4) / 21
    rect(f, 16 - 2 - Math.round(near * 3), 28, 5 + Math.round(near * 6), 1, C.teal) // its shadow
    if (squash) { circ(f, 16, y + 1, 5, C.red, 0.55); rect(f, 13, y - 1, 2, 1, C.pink) }
    else { circ(f, 16, y, 4, C.red); px(f, 14, y - 2, C.pink); px(f, 15, y - 2, C.pink); px(f, 14, y - 1, C.pink) }
    frames.push(f)
  })
  return { title: 'Bouncy Ball', icon: '🔴', fps: 12, frames, about: 'A ball that bounces and goes SQUISH.' }
}
function glowBugNight() {
  const frames = [], N = 16
  for (let i = 0; i < N; i++) {
    const f = blank(); fill(f, C.navy)
    for (const [x, y, k] of [[3, 3, 0], [12, 6, 3], [25, 4, 1], [29, 12, 2], [7, 13, 1], [20, 10, 0], [16, 2, 2]]) if ((i + k) % 4 !== 0) px(f, x, y, C.white); else star(f, x, y, C.yellow)
    circ(f, 27, 6, 3, C.yellow); circ(f, 28, 5, 2, C.navy)
    rect(f, 0, 27, 32, 5, C.ink); for (let x = 0; x < 32; x += 3) rect(f, x, 25 + (x % 2), 1, 2, C.teal)
    const t = i / N * Math.PI * 2, bx = 16 + Math.cos(t) * 9, by = 16 + Math.sin(t * 2) * 5
    const glow = i % 2 ? C.yellow : C.lime
    circ(f, bx, by + 1, 2, glow)
    const flap = i % 2 ? -1 : 0
    px(f, bx - 2, by - 2 + flap, C.cyan); px(f, bx - 1, by - 2 + flap, C.cyan); px(f, bx + 1, by - 2 + flap, C.cyan); px(f, bx + 2, by - 2 + flap, C.cyan)
    px(f, bx, by - 1, C.ink); px(f, bx, by - 2, C.ink)
    frames.push(f)
  }
  return { title: 'Glow Bug Night', icon: '🐞', fps: 10, frames, about: 'A little glow bug loops around under the stars.' }
}
function walkingCat() {
  const frames = []
  for (let i = 0; i < 8; i++) {
    const f = blank(); fill(f, C.cyan)
    rect(f, 0, 25, 32, 7, C.green); for (let x = (8 - i * 2 + 32) % 8; x < 32; x += 8) rect(f, x, 27, 2, 1, C.lime)
    circ(f, 5 - i % 8 + 4, 5, 3, C.white); circ(f, 8 - i % 8 + 4, 5, 2, C.white) // a cloud drifting
    const bob = i % 2
    rect(f, 9, 15 + bob, 12, 6, C.orange) // body
    rect(f, 9, 15 + bob, 12, 1, C.yellow)
    for (let k = 0; k < 3; k++) rect(f, 11 + k * 3, 16 + bob, 1, 4, C.red) // stripes
    rect(f, 19, 10 + bob, 7, 6, C.orange); px(f, 19, 9 + bob, C.orange); px(f, 25, 9 + bob, C.orange); px(f, 19, 8 + bob, C.orange); px(f, 25, 8 + bob, C.orange)
    px(f, 21, 12 + bob, C.ink); px(f, 24, 12 + bob, C.ink); px(f, 22, 14 + bob, C.pink); px(f, 23, 14 + bob, C.pink)
    const tail = [0, 1, 2, 1, 0, -1, -2, -1][i]
    rect(f, 7, 14 + bob, 2, 2, C.orange); rect(f, 6, 12 + bob + tail, 2, 3, C.orange); px(f, 6, 11 + bob + tail, C.red)
    const legs = i % 4 < 2 ? [[10, 0], [13, 2], [17, 0], [20, 2]] : [[10, 2], [13, 0], [17, 2], [20, 0]]
    for (const [x, d] of legs) rect(f, x + (d ? 1 : 0), 21 + bob, 2, 4 - bob, C.orange)
    frames.push(f)
  }
  return { title: 'Walking Cat', icon: '🐱', fps: 8, frames, about: 'A stripy cat going for a nice walk.' }
}
function rocket() {
  const frames = [], N = 20
  for (let i = 0; i < N; i++) {
    const f = blank(); fill(f, i < 12 ? C.sky : C.navy)
    if (i >= 12) for (const [x, y] of [[4, 4], [26, 8], [10, 15], [22, 20], [6, 25], [28, 28]]) px(f, x, y, C.white)
    const lift = i < 4 ? 0 : Math.round((i - 4) ** 1.5)
    if (lift < 8) { rect(f, 0, 28 + lift, 32, 4, C.slate); rect(f, 4, 25 + lift, 3, 3, C.gray) }
    const y = 14 - lift + 12
    if (y > -16) {
      rect(f, 13, y - 9, 6, 12, C.white); rect(f, 14, y - 11, 4, 2, C.white); rect(f, 15, y - 12, 2, 1, C.red); rect(f, 14, y - 11, 4, 1, C.red)
      circ(f, 16, y - 5, 1, C.blue); px(f, 16, y - 5, C.cyan)
      rect(f, 11, y, 2, 4, C.red); rect(f, 19, y, 2, 4, C.red); rect(f, 13, y + 3, 6, 1, C.slate)
      if (i >= 2) { const fl = i % 2 ? 3 : 5; rect(f, 14, y + 4, 4, fl, C.orange); rect(f, 15, y + 4, 2, fl + 2, C.yellow) }
      if (i >= 3 && lift < 12) for (let k = 0; k < 4; k++) circ(f, 9 + k * 5 + (i % 2), 29 - (k % 2), 2, C.gray)
    }
    frames.push(f)
  }
  return { title: 'Rocket Launch', icon: '🚀', fps: 10, frames, about: '3… 2… 1… BLAST OFF into space!' }
}
function rainyFrog() {
  const frames = [], N = 12
  for (let i = 0; i < N; i++) {
    const f = blank(); fill(f, C.slate)
    circ(f, 7, 3, 4, C.gray); circ(f, 13, 2, 4, C.gray); circ(f, 22, 3, 5, C.gray); circ(f, 28, 2, 3, C.gray)
    for (let k = 0; k < 9; k++) { const x = (k * 7 + 3) % 32, y = (k * 11 + i * 4) % 24 + 6; rect(f, x, y, 1, 2, C.cyan) }
    rect(f, 0, 26, 32, 6, C.teal); circ(f, 16, 27, 8, C.green, 0.3)
    circ(f, 16, 22, 5, C.green, 0.7); circ(f, 13, 17, 2, C.green); circ(f, 19, 17, 2, C.green)
    const blink = i === 5 || i === 6
    if (blink) { rect(f, 12, 17, 3, 1, C.ink); rect(f, 18, 17, 3, 1, C.ink) } else { px(f, 13, 17, C.ink); px(f, 19, 17, C.ink); px(f, 12, 16, C.white); px(f, 18, 16, C.white) }
    rect(f, 14, 22, 5, 1, C.teal)
    if (i >= 8 && i <= 10) { for (let k = 0; k < 8 - (i - 8) * 2; k++) px(f, 19 + k, 22 - k, C.pink); px(f, 27 - (i - 8) * 2, 14 + (i - 8) * 2, C.cyan) }
    frames.push(f)
  }
  return { title: 'Rainy Frog', icon: '🐸', fps: 8, frames, about: 'It\'s raining! The frog doesn\'t mind. It drinks a raindrop.' }
}
function fishy() {
  const frames = [], N = 16
  for (let i = 0; i < N; i++) {
    const f = blank(); fill(f, C.blue)
    rect(f, 0, 0, 32, 3, C.sky); for (let x = 0; x < 32; x += 4) px(f, x + (i % 4), 3, C.sky)
    rect(f, 0, 28, 32, 4, C.yellow); for (const x of [4, 22]) { rect(f, x, 19 + (i % 2), 1, 9, C.green); rect(f, x + 2, 21 - (i % 2), 1, 7, C.green) }
    const x = ((i * 3) % 48) - 8, y = 14 + Math.round(Math.sin(i / 2) * 2)
    circ(f, x, y, 4, C.orange, 0.65); rect(f, x - 7, y - 2 + (i % 2), 3, 5 - (i % 2) * 2, C.orange); px(f, x - 5, y, C.orange)
    px(f, x + 2, y - 1, C.white); px(f, x + 2, y - 1, C.ink); rect(f, x - 1, y - 3, 1, 6, C.yellow)
    for (let k = 0; k < 3; k++) { const by = 26 - ((i * 2 + k * 6) % 24); px(f, 12 + k * 6, by, C.cyan); px(f, 13 + k * 6, by - 1, C.white) }
    frames.push(f)
  }
  return { title: 'Fishy Swim', icon: '🐟', fps: 10, frames, about: 'A fish swims by. Blub blub. Bubbles go UP.' }
}
function sunrise() {
  const frames = [], N = 16, skies = [C.navy, C.navy, C.plum, C.plum, C.red, C.red, C.orange, C.orange, C.pink, C.yellow, C.sky, C.sky, C.sky, C.sky, C.sky, C.sky]
  for (let i = 0; i < N; i++) {
    const f = blank(); fill(f, skies[i])
    if (i < 4) for (const [x, y] of [[4, 4], [12, 8], [25, 3], [20, 12], [29, 9]]) px(f, x, y, C.white)
    const sy = 30 - i * 1.4
    circ(f, 16, sy, 5, C.yellow); if (i > 8) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + i * 0.2; px(f, 16 + Math.cos(a) * 8, sy + Math.sin(a) * 8, C.yellow) }
    circ(f, 7, 28, 9, C.green, 0.5); circ(f, 26, 29, 10, C.teal, 0.45); rect(f, 0, 28, 32, 4, C.green)
    if (i > 10) { const bx = 4 + (i - 10) * 3; px(f, bx, 8, C.ink); px(f, bx - 1, 7, C.ink); px(f, bx + 1, 7, C.ink) }
    frames.push(f)
  }
  return { title: 'Sunrise', icon: '🌅', fps: 6, frames, about: 'Good morning! The sun comes up and the sky changes colour.' }
}
function robotDance() {
  const frames = []
  const poses = [[0, 0], [1, -1], [2, 0], [1, 1], [0, 0], [-1, 1], [-2, 0], [-1, -1]]
  poses.forEach(([lean, arms], i) => {
    const f = blank(); fill(f, C.plum)
    for (let k = 0; k < 4; k++) rect(f, k * 8, 26, 8, 6, (k + i) % 2 ? C.pink : C.cyan) // a disco floor
    const on = [C.yellow, C.lime, C.pink, C.cyan][i % 4]
    circ(f, 16, 2, 2, on)
    const x = 11 + lean
    rect(f, x, 10, 10, 8, C.gray); rect(f, x + 1, 11, 8, 2, C.slate); px(f, x + 3, 11, C.red); px(f, x + 6, 11, C.red)
    rect(f, x + 3, 14, 4, 1, C.ink); rect(f, x + 4, 7, 2, 3, C.slate); px(f, x + 4, 6, on); px(f, x + 5, 6, on)
    rect(f, x, 18, 10, 6, C.slate); rect(f, x + 3, 20, 4, 2, on)
    const ay = arms < 0 ? -4 : arms > 0 ? 2 : -1
    rect(f, x - 3, 19 + ay, 3, 2, C.gray); rect(f, x - 4, 17 + ay, 2, 3, C.gray)
    rect(f, x + 10, 19 - ay, 3, 2, C.gray); rect(f, x + 12, 17 - ay, 2, 3, C.gray)
    rect(f, x + 1, 24, 3, 2, C.gray); rect(f, x + 6, 24, 3, 2, C.gray)
    frames.push(f)
  })
  return { title: 'Robot Dance', icon: '🤖', fps: 6, frames, about: 'Beep boop. The robot has MOVES.' }
}
export const SHOWS = [bouncyBall, glowBugNight, walkingCat, rocket, rainyFrog, fishy, sunrise, robotDance].map(f => f())

// saving frames as short text (one character per pixel)
export const pack = (f) => Array.from(f, v => v.toString(36)).join('')
export const unpack = (s) => Uint8Array.from(s, ch => parseInt(ch, 36) || 0)

// a secret cartoon: only shows up when Ribbit the pixel-pet frog is your buddy
function frogParty() {
  const frames = [], cols = [C.pink, C.yellow, C.cyan, C.lime]
  for (let i = 0; i < 8; i++) {
    const f = blank(); fill(f, C.plum)
    for (let k = 0; k < 4; k++) rect(f, k * 8, 26, 8, 6, cols[(k + i) % 4])
    for (let k = 0; k < 6; k++) px(f, (k * 11 + i * 3) % 32, (k * 5) % 12 + 2, cols[(k + i) % 4])
    const hop = [0, 2, 4, 5, 4, 2, 0, 0][i], x = 16
    circ(f, x, 21 - hop, 5, C.green, 0.7); circ(f, x - 3, 16 - hop, 2, C.green); circ(f, x + 3, 16 - hop, 2, C.green)
    px(f, x - 3, 16 - hop, C.ink); px(f, x + 3, 16 - hop, C.ink); rect(f, x - 2, 21 - hop, 5, 1, C.teal)
    const arm = i % 2 ? -3 : 0
    rect(f, x - 8, 18 - hop + arm, 3, 2, C.green); rect(f, x + 6, 18 - hop - arm - 3, 3, 2, C.green)
    rect(f, x - 4, 16 - hop - 5, 9, 1, C.ink); rect(f, x - 2, 16 - hop - 8, 5, 3, C.ink) // a party hat… well, a top hat
    rect(f, x - 2, 16 - hop - 6, 5, 1, C.red)
    frames.push(f)
  }
  return { title: 'Frog Party', icon: '🐸', fps: 8, frames, about: 'SECRET CARTOON! Ribbit throws a dance party. (Only for Ribbit\'s friends.)' }
}
export const FROG_PARTY = frogParty()
