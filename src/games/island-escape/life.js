// ── Island Escape — island life ────────────────────────────────────────
// Everything about THRIVING on the island (and the extra ways off it):
// people who crash-land and join your colony (and the jobs you give them),
// pirates, the trader, messages in bottles, the rescue boat, farming and
// planting trees, taming & raising animals, building real houses, the
// (very hard to make) plane, the cave in the mountain, and quick travel.
// Pure simulation — no graphics.
import { ITEMS, CREATURES, TAME, CROPS, HOUSE_STAGES, PLANE_PARTS, NAMES, TRADER_SELLS, sellValue, RESCUE_BOTTLES, ISLANDS, START, SHIPYARD, HOME, SEA, WORLD, MOUNTAIN } from './data.js'
import {
  terrainH, emit, msg, give, take, count, held, addXp, skillLevel, sleep, mkCreature, damageCreature, hurt, inCave, caveMouth,
  CAVE_ENTRY, CAVE_EXIT, CAVE_CHESTS, placeOn, AREAS, islandAt, rng, NODE,
} from './world.js'

const R = () => Math.random()
const pick = (a) => a[Math.floor(R() * a.length)]
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// ── setup ──
export function initLife(w) {
  const s = w.save
  for (const pt of s.pets) w.creatures.push(mkCreature(pt.type, { x: pt.x, z: pt.z, y: terrainH(pt.x, pt.z) }, { tame: true, follow: !!pt.follow, prod: pt.prod || 0, baby: pt.baby ?? null, fed: 99 }))
  // where the trader parks his boat: on the beach near the shipyard
  w.traderSpot = beachNear(SHIPYARD.x - 4, SHIPYARD.z - 16, 7) || { x: SHIPYARD.x - 6, z: SHIPYARD.z - 14 }
  w.rescueSpot = beachNear(START.x + 6, START.z + 22, 10) || { x: START.x, z: START.z + 10 }
  w.petT = 0; w.visitT = 0
}
// a beach spot (dry sand, next to the sea) close to x, z
function beachNear(x0, z0, min = 0) {
  for (let r = min; r < 60; r += 2) for (let a = 0; a < Math.PI * 2; a += 0.3) {
    const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, h = terrainH(x, z)
    if (h > 0.5 && h < 1.8 && terrainH(x + Math.cos(a) * 5, z + Math.sin(a) * 5) < -0.5) return { x, z }
  }
  return null
}
export const traderHere = (w) => w.dev || (w.save.day >= 3 && w.save.day % 3 === 0)
export const rescueHere = (w) => w.save.rescueDay != null && w.save.day >= w.save.rescueDay && !w.save.escaped
export const colonists = (s) => s.people.filter(q => q.joined)

// the middle of your colony: your house, else your shelter, else a campfire, else the beach you washed up on
export function colonyCenter(w) {
  const st = w.save.structures
  const o = st.find(q => q.kind === 'house' && q.stage >= 3) || st.find(q => q.kind === 'shelter') || st.find(q => q.kind === 'campfire') || st.find(q => q.kind === 'house')
  if (o) return { x: o.x, z: o.z }
  return { x: START.x, z: START.z }
}

// ── houses: a real house you can walk inside ──
const HALF = 3 // the house is 6 × 6
function toLocal(o, x, z) { const th = o.yaw + Math.PI, c = Math.cos(th), sn = Math.sin(th), dx = x - o.x, dz = z - o.z; return [dx * c - dz * sn, dx * sn + dz * c] }
function toWorld(o, lx, lz) { const th = o.yaw + Math.PI, c = Math.cos(th), sn = Math.sin(th); return [o.x + lx * c + lz * sn, o.z - lx * sn + lz * c] }
export const houseDoor = (o) => { const [x, z] = toWorld(o, 0, -HALF - 1.6); return { x, z } }
export function inHouse(o, x, z) { const [lx, lz] = toLocal(o, x, z); return Math.abs(lx) < HALF && Math.abs(lz) < HALF }
// standing height: the ground, or a house floor (with a little ramp up to the door)
export function groundAt(w, x, z) {
  let g = terrainH(x, z)
  for (const o of w.save.structures) {
    if (o.kind !== 'house') continue
    if (Math.abs(x - o.x) > 6 || Math.abs(z - o.z) > 6) continue
    const [lx, lz] = toLocal(o, x, z)
    if (Math.abs(lx) < HALF + 0.05 && Math.abs(lz) < HALF + 0.05) g = Math.max(g, o.floorY)
    else if (Math.abs(lx) < 1.1 && lz < -HALF && lz > -HALF - 1.6) g = Math.max(g, o.floorY - (-HALF - lz) / 1.6 * 0.9) // the front step
  }
  return g
}
// the walls (with a doorway at the front) push you out
export function houseWalls(w, x, z, r) {
  for (const o of w.save.structures) {
    if (o.kind !== 'house' || o.stage < 2) continue
    if (Math.abs(x - o.x) > 5 || Math.abs(z - o.z) > 5) continue
    let [lx, lz] = toLocal(o, x, z)
    const t = 0.18, walls = [[-HALF - t, -HALF + t, -HALF, HALF], [HALF - t, HALF + t, -HALF, HALF], [-HALF, HALF, HALF - t, HALF + t], [-HALF, -0.9, -HALF - t, -HALF + t], [0.9, HALF, -HALF - t, -HALF + t]]
    for (const [x0, x1, z0, z1] of walls) {
      const cx = Math.max(x0, Math.min(x1, lx)), cz = Math.max(z0, Math.min(z1, lz)), dx = lx - cx, dz = lz - cz, d = Math.hypot(dx, dz)
      if (d < r) { if (d > 0.0001) { lx = cx + dx / d * r; lz = cz + dz / d * r } else { lx += r } }
    }
    ;[x, z] = toWorld(o, lx, lz)
  }
  return [x, z]
}

// ── placing builds ──
export function lifePlace(w, id, x, z) {
  const h0 = terrainH(x, z)
  if (id === 'houseplan' || id === 'planeframe') {
    const R0 = id === 'houseplan' ? HALF : 4
    let lo = h0, hi = h0
    for (let a = 0; a < 8; a++) for (const r of [R0 * 0.5, R0]) { const h = terrainH(x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r); lo = Math.min(lo, h); hi = Math.max(hi, h) }
    if (lo < 0.4) { msg(w, 'Too close to the water — build it on dry land.'); return false }
    if (hi - lo > (id === 'houseplan' ? 1.3 : 2)) { msg(w, 'Too bumpy here! Find flatter ground.'); return false }
    if (id === 'houseplan') return { stage: 0, floorY: hi + 0.1 }
    return { parts: [], hp: 100 }
  }
  if (id === 'farmplot') return { crop: null, grow: 0 }
  return {}
}

// ── things you can press E on ──
function creatureInFront(w, reach = 3.2, ok = () => true) {
  const p = w.p, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  let best = null, bs = 1e9
  for (const c of w.creatures) {
    if (!c.alive || !ok(c)) continue
    const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) - CREATURES[c.type].r
    if (d > reach || Math.abs(c.y - p.y) > 3) continue
    const dot = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)
    if (dot < 0.6 && d > 0.7) continue
    if (d - dot < bs) { bs = d - dot; best = c }
  }
  return best
}
function plotInFront(w, reach = 3.4) {
  const p = w.p, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  let best = null, bs = 1e9
  for (const o of w.save.structures) {
    if (o.kind !== 'farmplot') continue
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz)
    if (d > reach) continue
    const dot = (dx * fx + dz * fz) / (d || 1)
    if (dot < 0.3 && d > 1.6) continue
    if (d - dot < bs) { bs = d - dot; best = o }
  }
  return best
}
export function lifeInteractTarget(w) {
  const p = w.p, s = w.save
  if (w.mode === 'plane') { const P = w.plane; return P && P.t > 2.5 && P.y - Math.max(terrainH(P.x, P.z), SEA) < 9 && terrainH(P.x, P.z) > 0.5 ? { kind: 'land' } : null }
  for (const q of s.people) {
    const d = dist(q, p)
    if (!q.joined && d < 3.2) return { kind: 'talk', o: q }
    if (q.joined && d < 2.0) return { kind: 'colonist', o: q }
  }
  if (traderHere(w) && dist(w.traderSpot, p) < 3.8) return { kind: 'trader' }
  if (rescueHere(w) && dist(w.rescueSpot, p) < 6) return { kind: 'rescue' }
  for (const g of s.gifts) if (dist(g, p) < 2.4) return { kind: 'gift', o: g }
  const m = caveMouth()
  if (dist(m, p) < 4.5 && Math.abs(p.y - m.y) < 4) return { kind: 'cave' }
  if (inCave(p.x, p.z)) {
    if (dist(CAVE_EXIT, p) < 3.5) return { kind: 'caveExit' }
    for (const c of CAVE_CHESTS) if (!s.chests[c.id] && dist(c, p) < 2.6) return { kind: 'chest', o: c }
  }
  const tameable = creatureInFront(w, 3.2, c => TAME[c.type] && !CREATURES[c.type].boss)
  if (tameable) {
    const c = tameable, h = held(w)
    if (c.tame) return { kind: c.prod >= (TAME[c.type].every || 1e9) ? 'collect' : 'petToggle', o: c }
    if (h && TAME[c.type].food.includes(h)) return { kind: 'tame', o: c }
  }
  for (const o of s.structures) {
    const d = dist(o, p)
    if (o.kind === 'house') {
      if (o.stage < 3 && d < 5) return { kind: 'houseBuild', o }
      if (o.stage >= 3 && inHouse(o, p.x, p.z)) return { kind: 'bed', o }
    }
    if (o.kind === 'plane' && d < 4.5) return { kind: 'plane', o }
  }
  const plot = plotInFront(w, 2.8)
  if (plot) return { kind: plot.crop ? (plot.grow >= 1 ? 'harvest' : 'growing') : 'plant', o: plot }
  return null
}
export function lifeInteract(w, it) {
  const s = w.save
  switch (it.kind) {
    case 'talk': emit(w, 'talk', { id: it.o.id }); break
    case 'colonist': emit(w, 'openPeople', { id: it.o.id }); break
    case 'trader': emit(w, 'openTrade'); break
    case 'rescue': emit(w, 'rescueAsk'); break
    case 'gift': {
      s.gifts = s.gifts.filter(g => g !== it.o)
      for (const [id, n] of Object.entries(it.o.items)) give(w, id, n, true)
      emit(w, 'gift', { note: it.o.note, items: it.o.items })
      break
    }
    case 'cave': enterCave(w); break
    case 'caveExit': leaveCave(w); break
    case 'chest': s.chests[it.o.id] = true; for (const [id, n] of Object.entries(it.o.loot)) give(w, id, n); emit(w, 'chest', { loot: it.o.loot }); break
    case 'tame': feed(w, it.o); break
    case 'collect': collect(w, it.o, false); break
    case 'petToggle': it.o.follow = !it.o.follow; emit(w, 'petMode', { type: it.o.type, follow: it.o.follow }); syncPets(w); break
    case 'houseBuild': buildHouse(w, it.o); break
    case 'bed': sleep(w, it.o, { x: it.o.x, z: it.o.z }); break
    case 'plane': planeInteract(w, it.o); break
    case 'harvest': harvestCrop(w, it.o, false); break
    case 'growing': msg(w, `Still growing… ${Math.floor(it.o.grow * 100)}%. Rain (and a farmer) make it grow faster!`); break
    case 'plant': { const seed = [held(w), 'carrotseed', 'cornseed', 'melonseed'].find(id => id && ITEMS[id]?.kind === 'seed' && ITEMS[id].plant !== 'tree' && count(s, id) > 0); if (seed) plantCrop(w, it.o, seed); else msg(w, 'You need seeds! Bushes and grass drop them, and the trader sells them.'); break }
    case 'land': leavePlane(w, false); break
    default: break
  }
}

// ── clicking with special items ──
export function lifeUse(w, id) {
  const s = w.save, p = w.p, it = ITEMS[id]
  // a ripe crop in front of you: pick it!
  const plot = plotInFront(w, 3)
  if (plot && plot.crop && plot.grow >= 1 && (!it || it.kind !== 'weapon')) { harvestCrop(w, plot, false); return true }
  if (!it) return false
  if (it.kind === 'seed') {
    if (it.plant === 'tree') {
      const x = p.x - Math.sin(p.yaw) * 2.2, z = p.z - Math.cos(p.yaw) * 2.2, h = terrainH(x, z)
      if (h < 0.5 || inCave(x, z)) { msg(w, 'Plant saplings on dry land.'); return true }
      if (w.nodes.some(n => n.alive && Math.hypot(n.x - x, n.z - z) < 2.5) || s.structures.some(o => Math.hypot(o.x - x, o.z - z) < 3)) { msg(w, 'Too crowded — plant it somewhere with more room.'); return true }
      const pl = { x, z, grow: 0.05 }
      s.planted.push(pl)
      w.nodes.push({ id: w.nodes.length, kind: 'tree', x, z, y: h, hp: NODE.tree.hp, alive: true, t: 0, planted: pl, grow: pl.grow })
      w.nodesDirty = true
      take(w, id, 1); addXp(w, 'farming', 6); emit(w, 'planted', { id })
      msg(w, '🌳 You planted a tree! It will grow big enough to chop in a few minutes.')
      return true
    }
    if (plot && !plot.crop) { plantCrop(w, plot, id); return true }
    msg(w, 'Plant seeds in a Farm Plot (craft one with C).')
    return true
  }
  if (it.kind === 'bottle') { throwBottle(w); return true }
  if (it.kind === 'egg') { hatchEgg(w); return true }
  return false
}

// ── farming ──
function plantCrop(w, o, seedId) {
  const crop = ITEMS[seedId].plant
  if (!CROPS[crop]) return
  take(w, seedId, 1)
  o.crop = crop; o.grow = 0
  addXp(w, 'farming', 4); emit(w, 'planted', { id: seedId })
}
function harvestCrop(w, o, byFarmer) {
  const C = CROPS[o.crop], s = w.save, lvl = skillLevel(s, 'farming')
  const got = { ...C.yields }
  for (const k of Object.keys(got)) got[k] += R() < (lvl - 1) * 0.08 ? 1 : 0
  got[C.seed] = 1 + (R() < 0.5 ? 1 : 0)
  if (byFarmer) { got[C.seed] -= 1; addStash(w, got) } // the farmer keeps one seed and plants it again
  else { for (const [id, n] of Object.entries(got)) if (n > 0) give(w, id, n); addXp(w, 'farming', 10); emit(w, 'harvested', { crop: o.crop }) }
  if (byFarmer) { o.grow = 0 } else { o.crop = null; o.grow = 0 }
}
function stepFarms(w, dt) {
  const s = w.save, farmer = colonists(s).some(q => q.job === 'farmer'), lvl = skillLevel(s, 'farming')
  for (const o of s.structures) {
    if (o.kind !== 'farmplot' || !o.crop) continue
    if (o.grow < 1) o.grow = Math.min(1, o.grow + dt / CROPS[o.crop].time * (s.rain > 0 ? 1.4 : 1) * (farmer ? 1.25 : 1) * (1 + (lvl - 1) * 0.05) * (w.dev ? 4 : 1))
  }
}

// ── taming & raising animals ──
function feed(w, c) {
  const T = TAME[c.type], h = held(w)
  if (!h || !T.food.includes(h)) return
  take(w, h, 1)
  c.fed = (c.fed || 0) + 1; c.calm = 25; c.state = 'wander'
  if (c.fed >= T.n || w.dev) {
    c.tame = true; c.follow = true; c.nightSpawn = false; c.spawn = undefined; c.prod = 0
    addXp(w, 'farming', 15)
    emit(w, 'tamed', { type: c.type })
    syncPets(w)
  } else emit(w, 'fed', { type: c.type, left: T.n - c.fed })
}
function collect(w, c, byHerder) {
  const T = TAME[c.type]
  if (!T.produce) return
  c.prod = 0
  const n = T.produce === 'wool' ? 2 : 1
  if (byHerder) addStash(w, { [T.produce]: n })
  else { give(w, T.produce, n); addXp(w, 'farming', 4) }
}
export function petTick(w, c, dt, d) {
  const p = w.p, T = TAME[c.type] || {}, def = CREATURES[c.type]
  if (T.produce && (c.baby == null || c.baby >= 1)) c.prod = (c.prod || 0) + dt
  // pets that fight help you out
  if (T.fights && (c.baby == null || c.baby >= 1)) {
    let foe = null, fd = 12
    for (const o of w.creatures) {
      if (!o.alive || o.tame || o.under || CREATURES[o.type].passive || CREATURES[o.type].boss || CREATURES[o.type].swims || o.type === 'crab') continue
      const dd = Math.hypot(o.x - c.x, o.z - c.z)
      if (dd < fd && Math.hypot(o.x - p.x, o.z - p.z) < 30) { fd = dd; foe = o }
    }
    if (foe) {
      c.cd = (c.cd || 0) - dt
      if (fd < def.r + CREATURES[foe.type].r + 0.8 && c.cd <= 0) { c.cd = 1; damageCreature(w, foe, T.fights, 'pet'); emit(w, 'petBite', { type: c.type }) }
      return { want: 1, wa: Math.atan2(foe.x - c.x, foe.z - c.z), fast: true }
    }
  }
  if (c.follow) {
    if (d > 70 && w.mode === 'walk' && !p.swimming) { c.x = p.x + 2; c.z = p.z + 2; c.y = terrainH(c.x, c.z) } // catch up
    if (d > 4) return { want: 1, wa: Math.atan2(p.x - c.x, p.z - c.z), fast: d > 10 }
    return { want: 0, wa: c.yaw }
  }
  // staying home: potter around the colony
  const home = colonyCenter(w), hd = Math.hypot(c.x - home.x, c.z - home.z)
  if (hd > 14) return { want: 0.7, wa: Math.atan2(home.x - c.x, home.z - c.z) }
  if (c.t > c.st) { c.t = 0; c.st = 2 + R() * 3; c.wy = R() < 0.5 ? null : R() * Math.PI * 2 }
  return c.wy != null ? { want: 0.35, wa: c.wy } : { want: 0, wa: c.yaw }
}
export function syncPets(w) {
  w.save.pets = w.creatures.filter(c => c.tame && c.alive).map(c => ({ type: c.type, x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10, follow: !!c.follow, prod: Math.round(c.prod || 0), baby: c.baby ?? null }))
}
function babies(w) {
  const pets = w.creatures.filter(c => c.tame && c.alive)
  const byType = {}
  for (const c of pets) (byType[c.type] ||= []).push(c)
  for (const [type, list] of Object.entries(byType)) {
    const adults = list.filter(c => c.baby == null || c.baby >= 1)
    if (adults.length < 2 || list.length >= 8 || type === 'griffin') continue
    const mom = adults[0]
    w.creatures.push(mkCreature(type, { x: mom.x + 1, z: mom.z + 1, y: mom.y }, { tame: true, follow: false, baby: 0.2, fed: 99, prod: 0 }))
    emit(w, 'baby', { type })
  }
  syncPets(w)
}
function hatchEgg(w) {
  const p = w.p
  take(w, 'mysteryegg', 1)
  w.creatures.push(mkCreature('griffin', { x: p.x - Math.sin(p.yaw) * 2, z: p.z - Math.cos(p.yaw) * 2, y: p.y + 1 }, { tame: true, follow: true, baby: 0.3, fed: 99 }))
  emit(w, 'hatched')
  syncPets(w)
}

// ── building a house, stage by stage ──
function buildHouse(w, o) {
  const st = HOUSE_STAGES[o.stage], s = w.save
  const missing = Object.entries(st.need).filter(([id, n]) => count(s, id) < n)
  if (missing.length && !w.dev) { msg(w, `To build the ${st.name} you need: ${missing.map(([id, n]) => `${ITEMS[id].icon}${n - count(s, id)} more ${ITEMS[id].name}`).join(', ')}`); return }
  if (!w.dev) for (const [id, n] of Object.entries(st.need)) take(w, id, n)
  o.stage++
  addXp(w, 'crafting', 20)
  emit(w, 'houseStage', { stage: o.stage })
  if (o.stage >= 3) { s.spawn = houseDoor(o); emit(w, 'houseDone') }
}

// ── the plane ──
function planeInteract(w, o) {
  const s = w.save
  if (o.hp <= 0) {
    if (w.dev || (count(s, 'ironbar') >= 6 && count(s, 'wood') >= 10)) { if (!w.dev) { take(w, 'ironbar', 6); take(w, 'wood', 10) } o.hp = 100; emit(w, 'planeFixed') }
    else msg(w, 'The plane is wrecked! Fix it with ⬛6 Iron Bars and 🪵10 Wood.')
    return
  }
  if (w.dev) for (const pt of PLANE_PARTS) if (!o.parts.includes(pt)) o.parts.push(pt)
  let n = 0
  for (const pt of PLANE_PARTS) if (!o.parts.includes(pt) && count(s, pt) > 0) { take(w, pt, 1); o.parts.push(pt); n++ }
  if (n) { emit(w, 'planePart', { n: o.parts.length }); return }
  if (o.parts.length < PLANE_PARTS.length) { emit(w, 'planeInfo', { missing: PLANE_PARTS.filter(pt => !o.parts.includes(pt)) }); return }
  w.mode = 'plane'
  w.plane = { o, x: o.x, z: o.z, y: terrainH(o.x, o.z) + 1.3, yaw: o.yaw + Math.PI, pitch: 0, roll: 0, v: 4, hp: o.hp, storm: false, t: 0 }
  emit(w, 'takeoff')
}
function stepPlane(w, input, dt) {
  const P = w.plane, p = w.p
  P.t = (P.t || 0) + dt
  const fwd = input.fwd || 0, side = input.side || 0
  P.v += ((input.sprint ? 46 : 30) - P.v) * Math.min(1, dt * 0.5)
  P.yaw -= side * 1.0 * dt
  P.roll += (side * 0.6 - P.roll) * Math.min(1, dt * 3)
  P.pitch += (fwd * 0.45 - P.pitch) * Math.min(1, dt * 2)
  if (P.storm) { P.yaw += Math.sin(w.t * 1.7) * 0.3 * dt; P.pitch += Math.sin(w.t * 2.3) * 0.25 * dt }
  const flying = P.v > 14
  const vy = flying ? Math.sin(P.pitch) * P.v : -3
  const nx = P.x + Math.sin(P.yaw) * Math.cos(P.pitch) * P.v * dt, nz = P.z + Math.cos(P.yaw) * Math.cos(P.pitch) * P.v * dt
  let ny = P.y + vy * dt
  const gAhead = Math.max(terrainH(nx, nz), SEA)
  if (ny < gAhead + 1.2) {
    if (vy < -9 || gAhead - P.y > 2.5) { planeCrash(w, gAhead); return }
    ny = gAhead + 1.2; if (P.pitch < 0) P.pitch = 0
  }
  P.x = Math.max(-WORLD, Math.min(WORLD, nx)); P.z = Math.max(-WORLD, Math.min(WORLD, nz)); P.y = Math.min(170, ny)
  p.x = P.x; p.z = P.z; p.y = P.y - 1; p.vx = p.vz = p.vy = 0
  w.flyDist = (w.flyDist || 0) + P.v * dt
  if (w.flyDist > 120) { w.flyDist = 0; addXp(w, 'sailing', 2) }
  if (Math.hypot(HOME.x - P.x, HOME.z - P.z) < HOME.r + 20 && P.y < 80) { escape(w, 'plane'); return }
  if (input.interact) { const it = lifeInteractTarget(w); if (it) lifeInteract(w, it); else if (P.t > 2.5) msg(w, 'Fly LOW over land (S to go down) to land.') }
}
function planeCrash(w, g) {
  const P = w.plane
  P.hp -= 34
  emit(w, 'planeCrash', { hp: P.hp })
  hurt(w, 10, null, 'crash')
  if (w.mode !== 'plane') return
  if (P.hp <= 0) { leavePlane(w, false, true); return }
  P.y = g + 5; P.pitch = 0.35; P.v *= 0.6
}
export function leavePlane(w, died, wrecked = false) {
  const P = w.plane, p = w.p
  if (!P) { w.mode = 'walk'; return }
  const o = P.o
  o.hp = wrecked ? 0 : P.hp
  const land = terrainH(P.x, P.z) > 0.5 && !inCave(P.x, P.z)
  if (land) { o.x = P.x; o.z = P.z } else { const c = colonyCenter(w); const spot = beachNear(c.x, c.z, 8) || c; o.x = spot.x; o.z = spot.z }
  o.yaw = P.yaw + Math.PI
  w.mode = 'walk'; w.plane = null
  if (!died) {
    if (land && !wrecked) { p.x = o.x + Math.cos(P.yaw) * 4; p.z = o.z - Math.sin(P.yaw) * 4 }
    else { const sp = w.save.spawn || START; p.x = sp.x; p.z = sp.z }
    p.y = terrainH(p.x, p.z) + 0.3; p.vx = p.vy = p.vz = 0
    w.setLook = w.p.yaw = P.yaw + Math.PI
    emit(w, wrecked ? 'planeWrecked' : 'landed')
  }
}
function escape(w, how) {
  const s = w.save
  s.escaped = true; s.escapedBy = how
  w.mode = 'walk'; w.plane = null; w.boat = null
  emit(w, 'home', { how })
}
export function acceptRescue(w) { if (rescueHere(w)) escape(w, 'rescue') }
export function refuseRescue(w) { w.save.rescueDay = null; emit(w, 'rescueGone') }

// ── the cave ──
function enterCave(w) {
  const p = w.p
  p.x = CAVE_ENTRY.x; p.z = CAVE_ENTRY.z; p.y = terrainH(p.x, p.z) + 0.2; p.vx = p.vy = p.vz = 0
  w.setLook = w.p.yaw = -Math.PI / 2 // face into the cave (+x)
  if (!w.save.caveFound) { w.save.caveFound = true; emit(w, 'caveFound') }
  emit(w, 'enterCave')
  movePets(w)
}
function leaveCave(w) {
  const p = w.p, m = caveMouth()
  const ax = m.x - MOUNTAIN_C().x, az = m.z - MOUNTAIN_C().z, al = Math.hypot(ax, az) || 1
  p.x = m.x + ax / al * 3.5; p.z = m.z + az / al * 3.5; p.y = terrainH(p.x, p.z) + 0.2; p.vx = p.vy = p.vz = 0
  w.setLook = w.p.yaw = Math.atan2(-ax, -az)
  emit(w, 'leaveCave')
  movePets(w)
}
const MOUNTAIN_C = () => MOUNTAIN
function movePets(w) { const p = w.p; for (const c of w.creatures) if (c.tame && c.follow) { c.x = p.x + (R() - 0.5) * 3; c.z = p.z + (R() - 0.5) * 3; c.y = terrainH(c.x, c.z) } }

// ── quick travel ──
const travelCache = {}
export function travelSpots(w) {
  const s = w.save, out = []
  const c = colonyCenter(w), camp = landNear(c.x + 3, c.z + 3)
  out.push({ id: 'camp', name: '🏡 Your camp', ...camp })
  for (const id of Object.keys(ISLANDS)) {
    if (id === 'main' || !(s.visited[id] || w.dev)) continue
    if (!travelCache[id]) { const isl = AREAS[id]; travelCache[id] = placeOn(isl, (k) => k > 0.55 && k < 0.85, rng(id.length * 97)) }
    out.push({ id, name: `🏝️ ${ISLANDS[id].name}`, ...travelCache[id] })
  }
  if (s.caveFound || w.dev) { const m = caveMouth(), a = MOUNTAIN_C(), ax = m.x - a.x, az = m.z - a.z, al = Math.hypot(ax, az) || 1; out.push({ id: 'cave', name: '🕳️ The cave', x: m.x + ax / al * 4, z: m.z + az / al * 4 }) }
  if (traderHere(w)) out.push({ id: 'trader', name: '🛶 The trader', ...landNear(w.traderSpot.x + 2, w.traderSpot.z + 2) })
  if (s.structures.some(o => o.kind === 'plane')) { const o = s.structures.find(q => q.kind === 'plane'); out.push({ id: 'plane', name: '✈️ Your plane', ...landNear(o.x + 5, o.z + 5) }) }
  return out
}
function landNear(x, z) { if (terrainH(x, z) > 0.4) return { x, z }; for (let r = 1; r < 30; r += 1) for (let a = 0; a < 6.28; a += 0.5) { const xx = x + Math.cos(a) * r, zz = z + Math.sin(a) * r; if (terrainH(xx, zz) > 0.4) return { x: xx, z: zz } } return { x, z } }
export function canTravel(w) {
  if (w.mode !== 'walk') return 'You can only quick travel on foot.'
  if (w.p.swimming) return 'Get out of the water first!'
  const p = w.p
  if (w.creatures.some(c => c.alive && CREATURES[c.type].boss && !c.sleeping && c.state !== 'home' && !c.under && Math.hypot(c.x - p.x, c.z - p.z) < 45)) return 'Not in the middle of a boss fight!'
  return null
}
export function quickTravel(w, id) {
  const why = canTravel(w)
  if (why) { msg(w, why); return false }
  const sp = travelSpots(w).find(q => q.id === id)
  if (!sp) return false
  const p = w.p
  p.x = sp.x; p.z = sp.z; p.y = terrainH(sp.x, sp.z) + 0.3; p.vx = p.vy = p.vz = 0; p.fishing = null
  movePets(w)
  emit(w, 'travel', { name: sp.name })
  return true
}

// ── messages in bottles ──
function throwBottle(w) {
  const p = w.p, s = w.save, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  let ok = p.swimming || terrainH(p.x, p.z) < SEA + 0.1
  for (let d = 2; d < 14 && !ok; d += 1) if (terrainH(p.x + fx * d, p.z + fz * d) < SEA - 0.15) ok = true
  if (!ok || inCave(p.x, p.z)) { msg(w, 'Face the sea and throw your bottle into the water!'); return }
  take(w, 'bottle', 1)
  s.bottlesSent++
  w.floaters.push({ x: p.x + fx * 4, z: p.z + fz * 4, vx: fx * 2.5, vz: fz * 2.5, t: 0 })
  s.bottleOut.push({ day: s.day + 1 + (R() < 0.5 ? 1 : 0), kind: R() < 0.45 ? 'person' : 'gift' })
  if (s.bottlesSent >= RESCUE_BOTTLES && s.rescueDay == null) s.rescueDay = s.day + 1
  emit(w, 'bottleThrown', { n: s.bottlesSent, rescue: s.bottlesSent >= RESCUE_BOTTLES })
}
const GIFTS = [
  { ironbar: 4, rope: 4 }, { goldbar: 2, gold: 40 }, { melonseed: 3, cornseed: 3, carrotseed: 3 }, { snorkel: 1, cookedfish: 3 },
  { gold: 80 }, { arrow: 30, flint: 4 }, { cloth: 6, wool: 4 }, { copperbar: 6, sapling: 3 }, { stew: 2, pie: 1 },
]
const RARE_GIFTS = [{ diamond: 1 }, { mysteryegg: 1 }, { divehelmet: 1, flippers: 1 }]
const NOTES = [
  'Hello castaway! We found your message on our beach. Here is something to help. Good luck!',
  'Ahoy! My kids found your bottle. We are sending you a present. Stay strong!',
  'Dear stranger, your message floated all the way to our lighthouse! Here, take these.',
  'We got your note! We can\'t come yet, but here\'s a gift. Keep sending bottles — someone will come!',
]
function processBottles(w) {
  const s = w.save
  if (s.time < 0.3 || s.time > 0.65) return
  const due = s.bottleOut.filter(o => s.day >= o.day)
  if (!due.length) return
  s.bottleOut = s.bottleOut.filter(o => s.day < o.day)
  for (const o of due) {
    if (o.kind === 'person') arrival(w, 'rowboat')
    else {
      const c = colonyCenter(w), spot = beachNear(c.x, c.z, 4) || beachNear(START.x, START.z) || START
      const items = R() < 0.15 ? pick(RARE_GIFTS) : pick(GIFTS)
      s.gifts.push({ x: spot.x, z: spot.z, items, note: pick(NOTES) })
      emit(w, 'giftArrived')
    }
  }
}

// ── people crash-landing (and pirates!) ──
const RARES = ['diamond', 'engine', 'mysteryegg', 'propeller', 'crystalsword', 'divehelmet']
const LOOKS = { shirt: [0xe04a4a, 0x4a8ae0, 0x4ac06a, 0xe0c04a, 0xa04ae0, 0xe08a3a, 0x3ac0c0, 0xf0f0f0], skin: [0xf2c8a0, 0xd8a070, 0xa8704a, 0x7a4a2a, 0xf8dcc0], hair: [0x2a1a10, 0x6a3a1a, 0xd8b04a, 0x1a1a1a, 0xb04a2a, 0x8a8a8a] }
export function mkPerson(w, x, z, extra = {}) {
  const s = w.save
  const used = new Set(s.people.map(q => q.name))
  const name = pick(NAMES.filter(n => !used.has(n))) || pick(NAMES)
  const q = { id: s.nextId++, name, look: { shirt: pick(LOOKS.shirt), pants: pick([0x3a4a6a, 0x5a4a3a, 0x2a2a2a, 0x6a6a7a]), skin: pick(LOOKS.skin), hair: pick(LOOKS.hair), hat: R() < 0.3 }, x, z, yaw: 0, joined: false, job: 'idle', rare: null, ...extra }
  s.people.push(q)
  return q
}
function arrival(w, kind) {
  const s = w.save, p = w.p
  const spot = placeOn(ISLANDS.main, (k, x, z, h) => k > 0.8 && h < 2.6 && Math.hypot(x - p.x, z - p.z) > 22 && Math.hypot(x - p.x, z - p.z) < 120, R) || { x: START.x, z: START.z }
  const pirates = kind === 'crash' && s.day >= 4 && R() < 0.25
  const wreck = { id: s.nextId++, x: spot.x, z: spot.z, kind: pirates ? 'pirate' : kind === 'crash' ? (R() < 0.5 ? 'plane' : 'boat') : 'rowboat', day: s.day }
  s.wrecks.push(wreck)
  if (pirates) {
    const n = 2 + (R() < 0.4 ? 1 : 0)
    for (let k = 0; k < n; k++) w.creatures.push(mkCreature('pirate', { x: spot.x + (k - 1) * 1.6, z: spot.z + 1.5, y: terrainH(spot.x, spot.z) }, { pirate: true }))
    emit(w, 'pirates', { x: spot.x, z: spot.z })
    return
  }
  const n = kind === 'crash' && R() < 0.25 ? 2 : 1
  for (let k = 0; k < n; k++) mkPerson(w, spot.x + k * 1.4, spot.z + 1.2, { wreck: wreck.id, rare: R() < 0.3 ? pick(RARES) : null, from: kind })
  emit(w, kind === 'rowboat' ? 'rowboat' : 'crash', { kind: wreck.kind, x: spot.x, z: spot.z })
}
export function joinColony(w, id) {
  const q = w.save.people.find(o => o.id === id)
  if (!q || q.joined) return
  q.joined = true; q.job = 'idle'
  emit(w, 'joined', { name: q.name })
  if (q.rare) { give(w, q.rare, 1); emit(w, 'rareGift', { name: q.name, id: q.rare }); q.rare = null }
}
export function setJob(w, id, job) { const q = w.save.people.find(o => o.id === id); if (q) { q.job = job; q._st = null } }

// ── colonists doing their jobs ──
function addStash(w, items) { for (const [id, n] of Object.entries(items)) if (n > 0) w.stash[id] = (w.stash[id] || 0) + n }
function nearestNode(w, c, kinds, r = 70) {
  let best = null, bd = r
  for (const n of w.nodes) { if (!n.alive || !kinds.includes(n.kind) || (n.grow != null && n.grow < 1)) continue; const d = Math.hypot(n.x - c.x, n.z - c.z); if (d < bd && n.y > 0.4) { bd = d; best = n } }
  return best
}
function shoreSpot(w, c) {
  const k = `${Math.round(c.x)},${Math.round(c.z)}`
  if (w.shoreKey === k) return w.shore
  w.shoreKey = k
  let best = null, bd = 1e9
  for (let a = 0; a < Math.PI * 2; a += 0.2) for (let r = 4; r < 90; r += 2) {
    const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r
    if (terrainH(x, z) < 0) { if (r < bd) { bd = r; best = { x: c.x + Math.cos(a) * (r - 2.5), z: c.z + Math.sin(a) * (r - 2.5) } } break }
  }
  w.shore = best
  return best
}
function jobTarget(w, q, c) {
  const s = w.save
  switch (q.job) {
    case 'woodcutter': { const n = nearestNode(w, c, ['tree', 'palm']); return n && { x: n.x, z: n.z, work: 6, done: () => addStash(w, { wood: 3, ...(n.kind === 'palm' && R() < 0.3 ? { coconut: 1 } : {}), ...(R() < 0.15 ? { sapling: 1 } : {}) }) } }
    case 'miner': { const n = nearestNode(w, c, ['rock', 'copper', 'iron', 'gold']); return n && { x: n.x, z: n.z, work: 7, done: () => addStash(w, n.kind === 'rock' ? { stone: 2, ...(R() < 0.3 ? { flint: 1 } : {}) } : { [NODE[n.kind].yields ? Object.keys(NODE[n.kind].yields)[0] : 'stone']: 1 }) } }
    case 'gatherer': { const n = nearestNode(w, c, ['bush', 'grass']); return n && { x: n.x, z: n.z, work: 5, done: () => addStash(w, n.kind === 'bush' ? { berries: 2, ...(R() < 0.15 ? { carrotseed: 1 } : {}) } : { fiber: 2, ...(R() < 0.1 ? { cornseed: 1 } : {}) }) } }
    case 'fisher': { const sp = shoreSpot(w, c); return sp && { x: sp.x, z: sp.z, work: 9, done: () => addStash(w, { rawfish: 1 }) } }
    case 'farmer': {
      const plots = s.structures.filter(o => o.kind === 'farmplot' && Math.hypot(o.x - c.x, o.z - c.z) < 80)
      const ripe = plots.find(o => o.crop && o.grow >= 1)
      if (ripe) return { x: ripe.x, z: ripe.z, work: 4, done: () => { if (ripe.crop && ripe.grow >= 1) harvestCrop(w, ripe, true) } }
      const empty = plots.find(o => !o.crop)
      const seed = ['carrotseed', 'cornseed', 'melonseed'].find(id => count(s, id) > 0)
      if (empty && seed) return { x: empty.x, z: empty.z, work: 3, done: () => { if (!empty.crop && count(s, seed) > 0) { take(w, seed, 1); empty.crop = ITEMS[seed].plant; empty.grow = 0 } } }
      return plots[0] && { x: plots[0].x + 1.5, z: plots[0].z, work: 4, done: () => {} }
    }
    case 'cook': {
      const raw = ['rawmeat', 'rawfish'].find(id => count(s, id) > 0)
      const fire = s.structures.find(o => o.kind === 'cookstand') || s.structures.find(o => o.kind === 'campfire')
      return raw && fire && { x: fire.x + 1.2, z: fire.z, work: 5, done: () => { if (count(s, raw) > 0) { take(w, raw, 1); addStash(w, { [ITEMS[raw].cook]: 1 }) } } }
    }
    case 'herder': {
      const pet = w.creatures.find(o => o.tame && o.alive && TAME[o.type].produce && o.prod >= TAME[o.type].every && Math.hypot(o.x - c.x, o.z - c.z) < 80)
      return pet && { x: pet.x, z: pet.z, work: 3, done: () => { if (pet.prod >= TAME[pet.type].every) collect(w, pet, true) } }
    }
    default: return null
  }
}
function stepPeople(w, dt) {
  const s = w.save, p = w.p, c = colonyCenter(w)
  for (const q of s.people) {
    q._anim = 'idle'
    if (!q.joined) {
      // waiting by the wreck, waving at you
      const d = dist(q, p)
      q._anim = d < 25 ? 'wave' : 'idle'
      if (d < 25) q.yaw = Math.atan2(p.x - q.x, p.z - q.z)
      continue
    }
    if (q.job === 'guard') { guardTick(w, q, dt, c); continue }
    q._t = (q._t || 0) - dt
    if (!q._st || (q._st === 'idle' && q._t <= 0)) {
      const tg = jobTarget(w, q, c)
      if (tg) { q._st = 'go'; q._tg = tg } else { q._st = 'idle'; q._t = 3 + R() * 3; const a = R() * Math.PI * 2; q._tg = { x: c.x + Math.cos(a) * (3 + R() * 6), z: c.z + Math.sin(a) * (3 + R() * 6) } }
    }
    const tg = q._tg
    if (!tg) continue
    const dx = tg.x - q.x, dz = tg.z - q.z, d = Math.hypot(dx, dz)
    if (q._st === 'work') {
      q._anim = 'work'; q.yaw = Math.atan2(dx, dz)
      if (q._t <= 0) { tg.done?.(); q._st = null }
      continue
    }
    if (d > (q._st === 'go' ? 1.8 : 0.5)) {
      const sp = 3.4 * Math.min(1, d)
      const nx = q.x + dx / d * sp * dt, nz = q.z + dz / d * sp * dt
      if (terrainH(nx, nz) > 0.1) { q.x = nx; q.z = nz } else { q._st = null; q._tg = null; continue }
      q.yaw = Math.atan2(dx, dz); q._anim = 'walk'
    } else if (q._st === 'go') { q._st = 'work'; q._t = tg.work }
  }
}
function guardTick(w, q, dt, c) {
  let foe = null, fd = 24
  for (const o of w.creatures) {
    if (!o.alive || o.tame || CREATURES[o.type].passive || CREATURES[o.type].boss || CREATURES[o.type].swims || o.under) continue
    const d = Math.hypot(o.x - c.x, o.z - c.z)
    if (d < fd) { fd = d; foe = o }
  }
  q._cd = (q._cd || 0) - dt
  let tx, tz
  if (foe) {
    tx = foe.x; tz = foe.z
    if (Math.hypot(foe.x - q.x, foe.z - q.z) < CREATURES[foe.type].r + 1.4) { q._anim = 'work'; q.yaw = Math.atan2(foe.x - q.x, foe.z - q.z); if (q._cd <= 0) { q._cd = 1; damageCreature(w, foe, 12, 'guard'); emit(w, 'guardHit') } return }
  } else { q._pa = (q._pa || 0) + dt * 0.25; tx = c.x + Math.cos(q._pa) * 9; tz = c.z + Math.sin(q._pa) * 9 }
  const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz)
  if (d > 0.6) { const sp = foe ? 5 : 2.4, nx = q.x + dx / d * sp * dt, nz = q.z + dz / d * sp * dt; if (terrainH(nx, nz) > 0.1) { q.x = nx; q.z = nz } q.yaw = Math.atan2(dx, dz); q._anim = 'walk' }
}

// ── trading ──
export function buy(w, entry) {
  const s = w.save
  const price = w.dev ? 0 : entry.price
  if (count(s, 'gold') < price) { msg(w, 'Not enough gold coins!'); return false }
  if (price) take(w, 'gold', price)
  give(w, entry.id, entry.n, true)
  emit(w, 'bought', { id: entry.id })
  return true
}
export function sell(w, id, n) {
  const s = w.save
  n = Math.min(n, count(s, id))
  if (n <= 0 || id === 'gold') return
  take(w, id, n)
  if (w.dev) s.inv[id] = Math.max(s.inv[id] || 0, n) // localhost: never runs out
  give(w, 'gold', sellValue(id) * n, true)
  emit(w, 'sold', { id, n, gold: sellValue(id) * n })
}
export function throwAway(w, id, n) {
  const s = w.save
  n = Math.min(n, count(s, id))
  if (n <= 0) return
  take(w, id, n)
  emit(w, 'tossed', { id, n })
}
export { TRADER_SELLS }

// ── each frame ──
export function stepLife(w, dt) {
  const s = w.save, p = w.p
  stepFarms(w, dt)
  stepPeople(w, dt)
  // bottles drifting away
  for (const f of w.floaters) { f.t += dt; f.x += f.vx * dt; f.z += f.vz * dt }
  w.floaters = w.floaters.filter(f => f.t < 8)
  // the colony brings you what they've gathered
  w.stashT += dt
  if (w.stashT > 40) {
    w.stashT = 0
    const items = Object.entries(w.stash).filter(([, n]) => n > 0)
    if (items.length) { for (const [id, n] of items) give(w, id, n, true); emit(w, 'colonyDelivered', { items: Object.fromEntries(items) }); w.stash = {} }
  }
  // a new day: babies are born, the trader comes, old wrecks wash away
  if (w.dayRolled) {
    w.dayRolled = false
    babies(w)
    if (traderHere(w)) emit(w, 'traderArrived')
    s.wrecks = s.wrecks.filter(o => s.day <= o.day + 3 || s.people.some(q => !q.joined && q.wreck === o.id))
  }
  if (rescueHere(w) && !w.rescueSeen) { w.rescueSeen = true; emit(w, 'rescueArrived') }
  // someone crash-lands every couple of days
  if (w.mode === 'walk' && s.day >= s.nextCrash && s.time > 0.32 && s.time < 0.62 && !inCave(p.x, p.z)) { s.nextCrash = s.day + 2 + (R() < 0.5 ? 1 : 0); arrival(w, 'crash') }
  processBottles(w)
  // islands you've set foot on (for quick travel)
  w.visitT -= dt
  if (w.visitT <= 0) {
    w.visitT = 1
    if (w.mode === 'walk' && !p.swimming) { const id = islandAt(p.x, p.z); if (id && !s.visited[id]) { s.visited[id] = true; emit(w, 'discovered', { id }) } }
  }
  w.petT -= dt
  if (w.petT <= 0) { w.petT = 2; syncPets(w) }
}
stepLife.plane = stepPlane
stepLife.leavePlane = leavePlane

export function onKilled(w, c) {
  if (c.type === 'pirate' && !w.creatures.some(o => o.alive && o.type === 'pirate')) emit(w, 'piratesBeaten')
}
// a gentle list of thriving goals
export function thriveGoal(w) {
  const s = w.save, st = s.structures, has = (k) => st.some(o => o.kind === k), pets = w.creatures.filter(c => c.tame && c.alive).length, col = colonists(s)
  if (!has('farmplot')) return 'Craft a Farm Plot (C) and plant seeds — bushes & grass drop them'
  if (!has('cookstand')) return 'Build a Cooking Stand and cook a tasty meal'
  if (!pets) return 'Tame an animal: hold its favourite food and press E on it (chickens love berries!)'
  if (!st.some(o => o.kind === 'house' && o.stage >= 3)) return st.some(o => o.kind === 'house') ? 'Finish your house: press E on it to build the next part' : 'Make a House Plan at the workbench, place it, and build a REAL house'
  if (!col.length) return s.people.some(q => !q.joined) ? 'Someone crash-landed! Find them (look for smoke) and ask them to join you' : 'Wait for crash survivors — or throw a 📜 Message in a Bottle into the sea'
  if (!col.some(q => q.job !== 'idle')) return 'Press P and give your colonists jobs'
  if (!s.caveFound) return 'Find the cave in the side of the mountain'
  if (!s.beaten.trollking) return 'Beat the Troll King deep in the cave: make him charge into a stalagmite!'
  if (!s.visited.meadow || !s.visited.reef) return 'Sail to Woolly Meadows (south-west) and the Coral Reef (south)'
  if (col.length < 5) return `Grow your colony to 5 people (${col.length} / 5)`
  if (st.filter(o => o.kind === 'house' && o.stage >= 3).length < 2) return 'Build a second house for your colony'
  return `You're THRIVING! 🏡 ${col.length} people · 🐾 ${pets} animals. Keep going — or escape!`
}
