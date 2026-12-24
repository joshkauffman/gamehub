// ── World Maker: the Mix Lab ── put any two things together and invent
// something new to put in your world. Every pair makes SOMETHING:
//   material + material  → a secret recipe (Sand + Fire = Glass…) or a brand-new blended material
//   creature + creature  → a hybrid creature (a dog with dragon wings!)
//   creature + material  → e.g. a Lava Dog: lava can't hurt it, and it leaves lava behind
//   building + material  → e.g. an Ice Castle
//   building + creature  → e.g. a Dragon House: dragons come out of it
//   building + building  → a mash-up (a castle with a rocket pad on top)
// Inventions are saved, and re-made in the same order at startup (so new
// material ids stay the same and saved worlds still work).
import { T, MAT, KINDS, BUILDINGS, registerMat } from './sim.js'

export const MIX_KEY = 'world-maker-mixes-v1'

// the secret recipes (either order works)
export const RECIPES = [
  ['sand', 'fire', 'glass'], ['sand', 'lava', 'glass'], ['water', 'mud', 'swamp'], ['water', 'grass', 'swamp'],
  ['snow', 'choco', 'icecream'], ['slime', 'honey', 'jelly'], ['mushroom', 'crystal', 'glowshroom'], ['tree', 'gold', 'goldtree'],
  ['tree', 'flower', 'cherry'], ['water', 'rainbow', 'rainbowlake'], ['water', 'lava', 'hotspring'], ['candy', 'snow', 'cottoncandy'],
  ['lamp', 'lava', 'lavalamp'], ['sand', 'castle', 'sandcastle'], ['snow', 'pumpkin', 'snowman'], ['flower', 'bush', 'rosebush'],
  ['tree', 'plank', 'treehouse'], ['lava', 'ice', 'obsidian'], ['tree', 'crystal', 'crystaltree'], ['pine', 'crystal', 'crystaltree'],
]
const pairKey = (a, b) => [a, b].sort().join('+')
const RECIPE_OF = Object.fromEntries(RECIPES.map(([a, b, r]) => [pairKey(a, b), r]))
export const SECRET_COUNT = new Set(RECIPES.map(r => r[2])).size

// ingredients are tagged with what they are: 'm:sand' (material), 'c:dog' (creature), 'b:castle' (building)
const TYPES = { m: 'material', c: 'creature', b: 'building' }
export function parse(id) {
  const [t, key] = String(id).split(':'), type = TYPES[t]
  if (!type || !key) return null
  if (type === 'creature' && !KINDS[key]) return null
  if (type === 'building' && !BUILDINGS[key]) return null
  if (type === 'material' && (T[key.toUpperCase()] == null || key === 'house')) return null
  return { type, key }
}
const word = (s) => s.split(' ')[0]
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const matName = (key) => MAT[T[key.toUpperCase()]]?.name || key
export const thingName = (id) => { const p = parse(id); if (!p) return '?'; return p.type === 'creature' ? KINDS[p.key].name : p.type === 'building' ? BUILDINGS[p.key].name : matName(p.key) }
// a short "material word" that sounds good in front of a creature or building name
const ADJ = { water: 'Water', lava: 'Lava', acid: 'Acid', oil: 'Oily', choco: 'Chocolate', slime: 'Slimy', honey: 'Honey', fire: 'Fire', ice: 'Ice', snow: 'Snow', gold: 'Golden', crystal: 'Crystal', rainbow: 'Rainbow', candy: 'Candy', tnt: 'Exploding', sand: 'Sand', stone: 'Stone', grass: 'Grassy', dirt: 'Muddy', mud: 'Muddy', flower: 'Flower', tree: 'Leafy', mushroom: 'Mushroom', pumpkin: 'Pumpkin', portal: 'Teleporting', wall: 'Stone', plank: 'Wooden', cactus: 'Spiky', ash: 'Ashy', basalt: 'Rocky' }
const adjOf = (matKey) => ADJ[matKey] || cap(word(MAT[T[matKey.toUpperCase()]]?.name || matKey))
// names for creature hybrids: "Dra" + "gon"… "Doggon"
const blendName = (a, b) => { const A = word(a), B = word(b).toLowerCase(); return cap(A.slice(0, Math.max(2, Math.ceil(A.length / 2))) + B.slice(Math.floor(B.length / 2))) }

// colour of a material (for blends, tints and creature trails), sampled from its tile art
let colorOf = () => '#888888'
export function setColorSampler(fn) { colorOf = fn }

// ── make the invention (or find it if you've made it before) ──
// returns { key, type, name, icon, desc, secret? } or { error }
export function combine(ia, ib) {
  if (!ia || !ib) return { error: 'Pick two things to mix!' }
  if (ia === ib) { const n = thingName(ia).toLowerCase(); return { error: `Mixing ${n} with more ${n} just makes… more ${n}! Try two different things.` } }
  const pa = parse(ia), pb = parse(ib)
  if (!pa || !pb) return { error: 'Hmm, that one can\'t go in the mixer.' }
  const ka = pa.type, kb = pb.type, a = pa.key, b = pb.key
  const nm = (k) => KINDS[k]?.name || matName(k)
  // material + material
  if (ka === 'material' && kb === 'material') {
    const secret = RECIPE_OF[pairKey(a, b)]
    if (secret) { const m = MAT[T[secret.toUpperCase()]]; return { key: secret, type: 'material', name: m.name, icon: m.icon, secret: true, desc: `A secret recipe! ${nm(a)} + ${nm(b)} = ${m.name}.` } }
    const [x, y] = [a, b].sort(), key = `mx_${x}_${y}`
    const A = MAT[T[x.toUpperCase()]], B = MAT[T[y.toUpperCase()]]
    if (T[key.toUpperCase()] == null) {
      const id = registerMat({ key, name: cap(word(A.name)) + word(B.name).toLowerCase(), icon: A.icon + B.icon, colors: [colorOf(x), colorOf(y)],
        walk: (A.walk || B.walk) && !(A.deadly || B.deadly), swim: A.swim && B.swim, burn: A.burn || B.burn, glow: A.glow || B.glow, deadly: A.deadly && B.deadly, slow: A.slow || B.slow || (A.swim !== B.swim) })
      if (id == null) return { error: 'Your world is FULL of inventions! (That\'s the most materials it can hold.)' }
    }
    const m = MAT[T[key.toUpperCase()]]
    return { key, type: 'material', name: m.name, icon: m.icon, desc: `A brand-new material nobody has ever seen: half ${A.name.toLowerCase()}, half ${B.name.toLowerCase()}!` }
  }
  // creature + creature → a hybrid
  if (ka === 'creature' && kb === 'creature') {
    const key = `mx_${a}_${b}`
    if (!KINDS[key]) {
      const A = KINDS[a], B = KINDS[b], fly = A.move === 'fly' || B.move === 'fly'
      const move = fly ? 'fly' : A.move === B.move ? A.move : (A.move === 'swim' || B.move === 'swim') ? 'both' : A.move === 'road' ? B.move : A.move
      KINDS[key] = { name: blendName(A.name, B.name), icon: A.icon + B.icon, move, speed: (A.speed + B.speed) / 2, cap: 10, parts: [a, b], mixed: true,
        firey: A.firey || B.firey, rainbow: A.rainbow || B.rainbow, stomps: A.stomps || B.stomps, builds: A.builds || B.builds, hop: A.hop, eats: A.eats, left: A.left, follows: A.follows || B.follows, scary: A.scary || B.scary }
    }
    const K = KINDS[key]
    return { key, type: 'creature', name: K.name, icon: K.icon, desc: `Half ${KINDS[a].name.toLowerCase()}, half ${KINDS[b].name.toLowerCase()}! ${K.move === 'fly' ? 'It can fly. ' : ''}${K.firey ? 'It breathes fire! ' : ''}${K.rainbow ? 'It leaves rainbows! ' : ''}` }
  }
  // creature + material
  if ((ka === 'creature' && kb === 'material') || (ka === 'material' && kb === 'creature')) {
    const [c, m] = ka === 'creature' ? [a, b] : [b, a], key = `mx_${c}_${m}`
    if (!KINDS[key]) {
      const A = KINDS[c], mid = T[m.toUpperCase()], M = MAT[mid]
      KINDS[key] = { ...A, name: `${adjOf(m)} ${A.name.toLowerCase()}`, icon: A.icon + M.icon, cap: 10, parts: [c], tint: colorOf(m), trail: mid, immune: mid, hotproof: M.hot, mixed: true,
        move: M.swim && A.move === 'walk' ? 'both' : A.move, breedOn: undefined, firey: A.firey || m === 'fire' || m === 'lava' }
    }
    const K = KINDS[key]
    return { key, type: 'creature', name: cap(K.name), icon: K.icon, desc: `A ${K.name.toLowerCase()}! ${nm(m)} can't hurt it, and it leaves ${nm(m).toLowerCase()} wherever it goes.` }
  }
  // building + material
  if ((ka === 'building' && kb === 'material') || (ka === 'material' && kb === 'building')) {
    const [bk, m] = ka === 'building' ? [a, b] : [b, a], key = `mx_${bk}_${m}`
    if (!BUILDINGS[key]) { const D = BUILDINGS[bk]; BUILDINGS[key] = { ...D, name: `${adjOf(m)} ${D.name.toLowerCase()}`, icon: D.icon + MAT[T[m.toUpperCase()]].icon, base: bk, tint: colorOf(m), sparkle: MAT[T[m.toUpperCase()]].glow || ['gold', 'crystal', 'ice', 'rainbow', 'candy'].includes(m), burn: D.burn && !['ice', 'water', 'stone', 'wall', 'gold', 'crystal'].includes(m), gift: null, mixed: true } }
    const D = BUILDINGS[key]
    return { key, type: 'building', name: cap(D.name), icon: D.icon, desc: `A ${D.name.toLowerCase()}! Click the map to build one.` }
  }
  // building + creature → creatures come out of it
  if ((ka === 'building' && kb === 'creature') || (ka === 'creature' && kb === 'building')) {
    const [bk, c] = ka === 'building' ? [a, b] : [b, a], key = `mx_${bk}_${c}`
    if (!BUILDINGS[key]) { const D = BUILDINGS[bk]; BUILDINGS[key] = { ...D, name: `${KINDS[c].name} ${D.name.toLowerCase()}`, icon: D.icon + KINDS[c].icon, base: bk, spawns: c, gift: null, mixed: true } }
    const D = BUILDINGS[key]
    return { key, type: 'building', name: cap(D.name), icon: D.icon, desc: `A ${D.name.toLowerCase()}! ${KINDS[c].name}s keep coming out of it.` }
  }
  // building + building → a mash-up
  const [big, small] = (BUILDINGS[a].w * BUILDINGS[a].h >= BUILDINGS[b].w * BUILDINGS[b].h) ? [a, b] : [b, a], key = `mx_${big}_${small}`
  if (!BUILDINGS[key]) { const D = BUILDINGS[big]; BUILDINGS[key] = { ...D, name: `${word(BUILDINGS[small].name)} ${D.name.toLowerCase()}`, icon: D.icon + BUILDINGS[small].icon, base: big, top: small, glow: D.glow || BUILDINGS[small].glow, gift: null, mixed: true } }
  const D = BUILDINGS[key]
  return { key, type: 'building', name: cap(D.name), icon: D.icon, desc: `A ${D.name.toLowerCase()}: a ${BUILDINGS[big].name.toLowerCase()} with a ${BUILDINGS[small].name.toLowerCase()} on top!` }
}

// ── remembering what you've invented ──
export function loadMixes() {
  let list = []
  try { list = JSON.parse(localStorage.getItem(MIX_KEY)) || [] } catch { list = [] }
  const out = []
  for (const it of list) { const r = combine(it.a, it.b); if (!r.error) out.push({ ...r, a: it.a, b: it.b }) }
  return out
}
export function saveMixes(list) { try { localStorage.setItem(MIX_KEY, JSON.stringify(list.map(({ a, b }) => ({ a, b })))) } catch { /* storage unavailable */ } }
