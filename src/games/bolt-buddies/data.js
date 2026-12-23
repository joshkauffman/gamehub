// ── Bolt Buddies: everything you can be, build, find and fight ──
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
export const TILE = 32
export const MAIN = 128 // the island part of the map is MAIN x MAIN tiles; hidden rooms live off to the east

// tiles
export const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, FOREST: 4, DIRT: 5, SNOW: 6, DESERT: 7, ROCK: 8, JUNK: 9, FLOOR: 10, CAVE: 11, ROOMWALL: 12, VOID: 13, BRIDGE: 14 }
export const SOLID_TILE = new Set([T.ROCK, T.ROOMWALL, T.VOID])

export const KIDS = [
  { id: 'fox', name: 'Fox', emoji: '🦊', shirt: '#2f6fe0' },
  { id: 'bunny', name: 'Bunny', emoji: '🐰', shirt: '#ff6ad5' },
  { id: 'raccoon', name: 'Raccoon', emoji: '🦝', shirt: '#7bd13a' },
  { id: 'cat', name: 'Cat', emoji: '🐱', shirt: '#ff8a3d' },
  { id: 'panda', name: 'Panda', emoji: '🐼', shirt: '#d82a1a' },
  { id: 'tiger', name: 'Tiger', emoji: '🐯', shirt: '#8a5cff' },
  { id: 'frog', name: 'Frog', emoji: '🐸', shirt: '#f2c230' },
  { id: 'bear', name: 'Bear', emoji: '🐻', shirt: '#29c4ff' },
]

export const RES = {
  wood: { icon: '🪵', name: 'Wood' }, stone: { icon: '🪨', name: 'Stone' }, scrap: { icon: '⚙️', name: 'Scrap' },
  battery: { icon: '🔋', name: 'Batteries' }, berry: { icon: '🍓', name: 'Berries' },
}
// localhost: everything is free
export const canPay = (inv, cost) => UNLOCK_ALL || Object.entries(cost).every(([k, n]) => (inv[k] || 0) >= n)
export const pay = (inv, cost) => { if (UNLOCK_ALL) return; for (const [k, n] of Object.entries(cost)) inv[k] -= n }
export const costText = (cost) => Object.entries(cost).map(([k, n]) => `${n} ${RES[k]?.icon || k}`).join(' ')

// things you can build at your base (size in tiles)
export const BUILDINGS = {
  workbench: { name: 'Robot Workbench', icon: '🛠️', size: 2, hp: 60, cost: { wood: 8, stone: 4 }, desc: 'Build robot buddies here.' },
  house: { name: 'House', icon: '🏠', size: 2, hp: 80, cost: { wood: 15, stone: 8 }, desc: 'Heals you, and you wake up here if you get knocked out.' },
  lab: { name: 'Monster Lab', icon: '🧪', size: 2, hp: 60, cost: { wood: 12, scrap: 10 }, desc: 'Mix animal parts into new monster friends.' },
  garage: { name: 'Garage', icon: '🚗', size: 2, hp: 60, cost: { wood: 10, scrap: 14 }, desc: 'Build a go-kart, a boat or a helicopter.' },
  pad: { name: 'Rocket Pad', icon: '🚀', size: 3, hp: 200, cost: { stone: 20, scrap: 20 }, desc: 'Bring all 5 rocket pieces here to build your rocket!' },
  wall: { name: 'Wall', icon: '🧱', size: 1, hp: 40, cost: { stone: 2 }, desc: 'Keeps bad robots out.' },
  turret: { name: 'Zap Turret', icon: '🗼', size: 1, hp: 40, cost: { scrap: 8, battery: 1 }, desc: 'Zaps bad guys that come near.' },
  garden: { name: 'Berry Garden', icon: '🌱', size: 1, hp: 20, cost: { wood: 4 }, desc: 'Grows berries. Berries heal you.' },
  lamp: { name: 'Lamp', icon: '💡', size: 1, hp: 15, cost: { scrap: 2 }, desc: 'Pretty light for your town.' },
  flag: { name: 'Flag', icon: '🚩', size: 1, hp: 15, cost: { wood: 2 }, desc: 'Your town flag!' },
  fountain: { name: 'Fountain', icon: '⛲', size: 2, hp: 40, cost: { stone: 12 }, desc: 'Makes your town look fancy.' },
}
export const BUILD_ORDER = ['workbench', 'house', 'lab', 'garage', 'pad', 'wall', 'turret', 'garden', 'lamp', 'flag', 'fountain']

// robot parts (golden ones only come from secret treasure)
export const PARTS = {
  head: [
    { id: 'basic', name: 'Bolt Head', cost: { scrap: 3 }, desc: 'A friendly face.' },
    { id: 'scanner', name: 'Scanner Head', cost: { scrap: 6, battery: 1 }, desc: 'Finds hidden dig spots and secrets near it.' },
    { id: 'laser', name: 'Laser Eyes', cost: { scrap: 8, battery: 1 }, desc: 'Shoots lasers at bad guys.' },
    { id: 'golden', name: 'Golden Head', golden: true, desc: 'Scans AND shoots golden lasers!' },
  ],
  body: [
    { id: 'box', name: 'Box Body', cost: { scrap: 4 }, desc: 'Plain and sturdy.' },
    { id: 'tank', name: 'Tank Body', cost: { scrap: 8, stone: 6 }, desc: 'Lots of health.' },
    { id: 'carrier', name: 'Carrier Body', cost: { scrap: 6, wood: 6 }, desc: 'Carries home extra stuff it collects.' },
    { id: 'golden', name: 'Golden Body', golden: true, desc: 'Super tough and carries double.' },
  ],
  legs: [
    { id: 'wheels', name: 'Wheels', cost: { scrap: 3 }, desc: 'Zoom!' },
    { id: 'spider', name: 'Spider Legs', cost: { scrap: 5 }, desc: 'Creepy-crawly and quick.' },
    { id: 'treads', name: 'Tank Treads', cost: { scrap: 6, stone: 4 }, desc: 'Slow but super strong.' },
    { id: 'golden', name: 'Golden Jets', golden: true, desc: 'Flies over water to keep up with you!' },
  ],
  arm: [
    { id: 'claw', name: 'Grabber Claw', cost: { scrap: 3 }, desc: 'Chops trees and mines rocks for you.' },
    { id: 'blaster', name: 'Blaster Arm', cost: { scrap: 8, battery: 1 }, desc: 'Blasts bad guys.' },
    { id: 'drill', name: 'Drill Arm', cost: { scrap: 6, battery: 1 }, desc: 'Digs up hidden treasure spots.' },
    { id: 'golden', name: 'Golden Hammer', golden: true, desc: 'Gathers super fast AND bonks bad guys.' },
  ],
}
export const partOf = (slot, id) => PARTS[slot].find(p => p.id === id)
export function robotStats(r) {
  const s = { hp: 10, speed: 1, gather: 0, shoot: 0, melee: 0, scan: 0, dig: 0, fly: false, carry: 1 }
  if (r.head === 'scanner') s.scan = 1
  if (r.head === 'laser') s.shoot = 2
  if (r.head === 'golden') { s.scan = 1; s.shoot = 3 }
  if (r.body === 'tank') s.hp = 22
  if (r.body === 'carrier') s.carry = 2
  if (r.body === 'golden') { s.hp = 26; s.carry = 2 }
  if (r.legs === 'wheels') s.speed = 1.25
  if (r.legs === 'spider') s.speed = 1.15
  if (r.legs === 'treads') { s.speed = 0.8; s.hp += 8 }
  if (r.legs === 'golden') { s.speed = 1.3; s.fly = true }
  if (r.arm === 'claw') s.gather = 1
  if (r.arm === 'blaster') s.shoot = Math.max(s.shoot, 2)
  if (r.arm === 'drill') { s.dig = 1; s.gather = 0.5 }
  if (r.arm === 'golden') { s.gather = 2; s.melee = 3 }
  return s
}
export const robotCost = (r) => { const c = {}; for (const slot of ['head', 'body', 'legs', 'arm']) { const p = partOf(slot, r[slot]); if (p.cost) for (const [k, n] of Object.entries(p.cost)) c[k] = (c[k] || 0) + n } return c }

// animals: scan them to get their parts for the Monster Lab
// head = attack, body = health, legs = speed (+ swim / fly)
export const ANIMALS = [
  { id: 'fox', name: 'Fox', emoji: '🦊', color: '#e8772a', biome: 'forest', head: { dmg: 2, name: 'Fox Bite' }, body: 7, legs: { speed: 1.15 } },
  { id: 'bunny', name: 'Bunny', emoji: '🐰', color: '#f2ece4', biome: 'grass', head: { dmg: 1, name: 'Nibble' }, body: 5, legs: { speed: 1.45 } },
  { id: 'bear', name: 'Bear', emoji: '🐻', color: '#8a5a32', biome: 'forest', head: { dmg: 3, name: 'Bear Chomp' }, body: 14, legs: { speed: 0.85 } },
  { id: 'frog', name: 'Frog', emoji: '🐸', color: '#5ab83a', biome: 'grass', head: { dmg: 2, range: 3, name: 'Tongue Zap' }, body: 6, legs: { speed: 1.05, swim: true } },
  { id: 'owl', name: 'Owl', emoji: '🦉', color: '#a87a4a', biome: 'forest', head: { dmg: 2, name: 'Peck' }, body: 5, legs: { speed: 1.1, fly: true } },
  { id: 'deer', name: 'Deer', emoji: '🦌', color: '#b8824a', biome: 'grass', head: { dmg: 3, name: 'Antler Bonk' }, body: 8, legs: { speed: 1.35 } },
  { id: 'croc', name: 'Crocodile', emoji: '🐊', color: '#4a7a3a', biome: 'sand', head: { dmg: 4, name: 'Croc Chomp' }, body: 11, legs: { speed: 0.85, swim: true } },
  { id: 'penguin', name: 'Penguin', emoji: '🐧', color: '#2a2a34', biome: 'snow', head: { dmg: 1, name: 'Snowball', range: 4 }, body: 8, legs: { speed: 0.95, swim: true } },
  { id: 'lizard', name: 'Lizard', emoji: '🦎', color: '#7ac83a', biome: 'desert', head: { dmg: 2, name: 'Lizard Lick' }, body: 6, legs: { speed: 1.25 } },
  { id: 'turtle', name: 'Turtle', emoji: '🐢', color: '#5a9a4a', biome: 'sand', head: { dmg: 1, name: 'Shell Bump' }, body: 18, legs: { speed: 0.6, swim: true } },
  { id: 'unicorn', name: 'Unicorn', emoji: '🦄', color: '#f2d8ff', secret: true, head: { dmg: 4, range: 5, name: 'Rainbow Beam' }, body: 12, legs: { speed: 1.5 } },
  { id: 'dragon', name: 'Dragon', emoji: '🐉', color: '#3ab85a', secret: true, head: { dmg: 5, range: 4, name: 'Fire Breath' }, body: 16, legs: { speed: 1.15, fly: true } },
  { id: 'octopus', name: 'Octopus', emoji: '🐙', color: '#d85a8a', secret: true, head: { dmg: 3, range: 4, name: 'Ink Blast' }, body: 10, legs: { speed: 1.05, swim: true } },
  { id: 'trex', name: 'T-Rex', emoji: '🦖', color: '#5a8a3a', secret: true, head: { dmg: 6, name: 'MEGA CHOMP' }, body: 20, legs: { speed: 1.0 } },
]
export const animal = (id) => ANIMALS.find(a => a.id === id)
export function monsterStats(m) {
  const h = animal(m.head), b = animal(m.body), l = animal(m.legs)
  return { hp: b.body + 4, dmg: h.head.dmg, range: h.head.range || 0, attack: h.head.name, speed: l.legs.speed, swim: !!l.legs.swim, fly: !!l.legs.fly }
}
export const MONSTER_COST = { berry: 3, scrap: 4 }
export function monsterName(m) {
  const a = animal(m.head).name, b = animal(m.body).name, c = animal(m.legs).name
  const cut = (s, end) => (end ? s.slice(Math.floor(s.length / 2)) : s.slice(0, Math.ceil(s.length / 2)))
  if (m.head === m.body && m.body === m.legs) return `Super ${a}`
  return (cut(a, false) + cut(b, true)).replace(/^\w/, c2 => c2.toUpperCase()) + (c !== a && c !== b ? `-${c.slice(0, 3).toLowerCase()}` : '')
}

export const VEHICLES = {
  kart: { name: 'Go-Kart', icon: '🏎️', cost: { wood: 6, scrap: 12 }, desc: 'Drive super fast on land. Rams bad robots!', land: true, speed: 9 },
  boat: { name: 'Boat', icon: '⛵', cost: { wood: 20, scrap: 6 }, desc: 'Sail across the sea to other islands.', water: true, speed: 7 },
  copter: { name: 'Helicopter', icon: '🚁', cost: { scrap: 30, battery: 4 }, desc: 'Fly over EVERYTHING: water, cliffs, walls.', fly: true, speed: 8 },
}

export const ENEMIES = {
  rustbot: { name: 'Rustbot', hp: 6, dmg: 1, speed: 2.4, range: 0, drops: { scrap: 3 }, color: '#b8642a' },
  zapbot: { name: 'Zapbot', hp: 5, dmg: 1, speed: 2.0, range: 6, drops: { scrap: 2 }, battery: 0.35, color: '#e8c030' },
  goo: { name: 'Goo Blob', hp: 8, dmg: 1, speed: 1.4, range: 0, drops: { berry: 1 }, color: '#5ad84a', splits: true },
  spiker: { name: 'Spikeball', hp: 4, dmg: 1, speed: 3.4, range: 0, drops: { scrap: 2 }, color: '#a84ad8' },
  goolet: { name: 'Little Goo', hp: 3, dmg: 1, speed: 2.2, range: 0, drops: {}, color: '#7ae86a', small: true },
}
export const BOSS = { name: 'THE JUNK KING', hp: 220 }

export const PIECES = [
  { id: 'nose', name: 'Nose Cone', icon: '🔺', hint: 'Hidden in a cave room. Look for a dark cave in the cliffs!' },
  { id: 'engine', name: 'Engine', icon: '🔥', hint: 'On an island out at sea. You\'ll need a boat (build a Garage).' },
  { id: 'tank', name: 'Fuel Tank', icon: '🛢️', hint: 'Locked in the stone vault. Find and press the 3 red buttons!' },
  { id: 'fins', name: 'Fins', icon: '🪽', hint: 'Inside the bad robots\' fortress. Bring friends!' },
  { id: 'panel', name: 'Control Panel', icon: '🎛️', hint: 'The Junk King has it. Beat him!' },
]

export const MYSTERY = [
  { id: 'rainbow', text: '🌈 RAINBOW WORLD!' }, { id: 'giant', text: '🦖 You turned GIANT!' }, { id: 'tiny', text: '🐜 You shrank to TINY!' },
  { id: 'ducks', text: '🦆 DUCK PARADE!' }, { id: 'speed', text: '⚡ SUPER SPEED!' }, { id: 'treasure', text: '💎 It rained treasure!' },
  { id: 'teleport', text: '🌀 WHOOSH! Teleported!' }, { id: 'snow', text: '❄️ It\'s snowing!' }, { id: 'party', text: '🎉 PARTY TIME!' },
  { id: 'moon', text: '🌙 Moon jump! Everything floats!' },
]
