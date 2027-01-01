// ── Loopy Land: the park engine ──
import * as THREE from 'three'
import { PIECES, TIERS, buildTrack, autoFinish, dirOf, sameState, STEP } from './pieces.js'
import { makeTrackMesh, makeStation, makeTrain, Train, placeTrain, showRiders, rateCoaster } from './coaster.js'
import { BUILDS, GRID, TILE, footprint, entranceOf, makeBuild, animateBuild, THEMES } from './park.js'
import { createGuests, distanceMap } from './guests.js'

const R = Math.random
const DAY = 480 // seconds in a day
const GATE = [24, 0]
const PIECE_COST = [60, 120, 200, 350, 800]
export const pieceCost = (id) => PIECES[id].tier < 0 ? 300 : PIECE_COST[PIECES[id].tier]
export const COASTER_COLORS = [{ rail: '#ff3a6a', support: '#ffd84a', train: '#3a8aff' }, { rail: '#3ad8ff', support: '#ffffff', train: '#ff5a3a' }, { rail: '#8aff3a', support: '#5a3a8a', train: '#ffd84a' }, { rail: '#c87aff', support: '#ff9ad8', train: '#ffffff' }, { rail: '#ff9a3a', support: '#3a3a4a', train: '#3ad8c8' }]
const NAMES = ['The Twister', 'Loop-de-Loop', 'Sky Screamer', 'The Big Whoosh', 'Thunder Rails', 'Comet', 'The Wild One', 'Rocket Rider', 'Dragon Dash', 'Impossible!', 'Zoomerang', 'The Mega Flip']

export function newPark() {
  const paths = []
  for (let j = 0; j <= 8; j++) paths.push(24 * GRID + j)
  for (let i = 18; i <= 30; i++) paths.push(i * GRID + 8)
  return { money: 10000, day: 1, t: 0.3, fee: 10, tier: 0, paths, builds: [], coasters: [], earned: 0, guestsTotal: 0, staff: [], v: 1 }
}

export function createGame(canvas, S, hooks = {}) {
  const free = !!hooks.free
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#a8d8ff', 150, 420)
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 900)
  const hemi = new THREE.HemisphereLight('#e8f4ff', '#6aa85a', 1); scene.add(hemi)
  const sun = new THREE.DirectionalLight('#fff4dc', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 300 }); sun.shadow.bias = -0.0005
  scene.add(sun, sun.target)
  // the ground: park grass, with the wide world around it
  const SIZE = GRID * TILE
  const world = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#5aa84a', roughness: 1 })); world.rotation.x = -Math.PI / 2; world.position.set(SIZE / 2, -0.02, SIZE / 2); world.receiveShadow = true; scene.add(world)
  const grassTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#6ad85a'; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 2500; k++) { g.fillStyle = ['#5ac84a', '#7ae86a', '#62d052'][k % 3]; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 3) } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); t.colorSpace = THREE.SRGBColorSpace; return t })()
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.set(SIZE / 2, 0, SIZE / 2); ground.receiveShadow = true; scene.add(ground)
  // a fence around the park and the entrance gate
  const fenceM = new THREE.MeshStandardMaterial({ color: '#ffffff' })
  for (const [x0, z0, x1, z1] of [[0, 0, SIZE, 0], [0, SIZE, SIZE, SIZE], [0, 0, 0, SIZE], [SIZE, 0, SIZE, SIZE]]) { const L = Math.hypot(x1 - x0, z1 - z0), f = new THREE.Mesh(new THREE.BoxGeometry(x1 === x0 ? 0.2 : L, 1, z1 === z0 ? 0.2 : L), fenceM); f.position.set((x0 + x1) / 2, 0.5, (z0 + z1) / 2); scene.add(f) }
  const gate = new THREE.Group(); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 6, 10), new THREE.MeshStandardMaterial({ color: '#ff5a8a' })); p.position.set(s * 2.5, 3, 0); gate.add(p); const top = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffd84a', emissiveIntensity: 0.3 })); top.position.set(s * 2.5, 6.6, 0); gate.add(top) }
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128; { const g = signC.getContext('2d'); const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#ff5a8a'); gr.addColorStop(1, '#8a5aff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 128); g.fillStyle = '#ffffff'; g.font = 'bold 78px "Baloo 2", Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LOOPY LAND', 256, 68) }
  const signT = new THREE.CanvasTexture(signC); signT.colorSpace = THREE.SRGBColorSpace
  for (const back of [0, 1]) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: signT })); sign.position.set(0, 5.2, back ? -0.05 : 0.05); sign.rotation.y = back * Math.PI; gate.add(sign) }
  gate.position.set(GATE[0] * TILE + 1, 0, 0.2); scene.add(gate)
  // trees outside the park
  for (let k = 0; k < 120; k++) { const a = R() * Math.PI * 2, r = 80 + R() * 160, x = SIZE / 2 + Math.cos(a) * r, z = SIZE / 2 + Math.sin(a) * r; if (x > -6 && x < SIZE + 6 && z > -6 && z < SIZE + 6) continue; const t = makeBuild(R() < 0.5 ? 'tree' : 'pine').group; t.position.set(x, 0, z); t.scale.setScalar(1.5 + R() * 1.5); scene.add(t) }

  // ── state ──
  const paths = new Uint8Array(GRID * GRID), occ = new Int32Array(GRID * GRID)
  for (const k of S.paths) paths[k] = 1
  const blds = new Map(), coasters = new Map()
  let uid = 1, dirty = true
  const G = { S, blds, coasters, tool: null, rot: 0, hover: null, mode: 'park', riding: null, building: null, time: 0, msg: [], fx: [] }
  const say = (t) => { G.msg.push({ t, life: 4 }); if (G.msg.length > 4) G.msg.shift(); hooks.msg?.(t) }
  const spend = (n) => { if (free) return true; if (S.money < n) { say(`You need $${n.toLocaleString()} for that.`); return false } S.money -= n; return true }

  // paths are drawn as instanced tiles
  const pathMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE, 0.08, TILE), new THREE.MeshStandardMaterial({ color: '#e8d8b0', roughness: 0.9 }), GRID * GRID); pathMesh.receiveShadow = true; scene.add(pathMesh)
  const edgeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE * 0.92, 0.1, TILE * 0.92), new THREE.MeshStandardMaterial({ color: '#f4e8c8', roughness: 0.9 }), GRID * GRID); scene.add(edgeMesh)
  function drawPaths() { let n = 0; const m = new THREE.Matrix4(); for (let k = 0; k < GRID * GRID; k++) if (paths[k]) { const i = Math.floor(k / GRID), j = k % GRID; m.makeTranslation(i * TILE + 1, 0.04, j * TILE + 1); pathMesh.setMatrixAt(n, m); m.makeTranslation(i * TILE + 1, 0.06, j * TILE + 1); edgeMesh.setMatrixAt(n, m); n++ } pathMesh.count = edgeMesh.count = n; pathMesh.instanceMatrix.needsUpdate = edgeMesh.instanceMatrix.needsUpdate = true }
  drawPaths()

  // ── buildings ──
  function canPlace(def, i, j, r) {
    const [w, d] = footprint(def, r)
    if (i < 0 || j < 0 || i + w > GRID || j + d > GRID) return false
    for (let a = i; a < i + w; a++) for (let b = j; b < j + d; b++) { const k = a * GRID + b; if (occ[k]) return false; if (!def.onPath && paths[k]) return false }
    if (def.kind !== 'decor') { const [ei, ej] = entranceOf(def, i, j, r); if (ei < 0 || ej < 0 || ei >= GRID || ej >= GRID || occ[ei * GRID + ej]) return false }
    return true
  }
  function placeBuild(id, i, j, r, opts = {}) {
    const def = BUILDS[id]
    if (!canPlace(def, i, j, r)) return null
    if (!opts.load && !spend(def.cost)) return null
    const [w, d] = footprint(def, r), { group } = makeBuild(id)
    group.position.set((i + w / 2) * TILE, 0, (j + d / 2) * TILE); group.rotation.y = -r * Math.PI / 2 + (r % 2 ? 0 : 0); group.rotation.y = [0, Math.PI / 2, Math.PI, -Math.PI / 2][r]
    scene.add(group)
    const b = { uid: uid++, id, def, i, j, r, mesh: group, queue: [], riders: [], running: false, t: 0, wait: 0, price: opts.price ?? def.price ?? 0, riders_total: 0, income: 0 }
    for (let a = i; a < i + w; a++) for (let c = j; c < j + d; c++) occ[a * GRID + c] = b.uid
    if (def.kind !== 'decor') {
      b.ent = entranceOf(def, i, j, r); const k = b.ent[0] * GRID + b.ent[1]; if (!paths[k]) { paths[k] = 1; drawPaths() }
      const linked = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => { const x = b.ent[0] + a, y = b.ent[1] + c; return x >= 0 && y >= 0 && x < GRID && y < GRID && paths[x * GRID + y] && !(occ[x * GRID + y]) })
      if (!linked && !opts.load) say(`Connect the ${def.name}'s entrance to a path so guests can get there!`)
    }
    blds.set(b.uid, b); dirty = true
    if (!opts.load) { hooks.sound?.('click'); save() }
    return b
  }
  function removeBuild(b) {
    scene.remove(b.mesh); const [w, d] = footprint(b.def, b.r)
    for (let a = b.i; a < b.i + w; a++) for (let c = b.j; c < b.j + d; c++) occ[a * GRID + c] = 0
    for (const g of [...b.queue, ...b.riders]) release(g, null)
    blds.delete(b.uid); if (!free) S.money += Math.floor(b.def.cost / 2); dirty = true; save()
  }

  // ── roller coasters ──
  function coasterTiles(st) { const [fx, fz] = dirOf(st.h), out = []; for (let k = 0; k < 6; k++) out.push([Math.floor((st.x + fx * (k * 2 + 1)) / TILE), Math.floor((st.z + fz * (k * 2 + 1)) / TILE)]); return out }
  function stationFor(i, j, h) { const [fx, fz] = dirOf(h); return { x: i * TILE + 1 - fx, y: 1, z: j * TILE + 1 - fz, h } }
  function roomBehind(st) { const [fx, fz] = dirOf(st.h), [lx, lz] = dirOf(st.h + 1); for (const k of [14]) for (const side of [-8, 0, 8]) { const x = st.x - fx * k + lx * side, z = st.z - fz * k + lz * side; if (x < 1 || z < 1 || x > SIZE - 1 || z > SIZE - 1) return false } return true }
  function canStation(i, j, h) { const st = stationFor(i, j, h); if (!roomBehind(st)) return false; for (const [a, b] of coasterTiles(st)) { if (a < 0 || b < 0 || a >= GRID || b >= GRID || occ[a * GRID + b] || paths[a * GRID + b]) return false } const e = coasterEntrance(st); return e[0] >= 0 && e[1] >= 0 && e[0] < GRID && e[1] < GRID && !occ[e[0] * GRID + e[1]] }
  function coasterEntrance(st) { const [fx, fz] = dirOf(st.h), [lx, lz] = dirOf(st.h + 1); return [Math.floor((st.x + fx * 5 - lx * 4.4) / TILE), Math.floor((st.z + fz * 5 - lz * 4.4) / TILE)] } // on the platform side
  function makeCoaster(data, load) {
    const c = { uid: uid++, boosts: [...(data.boosts || [])], name: data.name, station: data.station, pieces: [...data.pieces], colors: data.colors || COASTER_COLORS[0], price: data.price ?? 5, open: false, queue: [], riders: [], stats: data.stats || null, mesh: null, st: null, train: null, cars: [], away: true, hold: 0, riders_total: 0, income: 0 }
    for (const [a, b] of coasterTiles(c.station)) occ[a * GRID + b] = c.uid
    c.ent = coasterEntrance(c.station); const k = c.ent[0] * GRID + c.ent[1]; if (!paths[k]) { paths[k] = 1; drawPaths() }
    coasters.set(c.uid, c); rebuildCoaster(c)
    if (load && data.open && c.stats?.ok) c.open = true
    dirty = true
    return c
  }
  function rebuildCoaster(c) {
    for (const m of [c.mesh, c.st, ...c.cars]) if (m) scene.remove(m)
    c.track = buildTrack(c.station, c.pieces)
    c.boosts = c.boosts.filter(i => i < c.pieces.length)
    c.mesh = makeTrackMesh(c.track, c.colors, c.boosts); scene.add(c.mesh)
    c.st = makeStation(c.track, c.colors); scene.add(c.st)
    c.closed = c.pieces.length > 2 && sameState(c.track.end, c.station)
    c.cars = c.closed ? makeTrain(3, c.colors.train) : []; c.cars.forEach(m => scene.add(m))
    c.train = c.closed ? new Train(c.track, c.boosts) : null
    showStuck(c)
    if (c.train) placeTrain(c.train, c.cars)
  }
  function startCoaster(i, j, h) {
    if (!canStation(i, j, h)) { say(roomBehind(stationFor(i, j, h)) ? 'The station needs 6 empty tiles in a row (not on a path).' : 'Leave some room behind the station, so the track can come back into it!'); return null }
    if (!spend(pieceCost('station'))) return null
    const c = makeCoaster({ name: NAMES[Math.floor(R() * NAMES.length)], station: stationFor(i, j, h), pieces: ['station'], colors: COASTER_COLORS[coasters.size % COASTER_COLORS.length] })
    G.building = c; G.mode = 'coaster'; hooks.sound?.('click'); hooks.builder?.(builderInfo())
    const linked = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const x = c.ent[0] + a, y = c.ent[1] + b; return x >= 0 && y >= 0 && x < GRID && y < GRID && paths[x * GRID + y] && !occ[x * GRID + y] })
    if (!linked) setTimeout(() => say('Remember to connect the coaster entrance (next to the station) to a path!'), 1500)
    return c
  }
  const inPark = (p) => p.x > 0.8 && p.x < SIZE - 0.8 && p.z > 0.8 && p.z < SIZE - 0.8
  function addPiece(id) {
    const c = G.building; if (!c) return false
    if (c.closed) { say('The coaster is already finished! Undo a piece to change it.'); return false }
    if (PIECES[id].tier > S.tier && !free) { say('Unlock that piece in the Coaster Lab first.'); return false }
    const test = buildTrack(c.station, [...c.pieces, id]), from = buildTrack(c.station, c.pieces).pts.length
    const bad = test.pts.slice(from).find(p => !inPark(p.p) || (p.p.y < 0.9 && !p.flags.gap))
    if (bad) { say(!inPark(bad.p) ? "That would go outside the park!" : "That would go under the ground!"); hooks.sound?.('boom'); return false }
    if (!spend(pieceCost(id))) return false
    c.pieces.push(id); c.stats = null; rebuildCoaster(c); hooks.sound?.('tick')
    if (c.closed) { say('The track is complete! Press "Test it" to send a train around.'); hooks.sound?.('win') }
    hooks.builder?.(builderInfo()); return true
  }
  function undoPiece() { const c = G.building; if (!c || c.pieces.length <= 1) return; const id = c.pieces.pop(); if (!free) S.money += Math.floor(pieceCost(id) / 2); c.stats = null; c.open = false; rebuildCoaster(c); hooks.builder?.(builderInfo()) }
  function finishForMe() {
    const c = G.building; if (!c || c.closed) return
    const fin = autoFinish(c.station, c.pieces, [1, SIZE - 1, 1, SIZE - 1])
    if (!fin) { say("Hmm, I can't find a way back to the station from there. Try turning back toward it first."); return }
    const cost = fin.reduce((a, id) => a + pieceCost(id), 0); if (!spend(cost)) return
    c.pieces.push(...fin); c.stats = null; rebuildCoaster(c); say(`Added ${fin.length} pieces to finish the track!`); hooks.sound?.('win'); hooks.builder?.(builderInfo())
  }
  function testCoaster() {
    const c = G.building || G.selCoaster; if (!c || !c.closed) { say('Finish the track first (it has to come back to the station).'); return null }
    c.stats = rateCoaster(c.track, c.pieces, c.boosts)
    const where = c.stats.problem !== null ? `piece #${c.stats.problem} (${c.stats.problemName})` : 'the track'
    if (c.stats.crashed) say(`Oh no! The train was too slow for the jump at ${where} and landed in the safety pillows! Press "Give it a boost!"`)
    else if (c.stats.stuck) say(`The train got stuck at ${where}! It didn't have enough speed. Press "Give it a boost!" (or add a chain lift before it).`)
    else say(`Test run done! Fun ${c.stats.excitement}, Scary ${c.stats.intensity}. ${c.stats.impossible ? 'It is IMPOSSIBLE... but it works!' : ''}`)
    c.train = new Train(c.track, c.boosts); showStuck(c); hooks.builder?.(builderInfo()); if (G.selCoaster === c && !G.building) hooks.select?.(coasterInfo(c)); save(); return c.stats
  }
  // "Give it a boost!": add booster wheels before the trouble spot until the train makes it around
  function boostFix() {
    const c = G.building || G.selCoaster; if (!c || !c.closed) return
    let added = 0, r = rateCoaster(c.track, c.pieces, c.boosts)
    for (let k = 0; k < 10 && !r.ok; k++) {
      const p = r.problem ?? c.pieces.length - 1
      let pick = null
      for (let q = p; q >= 1; q--) if (!c.boosts.includes(q) && !PIECES[c.pieces[q]].flags?.station) { pick = q; if (q < p) break }
      if (pick === null) break
      if (!spend(150)) break
      c.boosts.push(pick); added++
      r = rateCoaster(c.track, c.pieces, c.boosts)
    }
    c.stats = r; rebuildCoaster(c)
    say(r.ok && !added ? 'Good news: this coaster already makes it all the way around!' : r.ok ? `Added ${added} booster${added === 1 ? '' : 's'} (the glowing blue strips). The train makes it all the way around now!` : "Even boosters can't save this one. Try a smaller hill or a chain lift.")
    hooks.sound?.(r.ok ? 'win' : 'boom'); hooks.builder?.(builderInfo()); if (!G.building) hooks.select?.(coasterInfo(c)); save()
  }
  // a big red STUCK sign where the train gave up
  function showStuck(c) {
    if (c.stuckMark) { scene.remove(c.stuckMark); c.stuckMark = null }
    if (!c.stats || c.stats.ok || c.stats.problem === null || !c.track) return
    const start = c.track.pieceStarts[c.stats.problem], P = c.track.pts[Math.min(c.track.pts.length - 1, start + 4)]
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 112; const g = cv.getContext('2d'); g.fillStyle = '#ff3a3a'; g.beginPath(); g.roundRect(6, 6, 372, 100, 24); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#ffffff'; g.font = 'bold 50px Fredoka, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.stats.crashed ? 'TOO SLOW!' : 'STUCK HERE!', 192, 58, 340)
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(9.6, 2.8, 1); sp.position.copy(P.p).add(new THREE.Vector3(0, 5, 0)); sp.renderOrder = 10
    scene.add(sp); c.stuckMark = sp
  }
  function doneBuilding() { const c = G.building; if (!c) return; if (!c.closed) { say('The track needs to come back to the station first. Try "Finish it for me".'); return } if (!c.stats) testCoaster(); G.building = null; G.mode = 'park'; G.selCoaster = c; hooks.builder?.(null); hooks.select?.(coasterInfo(c)); save() }
  function removeCoaster(c) { for (const m of [c.mesh, c.st, c.stuckMark, ...c.cars]) if (m) scene.remove(m); for (const [a, b] of coasterTiles(c.station)) occ[a * GRID + b] = 0; for (const g of [...c.queue, ...c.riders]) release(g, null); coasters.delete(c.uid); if (!free) S.money += c.pieces.reduce((a, id) => a + Math.floor(pieceCost(id) / 3), 0); if (G.building === c) { G.building = null; G.mode = 'park'; hooks.builder?.(null) } dirty = true; save() }
  function builderInfo() { const c = G.building; if (!c) return null; return { name: c.name, pieces: [...c.pieces], closed: c.closed, stats: c.stats, boosts: c.boosts.length, length: Math.round(c.track.length), endY: Math.round(c.track.end.y), tier: S.tier } }
  function coasterInfo(c) { return { broken: !!c.broken, type: 'coaster', uid: c.uid, name: c.name, stats: c.stats, open: c.open, price: c.price, queue: c.queue.length, riders: c.riders_total, income: c.income, closed: c.closed, pieces: c.pieces.length } }
  function bldInfo(b) { return { broken: !!b.broken, type: b.def.kind, uid: b.uid, id: b.id, name: b.def.name, price: b.price, queue: b.queue.length, riders: b.riders_total, income: b.income, def: b.def } }

  // ── guests ──
  const guests = createGuests(scene)
  const maps = new Map()
  function mapFor(key, ent) { if (dirty) { maps.clear(); dirty = false } let m = maps.get(key); if (!m) { m = distanceMap(paths, ent); maps.set(key, m) } return m }
  const targets = () => [...[...blds.values()].filter(b => b.def.kind !== 'decor' && !b.broken).map(b => ({ key: 'b' + b.uid, b, ent: b.ent })), ...[...coasters.values()].filter(c => c.open && !c.broken).map(c => ({ key: 'c' + c.uid, c, ent: c.ent }))]
  function reach(g, t) { const m = mapFor(t.key, t.ent); return m[g.i * GRID + g.j] }
  function chooseGoal(g) {
    const all = targets().filter(t => reach(g, t) >= 0)
    const need = (sells) => all.filter(t => t.b && t.b.def.sells === sells).sort((a, b) => reach(g, a) - reach(g, b))[0]
    if (g.energy < 0.12 || g.happy < 0.12 || g.t > 600 + (g.id % 300) || (g.money < 2 && g.fun < 0.3)) { g.goal = { key: 'exit', ent: GATE, exit: true }; guests.think(g, g.happy < 0.2 ? 'This park is no fun. I want to go home!' : 'What a great day! Time to go home.'); return }
    if (G.rain && !g.umbrella) { const t = need('umbrella'); if (t && g.money >= t.b.price) { g.goal = t; return } }
    if (g.toilet > 0.75) { const t = need('toilet'); if (t) { g.goal = t; return } guests.think(g, 'I really need a bathroom! I can\'t find one!'); g.happy -= 0.02 }
    if (g.hunger > 0.65) { const t = need('food'); if (t) { g.goal = t; return } guests.think(g, "I'm hungry but there's nowhere to eat.") }
    if (g.thirst > 0.65) { const t = need('drink'); if (t) { g.goal = t; return } guests.think(g, "I'm so thirsty...") }
    const rides = all.filter(t => (t.c && t.c.stats) || (t.b && t.b.def.kind === 'ride'))
    const ok = rides.filter(t => { const int = t.c ? t.c.stats.intensity : t.b.def.int; return int <= g.tol + 0.8 && g.last !== t.key })
    const tooScary = rides.filter(t => (t.c ? t.c.stats.intensity : t.b.def.int) > g.tol + 0.8)
    if (!ok.length) { if (tooScary.length && R() < 0.4) { const t = tooScary[Math.floor(R() * tooScary.length)], nm = t.c ? t.c.name : t.b.def.name; guests.think(g, `${nm} looks WAY too scary for me!`) } else if (!rides.length && R() < 0.3) guests.think(g, "There aren't any rides to go on yet."); g.goal = null; g.wander = 6; return }
    const w = ok.map(t => ((t.c ? t.c.stats.excitement : t.b.def.exc) + 1) * (G.rain ? (t.b?.def.indoor ? 4 : 0.6) : 1)), tot = w.reduce((a, b) => a + b, 0)
    let r = R() * tot; g.goal = ok.find((t, k) => (r -= w[k]) <= 0) || ok[0]
  }
  function stepGuest(g, dt) {
    g.t += dt
    g.hunger += dt * 0.0075; g.thirst += dt * 0.009; g.toilet += dt * 0.005; g.energy -= dt * 0.0011; g.fun = Math.max(0, g.fun - dt * 0.004)
    const want = Math.max(0, Math.min(1, 0.45 + g.fun * 0.55 - Math.max(0, g.hunger - 0.7) - Math.max(0, g.thirst - 0.7) - Math.max(0, g.toilet - 0.8) * 1.2))
    g.happy += (want - g.happy) * dt * 0.08
    extras(g, dt)
    if (g.state === 'queue' || g.state === 'ride') return
    if (g.state === 'use') { g.wait -= dt; if (g.wait <= 0) g.state = 'walk'; return }
    // walk toward the next tile
    const tx = g.ni * TILE + 1 + (g.off || 0), tz = g.nj * TILE + 1 + (g.offz || 0), dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz), sp = 2.3 * dt
    if (d > sp) { g.x += dx / d * sp; g.z += dz / d * sp; g.face = Math.atan2(dx, dz); return }
    g.x = tx; g.z = tz; g.pi = g.i; g.pj = g.j; g.i = g.ni; g.j = g.nj
    if (!g.goal) { g.wander = (g.wander || 0) - 1; if (g.wander <= 0 || R() < 0.15) chooseGoal(g) }
    // arrived?
    if (g.goal && g.i === g.goal.ent[0] && g.j === g.goal.ent[1]) { arrive(g); return }
    // pick the next tile
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [g.i + a, g.j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < GRID && b < GRID && paths[a * GRID + b])
    let next = null
    if (g.goal) { const m = mapFor(g.goal.key, g.goal.ent), here = m[g.i * GRID + g.j]; if (here < 0) { g.goal = null } else { const down = nb.filter(([a, b]) => m[a * GRID + b] >= 0 && m[a * GRID + b] < here); next = down[Math.floor(R() * down.length)] } }
    if (!next) { const fwd = nb.filter(([a, b]) => !(a === g.pi && b === g.pj)); const opts = fwd.length ? fwd : nb; next = opts[Math.floor(R() * opts.length)] }
    if (next) { g.ni = next[0]; g.nj = next[1]; g.off = (R() - 0.5) * 0.9; g.offz = (R() - 0.5) * 0.9 }
    // a nice view?
    if (R() < 0.01) { let pretty = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = (g.i + a) * GRID + g.j + b, u = occ[k]; if (u > 0 && blds.get(u)?.def.kind === 'decor') pretty++ } if (pretty >= 3) { guests.think(g, 'This park is so pretty!'); g.fun += 0.05 } }
  }
  function arrive(g) {
    const t = g.goal; g.goal = null
    if (t.exit) { g.state = 'gone'; return }
    const price = t.c ? t.c.price : t.b.price
    const name = t.c ? t.c.name : t.b.def.name
    const value = t.c ? 1 + t.c.stats.excitement * 1.3 : t.b.def.kind === 'ride' ? 1 + t.b.def.exc * 1.3 : 6
    if (price > g.money) { guests.think(g, `I don't have enough money for ${name}.`); return }
    if (price > value) { guests.think(g, `$${price} for ${name}? That's way too much!`); g.last = t.key; return }
    g.money -= price; g.spent += price; S.money += price; S.earned += price
    if (t.c) { t.c.income += price; t.c.queue.push(g) } else { t.b.income += price }
    if (t.b && t.b.def.kind === 'stall') {
      const s = t.b.def.sells; g.state = 'use'; g.wait = 2.5
      if (s === 'food') { g.hunger = 0; guests.think(g, t.b.id === 'icecream' ? 'Mmm, this ice cream is so good!' : 'That burger was yummy!') }
      if (s === 'drink') { g.thirst = 0; g.toilet += 0.25; guests.think(g, 'Ahh, lemonade!') }
      if (s === 'toilet') { g.toilet = 0; guests.think(g, 'Phew! That was close.') }
      if (s === 'food' || s === 'drink') dropLitter(g)
      if (s === 'umbrella') { g.umbrella = true; guests.think(g, 'Yay, an umbrella! Now I can stay dry.') }
      t.b.riders_total++
      return
    }
    if (t.b) t.b.queue.push(g)
    g.state = 'queue'; g.qFor = t; g.last = t.key
    g.off = (R() - 0.5) * 1.4; g.offz = (R() - 0.5) * 1.4; g.x = t.ent[0] * TILE + 1 + g.off; g.z = t.ent[1] * TILE + 1 + g.offz
  }
  function release(g, info) {
    g.state = 'walk'; const t = g.qFor; g.qFor = null
    if (t) { g.i = g.ni = t.ent[0]; g.j = g.nj = t.ent[1]; g.x = g.i * TILE + 1; g.z = g.j * TILE + 1 }
    if (!info) return
    if (info.int > g.tol + 0.5) { guests.think(g, `${info.name} was TOO scary! I'm shaking!`); g.happy -= 0.1; g.fun += 0.1 }
    else if (info.exc >= 8) { guests.think(g, info.imp ? `${info.name} is IMPOSSIBLE! How does it even work?!` : `${info.name} was the BEST ride EVER!`); g.fun += 0.6 }
    else if (info.exc >= 5) { guests.think(g, `${info.name} was AMAZING!`); g.fun += 0.45 }
    else if (info.exc >= 3) { guests.think(g, `${info.name} was really fun!`); g.fun += 0.3 }
    else { guests.think(g, `${info.name} was okay.`); g.fun += 0.15 }
    if (info.nau > 4 && R() < 0.35) { guests.think(g, 'Whoa... I feel a little dizzy.'); g.energy -= 0.05 }
    g.fun = Math.min(1.2, g.fun)
  }
  function spawnGuests(dt) {
    const rides = [...blds.values()].filter(b => b.def.kind === 'ride'), open = [...coasters.values()].filter(c => c.open)
    const pull = rides.reduce((a, b) => a + b.def.exc, 0) + open.reduce((a, c) => a + c.stats.excitement * 1.5, 0)
    const rate = 0.04 + pull * 0.012 * (0.5 + rating() / 1000)
    G.spawnAcc = (G.spawnAcc || 0) + rate * dt
    while (G.spawnAcc > 1) { G.spawnAcc -= 1; if (guests.list.filter(g => g.state !== 'gone').length >= guests.MAX - 5) break; const g = guests.add(GATE[0], GATE[1]); if (!g) break; g.money -= Math.min(g.money, S.fee); S.money += S.fee; S.earned += S.fee; S.guestsTotal++; g.ni = GATE[0]; g.nj = GATE[1] + 1; if (g.money < 0) g.money = 0 }
  }
  function rating() { const list = guests.list.filter(g => g.state !== 'gone'); if (!list.length) return 500; return Math.round(Math.min(999, list.reduce((a, g) => a + g.happy, 0) / list.length * 800 + Math.min(200, (blds.size + coasters.size * 3) * 8))) }

  // ── rides running ──
  function stepRides(dt) {
    for (const b of blds.values()) {
      if (b.def.kind !== 'ride') { animateBuild(b, dt, G.time); continue }
      if (b.broken) { b.running = false; animateBuild(b, dt, G.time); continue }
      if (!b.running) { b.wait += dt; if (b.queue.length && (b.queue.length >= b.def.cap / 2 || b.wait > 6)) { b.riders = b.queue.splice(0, b.def.cap); b.riders.forEach(g => { g.state = 'ride' }); b.running = true; b.t = 0; b.riders_total += b.riders.length } }
      else { b.t += dt; if (b.t >= b.def.cycle) { b.running = false; b.wait = 0; const info = { name: b.def.name, exc: b.def.exc, int: b.def.int, nau: b.def.nau }; b.riders.forEach(g => release(g, info)); b.riders = []; if (R() < 0.04) breakDown(b) } }
      animateBuild(b, dt, G.time)
    }
    for (const c of coasters.values()) {
      if (!c.train) continue
      const T = c.train
      if (c.broken) { T.v = 0; placeTrain(T, c.cars); continue }
      if (c.hold > 0) { c.hold -= dt; T.v = 0; if (c.hold <= 0) { T.v = 6; c.away = false } }
      else {
        const sub = 3, h = dt / sub
        for (let k = 0; k < sub; k++) { const out = T.step(h); if (out.fireworks) fireworks(out.fireworks); if (out.crash) { say(`${c.name} missed the jump! Into the safety pillows it goes.`); c.riders.forEach(g => release(g, { name: c.name, exc: 2, int: 3, nau: 0 })); c.riders = [] } if (out.portal && G.riding === c) hooks.sound?.('secret') }
        if (T.state === 'run' && T.s > 14) c.away = true
        // a lap is done: stop in the station, let riders off, let new riders on
        if (c.open && c.away && T.state === 'run' && T.s > 5 && T.s < 10) {
          c.hold = 3.5; c.away = false; T.v = 0
          const info = { name: c.name, exc: c.stats.excitement, int: c.stats.intensity, nau: c.stats.nausea, imp: c.stats.impossible > 0 }
          c.riders.forEach(g => release(g, info))
          if (R() < 0.025) { c.riders = []; breakDown(c) } else { c.riders = c.queue.splice(0, 12); c.riders.forEach(g => { g.state = 'ride' }); c.riders_total += c.riders.length }
        }
      }
      placeTrain(T, c.cars); showRiders(c.cars, G.riding === c ? Math.max(1, c.riders.length) : c.riders.length)
      c.mesh.traverse(o => { if (o.userData.spin) o.rotation.z += dt * 2 })
    }
  }
  // fireworks at the top of the Sky Rocket!
  function fireworks(at) {
    for (let k = 0; k < 3; k++) {
      const n = 60, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = []
      for (let i = 0; i < n; i++) { pos.set([at.x, at.y + 4, at.z], i * 3); const a = R() * Math.PI * 2, b = (R() - 0.5) * Math.PI, s = 8 + R() * 6; vel.push(new THREE.Vector3(Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s + 4, Math.sin(a) * Math.cos(b) * s)) }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: ['#ff5a8a', '#ffd84a', '#5ab8ff', '#8aff5a'][Math.floor(R() * 4)], size: 0.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      scene.add(pts); G.fx.push({ pts, vel, t: 1.6 + k * 0.3, delay: k * 0.25 })
    }
    hooks.sound?.('boom')
  }
  function stepFx(dt) { for (const f of [...G.fx]) { if (f.delay > 0) { f.delay -= dt; continue } f.t -= dt; const p = f.pts.geometry.attributes.position; for (let i = 0; i < f.vel.length; i++) { f.vel[i].y -= 6 * dt; p.setXYZ(i, p.getX(i) + f.vel[i].x * dt, p.getY(i) + f.vel[i].y * dt, p.getZ(i) + f.vel[i].z * dt) } p.needsUpdate = true; f.pts.material.opacity = Math.min(1, f.t); if (f.t <= 0) { scene.remove(f.pts); G.fx.splice(G.fx.indexOf(f), 1) } } }

  // ── camera ──
  const cam = { x: 48, z: 34, dist: 80, yaw: 0.5, pitch: 0.85 }
  const keys = {}
  function placeCamera(dt) {
    if (G.riding && G.riding.train) {
      const P = G.riding.train.pose(), up = P.up.clone(), pos = P.p.clone().addScaledVector(up, 1.6).addScaledVector(P.fwd, 0.6)
      // the faster you go, the wider the view and the more it rumbles
      const v = Math.abs(G.riding.train.v), shake = Math.max(0, v - 20) * 0.004
      pos.x += (R() - 0.5) * shake; pos.y += (R() - 0.5) * shake; pos.z += (R() - 0.5) * shake
      camera.position.lerp(pos, Math.min(1, dt * 25)); camera.up.lerp(up, Math.min(1, dt * 8)).normalize(); camera.lookAt(pos.clone().addScaledVector(P.fwd, 6).addScaledVector(up, -0.6))
      const fov = 72 + Math.min(30, v * 0.55); camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); return
    }
    camera.up.set(0, 1, 0); if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix() }
    const sp = cam.dist * 0.8 * dt, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw)
    if (keys.KeyW || keys.ArrowUp) { cam.x += fx * sp; cam.z += fz * sp } if (keys.KeyS || keys.ArrowDown) { cam.x -= fx * sp; cam.z -= fz * sp }
    if (keys.KeyA || keys.ArrowLeft) { cam.x += fz * sp; cam.z -= fx * sp } if (keys.KeyD || keys.ArrowRight) { cam.x -= fz * sp; cam.z += fx * sp }
    if (keys.KeyQ) cam.yaw += dt * 1.5; if (keys.KeyE) cam.yaw -= dt * 1.5
    cam.x = Math.max(-10, Math.min(SIZE + 10, cam.x)); cam.z = Math.max(-10, Math.min(SIZE + 10, cam.z))
    camera.position.set(cam.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist)
    camera.lookAt(cam.x, 0, cam.z)
  }

  // ── mouse: building, painting paths, selecting ──
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  let drag = null, paint = null
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshBasicMaterial({ color: '#5aff8a', transparent: true, opacity: 0.45, depthWrite: false })); ghost.visible = false; scene.add(ghost)
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.4, 12), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); arrow.visible = false; scene.add(arrow)
  function tileAt(e) { const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; return { i: Math.floor(p.x / TILE), j: Math.floor(p.z / TILE), p } }
  function showGhost(t) {
    ghost.visible = false
    if (!t || !G.tool || G.riding) return
    if (G.tool === 'path' || G.tool === 'erase') { ghost.visible = true; ghost.scale.set(TILE, 1, TILE); ghost.position.set(t.i * TILE + 1, 0.2, t.j * TILE + 1); ghost.material.color.set(G.tool === 'erase' ? '#ff5a5a' : '#5aff8a'); return }
    if (G.tool === 'coaster') { const st = stationFor(t.i, t.j, G.rot), ok = canStation(t.i, t.j, G.rot), [fx, fz] = dirOf(G.rot); ghost.visible = true; ghost.scale.set(fx ? 12 : TILE, 1, fz ? 12 : TILE); ghost.position.set(st.x + fx * 6, 0.3, st.z + fz * 6); ghost.material.color.set(ok ? '#5aff8a' : '#ff5a5a'); return }
    const def = BUILDS[G.tool]; if (!def) return
    const [w, d] = footprint(def, G.rot), ok = canPlace(def, t.i, t.j, G.rot)
    ghost.visible = true; ghost.scale.set(w * TILE, 1, d * TILE); ghost.position.set((t.i + w / 2) * TILE, 0.2, (t.j + d / 2) * TILE); ghost.material.color.set(ok ? '#5aff8a' : '#ff5a5a')
  }
  function setPath(i, j, on) { if (i < 0 || j < 0 || i >= GRID || j >= GRID) return; const k = i * GRID + j; if (on && (paths[k] || occ[k])) return; if (!on && !paths[k]) return; if (on && !spend(10)) return; paths[k] = on ? 1 : 0; if (!on && !free) S.money += 5; dirty = true; drawPaths() }
  const md = (e) => {
    if (G.riding) return
    if (e.button === 2 || e.button === 1) { drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch }; return }
    const t = tileAt(e); if (!t) return
    if (G.tool === 'path') { paint = true; setPath(t.i, t.j, true); return }
    if (G.tool === 'erase') { eraseAt(t); paint = 'erase'; return }
    if (G.tool === 'coaster') { if (startCoaster(t.i, t.j, G.rot)) G.tool = null; hooks.tool?.(G.tool); return }
    if (G.tool && BUILDS[G.tool]) { placeBuild(G.tool, t.i, t.j, G.rot); return }
    // select something
    const gst = guests.pick(ray); if (gst) { G.sel = gst; hooks.select?.({ type: 'guest', g: gst }); return }
    const k = t.i >= 0 && t.j >= 0 && t.i < GRID && t.j < GRID ? occ[t.i * GRID + t.j] : 0
    const b = blds.get(k), c = coasters.get(k)
    const hit = [...coasters.values()].find(cc => ray.intersectObject(cc.mesh, true).length)
    if (b) { G.sel = b; hooks.select?.(bldInfo(b)) } else if (c || hit) { G.selCoaster = c || hit; hooks.select?.(coasterInfo(c || hit)) } else { G.sel = null; hooks.select?.(null) }
  }
  function eraseAt(t) { const k = t.i * GRID + t.j; if (t.i < 0 || t.j < 0 || t.i >= GRID || t.j >= GRID) return; const b = blds.get(occ[k]); if (b) { removeBuild(b); return } if (paths[k] && !(t.i === GATE[0] && t.j <= 1)) setPath(t.i, t.j, false) }
  const mm = (e) => {
    if (drag) { cam.yaw = drag.yaw - (e.clientX - drag.x) * 0.006; cam.pitch = Math.max(0.25, Math.min(1.45, drag.pitch + (e.clientY - drag.y) * 0.005)); return }
    const t = tileAt(e); G.hover = t; showGhost(t)
    if (paint && t) { if (paint === 'erase') eraseAt(t); else setPath(t.i, t.j, true) }
  }
  const mu = () => { if (paint) save(); drag = null; paint = null }
  const wheel = (e) => { if (G.riding) return; cam.dist = Math.max(15, Math.min(180, cam.dist * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault() }
  const kd = (e) => { if (e.target?.tagName === 'INPUT') return; keys[e.code] = true; if (e.code === 'KeyR') { G.rot = (G.rot + 1) % 4; showGhost(G.hover) } if (e.code === 'Escape') { if (G.riding) stopRiding(); else { G.tool = null; hooks.tool?.(null); showGhost(null) } } }
  const ku = (e) => { keys[e.code] = false }
  const ctx = (e) => e.preventDefault()
  canvas.addEventListener('mousedown', md); window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); canvas.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); canvas.addEventListener('contextmenu', ctx)

  function ride(c) { if (!c?.train) { say('Finish the track first!'); return } G.riding = c; G.tool = null; ghost.visible = false; if (!c.open) { c.train.s = 1; c.train.v = 6; c.train.state = 'run' } hooks.riding?.(true); hooks.sound?.('click') }
  function stopRiding() { G.riding = null; hooks.riding?.(false) }

  // ── day and night ──
  const skyDay = new THREE.Color('#8ad0ff'), skyDusk = new THREE.Color('#ff9a7a'), skyNight = new THREE.Color('#141a40'), sky = new THREE.Color()
  function dayNight() {
    const a = (S.t - 0.25) * Math.PI * 2, up = Math.sin(a), day = Math.max(0, Math.min(1, up * 2.2 + 0.4)), dusk = Math.max(0, 1 - Math.abs(up) * 3.5) * (up > -0.3 ? 1 : 0)
    sky.copy(skyNight).lerp(skyDay, day).lerp(skyDusk, dusk * 0.5); if (G.weather !== 'sun') sky.lerp(new THREE.Color('#7a8898'), G.rain ? 0.55 : 0.3); scene.background = sky; scene.fog.color.copy(sky)
    sun.position.set(SIZE / 2 + Math.cos(a) * 120, Math.max(15, up * 140), SIZE / 2 + 60); sun.target.position.set(SIZE / 2, 0, SIZE / 2)
    sun.intensity = 2.5 * day * (G.rain ? 0.35 : G.weather === 'cloud' ? 0.6 : 1); hemi.intensity = (0.35 + day * 0.7) * (G.rain ? 0.7 : 1)
    const night = 1 - day
    for (const b of blds.values()) if (b.mesh.userData.bulb) b.mesh.userData.bulb.material.emissiveIntensity = 0.1 + night * 2.5
    renderer.toneMappingExposure = 0.85 + day * 0.25
    G.night = night > 0.5
  }

  // ════════ Part 2: breakdowns, litter, staff, weather and themed areas ════════
  function sign(text, color) {
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 112; const g = cv.getContext('2d'); g.fillStyle = color; g.beginPath(); g.roundRect(6, 6, 372, 100, 24); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#ffffff'; g.font = 'bold 50px Fredoka, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 192, 58, 340)
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(7, 2, 1); sp.renderOrder = 10; return sp
  }
  function breakDown(x) {
    x.broken = true; const name = x.name || x.def.name
    for (const g of x.queue) { guests.think(g, `${name} broke down! Aww.`); release(g, null) } x.queue = []
    x.brokenSign = sign('BROKEN!', '#ff5a1a'); const p = x.mesh.position ? (x.c ? null : x.mesh.position) : null
    if (x.track) { const st = x.track.pts[10].p; x.brokenSign.position.set(st.x, 8, st.z) } else x.brokenSign.position.set(x.mesh.position.x, 9, x.mesh.position.z)
    void p; scene.add(x.brokenSign); dirty = true
    say(staff.some(s => s.kind === 'mechanic') ? `${name} broke down! A mechanic is on the way.` : `${name} broke down! Hire a mechanic to fix it.`); hooks.sound?.('boom')
  }
  function fixRide(x) { x.broken = false; if (x.brokenSign) scene.remove(x.brokenSign); x.brokenSign = null; if (x.hold !== undefined) x.hold = 0.5; dirty = true; say(`A mechanic fixed ${x.name || x.def.name}!`) }
  // litter: guests drop wrappers if there's no trash can nearby
  const litter = new Map()
  const litterMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.05, 0.22), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 1500); litterMesh.count = 0; scene.add(litterMesh)
  const litterCol = ['#ffffff', '#ff5a5a', '#ffd84a', '#8ad8ff'].map(c => new THREE.Color(c))
  function binNear(i, j) { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const u = occ[(i + a) * GRID + j + b]; if (u > 0 && blds.get(u)?.def.bin) return true } return false }
  function dropLitter(g) { if (binNear(g.i, g.j) || R() > 0.55) return; const k = g.i * GRID + g.j; if (!paths[k]) return; litter.set(k, Math.min(6, (litter.get(k) || 0) + 1)) }
  const litterCount = () => [...litter.values()].reduce((a, b) => a + b, 0)
  let litterDirty = true, lastLitter = -1
  function drawLitter() {
    const n = litterCount(); if (n === lastLitter && !litterDirty) return; lastLitter = n; litterDirty = false
    const m = new THREE.Matrix4(); let c = 0
    for (const [k, count] of litter) { const i = Math.floor(k / GRID), j = k % GRID; for (let q = 0; q < count && c < 1500; q++) { const h = Math.sin(k * 7.1 + q * 3.3); m.makeRotationY(h * 6); m.setPosition(i * TILE + 1 + h * 0.7, 0.12, j * TILE + 1 + Math.cos(k + q * 5) * 0.7); litterMesh.setMatrixAt(c, m); litterMesh.setColorAt(c, litterCol[(k + q) % 4]); c++ } }
    litterMesh.count = c; litterMesh.instanceMatrix.needsUpdate = true; if (litterMesh.instanceColor) litterMesh.instanceColor.needsUpdate = true
  }
  // little extras for every guest: rain, dirty paths, themed areas, and the mascots
  function extras(g, dt) {
    if (G.rain && !g.umbrella && g.state === 'walk') { g.happy -= dt * 0.006; if (R() < dt * 0.05) guests.think(g, "It's raining! I'm getting all wet!") }
    if (g.state !== 'walk' || R() > dt * 0.5) return
    let mess = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) mess += litter.get((g.i + a) * GRID + g.j + b) || 0
    if (mess >= 4) { g.happy -= 0.03; guests.think(g, 'Yuck! This path is so dirty!') }
    const themes = {}
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const u = occ[(g.i + a) * GRID + g.j + b]; const th = u > 0 && blds.get(u)?.def.theme; if (th) themes[th] = (themes[th] || 0) + 1 }
    for (const [th, n] of Object.entries(themes)) if (n >= 3 && g.lastTheme !== th) { g.lastTheme = th; g.fun += 0.08; guests.think(g, `I love the ${THEMES[th]} area!`) }
    for (const s of staff) if (s.kind === 'entertainer' && Math.abs(s.x - g.x) < 6 && Math.abs(s.z - g.z) < 6 && g.lastMascot !== s) { g.lastMascot = s; g.fun += 0.1; g.happy += 0.05; guests.think(g, s.cheer) }
  }
  // staff walk around the paths and do their jobs
  const staff = []
  const STAFF = { janitor: { name: 'Janitor', cost: 300, wage: 40, color: '#3aa84a', desc: 'Sweeps up litter.' }, mechanic: { name: 'Mechanic', cost: 400, wage: 50, color: '#3a6ae8', desc: 'Fixes rides that break down.' }, entertainer: { name: 'Entertainer', cost: 350, wage: 45, color: '#ff8ad0', desc: 'A funny mascot that cheers up guests.' } }
  const MASCOTS = [{ name: 'Bunny', color: '#ffffff', ear: 'long', cheer: 'The bunny mascot waved at me!' }, { name: 'Bear', color: '#a8703a', ear: 'round', cheer: 'I got a hug from the big bear!' }, { name: 'Dino', color: '#5ad85a', ear: 'spikes', cheer: 'The dinosaur mascot is so silly!' }, { name: 'Cat', color: '#ffb84a', ear: 'cat', cheer: 'A giant kitty did a dance for me!' }]
  function staffMesh(kind, mascot) {
    const g = new THREE.Group(), mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })
    if (kind === 'entertainer') {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 4, 10), mat(mascot.color)); body.position.y = 0.8; g.add(body)
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), mat(mascot.color)); head.position.y = 1.75; g.add(head)
      for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#1a1a2a')); eye.position.set(s * 0.15, 1.82, 0.4); g.add(eye); let ear
        if (mascot.ear === 'long') { ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8), mat(mascot.color)); ear.position.set(s * 0.2, 2.35, 0) }
        else if (mascot.ear === 'round') { ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(mascot.color)); ear.position.set(s * 0.33, 2.1, 0) }
        else if (mascot.ear === 'cat') { ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), mat(mascot.color)); ear.position.set(s * 0.25, 2.2, 0) }
        else { ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), mat('#ffd84a')); ear.position.set(0, 2.2 - (s + 1) * 0.15, -0.3 - (s + 1) * 0.1) }
        g.add(ear) }
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat('#ff8ab8')); nose.position.set(0, 1.7, 0.45); g.add(nose)
    } else {
      const c = STAFF[kind].color
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.6, 4, 8), mat(c)); body.position.y = 0.55; g.add(body)
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat('#f4c8a0')); head.position.y = 1.25; g.add(head)
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.12, 12), mat(c)); cap.position.y = 1.42; g.add(cap)
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.2), mat(c)); brim.position.set(0, 1.38, 0.24); g.add(brim)
      if (kind === 'janitor') { const broom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4), mat('#a8703a')); broom.position.set(0.35, 0.7, 0.1); broom.rotation.z = 0.3; g.add(broom); const bristle = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.15), mat('#e8c878')); bristle.position.set(0.55, 0.05, 0.1); g.add(bristle); g.userData.broom = broom }
      if (kind === 'mechanic') { const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), mat('#c8c8d8')); w.position.set(0.32, 0.6, 0.1); g.add(w); const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.2), mat('#ff3a3a')); box.position.set(-0.35, 0.35, 0); g.add(box) }
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true })
    return g
  }
  function hire(kind, load) {
    const D = STAFF[kind]; if (!D) return false
    if (!load && !spend(D.cost)) return false
    const mascot = MASCOTS[staff.filter(s => s.kind === 'entertainer').length % MASCOTS.length]
    const s = { kind, i: GATE[0], j: GATE[1] + 1, ni: GATE[0], nj: GATE[1] + 2, x: GATE[0] * TILE + 1, z: (GATE[1] + 1) * TILE + 1, mesh: staffMesh(kind, mascot), work: 0, cheer: mascot.cheer, mascot: mascot.name }
    scene.add(s.mesh); staff.push(s)
    if (!load) { say(kind === 'entertainer' ? `You hired a ${mascot.name} mascot!` : `You hired a ${D.name}!`); hooks.sound?.('click'); save() }
    return true
  }
  function fire(kind) { const k = staff.map(s => s.kind).lastIndexOf(kind); if (k < 0) return; scene.remove(staff[k].mesh); staff.splice(k, 1); save() }
  function staffCounts() { const c = { janitor: 0, mechanic: 0, entertainer: 0 }; for (const s of staff) c[s.kind]++; return c }
  function stepStaff(dt) {
    for (const s of staff) {
      if (s.work > 0) { s.work -= dt; if (s.mesh.userData.broom) s.mesh.userData.broom.rotation.z = 0.3 + Math.sin(G.time * 12) * 0.4; if (s.work <= 0) finishJob(s); continue }
      const tx = s.ni * TILE + 1, tz = s.nj * TILE + 1, dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz), sp = (s.kind === 'mechanic' && s.job ? 3.2 : 2) * dt
      if (d > sp) { s.x += dx / d * sp; s.z += dz / d * sp; s.face = Math.atan2(dx, dz) }
      else {
        s.x = tx; s.z = tz; s.pi = s.i; s.pj = s.j; s.i = s.ni; s.j = s.nj
        // what's my job?
        if (s.kind === 'janitor' && litter.get(s.i * GRID + s.j)) { s.work = 1.5; s.job = { litter: s.i * GRID + s.j }; continue }
        if (s.kind === 'mechanic') { const br = [...blds.values(), ...coasters.values()].find(x => x.broken && !x.fixer); if (br && !s.job) { s.job = { fix: br }; br.fixer = s } }
        if (s.job?.fix && s.i === s.job.fix.ent[0] && s.j === s.job.fix.ent[1]) { s.work = 3; continue }
        if (s.kind === 'janitor' && !s.job) { let best = null, bd = 1e9; for (const k of litter.keys()) { const i = Math.floor(k / GRID), j = k % GRID, dd = Math.abs(i - s.i) + Math.abs(j - s.j); if (dd < bd) { bd = dd; best = [i, j] } } if (best && bd < 30) s.goal = best; else s.goal = null }
        const goal = s.job?.fix ? s.job.fix.ent : s.goal
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [s.i + a, s.j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < GRID && b < GRID && paths[a * GRID + b])
        let next = null
        if (goal) { const m = mapFor('s' + goal[0] + ',' + goal[1], goal), here = m[s.i * GRID + s.j]; if (here > 0) { const down = nb.filter(([a, b]) => m[a * GRID + b] >= 0 && m[a * GRID + b] < here); next = down[Math.floor(R() * down.length)] } }
        if (!next) { const fwd = nb.filter(([a, b]) => !(a === s.pi && b === s.pj)); const o = fwd.length ? fwd : nb; next = o[Math.floor(R() * o.length)] }
        if (next) { s.ni = next[0]; s.nj = next[1] }
      }
      s.mesh.position.set(s.x, s.kind === 'entertainer' ? Math.abs(Math.sin(G.time * 5)) * 0.25 : 0, s.z); s.mesh.rotation.y = s.face || 0
      if (s.kind === 'entertainer') s.mesh.rotation.z = Math.sin(G.time * 4) * 0.12
    }
    // pay your staff every day
    if (S.day !== G.payday) { if (G.payday !== undefined && staff.length && !free) { const w = staff.reduce((a, x) => a + STAFF[x.kind].wage, 0); S.money -= w; say(`You paid your staff $${w}.`) } G.payday = S.day }
  }
  function finishJob(s) {
    if (s.job?.litter !== undefined) { litter.delete(s.job.litter); litterDirty = true }
    if (s.job?.fix) { const x = s.job.fix; x.fixer = null; if (x.broken) fixRide(x) }
    s.job = null
  }
  // weather: sunny, cloudy, and sometimes rain
  G.weather = 'sun'; G.rain = false
  let wT = 60 + R() * 60
  const rainN = 900, rainG = new THREE.BufferGeometry(), rainP = new Float32Array(rainN * 3)
  for (let k = 0; k < rainN; k++) rainP.set([(R() - 0.5) * 120, R() * 60, (R() - 0.5) * 120], k * 3)
  rainG.setAttribute('position', new THREE.BufferAttribute(rainP, 3))
  const rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#b8d8ff', transparent: true, opacity: 0.55 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain)
  const rainL = new Float32Array(rainN * 6); rain.geometry.setAttribute('position', new THREE.BufferAttribute(rainL, 3))
  function weather(sdt, dt) {
    wT -= sdt
    if (wT <= 0) { const r = R(), was = G.weather; G.weather = r < 0.5 ? 'sun' : r < 0.75 ? 'cloud' : 'rain'; wT = 50 + R() * 90; if (G.weather === 'rain' && was !== 'rain') say("Uh oh, it's starting to rain! Umbrella stands and the Haunted House will be busy."); if (was === 'rain' && G.weather !== 'rain') say('The rain stopped. Hooray!') }
    G.rain = G.weather === 'rain'
    rain.visible = G.rain
    if (G.rain) { for (let k = 0; k < rainN; k++) { let y = rainP[k * 3 + 1] - 40 * dt; if (y < 0) y += 60; rainP[k * 3 + 1] = y; const x = cam.x + rainP[k * 3], z = cam.z + rainP[k * 3 + 2]; rainL.set([x, y, z, x + 0.2, y + 1.2, z], k * 6) } rain.geometry.attributes.position.needsUpdate = true }
    if (!G.rain) for (const g of guests.list) if (g.umbrella && R() < sdt * 0.02) g.umbrella = false
  }
  // ── load the saved park ──
  for (const b of S.builds) { const x = placeBuild(b.id, b.i, b.j, b.r, { load: true, price: b.price }); void x }
  for (const c of S.coasters) makeCoaster(c, true)
  for (const k of S.staff || []) hire(k, true)
  function save() {
    S.paths = []; for (let k = 0; k < GRID * GRID; k++) if (paths[k]) S.paths.push(k)
    S.builds = [...blds.values()].map(b => ({ id: b.id, i: b.i, j: b.j, r: b.r, price: b.price }))
    S.staff = staff.map(x => x.kind)
    S.coasters = [...coasters.values()].filter(c => c !== G.building || c.closed).map(c => ({ boosts: c.boosts, name: c.name, station: c.station, pieces: c.pieces, colors: c.colors, price: c.price, open: c.open, stats: c.stats }))
    hooks.save?.(S)
  }

  // ── the loop ──
  let raf = 0, last = performance.now(), hudT = 0, saveT = 0, alive = true, guestT = 0
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize()
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now; if (!(dt > 0)) dt = 0; dt = Math.min(dt, 0.05)
    const sdt = dt * (G.speed || 1)
    G.time += sdt
    S.t += sdt / DAY; if (S.t >= 1) { S.t -= 1; S.day++ }
    spawnGuests(sdt)
    guestT += sdt; const gdt = guestT; guestT = 0
    for (const g of guests.list) stepGuest(g, gdt)
    stepStaff(sdt); weather(sdt, dt); drawLitter()
    if (guests.list.length > 50 && guests.list.some(g => g.state === 'gone')) guests.list.splice(0, guests.list.length, ...guests.list.filter(g => g.state !== 'gone'))
    stepRides(sdt)
    stepFx(dt)
    guests.draw(G.time, G.rain)
    placeCamera(dt)
    dayNight()
    if (G.building && G.building.track) { const e = G.building.track.end, [fx, fz] = dirOf(e.h); arrow.visible = !G.building.closed; arrow.position.set(e.x + fx * 1.5, e.y + 1.6, e.z + fz * 1.5); arrow.rotation.set(fz ? (fz > 0 ? Math.PI / 2 : -Math.PI / 2) : 0, 0, fx ? (fx > 0 ? -Math.PI / 2 : Math.PI / 2) : 0); arrow.material.opacity = 0.6 + Math.sin(G.time * 6) * 0.3 } else arrow.visible = false
    renderer.render(scene, camera)
    for (const m of G.msg) m.life -= dt; G.msg = G.msg.filter(m => m.life > 0)
    hudT -= dt; if (hudT <= 0) { hudT = 0.2; hooks.hud?.(hud()) }
    saveT += dt; if (saveT > 20) { saveT = 0; save() }
  }
  raf = requestAnimationFrame(frame)
  function hud() {
    const list = guests.list.filter(g => g.state !== 'gone'), h = Math.floor(S.t * 24), m = Math.floor((S.t * 24 - h) * 60)
    const counts = {}; for (const g of list) if (g.thoughts[0]) counts[g.thoughts[0].text] = (counts[g.thoughts[0].text] || 0) + 1
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5)
    const rideSpeed = G.riding?.train ? Math.round(Math.abs(G.riding.train.v) * 3.6) : 0
    return { money: S.money, guests: list.length, rating: rating(), day: S.day, clock: `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`, night: G.night, msgs: G.msg.map(x => x.t), top, rideSpeed, riding: !!G.riding, weather: G.weather, staff: staffCounts(), litter: litterCount(), broken: [...blds.values(), ...coasters.values()].filter(x => x.broken).length, air: G.riding?.train?.state === 'air', tier: S.tier, sel: G.sel && G.sel.thoughts ? { ...G.sel } : null, speed: G.speed || 1 }
  }
  return {
    G, S, say,
    setTool(t) { G.tool = t; if (t) { G.sel = null; hooks.select?.(null) } showGhost(G.hover) },
    addPiece, undoPiece, finishForMe, testCoaster, doneBuilding, ride, stopRiding, boostFix,
    openCoaster(uid, on) { const c = coasters.get(uid); if (!c) return; if (on && !c.stats) testCoaster(); if (on && !c.stats?.ok) { say("It can't open until the test run works."); return } c.open = on; dirty = true; hooks.select?.(coasterInfo(c)); save() },
    setPrice(kind, uid, p) { const x = kind === 'coaster' ? coasters.get(uid) : blds.get(uid); if (x) { x.price = p; save() } },
    editCoaster(uid) { const c = coasters.get(uid); if (!c) return; c.open = false; G.building = c; G.mode = 'coaster'; hooks.builder?.(builderInfo()); hooks.select?.(null) },
    removeCoaster(uid) { const c = coasters.get(uid); if (c) removeCoaster(c); hooks.select?.(null) },
    removeBuild(uid) { const b = blds.get(uid); if (b) removeBuild(b); hooks.select?.(null) },
    info(kind, uid) { return kind === 'coaster' ? (coasters.get(uid) && coasterInfo(coasters.get(uid))) : (blds.get(uid) && bldInfo(blds.get(uid))) },
    unlockTier() { const next = S.tier + 1, T = TIERS[next]; if (!T) return false; if (!spend(T.cost)) return false; S.tier = next; say(`Unlocked: ${T.name}!`); hooks.sound?.('secret'); save(); return true },
    setSpeed(s) { G.speed = s },
    hire, fire,
    setColors(uid, k) { const c = coasters.get(uid); if (!c) return; c.colors = COASTER_COLORS[k]; rebuildCoaster(c); save() },
    save,
    focus(x, z) { cam.x = x; cam.z = z },
    test: { cam, placeBuild, startCoaster, guests, setPath, coasters, rating, breakDown, litter, staff },
    dispose() { alive = false; cancelAnimationFrame(raf); save(); ro.disconnect(); canvas.removeEventListener('mousedown', md); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); canvas.removeEventListener('wheel', wheel); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); canvas.removeEventListener('contextmenu', ctx); renderer.dispose() },
  }
}
export { TIERS, PIECES, STEP }
