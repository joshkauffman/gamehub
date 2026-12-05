// ── The Obvious Sonic Knockoff — zone data ────────────────────────────
// Each zone is one continuous side-scrolling course: a list of ground
// segments (possibly sloped, with gaps between them where there's no
// segment at all — the player just falls through), plus rings, badniks,
// and a goal signpost. The last zone ends in a boss arena instead of a
// signpost.


// ── Course builder for the longer zones ───────────────────────────────
// A zone is described as a list of pieces: ['flat', len], ['up', len, rise],
// ['down', len, drop], ['gap', len]. The builder lays them end to end from
// y=460 and returns ground segments (same shape the engine already uses).
function course(pieces, startY = 460) {
  const segs = []
  let x = 0, y = startY
  for (const [kind, len, d = 0] of pieces) {
    if (kind === 'gap') { x += len; continue }
    const y1 = kind === 'up' ? y - d : kind === 'down' ? y + d : y
    segs.push({ x0: x, x1: x + len, y0: y, y1 })
    x += len; y = y1
  }
  return { groundSegments: segs, width: x }
}
function yAt(segs, x) {
  for (const s of segs) if (x >= s.x0 && x <= s.x1) return s.y0 + (s.y1 - s.y0) * ((x - s.x0) / (s.x1 - s.x0 || 1))
  return 460
}
// a row of rings floating `h` px above the ground
function ringRow(segs, x0, n, step = 44, h = 40) { return Array.from({ length: n }, (_, i) => [x0 + i * step, yAt(segs, x0 + i * step) - h]) }
// an arc of rings (for jumps and springs)
function ringArc(x0, y0, n, w = 260, hgt = 120) { return Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [x0 + t * w, y0 - Math.sin(t * Math.PI) * hgt] }) }
function crawler(segs, x, range = 160) { return { type: 'crawler', x, y: yAt(segs, x + 15) - 24, minX: x - range, maxX: x + range } }
function buzzer(segs, x, h = 110, range = 180) { const y = yAt(segs, x) - h; return { type: 'buzzer', x, y, minX: x - range, maxX: x + range, baseY: y } }
function hopperBot(segs, x, range = 120) { return { type: 'hopper', x, y: yAt(segs, x + 14) - 26, minX: x - range, maxX: x + range } }
function spring(segs, x, power = 21) { return { x, y: yAt(segs, x + 18), power } }
function boost(segs, x, dir = 1) { return { x, y: yAt(segs, x + 30), dir } }

const FROST = course([['flat', 500], ['down', 300, 80], ['flat', 400], ['up', 250, 120], ['flat', 300], ['gap', 140], ['flat', 350], ['down', 500, 120], ['flat', 600], ['up', 200, 60], ['gap', 160], ['flat', 300], ['up', 300, 140], ['flat', 500], ['down', 400, 140], ['flat', 500], ['gap', 120], ['flat', 700]])
const NEON = course([['flat', 400], ['up', 200, 60], ['flat', 300], ['gap', 150], ['flat', 250], ['down', 350, 100], ['flat', 450], ['gap', 130], ['flat', 300], ['up', 400, 160], ['flat', 350], ['down', 300, 160], ['flat', 500], ['gap', 180], ['flat', 300], ['up', 250, 80], ['flat', 400], ['down', 250, 80], ['flat', 700]])
const CLOUD = course([['flat', 450], ['gap', 120], ['flat', 250], ['up', 300, 100], ['flat', 250], ['gap', 200], ['flat', 250], ['down', 250, 60], ['flat', 300], ['gap', 220], ['flat', 300], ['up', 350, 140], ['flat', 300], ['gap', 200], ['flat', 250], ['down', 500, 180], ['flat', 400], ['gap', 160], ['flat', 300], ['up', 200, 60], ['flat', 700]])

export const ZONES = [
  {
    id: 'green-hover',
    name: 'Green Hover Zone',
    theme: 'green',
    width: 2650,
    groundSegments: [
      { x0: 0, x1: 520, y0: 460, y1: 460 },
      { x0: 520, x1: 720, y0: 460, y1: 370 },
      { x0: 720, x1: 1020, y0: 370, y1: 370 },
      { x0: 1020, x1: 1300, y0: 370, y1: 460 },
      // gap 1300-1400
      { x0: 1400, x1: 1820, y0: 460, y1: 460 },
      { x0: 1820, x1: 2020, y0: 460, y1: 410 },
      { x0: 2020, x1: 2650, y0: 410, y1: 410 },
    ],
    rings: [
      [560, 420], [600, 400], [640, 380], [760, 330], [800, 330], [840, 330],
      [1340, 400], [1360, 380], [1450, 420], [1500, 420], [1550, 420],
      [1850, 380], [1900, 360], [2100, 370], [2150, 370], [2200, 370],
    ],
    enemies: [
      { type: 'crawler', x: 820, y: 346, minX: 740, maxX: 1000 },
      { type: 'crawler', x: 1500, y: 436, minX: 1420, maxX: 1780 },
      { type: 'buzzer', x: 2150, y: 300, minX: 2060, maxX: 2500, baseY: 300 },
    ],
    goalX: 2580,
  },
  {
    id: 'rust-pipeline',
    name: 'Rust Pipeline Zone',
    theme: 'rust',
    width: 2850,
    groundSegments: [
      { x0: 0, x1: 400, y0: 460, y1: 460 },
      { x0: 400, x1: 560, y0: 460, y1: 500 },
      // gap 560-650
      { x0: 650, x1: 900, y0: 460, y1: 460 },
      { x0: 900, x1: 1150, y0: 460, y1: 340 },
      { x0: 1150, x1: 1500, y0: 340, y1: 340 },
      { x0: 1500, x1: 1700, y0: 340, y1: 460 },
      { x0: 1700, x1: 2100, y0: 460, y1: 460 },
      // gap 2100-2200
      { x0: 2200, x1: 2500, y0: 460, y1: 420 },
      { x0: 2500, x1: 2850, y0: 420, y1: 420 },
    ],
    rings: [
      [700, 420], [740, 420], [780, 420], [950, 420], [1000, 400], [1050, 380],
      [1200, 300], [1250, 300], [1300, 300], [1350, 300], [1400, 300],
      [1750, 420], [1800, 420], [2250, 390], [2300, 370], [2600, 380], [2650, 380],
    ],
    enemies: [
      { type: 'buzzer', x: 800, y: 380, minX: 700, maxX: 1050, baseY: 380 },
      { type: 'crawler', x: 1250, y: 316, minX: 1170, maxX: 1480 },
      { type: 'crawler', x: 1850, y: 436, minX: 1720, maxX: 2080 },
      { type: 'buzzer', x: 2400, y: 340, minX: 2250, maxX: 2480, baseY: 340 },
    ],
    goalX: 2800,
  },
  {
    id: 'frosty-peak',
    name: 'Frosty Peak Zone',
    theme: 'frost',
    ...FROST,
    rings: [...ringRow(FROST.groundSegments, 200, 6), ...ringArc(1450, 300, 7), ...ringRow(FROST.groundSegments, 2300, 8), ...ringArc(3080, 260, 7), ...ringRow(FROST.groundSegments, 3700, 8), ...ringRow(FROST.groundSegments, 4900, 6)],
    enemies: [crawler(FROST.groundSegments, 900), buzzer(FROST.groundSegments, 1500), hopperBot(FROST.groundSegments, 2600), crawler(FROST.groundSegments, 3300), buzzer(FROST.groundSegments, 4000), hopperBot(FROST.groundSegments, 4500), crawler(FROST.groundSegments, 5100)],
    springs: [spring(FROST.groundSegments, 1180), spring(FROST.groundSegments, 3020), spring(FROST.groundSegments, 4300)],
    boosts: [boost(FROST.groundSegments, 520), boost(FROST.groundSegments, 2100), boost(FROST.groundSegments, 4800)],
    goalX: FROST.width - 120,
  },
  {
    id: 'neon-night',
    name: 'Neon Night Zone',
    theme: 'neon',
    ...NEON,
    rings: [...ringRow(NEON.groundSegments, 150, 6), ...ringArc(860, 330, 6), ...ringRow(NEON.groundSegments, 1500, 8), ...ringArc(2120, 300, 7), ...ringRow(NEON.groundSegments, 2900, 6), ...ringArc(4060, 290, 7), ...ringRow(NEON.groundSegments, 4700, 8)],
    enemies: [buzzer(NEON.groundSegments, 700), crawler(NEON.groundSegments, 1300), hopperBot(NEON.groundSegments, 1700), buzzer(NEON.groundSegments, 2700, 140), crawler(NEON.groundSegments, 3300), hopperBot(NEON.groundSegments, 3800), buzzer(NEON.groundSegments, 4500), crawler(NEON.groundSegments, 5000)],
    springs: [spring(NEON.groundSegments, 760), spring(NEON.groundSegments, 2000), spring(NEON.groundSegments, 3950)],
    boosts: [boost(NEON.groundSegments, 300), boost(NEON.groundSegments, 1450), boost(NEON.groundSegments, 3100), boost(NEON.groundSegments, 4600)],
    goalX: NEON.width - 120,
  },
  {
    id: 'cloud-rail',
    name: 'Cloud Rail Zone',
    theme: 'cloud',
    ...CLOUD,
    rings: [...ringArc(380, 330, 6, 220), ...ringRow(CLOUD.groundSegments, 900, 6), ...ringArc(1420, 290, 7), ...ringArc(2030, 330, 7, 300), ...ringRow(CLOUD.groundSegments, 2700, 6), ...ringArc(3020, 250, 7), ...ringRow(CLOUD.groundSegments, 3700, 8), ...ringArc(4360, 330, 6)],
    enemies: [buzzer(CLOUD.groundSegments, 650), crawler(CLOUD.groundSegments, 1000), buzzer(CLOUD.groundSegments, 1650, 150), hopperBot(CLOUD.groundSegments, 2400), buzzer(CLOUD.groundSegments, 3150, 160), crawler(CLOUD.groundSegments, 3600), hopperBot(CLOUD.groundSegments, 4100), buzzer(CLOUD.groundSegments, 4800)],
    springs: [spring(CLOUD.groundSegments, 1330), spring(CLOUD.groundSegments, 2950), spring(CLOUD.groundSegments, 4250)],
    boosts: [boost(CLOUD.groundSegments, 200), boost(CLOUD.groundSegments, 1950), boost(CLOUD.groundSegments, 3500)],
    goalX: CLOUD.width - 120,
  },
  {
    id: 'core-meltdown',
    name: 'Core Meltdown Zone',
    theme: 'core',
    width: 2500,
    groundSegments: [
      { x0: 0, x1: 500, y0: 460, y1: 460 },
      { x0: 500, x1: 700, y0: 460, y1: 400 },
      { x0: 700, x1: 1000, y0: 400, y1: 400 },
      // gap 1000-1090
      { x0: 1090, x1: 1400, y0: 460, y1: 460 },
      { x0: 1400, x1: 1600, y0: 460, y1: 420 },
      { x0: 1600, x1: 2500, y0: 420, y1: 420 }, // boss arena, flat
    ],
    rings: [
      [540, 420], [580, 400], [750, 360], [800, 360], [850, 360],
      [1130, 420], [1180, 420], [1230, 420], [1450, 390], [1500, 390],
    ],
    enemies: [
      { type: 'crawler', x: 800, y: 376, minX: 720, maxX: 980 },
      { type: 'crawler', x: 1200, y: 436, minX: 1100, maxX: 1380 },
      { type: 'buzzer', x: 1500, y: 350, minX: 1420, maxX: 1580, baseY: 350 },
    ],
    bossArenaX: 1900,
  },
]

// The first two zones get a longer second half (built with the same course
// pieces) plus springs and speed boosters.
function extend(zone, pieces, extra) {
  const last = zone.groundSegments[zone.groundSegments.length - 1]
  const tail = course(pieces, last.y1)
  const off = zone.width
  const segs = tail.groundSegments.map(sg => ({ ...sg, x0: sg.x0 + off, x1: sg.x1 + off }))
  zone.groundSegments.push(...segs)
  zone.width = off + tail.width
  if (zone.goalX != null) zone.goalX = zone.width - 120
  const all = zone.groundSegments
  zone.rings.push(...extra.rings(all, off))
  zone.enemies.push(...extra.enemies(all, off))
  zone.springs = extra.springs(all, off)
  zone.boosts = extra.boosts(all, off)
}
extend(ZONES[0], [['flat', 300], ['down', 250, 60], ['flat', 400], ['gap', 140], ['flat', 300], ['up', 300, 120], ['flat', 400], ['down', 400, 120], ['flat', 600]], {
  rings: (sg, o) => [...ringRow(sg, o + 100, 6), ...ringArc(o + 560, 330, 6), ...ringRow(sg, o + 1400, 8), ...ringRow(sg, o + 2300, 6)],
  enemies: (sg, o) => [crawler(sg, o + 400), buzzer(sg, o + 1200), hopperBot(sg, o + 1900), crawler(sg, o + 2500)],
  springs: (sg, o) => [spring(sg, 950), spring(sg, o + 560)],
  boosts: (sg, o) => [boost(sg, 120), boost(sg, 1450), boost(sg, o + 1850)],
})
extend(ZONES[1], [['flat', 300], ['up', 300, 100], ['flat', 300], ['gap', 160], ['flat', 300], ['down', 350, 100], ['flat', 500], ['gap', 150], ['flat', 600]], {
  rings: (sg, o) => [...ringRow(sg, o + 100, 6), ...ringArc(o + 880, 300, 7), ...ringRow(sg, o + 1600, 8), ...ringArc(o + 2280, 330, 6)],
  enemies: (sg, o) => [hopperBot(sg, o + 450), buzzer(sg, o + 1300), crawler(sg, o + 1800), hopperBot(sg, o + 2600)],
  springs: (sg, o) => [spring(sg, 560 - 40), spring(sg, o + 860)],
  boosts: (sg, o) => [boost(sg, 1720), boost(sg, o + 1650)],
})
ZONES[ZONES.length - 1].springs = [spring(ZONES[ZONES.length - 1].groundSegments, 960)]
ZONES[ZONES.length - 1].boosts = [boost(ZONES[ZONES.length - 1].groundSegments, 200)]
