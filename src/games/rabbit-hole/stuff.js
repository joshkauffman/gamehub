// ── Rabbit Hole — the mini-games and the ads ───────────────────────────
// Every mini-game is a little template ("pop the ___", "catch the ___", …)
// filled in with whatever the last ad was selling. So clicking an ad for
// Rent-A-Goose takes you to a game made of geese.

export const SAVE_KEY = 'rabbit-hole-v1'

// ── super random things for sale ──
export const PRODUCTS = [
  { name: 'Rent-A-Goose', emoji: '🪿', tag: 'Why own a goose when you can RENT one?', color: '#ffe14a' },
  { name: 'Moon Cheese', emoji: '🧀', tag: 'Straight from the moon. Probably.', color: '#fff3a0' },
  { name: 'ONE (1) Left Sock', emoji: '🧦', tag: 'The right sock is sold separately.', color: '#8ad8ff' },
  { name: 'Spoons But Bigger', emoji: '🥄', tag: 'Like spoons. But BIGGER.', color: '#d8d8e8' },
  { name: 'A Haunted Toaster', emoji: '🍞', tag: 'Makes toast. Whispers.', color: '#c89a6a' },
  { name: 'Ladders For Ants', emoji: '🐜', tag: 'They deserve to go up too.', color: '#a8e06a' },
  { name: 'Download More Toes', emoji: '🦶', tag: 'You only have 10?? Upgrade today!', color: '#ffb8a8' },
  { name: 'Glow-In-The-Dark Spaghetti', emoji: '🍝', tag: 'Dinner you can read by.', color: '#b8ff6a' },
  { name: 'Puddle Jumping Lessons', emoji: '💧', tag: 'Taught by a professional frog.', color: '#6ac8ff' },
  { name: 'A Cloud That Follows You', emoji: '☁️', tag: 'It will never leave. NEVER.', color: '#e8f4ff' },
  { name: 'Square Bubbles', emoji: '🫧', tag: 'Finally, bubbles with corners.', color: '#d8a8ff' },
  { name: 'A Fridge That Talks', emoji: '🧊', tag: '"You\'re out of milk." — your fridge', color: '#a8e8ff' },
  { name: 'An Extremely Normal Rock', emoji: '🪨', tag: 'Nothing weird about this rock.', color: '#b8b0a8' },
  { name: 'Invisible Hat', emoji: '🎩', tag: 'You can\'t see it. That\'s how you know it works.', color: '#e8e8e8' },
  { name: 'Pre-Chewed Gum', emoji: '🍬', tag: 'Saves you SO much time.', color: '#ff8ad8' },
  { name: 'A Duck In A Suit', emoji: '🦆', tag: 'He means business.', color: '#ffd84a' },
  { name: 'Waterproof Teabags', emoji: '🍵', tag: 'Your tea will never get wet again.', color: '#a8d88a' },
  { name: 'Hamster Racing League', emoji: '🐹', tag: 'Tiny. Fast. Furious.', color: '#ffc88a' },
  { name: 'Pizza Flavoured Toothpaste', emoji: '🍕', tag: 'Brush your teeth with dinner!', color: '#ff9a5a' },
  { name: 'A Lamp Shaped Like Another Lamp', emoji: '💡', tag: 'Two lamps. One lamp.', color: '#fff6a0' },
  { name: 'Ghost Insurance', emoji: '👻', tag: 'Boo-tiful coverage.', color: '#f0f0ff' },
  { name: 'Slightly Used Volcano', emoji: '🌋', tag: 'Only erupted twice!', color: '#ff7a4a' },
  { name: 'Cactus Pillows', emoji: '🌵', tag: 'For people who don\'t like sleeping.', color: '#8ad86a' },
  { name: 'A Bucket Of Noises', emoji: '🪣', tag: 'Open it. Hear the noises.', color: '#8a9aff' },
  { name: 'Snail Taxi', emoji: '🐌', tag: 'Book now, arrive next week.', color: '#d8c86a' },
  { name: 'Robot That Only Says "Hmm"', emoji: '🤖', tag: '"Hmm." — the robot', color: '#b8c8d8' },
  { name: 'Banana Phone', emoji: '🍌', tag: 'Ring ring ring.', color: '#ffe86a' },
  { name: 'Jar Of Thunder', emoji: '⚡', tag: 'Keep away from cats.', color: '#fff06a' },
  { name: 'Learn To Speak Whale', emoji: '🐳', tag: 'Ooooooooooooo.', color: '#6aa8ff' },
  { name: 'Emergency Backup Nose', emoji: '👃', tag: 'Just in case.', color: '#ffc8b0' },
  { name: 'Dinosaur Bath Bombs', emoji: '🦖', tag: 'RAWR. Fizz.', color: '#8ae08a' },
  { name: 'Donut Tires', emoji: '🍩', tag: 'Your car will love them. You\'ll eat them.', color: '#ffb8d8' },
  { name: 'A Map Of Your Own House', emoji: '🗺️', tag: 'Never get lost going to the kitchen.', color: '#e8d8a8' },
  { name: 'Turbo Shoelaces', emoji: '👟', tag: 'Tie them 400% faster.', color: '#8affd8' },
  { name: 'A Very Small Horse', emoji: '🐴', tag: 'Fits in a teacup. Kicks like a horse.', color: '#d8a878' },
]
// the deeper you go, the weirder it gets
export const WEIRD_PRODUCTS = [
  { name: 'An Ad For Another Ad', emoji: '📢', tag: 'Click to see an ad!', color: '#ff4a8a' },
  { name: 'Rabbit Hole: The Game', emoji: '🐇', tag: 'Wait, isn\'t that THIS game?', color: '#f0e0ff' },
  { name: 'A Door Back Up', emoji: '🚪', tag: 'Get out of the rabbit hole! (It\'s a trick.)', color: '#c89a6a' },
  { name: 'Your Own Mouse Pointer', emoji: '🖱️', tag: 'You\'re using it RIGHT NOW.', color: '#e8e8e8' },
  { name: 'More Rabbit Hole', emoji: '🕳️', tag: 'It goes deeper. It always goes deeper.', color: '#4a3a5a' },
  { name: 'The Concept Of Tuesday', emoji: '📅', tag: 'Collect all seven days!', color: '#a8c8ff' },
  { name: 'A Mysterious Button', emoji: '🔴', tag: 'What does it do? Nobody knows.', color: '#ff5a5a' },
]
export const BOTTOM_DEPTH = 20
export const pickProduct = (depth, not) => {
  const pool = depth >= 7 && Math.random() < 0.35 ? WEIRD_PRODUCTS : PRODUCTS
  let p; do { p = pool[Math.floor(Math.random() * pool.length)] } while (p.name === not)
  return p
}
export const AD_STYLES = ['popup', 'banner', 'winner', 'spin', 'flash', 'tiny', 'scroll']
export const AD_TEXT = {
  popup: ['BUY NOW!!!', 'LIMITED TIME!', 'ONLY 3 LEFT!', 'YOU NEED THIS'],
  banner: ['CLICK HERE', 'ACT FAST', 'HOT DEAL', 'WOW!!'],
  winner: ['🎉 CONGRATULATIONS! 🎉 You are the 1,000,000th visitor! You WON:', '🏆 WINNER WINNER! Claim your prize:', '⭐ You have been SPECIALLY CHOSEN for:'],
  spin: ['SPIN TO WIN!', 'Every spin wins!'],
  flash: ['⚠️ ALERT ⚠️', '!!!! URGENT !!!!'],
  tiny: ['psst… click me'],
  scroll: ['FREE FREE FREE', 'DON\'T MISS OUT'],
}

// ── the mini-games ──
// each: { title, hint, update(dt, inp), draw(ctx), score }
// inp: { mx, my, down, click, flap, left, right }
const R = (a, b) => a + Math.random() * (b - a)
const emo = (x, ctx, e, px, py, size) => { ctx.font = `${size}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, px, py) }
export const TEMPLATES = ['pop', 'catch', 'whack', 'flap', 'dodge', 'shoot', 'stack', 'simon']
export function makeGame(kind, thing, W, H) {
  const E = thing.emoji, name = thing.name
  const fx = [] // little bursts
  const burst = (x, y, c = '#fff') => { for (let i = 0; i < 10; i++) fx.push({ x, y, vx: R(-120, 120), vy: R(-160, 40), t: 0, c }) }
  const drawFx = (ctx, dt) => { for (const f of fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; ctx.fillStyle = f.c; ctx.globalAlpha = Math.max(0, 1 - f.t / 0.6); ctx.fillRect(f.x - 3, f.y - 3, 6, 6) } ctx.globalAlpha = 1; for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t > 0.6) fx.splice(i, 1) }
  const g = { kind, score: 0, t: 0 }
  if (kind === 'pop') {
    g.title = `Pop the ${name}!`; g.hint = 'Click them before they float away.'
    let items = [], spawn = 0
    g.update = (dt, inp) => { g.t += dt; spawn -= dt; if (spawn <= 0) { spawn = R(0.35, 0.8); items.push({ x: R(40, W - 40), y: H + 30, v: R(70, 130), w: R(0, 6) }) } for (const it of items) { it.y -= it.v * dt; it.x += Math.sin(g.t * 2 + it.w) * 30 * dt } if (inp.click) { const hit = items.find(it => Math.hypot(it.x - inp.mx, it.y - inp.my) < 30); if (hit) { hit.dead = true; g.score++; burst(hit.x, hit.y, thing.color); g.sound = 'pop' } } items = items.filter(it => !it.dead && it.y > -40) }
    g.draw = (ctx, dt) => { for (const it of items) { ctx.strokeStyle = '#fff8'; ctx.beginPath(); ctx.moveTo(it.x, it.y + 22); ctx.lineTo(it.x + Math.sin(g.t * 3) * 4, it.y + 52); ctx.stroke(); ctx.fillStyle = thing.color; ctx.beginPath(); ctx.arc(it.x, it.y, 28, 0, 7); ctx.fill(); emo(0, ctx, E, it.x, it.y, 30) } drawFx(ctx, dt) }
  } else if (kind === 'catch') {
    g.title = `Catch the ${name}!`; g.hint = 'Move the bucket. Don\'t catch the 💣!'
    let items = [], spawn = 0, bx = W / 2
    g.update = (dt, inp) => { g.t += dt; bx += ((inp.mx ?? bx) - bx) * Math.min(1, dt * 14); if (inp.left) bx -= 400 * dt; if (inp.right) bx += 400 * dt; bx = Math.max(40, Math.min(W - 40, bx)); spawn -= dt; if (spawn <= 0) { spawn = R(0.4, 0.8); items.push({ x: R(30, W - 30), y: -20, v: R(140, 230) + g.t * 3, bad: Math.random() < 0.18 }) } for (const it of items) { it.y += it.v * dt; if (!it.dead && it.y > H - 60 && it.y < H - 20 && Math.abs(it.x - bx) < 44) { it.dead = true; if (it.bad) { g.score = Math.max(0, g.score - 3); burst(it.x, it.y, '#f44'); g.sound = 'bad' } else { g.score++; burst(it.x, it.y, thing.color); g.sound = 'good' } } } items = items.filter(it => !it.dead && it.y < H + 30) }
    g.draw = (ctx, dt) => { for (const it of items) emo(0, ctx, it.bad ? '💣' : E, it.x, it.y, 34); ctx.fillStyle = '#c87a3a'; ctx.fillRect(bx - 40, H - 46, 80, 34); ctx.fillStyle = '#a85a2a'; ctx.fillRect(bx - 44, H - 50, 88, 8); drawFx(ctx, dt) }
  } else if (kind === 'whack') {
    g.title = `Whack-a-${name}!`; g.hint = 'Click them when they pop up.'
    const holes = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) holes.push({ x: W / 2 + (i - 1) * 130, y: H / 2 - 20 + (j - 1) * 95, up: 0, show: 0 })
    let spawn = 0
    g.update = (dt, inp) => { g.t += dt; spawn -= dt; if (spawn <= 0) { spawn = Math.max(0.35, R(0.5, 0.9) - g.t / 100); const h = holes[Math.floor(Math.random() * 9)]; if (h.show <= 0) h.show = R(0.8, 1.2) } for (const h of holes) { if (h.show > 0) h.show -= dt; h.up += ((h.show > 0 ? 1 : 0) - h.up) * Math.min(1, dt * 14) } if (inp.click) { const h = holes.find(h => h.show > 0 && Math.hypot(h.x - inp.mx, h.y - 20 - inp.my) < 42); if (h) { h.show = 0; g.score++; burst(h.x, h.y - 20, thing.color); g.sound = 'bonk' } } }
    g.draw = (ctx, dt) => { for (const h of holes) { ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 20, 46, 16, 0, 0, 7); ctx.fill(); if (h.up > 0.03) { ctx.save(); ctx.beginPath(); ctx.rect(h.x - 50, h.y - 70, 100, 86); ctx.clip(); emo(0, ctx, E, h.x, h.y + 46 - h.up * 66, 46); ctx.restore() } ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 22, 50, 12, 0, 0, Math.PI); ctx.fill() } drawFx(ctx, dt) }
  } else if (kind === 'flap') {
    g.title = `Flappy ${name}`; g.hint = 'Click or SPACE to flap through the gaps.'
    let y = H / 2, vy = 0, pipes = [], spawn = 1, dead = 0
    g.update = (dt, inp) => { g.t += dt; if (dead > 0) { dead -= dt; if (dead <= 0) { y = H / 2; vy = 0; pipes = []; g.score = 0 } return } if (inp.click || inp.flap) { vy = -300; g.sound = 'flap' } vy += 900 * dt; y += vy * dt; spawn -= dt; if (spawn <= 0) { spawn = 1.6; pipes.push({ x: W + 30, gap: R(110, H - 110), passed: false }) } for (const p of pipes) { p.x -= 150 * dt; if (!p.passed && p.x < 90) { p.passed = true; g.score++; g.sound = 'good' } if (Math.abs(p.x - 100) < 36 && Math.abs(y - p.gap) > 70) { dead = 1; burst(100, y, thing.color); g.sound = 'bad' } } if (y > H - 10 || y < 10) { dead = 1; g.sound = 'bad' } pipes = pipes.filter(p => p.x > -60) }
    g.draw = (ctx, dt) => { ctx.fillStyle = '#4a9a3a'; for (const p of pipes) { ctx.fillRect(p.x - 30, 0, 60, p.gap - 70); ctx.fillRect(p.x - 30, p.gap + 70, 60, H) } if (!(dead > 0 && Math.floor(g.t * 10) % 2)) { ctx.save(); ctx.translate(100, y); ctx.rotate(Math.max(-0.5, Math.min(1, vy / 500))); emo(0, ctx, E, 0, 0, 40); ctx.restore() } if (dead > 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BONK!', W / 2, H / 2) } drawFx(ctx, dt) }
  } else if (kind === 'dodge') {
    g.title = `Dodge the ${name}!`; g.hint = 'The 🐰 follows your mouse. Don\'t get hit!'
    let px = W / 2, py = H / 2, items = [], spawn = 0, hurt = 0
    g.update = (dt, inp) => { g.t += dt; px += ((inp.mx ?? px) - px) * Math.min(1, dt * 10); py += ((inp.my ?? py) - py) * Math.min(1, dt * 10); if (hurt > 0) hurt -= dt; else g.score += dt; spawn -= dt; if (spawn <= 0) { spawn = Math.max(0.2, 0.7 - g.t / 60); const side = Math.floor(Math.random() * 4), sx = side === 0 ? -20 : side === 1 ? W + 20 : R(0, W), sy = side === 2 ? -20 : side === 3 ? H + 20 : R(0, H), a = Math.atan2(R(H * 0.3, H * 0.7) - sy, R(W * 0.3, W * 0.7) - sx); items.push({ x: sx, y: sy, vx: Math.cos(a) * R(130, 220), vy: Math.sin(a) * R(130, 220), r: R(0, 6) }) } for (const it of items) { it.x += it.vx * dt; it.y += it.vy * dt; it.r += dt * 4; if (hurt <= 0 && Math.hypot(it.x - px, it.y - py) < 30) { hurt = 1; g.score = Math.max(0, g.score - 3); burst(px, py, '#f44'); g.sound = 'bad' } } items = items.filter(it => it.x > -60 && it.x < W + 60 && it.y > -60 && it.y < H + 60) }
    g.draw = (ctx, dt) => { for (const it of items) { ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.r); emo(0, ctx, E, 0, 0, 36); ctx.restore() } if (!(hurt > 0 && Math.floor(g.t * 12) % 2)) emo(0, ctx, '🐰', px, py, 40); drawFx(ctx, dt) }
    g.showScore = () => Math.floor(g.score)
  } else if (kind === 'shoot') {
    g.title = `${name} Shooting Gallery`; g.hint = 'Click the targets as they slide past.'
    let rows = [[], [], []], spawn = [0, 0.5, 1]
    g.update = (dt, inp) => { g.t += dt; rows.forEach((row, i) => { spawn[i] -= dt; if (spawn[i] <= 0) { spawn[i] = R(0.8, 1.6); row.push({ x: i % 2 ? W + 30 : -30, dir: i % 2 ? -1 : 1, y: 110 + i * 110, v: R(110, 190) + g.t * 2, gold: Math.random() < 0.15 }) } for (const it of row) it.x += it.dir * it.v * dt }); if (inp.click) { for (const row of rows) { const hit = row.find(it => Math.hypot(it.x - inp.mx, it.y - inp.my) < 32); if (hit) { hit.dead = true; g.score += hit.gold ? 5 : 1; burst(hit.x, hit.y, hit.gold ? '#ffe14a' : thing.color); g.sound = 'pop'; break } } } rows = rows.map(row => row.filter(it => !it.dead && it.x > -60 && it.x < W + 60)) }
    g.draw = (ctx, dt) => { rows.forEach((row, i) => { ctx.fillStyle = '#6a3a1a'; ctx.fillRect(0, 140 + i * 110, W, 8); for (const it of row) { ctx.fillStyle = it.gold ? '#ffe14a' : '#fff'; ctx.beginPath(); ctx.arc(it.x, it.y, 30, 0, 7); ctx.fill(); ctx.fillStyle = '#e44'; ctx.beginPath(); ctx.arc(it.x, it.y, 22, 0, 7); ctx.fill(); emo(0, ctx, E, it.x, it.y, 26) } }); drawFx(ctx, dt) }
  } else if (kind === 'stack') {
    g.title = `Stack the ${name}`; g.hint = 'Click to drop. Stack them as high as you can!'
    let stack = [{ x: W / 2, w: 140 }], cur = { x: 60, w: 140, dir: 1 }, fall = null
    g.update = (dt, inp) => { g.t += dt; const sp = 180 + stack.length * 15; cur.x += cur.dir * sp * dt; if (cur.x > W - cur.w / 2) cur.dir = -1; if (cur.x < cur.w / 2) cur.dir = 1; if (inp.click) { const top = stack[stack.length - 1], ov = cur.w / 2 + top.w / 2 - Math.abs(cur.x - top.x); if (ov > 12) { const nw = Math.min(cur.w, ov); const nx = (Math.max(cur.x - cur.w / 2, top.x - top.w / 2) + Math.min(cur.x + cur.w / 2, top.x + top.w / 2)) / 2; stack.push({ x: nx, w: nw }); g.score = stack.length - 1; cur = { x: 60, w: nw, dir: 1 }; g.sound = 'good' } else { fall = { ...cur, y: 0, t: 0 }; stack = [{ x: W / 2, w: 140 }]; cur = { x: 60, w: 140, dir: 1 }; g.score = 0; g.sound = 'bad' } } if (fall) { fall.t += dt; if (fall.t > 1) fall = null } }
    g.draw = (ctx, dt) => { const base = H - 40, hgt = 34, scroll = Math.max(0, stack.length - 7) * hgt; stack.forEach((b, i) => { const y = base - i * hgt + scroll; ctx.fillStyle = i % 2 ? thing.color : '#fff'; ctx.fillRect(b.x - b.w / 2, y - hgt, b.w, hgt - 2); for (let k = -1; k <= 1; k++) emo(0, ctx, E, b.x + k * b.w / 3, y - hgt / 2, 20) }); const cy = base - stack.length * hgt + scroll; ctx.fillStyle = thing.color; ctx.fillRect(cur.x - cur.w / 2, cy - hgt, cur.w, hgt - 2); emo(0, ctx, E, cur.x, cy - hgt / 2, 22); if (fall) { ctx.globalAlpha = 1 - fall.t; ctx.fillStyle = '#f66'; ctx.fillRect(fall.x - fall.w / 2, cy + fall.t * 300, fall.w, hgt - 2); ctx.globalAlpha = 1 } drawFx(ctx, dt) }
  } else {
    g.title = `${name} Says`; g.hint = 'Watch the pattern, then click the pads in the same order.'
    const cols = ['#e44', '#4c4', '#48f', '#fc3'], pads = cols.map((c, i) => ({ x: W / 2 + (i % 2 ? 95 : -95), y: H / 2 + (i < 2 ? -85 : 85), c, lit: 0 }))
    let seq = [Math.floor(Math.random() * 4)], show = 0.8, idx = 0, input = 0, wait = 0
    g.update = (dt, inp) => { g.t += dt; for (const p of pads) if (p.lit > 0) p.lit -= dt; if (wait > 0) { wait -= dt; return } if (show > 0) { show -= dt; if (show <= 0) { if (idx < seq.length) { pads[seq[idx]].lit = 0.45; g.sound = 'beep' + seq[idx]; idx++; show = 0.65 } else { idx = 0; input = 0 } } return } if (inp.click) { const p = pads.findIndex(p => Math.abs(p.x - inp.mx) < 85 && Math.abs(p.y - inp.my) < 75); if (p >= 0) { pads[p].lit = 0.25; if (p === seq[input]) { input++; g.sound = 'beep' + p; if (input >= seq.length) { g.score = seq.length; seq.push(Math.floor(Math.random() * 4)); wait = 0.6; show = 0.6; idx = 0 } } else { g.sound = 'bad'; seq = [Math.floor(Math.random() * 4)]; g.score = 0; wait = 0.8; show = 0.6; idx = 0; burst(W / 2, H / 2, '#f44') } } } }
    g.draw = (ctx, dt) => { for (const p of pads) { ctx.fillStyle = p.c; ctx.globalAlpha = p.lit > 0 ? 1 : 0.35; ctx.fillRect(p.x - 85, p.y - 75, 170, 150); ctx.globalAlpha = 1; emo(0, ctx, E, p.x, p.y, p.lit > 0 ? 64 : 44) } ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(show > 0 || wait > 0 ? 'Watch…' : 'Your turn!', W / 2, 24); drawFx(ctx, dt) }
  }
  g.showScore ||= () => g.score
  return g
}

// ── the stores the ads take you to ──
// Every ad goes to a (very silly, completely pretend) store that sells
// exactly that thing — and a lot of other things like it.
const STORE_WORDS = ['Superstore', 'Mart', 'Emporium', 'Outlet', 'Warehouse', 'World', 'Depot', 'Barn', 'Palace', 'Shack']
const VARIANTS = [
  (n) => [`${n} XL`, 'Like the regular one, but EXTRA.'], (n) => [`Mini ${n}`, 'Fits in your pocket. Probably.'], (n) => [`Golden ${n}`, 'Shiny! Fancy! Gold-ish!'],
  (n) => [`${n} (Slightly Haunted)`, 'Comes with a free ghost.'], (n) => [`${n} Refill Pack`, 'For when you run out of it.'], (n) => [`${n} For Dogs`, 'Dog approved. Dog not included.'],
  (n) => [`${n} Deluxe Edition`, 'It has a sticker on it.'], (n) => [`Extended Warranty For ${n}`, 'Covers everything except breaking.'], (n) => [`${n} (Used)`, 'Previous owner: unknown.'],
  (n) => [`${n} Gift Card`, 'The gift of… this.'], (n) => [`Invisible ${n}`, 'Trust us, it\'s in the box.'], (n) => [`${n} 2: The Sequel`, 'Even more of it.'],
  (n) => [`${n}-Scented Candle`, 'Smells exactly how you think.'], (n) => [`${n} Fan Club Membership`, 'You get a badge.'], (n) => [`A Picture Of ${n}`, 'Frame not included.'],
]
const BADGES = ['✨', '👑', '👻', '🎁', '💎', '🔥', '❄️', '⭐', '🌈', '🐶']
const REVIEWERS = ['Grandma Pat', 'xX_GooseLord_Xx', 'A Very Tall Man', 'Brenda (from next door)', 'Professor Hmm', 'Kevin', 'A Pigeon', 'Sir Reginald III', 'Lil Timmy', 'Nobody Knows', 'Captain Snacks', 'The Mayor']
const REVIEWS = [
  (n) => ['Bought it. Now I own it. 5 stars.', 5], (n) => [`My cat loves the ${n}. My cat is now in charge of the house.`, 5], (n) => ['It arrived in a box. The box was better.', 2],
  (n) => [`I didn't need a ${n}. Now I need TWO.`, 5], (n) => ['It came alive at night and rearranged my socks.', 4], (n) => ['Not as advertised. It was MORE as advertised.', 5],
  (n) => ['Delivery took 6 years but worth it.', 4], (n) => [`I tried to return it but the ${n} followed me home.`, 3], (n) => ['My grandma screamed. Then she bought three.', 5],
  (n) => ['Tastes weird. (You aren\'t supposed to eat it.)', 1], (n) => ['10/10 would get confused again.', 5], (n) => ['It hums sometimes. I don\'t know why.', 4],
  (n) => [`Gave the ${n} to my teacher. I got an A. Coincidence?`, 5], (n) => ['Mine was purple. It was supposed to be purple. Love it.', 5], (n) => ['It does exactly nothing and I love it.', 5],
]
const SILLY_PRICES = ['$1,000,000', '3 magic beans', '1 hug', 'your left shoe', 'a really good joke', '∞ dollars']
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
export function makeStore(p) {
  const word = STORE_WORDS[Math.floor(Math.random() * STORE_WORDS.length)]
  const main = { id: 'main', name: p.name, emoji: p.emoji, desc: p.tag, price: 5 + Math.floor(Math.random() * 30), sale: Math.random() < 0.5 }
  const items = shuffle(VARIANTS).slice(0, 6).map((v, i) => { const [name, desc] = v(p.name); const silly = Math.random() < 0.18; return { id: 'v' + i, name, desc, emoji: p.emoji, badge: BADGES[(i * 3 + name.length) % BADGES.length], price: silly ? null : 3 + Math.floor(Math.random() * 45), silly: silly ? SILLY_PRICES[Math.floor(Math.random() * SILLY_PRICES.length)] : null } })
  const reviews = shuffle(REVIEWS).slice(0, 4).map((r, i) => { const [text, stars] = r(p.name); return { who: REVIEWERS[(i * 5 + p.name.length) % REVIEWERS.length], text, stars } })
  return { product: p, name: `${p.name} ${word}`, url: `www.${slug(p.name)}-${word.toLowerCase()}.rabbithole`, main, items, reviews, banner: pickBanner(p) }
}
function pickBanner(p) { return ['🚨 HUGE SALE! EVERYTHING MUST GO! 🚨', `🎉 Welcome, ${p.name} fan! 🎉`, '⏰ Sale ends in 0 seconds! (It never ends.) ⏰', '📦 FREE SHIPPING* (*to the moon only)', '🔥 Customers who bought this also bought this 🔥'][Math.floor(Math.random() * 5)] }
export const START_BUCKS = 60, VISIT_BONUS = 15
