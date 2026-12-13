// ── The Game: every game down happens in a different room ──
// Same shape of room every time (the bed spot, the desk spot, the shelf, the
// box, the TV), but each one is a different place with its own pet, its own
// stuff to throw, its own things to do, and its own hat to find.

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
}

export const PETS = {
  cat: { name: 'cat', emoji: '🐈', says: ['Meow.', 'Purrrr.', 'The cat is also playing a game.', 'Mrrp?'] },
  chicken: { name: 'chicken', emoji: '🐔', says: ['Bawk!', 'Bawk bawk?', 'The chicken is thinking about eggs.', 'BAWK!!'] },
  robodog: { name: 'robot dog', emoji: '🤖', says: ['BEEP BOOP. WOOF.', 'Wag.exe is running.', 'The robot dog does a happy beep.', 'WOOF (in robot).'] },
  fish: { name: 'fish', emoji: '🐟', says: ['Blub.', 'Blub blub.', 'The fish is swimming in the air. Somehow.', '...blub?'] },
  dragon: { name: 'tiny dragon', emoji: '🐉', says: ['Achoo! (a tiny fire)', 'The tiny dragon purrs. It\'s warm.', 'Rawr! (a very small rawr)', 'The dragon sneezes sparkles.'] },
  penguin: { name: 'penguin', emoji: '🐧', says: ['Squawk!', 'The penguin does a little shuffle.', 'The penguin is wearing a tuxedo. It always is.', 'Honk?'] },
  monkey: { name: 'monkey', emoji: '🐒', says: ['Ooh ooh ah ah!', 'The monkey gives you a high five.', 'The monkey wants a banana.', 'Eee eee!'] },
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
// only 6 of every 8 games are rooms (then the text adventure and the button), so count just those
const ORDER = ['bedroom', 'kitchen', 'space', 'castle', 'underwater', 'jungle', 'disco']
export const roomFor = (level) => { const l0 = level - 1, n = l0 - 2 * Math.floor(l0 / 8); return ROOMS.find(r => r.id === ORDER[n % ORDER.length]) }
