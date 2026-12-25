// ── Dream Machine: puzzle levels & silly jobs ────────────────────────────
// fixed: parts that are already there (you can't move them)
// palette: what you're allowed to add (and how many)
// stars: [3-star max parts, 2-star max parts]
// solution: one way to do it (used by the Hint button and by our tests)

// a ball sitting on top of a ramp, ready to roll (dir 1 = rolls right)
const starter = (x, y = 0, dir = 1, type = 'ball') => [
  { type: 'ramp', x, y, z: 0, rot: dir > 0 ? 4 : 0, tilt: 2 },
  { type, x: x - dir * 0.8, y: y + 0.95, z: 0 },
]
const dominoes = (x0, n, gap = 0.42, z0 = 0, z1 = 0) => Array.from({ length: n }, (_, i) => ({ type: 'domino', x: x0 + i * gap, y: 0, z: z0 + (z1 - z0) * i / Math.max(1, n - 1) }))

export const LEVELS = [
  {
    id: 'l1', name: 'Domino Dash', emoji: '🔔', goal: 'ring', desc: 'Ring the bell! The ball rolls down the ramp, but the bell is off to the side. Line up dominoes to reach it.',
    fixed: [...starter(-6.4), { type: 'bell', x: 1.6, y: 0, z: -1.6 }],
    palette: { domino: 18 }, stars: [14, 16],
    solution: dominoes(-4.7, 15, 0.42, 0, -1.6),
  },
  {
    id: 'l2', name: 'Bounce Shot', emoji: '🥤', goal: 'cup', item: 'ball', desc: 'The cup is off to the side! Put a wall at an angle (R to turn it) so the ball bounces into the cup.',
    fixed: [...starter(-6), { type: 'cup', x: 1.3, y: 0, z: 1.8, rot: 7 }],
    palette: { wall: 2, ramp: 1 }, stars: [1, 2],
    solution: [{ type: 'wall', x: 0, y: 0, z: 0, rot: 1 }],
  },
  {
    id: 'l3', name: 'Boing!', emoji: '🎈', goal: 'pop', desc: 'Pop the balloon up high! Something bouncy might help…',
    fixed: [...starter(-5), { type: 'balloon', x: 0.3, y: 2.2, z: 0 }],
    palette: { spring: 1, wall: 1, ramp: 1 }, stars: [2, 3],
    solution: [{ type: 'spring', x: 0, y: 0, z: 0 }, { type: 'wall', x: 0.75, y: 0, z: 0 }],
  },
  {
    id: 'l4', name: 'Breakfast Time!', emoji: '🍞', goal: 'plate', job: true, desc: 'SILLY JOB: make breakfast! Bonk the toaster so the toast lands on the plate.',
    fixed: [...starter(-6), { type: 'plate', x: 2.0, y: 0, z: 0 }],
    palette: { toaster: 1, domino: 10, wall: 1 }, stars: [1, 4],
    solution: [{ type: 'toaster', x: 1.0, y: 0, z: 0, rot: 0 }],
  },
  {
    id: 'l5', name: 'Seesaw Launch', emoji: '🎈', goal: 'pop', desc: 'A bowling ball will roll off the shelf. Put a seesaw where it lands, with a ball on the other end, and FLING it at the balloon!',
    fixed: [{ type: 'plank', x: -4.2, y: 2.88, z: 0, tilt: 0 }, ...starter(-6.2, 3.0, 1, 'bowling'), { type: 'balloon', x: 3.2, y: 3.7, z: 0 }],
    palette: { seesaw: 1, ball: 1, ramp: 1 }, stars: [2, 3],
    solution: [{ type: 'seesaw', x: 0, y: 0, z: 0 }, { type: 'ball', x: 1.05, y: 0.62, z: 0 }],
  },
  {
    id: 'l6', name: 'Feed the Doggo', emoji: '🐶', goal: 'bowl', item: 'bone', job: true, desc: 'SILLY JOB: the doggo is hungry! Get the bone into the dog bowl.',
    fixed: [{ type: 'bone', x: -3, y: 0, z: 0 }, { type: 'bowl', x: -1.0, y: 0, z: 0 }, { type: 'dog', x: 0.2, y: 0, z: 0 }],
    palette: { fan: 1, conveyor: 2, wall: 1 }, stars: [1, 2],
    solution: [{ type: 'fan', x: -3.8, y: 0, z: 0, rot: 0 }],
  },
  {
    id: 'l7', name: 'Fire the Cannon', emoji: '💣', goal: 'ring', desc: 'The bell is far away. Bonk the cannon to fire it!',
    fixed: [...starter(-6.5), { type: 'wall', x: -0.5, y: 0, z: 0 }, { type: 'bell', x: 1.3, y: 0, z: 0 }],
    palette: { cannon: 1, ramp: 1 }, stars: [1, 2],
    solution: [{ type: 'cannon', x: -4.1, y: 0, z: 0, rot: 0 }],
  },
  {
    id: 'l8', name: 'KABOOM!', emoji: '🧨', goal: 'pop', desc: 'Three balloons! One BIG explosion should do it.',
    fixed: [...starter(-6), { type: 'balloon', x: 0.2, y: 0.1, z: -1.0 }, { type: 'balloon', x: 0.6, y: 0.8, z: 0 }, { type: 'balloon', x: 0.2, y: 0.1, z: 1.0 }],
    palette: { tnt: 1, bowling: 1, wall: 1 }, stars: [1, 2],
    solution: [{ type: 'tnt', x: -0.5, y: 0, z: 0 }],
  },
  {
    id: 'l9', name: 'Wake Up, Grandpa!', emoji: '👴', goal: 'ring', job: true, desc: 'SILLY JOB: Grandpa slept through his alarm! Get the ball over the wall to ring the bell by his bed.',
    fixed: [...starter(-6.5), { type: 'wall', x: -1.6, y: 0, z: 0 }, { type: 'bell', x: -0.1, y: 0, z: 0 }, { type: 'grandpa', x: 2.2, y: 0, z: 0 }],
    palette: { spring: 1, ramp: 1, domino: 6 }, stars: [1, 2],
    solution: [{ type: 'spring', x: -3.4, y: 0, z: 0 }],
  },
  {
    id: 'l10', name: 'Portal Panic', emoji: '🌀', goal: 'cup', item: 'ball', desc: 'A giant wall is in the way! Make a shortcut with portals.',
    fixed: [...starter(-6.5), { type: 'wall', x: -1, y: 0, z: 0 }, { type: 'wall', x: -1, y: 1.2, z: 0 }, { type: 'wall', x: -1, y: 2.4, z: 0 }, { type: 'cup', x: 3, y: 0, z: 0 }],
    palette: { portalA: 1, portalB: 1, wall: 1 }, stars: [2, 3],
    solution: [{ type: 'portalA', x: -3.5, y: 0, z: 0, rot: 0 }, { type: 'portalB', x: 0.6, y: 0, z: 0, rot: 0 }, { type: 'wall', x: 3.65, y: 0, z: 0 }],
  },
  {
    id: 'l11', name: 'Laser Show', emoji: '🔦', goal: 'pop', desc: 'Two balloons are hiding behind glass. Light the rocket and let it fly up!',
    fixed: [{ type: 'balloon', x: 1, y: 3.4, z: 0 }, { type: 'balloon', x: -2, y: 0.4, z: 1.6 }],
    palette: { laser: 2, rocket: 1 }, stars: [2, 3],
    solution: [{ type: 'rocket', x: 1, y: 0, z: 0 }, { type: 'laser', x: -1, y: 0, z: 0, rot: 0 }, { type: 'laser', x: -4, y: 1.2, z: 1.6, rot: 0 }],
  },
  {
    id: 'l12', name: 'Brush the Dino\'s Teeth', emoji: '🦖', goal: 'mouth', item: 'brush', job: true, desc: 'SILLY JOB: T-Rex has a toothache! Blow the toothbrush along, then BOING it up into the dino\'s mouth.',
    fixed: [{ type: 'brush', x: -1.8, y: 0, z: 0 }, { type: 'dino', x: 6.25, y: 0, z: 0 }],
    palette: { fan: 1, spring: 1, ramp: 1, seesaw: 1, bowling: 1 }, stars: [2, 3],
    solution: [{ type: 'fan', x: -2.6, y: 0, z: 0, rot: 0 }, { type: 'spring', x: -0.6, y: 0, z: 0 }],
  },
  {
    id: 'l13', name: 'Upside-Down!', emoji: '🔃', goal: 'pop', desc: 'The balloon is stuck to the ceiling. Who needs gravity anyway?',
    fixed: [...starter(-5.5), { type: 'balloon', x: 1.2, y: 4.6, z: 0 }, { type: 'ball', x: 1.2, y: 0, z: 0 }],
    palette: { gravity: 1, domino: 6 }, stars: [1, 3],
    solution: [{ type: 'gravity', x: -2.4, y: 0, z: 0 }],
  },
  {
    id: 'l14', name: 'The Grand Machine', emoji: '🏆', goal: 'ring', desc: 'The big one! Use anything you like. The fewer parts, the more stars.',
    fixed: [...starter(-7.5), { type: 'wall', x: -3, y: 0, z: 0 }, { type: 'wall', x: -3, y: 1.2, z: 0 }, { type: 'bell', x: 6.5, y: 0, z: 0 }],
    palette: { domino: 20, ramp: 2, spring: 2, cannon: 1, tnt: 1, portalA: 1, portalB: 1, fan: 1, conveyor: 2, cat: 1, toaster: 1, rocket: 1, laser: 1 }, stars: [3, 6],
    solution: [{ type: 'portalA', x: -5, y: 0, z: 0, rot: 0 }, { type: 'portalB', x: -1.5, y: 0, z: 0, rot: 0 }, { type: 'cannon', x: 0.5, y: 0, z: 0, rot: 0 }],
  },
]

// new parts unlock as you beat levels (everything is free in Free Build on localhost)
export const UNLOCKS = { classic: 0, silly: 3, boom: 6, magic: 9 }
