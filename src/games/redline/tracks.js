// ── The six Redline tracks ──
// Each is a closed loop of control points [x, z, y] plus a theme that the
// scenery, sky and physics read. `jumps` are crests at a fraction of the lap:
// the road rises by h metres over `len` metres and then drops away.

// Insert two points around every corner so a Catmull–Rom spline keeps the
// straights straight and makes tight street-style corners.
function rounded(pts, r) {
  // straight lines joined by circular fillets of radius r, sampled every ~8 m
  const n = pts.length, corners = []
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n]
    const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1])
    const ix = (b[0] - a[0]) / d1, iz = (b[1] - a[1]) / d1, ox = (c[0] - b[0]) / d2, oz = (c[1] - b[1]) / d2
    const turn = Math.acos(Math.max(-1, Math.min(1, ix * ox + iz * oz)))
    const t = Math.min(r * Math.tan(turn / 2), d1 / 2.2, d2 / 2.2)
    corners.push({ p0: [b[0] - ix * t, b[1] - iz * t], p1: [b[0] + ox * t, b[1] + oz * t], b, y: b[2] })
  }
  const out = []
  for (let i = 0; i < n; i++) {
    const c = corners[i], nx = corners[(i + 1) % n]
    // fillet as a quadratic Bezier through the corner (close to a circular arc)
    for (let k = 0; k < 6; k++) {
      const t = k / 6, u = 1 - t
      out.push([u * u * c.p0[0] + 2 * u * t * c.b[0] + t * t * c.p1[0], u * u * c.p0[1] + 2 * u * t * c.b[1] + t * t * c.p1[1], c.y])
    }
    const L = Math.hypot(nx.p0[0] - c.p1[0], nx.p0[1] - c.p1[1]), m = Math.max(1, Math.round(L / 8))
    for (let k = 0; k < m; k++) {
      const t = k / m
      out.push([c.p1[0] + (nx.p0[0] - c.p1[0]) * t, c.p1[1] + (nx.p0[1] - c.p1[1]) * t, c.y + (nx.y - c.y) * t])
    }
  }
  return out
}

function ring(n, f) {
  return Array.from({ length: n }, (_, k) => f((k / n) * Math.PI * 2, k))
}

export const TRACKS = [
  {
    id: 'park', name: 'Ridgeback Park', blurb: 'A classic hillside circuit with grandstands, curbs and gravel traps.',
    theme: 'park', time: 'morning', weather: 'clear',
    roadHalf: 7.5, wall: 19.5, mu: 1, curbs: true, gravel: true, start: [0, 0],
    terrain: { amp: 60, base: 4 },
    jumps: [{ at: 0.415, h: 2.2, len: 45 }],
    points: [
      [0, -300, 0], [0, 0, 0], [0, 300, 0], [10, 500, 2], [60, 600, 4], [160, 620, 6],
      [260, 580, 9], [320, 500, 12], [330, 400, 14], [380, 330, 19], [460, 320, 23],
      [520, 360, 22], [600, 380, 16], [700, 340, 9], [760, 240, 4], [770, 100, 0],
      [740, -40, -2], [700, -160, -2], [720, -280, 0], [700, -380, 3], [620, -420, 6],
      [560, -400, 8], [540, -340, 8], [500, -300, 8], [440, -330, 7], [380, -420, 6],
      [300, -500, 4], [180, -540, 2], [80, -500, 1], [20, -420, 0],
    ],
  },
  {
    id: 'city', name: 'Neon City', blurb: 'Night streets between glowing towers. Tight corners, walls everywhere, and a big jump.',
    theme: 'city', time: 'night', weather: 'clear',
    roadHalf: 6.5, wall: 9.2, mu: 1, curbs: false, gravel: false, start: [0, -100],
    terrain: { amp: 0, base: 0, flat: true },
    jumps: [{ at: 0.71, h: 3.0, len: 60 }],
    points: rounded([
      [0, -400, 0], [0, 300, 0], [250, 300, 0], [250, 100, 0], [450, 100, 0], [450, 450, 0],
      [700, 450, 0], [700, -400, 0],
    ], 34),
  },
  {
    id: 'mountain', name: 'Cliffside Pass', blurb: 'Climb 100 m up a mountain on a twisty road with a tunnel, guard rails and sheer drops.',
    theme: 'mountain', time: 'midday', weather: 'clear',
    roadHalf: 6.0, wall: 8.6, mu: 1, curbs: false, gravel: false, start: [0, 0],
    terrain: { amp: 170, base: 20, mountain: true },
    tunnels: [{ from: 0.43, to: 0.5 }],
    jumps: [],
    points: [
      [0, 0, 0], [0, 250, 8], [60, 420, 20], [200, 480, 32], [330, 430, 40], [380, 300, 48], [300, 180, 55],
      [260, 60, 62], [330, -60, 72], [470, -80, 82], [560, 20, 92], [620, 170, 100], [740, 200, 104],
      [850, 120, 100], [880, -40, 90], [820, -200, 75], [700, -300, 58], [540, -360, 40], [380, -380, 25],
      [220, -340, 12], [80, -240, 4],
    ],
  },
  {
    id: 'desert', name: 'Red Canyon', blurb: 'Blast down long straights between red rock walls and fly off three huge jumps.',
    theme: 'desert', time: 'sunset', weather: 'clear',
    roadHalf: 8, wall: 26, mu: 0.97, curbs: false, gravel: false, start: [0, 0],
    terrain: { amp: 30, base: 0, canyon: true },
    jumps: [{ at: 0.05, h: 3.2, len: 60 }, { at: 0.37, h: 4, len: 70 }, { at: 0.72, h: 3.6, len: 60 }],
    points: [
      [0, -500, 0], [0, 0, 0], [0, 400, 0], [80, 600, 6], [300, 680, 10], [520, 600, 6], [600, 400, 0],
      [560, 150, -4], [650, -50, -2], [820, -120, 4], [900, -350, 6], [780, -560, 2], [520, -620, 0],
      [280, -640, 0], [100, -600, 0],
    ],
  },
  {
    id: 'snow', name: 'Frostwood', blurb: 'An icy road through a snowy pine forest. Slippery! Perfect for drifting.',
    theme: 'snow', time: 'morning', weather: 'snow',
    roadHalf: 7, wall: 14, mu: 0.72, curbs: false, gravel: false, start: [0, 0],
    terrain: { amp: 45, base: 6 },
    jumps: [{ at: 0.6, h: 2.0, len: 40 }],
    points: [
      [0, -300, 0], [0, 0, 2], [0, 200, 4], [-60, 380, 8], [-200, 450, 10], [-360, 400, 12], [-420, 250, 10],
      [-340, 120, 7], [-380, -20, 5], [-500, -80, 6], [-560, -240, 8], [-480, -400, 6], [-300, -460, 3],
      [-140, -440, 1],
    ],
  },
  {
    id: 'temple', name: 'Temple of the Sun God', blurb: 'Race around a giant stone god who summons boulders, pillars, lava, storms and monster cars, but sometimes helps you.',
    theme: 'temple', time: 'midday', weather: 'clear', god: true,
    roadHalf: 8, wall: 17, mu: 0.98, curbs: true, gravel: false,
    terrain: { amp: 25, base: 2 },
    jumps: [{ at: 0.3, h: 2.5, len: 50 }],
    points: ring(16, (a, k) => {
      const r = 430 + 90 * Math.sin(2 * a + 0.5) + 40 * Math.sin(5 * a)
      return [Math.cos(a) * r, Math.sin(a) * r, 6 * Math.sin(3 * a) + (k === 0 ? 0 : 0)]
    }),
  },
  {
    id: 'volcano', name: 'Magma Mountain', blurb: 'Race round an erupting volcano. Lava rivers, flying rocks, and jumps right over the lava!',
    theme: 'volcano', time: 'sunset', weather: 'clear',
    roadHalf: 8, wall: 16, mu: 0.98, curbs: true, gravel: false,
    terrain: { amp: 40, base: 0 },
    jumps: [{ at: 0.18, h: 3.4, len: 55 }, { at: 0.47, h: 3.8, len: 60 }, { at: 0.8, h: 3.2, len: 55 }],
    points: ring(18, (a) => { const r = 390 + 70 * Math.sin(3 * a + 1) + 30 * Math.sin(7 * a); return [Math.cos(a) * r, Math.sin(a) * r, 14 + 14 * Math.sin(2 * a)] }),
  },
  {
    id: 'space', name: 'Orbit Station', blurb: 'A road floating in space. Low gravity jumps, loop-the-loops, and the Earth right above you.',
    theme: 'space', time: 'night', weather: 'clear', gravity: 3.2,
    roadHalf: 8, wall: 12, mu: 1, curbs: true, gravel: false,
    terrain: { none: true },
    jumps: [{ at: 0.12, h: 3, len: 50 }, { at: 0.42, h: 4, len: 55 }, { at: 0.72, h: 3.5, len: 50 }],
    loops: [{ at: 0.28, r: 11 }, { at: 0.6, r: 13 }],
    points: ring(16, (a) => { const r = 400 + 110 * Math.sin(2 * a); return [Math.cos(a) * r, Math.sin(a) * r * 0.8, 40 + 35 * Math.sin(3 * a)] }),
  },
  {
    id: 'underwater', name: 'Coral Tube', blurb: 'Drive through a glass tube at the bottom of the ocean. Sharks! Whales! Fish everywhere!',
    theme: 'underwater', time: 'midday', weather: 'clear',
    roadHalf: 6.5, wall: 7.4, mu: 1, curbs: false, gravel: false,
    terrain: { amp: 30, base: -6 },
    tunnels: [{ from: 0, to: 1 }],
    jumps: [],
    points: ring(16, (a) => { const r = 360 + 60 * Math.sin(3 * a) + 40 * Math.cos(5 * a); return [Math.cos(a) * r, Math.sin(a) * r, 4 * Math.sin(4 * a)] }),
  },
  {
    id: 'candy', name: 'Sugar Rush', blurb: 'A rainbow road through candy land: candy-cane walls, lollipop trees and bouncy jelly bumpers.',
    theme: 'candy', time: 'midday', weather: 'clear', softWalls: true,
    roadHalf: 8, wall: 14, mu: 1, curbs: true, gravel: false,
    terrain: { amp: 35, base: 0 },
    jumps: [{ at: 0.35, h: 3, len: 50 }, { at: 0.75, h: 2.6, len: 45 }],
    points: rounded([[0, -320, 0], [0, 260, 4], [180, 360, 8], [380, 260, 10], [300, 60, 6], [460, -80, 4], [420, -320, 2], [220, -420, 0]], 70),
  },
  {
    id: 'zero', name: '0 Dimension', blurb: 'Impossible everything. Floating neon road in the void, crazy loops, glitches and portals that warp you ahead.',
    theme: 'zero', time: 'night', weather: 'clear', gravity: 6,
    roadHalf: 7.5, wall: 11, mu: 1.02, curbs: true, gravel: false,
    terrain: { none: true },
    jumps: [{ at: 0.2, h: 4, len: 45 }, { at: 0.66, h: 4.5, len: 50 }],
    loops: [{ at: 0.1, r: 12 }, { at: 0.38, r: 15 }, { at: 0.86, r: 11 }],
    portals: [{ from: 0.5, to: 0.58 }],
    points: ring(14, (a, k) => { const r = 380 + 120 * Math.sin(2 * a + 0.4) * (k % 2 ? 1 : 0.7); return [Math.cos(a) * r, Math.sin(a) * r, 30 + 45 * Math.sin(2 * a) * Math.cos(a)] }),
  },
  {
    id: 'arena', name: 'Smash Bowl', blurb: 'A huge round stadium. Made for battles, demolition derbies and messing around.',
    theme: 'arena', time: 'night', weather: 'clear', softWalls: true,
    roadHalf: 26, wall: 30, mu: 1, curbs: false, gravel: false,
    terrain: { amp: 10, base: 0 },
    jumps: [{ at: 0.25, h: 1.2, len: 30 }, { at: 0.75, h: 1.2, len: 30 }],
    points: ring(12, (a) => [Math.cos(a) * 95, Math.sin(a) * 95, 0]),
  },
  {
    id: 'stunt', name: 'Stunt Park', blurb: 'Ramps everywhere, loop-the-loops and boost pads. Do flips and spins in the air for points!',
    theme: 'stunt', time: 'midday', weather: 'clear', softWalls: true, gravity: 7,
    roadHalf: 10, wall: 16, mu: 1, curbs: true, gravel: false,
    terrain: { amp: 12, base: 0 },
    jumps: [{ at: 0.08, h: 4, len: 45 }, { at: 0.22, h: 5, len: 50 }, { at: 0.42, h: 3.5, len: 40 }, { at: 0.58, h: 5.5, len: 55 }, { at: 0.78, h: 4, len: 45 }, { at: 0.92, h: 3, len: 35 }],
    loops: [{ at: 0.32, r: 12 }, { at: 0.68, r: 13 }],
    points: rounded([[0, -260, 0], [0, 260, 0], [260, 260, 0], [260, -260, 0]], 80),
  },
]

export const trackById = id => TRACKS.find(t => t.id === id) || TRACKS[0]
