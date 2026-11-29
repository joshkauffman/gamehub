// ── Twisted Fort — game data ──────────────────────────────────────────
// Designed by a 6-year-old: a kid with superpowers defends a base in a
// cursed, twisted dimension from twisted toys and glitch monsters, using
// weird cursed stuff bought with cursed coins or found in mystery boxes.
// Pick 3 powers (of 14) each game. Modes: Survive / Escape / Endless.
// 1 player, or 2 over a room code.

export const W = 1280
export const H = 800
export const CELL = 40
export const CORE = { x: W / 2, y: H / 2, r: 42 }
export const SAVE_KEY = 'twisted-fort-v1'

export const MODES = {
  survive: { id: 'survive', name: 'Survive', icon: '🛡️', desc: 'Survive 20 waves… then a GIANT boss shows up.', coreHp: 400 },
  escape: { id: 'escape', name: 'Escape', icon: '🌀', desc: 'Collect 60 portal shards to build a portal home, then jump in!', coreHp: 400, shards: 60 },
  endless: { id: 'endless', name: 'Endless', icon: '♾️', desc: 'No ending. How many waves can you survive?', coreHp: 400 },
}
export const SURVIVE_WAVES = 20
export const BUILD_TIME = 25 // seconds between waves (or press Ready)

export const PLAYER = { hp: 100, speed: 210, r: 15, respawn: 3.5 }
export const ZAP = { dmg: 9, speed: 640, cd: 0.22, r: 6, life: 1.1 }
export const PLAYER_COLORS = ['#4ab0ff', '#ff6ab8']

// key: 'aim' powers fire toward the mouse; 'self' powers happen around you.
export const POWERS = [
  { id: 'laser', name: 'Laser Eyes', icon: '🔴', cd: 5, desc: 'A long laser beam that zaps everything in a line.', kind: 'aim' },
  { id: 'punch', name: 'Super Punch', icon: '👊', cd: 2.5, desc: 'Smash monsters close to you and knock them FAR away.', kind: 'aim' },
  { id: 'fireball', name: 'Fireball', icon: '🔥', cd: 3, desc: 'Throw a fireball that explodes.', kind: 'aim' },
  { id: 'freeze', name: 'Freeze Time', icon: '⏱️', cd: 18, desc: 'Every monster stops for 4 seconds.', kind: 'self' },
  { id: 'lightning', name: 'Lightning', icon: '⚡', cd: 4, desc: 'Lightning jumps between 6 monsters.', kind: 'aim' },
  { id: 'fly', name: 'Flying', icon: '🦸', cd: 9, desc: 'Fly super fast for 4 seconds — monsters can\'t touch you.', kind: 'self' },
  { id: 'shrink', name: 'Shrink Ray', icon: '🔍', cd: 7, desc: 'Monsters it hits get tiny, slow and weak.', kind: 'aim' },
  { id: 'shield', name: 'Force Field', icon: '🛡️', cd: 12, desc: 'A bubble that shoves monsters away from you for 5 seconds.', kind: 'self' },
  { id: 'ice', name: 'Ice Blast', icon: '❄️', cd: 5, desc: 'A blast of ice that slows everything in front of you.', kind: 'aim' },
  { id: 'tornado', name: 'Tornado', icon: '🌪️', cd: 10, desc: 'A tornado that sucks monsters in and spins them around.', kind: 'aim' },
  { id: 'clone', name: 'Clones', icon: '👯', cd: 16, desc: 'Two copies of you appear and zap monsters for 8 seconds.', kind: 'self' },
  { id: 'quake', name: 'Earthquake', icon: '🌋', cd: 8, desc: 'Stomp! Everything near you gets hurt and dizzy.', kind: 'self' },
  { id: 'giant', name: 'Giant Mode', icon: '🦖', cd: 20, desc: 'Become HUGE for 6 seconds and stomp monsters by walking on them.', kind: 'self' },
  { id: 'magnet', name: 'Coin Magnet', icon: '🧲', cd: 6, desc: 'Pull every coin and shard on the map to you.', kind: 'self' },
]
export const POWER_BY_ID = Object.fromEntries(POWERS.map(p => [p.id, p]))

// Twisted toys + glitch monsters
export const ENEMIES = {
  teddy: { name: 'Twisted Teddy', group: 'toy', hp: 70, speed: 42, dmg: 12, r: 17, coins: 3, from: 1 },
  windup: { name: 'Wind-Up Soldier', group: 'toy', hp: 32, speed: 88, dmg: 6, r: 12, coins: 2, from: 1 },
  doll: { name: 'Giggle Doll', group: 'toy', hp: 40, speed: 58, dmg: 8, r: 13, coins: 3, from: 3, giggle: true },
  jack: { name: 'Jack-in-the-Box', group: 'toy', hp: 50, speed: 48, dmg: 10, r: 15, coins: 3, from: 5, jumper: true },
  glitchblob: { name: 'Glitch Blob', group: 'glitch', hp: 45, speed: 50, dmg: 9, r: 15, coins: 3, from: 2, teleporter: true },
  pixelbat: { name: 'Pixel Bat', group: 'glitch', hp: 20, speed: 115, dmg: 5, r: 11, coins: 2, from: 4, flying: true },
  errorcube: { name: 'Error Cube', group: 'glitch', hp: 80, speed: 34, dmg: 12, r: 18, coins: 4, from: 6, splits: true },
  minicube: { name: 'Mini Error', group: 'glitch', hp: 22, speed: 70, dmg: 5, r: 10, coins: 1, from: 99 },
  staticghost: { name: 'Static Ghost', group: 'glitch', hp: 38, speed: 56, dmg: 8, r: 14, coins: 3, from: 8, flicker: true, flying: true },
  kingclone: { name: 'Glitch Copy', group: 'glitch', hp: 260, speed: 52, dmg: 12, r: 28, coins: 6, from: 99, teleporter: true },
  minited: { name: 'Mini Teddy', group: 'toy', hp: 24, speed: 75, dmg: 5, r: 11, coins: 1, from: 99 },
}

export const BOSSES = {
  glitchking: { name: 'THE GLITCH KING', icon: '👑', hp: 2400, speed: 32, dmg: 25, r: 46, coins: 80, desc: 'He splits into copies of himself!' },
  megateddy: { name: 'MEGA TEDDY', icon: '🧸', hp: 2500, speed: 24, dmg: 30, r: 56, coins: 80, desc: 'Watch out for his SLAM!' },
  jackbox: { name: 'JACK THE BOX', icon: '🎁', hp: 2600, speed: 30, dmg: 28, r: 48, coins: 80, desc: 'He BOUNCES around the whole map!' },
}
export const BOSS_IDS = Object.keys(BOSSES)

// Weird cursed stuff you can build
export const ITEMS = [
  { id: 'wall', name: 'Wobbly Wall', icon: '🧱', price: 8, hp: 160, desc: 'A wall with googly eyes. Monsters have to chew through it.' },
  { id: 'cannon', name: 'Haunted Cannon', icon: '💣', price: 30, hp: 90, range: 230, rate: 0.9, dmg: 16, desc: 'Shoots ghost cannonballs at monsters by itself.' },
  { id: 'hands', name: 'Grabby Hands', icon: '🖐️', price: 20, hp: 999, range: 46, dmg: 14, desc: 'Hands pop out of the floor: slows and pinches monsters walking over it.' },
  { id: 'lamp', name: 'Gloom Lamp', icon: '🪔', price: 26, hp: 80, range: 140, dmg: 22, rate: 1.4, desc: 'Zaps every monster near it — glitch monsters HATE it (double damage).' },
  { id: 'mirror', name: 'Giggling Mirror', icon: '🪞', price: 24, hp: 80, range: 110, rate: 4, desc: 'Monsters that see themselves get confused and walk backwards.' },
  { id: 'candle', name: 'Sleepy Candle', icon: '🕯️', price: 28, hp: 70, range: 120, rate: 6, desc: 'Every few seconds, puts monsters near it to sleep.' },
  { id: 'portaltrap', name: 'Portal Trap', icon: '🌀', price: 40, hp: 999, range: 34, rate: 3, desc: 'Teleports a monster all the way back where it came from.' },
  { id: 'piggy', name: 'Cursed Piggy Bank', icon: '🐷', price: 35, hp: 60, desc: 'Makes 12 extra coins every wave. Oink.' },
  // mystery-box only
  { id: 'duck', name: 'DOOM DUCK', icon: '🦆', box: true, hp: 200, range: 170, rate: 2.2, dmg: 45, desc: 'A giant rubber duck whose QUACK hurts everything near it.' },
  { id: 'eyetower', name: 'Eyeball Tower', icon: '👁️', box: true, hp: 140, range: 320, rate: 0.35, dmg: 10, desc: 'Stares at monsters and shoots super fast.' },
]
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]))
export const MYSTERY_PRICE = 25
// what can come out of a mystery box (weight)
export const BOX_LOOT = [
  { kind: 'item', id: 'duck', w: 2 },
  { kind: 'item', id: 'eyetower', w: 3 },
  { kind: 'item', id: 'cannon', w: 4 },
  { kind: 'item', id: 'lamp', w: 4 },
  { kind: 'item', id: 'candle', w: 3 },
  { kind: 'item', id: 'portaltrap', w: 3 },
  { kind: 'coins', n: 60, w: 4 },
  { kind: 'repair', n: 150, w: 3 },
  { kind: 'bomb', w: 2 },
  { kind: 'refresh', w: 3 },
]
