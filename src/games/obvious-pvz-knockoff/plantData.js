// ── The Obvious Plants vs. Zombies Knockoff — plant roster ────────────

export const PLANTS = {
  shooter: {
    id: 'shooter', name: 'Sprout Shooter', cost: 100, cooldown: 7.5, hp: 20,
    color: '#3fae3f', accent: '#2a7a2a', desc: 'Lobs a pea at the first zombie in its row.',
    fireRate: 85, damage: 2, projectile: 'pea',
  },
  sun: {
    id: 'sun', name: 'Sunbloom', cost: 50, cooldown: 7.5, hp: 15,
    color: '#ffd93d', accent: '#d8a81a', desc: 'Produces sun every few seconds.',
    sunRate: 420,
  },
  wall: {
    id: 'wall', name: 'Husk Guard', cost: 50, cooldown: 25, hp: 120,
    color: '#8a6a3a', accent: '#5a4420', desc: 'No attack — just a very large, very stubborn wall.',
  },
  twin: {
    id: 'twin', name: 'Twin Shooter', cost: 200, cooldown: 7.5, hp: 20,
    color: '#2a9a6a', accent: '#1a6a48', desc: 'Two peas per volley — twice the sprout, twice the shoot.',
    fireRate: 85, damage: 2, projectile: 'pea', twin: true,
  },
  frost: {
    id: 'frost', name: 'Frost Shooter', cost: 175, cooldown: 7.5, hp: 20,
    color: '#5cc8ff', accent: '#2a8ac8', desc: 'Its peas chill zombies, slowing them for a few seconds.',
    fireRate: 95, damage: 1, projectile: 'frostpea', slowFrames: 180,
  },
  mine: {
    id: 'mine', name: 'Boom Spud', cost: 25, cooldown: 12, hp: 10,
    color: '#a85a2a', accent: '#6a3414', desc: 'Arms itself after a moment, then erupts under the next zombie that steps close.',
    armFrames: 90, blastRadius: 70, blastDamage: 999,
  },
  chomper: {
    id: 'chomper', name: 'Gulp Trap', cost: 150, cooldown: 7.5, hp: 30,
    color: '#a83ad8', accent: '#6a1a8a', desc: 'Swallows the zombie right in front of it whole, then chews for a while.',
    biteRange: 110, chewFrames: 540,
  },
  cherry: {
    id: 'cherry', name: 'Kaboom Berries', cost: 150, cooldown: 35, hp: 999,
    color: '#e83a3a', accent: '#8a1a1a', desc: 'Explodes a moment after planting, flattening every zombie nearby.',
    fuse: 40, blastRadius: 150, blastDamage: 90,
  },
  spike: {
    id: 'spike', name: 'Thorn Mat', cost: 100, cooldown: 7.5, hp: 999,
    color: '#7a6a5a', accent: '#4a3a2a', desc: 'Zombies can\'t eat it — it just pokes everything walking over it.',
    spikeRate: 40, damage: 1,
  },
}

export const PLANT_ORDER = ['shooter', 'sun', 'wall', 'mine', 'twin', 'frost', 'chomper', 'cherry', 'spike']
