// ── Nitro Ball: the garage, the shop, stars and secret cars ──
import * as THREE from 'three'
import { buildCar } from '../redline/models.js'

export const MODES = {
  soccer: { name: 'Soccer', emoji: '⚽', desc: 'Hit the giant ball into the other team\'s goal.' },
  hoops: { name: 'Hoops', emoji: '🏀', desc: 'Car basketball! Get the ball down through the other team\'s hoop.' },
  puck: { name: 'Puck', emoji: '🏒', desc: 'Car hockey on slippery ice. The puck slides, it doesn\'t bounce.' },
  demo: { name: 'Demolition', emoji: '💥', desc: 'No ball. Smash into the other team to score. 2 minutes, most demos wins.' },
  race: { name: 'Ring Race', emoji: '🏁', desc: 'Everybody for themselves. 3 laps through the glowing rings: on the floor, up the walls and in the air.' },
}

// what's for sale (credits), and what's free
export const BODIES = {
  gt: { name: 'Street GT', price: 0 }, hatch: { name: 'Hatchback', price: 0 }, rally: { name: 'Rally', price: 300 },
  muscle: { name: 'Muscle', price: 500 }, super: { name: 'Supercar', price: 800 }, police: { name: 'Police car', price: 900 },
  hyper: { name: 'Hypercar', price: 1200 }, truck: { name: 'Monster truck', price: 1500 }, rocket: { name: 'Rocket car', price: 2000 },
  // secret cars: you can't buy these
  shark: { name: 'Shark', secret: 'shark' }, couch: { name: 'Couch', secret: 'couch' }, cart: { name: 'Shopping cart', secret: 'cart' }, tank: { name: 'Tank', secret: 'tank' },
}
export const PAINTS = [0x2af0ff, 0x2a8aff, 0x5aff6a, 0xffe14a, 0xff8a2a, 0xf4f4f8, 0x2a2a34, 0xb84aff, 0xff3a4a, 0xff8ad8]
export const FINISHES = { gloss: { name: 'Gloss', price: 0 }, metallic: { name: 'Metallic', price: 200 }, matte: { name: 'Matte', price: 200 }, chrome: { name: 'Chrome', price: 600 }, pearl: { name: 'Pearl (color shift)', price: 800 } }
export const WHEELS = { sport: { name: '5-spoke', price: 0 }, multi: { name: 'Multi-spoke', price: 150 }, mesh: { name: 'Mesh', price: 150 }, turbine: { name: 'Turbine', price: 300 }, dish: { name: 'Dish', price: 300 } }
export const RIMS = { silver: { name: 'Silver', price: 0 }, black: { name: 'Black', price: 100 }, gold: { name: 'Gold', price: 400 }, neon: { name: 'Neon', price: 500 } }
export const TOPPERS = {
  none: { name: 'No hat', emoji: '🚫', price: 0 }, antenna: { name: 'Antenna ball', emoji: '🔴', price: 50 }, party: { name: 'Party hat', emoji: '🥳', price: 100 },
  cone: { name: 'Traffic cone', emoji: '🚧', price: 150 }, top: { name: 'Top hat', emoji: '🎩', price: 250 }, cowboy: { name: 'Cowboy hat', emoji: '🤠', price: 300 },
  propeller: { name: 'Propeller cap', emoji: '🧢', price: 350 }, viking: { name: 'Viking horns', emoji: '🪖', price: 400 }, halo: { name: 'Halo', emoji: '😇', price: 500 }, crown: { name: 'Crown', emoji: '👑', price: 600 },
}
export const TRAILS = { fire: { name: 'Fire', colors: [0xff8a2a, 0xfff0a0], price: 0 }, ice: { name: 'Ice', colors: [0x6ad8ff, 0xffffff], price: 200 }, toxic: { name: 'Toxic', colors: [0x5aff3a, 0xd8ff6a], price: 200 }, galaxy: { name: 'Galaxy', colors: [0xb84aff, 0xff6ad8], price: 500 }, rainbow: { name: 'Rainbow', colors: null, price: 600 }, gold: { name: 'Gold', colors: [0xffd23f, 0xfff8c8], price: 800 } }
export const BOOMS = { confetti: { name: 'Confetti', price: 0 }, fireworks: { name: 'Fireworks', price: 400 }, hearts: { name: 'Hearts', price: 300 }, lightning: { name: 'Lightning', price: 600 }, blackhole: { name: 'Black hole', price: 800 } }

// stars: little challenges
export const STARS = [
  { id: 'goal', name: 'First goal', desc: 'Score a goal.' },
  { id: 'win', name: 'Winner', desc: 'Win a match.' },
  { id: 'hat', name: 'Hat trick', desc: 'Score 3 goals in one match.' },
  { id: 'allstar', name: 'All-Star', desc: 'Win against All-Star drivers.' },
  { id: 'big', name: 'Big game', desc: 'Win a 3 v 3 match.' },
  { id: 'shutout', name: 'Shutout', desc: 'Win without letting in a single goal.' },
  { id: 'demos3', name: 'Wrecking ball', desc: 'Demolish 3 cars in one match.' },
  { id: 'aerial', name: 'Air time', desc: 'Score a goal with the ball high in the air.' },
  { id: 'wall', name: 'Wall rider', desc: 'Hit the ball while driving on a wall.' },
  { id: 'ceiling', name: 'Upside down', desc: 'Drive on the ceiling.' },
  { id: 'sonic', name: 'Supersonic', desc: 'Stay supersonic for 5 seconds in one match.' },
  { id: 'touches', name: 'Ball hog', desc: 'Touch the ball 30 times in one match.' },
  { id: 'hoops', name: 'Slam dunk', desc: 'Win a game of Hoops.' },
  { id: 'puck', name: 'Ice cold', desc: 'Win a game of Puck.' },
  { id: 'demo', name: 'Demolition derby', desc: 'Win Demolition.' },
  { id: 'race', name: 'Checkered flag', desc: 'Win a Ring Race.' },
  { id: 'podium', name: 'Podium', desc: 'Finish a Ring Race in the top 3.' },
  { id: 'rich', name: 'Big spender', desc: 'Buy 5 things in the shop.' },
]
// the secret cars, and how to find them (the hints are vague on purpose)
export const SECRETS = {
  shark: { hint: 'Score from very, very far away.', how: 'Scored a goal from your own half.' },
  couch: { hint: 'Sometimes losing is comfy.', how: 'Lost a match by 5 or more goals.' },
  cart: { hint: 'Ten crashes you caused.', how: 'Demolished 10 cars in all.' },
  tank: { hint: 'Beat the very best, all together.', how: 'Won a 3 v 3 match against All-Star drivers.' },
}

export const blankGarage = () => ({ credits: 200, owned: { 'body:gt': 1, 'body:hatch': 1, 'finish:gloss': 1, 'wheel:sport': 1, 'rim:silver': 1, 'topper:none': 1, 'trail:fire': 1, 'boom:confetti': 1 }, stars: {}, secrets: {}, totals: { demos: 0, goals: 0, wins: 0, matches: 0, bought: 0 }, best: {} })

// ── building your car ──
const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o })
function topper(kind) {
  const g = new THREE.Group()
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o }
  if (kind === 'antenna') { add(new THREE.CylinderGeometry(0.02, 0.02, 1.1), std(0x222222), 0.5, 0.55, -1.2); add(new THREE.SphereGeometry(0.16, 12, 10), std(0xff2a2a), 0.5, 1.15, -1.2) }
  if (kind === 'party') { add(new THREE.ConeGeometry(0.32, 0.8, 16), std(0xff4ad8), 0, 0.4); add(new THREE.SphereGeometry(0.09), std(0xffe14a), 0, 0.82) }
  if (kind === 'cone') { add(new THREE.ConeGeometry(0.36, 0.9, 16), std(0xff7a1a), 0, 0.45); add(new THREE.CylinderGeometry(0.27, 0.3, 0.1, 16), std(0xffffff), 0, 0.42); add(new THREE.BoxGeometry(0.85, 0.06, 0.85), std(0xff7a1a), 0, 0.03) }
  if (kind === 'top') { add(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 20), std(0x141418), 0, 0.33); add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20), std(0x141418), 0, 0.04); add(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 20), std(0xc8202a), 0, 0.12) }
  if (kind === 'cowboy') { add(new THREE.CylinderGeometry(0.28, 0.33, 0.35, 16), std(0x8a5a2a), 0, 0.2); const b = add(new THREE.TorusGeometry(0.55, 0.12, 6, 20), std(0x8a5a2a), 0, 0.05, 0, Math.PI / 2); b.scale.set(1, 1, 0.3) }
  if (kind === 'propeller') { add(new THREE.SphereGeometry(0.34, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x2a6ad8)); add(new THREE.CylinderGeometry(0.03, 0.03, 0.25), std(0x888888), 0, 0.42); const p = add(new THREE.BoxGeometry(1.1, 0.03, 0.12), std(0xffe14a), 0, 0.55); g.userData.spin = p }
  if (kind === 'viking') { add(new THREE.SphereGeometry(0.36, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x8a8a92, { metalness: 0.7 })); for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.1, 0.6, 10), std(0xf0e8d0), s * 0.42, 0.25, 0, 0, -s * 0.9) }
  if (kind === 'halo') { const h = add(new THREE.TorusGeometry(0.42, 0.06, 8, 30), new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), 0, 0.6, 0, Math.PI / 2); g.userData.bob = h }
  if (kind === 'crown') { add(new THREE.CylinderGeometry(0.4, 0.36, 0.3, 8, 1, true), std(0xffd23f, { metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide }), 0, 0.15); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add(new THREE.ConeGeometry(0.07, 0.2, 6), std(0xffd23f, { metalness: 0.9, roughness: 0.2 }), Math.cos(a) * 0.38, 0.38, Math.sin(a) * 0.38) } add(new THREE.SphereGeometry(0.07), std(0xff2a4a), 0, 0.2, 0.38) }
  return g
}
// a car body with the paint, wheels and hat from the garage
export function buildDressed(cfg, glow) {
  const model = cfg.body || 'gt'
  const custom = { paint: cfg.paint ?? 0x2af0ff, finish: cfg.finish || 'gloss', rims: cfg.wheel || 'sport', rimColor: cfg.rim || 'silver', neon: false }
  const car = buildCar(custom.paint, { model, custom, glow })
  car.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } })
  if (cfg.topper && cfg.topper !== 'none') {
    const t = topper(cfg.topper)
    const roof = (car.userData.info?.roof || 1.3) + (car.userData.eyeLift || 0)
    t.position.set(0, roof + 0.02, -0.25)
    car.add(t); car.userData.topper = t
  }
  return car
}
export function animateTopper(car, T) {
  const t = car.userData.topper; if (!t) return
  if (t.userData.spin) t.userData.spin.rotation.y = T * 18
  if (t.userData.bob) t.userData.bob.position.y = 0.6 + Math.sin(T * 3) * 0.05
}
export const trailColor = (cfg, T, k = 0) => { const tr = TRAILS[cfg.trail] || TRAILS.fire; return tr.colors ? tr.colors[k] : new THREE.Color().setHSL(((T * 0.6) + k * 0.15) % 1, 1, 0.6).getHex() }
