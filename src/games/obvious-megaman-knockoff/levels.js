// ── The Obvious Mega Man Knockoff — stage layouts ─────────────────────
// Each stage is a continuous side-scrolling course: flat ground
// segments (gaps between them are pits), floating platform rects, a
// handful of enemies, and a bossX where the arena begins and the
// camera stops following past it.

import { GROUND_Y } from './constants.js'

export const STAGES = [
  {
    id: 'ember-factory',
    theme: 'ember',
    width: 2200,
    groundSegments: [[0, 560], [660, 1080], [1180, 2200]],
    // Pit-crossing stepping stones all follow the same safe recipe: a
    // short (35px) hop — only a few frames to clear, so there's no
    // precise timing needed — that starts just past where the ground
    // ends (never earlier, or it acts as an invisible ceiling right
    // where the jump needs headroom) and overlaps generously into the
    // ground on the far side.
    platforms: [
      { x: 570, y: GROUND_Y - 35, w: 120, h: 16 },
      { x: 1090, y: GROUND_Y - 35, w: 120, h: 16 },
      { x: 1500, y: GROUND_Y - 120, w: 140, h: 16 }, // decorative, over solid ground
    ],
    enemies: [
      { type: 'walker', x: 300, y: GROUND_Y - 26, minX: 220, maxX: 500 },
      { type: 'turret', x: 820, y: GROUND_Y - 190, facing: 'down' },
      { type: 'walker', x: 1300, y: GROUND_Y - 26, minX: 1220, maxX: 1500 },
      { type: 'flyer', x: 1750, y: GROUND_Y - 160, minX: 1650, maxX: 1950, baseY: GROUND_Y - 160 },
    ],
    bossX: 2050,
  },
  {
    id: 'circuit-marsh',
    theme: 'circuit',
    width: 2300,
    groundSegments: [[0, 480], [600, 900], [1020, 1500], [1620, 2300]],
    platforms: [
      { x: 490, y: GROUND_Y - 35, w: 140, h: 16 },
      { x: 910, y: GROUND_Y - 35, w: 140, h: 16 },
      { x: 1510, y: GROUND_Y - 35, w: 140, h: 16 },
      { x: 1800, y: GROUND_Y - 220, w: 120, h: 16 }, // decorative, over solid ground
    ],
    enemies: [
      { type: 'flyer', x: 350, y: GROUND_Y - 140, minX: 260, maxX: 560, baseY: GROUND_Y - 140 },
      { type: 'flyer', x: 760, y: GROUND_Y - 180, minX: 660, maxX: 900, baseY: GROUND_Y - 180 },
      { type: 'walker', x: 1150, y: GROUND_Y - 26, minX: 1040, maxX: 1420 },
      { type: 'turret', x: 1950, y: GROUND_Y - 190, facing: 'down' },
    ],
    bossX: 2150,
  },
  {
    id: 'scrapyard-docks',
    theme: 'scrap',
    width: 2200,
    groundSegments: [[0, 700], [820, 1200], [1300, 2200]],
    platforms: [
      { x: 300, y: GROUND_Y - 100, w: 100, h: 16 }, // decorative, over solid ground
      { x: 710, y: GROUND_Y - 35, w: 140, h: 16 },
      { x: 1210, y: GROUND_Y - 35, w: 120, h: 16 },
      { x: 1650, y: GROUND_Y - 100, w: 100, h: 16 }, // decorative, over solid ground
      { x: 1850, y: GROUND_Y - 200, w: 100, h: 16 }, // decorative, over solid ground
    ],
    enemies: [
      { type: 'walker', x: 150, y: GROUND_Y - 26, minX: 80, maxX: 400 },
      { type: 'walker', x: 500, y: GROUND_Y - 26, minX: 420, maxX: 680 },
      { type: 'turret', x: 1000, y: GROUND_Y - 26, facing: 'left' },
      { type: 'walker', x: 1700, y: GROUND_Y - 26, minX: 1620, maxX: 1980 },
    ],
    bossX: 2050,
  },
  {
    id: 'glacier-summit',
    theme: 'glacier',
    width: 2300,
    groundSegments: [[0, 420], [560, 820], [960, 1100], [1240, 1560], [1680, 2300]],
    platforms: [
      { x: 430, y: GROUND_Y - 35, w: 160, h: 16 },
      { x: 830, y: GROUND_Y - 35, w: 160, h: 16 },
      { x: 1110, y: GROUND_Y - 35, w: 160, h: 16 },
      { x: 1570, y: GROUND_Y - 35, w: 140, h: 16 },
      { x: 1950, y: GROUND_Y - 220, w: 120, h: 16 }, // decorative, over solid ground
    ],
    enemies: [
      { type: 'flyer', x: 280, y: GROUND_Y - 150, minX: 180, maxX: 400, baseY: GROUND_Y - 150 },
      { type: 'walker', x: 660, y: GROUND_Y - 26, minX: 580, maxX: 800 },
      { type: 'turret', x: 1050, y: GROUND_Y - 130, facing: 'left' },
      { type: 'flyer', x: 1850, y: GROUND_Y - 180, minX: 1750, maxX: 2050, baseY: GROUND_Y - 180 },
    ],
    bossX: 2150,
  },
]

// ── Second halves + pickups ──────────────────────────────────────────
// Every stage got twice as long: the original course, then a second
// section (built from the same safe stepping-stone recipe) before the boss
// door. Energy capsules heal, ammo capsules refill your special weapon.
const plat = (x, dy, w = 140) => ({ x, y: GROUND_Y - dy, w, h: 16 })
function extend(stage, extra) {
  const o = stage.width - 300 // the old boss arena becomes a normal stretch
  const ground = extra.ground.map(([a, b]) => [a + o, b + o])
  // merge the old last ground segment with the new first one
  const last = stage.groundSegments[stage.groundSegments.length - 1]
  last[1] = Math.max(last[1], ground[0][1]); ground.shift()
  stage.groundSegments.push(...ground)
  stage.platforms.push(...extra.platforms.map(pl => ({ ...pl, x: pl.x + o })))
  stage.enemies.push(...extra.enemies.map(e => ({ ...e, x: e.x + o, minX: e.minX != null ? e.minX + o : undefined, maxX: e.maxX != null ? e.maxX + o : undefined })))
  stage.pickups = [...(stage.pickups || []), ...extra.pickups.map(pk => ({ ...pk, x: pk.x + o }))]
  stage.width = o + extra.width
  stage.bossX = stage.width - 150
}
const W1 = { type: 'walker' }, FL = { type: 'flyer' }, HP = { type: 'hopper' }
const walker = (x, r = 140) => ({ ...W1, x, y: GROUND_Y - 26, minX: x - r, maxX: x + r })
const flyer = (x, dy = 150, r = 150) => ({ ...FL, x, y: GROUND_Y - dy, minX: x - r, maxX: x + r, baseY: GROUND_Y - dy })
const hopper = (x, r = 100) => ({ ...HP, x, y: GROUND_Y - 26, minX: x - r, maxX: x + r })
const turret = (x, dy, facing = 'left') => ({ type: 'turret', x, y: GROUND_Y - dy, facing })
const energy = (x, dy = 30, big = false) => ({ kind: big ? 'bigEnergy' : 'energy', x, y: GROUND_Y - dy })
const ammo = (x, dy = 30) => ({ kind: 'ammo', x, y: GROUND_Y - dy })
// same layout recipe for every second half, tuned per stage
function second(width, gaps, extra = {}) {
  const ground = []; let x = 0
  for (const g of gaps) { ground.push([x, g]); x = g + 110 }
  ground.push([x, width])
  const platforms = gaps.map(g => plat(g - 20, 35, 150))
  return { width, ground, platforms, enemies: extra.enemies || [], pickups: extra.pickups || [] }
}
extend(STAGES[0], { ...second(2400, [500, 1100, 1700]), enemies: [hopper(300), turret(800, 190, 'down'), walker(1300), flyer(1550), hopper(1950), walker(2100)], pickups: [energy(400), ammo(1250), energy(2050, 30, true)] })
extend(STAGES[1], { ...second(2500, [450, 1000, 1600]), enemies: [flyer(300), hopper(700), flyer(1150, 180), walker(1400), turret(1850, 190, 'down'), hopper(2150)], pickups: [energy(500), ammo(1300), energy(2200, 30, true)] })
extend(STAGES[2], { ...second(2400, [600, 1200]), enemies: [walker(250), hopper(450), turret(900, 26), walker(1500), hopper(1750), flyer(2000), walker(2150)], pickups: [ammo(350), energy(1400), energy(2100, 30, true)] })
extend(STAGES[3], { ...second(2600, [400, 900, 1400, 1900]), enemies: [flyer(250), hopper(650), turret(1100, 130), flyer(1650, 180), hopper(2100), walker(2350)], pickups: [energy(700), ammo(1250), energy(2300, 30, true)] })

// ── The final stage: Doc Brainbolt's Fortress (unlocks after all four) ──
STAGES.push({
  id: 'brainbolt-fortress',
  theme: 'fortress',
  width: 4200,
  groundSegments: [[0, 600], [710, 1300], [1410, 1900], [2010, 2500], [2610, 3100], [3210, 4200]],
  platforms: [plat(590, 35, 150), plat(1290, 35, 150), plat(1890, 35, 150), plat(2490, 35, 150), plat(3090, 35, 150), plat(900, 130, 120), plat(2200, 140, 120), plat(2800, 140, 120)],
  enemies: [walker(300), hopper(500), turret(1000, 190, 'down'), flyer(1150), walker(1600), hopper(1750), flyer(2250, 200), turret(2300, 26), walker(2800), hopper(2950), flyer(3400, 180), walker(3600), hopper(3750)],
  pickups: [energy(450), ammo(1100), energy(1700, 30, true), ammo(2350), energy(2900), energy(3700, 30, true), ammo(3800)],
  bossX: 3950,
})

export function stageById(id) { return STAGES.find(s => s.id === id) }
