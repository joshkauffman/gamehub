// ── run-and-gun levels: run right, shoot baddies, grab the 5 gold coins, reach the flag ──
// platforms: [x, y, width] (y is the top), pits: [from x, to x]
export const RUN_LEVELS = [
  {
    id: 'woods', name: 'Doodle Woods', sky: ['#bfe0c8', '#eaf4e0'], length: 6400,
    pits: [[1250, 1420], [2600, 2800], [3900, 4060], [5200, 5400]],
    platforms: [[700, 360, 160], [1335, 330, 120], [1800, 340, 180], [2050, 250, 140], [2700, 320, 140], [3300, 360, 160], [3550, 270, 140], [3980, 330, 120], [4600, 350, 180], [4850, 250, 140], [5300, 320, 140], [5800, 360, 160]],
    enemies: [
      { kind: 'sock', x: 900, y: 470 }, { kind: 'toast', x: 1150, y: 470 }, { kind: 'plane', x: 1600, y: 250 }, { kind: 'sock', x: 2200, y: 470 }, { kind: 'pinkbird', x: 2700, y: 240 },
      { kind: 'toast', x: 3000, y: 470 }, { kind: 'plane', x: 3400, y: 200 }, { kind: 'sock', x: 3700, y: 470 }, { kind: 'pinkbird', x: 3980, y: 250 }, { kind: 'toast', x: 4400, y: 470 },
      { kind: 'sock', x: 4700, y: 470 }, { kind: 'plane', x: 5000, y: 230 }, { kind: 'pinkbird', x: 5300, y: 240 }, { kind: 'toast', x: 5650, y: 470 }, { kind: 'sock', x: 6000, y: 470 },
    ],
    coins: [[700, 310], [2050, 200], [2700, 190], [3550, 220], [4850, 200]],
  },
]
