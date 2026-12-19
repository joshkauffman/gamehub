// ── The Obvious Minecraft Knockoff — mods ──────────────────────────────
// Built-in mods you can switch on. "live" mods can be turned on and off
// any time from the pause menu; "worldgen" mods change how new land is
// made, so they're picked when you create a world.
export const MODS = {
  jetpack: { name: 'Jetpack', emoji: '🚀', live: true, desc: 'Hold SPACE in the air to blast upward.' },
  moon: { name: 'Moon Gravity', emoji: '🌙', live: true, desc: 'Jump way higher and float back down slowly.' },
  speedy: { name: 'Speedy Boots', emoji: '⚡', live: true, desc: 'Run twice as fast.' },
  instamine: { name: 'Insta-Mine', emoji: '⛏️', live: true, desc: 'Every block breaks instantly.' },
  peaceful: { name: 'Peaceful', emoji: '🕊️', live: true, desc: 'No shamblers, ever.' },
  nightvision: { name: 'Night Vision', emoji: '👁️', live: true, desc: 'Nights and caves stay bright.' },
  rainbow: { name: 'Rainbow Trail', emoji: '🌈', live: true, desc: 'Leave a trail of rainbow sparkles behind you.' },
  candy: { name: 'Candy World', emoji: '🍬', live: true, desc: 'Repaints every block in sweet-shop colors.' },
  treasure: { name: 'Treasure Hunter', emoji: '💎', live: false, desc: '3× more coal, iron and diamonds underground. (New worlds only.)' },
  islands: { name: 'Sky Islands', emoji: '🏝️', live: false, desc: 'Floating islands high in the sky. (New worlds only.)' },
}
export const WORLD_TYPES = {
  normal: { name: 'Normal', desc: 'Hills, forests, deserts, snow, mountains and oceans.' },
  mega: { name: 'Mega Mountains', desc: 'Everything the same… but the mountains are ENORMOUS.' },
  flat: { name: 'Flat', desc: 'Perfectly flat grassland. Great for building.' },
}
export const MODES = {
  survival: { name: 'Survival', desc: 'Mine, craft, and survive the shamblers at night.' },
  creative: { name: 'Creative', desc: 'Every block, unlimited. Double-tap SPACE to fly. Nothing can hurt you.' },
}
