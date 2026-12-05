// ── The Obvious Mario Knockoff — shared constants ─────────────────────
// Everything here is original code and procedurally-drawn shapes (no
// sprites, no copied assets, no copyrighted names) — the "knockoff" is
// entirely the joke, worn openly.

export const W = 960, H = 540
export const TILE = 40
export const GROUND_Y = 460
export const GRAVITY = 0.7
export const JUMP_V = -14.2
export const MOVE_ACCEL = 0.75
export const MAX_SPEED = 4.6
export const FRICTION = 0.78
export const LIVES_START = 3
export const STAR_DURATION = 480
export const FIRE_COOLDOWN = 24
export const SNEAKER_DURATION = 420
export const SNEAKER_SPEED_MULT = 1.6
export const SNEAKER_JUMP_MULT = 1.12
export const CAPE_GLIDE_GRAVITY = 0.12
export const CAPE_GLIDE_MAX_VY = 2.4
export const DOUBLE_JUMP_V = -11.5
export const TONGUE_COOLDOWN = 20
export const TONGUE_DURATION = 14
export const TONGUE_REACH = 46

export const SMALL_SIZE = { w: 30, h: 44 }
export const BIG_SIZE = { w: 32, h: 60 }

// Visual themes per level (all procedural — colors only, no assets).
export const THEMES = {
  overworld: { sky: ['#4ea1e8', '#cdeeff'], ground: '#9a6230', groundTop: '#6dcf3c', hills: '#4fae44', mountains: '#8ab8e0', snow: '#f4fbff', sun: true, tufts: true, clouds: true, brick: '#c0682f', block: '#f5ae3e', void: '#0a1420' },
  underground: { sky: ['#06061a', '#16163a'], ground: '#24457a', groundTop: '#3a6ab8', hills: false, cave: '#0c0c26', clouds: false, brick: '#2f56a0', block: '#4a86e0', void: '#000006' },
  sky: { sky: ['#6ab8f0', '#f2faff'], ground: '#9a7a4a', groundTop: '#6fd07a', hills: false, sun: true, tufts: true, clouds: true, brick: '#b48a50', block: '#f7c860', void: '#bfe4ff' },
  castle: { sky: ['#1a0505', '#4a0e0a'], ground: '#4a2a2a', groundTop: '#8a2020', hills: false, towers: '#240808', clouds: false, brick: '#7a3020', block: '#c05a20', void: '#3a0a00', lava: true },
  ice: { sky: ['#9ad0f8', '#eef8ff'], ground: '#5a7aa8', groundTop: '#f2faff', hills: '#cfe6fa', mountains: '#a8c8ea', snow: '#ffffff', sun: true, clouds: true, snowfall: true, brick: '#7aa8d8', block: '#8ad8f0', void: '#183050', slippery: true },
  desert: { sky: ['#1a1240', '#d8705a'], ground: '#b07a3a', groundTop: '#f0c46a', dunes: '#7a4a5a', hills: false, sun: true, night: true, clouds: false, brick: '#c08a4a', block: '#ffb84a', void: '#1a0a14' },
  // A whole-hub cheat theme (toggled with the H key, see engine.js/render.js)
  // that overrides every course's normal theme, regardless of world.
  horror: { sky: ['#0a0208', '#2a0512'], ground: '#241018', groundTop: '#5c0f1e', hills: false, clouds: true, brick: '#3a1220', block: '#6b1030', void: '#030103', fog: true, fogColor: 'rgba(150,10,60,0.16)' },
}
