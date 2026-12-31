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
  // ── DLC: The Sunken City ──
  // a swimming level: swim anywhere (like the paper airplane) through a reef full of jellyfish
  {
    id: 'reef', name: 'Reef Rush', sea: true, underwater: true, swim: true, sky: ['#2a7ab0', '#8ac8e8'], length: 7200,
    pits: [], platforms: [],
    enemies: [
      { kind: 'jelly', x: 800, y: 200 }, { kind: 'fish', x: 1000, y: 380 }, { kind: 'urchin', x: 1300, y: 300 }, { kind: 'jelly', x: 1500, y: 120 }, { kind: 'pinkbubble', x: 1700, y: 260 },
      { kind: 'puffer', x: 2000, y: 360 }, { kind: 'fish', x: 2200, y: 150 }, { kind: 'urchin', x: 2450, y: 200 }, { kind: 'urchin', x: 2450, y: 420 }, { kind: 'jelly', x: 2800, y: 300 },
      { kind: 'pinkbubble', x: 3000, y: 140 }, { kind: 'puffer', x: 3300, y: 220 }, { kind: 'fish', x: 3500, y: 420 }, { kind: 'jelly', x: 3800, y: 160 }, { kind: 'urchin', x: 4100, y: 320 },
      { kind: 'fish', x: 4300, y: 200 }, { kind: 'pinkbubble', x: 4600, y: 380 }, { kind: 'puffer', x: 4900, y: 280 }, { kind: 'jelly', x: 5200, y: 400 }, { kind: 'urchin', x: 5500, y: 150 },
      { kind: 'urchin', x: 5500, y: 450 }, { kind: 'fish', x: 5800, y: 300 }, { kind: 'jelly', x: 6100, y: 200 }, { kind: 'pinkbubble', x: 6400, y: 300 }, { kind: 'puffer', x: 6700, y: 380 },
    ],
    coins: [[1300, 160], [2450, 310], [4100, 440], [5500, 300], [6600, 120]],
  },
  // a riding level: the screen keeps moving, ride your seahorse and jump the trenches and urchins
  {
    id: 'stampede', name: 'Seahorse Stampede', sea: true, underwater: true, ride: true, auto: 290, sky: ['#3a8ab8', '#a8d8f0'], length: 8200,
    pits: [[1100, 1300], [2100, 2320], [3200, 3420], [4300, 4560], [5400, 5640], [6500, 6760], [7300, 7520]],
    platforms: [[1200, 360, 120], [2210, 340, 130], [3310, 360, 120], [3900, 330, 140], [4430, 340, 120], [5520, 350, 130], [6000, 300, 140], [6630, 340, 130], [7410, 350, 120]],
    enemies: [
      { kind: 'urchin', x: 800, y: 455 }, { kind: 'fish', x: 1500, y: 330 }, { kind: 'urchin', x: 1800, y: 455 }, { kind: 'pinkbubble', x: 2210, y: 260 }, { kind: 'urchin', x: 2700, y: 455 },
      { kind: 'fish', x: 3000, y: 360 }, { kind: 'jelly', x: 3600, y: 300 }, { kind: 'urchin', x: 3950, y: 455 }, { kind: 'pinkbubble', x: 4430, y: 260 }, { kind: 'fish', x: 4900, y: 340 },
      { kind: 'urchin', x: 5100, y: 455 }, { kind: 'jelly', x: 5800, y: 280 }, { kind: 'urchin', x: 6200, y: 455 }, { kind: 'pinkbubble', x: 6630, y: 260 }, { kind: 'fish', x: 7000, y: 340 }, { kind: 'urchin', x: 7700, y: 455 },
    ],
    coins: [[1200, 300], [3310, 300], [4430, 280], [6000, 240], [7410, 290]],
  },
]
