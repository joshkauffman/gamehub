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
  {
    id: 'kitchen', name: 'Countertop Chase', sky: ['#f8dcc8', '#fcf0e4'], length: 7000,
    pits: [[1100, 1300], [2300, 2520], [3500, 3720], [4700, 4920], [5900, 6100]],
    platforms: [[600, 380, 140], [900, 300, 120], [1200, 340, 120], [1650, 360, 160], [1900, 270, 140], [2410, 320, 140], [2900, 360, 160], [3200, 260, 140], [3610, 320, 140], [4100, 360, 160], [4400, 260, 140], [4810, 320, 140], [5300, 360, 160], [5600, 260, 140], [6000, 320, 140], [6500, 360, 160]],
    enemies: [
      { kind: 'toast', x: 800, y: 470 }, { kind: 'sock', x: 1500, y: 470 }, { kind: 'pinkbird', x: 1200, y: 240 }, { kind: 'plane', x: 2000, y: 220 }, { kind: 'toast', x: 2700, y: 470 },
      { kind: 'pinkbird', x: 2410, y: 230 }, { kind: 'sock', x: 3000, y: 470 }, { kind: 'plane', x: 3400, y: 180 }, { kind: 'toast', x: 3900, y: 470 }, { kind: 'pinkbird', x: 3610, y: 230 },
      { kind: 'sock', x: 4300, y: 470 }, { kind: 'plane', x: 4600, y: 200 }, { kind: 'toast', x: 5100, y: 470 }, { kind: 'pinkbird', x: 4810, y: 230 }, { kind: 'sock', x: 5500, y: 470 }, { kind: 'plane', x: 5800, y: 200 }, { kind: 'toast', x: 6300, y: 470 },
    ],
    coins: [[900, 250], [1900, 220], [3200, 210], [4400, 210], [5600, 210]],
  },
  {
    id: 'clouds', name: 'Cloudtop Dash', sky: ['#c8dcf4', '#eef4fc'], length: 7400,
    pits: [[700, 1000], [1500, 1850], [2400, 2800], [3300, 3700], [4300, 4700], [5300, 5700], [6200, 6600]],
    platforms: [[850, 380, 140], [1600, 360, 120], [1760, 290, 120], [2500, 380, 120], [2650, 300, 120], [3400, 360, 120], [3580, 280, 120], [4400, 380, 110], [4550, 300, 110], [5400, 350, 120], [5580, 270, 120], [6300, 380, 110], [6480, 300, 110]],
    enemies: [
      { kind: 'plane', x: 900, y: 200 }, { kind: 'pinkbird', x: 1680, y: 200 }, { kind: 'plane', x: 2100, y: 220 }, { kind: 'pinkbird', x: 2580, y: 220 }, { kind: 'sock', x: 3000, y: 470 },
      { kind: 'plane', x: 3500, y: 180 }, { kind: 'pinkbird', x: 3500, y: 230 }, { kind: 'toast', x: 4000, y: 470 }, { kind: 'pinkbird', x: 4480, y: 230 }, { kind: 'plane', x: 5000, y: 200 },
      { kind: 'pinkbird', x: 5500, y: 200 }, { kind: 'sock', x: 6000, y: 470 }, { kind: 'pinkbird', x: 6400, y: 230 }, { kind: 'plane', x: 6900, y: 200 },
    ],
    coins: [[850, 330], [1760, 240], [2650, 250], [4550, 250], [6480, 250]],
  },
]
