// ── The Game: every game down happens in a different room ──
// Same shape of room every time (the bed spot, the desk spot, the shelf, the
// box, the TV), but each one is a different place with its own pet, its own
// stuff to throw and its own things to do. The first few rooms are made by
// hand (and hide the hats); after that, every game down is a brand-new room
// built from pieces (a kind of place + a twist), so it never starts over.

export const W = 320, H = 180, FLOOR = 160
const pick = (a) => a[Math.floor(Math.random() * a.length)]

// stuff you can throw (and kick into the TV)
export const THINGS = {
  ball: { name: 'ball', c: 'ball' },
  apple: { name: 'apple', c: 'ball' },
  egg: { name: 'egg', c: 'frame', fragile: true },
  pancake: { name: 'pancake', c: 'poster', flat: true },
  rock: { name: 'moon rock', c: 'metal' },
  coin: { name: 'gold coin', c: 'star', flat: true },
  cannonball: { name: 'rubber cannonball', c: 'text' },
  balloon: { name: 'balloon', c: 'ball', g: -0.12, colors: ['ball', 'box', 'poster', 'leaf'] },
  coconut: { name: 'coconut', c: 'wood' },
  book: { name: 'book', c: 'acc1', flat: true },
  snowball: { name: 'snowball', c: 'frame' },
  cupcake: { name: 'cupcake', c: 'acc2' },
  present: { name: 'present', c: 'box' },
  yarn: { name: 'ball of yarn', c: 'acc1' },
  bone: { name: 'dinosaur bone (a small one)', c: 'frame', flat: true },
  gem: { name: 'shiny gem', c: 'acc3' },
  pizza: { name: 'slice of pizza', c: 'poster', flat: true },
  potion: { name: 'bubbly potion', c: 'acc2', fragile: true },
}

export const PETS = {
  cat: { name: 'cat', emoji: '🐈', says: ['Meow.', 'Purrrr.', 'The cat is also playing a game.', 'Mrrp?'] },
  chicken: { name: 'chicken', emoji: '🐔', says: ['Bawk!', 'Bawk bawk?', 'The chicken is thinking about eggs.', 'BAWK!!'] },
  robodog: { name: 'robot dog', emoji: '🤖', says: ['BEEP BOOP. WOOF.', 'Wag.exe is running.', 'The robot dog does a happy beep.', 'WOOF (in robot).'] },
  fish: { name: 'fish', emoji: '🐟', says: ['Blub.', 'Blub blub.', 'The fish is swimming in the air. Somehow.', '...blub?'] },
  dragon: { name: 'tiny dragon', emoji: '🐉', says: ['Achoo! (a tiny fire)', 'The tiny dragon purrs. It\'s warm.', 'Rawr! (a very small rawr)', 'The dragon sneezes sparkles.'] },
  penguin: { name: 'penguin', emoji: '🐧', says: ['Squawk!', 'The penguin does a little shuffle.', 'The penguin is wearing a tuxedo. It always is.', 'Honk?'] },
  monkey: { name: 'monkey', emoji: '🐒', says: ['Ooh ooh ah ah!', 'The monkey gives you a high five.', 'The monkey wants a banana.', 'Eee eee!'] },
  bunny: { name: 'bunny', emoji: '🐰', says: ['The bunny wiggles its nose.', 'Hop hop.', 'The bunny is very soft.', 'The bunny wants a carrot.'] },
  frog: { name: 'frog', emoji: '🐸', says: ['Ribbit.', 'The frog catches a fly. Gross. Cool.', 'RIBBIT!', 'The frog is on a lily pad. (There is no lily pad.)'] },
  owl: { name: 'owl', emoji: '🦉', says: ['Hoo?', 'Hoo hoo.', 'The owl knows a lot of things.', 'The owl turns its head ALL the way around.'] },
  turtle: { name: 'turtle', emoji: '🐢', says: ['The turtle says… nothing. It is a turtle.', 'The turtle hides in its shell. Then comes back out.', 'Slooow.', 'The turtle is winning a race. Very slowly.'] },
  snail: { name: 'snail', emoji: '🐌', says: ['The snail leaves a shiny trail.', 'The snail is in a hurry. (It isn\'t.)', '…', 'The snail waves an eye stalk at you.'] },
}

export const HATS = {
  party: { name: 'party hat', emoji: '🥳' },
  chef: { name: 'chef hat', emoji: '👨‍🍳' },
  helmet: { name: 'space helmet', emoji: '🧑‍🚀' },
  snorkel: { name: 'snorkel', emoji: '🤿' },
  crown: { name: 'crown', emoji: '👑' },
  shades: { name: 'disco shades', emoji: '😎' },
  leaf: { name: 'leaf hat', emoji: '🍃' },
}

export function drawHat(R, P, hat, x, y) { // y = the top of your head
  if (hat === 'party') { R(x - 4, y - 3, 8, 3, P.ball); R(x - 3, y - 6, 6, 3, P.poster); R(x - 1, y - 9, 2, 3, P.box); R(x - 1, y - 11, 2, 2, P.star) }
  else if (hat === 'chef') { R(x - 5, y - 3, 10, 3, P.frame); R(x - 6, y - 11, 12, 8, P.frame); R(x - 6, y - 4, 12, 1, P.metal) }
  else if (hat === 'helmet') { R(x - 7, y - 3, 14, 1, P.sky); R(x - 8, y - 2, 1, 13, P.sky); R(x + 7, y - 2, 1, 13, P.sky); R(x - 7, y + 11, 14, 2, P.metal); R(x, y - 7, 1, 4, P.metal); R(x - 1, y - 8, 3, 2, P.ball) }
  else if (hat === 'snorkel') { R(x - 5, y + 2, 10, 4, P.sky); R(x - 5, y + 2, 10, 1, P.box); R(x + 5, y - 6, 2, 12, P.box); R(x + 5, y - 7, 2, 2, P.ball) }
  else if (hat === 'crown') { R(x - 5, y - 3, 10, 3, P.star); R(x - 5, y - 6, 2, 3, P.star); R(x - 1, y - 7, 2, 4, P.star); R(x + 3, y - 6, 2, 3, P.star); R(x - 1, y - 2, 2, 1, P.ball) }
  else if (hat === 'shades') { R(x - 6, y + 2, 12, 1, P.text); R(x - 6, y + 3, 5, 3, P.text); R(x + 1, y + 3, 5, 3, P.text) }
  else if (hat === 'leaf') { R(x - 7, y - 2, 14, 2, P.leaf); R(x - 4, y - 5, 8, 3, P.leaf); R(x - 1, y - 8, 2, 3, P.wood) }
}

export function drawPet(R, P, c, t) {
  const x = c.x, d = c.dir > 0 ? 1 : -1, F = FLOOR, k = c.kind
  if (k === 'cat') { R(x - 8, F - 8, 16, 8, P.cat); R(x + (d > 0 ? 6 : -10), F - 12, 6, 6, P.cat); R(x + (d > 0 ? -12 : 8), F - 12 + Math.sin(t * 6) * 2, 3, 8, P.cat) }
  else if (k === 'chicken') { const peck = Math.sin(t * 4) > 0.7 ? 2 : 0; R(x - 6, F - 10, 12, 8, P.frame); R(x + d * 4 - 2, F - 15 + peck, 5, 6, P.frame); R(x + d * 7 - 1, F - 13 + peck, 3, 2, P.poster); R(x + d * 4 - 1, F - 17 + peck, 3, 2, P.ball); R(x - 3, F - 2, 1, 2, P.poster); R(x + 2, F - 2, 1, 2, P.poster); R(x - d * 7 - 1, F - 12, 3, 4, P.frame) }
  else if (k === 'robodog') { R(x - 8, F - 10, 14, 7, P.metal); R(x + d * 6 - 3, F - 14, 7, 6, P.metal); R(x + d * 8 - 1, F - 12, 2, 2, Math.sin(t * 8) > 0 ? P.ball : P.text); R(x - 7, F - 3, 2, 3, P.text); R(x + 3, F - 3, 2, 3, P.text); R(x - d * 9, F - 12 + Math.sin(t * 15), 2, 5, P.metal); R(x + d * 6, F - 18, 1, 4, P.text) }
  else if (k === 'fish') { const y = F - 26 + Math.sin(t * 2) * 4, w = Math.sin(t * 9) * 2; R(x - 7, y - 4, 13, 8, P.cat); R(x - d * 10 - 2, y - 4 + w, 4, 8, P.cat); R(x + d * 3, y - 2, 2, 2, P.text); R(x - 1, y - 6, 4, 2, P.poster) }
  else if (k === 'dragon') { const f = Math.sin(t * 10) > 0; R(x - 8, F - 9, 14, 7, P.leaf); R(x + d * 6 - 3, F - 14, 7, 6, P.leaf); R(x + d * 8, F - 12, 2, 2, P.text); R(x - 3, F - (f ? 16 : 13), 6, f ? 6 : 3, P.dragonWing); R(x - d * 10 - 2, F - 7, 6, 3, P.leaf); R(x - 6, F - 3, 3, 3, P.leaf); R(x + 2, F - 3, 3, 3, P.leaf); if (c.fire > 0) { R(x + d * 11, F - 13, 6, 4, P.cat); R(x + d * 16, F - 12, 4, 3, P.poster) } }
  else if (k === 'penguin') { const w = c.dance > 0 ? Math.sin(t * 14) * 2 : 0; R(x - 5 + w, F - 16, 10, 16, P.text); R(x - 3 + w, F - 12, 6, 10, P.frame); R(x + d * 4 - 1 + w, F - 13, 3, 2, P.poster); R(x - 1 + d * 2 + w, F - 14, 1, 1, P.frame); R(x - 4, F - 1, 3, 1, P.poster); R(x + 1, F - 1, 3, 1, P.poster) }
  else if (k === 'bunny') { const hop = Math.abs(Math.sin(t * 5)) * 3; R(x - 6, F - 9 - hop, 12, 8, P.frame); R(x + d * 5 - 3, F - 13 - hop, 6, 6, P.frame); R(x + d * 4 - 2, F - 21 - hop, 2, 8, P.frame); R(x + d * 6 - 1, F - 21 - hop, 2, 8, P.frame); R(x + d * 7, F - 11 - hop, 1, 1, P.text); R(x - d * 7 - 1, F - 8 - hop, 3, 3, P.frame) }
  else if (k === 'frog') { const hop = Math.abs(Math.sin(t * 3)) > 0.9 ? 5 : 0; R(x - 7, F - 7 - hop, 14, 7, P.leaf); R(x - 6, F - 10 - hop, 4, 4, P.leaf); R(x + 2, F - 10 - hop, 4, 4, P.leaf); R(x - 5, F - 9 - hop, 2, 2, P.text); R(x + 3, F - 9 - hop, 2, 2, P.text); R(x - 9, F - 2, 4, 2, P.leaf); R(x + 5, F - 2, 4, 2, P.leaf) }
  else if (k === 'owl') { const y = F - 30 + Math.sin(t * 1.5) * 2; R(x - 6, y, 12, 14, P.wood); R(x - 4, y + 4, 8, 9, P.sheet); R(x - 5, y + 1, 4, 4, P.frame); R(x + 1, y + 1, 4, 4, P.frame); R(x - 4, y + 2, 2, 2, P.text); R(x + 2, y + 2, 2, 2, P.text); R(x - 1, y + 5, 2, 2, P.poster); R(x - 6, y - 2, 2, 3, P.wood); R(x + 4, y - 2, 2, 3, P.wood) }
  else if (k === 'turtle') { R(x - 7, F - 9, 14, 7, P.leaf); R(x - 5, F - 11, 10, 3, P.leaf); R(x - 4, F - 8, 2, 2, P.wood); R(x + 1, F - 9, 2, 2, P.wood); R(x + d * 8 - 2, F - 7, 5, 4, P.skin); R(x + d * 9, F - 6, 1, 1, P.text); R(x - 6, F - 2, 3, 2, P.skin); R(x + 3, F - 2, 3, 2, P.skin) }
  else if (k === 'snail') { R(x - 8, F - 3, 16, 3, P.skin); R(x - 6, F - 12, 10, 9, P.wood); R(x - 4, F - 10, 6, 5, P.woodDark); R(x + d * 7, F - 9, 1, 6, P.skin); R(x + d * 9, F - 10, 1, 7, P.skin); R(x + d * 7, F - 10, 2, 2, P.text) }
  else if (k === 'monkey') { R(x - 6, F - 11, 12, 9, P.wood); R(x + d * 4 - 3, F - 17, 8, 7, P.wood); R(x + d * 5 - 2, F - 15, 5, 4, P.skin); R(x + d * 6, F - 15, 1, 1, P.text); R(x - 5, F - 2, 3, 2, P.wood); R(x + 2, F - 2, 3, 2, P.wood); R(x - d * 9, F - 14 + Math.sin(t * 4) * 2, 2, 8, P.wood); R(x - d * 11, F - 16 + Math.sin(t * 4) * 2, 3, 2, P.wood) }
}

const tune = (beep, notes, gap = 0.12, type = 'square') => notes.forEach((f, i) => setTimeout(() => beep(f, gap * 0.9, type, 0.04), i * gap * 1000))

export const ROOMS = [
  {
    id: 'bedroom', name: 'bedroom', emoji: '🛏️', g: 1, pet: 'cat',
    colors: {},
    box: { label: 'open the toy box', things: ['ball'], say: ['A bouncy ball!', 'Another ball!', 'A ball! (The toy box only has balls.)', 'A ball. Kick it into the TV…'], hat: 'party', hatSay: '🥳 There was a party hat in the toy box! You put it on.' },
    bed: { label: (L) => (L.win ? 'close' : 'open') + ' the window', sleep: true, act: (L, fx) => { L.win = !L.win; fx.beep(300, 0.15, 'triangle', 0.03); if (L.win) { L.bird = { x: 40, y: 44, vx: 45 + Math.random() * 25 }; fx.say('You open the window. A bird flies in! Hi, bird. Bye, bird.') } else fx.say('You close the window.') } },
    desk: { label: 'read the poster', act: (L, fx) => fx.say(pick(['The poster says: THE GAME. "It\'s a game."', 'The poster says: THE GAME 2. Coming soon! (It\'s the same game.)', 'The poster says: Now with a TV! And a cat!', 'The poster has a picture of a kid. The kid is looking at a poster.'])) },
    decor(R, P, L) {
      for (let i = 0; i < 8; i++) R(i * 40 + 20, 0, 2, FLOOR, P.wall2)
      if (L.win) { R(30, 30, 50, 40, P.frame); R(33, 33, 44, 34, P.sky); R(20, 28, 10, 44, P.frame); R(80, 28, 10, 44, P.frame) }
      else { R(30, 30, 50, 40, P.frame); R(33, 33, 44, 34, P.sky); R(54, 30, 2, 40, P.frame); R(30, 49, 50, 2, P.frame) }
      R(120, 34, 34, 46, P.poster); R(124, 40, 26, 4, P.text); R(124, 48, 20, 2, P.text); R(124, 54, 24, 2, P.text)
    },
    furniture(R, P, L) {
      R(14, 140, 78, 20, P.bed); R(14, 136, 78, 8, P.sheet); R(14, 128, 8, 32, P.woodDark); R(18, 132, 16, 6, P.frame)
      R(104, 128, 58, 6, P.wood); R(108, 134, 4, 26, P.woodDark); R(154, 134, 4, 26, P.woodDark)
      R(140, 116, 3, 12, P.text); R(134, 110, 15, 6, L.lamp ? P.lamp : P.woodDark)
      R(176, 112, 42, 4, P.wood)
      R(166, 146, 26, 14, P.box); R(164, 143, 30, 4, P.woodDark); R(175, 150, 8, 3, P.poster)
    },
  },
  {
    id: 'kitchen', name: 'kitchen', emoji: '🍳', g: 1, pet: 'chicken',
    colors: { wall: '#fff0b0', wall2: '#ecd890', floor: '#e8e8e8', floorLine: '#2a2a2a', rug: '#e05050', counter: '#d0d0d8', counterBase: '#4a8ad0', fridge: '#f4f4f8' },
    box: { label: 'open the fridge', y: 128, things: ['apple', 'apple', 'egg', 'egg'], say: ['An apple! Catch!', 'An egg! (Careful…)', 'The fridge light is on. The fridge is also a game.', 'An apple flies out of the fridge!'] },
    bed: { label: 'cook a pancake', hat: 'chef', hatSay: '👨‍🍳 You put on a chef hat. You are a game chef now.', act: (L, fx) => { L.balls.push({ kind: 'pancake', x: 46, y: 132, vx: (Math.random() - 0.3) * 60, vy: -200 }); fx.beep(200, 0.3, 'sawtooth', 0.03, 80); fx.say(pick(['Sizzle… FLIP! A pancake!', 'You flipped a pancake way too high.', 'A game pancake! It tastes like pixels.'])) } },
    desk: { label: 'eat a snack', act: (L, fx) => { tune(fx.beep, [300, 250, 300], 0.08, 'triangle'); fx.say(pick(['🥪 You eat a sandwich. CRUNCH. (Sandwiches aren\'t crunchy.)', '🍪 You eat a cookie. It was a game cookie.', '🥕 You eat a carrot. Now you can see in the dark. (Not really.)', '🍕 Pizza! Your favorite. In every game.', '🧀 You eat some cheese. The chicken looks at you.'])) } },
    decor(R, P, L, t) {
      for (let y = 0; y < FLOOR; y += 12) R(0, y, W, 1, P.wall2)
      for (let x = 0; x < W; x += 12) R(x, 0, 1, FLOOR, P.wall2)
      R(30, 30, 50, 40, P.frame); R(33, 33, 44, 34, P.sky); R(30, 49, 50, 2, P.frame); R(28, 28, 54, 6, P.ball) // a window with a curtain
      R(126, 30, 22, 22, P.frame); R(128, 32, 18, 18, P.sheet); const a = t * 0.5, b = t * 6; R(137 + Math.cos(a) * 6 - 1, 41 + Math.sin(a) * 6 - 1, 2, 2, P.text); R(137 + Math.cos(b) * 8 - 1, 41 + Math.sin(b) * 8 - 1, 1, 1, P.ball); R(136, 40, 2, 2, P.text) // a clock (the hands go round)
      for (let i = 0; i < 4; i++) { R(196 + i * 10, 30, 1, 10, P.text); R(192 + i * 10, 40, 9, 6, P.metal) } // hanging pots
      for (let x = 0; x < W; x += 16) for (let y = FLOOR; y < H; y += 8) if (((x / 16) + (y - FLOOR) / 8) % 2 === 0) R(x, y, 16, 8, P.floorLine)
    },
    furniture(R, P) {
      R(14, 140, 78, 20, P.counterBase); R(12, 136, 82, 5, P.counter); R(22, 135, 14, 2, P.text); R(46, 135, 14, 2, P.text); R(20, 145, 66, 10, P.text); R(22, 147, 62, 6, P.metal) // stove
      R(104, 128, 58, 6, P.sheet); R(104, 128, 58, 2, P.ball); R(110, 134, 4, 26, P.woodDark); R(152, 134, 4, 26, P.woodDark); R(126, 122, 14, 6, P.metal); R(127, 119, 4, 4, P.ball); R(132, 118, 4, 4, P.leaf); R(136, 120, 3, 3, P.poster) // table + fruit
      R(176, 112, 42, 4, P.wood); for (let i = 0; i < 4; i++) R(180 + i * 9, 104, 5, 8, [P.ball, P.leaf, P.poster, P.box][i]) // spice shelf
      R(164, 118, 28, 42, P.fridge); R(164, 134, 28, 1, P.metal); R(187, 122, 2, 8, P.metal); R(187, 138, 2, 12, P.metal) // fridge
    },
  },
  {
    id: 'space', name: 'space station', emoji: '🚀', g: 0.5, pet: 'robodog',
    colors: { wall: '#2a2a48', wall2: '#22223a', floor: '#55556a', floorLine: '#3a3a4a', rug: '#3a6aff', panel: '#3a3a58', earth: '#3a8aff' },
    box: { label: 'open the supply crate', things: ['rock'], say: ['A moon rock! It floats a bit.', 'Another moon rock. (Space is full of them.)', 'MOON ROCK!'] },
    bed: { label: 'put on the space helmet', sleep: true, hat: 'helmet', hatSay: '🧑‍🚀 You put on a space helmet. You can breathe in the game now.', act: (L, fx) => { fx.beep(400, 0.2, 'sine', 0.04, 400); fx.say(L.hatGiven.helmet ? pick(['The sleep pod hums. Bzzzz.', 'You check your space helmet. Still on your head.']) : 'You open the sleep pod… there\'s a helmet inside!') } },
    desk: { label: 'press a button', act: (L, fx) => {
      const a = Math.floor(Math.random() * 3)
      if (a === 0) { L.gOff = 5; fx.say('🔴 You pressed the BIG RED BUTTON. Gravity is OFF!'); fx.beep(600, 0.6, 'sine', 0.05, -400) }
      else if (a === 1) { L.alarm = 3; fx.say('🚨 ALERT! ALERT! (Everything is fine.)'); tune(fx.beep, [880, 660, 880, 660, 880, 660], 0.2, 'sawtooth') }
      else { L.rocket = { x: 20 }; fx.say('🚀 You launched a rocket! Look out the window!'); fx.beep(120, 1.2, 'sawtooth', 0.04, 600) }
    } },
    decor(R, P, L, t) {
      for (let i = 0; i < 6; i++) { R(i * 56 + 4, 6, 50, FLOOR - 12, P.panel); R(i * 56 + 8, 10, 4, 4, P.metal) }
      R(26, 26, 58, 48, P.metal); R(30, 30, 50, 40, P.text) // the window into space
      for (let i = 0; i < 14; i++) { const sx = 32 + (i * 37 + Math.floor(t * 4) * 0) % 46, sy = 32 + (i * 23) % 36; if (Math.sin(t * 3 + i) > -0.5) R(sx, sy, 1, 1, P.frame) }
      R(60, 50, 14, 14, P.earth); R(63, 53, 5, 4, P.leaf); R(68, 58, 4, 3, P.leaf)
      if (L.rocket) { const x = L.rocket.x; if (x > 26 && x < 80) { R(x, 44 - (x - 30) * 0.3, 8, 4, P.frame); R(x - 4, 45 - (x - 30) * 0.3, 4, 2, P.cat) } }
      R(120, 30, 40, 26, P.panel); for (let i = 0; i < 8; i++) R(124 + (i % 4) * 9, 34 + Math.floor(i / 4) * 10, 5, 5, Math.sin(t * 4 + i * 1.7) > 0 ? P.leaf : P.ball) // blinky lights
      if (L.alarm > 0 && Math.sin(t * 16) > 0) R(0, 0, W, 4, P.ball)
    },
    furniture(R, P, L, t) {
      R(14, 138, 78, 22, P.metal); R(18, 130, 70, 10, P.sky); R(14, 138, 78, 2, P.frame) // sleep pod
      R(104, 128, 58, 6, P.metal); R(106, 134, 54, 26, P.panel); for (let i = 0; i < 5; i++) R(110 + i * 10, 122 + 2, 6, 3, [P.ball, P.leaf, P.poster, P.box, P.ball][i]); R(128, 112, 18, 12, P.text); R(130, 114, 14, 8, Math.sin(t * 2) > 0 ? P.leaf : P.earth) // control panel
      R(176, 112, 42, 4, P.metal)
      R(166, 144, 26, 16, P.wood); R(166, 144, 26, 2, P.woodDark); R(166, 151, 26, 1, P.woodDark); R(176, 148, 6, 6, P.text) // supply crate
    },
  },
  {
    id: 'underwater', name: 'underwater room', emoji: '🐠', g: 0.6, slow: 0.75, pet: 'fish',
    colors: { wall: '#1a7a9a', wall2: '#14688a', floor: '#e0c890', floorLine: '#c8b070', rug: '#e07a9a', shell: '#ff9ac8', coral: '#ff6a5a', bubble: '#bff4ff' },
    box: { label: 'open the treasure chest', things: ['coin'], say: ['A gold coin! (It is worth zero points.)', 'TREASURE!', 'Another gold coin! You are rich! (In the game.)'] },
    bed: { label: 'open the giant clam', sleep: true, act: (L, fx) => { L.points++; fx.beep(1200, 0.3, 'sine', 0.05, 400); fx.say(pick(['A pearl! +1 point. (Points still don\'t do anything.)', 'The clam had a pearl in it! Shiny!', 'The clam says hello. (Clams can\'t talk.)'])) } },
    desk: { label: 'put on the snorkel', hat: 'snorkel', hatSay: '🤿 You put on a snorkel. Very sensible. You are underwater.', act: (L, fx) => { L.bubbleBurst = 1.5; fx.beep(500, 0.4, 'sine', 0.04, 600) } },
    decor(R, P, L, t) {
      for (let i = 0; i < 22; i++) { const x = (i * 53) % W, y = (FLOOR - ((t * (10 + (i % 5) * 4) + i * 41) % FLOOR)); R(x + Math.sin(t * 2 + i) * 2, y, 2, 2, P.bubble) } // bubbles
      if (L.bubbleBurst > 0) for (let i = 0; i < 20; i++) R(L.p.x - 10 + (i * 7) % 20, L.p.y - 30 - ((1.5 - L.bubbleBurst) * 60 + i * 5) % 40, 3, 3, P.bubble)
      for (let i = 0; i < 6; i++) { const x = 10 + i * 56; for (let j = 0; j < 6; j++) R(x + Math.sin(t * 1.5 + j * 0.6 + i) * (j * 0.8), FLOOR - 6 - j * 6, 3, 6, P.leaf) } // seaweed
      R(30, 30, 50, 40, P.metal); R(33, 33, 44, 34, P.wall2); R(44 + Math.sin(t * 0.5) * 12, 46, 8, 4, P.poster) // a porthole with a fish going by
      R(120, 34, 34, 30, P.wood); R(124, 38, 26, 22, P.sand || P.floor); R(130, 44, 14, 2, P.text); R(133, 48, 8, 8, P.ball) // a treasure map
    },
    furniture(R, P, L) {
      R(14, 140, 78, 20, P.shell); for (let i = 0; i < 6; i++) R(18 + i * 12, 140, 2, 20, P.coral); R(14, 128, 78, 6, P.shell); R(48, 134, 8, 6, P.frame) // giant clam
      R(104, 128, 58, 6, P.coral); for (let i = 0; i < 5; i++) R(108 + i * 11, 134, 4, 26 - (i % 2) * 6, P.coral) // coral table
      R(176, 112, 42, 4, P.coral)
      R(166, 146, 26, 14, P.wood); R(164, 140, 30, 6, P.woodDark); R(176, 148, 6, 4, P.star); R(167, 143, 3, 3, P.star) // treasure chest
    },
  },
  {
    id: 'castle', name: 'castle', emoji: '🏰', g: 1, pet: 'dragon',
    colors: { wall: '#8a8a96', wall2: '#74747e', floor: '#5a4a3a', floorLine: '#4a3a2a', rug: '#b0203a', canopy: '#b0203a', flame: '#ff8a1a', dragonWing: '#2a9a3a' },
    box: { label: 'look in the barrel', things: ['cannonball'], say: ['A rubber cannonball! Boing!', 'The barrel is full of rubber cannonballs. Safety first.', 'FIRE! (It\'s rubber.)'] },
    bed: { label: 'ring the royal bell', sleep: true, act: (L, fx) => { tune(fx.beep, [784, 659, 784, 659], 0.3, 'sine'); L.knight = { x: -10 }; fx.say(pick(['DING DONG! A tiny knight runs past!', 'DING DONG! "You called, your majesty?"', 'DING DONG! The knight is late. As usual.'])) } },
    desk: { label: 'sit on the throne', hat: 'crown', hatSay: '👑 You found a crown on the throne! You are the ruler of the game!', act: (L, fx) => { tune(fx.beep, [523, 523, 523, 659, 784], 0.13, 'square'); fx.say(pick(['🎺 Ta-da-da-DAAA! You sit on the throne.', '🎺 All hail the ruler of the game!', '🎺 The throne is very comfy. Royal comfy.'])) } },
    decor(R, P, L, t) {
      for (let y = 0; y < FLOOR; y += 10) for (let x = ((y / 10) % 2) * 12; x < W; x += 24) R(x, y, 1, 10, P.wall2)
      for (let y = 0; y < FLOOR; y += 10) R(0, y, W, 1, P.wall2)
      for (const x of [24, 98, 226]) { R(x, 50, 4, 14, P.woodDark); const f = Math.sin(t * 20 + x) * 1.5; R(x - 1 + f * 0.3, 42, 6, 8, P.flame); R(x + f * 0.3, 38, 4, 5, P.poster) } // torches
      R(40, 20, 34, 50, P.canopy); R(46, 30, 22, 22, P.star); R(52, 36, 10, 10, P.canopy); R(40, 70, 6, 6, P.canopy); R(68, 70, 6, 6, P.canopy) // banner
      R(126, 26, 22, 34, P.text); R(128, 28, 18, 30, P.sky); R(136, 26, 2, 34, P.text) // a tall window
      if (L.knight) { const x = L.knight.x, s = Math.sin(t * 20) > 0 ? 1 : 0; R(x - 3, FLOOR - 14, 7, 8, P.metal); R(x - 2, FLOOR - 19, 5, 5, P.metal); R(x + 1, FLOOR - 17, 2, 1, P.text); R(x - 3 + s, FLOOR - 6, 2, 6, P.text); R(x + 1 - s, FLOOR - 6, 2, 6, P.text); R(x + 4, FLOOR - 22, 1, 14, P.woodDark); R(x - 1, FLOOR - 21, 2, 2, P.ball) }
    },
    furniture(R, P) {
      R(14, 140, 78, 20, P.canopy); R(14, 136, 78, 8, P.sheet); R(14, 100, 4, 60, P.woodDark); R(88, 100, 4, 60, P.woodDark); R(14, 98, 78, 6, P.canopy); R(18, 132, 16, 6, P.frame) // royal bed
      R(104, 128, 58, 6, P.star); R(106, 134, 54, 26, P.canopy); R(104, 92, 10, 36, P.star); R(152, 92, 10, 36, P.star); R(114, 96, 38, 4, P.star); R(130, 94, 6, 3, P.ball) // a big throne
      R(176, 112, 42, 4, P.wall2)
      R(168, 140, 22, 20, P.wood); R(166, 144, 26, 2, P.metal); R(166, 154, 26, 2, P.metal) // barrel
    },
  },
  {
    id: 'disco', name: 'disco', emoji: '🪩', g: 1, pet: 'penguin', bouncy: true,
    colors: { wall: '#2a1040', wall2: '#3a1858', floor: '#1a1a2a', floorLine: '#ff4ab8', rug: '#ff4ab8', couch: '#ff6ac8', tile1: '#ff4ab8', tile2: '#3ad8ff', tile3: '#ffe14a', tile4: '#7aff5a' },
    box: { label: 'open the balloon box', things: ['balloon'], say: ['A balloon! It floats away…', 'Balloon!', 'Party balloon! Bop it into the TV!'] },
    bed: { label: 'do a disco spin', act: (L, fx) => { L.p.dance = 2.5; L.p.face *= -1; tune(fx.beep, [523, 784, 1047], 0.1, 'square'); fx.say(pick(['You spin! Disco!', 'Woooo! Spin!', 'You do a spin on the bouncy couch.'])) } },
    desk: { label: (L) => (L.music ? 'stop the music' : 'turn on the music'), hat: 'shades', hatSay: '😎 The DJ left their disco shades. You put them on. Cool.', act: (L, fx) => { L.music = !L.music; L.beat = 0; fx.say(L.music ? '🎵 The music is ON! Everybody dance!' : 'The music stops. Everyone freezes. Awkward.') } },
    decor(R, P, L, t) {
      const on = L.music
      R(156, 0, 1, 18, P.metal); const r = 9; R(156 - r, 18, r * 2, r * 2, P.metal); for (let i = 0; i < 6; i++) R(156 - r + ((i * 5 + Math.floor(t * 6)) % 16), 20 + (i * 5) % 14, 2, 2, P.frame) // disco ball
      if (on) for (let i = 0; i < 12; i++) { const a = t * 0.8 + i * 0.52; R(156 + Math.cos(a) * (60 + i * 10), 80 + Math.sin(a * 1.3) * 50, 3, 3, [P.tile1, P.tile2, P.tile3, P.tile4][i % 4]) } // light spots
      for (let i = 0; i < 5; i++) R(20 + i * 62, 0, 30, 6, [P.tile1, P.tile2, P.tile3, P.tile4, P.tile1][(i + (on ? Math.floor(t * 4) : 0)) % 5]) // ceiling lights
      R(36, 40, 40, 22, P.text); R(38, 42, 36, 18, P.wall2); R(42, 46, 28, 3, on ? P.tile3 : P.wall); R(42, 52, 20, 3, on ? P.tile2 : P.wall) // a "DISCO" sign
      for (let x = 0; x < W; x += 20) for (let y = FLOOR; y < H; y += 10) { const k = (x / 20 + (y - FLOOR) / 10 + (on ? Math.floor(t * 4) : 0)) % 4; R(x + 1, y + 1, 18, 8, on ? [P.tile1, P.tile2, P.tile3, P.tile4][k] : P.floor) }
    },
    furniture(R, P, L, t) {
      R(14, 140, 78, 20, P.couch); R(14, 128, 10, 32, P.couch); R(82, 128, 10, 32, P.couch); R(20, 138, 66, 3, P.frame) // bouncy couch
      R(104, 128, 58, 6, P.text); R(106, 134, 54, 26, P.wall2); R(112, 124, 14, 4, P.text); R(136, 124, 14, 4, P.text); const s = L.music ? t * 8 : 0; R(117 + Math.cos(s) * 3, 125, 2, 2, P.tile1); R(141 + Math.cos(s) * 3, 125, 2, 2, P.tile2); for (let i = 0; i < 6; i++) R(110 + i * 8, 140, 4, L.music ? 4 + Math.abs(Math.sin(t * 9 + i)) * 12 : 2, P.tile4) // DJ booth
      R(176, 112, 42, 4, P.tile2)
      R(166, 146, 26, 14, P.tile1); R(164, 143, 30, 4, P.text); for (let i = 0; i < 3; i++) R(169 + i * 8, 136 + Math.sin(t * 3 + i) * 2, 6, 7, [P.ball, P.box, P.poster][i]) // balloon box
    },
  },
  {
    id: 'jungle', name: 'jungle treehouse', emoji: '🌴', g: 1, pet: 'monkey',
    colors: { wall: '#b07a4a', wall2: '#946038', floor: '#7a5030', floorLine: '#5a3a20', rug: '#3a9a3a', banana: '#ffe14a', parrot: '#ff3a3a' },
    box: { label: 'grab a coconut', things: ['coconut'], say: ['A coconut! BONK.', 'Coconut! (Don\'t drop it on your head.)', 'The monkey wants that coconut.'] },
    bed: { label: 'swing in the hammock', sleep: true, hat: 'leaf', hatSay: '🍃 A leaf falls on your head. It\'s a hat now.', act: (L, fx) => { L.swing = 2; fx.say('Wheee! Swing, swing.'); fx.beep(300, 0.5, 'sine', 0.03, 200) } },
    desk: { label: 'eat a banana', act: (L, fx) => { tune(fx.beep, [400, 500], 0.1, 'triangle'); fx.say(pick(['🍌 You eat a banana. The monkey looks jealous.', '🍌 Banana! You give half to the monkey.', '🍌 You slip on the banana peel. Just kidding.'])); L.cat.dance = 1.5 } },
    decor(R, P, L, t) {
      for (let y = 0; y < FLOOR; y += 14) R(0, y, W, 2, P.wall2) // planks
      R(26, 26, 58, 48, P.woodDark); R(30, 30, 50, 40, P.sky); for (let i = 0; i < 6; i++) R(30 + i * 9, 58 - (i % 3) * 6, 10, 16, P.leaf) // window with jungle
      for (const x of [100, 160, 230, 300]) for (let j = 0; j < 7; j++) R(x + Math.sin(t * 1.2 + x + j * 0.5) * j * 0.6, j * 8, 2, 8, P.leaf) // vines
      for (let i = 0; i < 12; i++) R((i * 29) % W, 0, 16, 6 + (i % 3) * 3, P.leaf) // leaves on the roof
      R(126, 36, 22, 26, P.banana); R(130, 40, 14, 18, P.wood); R(134, 44, 6, 2, P.text) // a mask on the wall
    },
    furniture(R, P, L, t) {
      const sw = L.swing > 0 ? Math.sin(t * 6) * 3 : 0
      R(14, 104, 4, 56, P.woodDark); R(88, 104, 4, 56, P.woodDark); R(18, 106, 1, 30 + sw, P.text); R(87, 106, 1, 30 - sw, P.text); R(18 + sw, 136, 70, 4, P.rug); R(22 + sw, 140, 62, 3, P.rug) // hammock
      R(104, 128, 58, 6, P.wood); R(108, 134, 46, 26, P.woodDark); for (let i = 0; i < 4; i++) R(112 + i * 10, 120, 8, 8, P.banana) // banana crate
      R(176, 112, 42, 4, P.woodDark); R(212, 104, 10, 8, P.leaf)
      for (let i = 0; i < 4; i++) R(168 + (i % 2) * 12 + (i > 1 ? 6 : 0), 152 - (i > 1 ? 8 : 0), 10, 8, P.wood) // coconut pile
    },
  },
]

// ── brand-new rooms, forever: a kind of place + a twist ──
// Each theme says what the place looks like and what you can do there; each
// twist changes the colours, the weather or how things move. Every game after
// the hand-made ones gets its own combination, so the rooms just keep coming.
const THEMES = [
  { key: 'library', name: 'library', emoji: '📚', pet: 'owl', things: ['book'], c: { wall: '#d8c8a8', wall2: '#c0ac88', floor: '#7a5030', floorLine: '#5a3820', rug: '#8a2a3a', acc1: '#8a2a3a', acc2: '#2a5a8a', acc3: '#3a7a3a' }, pattern: 'shelves', win: 'window', bedShape: 'couch', box: ['open the book cart', ['A book! Throw it gently.', 'A book about a game!', 'Another book. Books are heavy. Throw anyway.']], bed: ['curl up in the reading nook', true, ['You read a book about a kid who plays a game.', 'Shhh. Libraries are quiet.', 'This book is SO good.']], desk: ['stamp a library card', 'points', ['STAMP! +1 point.', 'Ka-CHUNK. Your card is stamped.']] },
  { key: 'bakery', name: 'bakery', emoji: '🧁', pet: 'bunny', things: ['cupcake', 'cupcake'], c: { wall: '#ffe0e8', wall2: '#f8c8d4', floor: '#e8d8c8', floorLine: '#c8a890', rug: '#ff8ab0', acc1: '#ff8ab0', acc2: '#ff6aa0', acc3: '#8ad8ff' }, pattern: 'stripes', win: 'window', bedShape: 'pile', box: ['open the cupcake box', ['A cupcake! With sprinkles!', 'Cupcake catapult!', 'Another cupcake. Don\'t eat it, throw it!']], bed: ['nap on the flour sacks', true, ['Poof! A cloud of flour.', 'The flour sacks are squishy.']], desk: ['decorate a cake', 'confetti', ['Sprinkles EVERYWHERE!', 'You made the most beautiful cake.', 'Oops. Too many sprinkles.']] },
  { key: 'pirate', name: 'pirate ship cabin', emoji: '🏴‍☠️', pet: 'monkey', things: ['coin', 'cannonball'], c: { wall: '#8a6038', wall2: '#74502c', floor: '#5a3a20', floorLine: '#4a2e18', rug: '#b0203a', acc1: '#b0203a', acc2: '#1a1a1a', acc3: '#ffd21a' }, pattern: 'planks', win: 'porthole', bedShape: 'hammock', box: ['open the treasure chest', ['Pirate gold! Arr!', 'A rubber cannonball, matey!', 'Yo ho ho and a bottle of… a coin.']], bed: ['swing in the hammock', true, ['The ship rocks back and forth…', 'Arrr, a pirate nap.']], desk: ['look at the treasure map', 'points', ['X marks the spot! +1 point.', 'The map says: THE TREASURE IS THE GAME.']] },
  { key: 'igloo', name: 'igloo', emoji: '🧊', pet: 'penguin', things: ['snowball', 'snowball'], c: { wall: '#e0f4ff', wall2: '#c8e8f8', floor: '#f4fbff', floorLine: '#c8e0f0', rug: '#3a8aff', acc1: '#3a8aff', acc2: '#8ad8ff', acc3: '#ff6a5a' }, pattern: 'bricks', win: 'none', bedShape: 'pile', box: ['make a snowball', ['A snowball! Cold!', 'Snowball fight!', 'You made the roundest snowball ever.']], bed: ['snuggle in the furs', true, ['So cozy. So cold outside.', 'Brrr… warm now.']], desk: ['go ice fishing', 'points', ['You caught a fish! +1 point.', 'You caught… a boot.', 'Nothing bites. The penguin looks disappointed.']] },
  { key: 'wizard', name: 'wizard tower', emoji: '🧙', pet: 'owl', things: ['potion', 'gem'], c: { wall: '#3a2a6a', wall2: '#2e2058', floor: '#4a3a5a', floorLine: '#3a2a4a', rug: '#ffd21a', acc1: '#b84aff', acc2: '#3ad8ff', acc3: '#ffd21a' }, pattern: 'stars', win: 'window', bedShape: 'bed', box: ['open the potion cupboard', ['A bubbly potion! (Do NOT drink it.)', 'A shiny gem!', 'Potion! It fizzes.']], bed: ['read the spell book', false, ['You cast a spell. Gravity gets weird!']], desk: ['stir the cauldron', 'gravity', ['BLOOP. The cauldron makes gravity go away!', 'You stir the cauldron. Floaty!']], bedFx: 'gravity' },
  { key: 'dino', name: 'dinosaur museum', emoji: '🦕', pet: 'turtle', things: ['bone'], c: { wall: '#e8dcc0', wall2: '#d4c8a8', floor: '#9a8a6a', floorLine: '#7a6a4a', rug: '#3a7a3a', acc1: '#3a7a3a', acc2: '#c86a3a', acc3: '#f4f0e0' }, pattern: 'tiles', win: 'painting', bedShape: 'bench', box: ['dig in the fossil pit', ['A dinosaur bone! (A tiny one.)', 'You found a fossil!', 'Another bone. This dinosaur had a LOT of bones.']], bed: ['sit on the bench', true, ['You rest your feet. Museums are long.', 'You stare at a dinosaur. It stares back. (It is bones.)']], desk: ['press the ROAR button', 'roar', ['RAAAAWR! The dinosaur speaker roars!', 'ROAR! Everyone jumps.']] },
  { key: 'candy', name: 'candy land', emoji: '🍭', pet: 'bunny', things: ['cupcake', 'balloon'], c: { wall: '#ffd0f0', wall2: '#ffb8e8', floor: '#a8f0d8', floorLine: '#78d8b8', rug: '#ff6ab8', acc1: '#ff4ab8', acc2: '#7aff5a', acc3: '#ffe14a' }, pattern: 'dots', win: 'painting', bedShape: 'couch', box: ['open the candy jar', ['A cupcake!', 'A balloon made of bubble gum!', 'Sweet!']], bed: ['bounce on the marshmallow couch', false, ['SQUISH! Marshmallow bounce!']], desk: ['lick the giant lollipop', 'dance', ['Sugar rush! You can\'t stop dancing!', 'Mmm. Strawberry. DANCE!']], bouncy: true },
  { key: 'robot', name: 'robot factory', emoji: '🤖', pet: 'robodog', things: ['rock', 'gem'], c: { wall: '#5a6a7a', wall2: '#4a5a6a', floor: '#3a3a44', floorLine: '#ffd21a', rug: '#ffd21a', acc1: '#ff8a1a', acc2: '#3ad8ff', acc3: '#ffd21a' }, pattern: 'tiles', win: 'porthole', bedShape: 'bench', box: ['open the parts bin', ['A robot part! (It\'s a rock.)', 'A shiny gem battery!', 'BEEP. Part dispensed.']], bed: ['charge up on the charger', true, ['Bzzzzz. Charging… 100%!', 'You are a fully charged kid.']], desk: ['pull the big lever', 'parade', ['KA-CHUNK! A tiny robot marches past!', 'The conveyor belt starts! A robot rolls by.']] },
  { key: 'greenhouse', name: 'greenhouse', emoji: '🌻', pet: 'snail', things: ['apple', 'apple'], c: { wall: '#c8f0d0', wall2: '#a8e0b8', floor: '#7a5a3a', floorLine: '#5a3a20', rug: '#3a9a3a', acc1: '#ffd21a', acc2: '#ff6a5a', acc3: '#3ac84a' }, pattern: 'leaves', win: 'window', bedShape: 'bench', box: ['pick from the apple tree', ['An apple! Catch!', 'A juicy apple!', 'The tree gives you an apple. Thanks, tree.']], bed: ['lie in the flower bed', true, ['It smells like flowers.', 'A bee says hello. Buzz.']], desk: ['water the plants', 'points', ['The plants grow a tiny bit! +1 point.', 'Splish splash. The sunflower smiles.']] },
  { key: 'arcade', name: 'arcade', emoji: '🕹️', pet: 'robodog', things: ['coin', 'ball'], c: { wall: '#1a1030', wall2: '#2a1848', floor: '#20202a', floorLine: '#3ad8ff', rug: '#ff4ab8', acc1: '#ff4ab8', acc2: '#3ad8ff', acc3: '#7aff5a' }, pattern: 'stars', win: 'painting', bedShape: 'couch', box: ['open the prize counter', ['A token!', 'You won a bouncy ball!', 'PRIZE!']], bed: ['play the claw machine', false, ['The claw grabs… nothing. Classic.']], desk: ['play an arcade game', 'music', ['🎵 BLIP BLOOP. The arcade music is ON!', 'GAME OVER. (It\'s a game in a game in a game.)']], bedFx: 'points' },
  { key: 'farm', name: 'farm barn', emoji: '🐄', pet: 'chicken', things: ['egg', 'apple'], c: { wall: '#c83a2a', wall2: '#a82e20', floor: '#c8a050', floorLine: '#a8803a', rug: '#e8c860', acc1: '#e8c860', acc2: '#f4f4f4', acc3: '#3a3a3a' }, pattern: 'planks', win: 'window', bedShape: 'pile', box: ['check the nest', ['An egg! (Careful!)', 'An apple from the orchard!', 'The chicken laid an egg just for you.']], bed: ['jump in the hay', true, ['You have hay in your hair now.', 'Cozy hay nap.']], desk: ['milk the cow', 'points', ['MOO. +1 point.', 'The cow says thank you. In cow.']] },
  { key: 'moon', name: 'moon base', emoji: '🌙', pet: 'robodog', things: ['rock'], c: { wall: '#404058', wall2: '#34344a', floor: '#a0a0a8', floorLine: '#88888e', rug: '#3a6aff', acc1: '#3a6aff', acc2: '#ffd21a', acc3: '#f4f4f4' }, pattern: 'tiles', win: 'porthole', bedShape: 'bed', box: ['open the moon rock box', ['A moon rock!', 'MOON ROCK. Bouncy in low gravity.']], bed: ['get in the sleep pod', true, ['The sleep pod hums.', 'Goodnight, moon. (You are ON the moon.)']], desk: ['flip the gravity switch', 'gravity', ['Gravity OFF! Wheee!', 'You flipped the switch. Floating!']], g: 0.55 },
  { key: 'circus', name: 'circus tent', emoji: '🎪', pet: 'monkey', things: ['balloon', 'ball'], c: { wall: '#f4f0e8', wall2: '#e83a3a', floor: '#c8a050', floorLine: '#a8803a', rug: '#3a6aff', acc1: '#e83a3a', acc2: '#ffd21a', acc3: '#3a6aff' }, pattern: 'stripes', win: 'none', bedShape: 'couch', box: ['open the clown car', ['A balloon!', 'A juggling ball!', 'How many things fit in a clown car? ALL of them.']], bed: ['bounce on the trampoline', false, ['BOING BOING BOING!']], desk: ['take a bow', 'dance', ['The crowd goes wild! You dance!', 'Ta-daaa!']], bouncy: true },
  { key: 'beach', name: 'beach hut', emoji: '🏖️', pet: 'turtle', things: ['coconut', 'ball'], c: { wall: '#ffe8b0', wall2: '#f8d890', floor: '#f0d890', floorLine: '#d8c070', rug: '#3ad8d8', acc1: '#ff6a5a', acc2: '#3ad8d8', acc3: '#ffd21a' }, pattern: 'stripes', win: 'window', bedShape: 'hammock', box: ['open the beach bag', ['A beach ball!', 'A coconut! BONK.', 'Sand. Lots of sand. And a ball.']], bed: ['nap in the hammock', true, ['Waves go swoosh. Swoosh.', 'Sunny nap.']], desk: ['build a sandcastle', 'points', ['A perfect sandcastle! +1 point.', 'The tide washes it away. Oh well.']] },
  { key: 'haunted', name: 'haunted attic', emoji: '👻', pet: 'cat', things: ['ball', 'yarn'], c: { wall: '#4a3a4a', wall2: '#3a2a3a', floor: '#3a2a20', floorLine: '#2a1a10', rug: '#6a3a8a', acc1: '#6a3a8a', acc2: '#c8c8c8', acc3: '#ff8a1a' }, pattern: 'planks', win: 'window', bedShape: 'bed', box: ['open the old trunk', ['Boo! It\'s… a ball of yarn.', 'An old ball. Spooky.', 'The trunk creaks. Creeeak.']], bed: ['hide under the old sheet', true, ['You are a ghost now. Boo.', 'Under the sheet it is very dark.']], desk: ['say BOO', 'lights', ['BOO! The lights go out!', 'BOO! (The cat is not scared.)']] },
  { key: 'toy', name: 'toy store', emoji: '🧸', pet: 'bunny', things: ['present', 'ball', 'balloon'], c: { wall: '#fff4c0', wall2: '#ffe890', floor: '#c88a5a', floorLine: '#a86a3a', rug: '#3a8aff', acc1: '#3a8aff', acc2: '#ff5a3a', acc3: '#3ac84a' }, pattern: 'shelves', win: 'window', bedShape: 'pile', box: ['open a present', ['A present inside a present!', 'A bouncy ball!', 'A balloon! Pop!']], bed: ['flop on the giant teddy bears', true, ['The teddy bears are SO soft.', 'Bear hug!']], desk: ['wind up a toy robot', 'parade', ['Click click click… the toy robot marches!', 'A toy soldier marches past!']] },
  { key: 'volcano', name: 'volcano lab', emoji: '🌋', pet: 'dragon', things: ['rock', 'potion'], c: { wall: '#4a2a20', wall2: '#3a2018', floor: '#2a1a14', floorLine: '#ff6a1a', rug: '#ff6a1a', acc1: '#ff6a1a', acc2: '#ffd21a', acc3: '#c8c8d0' }, pattern: 'bricks', win: 'porthole', bedShape: 'bench', box: ['open the lava rock crate', ['A (cool) lava rock!', 'A bubbly potion!', 'It\'s warm in here.']], bed: ['rest on the warm rock', true, ['Nice and toasty.', 'The volcano rumbles a lullaby.']], desk: ['do an experiment', 'confetti', ['FIZZ! BANG! Science!', 'The experiment explodes into sparkles!']] },
  { key: 'pizza', name: 'pizza place', emoji: '🍕', pet: 'cat', things: ['pizza', 'pizza'], c: { wall: '#f4e8d0', wall2: '#e83a3a', floor: '#2a2a2a', floorLine: '#f4f4f4', rug: '#3a9a3a', acc1: '#e83a3a', acc2: '#3a9a3a', acc3: '#ffd21a' }, pattern: 'tiles', win: 'window', bedShape: 'couch', box: ['grab a slice', ['PIZZA! Throw it! (Don\'t really.)', 'A slice with extra cheese!', 'Pizza frisbee!']], bed: ['sit in the booth', true, ['You wait for your pizza.', 'Mmm. It smells like pizza.']], desk: ['toss the pizza dough', 'points', ['WHOOSH! Perfect toss! +1 point.', 'The dough lands on your head.']] },
  { key: 'music', name: 'music room', emoji: '🎸', pet: 'penguin', things: ['ball', 'balloon'], c: { wall: '#2a3a5a', wall2: '#22304a', floor: '#8a5a3a', floorLine: '#6a4028', rug: '#ffd21a', acc1: '#ffd21a', acc2: '#ff4ab8', acc3: '#3ad8ff' }, pattern: 'waves', win: 'painting', bedShape: 'couch', box: ['open the instrument case', ['A drum… ball? Sure.', 'A balloon (for the big finish).']], bed: ['play the drums', false, ['BA-DUM TSS!']], desk: ['turn on the record player', 'music', ['🎵 Music ON! Everybody dance!', 'The music stops. Freeze!']], bedFx: 'dance' },
  { key: 'train', name: 'train car', emoji: '🚂', pet: 'chicken', things: ['apple', 'present'], c: { wall: '#3a5a3a', wall2: '#2e4a2e', floor: '#5a3a2a', floorLine: '#3a2418', rug: '#b0203a', acc1: '#b0203a', acc2: '#ffd21a', acc3: '#3a3a3a' }, pattern: 'planks', win: 'window', bedShape: 'bed', box: ['open the luggage', ['A present for someone!', 'An apple snack!', 'Somebody packed a ball.']], bed: ['sleep in the bunk', true, ['Clickety-clack, clickety-clack…', 'The train rocks you to sleep.']], desk: ['pull the whistle', 'roar', ['CHOO CHOOOO!', 'TOOT TOOT!']] },
  { key: 'treehouse', name: 'cloud castle', emoji: '☁️', pet: 'owl', things: ['balloon', 'gem'], c: { wall: '#e8f0ff', wall2: '#d0e0ff', floor: '#f4f8ff', floorLine: '#c8d8f0', rug: '#ffd21a', acc1: '#ffd21a', acc2: '#ff9ac8', acc3: '#8ad8ff' }, pattern: 'dots', win: 'window', bedShape: 'pile', box: ['open the cloud chest', ['A balloon floats out!', 'A shiny gem!']], bed: ['flop on a cloud', true, ['Floof.', 'The cloud is like a pillow.']], desk: ['wave a magic wand', 'gravity', ['✨ Sparkle! Everything floats!', 'Poof! Floaty time.']], g: 0.6 },
  { key: 'art', name: 'art studio', emoji: '🎨', pet: 'cat', things: ['yarn', 'ball'], c: { wall: '#f8f8f8', wall2: '#e8e8e8', floor: '#c8a878', floorLine: '#a8885a', rug: '#ff6a5a', acc1: '#ff6a5a', acc2: '#3a8aff', acc3: '#ffd21a' }, pattern: 'dots', win: 'painting', bedShape: 'couch', box: ['open the art box', ['A ball of yarn!', 'A ball made of paint. (It\'s a ball.)']], bed: ['sit on the paint couch', true, ['Oops, wet paint.', 'You dream in colors.']], desk: ['paint a picture', 'confetti', ['SPLAT! Paint everywhere!', 'It\'s a picture of… a game.']] },
  { key: 'bowling', name: 'bowling alley', emoji: '🎳', pet: 'penguin', things: ['ball', 'ball'], c: { wall: '#3a2a5a', wall2: '#2e2048', floor: '#c8a070', floorLine: '#a8804a', rug: '#ff4ab8', acc1: '#ff4ab8', acc2: '#f4f4f4', acc3: '#3ad8ff' }, pattern: 'stars', win: 'none', bedShape: 'couch', box: ['grab a bowling ball', ['A bowling ball! (A light one.)', 'STRIKE! (Maybe.)']], bed: ['put on bowling shoes', false, ['The shoes are too big. Clomp clomp.']], desk: ['roll for a strike', 'points', ['STRIKE! +1 point!', 'Gutter ball. The penguin laughs.']], bedFx: 'dance' },
  { key: 'submarine', name: 'submarine', emoji: '🛥️', pet: 'fish', things: ['coin', 'rock'], c: { wall: '#5a6a5a', wall2: '#4a5a4a', floor: '#3a4a3a', floorLine: '#2a3a2a', rug: '#ffd21a', acc1: '#ffd21a', acc2: '#3ad8ff', acc3: '#ff6a5a' }, pattern: 'tiles', win: 'porthole', bedShape: 'bed', box: ['open the supply locker', ['Sunken treasure!', 'A rock from the sea floor.']], bed: ['sleep in the bunk', true, ['Ping… ping… the sonar is a lullaby.', 'Deep sea dreams.']], desk: ['look through the periscope', 'points', ['You see a whale! +1 point.', 'You see… another submarine. They wave.']], slow: 0.85 },
]
const TWISTS = [
  { adj: '' }, { adj: 'sparkly', weather: 'sparkles' }, { adj: 'snowy', weather: 'snow', tint: '#e8f4ff' }, { adj: 'floaty', g: 0.5 },
  { adj: 'bouncy', bouncy: true }, { adj: 'rainy', weather: 'rain', tint: '#7a8aa8' }, { adj: 'spooky', tint: '#2a1a3a' }, { adj: 'golden', tint: '#ffd21a' },
  { adj: 'tiny', g: 1.25 }, { adj: 'rainbow', weather: 'rainbow' }, { adj: 'sleepy', dark: true }, { adj: 'purple', tint: '#9a4aff' },
  { adj: 'leafy', weather: 'leaves', tint: '#3ac84a' }, { adj: 'noisy', music: true }, { adj: 'slippery', slow: 1.3 }, { adj: 'starry', weather: 'stars', tint: '#1a1a4a' },
]
const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('') }
// a little seeded random, so game #42 is always the same room
const seeded = (n) => { let s = (n * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
const FX = {
  points: (L) => { L.points++ },
  confetti: (L) => { for (let i = 0; i < 5; i++) L.balls.push({ kind: L.room.box.things[i % L.room.box.things.length], x: 60 + Math.random() * 200, y: 20, vx: (Math.random() - 0.5) * 60, vy: 0 }) },
  gravity: (L) => { L.gOff = 5 },
  dance: (L) => { L.p.dance = 2.5; L.cat.dance = 2.5 },
  music: (L) => { L.music = !L.music; L.beat = 0 },
  lights: (L) => { L.lamp = !L.lamp },
  parade: (L) => { L.knight = { x: -10 } },
  roar: (L) => { L.alarm = 1.5; L.cat.dance = 1.5 },
}
const makeAct = (label, fx, lines, sleep) => ({ label, sleep, act: (L, f) => { FX[fx]?.(L); f.beep(fx === 'roar' ? 110 : 520, 0.25, fx === 'roar' ? 'sawtooth' : 'triangle', 0.04, fx === 'roar' ? -40 : 300); f.say(fx === 'music' ? (L.music ? lines[0] : (lines[1] || 'The music stops.')) : fx === 'lights' ? (L.lamp ? 'Click. The lights come back on.' : lines[0]) : pick(lines)) } })

function makeRoom(level) {
  const k = level - 10, total = THEMES.length * TWISTS.length
  const idx = ((k * 61) % total + total) % total, th = THEMES[idx % THEMES.length], tw = TWISTS[Math.floor(idx / THEMES.length)]
  const r = seeded(level), lap = Math.floor(k / total)
  const c = { ...th.c }
  if (tw.tint) for (const key of ['wall', 'wall2', 'floor']) c[key] = mix(c[key], tw.tint, key === 'floor' ? 0.15 : 0.35)
  if (lap > 0) for (const key of ['wall', 'wall2', 'acc1', 'acc2']) c[key] = mix(c[key], ['#ff6a5a', '#3a8aff', '#3ac84a', '#ffd21a', '#b84aff'][(lap + key.length) % 5], 0.3)
  const WHERE = ['', ' on the moon', ' in the clouds', ' inside a snow globe', ' in a giant\'s pocket', ' at the bottom of the sea', ' on a flying carpet', ' inside a sandwich', ' in outer space', ' inside a TV (of course)']
  const name = (tw.adj ? tw.adj + ' ' : '') + th.name + WHERE[lap % WHERE.length] + (lap >= WHERE.length ? ` (#${Math.floor(lap / WHERE.length) + 1})` : '')
  const pets = Object.keys(PETS), pet = r() < 0.7 ? th.pet : pets[Math.floor(r() * pets.length)]
  const room = {
    id: `gen-${level}`, generated: true, name, emoji: th.emoji, pet, g: (tw.g ?? th.g ?? 1), slow: tw.slow ?? th.slow, bouncy: tw.bouncy || th.bouncy,
    colors: c, weather: tw.weather, startDark: tw.dark, startMusic: tw.music,
    box: { label: th.box[0], things: th.things, say: th.box[1] },
    bed: makeAct(th.bed[0], th.bedFx || (th.bed[1] ? 'points' : 'dance'), th.bed[2], th.bed[1]),
    desk: makeAct(th.desk[0], th.desk[1], th.desk[2]),
    decor(R, P, L, t) {
      // the wall pattern
      if (th.pattern === 'stripes') for (let x = 0; x < W; x += 20) R(x, 0, 10, FLOOR, P.wall2)
      else if (th.pattern === 'bricks') for (let y = 0; y < FLOOR; y += 12) { R(0, y, W, 1, P.wall2); for (let x = (y / 12) % 2 * 14; x < W; x += 28) R(x, y, 1, 12, P.wall2) }
      else if (th.pattern === 'planks') for (let y = 0; y < FLOOR; y += 14) R(0, y, W, 2, P.wall2)
      else if (th.pattern === 'dots') for (let y = 8; y < FLOOR; y += 18) for (let x = (y / 18) % 2 * 12 + 6; x < W; x += 24) R(x, y, 4, 4, P.wall2)
      else if (th.pattern === 'tiles') { for (let y = 0; y < FLOOR; y += 16) R(0, y, W, 1, P.wall2); for (let x = 0; x < W; x += 16) R(x, 0, 1, FLOOR, P.wall2) }
      else if (th.pattern === 'stars') for (let i = 0; i < 30; i++) { const x = (i * 71) % W, y = (i * 37) % (FLOOR - 10); if (Math.sin(t * 2 + i) > -0.3) R(x, y, 2, 2, P.acc3) }
      else if (th.pattern === 'waves') for (let y = 10; y < FLOOR; y += 20) for (let x = 0; x < W; x += 4) R(x, y + Math.sin(x * 0.08) * 3, 4, 2, P.wall2)
      else if (th.pattern === 'leaves') for (let i = 0; i < 16; i++) { const x = (i * 43) % W; for (let j = 0; j < 5; j++) R(x + Math.sin(t + i + j) * j * 0.5, j * 9, 3, 8, P.acc3) }
      else if (th.pattern === 'shelves') for (let y = 20; y < 110; y += 30) { R(180, y, 130, 3, P.woodDark); for (let x = 184; x < 306; x += 7) R(x, y - 12 + ((x * 7) % 5), 5, 12 - ((x * 7) % 5), [P.acc1, P.acc2, P.acc3][(x / 7) % 3 | 0]) }
      // the window (or porthole, or painting)
      if (th.win === 'window') { R(30, 30, 50, 40, P.frame); R(33, 33, 44, 34, P.sky); R(54, 30, 2, 40, P.frame); R(30, 49, 50, 2, P.frame); R(28, 28, 54, 5, P.acc1) }
      else if (th.win === 'porthole') { R(38, 30, 34, 34, P.metal); R(42, 34, 26, 26, P.sky); R(48 + Math.sin(t * 0.7) * 8, 46, 6, 3, P.acc2) }
      else if (th.win === 'painting') { R(28, 28, 54, 40, P.woodDark); R(32, 32, 46, 32, P.acc2); R(38, 44, 14, 14, P.acc3); R(56, 38, 16, 10, P.acc1) }
      // a sign with the room's colours
      R(122, 34, 30, 22, P.acc1); R(126, 38, 22, 3, P.frame); R(126, 44, 16, 2, P.frame); R(126, 49, 19, 2, P.frame)
      // weather from the twist
      const wx = room.weather
      if (wx === 'snow') for (let i = 0; i < 28; i++) R((i * 47 + Math.sin(t + i) * 6) % W, (t * (14 + i % 5 * 4) + i * 29) % FLOOR, 2, 2, P.frame)
      else if (wx === 'rain') for (let i = 0; i < 34; i++) R((i * 41) % W, (t * 120 + i * 31) % FLOOR, 1, 5, P.sky)
      else if (wx === 'sparkles') for (let i = 0; i < 16; i++) { if (Math.sin(t * 5 + i * 2) > 0.6) R((i * 61) % W, (i * 23) % (FLOOR - 20) + 6, 3, 3, P.star) }
      else if (wx === 'stars') for (let i = 0; i < 22; i++) { if (Math.sin(t * 2 + i) > 0) R((i * 53) % W, (i * 19) % 60 + 4, 2, 2, P.frame) }
      else if (wx === 'leaves') for (let i = 0; i < 12; i++) R((i * 59 + t * 20 + Math.sin(t + i) * 10) % W, (t * (10 + i % 4 * 4) + i * 37) % FLOOR, 3, 2, P.acc3)
      else if (wx === 'rainbow') { const cols = ['#ff3a3a', '#ff8a1a', '#ffe14a', '#3ac84a', '#3a8aff', '#9a4aff']; cols.forEach((cc, i) => R(0, 2 + i * 3, W, 3, cc)) }
      if (L.alarm > 0 && Math.sin(t * 16) > 0) R(0, 0, W, 4, P.acc1)
      if (L.knight) { const x = L.knight.x, s = Math.sin(t * 20) > 0 ? 1 : 0; R(x - 3, FLOOR - 14, 7, 8, P.acc2); R(x - 2, FLOOR - 19, 5, 5, P.metal); R(x + 1, FLOOR - 17, 2, 1, P.text); R(x - 3 + s, FLOOR - 6, 2, 6, P.text); R(x + 1 - s, FLOOR - 6, 2, 6, P.text) }
    },
    furniture(R, P, L, t) {
      // the bed spot
      const bs = th.bedShape
      if (bs === 'bed') { R(14, 140, 78, 20, P.acc1); R(14, 136, 78, 8, P.sheet); R(14, 126, 8, 34, P.woodDark); R(18, 132, 16, 6, P.frame) }
      else if (bs === 'couch') { R(14, 140, 78, 20, P.acc1); R(14, 128, 10, 32, P.acc1); R(82, 128, 10, 32, P.acc1); R(20, 138, 66, 3, P.acc2) }
      else if (bs === 'pile') { for (let i = 0; i < 6; i++) R(14 + (i % 3) * 26, 140 + (i > 2 ? 0 : -6) + (i > 2 ? 6 : 0), 26, 14, [P.acc1, P.acc2, P.acc3][i % 3]) }
      else if (bs === 'hammock') { const sw = L.swing > 0 ? Math.sin(t * 6) * 3 : 0; R(14, 104, 4, 56, P.woodDark); R(88, 104, 4, 56, P.woodDark); R(18 + sw, 136, 70, 4, P.acc1); R(22 + sw, 140, 62, 3, P.acc2) }
      else { R(14, 140, 78, 6, P.wood); R(18, 146, 6, 14, P.woodDark); R(82, 146, 6, 14, P.woodDark); R(14, 128, 78, 4, P.wood) }
      // the desk spot
      R(104, 128, 58, 6, P.wood); R(108, 134, 4, 26, P.woodDark); R(154, 134, 4, 26, P.woodDark)
      R(112, 120, 8, 8, P.acc1); R(126, 122, 10, 6, P.acc2); R(142, 118, 6, 10, P.acc3)
      // the shelf
      R(176, 112, 42, 4, P.woodDark); R(182, 104, 6, 8, P.acc2); R(204, 106, 8, 6, P.acc1)
      // the box spot
      R(166, 146, 26, 14, P.acc2); R(164, 143, 30, 4, P.woodDark); R(176, 149, 6, 4, P.acc3)
    },
  }
  return room
}
// the first trip down uses the hand-made rooms; after that, every room is new
const ORDER = ['bedroom', 'kitchen', 'space', 'castle', 'underwater', 'jungle']
const genCache = new Map()
export function roomFor(level) {
  if (level <= 6) return ROOMS.find(r => r.id === ORDER[level - 1])
  if (level <= 8) return ROOMS[0] // the text adventure and the button (they only borrow the room's name)
  if (level === 9) return ROOMS.find(r => r.id === 'disco')
  if (!genCache.has(level)) { if (genCache.size > 200) genCache.clear(); genCache.set(level, makeRoom(level)) }
  return genCache.get(level)
}
