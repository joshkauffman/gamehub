// ── The Obvious Plants vs. Zombies Knockoff — zombies & levels ────────

export const ZOMBIES = {
  walker: { id: 'walker', name: 'Shuffler', hp: 10, speed: 0.28, damage: 0.4, color: '#8a9a7a', headColor: '#c8b89a' },
  flag: { id: 'flag', name: 'Flag Waver', hp: 10, speed: 0.36, damage: 0.4, color: '#8a9a7a', headColor: '#c8b89a', flag: true },
  cone: { id: 'cone', name: 'Cone Head', hp: 20, speed: 0.26, damage: 0.4, color: '#8a9a7a', headColor: '#c8b89a', hat: 'cone' },
  bucket: { id: 'bucket', name: 'Bucket Head', hp: 35, speed: 0.24, damage: 0.4, color: '#8a9a7a', headColor: '#c8b89a', hat: 'bucket' },
  runner: { id: 'runner', name: 'Sprinter', hp: 8, speed: 0.6, damage: 0.4, color: '#a86a6a', headColor: '#d8a890' },
  // Vaults over the first plant in its way (once), then walks slowly.
  vaulter: { id: 'vaulter', name: 'Pole Hopper', hp: 14, speed: 0.55, damage: 0.4, color: '#6a7aa8', headColor: '#c8b89a', vaults: true },
  // The big one: slow, tons of HP, flattens whatever plant it reaches.
  giant: { id: 'giant', name: 'Gargantuan', hp: 160, speed: 0.15, damage: 0, color: '#6a7a5a', headColor: '#a8987a', giant: true },
}

// Five nights on the lawn. Each level adds a plant, new zombies, and
// more waves; the last wave of every level is a huge flag wave.
export const LEVELS = [
  { id: 'front', name: 'Front Lawn', theme: 'day', waves: 4, skySun: true, startSun: 150,
    plants: ['shooter', 'sun', 'wall', 'mine'], zombies: ['walker', 'cone'] },
  { id: 'twilight', name: 'Twilight Yard', theme: 'dusk', waves: 6, skySun: true, startSun: 150,
    plants: ['shooter', 'sun', 'wall', 'mine', 'twin', 'spike'], zombies: ['walker', 'cone', 'runner', 'vaulter'] },
  { id: 'foggy', name: 'Foggy Night', theme: 'night', waves: 7, skySun: false, startSun: 200,
    plants: ['shooter', 'sun', 'wall', 'mine', 'twin', 'frost', 'chomper', 'spike'], zombies: ['walker', 'cone', 'bucket', 'runner', 'vaulter'] },
  { id: 'graveyard', name: 'Graveyard Shift', theme: 'night', waves: 8, skySun: false, startSun: 200,
    plants: PLANTS_ALL(), zombies: ['walker', 'cone', 'bucket', 'runner', 'vaulter'], giants: 1 },
  { id: 'final', name: 'The Final Night', theme: 'blood', waves: 10, skySun: true, startSun: 250,
    plants: PLANTS_ALL(), zombies: ['walker', 'cone', 'bucket', 'runner', 'vaulter'], giants: 3 },
]
function PLANTS_ALL() { return ['shooter', 'sun', 'wall', 'mine', 'twin', 'frost', 'chomper', 'cherry', 'spike'] }

// Each wave: a list of { type, delay } spawns (delay = frames after the
// wave starts). Waves get bigger and meaner as the game goes on.
export function buildWave(levelIndex, waveIndex) {
  const lv = LEVELS[levelIndex]
  const n = waveIndex + 1 + levelIndex
  const isFinal = waveIndex === lv.waves - 1
  const spawns = []
  let t = 60
  const allow = new Set(lv.zombies)
  const count = 3 + Math.round((waveIndex + 1) * 1.6) + levelIndex * 2
  for (let i = 0; i < count; i++) {
    let type = 'walker'
    const roll = Math.random()
    if (allow.has('runner') && waveIndex >= 2 && roll < 0.06 * n) type = 'runner'
    else if (allow.has('vaulter') && waveIndex >= 2 && roll < 0.11 * n) type = 'vaulter'
    else if (allow.has('bucket') && n >= 3 && roll < 0.17 * n) type = 'bucket'
    else if (allow.has('cone') && roll < 0.12 + 0.08 * n) type = 'cone'
    spawns.push({ type, delay: t })
    t += Math.max(30, 80 - n * 5) + Math.random() * 40
  }
  if (isFinal) {
    // the huge wave: a flag waver leads a crowd that all arrives at once
    t += 120
    spawns.push({ type: 'flag', delay: t, huge: true })
    const crowd = 5 + levelIndex * 2
    for (let i = 0; i < crowd; i++) { t += 18 + Math.random() * 20; spawns.push({ type: lv.zombies[Math.floor(Math.random() * lv.zombies.length)], delay: t }) }
    for (let g = 0; g < (lv.giants || 0); g++) { t += 90; spawns.push({ type: 'giant', delay: t }) }
  } else if (lv.giants && lv.giants > 2 && waveIndex === Math.floor(lv.waves / 2)) {
    spawns.push({ type: 'giant', delay: t + 60 })
  }
  return spawns
}
