// ── the spaceship: rooms joined by halls, vents, task spots ──
export const WORLD_W = 2600, WORLD_H = 1760

// rooms: [id, name, x, y, w, h, floor color]
export const ROOMS = [
  ['engines', 'Engine Room', 150, 200, 420, 360, '#c8c4d8'],
  ['mess', 'Mess Hall', 1050, 200, 520, 360, '#d8d4c4'],
  ['bridge', 'Bridge', 2030, 200, 420, 360, '#c4d4e8'],
  ['med', 'Med Bay', 620, 780, 320, 260, '#d4ece4'],
  ['elec', 'Electrical', 1640, 780, 320, 260, '#e8e4c0'],
  ['reactor', 'Reactor', 150, 1240, 420, 340, '#e4c8c8'],
  ['green', 'Greenhouse', 1050, 1240, 520, 340, '#cce4c0'],
  ['storage', 'Storage', 2030, 1240, 420, 340, '#d8ccb8'],
].map(([id, name, x, y, w, h, color]) => ({ id, name, x, y, w, h, color }))

// halls between rooms: [x, y, w, h]
export const HALLS = [
  [570, 330, 480, 100], [1570, 330, 460, 100], // top
  [570, 1360, 480, 100], [1570, 1360, 460, 100], // bottom
  [300, 560, 100, 680], [2180, 560, 100, 680], [1260, 560, 100, 680], // up and down
  [400, 860, 220, 90], [1960, 860, 220, 90], [940, 860, 320, 90], [1360, 860, 280, 90], // across the middle
].map(([x, y, w, h]) => ({ x, y, w, h }))

const AREAS = [...ROOMS, ...HALLS]
const inAny = (px, py) => AREAS.some(a => px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h)
// can a robot (radius r) stand here?
export function walkable(x, y, r = 18) {
  for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) if (!inAny(x + dx, y + dy)) return false
  return true
}
export const roomAt = (x, y) => ROOMS.find(R => x >= R.x && x <= R.x + R.w && y >= R.y && y <= R.y + R.h) || null

// vents: id, x, y, and which vents each one leads to
export const VENTS = [
  { id: 'v1', x: 480, y: 260, to: ['v2', 'v3'] }, { id: 'v2', x: 480, y: 1520, to: ['v1', 'v3'] }, { id: 'v3', x: 690, y: 980, to: ['v1', 'v2'] },
  { id: 'v4', x: 1110, y: 260, to: ['v5'] }, { id: 'v5', x: 1510, y: 1520, to: ['v4'] },
  { id: 'v6', x: 2390, y: 500, to: ['v7', 'v8'] }, { id: 'v7', x: 2390, y: 1290, to: ['v6', 'v8'] }, { id: 'v8', x: 1920, y: 820, to: ['v6', 'v7'] },
]
export const BUTTON = { x: 1310, y: 380 } // the emergency meeting button
export const LIGHTS_PANEL = { x: 1910, y: 990 }
export const REACTOR_PANEL = { x: 360, y: 1290 }
// task spots: id, type, x, y
export const TASKS = [
  ['eng-fuel', 'fuel', 230, 290], ['eng-wires', 'wires', 520, 500],
  ['mess-dl', 'download', 1500, 260], ['mess-swipe', 'swipe', 1120, 510],
  ['br-aim', 'aim', 2370, 300], ['br-dl', 'download', 2100, 510],
  ['med-scan', 'scan', 780, 900],
  ['el-wires', 'wires', 1700, 830], ['el-gears', 'gears', 1700, 990],
  ['re-gears', 'gears', 230, 1520], ['re-fuel', 'fuel', 500, 1300],
  ['gr-water', 'water', 1110, 1300], ['gr-aim', 'aim', 1500, 1300],
  ['st-swipe', 'swipe', 2100, 1520], ['st-wires', 'wires', 2390, 1520],
].map(([id, type, x, y]) => ({ id, type, x, y }))
export const TASK_NAMES = { fuel: 'Fill the fuel tank', wires: 'Fix the wires', download: 'Download the data', swipe: 'Swipe your card', aim: 'Calibrate the laser', scan: 'Get a robot scan', gears: 'Turn the gears', water: 'Water the plants' }
export const COLORS = [
  ['Red', '#e8403a'], ['Blue', '#3a6ae8'], ['Green', '#3aa84a'], ['Yellow', '#f4c82a'], ['Orange', '#f08a2a'], ['Purple', '#8a4ad8'],
  ['Pink', '#f07ab8'], ['Cyan', '#3ac8d8'], ['Lime', '#8ad83a'], ['White', '#e8e8ee'], ['Brown', '#8a5a3a'], ['Black', '#3a3a48'],
]

// the bots find their way around with these points (room middles and hall middles)
export const NAV = {
  engines: [360, 380], mess: [1310, 380], bridge: [2240, 380], med: [780, 905], elec: [1800, 905], reactor: [360, 1410], green: [1310, 1410], storage: [2240, 1410],
  tl: [810, 380], tr: [1800, 380], bl: [810, 1410], br: [1800, 1410], lv: [350, 905], rv: [2230, 905], cv: [1310, 905],
}
export const NAV_LINKS = [['engines', 'tl'], ['tl', 'mess'], ['mess', 'tr'], ['tr', 'bridge'], ['reactor', 'bl'], ['bl', 'green'], ['green', 'br'], ['br', 'storage'], ['engines', 'lv'], ['lv', 'reactor'], ['lv', 'med'], ['bridge', 'rv'], ['rv', 'storage'], ['rv', 'elec'], ['mess', 'cv'], ['cv', 'green'], ['cv', 'med'], ['cv', 'elec']]
