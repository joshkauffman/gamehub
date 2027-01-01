// ── Loopy Land: the guests! They walk the paths, ride rides, eat, and say what they think ──
import * as THREE from 'three'
import { GRID, TILE } from './park.js'

const FIRST = ['Ava', 'Leo', 'Mia', 'Max', 'Zoe', 'Sam', 'Lily', 'Finn', 'Ruby', 'Jack', 'Ivy', 'Noah', 'Ella', 'Theo', 'Rosa', 'Kai', 'Nora', 'Eli', 'Luna', 'Omar', 'Pia', 'Ben', 'Cleo', 'Dev', 'Gus', 'Hana', 'Iris', 'Jude', 'Kit', 'Milo']
const SHIRTS = ['#ff5a5a', '#5ab8ff', '#5aff8a', '#ffd84a', '#c87aff', '#ff9a3a', '#ffffff', '#3a3a4a', '#ff8ad0', '#3ad8c8']
const SKIN = ['#f4d0b0', '#e8b890', '#c89070', '#8a5a3a', '#f0c8a0']
const MAX = 500
const R = Math.random

export function createGuests(scene) {
  const bodyG = new THREE.CapsuleGeometry(0.22, 0.55, 4, 8); bodyG.translate(0, 0.5, 0)
  const headG = new THREE.SphereGeometry(0.2, 10, 8); headG.translate(0, 1.15, 0)
  const bodies = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAX)
  const heads = new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAX)
  bodies.castShadow = true; bodies.count = 0; heads.count = 0
  const balloonG = new THREE.SphereGeometry(0.22, 8, 6); balloonG.scale(1, 1.2, 1); balloonG.translate(0.25, 2.1, 0)
  const balloons = new THREE.InstancedMesh(balloonG, new THREE.MeshStandardMaterial({ roughness: 0.3 }), MAX); balloons.count = 0
  const umbG = new THREE.ConeGeometry(0.55, 0.3, 10); umbG.translate(0, 1.75, 0)
  const umbrellas = new THREE.InstancedMesh(umbG, new THREE.MeshStandardMaterial({ roughness: 0.4 }), MAX); umbrellas.count = 0
  scene.add(bodies, heads, balloons, umbrellas)
  const list = []
  const m4 = new THREE.Matrix4(), hidden = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color()
  // tol is how scary a ride can be before they won't go on it. About 1 in 4 guests are daredevils who love IMPOSSIBLE rides!
  function add(i, j) {
    if (list.length >= MAX) return null
    const g = {
      id: Math.floor(R() * 1e9), name: FIRST[Math.floor(R() * FIRST.length)] + ' ' + String.fromCharCode(65 + Math.floor(R() * 26)) + '.',
      i, j, x: i * TILE + 1, z: j * TILE + 1, ni: i, nj: j, goal: null, state: 'walk', t: 0, wait: 0,
      fun: 0.5, hunger: R() * 0.3, thirst: R() * 0.3, toilet: R() * 0.2, energy: 0.8 + R() * 0.2, happy: 0.7,
      money: 30 + Math.floor(R() * 60), tol: R() < 0.25 ? 10 + R() * 8 : 2.5 + R() * 7.5, spent: 0, rode: {}, thoughts: [], shirt: SHIRTS[Math.floor(R() * SHIRTS.length)], skin: SKIN[Math.floor(R() * SKIN.length)], balloon: R() < 0.25 ? SHIRTS[Math.floor(R() * SHIRTS.length)] : null, bob: R() * 6, last: null,
    }
    list.push(g); return g
  }
  function think(g, text) { if (g.thoughts[0]?.text === text) return; g.thoughts.unshift({ text, at: Date.now() }); if (g.thoughts.length > 6) g.thoughts.pop() }
  function draw(t, rain) {
    bodies.count = heads.count = balloons.count = umbrellas.count = list.length
    let bi = 0
    list.forEach((g, k) => {
      if (g.state === 'ride' || g.state === 'gone') { bodies.setMatrixAt(k, hidden); heads.setMatrixAt(k, hidden); balloons.setMatrixAt(k, hidden); umbrellas.setMatrixAt(k, hidden); return }
      if (g.umbrella && rain) { m4.makeRotationY(g.face || 0); m4.setPosition(g.x, 0, g.z); umbrellas.setMatrixAt(k, m4); umbrellas.setColorAt(k, col.set(g.balloon || g.shirt)) } else umbrellas.setMatrixAt(k, hidden)
      const bob = g.state === 'walk' ? Math.abs(Math.sin(t * 8 + g.bob)) * 0.06 : 0
      m4.makeRotationY(g.face || 0); m4.setPosition(g.x, bob, g.z)
      bodies.setMatrixAt(k, m4); heads.setMatrixAt(k, m4)
      bodies.setColorAt(k, col.set(g.shirt)); heads.setColorAt(k, col.set(g.skin))
      if (g.balloon) { balloons.setMatrixAt(k, m4); balloons.setColorAt(k, col.set(g.balloon)) } else balloons.setMatrixAt(k, hidden)
      bi++
    })
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = balloons.instanceMatrix.needsUpdate = umbrellas.instanceMatrix.needsUpdate = true
    if (umbrellas.instanceColor) umbrellas.instanceColor.needsUpdate = true
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true
    if (balloons.instanceColor) balloons.instanceColor.needsUpdate = true
    void bi
  }
  function pick(raycaster) {
    let best = null, bd = 1e9
    list.forEach(g => { if (g.state === 'ride' || g.state === 'gone') return; const c = new THREE.Vector3(g.x, 0.8, g.z), d = raycaster.ray.distanceToPoint(c); if (d < 0.6) { const dd = raycaster.ray.origin.distanceTo(c); if (dd < bd) { bd = dd; best = g } } })
    return best
  }
  return { list, add, think, draw, pick, meshes: [bodies, heads, balloons], MAX }
}

// distance maps: from every path tile, how far to a building's entrance (so guests can find their way)
export function distanceMap(paths, start) {
  const D = new Int16Array(GRID * GRID).fill(-1)
  const [si, sj] = start; if (si < 0 || sj < 0 || si >= GRID || sj >= GRID || !paths[si * GRID + sj]) return D
  const q = [si * GRID + sj]; D[q[0]] = 0
  for (let h = 0; h < q.length; h++) { const c = q[h], i = Math.floor(c / GRID), j = c % GRID; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GRID || b >= GRID) continue; const n = a * GRID + b; if (!paths[n] || D[n] >= 0) continue; D[n] = D[c] + 1; q.push(n) } }
  return D
}
