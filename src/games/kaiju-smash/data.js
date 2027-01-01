// ── Kaiju Smash: the monsters, their parts, powers and the army's giant robot ──

// build a monster out of parts. Every monster (even the ready-made ones) is just a set of parts.
export const PARTS = {
  head: {
    lizard: { name: 'Lizard Head', breath: 'atomic' },
    ape: { name: 'Ape Head', breath: 'roar' },
    shark: { name: 'Shark Head', breath: 'water' },
    robot: { name: 'Robot Head', breath: 'laser' },
    bug: { name: 'Bug Head', breath: 'goo' },
  },
  body: { chunky: { name: 'Chunky' }, tall: { name: 'Tall' }, crawler: { name: 'Four Legs' } },
  arms: { claws: { name: 'Claws', punch: 1 }, fists: { name: 'Big Fists', punch: 1.3 }, tiny: { name: 'Tiny Arms', punch: 0.8 }, pincers: { name: 'Crab Pincers', punch: 1.15 } },
  tail: { spiky: { name: 'Spiky Tail' }, long: { name: 'Long Tail' }, club: { name: 'Club Tail' }, none: { name: 'No Tail' } },
  back: { spines: { name: 'Glowing Spines' }, plates: { name: 'Back Plates' }, fur: { name: 'Shaggy Fur' }, wings: { name: 'Bat Wings' }, none: { name: 'Nothing' } },
}
export const COLORS = ['#3a6a4a', '#5a4a3a', '#2a4a7a', '#8a2a3a', '#6a3a8a', '#c88a2a', '#3a3a4a', '#2a8a8a']
export const GLOWS = ['#5ad8ff', '#8aff5a', '#ff5a3a', '#ffd84a', '#ff5aff', '#ffffff']

// what each special attack does: breath beams you hold, or the ape's car throw, or the lizard's spin
export const SPECIALS = {
  atomic: { name: 'Atomic Breath', desc: 'A glowing beam that melts through buildings.' },
  water: { name: 'Water Cannon', desc: 'A blast of sea water that knocks things over.' },
  laser: { name: 'Eye Lasers', desc: 'Zappy lasers from your robot eyes.' },
  goo: { name: 'Goo Spit', desc: 'Sticky green goo that slimes the army.' },
  roar: { name: 'Throw a Car', desc: 'Grab the closest car or tank and THROW it!' },
  spin: { name: 'Tail Spin', desc: 'Spin around with your tail out and smash everything.' },
  freeze: { name: 'Freeze Breath', desc: 'An icy blast that freezes the army solid and slows other monsters.' },
  fire: { name: 'Lava Breath', desc: 'A blast of red-hot lava fire!' },
}
export const MONSTERS = {
  titanor: { name: 'Titanor', title: 'King of the Monsters', desc: 'A towering atomic monster with glowing back spikes. Its atomic breath melts buildings!', parts: { head: 'lizard', body: 'tall', arms: 'claws', tail: 'spiky', back: 'spines' }, color: '#3a5a4a', glow: '#5ad8ff', special: 'atomic', hp: 120, speed: 1 },
  grumbo: { name: 'Grumbo', title: 'the Giant Ape', desc: 'Super strong! Climbs on buildings, pounds the ground, and throws cars.', parts: { head: 'ape', body: 'chunky', arms: 'fists', tail: 'none', back: 'fur' }, color: '#4a3428', glow: '#ff9a3a', special: 'roar', hp: 110, speed: 1.15 },
  scuttle: { name: 'Scuttle', title: 'the Speedy Lizard', desc: 'A super fast four-legged lizard. Spin your tail to flatten the army!', parts: { head: 'lizard', body: 'crawler', arms: 'claws', tail: 'long', back: 'plates' }, color: '#5a7a2a', glow: '#ffd84a', special: 'spin', hp: 95, speed: 1.5 },
}
Object.assign(MONSTERS, {
  chompjaw: { name: 'Chompjaw', title: 'the Land Shark', desc: 'A giant shark that learned to walk! Big crab pincers and a water cannon.', parts: { head: 'shark', body: 'tall', arms: 'pincers', tail: 'long', back: 'plates' }, color: '#3a6a9a', glow: '#5ab8ff', special: 'water', hp: 115, speed: 1.1 },
  mecharex: { name: 'Mecha-Rex', title: 'the Robot Dinosaur', desc: 'Half robot, half T-rex. Tiny arms, huge lasers!', parts: { head: 'robot', body: 'tall', arms: 'tiny', tail: 'spiky', back: 'plates' }, color: '#7a7a88', glow: '#ff3a3a', special: 'laser', hp: 130, speed: 0.95 },
  buzzbomb: { name: 'Buzzbomb', title: 'the Giant Bug', desc: 'A speedy four-legged bug with wings. Spits sticky goo!', parts: { head: 'bug', body: 'crawler', arms: 'claws', tail: 'club', back: 'wings' }, color: '#c88a2a', glow: '#8aff5a', special: 'goo', hp: 100, speed: 1.45 },
  frostfang: { name: 'Frostfang', title: 'the Ice Yeti', desc: 'A snowy giant with freezing breath. Unlock him by beating Frostbite Falls!', parts: { head: 'ape', body: 'chunky', arms: 'fists', tail: 'none', back: 'fur' }, color: '#d8e8f8', glow: '#8ae8ff', special: 'freeze', hp: 125, speed: 1.1, unlock: 'frost' },
  volcanox: { name: 'Volcanox', title: 'the Lava Lizard', desc: 'Made of hot rock and lava. Its breath is FIRE! Unlock by beating Tiki Tropics.', parts: { head: 'lizard', body: 'chunky', arms: 'claws', tail: 'club', back: 'spines' }, color: '#3a2a2a', glow: '#ff6a1a', special: 'fire', hp: 135, speed: 1, unlock: 'island' },
  xyloth: { name: 'Xyloth', title: 'the Star Beast', desc: 'An alien monster from space with eye lasers and wings. Unlock by beating Orbit Station 9.', parts: { head: 'bug', body: 'tall', arms: 'pincers', tail: 'spiky', back: 'wings' }, color: '#5a2a8a', glow: '#5aff8a', special: 'laser', hp: 130, speed: 1.15, unlock: 'space' },
})
export const MONSTER_ORDER = ['titanor', 'grumbo', 'scuttle', 'chompjaw', 'mecharex', 'buzzbomb', 'frostfang', 'volcanox', 'xyloth']

// upgrades from the Monster Lab (bought with Smash Points)
export const LAB = {
  hp: { name: 'Thick Skin', desc: '+25% health', levels: [800, 2000, 4000] },
  dmg: { name: 'Mega Muscles', desc: '+20% damage', levels: [800, 2000, 4000] },
  grow: { name: 'Big Appetite', desc: 'Grow bigger faster when you eat', levels: [1000, 2500] },
  start: { name: 'Head Start', desc: 'Start every rampage bigger', levels: [1500, 3500] },
  quake: { name: 'Quake Stomp', desc: 'Your stomp shakes a much bigger area', levels: [2000] },
  lasers: { name: 'Laser Eyes', desc: 'Zap helicopters and jets automatically', levels: [3000] },
  spikes: { name: 'Spike Armor', desc: 'Tanks hurt themselves when they hit you', levels: [2500] },
  regen: { name: 'Regeneration', desc: 'Slowly heal all the time', levels: [3000] },
  breath: { name: 'Super Special', desc: 'Your special attack is bigger and stronger', levels: [2500, 5000] },
  thunder: { name: 'Thunder Roar', desc: 'Your roar is SO loud it knocks buildings down', levels: [3500] },
  rocket: { name: 'Rocket Stomp', desc: 'Jump way higher and land way harder', levels: [3000] },
  laststand: { name: 'Last Stand', desc: 'Once per rampage, when you are almost knocked out, you heal and glow!', levels: [4000] },
}
export const LAB_ORDER = Object.keys(LAB)

export const CITIES = {
  metro: { name: 'Mega Metro City', desc: 'A big shiny city with tall towers, a TV tower and the Giant Donut shop.', ground: '#5a8a4a', road: '#3a3a44', sky: ['#8ad0ff', '#f0f8ff'], boss: 'colossus', palette: ['#c8d0e0', '#e8d8c0', '#a8b8d0', '#d8c8e8', '#f0e8d8', '#b8d8d0', '#e8c8b8'], style: 'city', food: 'donut' },
  frost: { name: 'Frostbite Falls', desc: 'A snowy mountain town with cozy chalets and a giant mug of hot cocoa. Yetizilla lives here!', ground: '#f0f4ff', road: '#c8d0dc', sky: ['#a8b8d8', '#f4f8ff'], boss: 'yeti', palette: ['#c8503a', '#8a5a3a', '#3a6a8a', '#e8d8b8', '#5a7a4a', '#a83a4a'], style: 'snow', food: 'cocoa', needs: 'metro' },
  island: { name: 'Tiki Tropics', desc: 'A sunny island with beach hotels, palm trees and a smoking volcano. Watch out for the Krakenator!', ground: '#f4dc9a', road: '#c8a870', sky: ['#5ac8ff', '#fff4c8'], boss: 'kraken', palette: ['#ffffff', '#ffd8a8', '#a8e8e0', '#ffb8c8', '#f8e8a8', '#c8f0c8'], style: 'tropic', food: 'pineapple', needs: 'frost' },
  space: { name: 'Orbit Station 9', desc: 'A city on the moon with glowing domes and LOW GRAVITY: jump super high! The Star Beast is coming...', ground: '#5a5a6a', road: '#2a2a38', sky: ['#05051a', '#2a1a4a'], boss: 'xyloth', palette: ['#c8c8d8', '#a8b8d8', '#d8c8f0', '#b8d8e8', '#e8e8f0'], style: 'space', food: 'cake', gravity: 0.5, needs: 'island' },
}
export const CITY_ORDER = ['metro', 'frost', 'island', 'space']
export const BOSSES = {
  colossus: { name: 'The Iron Colossus', desc: "The army's giant robot! It punches, fires missiles and shoots a laser.", hp: 600, color: '#8a8a98', glow: '#ff3a3a', model: 'colossus', shot: 'missile', beam: '#ff3a3a' },
  yeti: { name: 'Yetizilla', desc: 'A giant abominable snow monster! It throws huge snowballs and has FREEZING breath.', hp: 620, color: '#f0f4ff', glow: '#8ae8ff', model: 'yeti', shot: 'snowball', beam: '#bfefff', freeze: true },
  kraken: { name: 'The Krakenator', desc: 'A giant octopus from the sea! It slams its tentacles and squirts ink.', hp: 700, color: '#c84a6a', glow: '#ffd84a', model: 'kraken', shot: 'ink', slam: true },
  xyloth: { name: 'Xyloth the Star Beast', desc: 'An alien monster! It fires star lasers and calls in little alien drones.', hp: 800, color: '#5a2a8a', glow: '#5aff8a', model: 'xyloth', shot: 'plasma', beam: '#5aff8a', drones: true },
}
