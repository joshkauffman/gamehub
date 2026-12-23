// ── Free Roam content: stars, parked cars, challenges and quests ──
import { VOLCANO, LAKE, ISLAND, BASE, coastZ } from './world.js'

const road = (W, id) => W.roads.find(r => r.id === id)
const along = (W, id, t, dy = 1.4) => { const r = road(W, id), i = Math.min(r.n - 1, Math.round(t * (r.n - 1))); return { x: r.xs[i], z: r.zs[i], y: r.ys[i] + dy } }
const onGround = (W, x, z, dy = 1.3, y = 1e9) => ({ x, z, y: W.ground(x, z, y).h + dy })

export function makeStars(W) {
  const P = W.poi, g = W.garage, L = W.loops[0], sk = W.ski
  const house = W.houses[5]
  const S = [
    // Downtown
    { ...P.garageRoof, y: g.Y[4] + 1.3, hint: 'On top of the parking garage' },
    { x: g.x - 15, z: g.z + 10, y: g.Y[2] + 1.3, hint: 'Parking garage, 2nd floor' },
    { x: P.mall.x, z: P.mall.z - 18, y: BASE + 2.4, hint: 'Above the mall fountain' },
    { ...P.hallIn, y: BASE + 1.3, hint: 'Inside City Hall' },
    { x: P.museumIn.x - 6, z: P.museumIn.z - 6, y: BASE + 2.4, hint: 'Museum, on the treasure pedestal' },
    { x: W.rooms.find(r => r.kind === 'police').x, z: W.rooms.find(r => r.kind === 'police').z, y: BASE + 1.3, hint: 'Inside the Police Station' },
    { ...P.showroom, y: BASE + 1.3, hint: 'Redline Showroom' },
    { x: house.x + 2, z: house.z, y: BASE + 1.3, hint: 'Inside a house in the suburbs' },
    { x: P.plaza.x, z: P.plaza.z - 26, y: BASE + 7, hint: 'Jump the skate plaza ramp' },
    { x: P.food.x, z: P.food.z, y: BASE + 8, hint: 'On the giant hot dog' },
    { x: W.labels.find(l => l.kind === 'park').x + 12, z: W.labels.find(l => l.kind === 'park').z - 10, y: BASE + 1.3, hint: 'In a park pond' },
    { x: 0, z: 0, y: BASE + 1.3, hint: 'The very middle of Downtown' },
    { x: -400, z: -400, y: BASE + 1.3, hint: 'Downtown corner' },
    // Beach and sea
    { ...P.pierEnd, y: 3.4 + 1.3, hint: 'End of the pier' },
    onGround(W, W.pier.x, W.pier.z0 + 80, 1.3, -1), // under the pier
    { ...P.shipIn, y: P.shipIn.y + 1.3, hint: 'Inside the sunken ship' },
    { ...P.shipDeck, y: P.shipDeck.y + 1.3, hint: 'On the sunken ship deck' },
    { ...P.coral, y: P.coral.y + 1.5, hint: 'Coral reef' },
    along(W, 'tube', 0.5), along(W, 'tube', 0.8),
    onGround(W, P.lighthouse.x - 8, P.lighthouse.z, 1.3),
    onGround(W, ISLAND.x - 60, ISLAND.z + 60, 1.3),
    onGround(W, 420, coastZ(420) + 10, 1.3, 6),
    onGround(W, 700, 1350, 1.5), onGround(W, -500, 1100, 1.5),
    // Lake, forest, mountains
    { x: LAKE.x, z: LAKE.z, y: LAKE.level - 5, hint: 'Bottom of Mirror Lake' },
    { x: W.poi.dock.x - 30, z: W.poi.dock.z, y: LAKE.level + 2.2, hint: 'End of the dock' },
    { ...P.forest, y: P.forest.y + 1.3, hint: 'Deep in the Pine Forest' },
    onGround(W, -1100, -700, 1.3),
    { x: P.summit.x + 10, z: P.summit.z + 10, y: P.summit.y + 1.4, hint: 'Summit flag' },
    { x: P.cabin.x, z: P.cabin.z, y: P.cabin.y + 1.3, hint: 'Summit Cabin' },
    { x: sk.x + Math.sin(sk.a) * (sk.len / 2 + 30), z: sk.z + Math.cos(sk.a) * (sk.len / 2 + 30), y: sk.y1 + 6, hint: 'Fly off the ski jump' },
    { ...P.caveEnd, y: P.caveEnd.y + 1.3, hint: 'Crystal Cave' },
    ...W.tunnels.filter(t => t.r.id === 'north').slice(0, 1).map(t => ({ x: t.r.xs[(t.i0 + t.i1) >> 1], z: t.r.zs[(t.i0 + t.i1) >> 1], y: t.r.ys[(t.i0 + t.i1) >> 1] + 1.4 })),
    // Desert and volcano
    { ...P.canyon, y: P.canyon.y + 1.3 },
    { ...P.gasIn, y: P.gasIn.y + 1.3, hint: 'Inside Gas & Snacks' },
    { x: W.poi.lab.x + 12, z: W.poi.lab.z, y: W.poi.lab.y + 1.3, hint: 'Volcano Lab' },
    { ...P.rim, y: P.rim.y + 1.3, hint: 'Rim of Mount Ember' },
    onGround(W, VOLCANO.x + VOLCANO.crater + 4, VOLCANO.z, 1.3),
    onGround(W, 1350, -100, 1.3), onGround(W, 1250, 400, 1.3),
    along(W, 'volcano', 0.5),
    along(W, 'ne', 0.6),
    // Airport and stunt park
    onGround(W, W.runway.x0 + 10, W.runway.z, 1.3),
    { x: W.hangars[1].x, z: W.hangars[1].z, y: BASE + 1.3, hint: 'Inside a hangar' },
    onGround(W, W.poi.tower.x + 8, W.poi.tower.z, 1.3),
    { x: L.x + Math.cos(L.heading) * L.shift / 2, z: L.z - Math.sin(L.heading) * L.shift / 2, y: L.y + L.r * 2 - 0.5, hint: 'Top of the loop-the-loop' },
    { x: -930, z: 520, y: BASE + 16, hint: 'Mega ramp, way up high' },
    { x: -1100, z: W.poi.stunt.z - 112, y: BASE + 9, hint: 'Above a quarter pipe' },
    onGround(W, -1450, 0, 1.3), onGround(W, -800, 800, 1.3),
  ]
  return S.map((s, k) => ({ ...s, id: k }))
}

// cars waiting around the world to be borrowed
export function parkedCars(W) {
  const P = W.poi, po = W.rooms.find(r => r.kind === 'police'), sh = W.rooms.find(r => r.kind === 'showroom'), hs = W.houses
  return [
    { car: 'police', x: po.x - 8, z: po.z + 20, heading: 0 }, { car: 'police', x: po.x + 8, z: po.z + 20, heading: 0 },
    { car: 'super', x: sh.x - 12, z: sh.z - 4, heading: 0.6 }, { car: 'hyper', x: sh.x + 12, z: sh.z - 4, heading: -0.6 }, { car: 'void', x: sh.x, z: sh.z - 12, heading: 0 },
    { car: 'muscle', x: W.garage.x - 15, z: W.garage.z - 20, y: W.garage.Y[1], heading: Math.PI / 2 },
    { car: 'cart', x: P.mall.x + 12, z: P.mall.z, heading: 0 },
    { car: 'hotdog', x: P.food.x + 10, z: P.food.z + 8, heading: Math.PI },
    { car: 'couch', x: hs[1].x, z: hs[1].z + 9, heading: Math.PI / 2 },
    { car: 'hatch', x: -300, z: 12, heading: Math.PI / 2 },
    { car: 'hover', x: 60, z: coastZ(60) - 6, heading: 0 }, { car: 'shark', x: -60, z: coastZ(-60) - 30, heading: 0 },
    { car: 'rocket', x: W.hangars[0].x, z: W.hangars[0].z, heading: Math.PI }, { car: 'tank', x: W.hangars[2].x, z: W.hangars[2].z, heading: Math.PI },
    { car: 'glitch', x: P.caveEnd.x - 6, z: P.caveEnd.z + 6, heading: -Math.PI / 2 },
    { car: 'truck', x: P.gas.x + 14, z: P.gas.z + 10, heading: -Math.PI / 2 },
    { car: 'rally', x: P.dock.x + 12, z: P.dock.z + 6, heading: Math.PI / 2 },
    { car: 'gt', x: P.summit.x - 6, z: P.summit.z + 12, heading: 0 },
  ].map(p => ({ ...p, y: p.y ?? W.ground(p.x, p.z, 1e9).h }))
}

// ── challenges ──
const roadCheckpoints = (W, id, every = 22, from = 0, to = 1) => { const r = road(W, id), out = []; const a = Math.round(from * (r.n - 1)), b = Math.round(to * (r.n - 1)); for (let i = a; i <= b; i += every) out.push({ x: r.xs[i], z: r.zs[i], y: r.ys[i] }); const l = out[out.length - 1]; if (l.x !== r.xs[b]) out.push({ x: r.xs[b], z: r.zs[b], y: r.ys[b] }); return out }
const pathLen = cps => cps.reduce((s, p, k) => s + (k ? Math.hypot(p.x - cps[k - 1].x, p.z - cps[k - 1].z) : 0), 0)
export function makeChallenges(W) {
  const city = [[0, 400], [-200, 400], [-400, 400], [-400, 100], [-400, -200], [-100, -200], [-100, -400], [200, -400], [400, -400], [400, -100], [200, -100], [200, 200], [400, 300], [400, 400], [100, 400]].map(([x, z]) => ({ x, z, y: BASE }))
  const runway = [{ x: W.runway.x1 - 20, z: W.runway.z, y: BASE }, { x: W.runway.x0 + 30, z: W.runway.z, y: BASE }, { x: -1300, z: 100, y: BASE }, { x: -700, z: 120, y: BASE }, { x: -700, z: -60, y: BASE }]
  const races = [
    { id: 'r-city', name: 'Downtown Dash', cps: city },
    { id: 'r-mountain', name: 'Mountain Climb', cps: roadCheckpoints(W, 'north', 24) },
    { id: 'r-desert', name: 'Canyon Run', cps: roadCheckpoints(W, 'east', 20) },
    { id: 'r-volcano', name: 'Volcano Spiral', cps: roadCheckpoints(W, 'volcano', 28) },
    { id: 'r-coast', name: 'Coast & Tube', cps: [...roadCheckpoints(W, 'beach', 20, 0, 0.62), ...roadCheckpoints(W, 'tube', 25).slice(1)] },
    { id: 'r-airport', name: 'Runway Rush', cps: runway },
  ].map(r => { const len = pathLen(r.cps); return { ...r, type: 'race', start: r.cps[0], heading: Math.atan2(r.cps[1].x - r.cps[0].x, r.cps[1].z - r.cps[0].z), medals: [len / 36, len / 29, len / 22], icon: '🏁' } })
  const trap = (id, name, x, z, kmh) => ({ id, name, type: 'trap', at: { x, z, y: W.ground(x, z, 1e9).h }, medals: [kmh, kmh * 0.85, kmh * 0.7], icon: '📸' })
  const er = road(W, 'east'), br = road(W, 'beach'), nr = road(W, 'north')
  const traps = [
    trap('t-runway', 'Runway Radar', -900, W.runway.z, 280),
    trap('t-beach', 'Beach Road Camera', br.xs[br.n >> 1], br.zs[br.n >> 1], 200),
    trap('t-canyon', 'Canyon Camera', er.xs[Math.round(er.n * 0.7)], er.zs[Math.round(er.n * 0.7)], 210),
    trap('t-forest', 'Forest Camera', nr.xs[Math.round(nr.n * 0.17)], nr.zs[Math.round(nr.n * 0.17)], 170),
    trap('t-city', 'Boulevard Camera', 400, 0, 190),
  ]
  const jump = (id, name, x, z, heading, best) => ({ id, name, type: 'jump', start: { x, z, y: W.ground(x, z, 1e9).h }, heading, medals: [best, best * 0.75, best * 0.5], icon: '🛫' })
  const jumps = [
    jump('j-mega', 'Mega Ramp', -1090, 520, Math.PI / 2, 120),
    jump('j-ski', 'Ski Jump', W.poi.skiTop.x, W.poi.skiTop.z, W.ski.a, 90),
    jump('j-kicker', 'Big Kicker', -1235, 410, Math.PI / 2, 70),
    jump('j-plaza', 'Skate Plaza', W.poi.plaza.x - 40, W.poi.plaza.z, Math.PI / 2, 25),
  ]
  const del = (id, name, from, to, item) => { const d = Math.hypot(to.x - from.x, to.z - from.z); return { id, name, type: 'delivery', start: from, to, item, limit: Math.round(d / 17 + 35), medals: [d / 34, d / 26, d / 20], icon: '📦' } }
  const P = W.poi, h = W.houses[9]
  const deliveries = [
    del('d-pizza', 'Hot Dog Delivery', { ...P.food, y: BASE }, { x: h.door.x, z: h.door.z, y: BASE }, '🌭'),
    del('d-fuel', 'Fuel Run', { ...P.gas }, { ...P.airport }, '⛽'),
    del('d-ice', 'Ice Cream Rush', { x: P.cabin.x + 10, z: P.cabin.z, y: P.cabin.y }, { ...P.beach }, '🍦'),
  ]
  return [...races, ...traps, ...jumps, ...deliveries]
}

// ── quests ──
export function makeQuests(W) {
  const P = W.poi, V = VOLCANO
  const rimPts = [0.4, 2.5, 4.4].map(a => { const x = V.x + Math.cos(a) * (V.crater + 6), z = V.z + Math.sin(a) * (V.crater + 6); return { x, z, y: W.ground(x, z, 1e9).h } })
  const npcAt = (p, dx = 0, dz = 0) => ({ x: p.x + dx, z: p.z + dz, y: W.ground(p.x + dx, p.z + dz, (p.y ?? BASE) + 2).h })
  return [
    { id: 'q-cat', title: 'Whiskers on the Roof', giver: { name: 'Mayor Moneybags', look: { shirt: 0x2a2a2a, pants: 0x1a1a1a, hat: 'top', coat: 0x3a1a4a }, ...npcAt(P.hall, 6, 2) }, reward: 50,
      steps: [
        { type: 'talk', say: 'Oh dear, oh dear! My cat Whiskers climbed all the way to the ROOF of the parking garage! Please bring her back!' },
        { type: 'goto', at: { ...P.garageRoof, y: W.garage.Y[4] }, r: 6, text: 'Get Whiskers from the parking garage roof', pickup: 'cat', got: 'You picked up Whiskers! Meow!' },
        { type: 'return', text: 'Bring Whiskers back to the Mayor', say: 'WHISKERS! You found her! Thank you! Here, take this.' },
      ] },
    { id: 'q-treasure', title: 'Captain Barnacle\'s Treasure', giver: { name: 'Captain Barnacle', look: { shirt: 0xf2f2f2, pants: 0x1a2a5a, hat: 'sailor', hair: 0xdddddd }, ...npcAt({ x: W.pier.x + 9, z: W.pier.z0 - 18 }) }, reward: 100,
      steps: [
        { type: 'talk', say: 'Arr! Long ago I hid my treasure map in the Crystal Cave, high in the mountains. Fetch it for me, matey!' },
        { type: 'goto', at: P.caveEnd, r: 10, text: 'Find the treasure map in the Crystal Cave', pickup: 'map', got: 'You found the treasure map! X marks the spot… the sunken ship!' },
        { type: 'goto', at: P.shipIn, r: 6, text: 'Dive down to the sunken ship and grab the chest', pickup: 'chest', got: 'Treasure chest! It\'s heavy…' },
        { type: 'goto', at: P.museumIn, r: 8, text: 'Take the treasure to the Museum', say: 'A real pirate chest! It will be the star of the Museum. Captain Barnacle says thank you!', drop: true },
      ] },
    { id: 'q-volcano', title: 'Volcano Science', giver: { name: 'Dr. Ash', look: { shirt: 0x3a8a5a, coat: 0xf2f2f2, hair: 0xd8d8d8 }, ...npcAt(P.lab) }, reward: 80,
      steps: [
        { type: 'talk', say: 'Mount Ember is rumbling! Put my three sensors around the crater rim so we know when it will erupt.' },
        { type: 'visit', pts: rimPts, r: 7, text: 'Place the sensors on the volcano rim' },
        { type: 'escape', to: P.lab, r: 14, time: 100, text: 'ERUPTION! Get back to the lab before time runs out!', eruption: true },
        { type: 'return', text: 'Tell Dr. Ash', say: 'You made it! And the sensors worked perfectly. You\'re a real scientist!' },
      ] },
    { id: 'q-fuel', title: 'Pilot Penny Needs Fuel', giver: { name: 'Pilot Penny', look: { shirt: 0xf2f2f2, pants: 0x1a1a2a, hat: 'pilot', hair: 0x8a4a1a }, ...npcAt(W.planes[1], 10, 6) }, reward: 80,
      steps: [
        { type: 'talk', say: 'My plane is out of fuel and I have to fly in 3 minutes! Grab a fuel can from Gas & Snacks out in the desert!' },
        { type: 'goto', at: P.gasIn, r: 6, text: 'Get a fuel can from Gas & Snacks', pickup: 'fuel', got: 'Fuel can! Now hurry back!', timer: 180 },
        { type: 'return', text: 'Bring the fuel to Pilot Penny', say: 'Fuelled up! Watch me take off! Thank you!', plane: true },
      ] },
    { id: 'q-puppy', title: 'Lost Puppy', giver: { name: 'Lily', look: { shirt: 0xff6ad5, pants: 0x5a3a8a, hair: 0xe8c040 }, ...npcAt(P.dock) }, reward: 50,
      steps: [
        { type: 'talk', say: 'My puppy Biscuit ran off into the Pine Forest! Can you find him? He\'s brown and fluffy.' },
        { type: 'goto', at: P.forest, r: 7, text: 'Find Biscuit in the Pine Forest', pickup: 'puppy', got: 'Biscuit! Woof woof!' },
        { type: 'return', text: 'Bring Biscuit back to Lily', say: 'BISCUIT!! Thank you thank you thank you!' },
      ] },
    { id: 'q-stunts', title: 'Stunt School', giver: { name: 'Turbo Tess', look: { shirt: 0xff8a2a, pants: 0x1a1a1a, hat: 'helmet', helmetColor: 0x29c4ff }, ...npcAt(P.stunt, 10, 0) }, reward: 100,
      steps: [
        { type: 'talk', say: 'Wanna be a stunt driver? Do the loop-the-loop, a BIG jump off the mega ramp, and fly off the ski jump on Frost Peak!' },
        { type: 'stunts', need: ['loop', 'mega', 'ski'], text: 'Stunts: loop-the-loop · mega ramp jump · ski jump' },
        { type: 'return', text: 'Show Turbo Tess', say: 'WHOA! You\'re a natural! Welcome to the stunt team!' },
      ] },
    { id: 'q-race', title: 'Race Racer Rex', giver: { name: 'Racer Rex', look: { shirt: 0xb3110e, pants: 0x1a1a1a, hat: 'helmet', helmetColor: 0xb3110e }, ...npcAt(P.showroom, 0, 26) }, reward: 150,
      steps: [
        { type: 'talk', say: 'Think you\'re fast? Race me from here to the TOP of Frost Peak. Last one there is a slow snail!' },
        { type: 'race', text: 'Beat Racer Rex to the top of Frost Peak!' },
        { type: 'talk', at: P.summit, say: 'No way… you beat me! OK, you\'re the fastest driver in town.' },
      ] },
    { id: 'q-police', title: 'Catch Slick Vinnie', giver: { name: 'Officer Bark', look: { shirt: 0x1a2a5a, pants: 0x1a1a2a, hat: 'police' }, ...npcAt(P.police, 12, 0) }, reward: 100,
      steps: [
        { type: 'talk', say: 'Slick Vinnie just stole a car! He\'s driving around town. Ram his car 4 times to stop him! Take a police car if you like.' },
        { type: 'chase', text: 'Ram Slick Vinnie\'s black car 4 times!' },
        { type: 'return', text: 'Go back to Officer Bark', say: 'You caught him! You should join the force!' },
      ] },
  ]
}

// the way Racer Rex drives: city streets then the mountain road
export function rexPath(W) {
  const sh = W.rooms.find(r => r.kind === 'showroom')
  const pts = [{ x: sh.x, z: sh.z + 32 }, { x: sh.x, z: sh.z + 50 }, { x: 100, z: -100 }, { x: 100, z: -300 }, { x: 100, z: -400 }, { x: 0, z: -400 }]
  const r = road(W, 'north')
  for (let i = 0; i < r.n; i += 3) pts.push({ x: r.xs[i], z: r.zs[i] })
  return pts
}
