// ── Planet Pet: the rules (pure, no THREE) ───────────────────────────────
// Your pet is a tiny planet with a face. Feed it, grow nature on it, give it
// moons, keep it happy, and a tiny alien civilization grows on it. Care for
// it long enough and it grows baby → kid → giant → a brand-new STAR.
// Positions on the planet are unit vectors [x, y, z]. The face is at +z.

export const STAGES = [
  { id: 'baby', name: 'Baby Planet', xp: 0, size: 1, moons: 1 },
  { id: 'kid', name: 'Kid Planet', xp: 160, size: 1.35, moons: 2 },
  { id: 'giant', name: 'Giant Planet', xp: 600, size: 1.8, moons: 4 },
  { id: 'star', name: 'STAR', xp: 1500, size: 2.3, moons: 4 },
]
export const FOODS = {
  meteor: { name: 'Meteor', emoji: '☄️', food: 22, fun: 2, xp: 8, cost: 0, cd: 6, type: 'lava' },
  comet: { name: 'Comet', emoji: '🌠', food: 16, fun: 5, xp: 10, cost: 0, cd: 10, type: 'ice' },
  snack: { name: 'Space Snack', emoji: '🍩', food: 30, fun: 12, xp: 12, cost: 15, cd: 0, type: null },
  stardust: { name: 'Stardust Soup', emoji: '✨', food: 40, fun: 20, xp: 25, cost: 60, cd: 0, type: null },
}
export const FEATURES = {
  tree: { name: 'Trees', emoji: '🌳', cost: 10, stage: 0, xp: 5, type: 'jungle' },
  ocean: { name: 'Ocean', emoji: '🌊', cost: 15, stage: 0, xp: 6, type: 'ocean' },
  mountain: { name: 'Mountain', emoji: '⛰️', cost: 15, stage: 0, xp: 6, type: null },
  flower: { name: 'Flowers', emoji: '🌸', cost: 12, stage: 1, xp: 5, type: 'jungle' },
  volcano: { name: 'Volcano', emoji: '🌋', cost: 25, stage: 1, xp: 8, type: 'lava' },
  ice: { name: 'Ice Cap', emoji: '🧊', cost: 25, stage: 1, xp: 8, type: 'ice' },
  crystal: { name: 'Crystals', emoji: '💎', cost: 40, stage: 2, xp: 12, type: null },
  // trade-only specials
  candy: { name: 'Candy Tree', emoji: '🍭', cost: 0, stage: 9, xp: 15, type: null },
  rainbow: { name: 'Rainbow', emoji: '🌈', cost: 0, stage: 9, xp: 15, type: null },
  mushroom: { name: 'Giant Mushroom', emoji: '🍄', cost: 0, stage: 9, xp: 15, type: 'jungle' },
}
export const SKY = {
  moon: { name: 'Moon', emoji: '🌕', cost: 60 },
  rings: { name: 'Rings', emoji: '💫', cost: 120 },
  sun: { name: 'Sun Buddy', emoji: '🌞', cost: 150 },
}
export const AGES = [
  { name: 'Cave Aliens', emoji: '🪨', pop: 0 },
  { name: 'Village Aliens', emoji: '🛖', pop: 25 },
  { name: 'Castle Aliens', emoji: '🏰', pop: 70 },
  { name: 'City Aliens', emoji: '🏙️', pop: 150 },
  { name: 'Space-Age Aliens', emoji: '🚀', pop: 280 },
]
export const TYPES = {
  rocky: { name: 'Rocky', color: 0x8a7a9a },
  lava: { name: 'Lava', color: 0xb8442a },
  ice: { name: 'Ice', color: 0xb8e4ff },
  jungle: { name: 'Jungle', color: 0x4aa84a },
  ocean: { name: 'Ocean', color: 0x3a7ad8 },
}
export const NEIGHBORS = [
  { id: 'bubbles', name: 'Bubbles', color: '#4ab8ff', face: '😊', says: 'Blub blub! I am an ocean planet!', offers: [{ give: 'dust', n: 50, get: 'feat', what: 'ocean' }, { give: 'feat', what: 'volcano', get: 'feat', what2: 'rainbow' }] },
  { id: 'sugar', name: 'Sugarplum', color: '#ff8ad8', face: '😋', says: 'Everything on me is made of CANDY!', offers: [{ give: 'dust', n: 80, get: 'feat', what: 'candy' }, { give: 'feat', what: 'tree', get: 'dust', n: 40 }] },
  { id: 'fungo', name: 'Fungo', color: '#b88a4a', face: '🤪', says: 'Mushrooms! Mushrooms everywhere!', offers: [{ give: 'dust', n: 70, get: 'feat', what: 'mushroom' }, { give: 'feat', what: 'ice', get: 'animal', what2: 'bunnies' }] },
  { id: 'grumbo', name: 'Grumbo', color: '#8a8a9a', face: '😤', says: 'Hmph. I collect space junk. Got any?', offers: [{ give: 'junk', n: 3, get: 'dust', n2: 60 }, { give: 'dust', n: 100, get: 'animal', what2: 'whales' }] },
  { id: 'twinkle', name: 'Twinkle', color: '#ffe14a', face: '🤩', says: 'I am ALMOST a star! Sparkle sparkle!', offers: [{ give: 'dust', n: 120, get: 'food', what: 'stardust', n2: 3 }, { give: 'feat', what: 'crystal', get: 'animal', what2: 'cats' }] },
]
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
let NID = 1
const nid = () => `${Date.now().toString(36)}${(NID++).toString(36)}`
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
export const randDir = (R = Math.random) => { const z = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, Math.sin(a) * r, z] }
// the face lives at +z, keep nature off it
export const onFace = (p) => p[2] > 0.72

export function newPlanet(name = 'Pip', stars = 0, galaxy = []) {
  return {
    v: 1, name, born: Date.now(), last: Date.now(), xp: 0, stage: 0, stars, galaxy,
    food: 70, fun: 70, clean: 100, dust: 40 + stars * 40,
    feats: [], moons: [], rings: 0, sun: false, junk: [], towns: [], pop: 0, age: 0,
    animals: { bunnies: 0, whales: 0, cats: 0 }, pets: [], humans: 0,
    eaten: { lava: 0, ice: 0 }, cds: {}, pantry: { stardust: 0 }, msgs: [],
    danger: null, visitor: null, nextEvent: 50, eventN: 0, isStar: false,
  }
}
function say(p, txt, kind = 'info') { p.msgs.push({ txt, kind, t: Date.now() }); if (p.msgs.length > 30) p.msgs.shift() }
export const stageOf = (p) => (p.isStar ? 3 : p.xp >= STAGES[2].xp ? 2 : p.xp >= STAGES[1].xp ? 1 : 0)
export function sizeOf(p) {
  if (p.isStar) return STAGES[3].size
  const st = stageOf(p), a = STAGES[st], b = STAGES[st + 1]
  const f = b ? clamp((p.xp - a.xp) / (b.xp - a.xp), 0, 1) : 1
  return a.size + (b ? (b.size - a.size) * f * 0.6 : 0)
}
export function typeOf(p) {
  const score = { lava: p.eaten.lava * 0.5, ice: p.eaten.ice * 0.5, jungle: 0, ocean: 0 }
  for (const f of p.feats) { const t = FEATURES[f.kind]?.type; if (t) score[t] += 2 }
  let best = 'rocky', bv = 5
  for (const [k, v] of Object.entries(score)) if (v > bv) { bv = v; best = k }
  return best
}
export function mood(p) {
  if (p.isStar) return 'star'
  if (p.danger) return 'scared'
  if (p.food < 25) return 'hungry'
  if (p.clean < 35) return 'yucky'
  if (p.fun < 25) return 'bored'
  const avg = (p.food + p.fun + p.clean) / 3
  return avg > 70 ? 'happy' : avg > 45 ? 'ok' : 'sad'
}
const happy = (p) => (p.food + p.fun + p.clean) / 3
function gainXp(p, n) {
  if (p.isStar) return
  const before = stageOf(p)
  p.xp = Math.min(p.xp + n, STAGES[3].xp)
  const after = stageOf(p)
  if (after > before) { p.events.push({ type: 'grow', stage: after }); say(p, `🎉 ${p.name} grew into a ${STAGES[after].name}!`, 'good') }
  if (p.xp >= STAGES[3].xp && !p.readyStar) { p.readyStar = true; p.events.push({ type: 'readyStar' }); say(p, `🌟 ${p.name} is ready to become a STAR!`, 'good') }
}
const ensure = (p) => { p.events = p.events || []; return p }

// ── actions (each returns { ok, why? }) ──
export function feed(p, kind) {
  ensure(p)
  const F = FOODS[kind]
  if (!F || p.isStar) return { ok: false }
  if ((p.cds[kind] || 0) > 0) return { ok: false, why: 'wait' }
  if (kind === 'stardust') { if (p.pantry.stardust > 0) p.pantry.stardust--; else if (p.dust >= F.cost) p.dust -= F.cost; else return { ok: false, why: 'dust' } }
  else if (F.cost) { if (p.dust < F.cost) return { ok: false, why: 'dust' }; p.dust -= F.cost }
  if (p.food >= 98) { p.fun = Math.max(0, p.fun - 5); p.events.push({ type: 'burp' }); say(p, `😵 BURP! ${p.name} is too full!`); return { ok: true, burp: true } }
  p.food = clamp(p.food + F.food, 0, 100)
  p.fun = clamp(p.fun + F.fun, 0, 100)
  if (F.type) p.eaten[F.type]++
  p.cds[kind] = F.cd
  gainXp(p, F.xp)
  p.events.push({ type: 'eat', kind })
  return { ok: true }
}
export function tickle(p) {
  ensure(p)
  if (p.isStar) return { ok: false }
  p.tickleT = (p.tickleT || 0) + 1
  p.fun = clamp(p.fun + 2.5, 0, 100)
  if (p.tickleT % 6 === 0) { gainXp(p, 2); p.dust += 1 }
  p.events.push({ type: 'giggle' })
  return { ok: true }
}
export function clean(p, id) {
  ensure(p)
  const i = p.junk.findIndex(j => j.id === id)
  if (i < 0) return { ok: false }
  p.junk.splice(i, 1)
  p.clean = clamp(p.clean + 12, 0, 100)
  p.dust += 3
  p.junkBag = (p.junkBag || 0) + 1
  gainXp(p, 2)
  p.events.push({ type: 'clean' })
  return { ok: true }
}
export function addFeature(p, kind, pos) {
  ensure(p)
  const F = FEATURES[kind]
  if (!F || p.isStar) return { ok: false }
  const free = p.special?.[kind] > 0
  if (!free && F.stage > 8) return { ok: false, why: 'trade' }
  if (!free && stageOf(p) < F.stage) return { ok: false, why: 'stage' }
  if (!free && p.dust < F.cost) return { ok: false, why: 'dust' }
  pos = norm(pos)
  if (onFace(pos)) return { ok: false, why: 'face' }
  if (p.feats.length >= 40 + stageOf(p) * 20) return { ok: false, why: 'full' }
  if (free) p.special[kind]--
  else p.dust -= F.cost
  p.feats.push({ id: nid(), kind, p: pos, s: 0.8 + Math.random() * 0.4 })
  gainXp(p, F.xp)
  p.events.push({ type: 'plant', kind })
  return { ok: true }
}
export function buySky(p, what) {
  ensure(p)
  const S = SKY[what]
  if (!S || p.isStar) return { ok: false }
  if (what === 'moon' && p.moons.length >= STAGES[stageOf(p)].moons) return { ok: false, why: 'moons' }
  if (what === 'rings' && p.rings >= 3) return { ok: false, why: 'max' }
  if (what === 'sun' && p.sun) return { ok: false, why: 'max' }
  if (p.dust < S.cost) return { ok: false, why: 'dust' }
  p.dust -= S.cost
  if (what === 'moon') { const kinds = ['rock', 'cheese', 'ice', 'pink']; p.moons.push({ id: nid(), kind: kinds[p.moons.length % 4], bunnies: 0, a: Math.random() * 6.28 }) }
  if (what === 'rings') p.rings++
  if (what === 'sun') p.sun = true
  p.fun = clamp(p.fun + 15, 0, 100)
  gainXp(p, 20)
  p.events.push({ type: 'sky', what })
  say(p, what === 'moon' ? `🌕 ${p.name} got a new moon!` : what === 'rings' ? '💫 Shiny new rings!' : '🌞 A Sun Buddy came to keep you warm!', 'good')
  return { ok: true }
}
export function inviteAliens(p, pos) {
  ensure(p)
  if (stageOf(p) < 1) return { ok: false, why: 'stage' }
  pos = norm(pos)
  if (onFace(pos)) return { ok: false, why: 'face' }
  const max = 2 + stageOf(p) * 2
  if (p.towns.length >= max) return { ok: false, why: 'max' }
  const cost = 30 + p.towns.length * 25
  if (p.dust < cost) return { ok: false, why: 'dust', cost }
  p.dust -= cost
  p.towns.push({ id: nid(), p: pos, pop: 3, name: townName(p.towns.length) })
  gainXp(p, 15)
  p.events.push({ type: 'town' })
  say(p, `🛸 A UFO landed! Tiny aliens built ${p.towns[p.towns.length - 1].name}!`, 'good')
  return { ok: true }
}
export const townCost = (p) => 30 + p.towns.length * 25
const TOWN_NAMES = ['Zibblevale', 'Glorptown', 'New Blip', 'Snorkton', 'Wibwob City', 'Plinkford', 'Moonbeam Hollow', 'Fizzleburg', 'Qwerp']
const townName = (i) => TOWN_NAMES[i % TOWN_NAMES.length]

// ── trading with neighbor planets ──
export function canTrade(p, o) {
  if (o.give === 'dust') return p.dust >= o.n
  if (o.give === 'feat') return p.feats.some(f => f.kind === o.what)
  if (o.give === 'junk') return (p.junkBag || 0) >= o.n
  return false
}
export function trade(p, nbId, idx) {
  ensure(p)
  const nb = NEIGHBORS.find(n => n.id === nbId)
  const o = nb?.offers[idx]
  if (!o || !canTrade(p, o)) return { ok: false }
  if (o.give === 'dust') p.dust -= o.n
  if (o.give === 'feat') p.feats.splice(p.feats.findIndex(f => f.kind === o.what), 1)
  if (o.give === 'junk') p.junkBag -= o.n
  p.special = p.special || {}
  let got = ''
  if (o.get === 'feat') { const k = o.give === 'feat' ? o.what2 : o.what; p.special[k] = (p.special[k] || 0) + 1; got = `${FEATURES[k].emoji} ${FEATURES[k].name} (go plant it!)` }
  if (o.get === 'dust') { const n = o.n2 ?? o.n; p.dust += n; got = `✨ ${n} stardust` }
  if (o.get === 'food') { p.pantry.stardust += o.n2; got = `✨ ${o.n2} Stardust Soups` }
  if (o.get === 'animal') { p.animals[o.what2] += 2; got = o.what2 === 'bunnies' ? '🐰 2 moon bunnies' : o.what2 === 'whales' ? '🐋 2 star whales' : '🐱 2 comet cats' }
  p.fun = clamp(p.fun + 10, 0, 100)
  gainXp(p, 10)
  p.events.push({ type: 'trade' })
  say(p, `🤝 Traded with ${nb.name}: got ${got}!`, 'good')
  return { ok: true, got }
}
// specials planted via trade use this to check inventory
export const specials = (p) => Object.entries(p.special || {}).filter(([, n]) => n > 0)

// ── dangers ──
export function zap(p, id) {
  ensure(p)
  const d = p.danger
  if (!d) return { ok: false }
  if (d.kind === 'asteroids') {
    const a = d.rocks.find(r => r.id === id && !r.dead)
    if (!a) return { ok: false }
    a.dead = true
    p.dust += 2
    p.events.push({ type: 'zap' })
    return { ok: true }
  }
  if (d.kind === 'blackhole') {
    d.hp--
    p.events.push({ type: 'push' })
    if (d.hp <= 0) { p.danger = null; p.dust += 30; gainXp(p, 25); p.events.push({ type: 'dangerOver', won: true }); say(p, '🕳️ You pushed the black hole away! +30 ✨', 'good') }
    return { ok: true }
  }
  return { ok: false }
}
function startDanger(p, kind, R) {
  if (kind === 'asteroids') {
    const n = 5 + stageOf(p) * 2
    p.danger = { kind, t: 0, rocks: Array.from({ length: n }, (_, i) => ({ id: `a${i}`, dir: randDir(R), dist: 26 + i * 4 + R() * 6, speed: 2.2 + R() * 1.2, dead: false, hit: false })) }
    say(p, '☄️ ASTEROID STORM! Click the asteroids to zap them!', 'bad')
  } else {
    p.danger = { kind, t: 0, hp: 12 + stageOf(p) * 4, dir: norm([R() - 0.5, 0.3, -1]), pull: 0, ate: 0 }
    say(p, '🕳️ A BLACK HOLE! It wants to slurp up your moons! Click it to push it away!', 'bad')
  }
  p.events.push({ type: 'danger', kind })
}
function stepDanger(p, dt) {
  const d = p.danger
  d.t += dt
  if (d.kind === 'asteroids') {
    const size = sizeOf(p) * 5
    for (const r of d.rocks) {
      if (r.dead || r.hit) continue
      r.dist -= r.speed * dt
      if (r.dist <= size) {
        r.hit = true
        p.fun = clamp(p.fun - 6, 0, 100)
        // smash a feature near where it hit
        let best = -1, bd = 0.35
        p.feats.forEach((f, i) => { const dd = Math.hypot(f.p[0] - r.dir[0], f.p[1] - r.dir[1], f.p[2] - r.dir[2]); if (dd < bd) { bd = dd; best = i } })
        if (best >= 0) { const f = p.feats.splice(best, 1)[0]; say(p, `💥 OUCH! An asteroid smashed some ${FEATURES[f.kind].name.toLowerCase()}!`, 'bad') }
        p.junk.push({ id: nid(), p: r.dir, alt: 1.5 })
        p.events.push({ type: 'ouch', dir: r.dir })
      }
    }
    if (d.rocks.every(r => r.dead || r.hit)) {
      const saved = d.rocks.filter(r => r.dead).length
      p.danger = null
      p.dust += saved * 2
      gainXp(p, saved * 2)
      p.events.push({ type: 'dangerOver', won: saved >= d.rocks.length / 2 })
      say(p, `🛡️ The storm is over! You zapped ${saved} of ${d.rocks.length} asteroids!`, saved >= d.rocks.length / 2 ? 'good' : 'bad')
    }
  } else {
    d.pull += dt
    if (d.pull > 9) {
      d.pull = 0
      if (p.junk.length) { p.junk.pop(); d.ate++; say(p, '🕳️ Slurp! The black hole ate some space junk. (That was nice of it.)') }
      else if (p.moons.length) { const m = p.moons.pop(); d.ate++; p.fun = clamp(p.fun - 20, 0, 100); say(p, `😭 The black hole SLURPED UP a moon!${m.bunnies ? ' (The moon bunnies hopped onto the planet just in time!)' : ''}`, 'bad'); if (m.bunnies) p.animals.bunnies += m.bunnies }
      else { p.fun = clamp(p.fun - 8, 0, 100) }
      p.events.push({ type: 'slurp' })
    }
    if (d.t > 50) { p.danger = null; p.events.push({ type: 'dangerOver', won: false }); say(p, '🕳️ The black hole got bored and floated away.') }
  }
}

// ── visitors & happenings ──
function startEvent(p, R, opts) {
  const st = stageOf(p)
  const n = p.eventN++
  const pool = ['junk', 'animal', 'junk', 'animal']
  if (opts.hatcheryPets?.length) pool.push('pet', 'pet')
  if (st >= 1) pool.push('asteroids', 'human', 'trader')
  if (st >= 2) pool.push('blackhole', 'human', 'asteroids')
  if (n === 1 && opts.hatcheryPets?.length) pool.length = 0, pool.push('pet')
  const kind = pool[Math.floor(R() * pool.length)]
  if (kind === 'junk') { const k = 2 + Math.floor(R() * 3); for (let i = 0; i < k; i++) p.junk.push({ id: nid(), p: randDir(R), alt: 1.2 + R() * 0.8 }); p.clean = clamp(p.clean - 8, 0, 100); say(p, '🗑️ Some space junk floated by. Click it to clean up!') }
  else if (kind === 'animal') {
    const which = p.moons.length && R() < 0.4 ? 'bunnies' : R() < 0.5 ? 'whales' : 'cats'
    if (which === 'bunnies') { const m = p.moons[Math.floor(R() * p.moons.length)]; m.bunnies++; say(p, '🐰 A moon bunny hopped onto your moon!', 'good') }
    else { p.animals[which]++; say(p, which === 'whales' ? '🐋 A STAR WHALE came to swim around your planet!' : '🐱 A COMET CAT zoomed in to play!', 'good') }
    p.fun = clamp(p.fun + 8, 0, 100)
    p.events.push({ type: 'animal', which })
  } else if (kind === 'pet') {
    const pet = opts.hatcheryPets[Math.floor(R() * opts.hatcheryPets.length)]
    p.visitor = { kind: 'pet', petId: pet.id, name: pet.name, t: 40, p: randDir(R) }
    if (p.visitor.p[2] > 0.6) p.visitor.p = norm([p.visitor.p[0], p.visitor.p[1], -0.5])
    say(p, `🥚 ${pet.name} from the Pet Hatchery flew over to visit! (Click them for a present!)`, 'good')
    p.events.push({ type: 'visitor', kind: 'pet' })
  } else if (kind === 'human') {
    p.visitor = { kind: 'human', name: 'Human astronauts', t: 40, p: norm([R() - 0.5, R() - 0.5, -0.6]) }
    say(p, '🧑‍🚀 A rocket full of HUMANS landed! They want to say hello! (Click them!)', 'good')
    p.events.push({ type: 'visitor', kind: 'human' })
  } else if (kind === 'trader') {
    p.visitor = { kind: 'trader', nb: NEIGHBORS[Math.floor(R() * NEIGHBORS.length)].id, t: 45 }
    say(p, `🪐 ${NEIGHBORS.find(x => x.id === p.visitor.nb).name} the planet floated by. Want to TRADE?`, 'good')
    p.events.push({ type: 'visitor', kind: 'trader' })
  } else startDanger(p, kind, R)
}
export function greetVisitor(p) {
  ensure(p)
  const v = p.visitor
  if (!v || v.kind === 'trader' || v.greeted) return { ok: false }
  v.greeted = true
  if (v.kind === 'pet') { p.pets = [...new Set([...p.pets, v.petId])]; p.dust += 20; p.fun = clamp(p.fun + 20, 0, 100); say(p, `💝 ${v.name} gave you 20 ✨ and wants to LIVE on your planet now!`, 'good') }
  else { p.humans++; p.dust += 25; p.fun = clamp(p.fun + 15, 0, 100); say(p, '👋 The humans said "WOW, a planet with a FACE!" and gave you 25 ✨. Some decided to stay!', 'good') }
  gainXp(p, 15)
  p.events.push({ type: 'greet', kind: v.kind })
  return { ok: true }
}

// ── time passes ──
export function tick(p, dt, R = Math.random, opts = {}) {
  ensure(p)
  if (!(dt > 0)) return
  if (p.isStar) { p.dust += dt * 0.5; return }
  const st = stageOf(p)
  p.food = clamp(p.food - dt * 0.09, 0, 100)
  p.fun = clamp(p.fun - dt * 0.07, 0, 100)
  p.clean = clamp(p.clean - dt * (0.03 + p.junk.length * 0.01 + p.towns.length * 0.008), 0, 100)
  for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt)
  // being happy earns stardust and slow xp
  const H = happy(p)
  p.dust += dt * (0.1 + (H > 60 ? 0.15 : 0))
  if (H > 50) gainXp(p, dt * 0.15)
  // the civilization grows when the planet is cared for
  if (p.towns.length) {
    const nature = p.feats.length
    for (const t of p.towns) {
      const cap = 20 + nature * 4 + st * 30
      if (H > 45 && p.food > 20) t.pop = Math.min(cap, t.pop + dt * (0.04 + nature * 0.004) * (1 + p.age * 0.3))
      else if (H < 30) t.pop = Math.max(1, t.pop - dt * 0.03)
    }
    p.pop = p.towns.reduce((a, t) => a + t.pop, 0)
    p.dust += dt * p.pop * 0.004
    const ageNow = AGES.reduce((a, g, i) => (p.pop >= g.pop ? i : a), 0)
    if (ageNow > p.age) { p.age = ageNow; gainXp(p, 30); p.events.push({ type: 'age', age: ageNow }); say(p, `${AGES[ageNow].emoji} Your aliens reached the ${AGES[ageNow].name.replace(' Aliens', ' Age')}!`, 'good') }
    // space-age aliens send gifts on rockets
    if (p.age >= 4) { p.giftT = (p.giftT || 0) + dt; if (p.giftT > 45) { p.giftT = 0; p.dust += 25; p.events.push({ type: 'rocket' }); say(p, '🚀 Your space-age aliens launched a rocket and brought back 25 ✨!', 'good') } }
  }
  if (p.visitor) { p.visitor.t -= dt; if (p.visitor.t <= 0) { if (!p.visitor.greeted && p.visitor.kind !== 'trader') say(p, 'The visitors waved goodbye.'); p.visitor = null } }
  if (p.danger) stepDanger(p, dt)
  else if (!opts.calm) { p.nextEvent -= dt; if (p.nextEvent <= 0) { p.nextEvent = 35 + R() * 35; if (!p.visitor) startEvent(p, R, opts) } }
}
// catch up after being away (no dangers while you're gone)
export function catchUp(p, now = Date.now(), opts = {}) {
  const away = Math.min(4 * 3600, Math.max(0, (now - p.last) / 1000))
  p.last = now
  if (away < 5) return 0
  const before = p.dust
  const calmOpts = { ...opts, calm: true }
  let left = Math.min(away, 3600)
  while (left > 0) { const s = Math.min(10, left); tick(p, s, Math.random, calmOpts); left -= s }
  // never let them get TOO sad while away
  p.food = Math.max(p.food, 15); p.fun = Math.max(p.fun, 15); p.clean = Math.max(p.clean, 20)
  p.events = []
  return Math.floor(p.dust - before)
}
export function becomeStar(p) {
  if (!p.readyStar || p.isStar) return { ok: false }
  p.isStar = true
  p.events = p.events || []
  p.events.push({ type: 'star' })
  say(p, `🌟✨ ${p.name} became a STAR! It's shining for the whole galaxy!`, 'good')
  return { ok: true }
}
export function babyFromStar(p, name) {
  const galaxy = [...(p.galaxy || []), { name: p.name, type: typeOf(p), t: Date.now() }]
  const n = newPlanet(name, (p.stars || 0) + 1, galaxy)
  n.sun = true // your old planet is now your sun!
  return n
}
export const takeEvents = (p) => { const e = p.events || []; p.events = []; return e }
// walking on your planet you can scoop up sparkly stardust
export function collectSparkle(p) { p.dust += 2; p.events = p.events || []; p.events.push({ type: 'sparkle' }); return { ok: true } }
