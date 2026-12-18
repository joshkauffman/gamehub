// ── The Questing Kingdom: the game engine (third-person 3D) ──────────────
// You (your race + class), the village of Brightwater and the lands around
// it, monsters, loot, quests, leveling, skills, and your horse.
import * as THREE from 'three'
import { RACES, CLASSES, WEAPONS, BREATHS, ENEMIES, enemyStats, ZONES, NPCS, QUESTS, GOAT_SPOT, XSPOT, BRIDGE, WORLD_R, SKILL_LEVEL, genItem, rollRarity, xpFor, makeBoardQuest, SHOP, HORSE_PRICE, MAX_LEVEL, SAVE_KEY, DUNGEONS, MATS, MAT_DROPS, FORGE, upgradeCost, salvageOf, MAX_UPGRADE, MOUNTS, TOURNEY, TOURNEY_PRIZE, TF, inDungeonArea, SKY_ISLE, CASTLES, CASTLE_STAGES, TAX_RATE, TAX_CAP, EVENTS, MERCHANT } from './data.js'
import { makeCastle, castleBoxes, stewardSpot } from './castles.js'
import { makeHero, heroLook, makeNpc, makeMonster, makeMount, makeGoat, makeTurret, makeWeapon, makeJouster, makeLance, makeChicken } from './models.js'
import { dungeonLayout, buildDungeon, dungeonPush, dungeonBlocked, whichDungeon, makeChest } from './dungeon.js'
import { buildWorld, groundH, inRiver, onBridge, emojiSprite } from './world.js'
import { makeBoss as wwBoss, glowSprite, glowTexture, makeShot } from '../wizard-wars/models.js'
import { sfx, audio } from './sound.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const R = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const angDiff = (a, b) => ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI
const SHOT_COLOR = { arrow: 0xd8c8a0, fire: 0xff6a1a, shadow: 0xa05aff, rock: 0x9a9488, poison: 0x8aff4a }

// ── text sprites ──
const texCache = new Map()
function textTex(text, color = '#fff', px = 64) {
  const key = text + color + px; if (texCache.has(key)) return texCache.get(key)
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = `900 ${px}px system-ui, sans-serif`
  const w = Math.ceil(x.measureText(text).width) + 16; c.width = w; c.height = px + 20
  x.font = `900 ${px}px system-ui, sans-serif`; x.textBaseline = 'middle'; x.lineWidth = px / 7; x.strokeStyle = 'rgba(0,0,0,0.85)'; x.strokeText(text, 8, c.height / 2); x.fillStyle = color; x.fillText(text, 8, c.height / 2)
  const t = new THREE.CanvasTexture(c); t.userData = { aspect: w / c.height }; texCache.set(key, t); return t
}
function textSprite(text, color, h) { const t = textTex(text, color); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(h * t.userData.aspect, h, 1); s.renderOrder = 10; return s }
const whiteTex = (() => { let t; return () => { if (!t) { const c = document.createElement('canvas'); c.width = c.height = 4; c.getContext('2d').fillStyle = '#fff'; c.getContext('2d').fillRect(0, 0, 4, 4); t = new THREE.CanvasTexture(c) } return t } })()

// ── derived stats from your level, stats, gear and passives ──
export function derive(G) {
  const st = { ...G.stats }, eq = Object.values(G.eq).filter(Boolean)
  let armor = 0, critB = 0
  for (const it of eq) { for (const [k, v] of Object.entries(it.bonus || {})) { if (k === 'crit') critB += v; else st[k] = (st[k] || 0) + v } armor += it.armor || 0 }
  const C = CLASSES[G.cls], pas = C.passives.filter(p => G.passives[p.id])
  const sum = (k) => pas.reduce((a, p) => a + (p[k] || 0), 0)
  const race = RACES[G.race]
  const weapon = G.eq.weapon
  const royal = Object.values(G.castles || {}).filter(c => c.owned).length * 0.05 // each castle you own: +5% damage
  return {
    st, maxHp: Math.round((70 + st.vit * 12 + G.level * 12) * (1 + sum('hp'))), maxMana: Math.round(35 + st.mag * 7 + G.level * 4),
    atk: weapon ? weapon.dmg : 5 + G.level * 1.6, phys: 1 + st.str * 0.045 + sum('dmg') + royal, spell: 1 + st.mag * 0.055 + sum('spell') + royal,
    crit: Math.min(0.75, 0.05 + st.agi * 0.006 + critB / 100 + sum('crit')), speed: 6.4 * (1 + Math.max(-0.2, st.agi * 0.01) + sum('speed')) * (race.quad ? 1.12 : 1),
    dr: Math.min(0.7, armor / (armor + 60) + sum('dr')), regen: (2 + st.mag * 0.25) * (1 + sum('regen')), healing: 1 + sum('healing'), pet: 1 + sum('pet'), shop: sum('shop'),
  }
}
export function heroWeapon(G) { return G.race === 'truedragon' ? 'claws' : CLASSES[G.cls].weapon }

export function createGame(mount, G, { onHud, onEvent, debug }) {
  audio()
  // older saves: part 2 things
  G.mats ||= {}; G.mounts ||= {}; G.tourney ||= {}; G.cleared ||= {}; G.castles ||= {}; G.banner ??= 0x3a6ad8
  if (G.horse && !G.mounts.horse) G.mounts.horse = { color: G.horse.color }
  if (G.mount === undefined || (G.mount && !G.mounts[G.mount])) G.mount = Object.keys(G.mounts)[0] || null
  const W0 = mount.clientWidth, H0 = mount.clientHeight
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(W0, H0); renderer.toneMapping = THREE.ACESFilmicToneMapping
  mount.appendChild(renderer.domElement)
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ad0f0); scene.fog = new THREE.Fog(0xb8dcf0, 60, 190)
  const camera = new THREE.PerspectiveCamera(60, W0 / H0, 0.1, 600)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x5a7a4a, 1.15); scene.add(hemi); const sun = new THREE.DirectionalLight(0xfff4e0, 1.3); sun.position.set(40, 80, 30); scene.add(sun)
  const torch = new THREE.PointLight(0xffc070, 0, 28); scene.add(torch) // lights your way in dungeons
  const world = buildWorld(scene)
  // clouds
  for (let i = 0; i < 18; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(R(4, 7), 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); s.position.set(k * 5 - 8, R(-1, 1), R(-2, 2)); c.add(s) } c.position.set(R(-200, 200), R(60, 80), R(-200, 200)); scene.add(c) }

  // ── particles ──
  const PN = 2500, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pBase = new Float32Array(PN * 3), pGrav = new Float32Array(PN)
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
  const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.45, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); points.frustumCulled = false; scene.add(points)
  let pNext = 0; const tmpC = new THREE.Color()
  for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -999
  function burst(x, y, z, color, n = 10, speed = 4, life = 0.6, grav = 0) {
    tmpC.setHex(color)
    for (let k = 0; k < n; k++) { const i = pNext; pNext = (pNext + 1) % PN; pPos[i * 3] = x + R(-0.2, 0.2); pPos[i * 3 + 1] = y + R(-0.2, 0.2); pPos[i * 3 + 2] = z + R(-0.2, 0.2); const a = Math.random() * 6.28, e = R(-1, 1), s = speed * R(0.3, 1); pVel[i * 3] = Math.cos(a) * Math.sqrt(1 - e * e) * s; pVel[i * 3 + 1] = e * s; pVel[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - e * e) * s; pLife[i] = pMax[i] = life * R(0.6, 1.2); pGrav[i] = grav; pBase[i * 3] = tmpC.r; pBase[i * 3 + 1] = tmpC.g; pBase[i * 3 + 2] = tmpC.b }
  }
  function stepParticles(dt) { for (let i = 0; i < PN; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt; if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue } pVel[i * 3 + 1] -= pGrav[i] * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; const k = pLife[i] / pMax[i]; pCol[i * 3] = pBase[i * 3] * k; pCol[i * 3 + 1] = pBase[i * 3 + 1] * k; pCol[i * 3 + 2] = pBase[i * 3 + 2] * k } pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true }
  const floats = []
  function floatText(text, x, y, z, color = '#fff', h = 0.7) { const s = textSprite(text, color, h); s.position.set(x + R(-0.3, 0.3), y, z); scene.add(s); floats.push({ s, t: 0, vy: 2.4 }); if (floats.length > 40) scene.remove(floats.shift().s) }

  // ── state ──
  const S = { t: 0, paused: false, yaw: Math.PI, pitch: 0.35, dist: 8, locked: false, lastHud: 0, version: 0, saveT: 5, zone: '', dead: false, deadT: 0, cds: {}, buffs: [], ver: 0 }
  if (debug) { window.__qk = S; S.G = G }
  const D = () => derive(G)
  let stats = D()
  if (G.pos && (inDungeonArea(G.pos.x) || !(Math.hypot(G.pos.x, G.pos.z) < WORLD_R))) G.pos = null // saved inside a dungeon (or lost)? start back in the village
  const P = { x: G.pos?.x ?? 0, z: G.pos?.z ?? 6, y: 0, vy: 0, vx: 0, vz: 0, face: Math.PI, hp: stats.maxHp, mana: stats.maxMana, dashT: 0, dashCd: 0, inv: 0, walkT: 0, atkT: 0, atkCd: 0, riding: false, glide: false, invis: 0 }
  P.y = groundH(P.x, P.z)
  S.P = P
  const bump = () => { S.ver++; stats = D(); P.hp = Math.min(P.hp, stats.maxHp); P.mana = Math.min(P.mana, stats.maxMana) }
  function saveNow() { const at = S.dun ? S.dun.D.door : S.tour ? TF.c : P; G.pos = S.dun?.D.sky || onSky(P.x, P.z, P.y) ? null : { x: Math.round(at.x), z: Math.round(at.z) }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)) } catch { /* full */ } }

  // ── you ──
  let hero = makeHero(heroLook(G)); scene.add(hero)
  function rebuildHero() { scene.remove(hero); hero = makeHero(heroLook(G)); scene.add(hero) }
  const breath = BREATHS[G.breath] || BREATHS.fire
  let horse = null // your mount (a horse, a war boar, a war goat or a giant chicken)
  function ensureHorse() {
    const k = G.mount; if (!k || !G.mounts[k]) return
    if (horse && horse.kind === k) return
    const x = horse?.x ?? 30, z = horse?.z ?? -26; if (horse) scene.remove(horse.model)
    horse = { kind: k, def: MOUNTS[k], model: makeMount(k, G.mounts[k].color), x, z, face: 0, flaps: 0 }; horse.y = groundH(horse.x, horse.z); scene.add(horse.model)
  }
  ensureHorse()
  const onSky = (x, z, y) => Math.hypot(x - SKY_ISLE.x, z - SKY_ISLE.z) < SKY_ISLE.r - 0.4 && y >= SKY_ISLE.y - 1.6
  const standH = (x, z, y) => onSky(x, z, y) ? SKY_ISLE.y : groundH(x, z)
  const flyer = () => P.riding && horse?.def.flies && !S.tour
  const seat = () => S.tour?.event === 'joust' ? 1.45 : P.riding && horse ? horse.def.seat : 0

  // ── villagers ──
  const npcs = {}
  for (const [id, n] of Object.entries(NPCS)) {
    if (n.board) { npcs[id] = { id, def: n, x: n.x, z: n.z, model: null }; const m = emojiSprite('📜', 1.2); m.position.set(n.x, groundH(n.x, n.z) + 3.3, n.z); scene.add(m); npcs[id].mark = m; continue }
    if (n.troll) continue
    const m = makeNpc(n.look); m.position.set(n.x, groundH(n.x, n.z), n.z); m.rotation.y = Math.atan2(-n.x, -n.z) || 0; scene.add(m)
    const mark = emojiSprite('❗', 1); mark.visible = false; scene.add(mark)
    npcs[id] = { id, def: n, x: n.x, z: n.z, model: m, mark, t: R(0, 6) }
  }
  // the troll on the bridge (until you deal with him)
  let trollNpc = null
  function placeTroll() { if (G.flags.troll) return; const m = wwBoss('troll', { color: 0x7a9a7a, size: 1 }); m.scale.setScalar(1.35); m.position.set(BRIDGE.x, 0.55, BRIDGE.z); m.rotation.y = -Math.PI / 2; scene.add(m); const mark = emojiSprite('❗', 1.3); scene.add(mark); trollNpc = { id: 'troll', def: NPCS.troll, x: BRIDGE.x, z: BRIDGE.z, model: m, mark }; npcs.troll = trollNpc }
  placeTroll()
  // Nibbles the goat
  let goat = null
  function placeGoat() { const q = G.quests.active.goat; if (!q || goat) return; goat = { model: makeGoat(), x: q.step === 0 ? GOAT_SPOT.x : P.x + 2, z: q.step === 0 ? GOAT_SPOT.z : P.z + 2, face: 0, t: 0 }; scene.add(goat.model) }
  placeGoat()

  // ── monsters ──
  const enemies = [], allies = []
  function spawnEnemy(kind, lvl, x, z, home, over) {
    const def = over ? { ...ENEMIES[kind], ...over } : ENEMIES[kind], st = enemyStats(def, lvl), model = makeMonster(kind, def)
    model.position.set(x, groundH(x, z), z); scene.add(model)
    const e = { kind, def, lvl, model, x, z, y: groundH(x, z), hp: st.hp, max: st.hp, dmg: st.dmg, xp: st.xp, st: {}, cd: R(1, 2), wind: 0, face: R(0, 6.28), r: 0.6 * (def.size || 1), home: home || { x, z }, aggro: false, dead: false, deadT: 0, hitT: 0, kx: 0, kz: 0, boss: !!def.boss, walking: false }
    const h = (model.userData.height || 2) * (def.size || 1) + 0.5
    const bg = new THREE.Sprite(new THREE.SpriteMaterial({ map: whiteTex(), color: 0x1a1a1a, depthTest: false })); bg.center.set(0, 0.5); bg.scale.set(1.3, 0.15, 1); bg.renderOrder = 9
    const fg = new THREE.Sprite(new THREE.SpriteMaterial({ map: whiteTex(), color: 0xff4a4a, depthTest: false })); fg.center.set(0, 0.5); fg.scale.set(1.3, 0.15, 1); fg.renderOrder = 10
    const label = textSprite(`${def.name} · ${lvl}`, def.boss ? '#ffb8a0' : def.elite ? '#ffd27a' : '#ffffff', 0.32); label.position.y = 0.3
    const holder = new THREE.Group(); holder.add(bg, fg, label); bg.position.x = fg.position.x = -0.65; scene.add(holder)
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); icon.scale.set(0.6, 0.6, 1); icon.position.y = 0.75; icon.visible = false; icon.renderOrder = 11; holder.add(icon)
    e.bar = { holder, fg, h, icon }
    enemies.push(e); return e
  }
  // spawners: each zone keeps a few of each monster around
  const spawners = []
  for (const [zid, Z] of Object.entries(ZONES)) { for (const [kind, n, l0, l1] of Z.spawns || []) for (let i = 0; i < n; i++) spawners.push({ zid, Z, kind, l0, l1, alive: null, wait: 0 }); if (Z.boss) spawners.push({ zid, Z, kind: Z.boss[0], l0: Z.boss[1], l1: Z.boss[1], x: Z.boss[2], z: Z.boss[3], boss: true, alive: null, wait: 0 }) }
  function spawnPoint(sp) { for (let k = 0; k < 20; k++) { const a = R(0, 6.28), d = Math.sqrt(Math.random()) * sp.Z.r * 0.9, x = sp.Z.x + Math.cos(a) * d, z = sp.Z.z + Math.sin(a) * d; if (!inRiver(x, z) && !collides(x, z, 1) && Math.hypot(x, z) < WORLD_R - 5) return { x, z } } return { x: sp.Z.x, z: sp.Z.z } }
  function runSpawners(dt) {
    for (const sp of spawners) {
      const zd = Math.hypot(P.x - sp.Z.x, P.z - sp.Z.z) - sp.Z.r
      // monsters only exist in lands near you (it keeps the game fast)
      if (sp.alive && !sp.alive.dead && zd > 95 && !sp.alive.aggro) { const e = sp.alive; e.dead = true; e.deadT = 0; scene.remove(e.model); scene.remove(e.bar.holder); sp.alive = null; sp.wait = 0; continue }
      if (sp.Z.castle && castleOwned(sp.Z.castle)) { if (sp.alive && !sp.alive.dead) { const e = sp.alive; e.dead = true; e.deadT = 0; scene.remove(e.model); scene.remove(e.bar.holder) } sp.alive = null; continue }
      if (sp.alive && !sp.alive.dead) continue
      if (zd > 80) continue
      if (sp.alive?.dead) { sp.alive = null; sp.wait = sp.boss ? 120 : R(25, 45) }
      sp.wait -= dt
      if (sp.wait > 0) continue
      const p = sp.boss ? { x: sp.x, z: sp.z } : spawnPoint(sp)
      if (Math.hypot(p.x - P.x, p.z - P.z) < 30 && !(S.t < 1)) continue // don't pop in right next to you
      if (sp.boss && sp.kind === 'goblinchief' && !G.flags.troll) continue
      sp.alive = spawnEnemy(sp.kind, Math.round(R(sp.l0, sp.l1)), p.x, p.z)
    }
  }

  // ── collisions ──
  const dunAt = (x) => S.dun?.L || whichDungeon(x)
  function collides(x, z, r) { if (inDungeonArea(x)) { const L = dunAt(x); return L ? dungeonBlocked(L, x, z) : false } for (const b of world.boxes) if (Math.abs(x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hd + r) return true; for (const c of world.circles) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true; return false }
  function pushOut(o, r) {
    if (inDungeonArea(o.x)) { const L = dunAt(o.x); if (L) dungeonPush(L, o, r); return }
    for (const b of world.boxes) { const dx = o.x - b.x, dz = o.z - b.z, ox = b.hw + r - Math.abs(dx), oz = b.hd + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) o.x += Math.sign(dx) * ox; else o.z += Math.sign(dz) * oz } }
    for (const c of world.circles) { const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const l = Math.hypot(dx, dz), m = c.r + r; if (l < m && l > 0.001) { o.x = c.x + dx / l * m; o.z = c.z + dz / l * m } }
    const l = Math.hypot(o.x, o.z); if (l > WORLD_R - 2) { o.x *= (WORLD_R - 2) / l; o.z *= (WORLD_R - 2) / l }
  }
  function riverBlock(o, ox, oz) { if (inRiver(o.x, o.z)) { o.x = ox; o.z = oz } if (!G.flags.troll && trollNpc && Math.abs(o.z - BRIDGE.z) < 4 && Math.abs(o.x - BRIDGE.x) < 2.2) { o.x = ox; o.z = oz } }

  // ── shots and zones ──
  const shots = [], eShots = [], zones = [], loot = []
  function spawnProj(o) {
    const vis = o.visual || 'orb'
    let mesh
    if (vis === 'arrow' || vis === 'axe' || vis === 'rock') mesh = makeShot(vis, o.color, 0.3)
    else if (vis === 'knife') { mesh = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.5), new THREE.MeshBasicMaterial({ color: 0xd8e0e8 })); mesh.add(b) }
    else if (vis === 'bone') { mesh = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), new THREE.MeshToonMaterial({ color: 0xf0ecd8 })); b.rotation.x = Math.PI / 2; mesh.add(b); for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), b.material); k.position.z = s * 0.4; mesh.add(k) } mesh.userData.spin = true }
    else if (vis === 'hammer') { mesh = makeWeapon('hammer'); mesh.userData.spin = true }
    else if (vis === 'boar') { mesh = makeMonster('boar', ENEMIES.boar); mesh.traverse(m => { if (m.material && !m.userData.isInkLine) { m.material = new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.6 }) } }) }
    else if (vis === 'note') { mesh = textSprite(pick(['♪', '♫', '♬']), '#ff8ad8', 0.8) }
    else mesh = makeShot('orb', o.color, 0.22 * (o.size || 1))
    mesh.position.set(o.x, o.y, o.z); scene.add(mesh)
    const p = { life: 1.2, t: 0, hit: new Set(), pierce: 0, ...o, mesh }
    shots.push(p); return p
  }
  function zone(o) { const z = { t: 0, tick: 0, ...o }; zones.push(z); if (z.mesh) scene.add(z.mesh); return z }
  function disc(x, z, r, color, opacity = 0.35) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, groundH(x, z) + 0.12, z); return m }
  function telegraph(x, z, r, t, onBoom) { const g = new THREE.Group(), fill = disc(0, 0, r, 0xff2a2a, 0.2), grow = disc(0, 0, r, 0xff2a2a, 0.4); fill.position.set(0, 0.1, 0); grow.position.set(0, 0.11, 0); g.add(fill, grow); g.position.set(x, groundH(x, z), z); zone({ mesh: g, life: t, update(zz) { grow.scale.setScalar(Math.max(0.01, zz.t / t)) }, end: onBoom }) }

  // ── hurting things ──
  function hurtEnemy(e, base, { magic, fx, from, crit: forceCrit, color, quiet, ally } = {}) {
    if (e.dead) return 0
    const buff = buffSum('dmg'), critChance = buffSum('crit') > 0 ? 1 : stats.crit
    const crit = forceCrit || Math.random() < critChance
    let amount = base * (ally ? stats.pet : magic ? stats.spell : stats.phys) * (1 + buff) * (crit ? 1.8 : 1) * R(0.9, 1.1)
    amount = Math.max(1, Math.round(amount))
    e.hp -= amount; e.hitT = 0.12; e.aggro = true; if (e.st.sleep > 0) e.st.sleep = 0
    floatText((crit ? 'CRIT ' : '') + amount, e.x, e.y + e.bar.h + 0.3, e.z, crit ? '#ff9a2a' : color || '#ffe14a', crit ? 0.95 : 0.7)
    if (!quiet) sfx.hit(crit)
    if (fx) applyFx(e, fx, from)
    if (e.hp <= 0) killEnemy(e)
    return amount
  }
  function applyFx(e, fx, from) {
    const b = e.boss ? 0.3 : 1
    if (fx.stun) e.st.stun = fx.stun * b; if (fx.slow) e.st.slow = fx.slow; if (fx.burn) e.st.burn = fx.burn; if (fx.poison) e.st.poison = fx.poison
    if (fx.root) e.st.root = fx.root * b; if (fx.sleep && !e.boss) e.st.sleep = fx.sleep; if (fx.fear && !e.boss) e.st.fear = fx.fear
    if (fx.knock && from) { const dx = e.x - from.x, dz = e.z - from.z, l = Math.hypot(dx, dz) || 1, k = fx.knock * b; e.kx += dx / l * k; e.kz += dz / l * k }
  }
  function killEnemy(e) {
    if (e.def.target) { e.dead = true; e.deadT = 0.3; scene.remove(e.bar.holder); burst(e.x, e.y + 1.9, e.z, 0xffd23a, 30, 6, 0.6); sfx.coin(); tourHit(e); return }
    if (e.duel) { e.dead = true; e.deadT = 0.4; scene.remove(e.bar.holder); burst(e.x, e.y + 1, e.z, 0xffd23a, 40, 6, 0.8); floatText('I yield! I YIELD!', e.x, e.y + 3, e.z, '#fff', 0.6); endTourney(true); return }
    e.dead = true; e.deadT = 0.4; G.kills++
    burst(e.x, e.y + 1, e.z, e.def.color, e.boss ? 120 : 24, e.boss ? 12 : 6, 0.8)
    sfx.die(); if (e.boss) sfx.boom()
    scene.remove(e.bar.holder)
    gainXp(e.xp)
    const [g0, g1] = e.def.gold; const gold = Math.round(R(g0, g1) * (1 + e.lvl * 0.1)); G.gold += gold; floatText(`+${gold} 🪙`, e.x, e.y + 2.6, e.z, '#ffd23a', 0.55)
    // loot!
    const chance = e.boss ? 1 : e.def.elite ? 0.7 : 0.14
    if (Math.random() < chance) dropLoot(e.x, e.z, genItem(pick(['weapon', 'armor', 'helm', 'ring']), Math.max(1, e.lvl), e.boss ? (Math.random() < 0.5 ? 'epic' : 'rare') : rollRarity(e.lvl, e.def.elite ? 0.1 : 0), G.cls, G.race))
    if (Math.random() < (e.boss ? 1 : 0.08)) G.potions.hp++
    // crafting materials
    const md = MAT_DROPS[e.kind]; if (md && Math.random() < md[1]) addMat(md[0], 1, e)
    if (e.def.elite && Math.random() < 0.25) addMat('gem', 1, e)
    if (e.boss) { addMat('iron', 4, e); addMat('gem', 2, e) }
    if (e.dun && e.boss) dungeonCleared(e)
    if (e.kind === 'banditlord') claimCastle('ravenhold')
    if (e.kind === 'morgrath' && !G.flags.legend) { G.flags.legend = true; if (!G.quests.done.includes('story5') && !G.quests.active.story5) { G.mounts.dragon ||= {}; onEvent({ type: 'story', text: QUESTS.story5.after }) } onEvent({ type: 'legend' }); for (const o of enemies) if (o.dun && !o.dead && o !== e) { o.dead = true; o.deadT = 0.3; scene.remove(o.bar.holder) } }
    // quests
    questKill(e.kind)
    const drop = e.def.drop, qd = drop && Object.entries(G.quests.active).find(([id, q]) => { const s = questDef(id)?.steps[q.step]; return s?.type === 'collect' && s.item === drop })
    if (qd && Math.random() < 0.6) { qd[1].count++; const s = questDef(qd[0]).steps[qd[1].step]; floatText(`${s.label}: ${Math.min(qd[1].count, s.n)}/${s.n}`, e.x, e.y + 3.2, e.z, '#9ae0ff', 0.5); if (qd[1].count >= s.n) stepDone(qd[0]) }
    if (e.kind === 'troll') { G.flags.troll = 'beaten'; questTroll(); onEvent({ type: 'toast', text: '🧌 Grumbold: "OW! Okay, okay! You can cross!" (He sulks off.)' }) }
    bump()
  }
  function dropLoot(x, z, item) {
    const col = { common: 0xffffff, uncommon: 0x5ae05a, rare: 0x4a9aff, epic: 0xc05aff, legendary: 0xffa01a }[item.rarity]
    const g = new THREE.Group(); const bag = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshToonMaterial({ color: 0x8a5a2a })); bag.scale.y = 0.85; bag.position.y = 0.3; g.add(bag)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 6, 10, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 3; g.add(beam)
    g.add(glowSprite(col, 2)); g.position.set(x, groundH(x, z), z); scene.add(g)
    loot.push({ x, z, item, g, t: 0 })
  }
  function hurtPlayer(dmg, from) {
    if (S.dead || P.inv > 0 || P.dashT > 0 || buffSum('invuln') > 0) return
    dmg = dmg * (1 - stats.dr) * (1 - buffSum('dr'))
    if ((S.tour?.event === 'duel' || S.tour?.event === 'arena') && P.hp - dmg <= 0) { P.hp = 1; sfx.hurt(); endTourney(false); return } // in a duel you just lose the round
    P.hp -= dmg; P.inv = 0.35; S.hurtT = 0.3; sfx.hurt()
    floatText('-' + Math.round(dmg), P.x, P.y + 2.6, P.z, '#ff5a5a', 0.6)
    if (from) { const dx = P.x - from.x, dz = P.z - from.z, l = Math.hypot(dx, dz) || 1; P.vx += dx / l * 4; P.vz += dz / l * 4 }
    if (P.hp <= 0) die()
  }
  function die() {
    // skeletons put themselves back together (sometimes)
    if (G.race === 'skeleton' && Date.now() > (G.reassembleAt || 0)) { G.reassembleAt = Date.now() + 180000; P.hp = stats.maxHp * 0.5; burst(P.x, P.y + 1, P.z, 0xf0ecd8, 60, 6, 1); floatText('*rattle rattle* REASSEMBLED!', P.x, P.y + 3, P.z, '#f0ecd8', 0.6); P.inv = 2; return }
    S.dead = true; S.deadT = 3; P.hp = 0; sfx.boom()
    if (G.race === 'truedragon') { // CHAOS EXPLOSION
      const col = breath.color, r = 10
      for (let i = 0; i < 6; i++) setTimeout(() => burst(P.x + R(-3, 3), P.y + R(0.5, 3), P.z + R(-3, 3), col, 80, 16, 1.4, 2), i * 90)
      const ring = disc(P.x, P.z, r, col, 0.6); zone({ mesh: ring, life: 0.8, update(z) { ring.material.opacity = 0.6 * (1 - z.t / 0.8); ring.scale.setScalar(0.3 + z.t / 0.8 * 0.8) } })
      for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.z - P.z) < r + e.r) hurtEnemy(e, stats.atk * 8, { magic: true, fx: breath.fx, from: P, color: '#ff9a2a' })
      S.shake = 1.5; onEvent({ type: 'toast', text: `💥 CHAOS EXPLOSION! You burst into a blast of ${breath.name.toLowerCase()}!` })
    }
    const lost = Math.floor(G.gold * 0.1); G.gold -= lost
    onEvent({ type: 'death', lost })
    if (G.flags.troll == null && trollNpc && !npcs.troll) { /* troll fight resets */ }
    for (const e of enemies) if (e.kind === 'troll' && !e.dead) { e.dead = true; scene.remove(e.model); scene.remove(e.bar.holder); placeTroll() }
  }
  function respawn() { if (S.dun) leaveDungeon(false); if (S.tour) endTourney(false, true); S.dead = false; const home = G.home && castleOwned(G.home) ? stewardSpot(G.home) : { x: 0, z: 6 }; P.x = home.x; P.z = home.z; P.y = groundH(P.x, P.z); P.hp = stats.maxHp; P.mana = stats.maxMana; P.inv = 2; P.riding = false; for (const e of enemies) e.aggro = false }

  // ── leveling ──
  function gainXp(n) {
    if (G.level >= MAX_LEVEL) return
    if (S.ev?.kind === 'festival') n = Math.round(n * 1.25) // festival bonus!
    G.xp += n; floatText(`+${n} XP`, P.x, P.y + 3, P.z, '#9ae0ff', 0.5)
    while (G.level < MAX_LEVEL && G.xp >= xpFor(G.level)) { G.xp -= xpFor(G.level); G.level++; G.statPts += 3; G.skillPts += 1; bump(); P.hp = stats.maxHp; P.mana = stats.maxMana; sfx.level(); burst(P.x, P.y + 1, P.z, 0xffd23a, 80, 7, 1.2); onEvent({ type: 'level', level: G.level }); questLevel() }
  }

  // ── quests ──
  function questDef(id) { return QUESTS[id] || G.board.find(b => b.id === id) || G.boardActive?.[id] }
  function stepDone(id) {
    const q = G.quests.active[id], def = questDef(id); if (!q || q.ready) return
    q.step++; q.count = 0; sfx.quest()
    if (q.step >= def.steps.length) { q.ready = true; if (def.autoTurnIn) turnIn(id); else onEvent({ type: 'quest', text: `✅ ${def.name}: done! Go back to ${def.giver === 'board' ? 'the Quest Board' : NPCS[def.giver].name}.` }) }
    else onEvent({ type: 'quest', text: `📜 ${def.name}: ${def.steps[q.step].label}` })
    if (id === 'goat' && q.step === 1) placeGoat()
    bump()
  }
  function questKill(kind) { for (const [id, q] of Object.entries(G.quests.active)) { const s = questDef(id)?.steps[q.step]; if (s?.type === 'kill' && (s.target === kind || (s.target === 'bandit' && kind === 'banditarcher'))) { q.count++; if (q.count >= s.n) stepDone(id); else onEvent({ type: 'progress', text: `${s.label}: ${q.count}/${s.n}` }) } } }
  function questLevel() { for (const [id, q] of Object.entries(G.quests.active)) { const s = questDef(id)?.steps[q.step]; if (s?.type === 'level' && G.level >= s.n) stepDone(id) } }
  function questTroll() { for (const [id, q] of Object.entries(G.quests.active)) if (questDef(id)?.steps[q.step]?.type === 'troll') stepDone(id); if (trollNpc) { scene.remove(trollNpc.model); scene.remove(trollNpc.mark); trollNpc = null; delete npcs.troll } }
  function questHelped() { for (const [id, q] of Object.entries(G.quests.active)) { const s = questDef(id)?.steps[q.step]; if (s?.type === 'helped') { q.count = G.helped; if (G.helped >= s.n) stepDone(id) } } }
  function turnIn(id) {
    const q = G.quests.active[id], def = questDef(id); if (!q?.ready) return
    delete G.quests.active[id]; if (!def.board) G.quests.done.push(id); else G.board = G.board.filter(b => b.id !== id)
    const rw = def.reward; gainXp(rw.xp); G.gold += rw.gold || 0; if (rw.potions) G.potions.hp += rw.potions
    let item = null; if (rw.item) { item = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, rw.item, G.cls, G.race); addItem(item) }
    if (!def.story && !def.board) { G.helped++; questHelped() }
    sfx.epic(); onEvent({ type: 'questDone', name: def.name, xp: rw.xp, gold: rw.gold, item })
    // the story moves on
    if (id === 'goblins' && !G.quests.done.includes('story2') && !G.quests.active.story2) { G.quests.active.story2 = { step: 0, count: 0 }; questLevel(); onEvent({ type: 'quest', text: '👑 A royal messenger has arrived! Talk to the Mayor.' }) }
    if (id === 'goat' && goat) { scene.remove(goat.model); goat = null }
    const next = { story2: 'story3', story3: 'story4', griffinq: 'story5' }[id]
    if (next && !G.quests.done.includes(next) && !G.quests.active[next]) { G.quests.active[next] = { step: 0, count: 0 }; onEvent({ type: 'quest', text: `👑 New story quest: ${QUESTS[next].name}!` }) }
    if (rw.mount) { G.mounts[rw.mount] ||= {}; setMount(rw.mount); onEvent({ type: 'mount', kind: rw.mount }) }
    if (def.after) onEvent({ type: 'story', text: def.after })
    bump(); saveNow()
  }
  function addItem(it) { if (G.inv.length >= 30) { G.gold += it.value; onEvent({ type: 'toast', text: `Your bag is full! Sold ${it.name} for ${it.value} gold.` }); return } G.inv.push(it) }
  function talkTo(id) {
    for (const [qid, q] of Object.entries(G.quests.active)) { const s = questDef(qid)?.steps[q.step]; if (s?.type === 'talk' && s.npc === id) stepDone(qid) }
    onEvent({ type: 'talk', npc: id })
  }
  const questAvail = (id) => { const q = QUESTS[id]; return !q.story && !G.quests.done.includes(id) && !G.quests.active[id] && (!q.needs || G.quests.done.includes(q.needs)) && G.level >= (q.minLevel || 1) && !(id === 'trollq' && G.flags.troll) }
  function npcMark(id) {
    const ready = Object.entries(G.quests.active).some(([qid, q]) => q.ready && questDef(qid)?.giver === id)
    if (ready) return '❓'
    if (Object.keys(QUESTS).some(q => QUESTS[q].giver === id && questAvail(q))) return '❗'
    if (Object.entries(G.quests.active).some(([qid, q]) => { const s = questDef(qid)?.steps[q.step]; return s?.type === 'talk' && s.npc === id })) return '💬'
    if (id === 'board') return '📜'
    if (id === 'troll' && !G.flags.troll) return G.quests.active.trollq ? '❗' : '😠'
    return null
  }
  function questTarget(id, q) {
    const def = questDef(id); if (!def) return null
    if (q.ready) return def.giver === 'board' ? [NPCS.board.x, NPCS.board.z] : [NPCS[def.giver].x, NPCS[def.giver].z]
    const s = def.steps[q.step]; if (!s) return null
    const zoneFor = (k) => { for (const Z of Object.values(ZONES)) { if (Z.boss?.[0] === k) return [Z.boss[2], Z.boss[3]]; if ((Z.spawns || []).some(sp => sp[0] === k)) return [Z.x, Z.z] } return null }
    const dunBoss = Object.values(DUNGEONS).find(D => D.boss === s.target)
    if (s.type === 'kill' && dunBoss) return S.dun ? [S.dun.L.bossSpot.x, S.dun.L.bossSpot.z] : [dunBoss.door.x, dunBoss.door.z]
    if (s.type === 'mat') return [ZONES.hills.x - 10, ZONES.hills.z + 10]
    if (s.type === 'medal') return [TF.c.x, TF.c.z]
    if (s.type === 'kill') return zoneFor(s.target)
    if (s.type === 'collect') return zoneFor(s.item === 'gear' ? 'bandit' : s.item === 'silk' ? 'spider' : 'wolf')
    if (s.type === 'gather') return [ZONES.woods.x, ZONES.woods.z]
    if (s.type === 'talk') return [NPCS[s.npc].x, NPCS[s.npc].z]
    if (s.type === 'find') return [GOAT_SPOT.x, GOAT_SPOT.z]
    if (s.type === 'escort') return [NPCS.gruffle.x, NPCS.gruffle.z]
    if (s.type === 'troll') return [BRIDGE.x, BRIDGE.z]
    if (s.type === 'dig') return [XSPOT.x, XSPOT.z]
    return null
  }

  // ══ PART 2 ══════════════════════════════════════════════════════════
  // ── crafting materials ──
  function addMat(k, n, at) {
    G.mats[k] = (G.mats[k] || 0) + n
    const o = at || P; floatText(`+${n} ${MATS[k].emoji} ${MATS[k].name}`, o.x, (o.y || P.y) + 3.4, o.z, '#ffd8a0', 0.45)
    for (const [id, q] of Object.entries(G.quests.active)) { const st = questDef(id)?.steps[q.step]; if (st?.type === 'mat' && st.mat === k) { q.count += n; if (q.count >= st.n) stepDone(id); else onEvent({ type: 'progress', text: `${st.label}: ${q.count}/${st.n}` }) } }
  }
  const hasMats = (need) => UNLOCK_ALL || Object.entries(need).every(([k, n]) => k === 'trophy' ? !n || trophyHave() : (G.mats[k] || 0) >= n)
  const trophyHave = () => Object.keys(MATS).find(k => MATS[k].trophy && (G.mats[k] || 0) > 0)
  function payMats(need) { if (UNLOCK_ALL) return; for (const [k, n] of Object.entries(need)) { if (k === 'trophy') { if (n) { const t = trophyHave(); G.mats[t]-- } } else G.mats[k] = (G.mats[k] || 0) - n } }

  // ── dungeons ──
  const dunMeshes = {}
  function setDungeonLook(L) {
    if (L) { scene.background = new THREE.Color(0x0e0c14); scene.fog.color.setHex(0x0e0c14); scene.fog.near = 18; scene.fog.far = 80; hemi.intensity = 1.0; sun.intensity = 0.7; torch.intensity = 2.6 }
    else { scene.background = new THREE.Color(0x9ad0f0); scene.fog.color.setHex(0xb8dcf0); scene.fog.near = 60; scene.fog.far = 190; hemi.intensity = 1.15; sun.intensity = 1.3; torch.intensity = 0 }
  }
  function enterDungeon(id) {
    const D = DUNGEONS[id]
    if (G.level < D.minLevel && !UNLOCK_ALL) { onEvent({ type: 'toast', text: `${D.emoji} ${D.name} is too dangerous! Come back at level ${D.minLevel}.` }); return }
    const L = dungeonLayout(id)
    if (P.riding) { P.riding = false; if (horse) { horse.x = P.x + 2; horse.z = P.z; horse.yy = onSky(P.x, P.z, P.y) ? SKY_ISLE.y : null } }
    if (!dunMeshes[id]) dunMeshes[id] = buildDungeon(L)
    const dm = dunMeshes[id]; scene.add(dm.group)
    dm.chestMeshes.forEach(c => { c.lid.rotation.x = 0; c.shine.visible = true })
    S.dun = { id, L, D, dm, opened: new Set(), cleared: false, bossChest: null, portal: null }
    for (const e of enemies) if (!e.dead && e.aggro) e.aggro = false
    const lvl = Math.max(D.lvl[0], Math.min(D.lvl[1], G.level))
    L.rooms.forEach((rm, i) => {
      if (i === 0 || rm.boss) return
      const n = 2 + Math.min(3, i) + (G.level > D.lvl[1] ? 1 : 0)
      for (let k = 0; k < n; k++) { const a = R(0, 6.28), d = R(0, rm.r * 0.55), e = spawnEnemy(pick(D.monsters), lvl + (i >= 3 ? 1 : 0), rm.x + Math.cos(a) * d, rm.z + Math.sin(a) * d); e.dun = id }
    })
    const b = spawnEnemy(D.boss, D.lvl[1] + 1, L.bossSpot.x, L.bossSpot.z); b.dun = id
    P.x = L.entry.x; P.z = L.entry.z; P.y = 0; P.vx = P.vz = P.vy = 0; S.yaw = Math.PI / 2; S.pitch = Math.max(S.pitch, 0.85)
    camPos.set(P.x + 6, 8, P.z)
    setDungeonLook(L); sfx.roar()
    onEvent({ type: 'zone', name: D.name }); onEvent({ type: 'toast', text: `${D.emoji} ${D.name}: find the boss in the deepest room! Watch out for spike traps. (The glowing ring is the way out.)` })
  }
  function leaveDungeon(toDoor = true) {
    const dn = S.dun; if (!dn) return
    for (const e of enemies) if (e.dun === dn.id && !e.dead) { e.dead = true; e.deadT = 0; scene.remove(e.model); scene.remove(e.bar.holder) }
    scene.remove(dn.dm.group); if (dn.bossChest) scene.remove(dn.bossChest.g); if (dn.portal) scene.remove(dn.portal)
    for (let i = loot.length - 1; i >= 0; i--) if (inDungeonArea(loot[i].x)) { scene.remove(loot[i].g); addItem(loot[i].item); loot.splice(i, 1) } // leftover dungeon loot goes into your bag
    S.dun = null; setDungeonLook(null)
    if (toDoor) { const d = dn.D.door, l = Math.hypot(d.x, d.z) || 1; if (dn.D.sky) { P.x = d.x; P.z = d.z - 4; P.y = SKY_ISLE.y } else { P.x = d.x - d.x / l * 4; P.z = d.z - d.z / l * 4; P.y = groundH(P.x, P.z) } S.yaw = Math.atan2(d.x, d.z) }
  }
  function dungeonCleared(e) {
    const dn = S.dun; if (!dn) return
    dn.cleared = true; const first = !G.cleared[dn.id]; G.cleared[dn.id] = (G.cleared[dn.id] || 0) + 1
    const sp = dn.L.bossSpot
    dn.bossChest = makeChest(sp.x, sp.z, scene, true)
    const portal = new THREE.Group(); portal.add(new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.2, 8, 24), new THREE.MeshBasicMaterial({ color: 0x9ae0ff }))); portal.add(new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), new THREE.MeshBasicMaterial({ color: 0x4a8ad8, transparent: true, opacity: 0.6, side: THREE.DoubleSide }))); portal.children.forEach(c => { c.position.y = 1.6 }); portal.position.set(sp.x + 5, 0, sp.z); scene.add(portal); dn.portal = portal
    sfx.epic(); onEvent({ type: 'dungeonDone', name: dn.D.name, first, id: dn.id })
    void e
  }
  function openChest(c, big) {
    const dn = S.dun; if (!dn) return
    const lvl = Math.max(G.level, dn.D.lvl[1])
    const it = genItem(pick(['weapon', 'armor', 'helm', 'ring']), lvl, big ? (Math.random() < 0.35 ? 'legendary' : 'epic') : rollRarity(lvl, 0.15), G.cls, G.race)
    addItem(it); onEvent({ type: 'loot', item: it })
    const gold = Math.round((big ? 60 : 15) + lvl * (big ? 6 : 3)); G.gold += gold
    addMat('iron', big ? 4 : 2, c); if (big || Math.random() < 0.5) addMat('gem', big ? 3 : 1, c)
    if (big) addMat(dn.D.trophy, 1, c)
    floatText(`+${gold} 🪙`, c.x, 2.5, c.z, '#ffd23a', 0.6); burst(c.x, 1, c.z, 0xffd23a, 60, 6, 1); sfx.epic(); bump()
  }
  function stepDungeon(dt) {
    const dn = S.dun; if (!dn) return
    torch.position.set(P.x, P.y + 3, P.z)
    dn.dm.swirl.rotation.z += dt * 2; if (dn.portal) dn.portal.children[1].rotation.z += dt * 2
    // spike traps: they flash red… then SPIKES
    dn.L.traps.forEach((t, i) => {
      const m = dn.dm.trapMeshes[i], ph = (S.t + t.phase) % 3
      m.glow.material.opacity = ph > 1.8 && ph < 2.6 ? 0.25 + Math.sin(S.t * 25) * 0.2 : 0
      const up = ph >= 2.6
      m.spikes.position.y += ((up ? 0 : -1) - m.spikes.position.y) * Math.min(1, dt * 20)
      if (up && !t.hitNow && Math.abs(P.x - t.x) < 3 && Math.abs(P.z - t.z) < 3 && P.y < 0.6) { t.hitNow = true; hurtPlayer(stats.maxHp * 0.14 + 4, { x: t.x, z: t.z }); floatText('SPIKES!', P.x, P.y + 3, P.z, '#ff6a4a', 0.6) }
      if (!up) t.hitNow = false
    })
    dn.dm.chestMeshes.forEach((c, i) => { const o = dn.opened.has(dn.L.chests[i].id); c.lid.rotation.x += ((o ? -1.9 : 0) - c.lid.rotation.x) * Math.min(1, dt * 8); c.shine.visible = !o; c.shine.rotation.y += dt * 2 })
    if (dn.bossChest) { const o = dn.opened.has('boss'); dn.bossChest.lid.rotation.x += ((o ? -1.9 : 0) - dn.bossChest.lid.rotation.x) * Math.min(1, dt * 8); dn.bossChest.shine.visible = !o; dn.bossChest.shine.rotation.y += dt * 2 }
  }

  // ── the tournament ──
  const CHAMPS = ['Sir Clanksalot', 'Dame Pokesworth', 'Sir Wobbleknees', 'Lady Ironbottom', 'Sir Prancealot', 'The Mysterious Purple Knight']
  function tourClear() {
    const T = S.tour; if (!T) return
    for (const e of enemies) if ((e.tour || e.duel || e.arena) && !e.dead) { e.dead = true; e.deadT = 0; scene.remove(e.model); scene.remove(e.bar.holder) }
    if (T.foe) scene.remove(T.foe); if (T.myHorse) scene.remove(T.myHorse); if (T.lance) T.lance.parent?.remove(T.lance)
    world.decoTargets.forEach(t => { t.visible = true })
  }
  function startTourney(event, round) {
    if (S.dead || S.dun) return false
    if (round > (G.tourney[event] || 0) && !UNLOCK_ALL) { onEvent({ type: 'toast', text: 'Win the round before it first!' }); return false }
    if (P.riding) { P.riding = false; if (horse) { horse.x = P.x + 2; horse.z = P.z } }
    if (event === 'arena') { if (S.ev?.kind !== 'arena' && !UNLOCK_ALL) return false; S.tour = { event, round: 0, rd: {}, t: 0, score: 0, over: false, wave: 0, gap: 2 }; P.hp = stats.maxHp; P.mana = stats.maxMana; P.x = TF.c.x; P.z = TF.c.z + 6; sfx.roar(); onEvent({ type: 'tourStart', event, round: 0 }); return true }
    const def = TOURNEY[event], rd = def.rounds[round]
    S.tour = { event, round, rd, t: 0, score: 0, over: false }
    P.hp = stats.maxHp; P.mana = stats.maxMana; P.vx = P.vz = 0
    if (event === 'archery') {
      world.decoTargets.forEach(t => { t.visible = false })
      P.x = TF.archery.x; P.z = TF.archery.z; P.face = Math.PI; S.yaw = 0; S.pitch = 0.3
      S.tour.time = rd.time; for (let k = 0; k < 3; k++) spawnTarget()
    } else if (event === 'duel') {
      const Rg = TF.ring; P.x = Rg.x - 3.5; P.z = Rg.z; P.face = Math.PI / 2; S.yaw = -Math.PI / 2; S.pitch = 0.45
      const color = [0x8a5a2a, 0xa8b0c0, 0xffd23a][round]
      const e = spawnEnemy('champion', Math.max(1, G.level + rd.lvl), Rg.x + 3.5, Rg.z, null, { name: pick(CHAMPS), color, model: 'champion' })
      e.hp = e.max = Math.round(e.max * rd.hp); e.dmg *= 0.8 + round * 0.15; e.duel = true; e.aggro = true; e.cd = 1.5
    } else if (event === 'joust') {
      const L0 = TF.lane
      Object.assign(S.tour, { pass: 0, you: 0, them: 0, dir: 1, aim: 0, strike: 0, met: false, phase: R(0, 6) })
      S.tour.myHorse = makeMount('horse', G.mounts.horse?.color ?? 0x8a5a2a); scene.add(S.tour.myHorse)
      S.tour.foe = makeJouster([0xd83a3a, 0x3a3a3a, 0xa83ad8][round]); scene.add(S.tour.foe)
      S.tour.lance = makeLance(CLASSES[G.cls].trim); hero.add(S.tour.lance); S.tour.lance.position.set(0.45, 1.2, 0.3); S.tour.lance.rotation.x = Math.PI / 2
      P.x = L0.x0; P.z = L0.z - L0.off; S.pitch = 0.32
    }
    sfx.music(); onEvent({ type: 'tourStart', event, round })
    return true
  }
  function spawnTarget() {
    const T = S.tour; if (!T || T.over) return
    const B = TF.targets, x = R(B.x0, B.x1), z = R(B.z0, B.z1)
    const e = spawnEnemy('target', 1, x, z); e.tour = true; e.sx0 = x; e.sw = R(0, 6); e.face = Math.atan2(TF.archery.x - x, TF.archery.z - z)
  }
  function tourHit() { const T = S.tour; if (!T || T.over) return; T.score++; floatText(`🎯 ${T.score}`, P.x, P.y + 3, P.z, '#ffd23a', 0.8); setTimeout(spawnTarget, 300) }
  function endTourney(win, quiet = false) {
    const T = S.tour; if (!T || T.over) return
    T.over = true; tourClear(); S.tour = null; P.riding = false
    P.x = TF.c.x; P.z = TF.c.z + 10; P.hp = stats.maxHp; S.yaw = 0
    if (quiet) return
    let first = false, prize = null
    if (T.event === 'arena') {
      if (win) { const gold = 120 + G.level * 15; G.gold += gold; const it = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, Math.random() < 0.4 ? 'legendary' : 'epic', G.cls, G.race); addItem(it); gainXp(300 + G.level * 30); prize = { gold, item: it }; sfx.epic(); G.flags.arenaWins = (G.flags.arenaWins || 0) + 1; if (S.ev?.kind === 'arena') endEvent(true) } else sfx.hurt()
      onEvent({ type: 'tourEnd', win, event: 'arena', round: 0, first: false, prize, score: T.wave }); bump(); saveNow(); return
    }
    if (win) {
      const have = G.tourney[T.event] || 0
      if (T.round >= have) { G.tourney[T.event] = T.round + 1; first = true; const pz = TOURNEY_PRIZE[T.round]; G.gold += pz.gold; const it = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, pz.item, G.cls, G.race); addItem(it); prize = { gold: pz.gold, item: it } }
      else { const g2 = Math.round(TOURNEY_PRIZE[T.round].gold / 3); G.gold += g2; prize = { gold: g2 } }
      gainXp(40 + T.round * 40 + G.level * 5)
      for (const [id, q] of Object.entries(G.quests.active)) if (questDef(id)?.steps[q.step]?.type === 'medal') stepDone(id)
      sfx.epic(); burst(P.x, P.y + 1, P.z, 0xffd23a, 100, 8, 1.4)
    } else sfx.hurt()
    const champ = Object.keys(TOURNEY).every(k => (G.tourney[k] || 0) >= 3)
    if (champ && !G.flags.champion) { G.flags.champion = true; onEvent({ type: 'champion' }) }
    onEvent({ type: 'tourEnd', win, event: T.event, round: T.round, first, prize, score: T.score })
    bump(); saveNow()
  }
  function stepTourney(dt) {
    const T = S.tour; if (!T) return
    T.t += dt
    if (T.event === 'arena') {
      const dx = P.x - TF.c.x, dz = P.z - TF.c.z, l = Math.hypot(dx, dz); if (l > 20) { P.x = TF.c.x + dx / l * 20; P.z = TF.c.z + dz / l * 20 }
      const left = enemies.filter(e => e.arena && !e.dead); T.left = left.length
      for (const e of left) { e.aggro = true; const ex = e.x - TF.c.x, ez = e.z - TF.c.z, el = Math.hypot(ex, ez); if (el > 20) { e.x = TF.c.x + ex / el * 20; e.z = TF.c.z + ez / el * 20 } }
      if (!left.length) { T.gap -= dt; if (T.gap <= 0) { if (T.wave >= 5) { endTourney(true); return } T.wave++; T.gap = 3; const pools = [['wolf', 'boar'], ['bandit', 'banditarcher', 'goblin'], ['skeleton', 'ghost', 'goblinshaman'], ['ogre', 'skeleton', 'spider'], ['bear', 'ogre', 'dreadknight']]; const n = 2 + T.wave; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = TF.c.x + Math.cos(a) * 14, z = TF.c.z + Math.sin(a) * 14, e = spawnEnemy(pick(pools[T.wave - 1]), Math.max(1, G.level - 1 + (T.wave >= 4 ? 1 : 0)), x, z, { x: TF.c.x, z: TF.c.z }); e.arena = true; e.aggro = true } onEvent({ type: 'toast', text: `🏟️ WAVE ${T.wave} of 5!` }); sfx.roar() } }
    } else if (T.event === 'archery') {
      T.time -= dt
      const dx = P.x - TF.archery.x, dz = P.z - TF.archery.z, l = Math.hypot(dx, dz); if (l > 3.5) { P.x = TF.archery.x + dx / l * 3.5; P.z = TF.archery.z + dz / l * 3.5 }
      for (const e of enemies) if (e.tour && !e.dead && T.rd.move) { e.x = e.sx0 + Math.sin(S.t * T.rd.move * 0.5 + e.sw) * 3 }
      if (T.time <= 0) endTourney(T.score >= T.rd.goal)
    } else if (T.event === 'duel') {
      const Rg = TF.ring, clamp = (o) => { const dx = o.x - Rg.x, dz = o.z - Rg.z, l = Math.hypot(dx, dz); if (l > Rg.r - 0.6) { o.x = Rg.x + dx / l * (Rg.r - 0.6); o.z = Rg.z + dz / l * (Rg.r - 0.6) } }
      clamp(P); for (const e of enemies) if (e.duel && !e.dead) { clamp(e); e.aggro = true }
    } else if (T.event === 'joust') {
      const L0 = TF.lane, sp = 11, d = T.dir
      P.x += d * sp * dt; P.z = L0.z - L0.off; P.y = groundH(P.x, P.z); P.face = d > 0 ? Math.PI / 2 : -Math.PI / 2; S.yaw = d > 0 ? -Math.PI / 2 : Math.PI / 2
      P.riding = true; P.vx = d * sp; P.vz = 0
      const fx = L0.x0 + L0.x1 - P.x, fz = L0.z + L0.off
      T.foe.position.set(fx, groundH(fx, fz), fz); T.foe.rotation.y = d > 0 ? -Math.PI / 2 : Math.PI / 2
      T.myHorse.position.set(P.x, P.y, P.z); T.myHorse.rotation.y = P.face
      for (const m of [T.myHorse.userData.legs, T.foe.userData.legs]) m?.forEach((Lg, i) => { Lg.rotation.x = Math.sin(S.t * 16 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1 : 0)) * 0.8 })
      // aim with A/D: line your lance up with their shield
      const want = (keys.d ? 1 : 0) - (keys.a ? 1 : 0); T.aim = Math.max(-1, Math.min(1, T.aim + want * dt * 1.6 * d))
      T.shield = Math.sin(S.t * 2.1 + T.phase) * T.rd.wobble
      T.strike = Math.max(0, T.strike - dt)
      T.lance.rotation.z = -T.aim * 0.25 * d; T.lance.rotation.x = Math.PI / 2 + (T.strike > 0 ? 0.15 : -0.35)
      T.foe.userData.rider.position.y = 1.45; const sh = T.foe.children.find(c => c.geometry?.type === 'BoxGeometry'); if (sh) sh.position.y = 2.6 + T.shield * 0.35
      if (!T.met && Math.abs(P.x - fx) < 1.6) {
        T.met = true
        const off = Math.abs(T.aim - T.shield)
        if (T.strike > 0 && off < T.rd.tol) {
          burst((P.x + fx) / 2, 2.6, (P.z + fz) / 2, 0xf0e0c0, 50, 8, 0.8); sfx.boom(); S.shake = 0.7
          if (off < T.rd.tol * 0.35) { T.you += 10; floatText('KNOCKED OFF!!!', fx, 4.5, fz, '#ffd23a', 1); T.foe.userData.rider.rotation.z = 1.4; T.foe.userData.rider.position.y = 0.5 }
          else { T.you++; floatText('HIT! +1', fx, 4, fz, '#ffd23a', 0.9) }
        } else floatText(T.strike > 0 ? 'Missed the shield!' : 'Too slow! (press SPACE)', P.x, 4, P.z, '#ff9a9a', 0.6)
        if (Math.random() < T.rd.foe) { T.them++; burst(P.x, 2.4, P.z, 0xffffff, 30, 6, 0.6); sfx.hurt(); S.shake = 0.5; floatText('OOF! They hit you', P.x, 3.4, P.z, '#ff6a6a', 0.6) }
      }
      if ((d > 0 && P.x >= L0.x1) || (d < 0 && P.x <= L0.x0)) {
        T.pass++
        if (T.you >= 10 || (T.pass >= 3 && T.you !== T.them) || T.pass >= 5) { endTourney(T.you > T.them); return }
        T.dir = -d; T.met = false; T.phase = R(0, 6); T.foe.userData.rider.rotation.z = 0
      }
    }
  }

  // ── the blacksmith ──
  function forge(slot, rid) {
    const rc = FORGE.find(f => f.id === rid); if (!rc) return null
    if (!hasMats(rc.need) || (G.gold < rc.gold && !UNLOCK_ALL)) return null
    payMats(rc.need); if (!UNLOCK_ALL) G.gold -= rc.gold
    const it = genItem(slot, G.level, rc.rarity, G.cls, G.race)
    if (rid === 'legend') { it.name = `Dragonforged ${it.base}`; for (const k of ['str', 'vit']) it.bonus[k] = (it.bonus[k] || 0) + 2 + Math.floor(G.level / 4); it.value *= 2 }
    addItem(it); sfx.epic(); burst(P.x, P.y + 1.5, P.z, 0xff8a2a, 50, 5, 0.8); bump(); saveNow(); return it
  }
  function upgrade(slot) {
    const it = G.eq[slot]; if (!it) return false
    const n = it.up || 0; if (n >= MAX_UPGRADE) return false
    const c = upgradeCost(n), need = { iron: c.iron, gem: c.gem }
    if (!hasMats(need) || (G.gold < c.gold && !UNLOCK_ALL)) return false
    payMats(need); if (!UNLOCK_ALL) G.gold -= c.gold
    if (it.dmg) { it.base0 ??= it.dmg; it.dmg = Math.round(it.base0 * (1 + 0.12 * (n + 1))) } else { it.base0 ??= it.armor; it.armor = Math.round(it.base0 * (1 + 0.15 * (n + 1))) }
    it.up = n + 1; it.value = Math.round(it.value * 1.15)
    sfx.coin(); sfx.boom(); bump(); saveNow(); return true
  }
  function salvage(i) {
    const it = G.inv[i]; if (!it) return null
    const got = salvageOf(it); G.inv.splice(i, 1)
    for (const [k, n] of Object.entries(got)) addMat(k, n)
    sfx.dig(); bump(); return got
  }

  // ── mounts ──
  function buyMount(kind, color) {
    const M0 = MOUNTS[kind]; if (G.mounts[kind]) { setMount(kind); return true }
    if ((G.gold < M0.price || G.level < M0.level) && !UNLOCK_ALL) return false
    if (!UNLOCK_ALL) G.gold -= M0.price
    G.mounts[kind] = { color }; if (kind === 'horse') G.horse = { color }
    setMount(kind); sfx.neigh(); bump(); saveNow(); return true
  }
  function setMount(kind) {
    if (!G.mounts[kind]) return
    const wasRiding = P.riding; P.riding = false
    G.mount = kind; ensureHorse(); if (horse) { horse.x = P.x + 2; horse.z = P.z }
    if (wasRiding) P.riding = true
  }

  // ══ PART 3 ══════════════════════════════════════════════════════════
  // ── castles ──
  const castleMeshes = {}, stewards = {}
  function castleOwned(id) { return !!G.castles[id]?.owned }
  function castleStage(id) { return id === 'sunspire' ? (G.castles.sunspire?.stage || 0) : 3 }
  function rebuildCastle(id) {
    if (castleMeshes[id]) scene.remove(castleMeshes[id])
    const color = castleOwned(id) ? G.banner : id === 'ravenhold' ? 0x1a1a1a : id === 'highcrest' ? 0x3a5ad0 : 0xc8a060
    castleMeshes[id] = makeCastle(id, castleStage(id), color, groundH); scene.add(castleMeshes[id])
    world.boxes = world.boxes.filter(b => b.castle !== id).concat(castleBoxes(id, castleStage(id)).map(b => ({ ...b, castle: id })))
    // the steward who looks after your castle
    if (stewards[id]) { scene.remove(stewards[id]); delete stewards[id] }
    if (castleOwned(id)) { const sp = stewardSpot(id), m = makeNpc({ race: 'human', skin: 0xd8a07a, robe: G.banner, hat: 'feather' }); m.position.set(sp.x, groundH(sp.x, sp.z), sp.z); m.rotation.y = Math.atan2(-CASTLES[id].x, -CASTLES[id].z); scene.add(m); stewards[id] = m; const mk = emojiSprite('👑', 0.9); mk.position.y = 2.9; m.add(mk) }
  }
  for (const id of Object.keys(CASTLES)) rebuildCastle(id)
  function claimCastle(id) {
    if (castleOwned(id)) return
    G.castles[id] = { ...(G.castles[id] || {}), owned: true, tax: 0 }
    if (id === 'sunspire') G.castles.sunspire.stage = 3
    rebuildCastle(id); bump(); sfx.epic()
    onEvent({ type: 'castleWon', id, name: CASTLES[id].name })
    if (Object.keys(CASTLES).every(castleOwned) && !G.flags.ruler) { G.flags.ruler = true; rebuildHero(); burst(P.x, P.y + 2, P.z, 0xffd23a, 150, 9, 1.6); onEvent({ type: 'ruler' }) }
    saveNow()
  }
  function buildCastleStage() {
    const st = castleStage('sunspire'); if (st >= 3) return false
    const need = CASTLE_STAGES[st]
    if (!hasMats(need.need) || (G.gold < need.gold && !UNLOCK_ALL)) return false
    payMats(need.need); if (!UNLOCK_ALL) G.gold -= need.gold
    G.castles.sunspire = { ...(G.castles.sunspire || {}), stage: st + 1 }
    burst(CASTLES.sunspire.x, groundH(CASTLES.sunspire.x, CASTLES.sunspire.z) + 4, CASTLES.sunspire.z, 0xd8c890, 120, 10, 1.4); sfx.boom(); sfx.quest()
    if (st + 1 >= 3) { claimCastle('sunspire'); return true }
    rebuildCastle('sunspire'); bump(); saveNow(); return true
  }
  function collectTax(id) { const c = G.castles[id]; if (!c?.owned) return 0; const n = Math.floor(c.tax || 0); c.tax = 0; G.gold += n; if (n) { sfx.coin(); floatText(`+${n} 🪙 taxes`, P.x, P.y + 3, P.z, '#ffd23a', 0.7) } bump(); return n }
  function setBanner(color) { G.banner = color; for (const id of Object.keys(CASTLES)) if (castleOwned(id)) rebuildCastle(id); saveNow() }
  function feast() { if (G.gold < 100 && !UNLOCK_ALL) return false; if (!UNLOCK_ALL) G.gold -= 100; addBuff('Royal Feast', '🍗', { dmg: 0.25, regen: 0.01 }, 180); healPlayer(stats.maxHp); sfx.music(); bump(); return true }
  function setHome(id) { G.home = castleOwned(id) ? id : null; saveNow() }

  // ── world events (they come and go) ──
  S.evNext = 70
  const evOrder = ['merchant', 'invasion', 'festival', 'arena']
  function startEvent(kind) {
    if (S.ev) endEvent(true)
    const E = EVENTS[kind]; S.ev = { kind, t: E.dur, max: E.dur }
    if (kind === 'invasion') { S.ev.wave = 0; S.ev.waves = 3; S.ev.gap = 1 }
    if (kind === 'merchant' || kind === 'festival') {
      const at = kind === 'merchant' ? { x: 11, z: 3 } : { x: 5, z: -4 }
      const m = kind === 'merchant' ? makeNpc({ race: 'human', skin: 0x9a6a4a, robe: 0x6a2a9a, hat: 'wide', beard: 0x3a3a3a }) : makeNpc({ race: 'halfling', skin: 0xf2c8a0, robe: 0xe8803a, hat: 'feather' })
      m.position.set(at.x, groundH(at.x, at.z), at.z); scene.add(m)
      const deco = new THREE.Group(); scene.add(deco)
      if (kind === 'merchant') { const wg = new THREE.Group(); wg.position.set(at.x + 2.5, groundH(at.x, at.z), at.z - 1); wg.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 1.6), new THREE.MeshToonMaterial({ color: 0x8a5a2a }))); wg.children[0].position.y = 1.1; const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.6, 12, 1, false, 0, Math.PI), new THREE.MeshToonMaterial({ color: 0x6a2a9a, side: THREE.DoubleSide })); top.rotation.z = Math.PI / 2; top.position.y = 1.7; wg.add(top); for (const s2 of [-1, 1]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 12), new THREE.MeshToonMaterial({ color: 0x3a2a1a })); wh.position.set(s2 * 0.9, 0.45, 0.85); wg.add(wh) } deco.add(wg); const cam = emojiSprite('🐫', 1.8); cam.position.set(at.x + 5.5, groundH(at.x, at.z) + 1.4, at.z - 1); deco.add(cam) }
      else { const cols = [0xd83a3a, 0xffd23a, 0x3a6ad8, 0x3ac06a, 0xff6ac8]; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; for (let j = 0; j < 12; j++) { const t2 = j / 12, x = Math.cos(a) * 14 * t2, z = Math.sin(a) * 14 * t2, y = 6.5 - Math.sin(t2 * Math.PI) * 1.2; const f = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 3), new THREE.MeshBasicMaterial({ color: cols[(j + k) % 5] })); f.rotation.x = Math.PI; f.position.set(x, groundH(x, z) + y, z); deco.add(f) } const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.5, 6), new THREE.MeshToonMaterial({ color: 0x8a5a2a })); pole.position.set(Math.cos(a) * 14, groundH(Math.cos(a) * 14, Math.sin(a) * 14) + 3.25, Math.sin(a) * 14); deco.add(pole); const lan = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb84a })); lan.position.set(pole.position.x, pole.position.y + 3.4, pole.position.z); deco.add(lan) } }
      S.ev.npc = { x: at.x, z: at.z, model: m, deco }
    }
    sfx.roar(); onEvent({ type: 'eventStart', kind })
  }
  function endEvent(quiet, won) {
    const ev = S.ev; if (!ev) return
    if (ev.npc) { scene.remove(ev.npc.model); scene.remove(ev.npc.deco) }
    for (const c of ev.chicks || []) scene.remove(c.model)
    if (ev.kind === 'invasion') for (const e of enemies) if (e.invader && !e.dead) { e.dead = true; e.deadT = 0; scene.remove(e.model); scene.remove(e.bar.holder); burst(e.x, e.y + 1, e.z, 0x8a4aff, 20, 4, 0.6) }
    if (ev.kind === 'arena' && S.tour?.event === 'arena') endTourney(false, true)
    S.ev = null; S.evNext = R(150, 240)
    if (!quiet) onEvent({ type: 'eventEnd', kind: ev.kind, won })
  }
  function spawnInvaders() {
    const ev = S.ev, n = 4 + ev.wave * 2, lvl = Math.max(1, G.level - 1)
    const pool = G.level >= 10 ? ['dreadknight', 'dreadknight', 'dreadarcher'] : G.level >= 5 ? ['skeleton', 'skeleton', 'ghost'] : ['bandit', 'banditarcher', 'wolf']
    const a0 = Math.atan2(SKY_ISLE.x, SKY_ISLE.z)
    for (let k = 0; k < n; k++) { const a = a0 + (k / n - 0.5) * 1.2, x = Math.sin(a) * 38, z = Math.cos(a) * 38; const e = spawnEnemy(pick(pool), lvl, x, z, { x: 0, z: 0 }); e.invader = true; e.aggro = true }
    ev.wave++; onEvent({ type: 'toast', text: `⚔️ Invasion: wave ${ev.wave} of ${ev.waves}! They're coming from the north!` }); sfx.roar()
  }
  function startChickenChase() {
    const ev = S.ev; if (!ev || ev.kind !== 'festival' || ev.chase) return false
    ev.chase = { t: 60, caught: 0, n: 10 }; ev.chicks = []
    for (let k = 0; k < 10; k++) { const m = makeChicken(); m.scale.setScalar(0.32); const a = R(0, 6.28), d = R(6, 20), x = Math.cos(a) * d, z = Math.sin(a) * d; m.position.set(x, groundH(x, z), z); scene.add(m); ev.chicks.push({ model: m, x, z, face: R(0, 6) }) }
    sfx.goat(); return true
  }
  function stepEvents(dt) {
    if (!S.ev) { if (S.dun || S.tour || S.dead || G.level < 2) return; S.evNext -= dt; if (S.evNext <= 0) { S.evI = ((S.evI ?? -1) + 1) % evOrder.length; startEvent(evOrder[S.evI]) } return }
    const ev = S.ev; ev.t -= dt
    if (ev.kind === 'invasion') {
      const left = enemies.filter(e => e.invader && !e.dead).length; ev.left = left
      if (!left) { ev.gap -= dt; if (ev.gap <= 0) { if (ev.wave >= ev.waves) { const gold = 60 + G.level * 12; G.gold += gold; const it = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, 'epic', G.cls, G.race); addItem(it); gainXp(150 + G.level * 30); sfx.epic(); onEvent({ type: 'toast', text: `🛡️ You saved Brightwater! +${gold} gold and ${it.name}!` }); endEvent(false, true); return } ev.gap = 4; spawnInvaders() } }
    }
    if (ev.kind === 'festival') {
      if (Math.random() < dt * 0.6) { const x = R(-20, 20), z = R(-20, 20); burst(x, 22 + R(0, 8), z, pick([0xff4a4a, 0xffd23a, 0x4a9aff, 0x6aff6a, 0xff6ac8]), 60, 9, 1.2, 3); if (Math.hypot(P.x, P.z) < 60) sfx.boom() }
      const ch = ev.chase
      if (ch) {
        ch.t -= dt
        for (const c of ev.chicks) { if (c.caught) continue; const dx = c.x - P.x, dz = c.z - P.z, l = Math.hypot(dx, dz) || 1; if (l < 1.4) { c.caught = true; scene.remove(c.model); ch.caught++; burst(c.x, groundH(c.x, c.z) + 0.6, c.z, 0xffffff, 30, 4, 0.6); sfx.goat(); floatText(`🐔 ${ch.caught}/${ch.n}`, P.x, P.y + 3, P.z, '#fff', 0.7); continue } const flee = l < 7, sp = flee ? 6.2 : 1.5; if (flee) c.face = Math.atan2(dx, dz) + Math.sin(S.t * 3 + c.x) * 0.6; else if (Math.random() < dt) c.face += R(-1.5, 1.5); c.x += Math.sin(c.face) * sp * dt; c.z += Math.cos(c.face) * sp * dt; const r = Math.hypot(c.x, c.z); if (r > 26) { c.x *= 26 / r; c.z *= 26 / r; c.face += Math.PI } c.model.position.set(c.x, groundH(c.x, c.z), c.z); c.model.rotation.y = c.face; c.model.userData.legs?.forEach((L, i) => { L.rotation.x = Math.sin(S.t * 18 + i * 3) * 0.7 }) }
        if (ch.caught >= ch.n || ch.t <= 0) { const n = ch.caught; let msg = `🐔 You caught ${n} chickens!`; if (n >= 10) { const it = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, 'epic', G.cls, G.race); addItem(it); G.gold += 100; msg += ` ALL OF THEM! +100 gold and ${it.name}!` } else if (n >= 6) { const it = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, 'rare', G.cls, G.race); addItem(it); G.gold += 50; msg += ` +50 gold and ${it.name}!` } else { G.gold += 20; msg += ' +20 gold. Try again next festival!' } sfx.epic(); onEvent({ type: 'toast', text: msg }); for (const c of ev.chicks) scene.remove(c.model); ev.chicks = []; ev.chase = null; ev.chaseDone = true; bump() }
      }
    }
    if (ev.npc) { const m = ev.npc.model; m.rotation.y += angDiff(Math.atan2(P.x - ev.npc.x, P.z - ev.npc.z), m.rotation.y) * Math.min(1, dt * 3); if (m.userData.body) m.userData.body.position.y = ev.kind === 'festival' ? Math.abs(Math.sin(S.t * 6)) * 0.25 : 0 }
    if (ev.t <= 0) endEvent(false, false)
  }
  function buyMerchant(id) {
    const it = MERCHANT.find(m => m.id === id); if (!it || S.ev?.kind !== 'merchant') return false
    const price = Math.round(it.price * (1 - stats.shop)); if (G.gold < price && !UNLOCK_ALL) return false; if (!UNLOCK_ALL) G.gold -= price
    if (id === 'legbox' || id === 'epicbox') { const x = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, id === 'legbox' ? 'legendary' : 'epic', G.cls, G.race); addItem(x); onEvent({ type: 'loot', item: x }) }
    else if (id === 'gems') addMat('gem', 5); else if (id === 'iron') addMat('iron', 15)
    else if (id === 'trophy') addMat(pick(['queensilk', 'gobsteel', 'soulshard']), 1)
    else if (id === 'elixir') { addBuff('Elixir of Giants', '🧃', { dmg: 0.5, dr: 0.3 }, 60); S.giantT = 60 }
    else if (id === 'potions') { G.potions.hp += 5; G.potions.mp += 3 }
    sfx.coin(); bump(); return true
  }
  function festivalTreat() { const ev = S.ev; if (!ev || ev.kind !== 'festival' || ev.treat) return false; ev.treat = true; G.potions.hp += 2; healPlayer(stats.maxHp); bump(); return true }

  // ── buffs ──
  function buffSum(k) { return S.buffs.reduce((a, b) => a + (b.t > 0 ? (b.buff[k] || 0) : 0), 0) }
  function addBuff(name, emoji, buff, dur) { S.buffs = S.buffs.filter(b => b.name !== name); S.buffs.push({ name, emoji, buff, t: dur, max: dur }) }

  // ── skills ──
  function aimPoint(max = 16) {
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); const p = camera.position.clone()
    for (let d = 0; d < 60; d += 0.5) { const x = p.x + dir.x * d, y = p.y + dir.y * d, z = p.z + dir.z * d; if (y < groundH(x, z) && Math.hypot(x - P.x, z - P.z) > 1.5) { const dd = Math.hypot(x - P.x, z - P.z); if (dd > max) return { x: P.x + (x - P.x) / dd * max, z: P.z + (z - P.z) / dd * max }; return { x, z } } }
    return { x: P.x + Math.sin(P.face) * max * 0.7, z: P.z + Math.cos(P.face) * max * 0.7 }
  }
  function nearestEnemy(x, z, range, skip) { let b = null, bd = range; for (const e of enemies) { if (e.dead || skip?.has(e)) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; b = e } } return b }
  function useSkill(sk, { racial, basic } = {}) {
    if (S.dead) return false
    const key = sk.id, rank = basic || racial ? 1 : (G.skills[sk.id] || 1), rk = 1 + (rank - 1) * 0.3
    if ((S.cds[key] || 0) > 0) return false
    const cost = sk.cost || 0
    if (P.mana < cost) { floatText('not enough mana', P.x, P.y + 3, P.z, '#9ab8ff', 0.45); return false }
    P.mana -= cost; S.cds[key] = sk.cd
    if (!sk.ret) P.face = S.yaw + Math.PI
    const dir = P.face, fx = Math.sin(dir), fz = Math.cos(dir), base = stats.atk * (sk.dmg ?? 1) * rk, magic = !!sk.magic, color = sk.color || 0xffffff
    const breathy = racial && sk.id === 'breath'
    const myFx = breathy ? breath.fx : sk.fx
    const myColor = breathy ? breath.color : color
    P.atkT = 0.25
    const T = sk.type
    if (T === 'arc') {
      const hits = sk.hits || 1
      for (let h = 0; h < hits; h++) setTimeout(() => { for (const e of enemies) { if (e.dead) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d < sk.r + e.r && Math.abs(angDiff(Math.atan2(dx, dz), P.face)) < sk.ang / 2) hurtEnemy(e, base, { magic, fx: myFx, from: P }) } swoosh(sk.r, sk.ang, basic ? 0xffffff : myColor); sfx.swing() }, h * 110)
    } else if (T === 'proj') {
      const n = sk.n || 1, spread = sk.spread || 0
      for (let i = 0; i < n; i++) { const a = sk.ring ? dir + i / n * Math.PI * 2 : dir + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread); spawnProj({ x: P.x + fx * 0.8, y: P.y + 1.3, z: P.z + fz * 0.8, vx: Math.sin(a) * sk.speed, vz: Math.cos(a) * sk.speed, life: sk.boomerang ? 1.4 : 1.1, dmg: base, magic, fx: myFx, pierce: sk.pierce || 0, aoe: sk.aoe, visual: sk.visual, color: myColor, boomerang: sk.boomerang, homing: sk.homing, lifesteal: sk.lifesteal }) }
      if (sk.visual === 'arrow') sfx.bow(); else if (magic) sfx.magic(); else sfx.swing()
    } else if (T === 'nova') {
      const r = sk.r, hit = new Set(), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.15, 6, 40), new THREE.MeshBasicMaterial({ color: myColor, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.set(P.x, P.y + 0.5, P.z)
      zone({ mesh: ring, life: 0.4, x: P.x, z: P.z, update(z) { const rr = 0.5 + r * z.t / 0.4; ring.scale.setScalar(rr); ring.material.opacity = 0.9 * (1 - z.t / 0.4); for (const e of enemies) { if (e.dead || hit.has(e)) continue; if (Math.hypot(e.x - z.x, e.z - z.z) < rr + e.r) { hit.add(e); if (base > 0 && sk.dmg) hurtEnemy(e, base, { magic, fx: myFx, from: z }); else applyFx(e, myFx || {}, z) } } } })
      burst(P.x, P.y + 0.8, P.z, myColor, 40, 9, 0.5); if (sk.heal) healPlayer(stats.maxHp * sk.heal); sfx.boom()
    } else if (T === 'cone') {
      const ticks = sk.ticks || 1
      for (let k = 0; k < ticks; k++) setTimeout(() => { if (S.dead) return; for (let i = 0; i < 14; i++) { const a = P.face + R(-sk.ang / 2, sk.ang / 2), s = R(8, 16), i3 = pNext; burst(P.x + Math.sin(P.face), P.y + 1.2, P.z + Math.cos(P.face), myColor, 1, 0, 0.6); pVel[i3 * 3] = Math.sin(a) * s; pVel[i3 * 3 + 1] = R(-1, 1.5); pVel[i3 * 3 + 2] = Math.cos(a) * s } for (const e of enemies) { if (e.dead) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d < sk.r + e.r && Math.abs(angDiff(Math.atan2(dx, dz), P.face)) < sk.ang / 2) hurtEnemy(e, base, { magic, fx: myFx, from: P, quiet: k > 0 }) } }, k * 120)
      if (breathy) sfx.breath(); else sfx.boom()
    } else if (T === 'target') {
      const a = aimPoint(16), pulses = sk.pulses || 1
      if (pulses > 1) { const m = disc(a.x, a.z, sk.r, myColor, 0.25); zone({ mesh: m, life: 2, x: a.x, z: a.z, update(z, dt) { z.tick -= dt; if (z.tick <= 0) { z.tick = 2 / pulses; burst(a.x + R(-sk.r, sk.r) * 0.6, groundH(a.x, a.z) + 3, a.z + R(-sk.r, sk.r) * 0.6, myColor, 6, 6, 0.4, 25); for (const e of enemies) if (!e.dead && Math.hypot(e.x - a.x, e.z - a.z) < sk.r + e.r) hurtEnemy(e, base, { magic, fx: myFx, from: a, quiet: true }) } } }) }
      else { const delay = sk.delay || 0.25; const m = disc(a.x, a.z, sk.r, myColor, 0.3); zone({ mesh: m, life: delay, end() { burst(a.x, groundH(a.x, a.z) + 1, a.z, myColor, 60, 10, 0.8); for (const e of enemies) if (!e.dead && Math.hypot(e.x - a.x, e.z - a.z) < sk.r + e.r) hurtEnemy(e, base, { magic, fx: myFx, from: a }); sfx.boom(); S.shake = Math.max(S.shake, 0.4) } }); if (sk.id === 'meteor') { const rock = makeShot('rock', 0xff6a1a, 0.9); rock.scale.setScalar(3); rock.position.set(a.x - 8, groundH(a.x, a.z) + 30, a.z); scene.add(rock); zone({ mesh: rock, life: delay, update(z) { const k = z.t / delay; rock.position.set(a.x - 8 * (1 - k), groundH(a.x, a.z) + 30 * (1 - k), a.z); burst(rock.position.x, rock.position.y, rock.position.z, 0xff6a1a, 2, 2, 0.5) } }) } }
      sfx.magic()
    } else if (T === 'dash') {
      const dist = sk.dist, hit = new Set(), hits = sk.hits || 1
      P.dashT = 0.25; P.dvx = fx * dist / 0.25; P.dvz = fz * dist / 0.25
      P.onDash = (dt) => { for (const e of enemies) { if (e.dead || hit.has(e)) continue; if (Math.hypot(e.x - P.x, e.z - P.z) < e.r + 1.6) { hit.add(e); if (base > 0 && sk.dmg) for (let h = 0; h < hits; h++) setTimeout(() => hurtEnemy(e, base, { magic, fx: myFx, from: P }), h * 90) } } }
      if (sk.shoot) setTimeout(() => useSkill({ ...WEAPONS.bow, id: '_backshot', cd: 0, dmg: 1.5, type: 'proj', speed: 38, visual: 'arrow', color: 0xffffff }), 200)
      sfx.dodge()
    } else if (T === 'leap') {
      const a = aimPoint(sk.dist); P.leap = { x0: P.x, z0: P.z, x1: a.x, z1: a.z, t: 0, T: 0.5, sk, base, magic, fx: myFx }; P.inv = 0.6; sfx.jump()
    } else if (T === 'heal') { healPlayer(stats.maxHp * sk.pct); burst(P.x, P.y + 1, P.z, 0xff8ad8, 40, 4, 0.8) }
    else if (T === 'buff') {
      addBuff(sk.name, sk.emoji, sk.buff, sk.dur); if (sk.heal) healPlayer(stats.maxHp * sk.heal); burst(P.x, P.y + 1, P.z, 0xffd23a, 30, 4, 0.8); sfx.music()
      if (sk.buff.invis) for (const e of enemies) e.aggro = false
      if (sk.nova) for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.z - P.z) < sk.nova.r) applyFx(e, sk.nova.fx, P)
      if (sk.nova) burst(P.x, P.y + 1, P.z, 0x9a9aa8, 60, 5, 1.2)
    } else if (T === 'zone') {
      const x = sk.onSelf ? P.x : aimPoint(14).x, z = sk.onSelf ? P.z : aimPoint(14).z, m = disc(x, z, sk.r, myColor, 0.3)
      zone({ mesh: m, life: sk.dur, x, z, update(zz, dt) { if (sk.onSelf) { zz.x = P.x; zz.z = P.z; m.position.set(P.x, groundH(P.x, P.z) + 0.12, P.z) } zz.tick -= dt; if (zz.tick <= 0) { zz.tick = 0.5; burst(zz.x + R(-sk.r, sk.r) * 0.6, groundH(zz.x, zz.z) + 0.5, zz.z + R(-sk.r, sk.r) * 0.6, myColor, 6, 2, 0.8, -3); if (sk.dps) for (const e of enemies) if (!e.dead && Math.hypot(e.x - zz.x, e.z - zz.z) < sk.r + e.r) hurtEnemy(e, base * sk.dps * 0.5 / (sk.dmg || 1), { magic, quiet: true }); if (sk.heal && Math.hypot(P.x - zz.x, P.z - zz.z) < sk.r) healPlayer(stats.maxHp * sk.heal) } } })
      sfx.music()
    } else if (T === 'summon') {
      for (let i = 0; i < sk.n; i++) { const a = R(0, 6.28), x = P.x + Math.cos(a) * 2, z = P.z + Math.sin(a) * 2; const model = sk.kind === 'turret' ? makeTurret() : makeMonster(sk.kind, { ...ENEMIES[sk.kind], color: sk.kind === 'wolf' ? 0xb8c8d8 : 0xe8f0ff }); model.position.set(x, groundH(x, z), z); scene.add(model); allies.push({ kind: sk.kind, model, x, z, t: sk.dur, cd: R(0.3, 1), face: 0, dmg: stats.atk * (sk.kind === 'turret' ? 0.7 : 0.8) }); burst(x, groundH(x, z) + 0.5, z, sk.kind === 'skeleton' ? 0x8aff4a : 0xffffff, 20, 4) }
      sfx.magic()
    } else if (T === 'shadowstep') {
      const e = nearestEnemy(P.x, P.z, sk.range); if (!e) { S.cds[key] = 0.5; P.mana += cost; return false }
      burst(P.x, P.y + 1, P.z, 0x3a2a5a, 30, 4, 0.5); P.x = e.x - Math.sin(e.face) * 1.6; P.z = e.z - Math.cos(e.face) * 1.6; P.face = Math.atan2(e.x - P.x, e.z - P.z); burst(P.x, P.y + 1, P.z, 0x3a2a5a, 30, 4, 0.5); hurtEnemy(e, base, { crit: true, from: P })
    } else if (T === 'trap') {
      const x = P.x, z = P.z, m = new THREE.Group(); const b = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.08, 6, 16), new THREE.MeshToonMaterial({ color: 0x9aa0a8 })); b.rotation.x = Math.PI / 2; m.add(b); for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 4), b.material); t.position.set(Math.cos(i * 0.8) * 0.6, 0.15, Math.sin(i * 0.8) * 0.6); m.add(t) } m.position.set(x, groundH(x, z) + 0.05, z)
      zone({ mesh: m, life: 20, x, z, update(zz) { for (const e of enemies) if (!e.dead && Math.hypot(e.x - x, e.z - z) < sk.r + e.r) { hurtEnemy(e, base, { fx: myFx, from: zz }); burst(x, groundH(x, z) + 0.5, z, 0xc0c8d0, 20, 5); sfx.boom(); zz.t = zz.life; break } } })
    } else if (T === 'pull') {
      const e = nearestEnemy(P.x + fx * 4, P.z + fz * 4, sk.range); if (!e) { S.cds[key] = 0.5; return false }
      const l = Math.hypot(e.x - P.x, e.z - P.z); const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff6a8a })); tongue.scale.y = l; tongue.position.set((P.x + e.x) / 2, P.y + 1.4, (P.z + e.z) / 2); tongue.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((e.x - P.x) / l, 0, (e.z - P.z) / l)); zone({ mesh: tongue, life: 0.2 })
      if (!e.boss) { e.x = P.x + (e.x - P.x) / l * 2; e.z = P.z + (e.z - P.z) / l * 2 } hurtEnemy(e, base, { fx: { stun: 1 }, from: P }); sfx.swing()
    } else if (T === 'teleport') { burst(P.x, P.y + 1, P.z, 0xd8e0ff, 30, 4); P.x += fx * sk.dist; P.z += fz * sk.dist; pushOut(P, 0.5); burst(P.x, P.y + 1, P.z, 0xd8e0ff, 30, 4); P.inv = 0.3; sfx.magic() }
    else if (T === 'glide') { P.vy = 15; P.glide = true; burst(P.x, P.y, P.z, 0xffffff, 20, 4); sfx.jump() }
    else if (T === 'chain') {
      let from = { x: P.x, z: P.z }, cur = nearestEnemy(P.x + fx * 5, P.z + fz * 5, sk.range), hit = new Set(), n = sk.n
      while (cur && n-- > 0) { bolt(from, cur, myColor); hurtEnemy(cur, base, { magic, fx: myFx, from }); hit.add(cur); from = cur; cur = nearestEnemy(cur.x, cur.z, 8, hit) }
      sfx.magic()
    }
    return true
  }
  function swoosh(r, ang, color) { const g = new THREE.Mesh(new THREE.RingGeometry(r * 0.5, r, 20, 1, -ang / 2, ang), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); g.rotation.x = -Math.PI / 2; const holder = new THREE.Group(); holder.add(g); g.rotation.z = Math.PI / 2; holder.position.set(P.x, P.y + 1, P.z); holder.rotation.y = P.face; zone({ mesh: holder, life: 0.15, update(z) { g.material.opacity = 0.5 * (1 - z.t / 0.15) } }) }
  function bolt(a, b, color) { const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * k + (i && i < 8 ? R(-0.5, 0.5) : 0), P.y + 1.3 + (i && i < 8 ? R(-0.4, 0.4) : 0), a.z + (b.z - a.z) * k + (i && i < 8 ? R(-0.5, 0.5) : 0))) } const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true })); zone({ mesh: line, life: 0.22, update(z) { line.material.opacity = 1 - z.t / 0.22 } }); burst(b.x, P.y + 1.3, b.z, color, 10, 5, 0.3) }
  function healPlayer(n) { n *= stats.healing; P.hp = Math.min(stats.maxHp, P.hp + n); floatText(`+${Math.round(n)}`, P.x, P.y + 2.8, P.z, '#7aff8a', 0.6); sfx.heal() }

  // the skills on your bar (1–4), your racial (F) and your basic attack (click)
  const classSkills = () => CLASSES[G.cls].skills
  const hotbar = () => classSkills().map((sk, i) => ({ ...sk, learned: !!G.skills[sk.id], rank: G.skills[sk.id] || 0, need: SKILL_LEVEL[i] }))
  const racial = () => RACES[G.race].ability
  const basicAttack = () => { if (P.riding && horse?.def.breath && !S.tour) return { type: 'proj', speed: 28, dmg: 1.5, aoe: 3, fx: { burn: 3 }, visual: 'orb', size: 1.6, color: 0xff6a1a, cd: 0.55, magic: true, id: '_basic', cost: 0 }; const w = WEAPONS[S.tour?.event === 'archery' ? 'bow' : heroWeapon(G)]; return { ...w, id: '_basic', cost: 0, color: w.color } }

  // ── input ──
  const keys = {}; let lDown = false, rDown = false
  const kd = (e) => {
    if (S.paused) return
    const k = e.key.toLowerCase(); if ([' ', 'tab'].includes(k)) e.preventDefault()
    keys[k] = true
    if (S.tour?.event === 'joust') { if (k === ' ') { if (S.tour.strike <= 0) { S.tour.strike = 0.7; sfx.swing() } } return }
    if (k === ' ') {
      const onGround = P.y <= groundH(P.x, P.z) + 0.05
      if (flyer()) { /* hold SPACE to fly up */ }
      else if (!P.riding) { if (P.y <= standH(P.x, P.z, P.y) + 0.05) { P.vy = 8; sfx.jump() } }
      else if (onGround) { P.vy = horse?.def.jump || 7; if (horse) horse.flaps = 0; sfx.jump() }
      else if (horse?.def.flap && horse.flaps < 3) { horse.flaps++; P.vy = Math.max(P.vy, 7); sfx.jump(); burst(P.x, P.y + 1.5, P.z, 0xffffff, 14, 3, 0.5) } // the chicken flaps!
    }
    if (k === 'shift' && !P.riding) dodge()
    const n = parseInt(k, 10); if (n >= 1 && n <= 4) { const sk = hotbar()[n - 1]; if (sk?.learned) useSkill(sk); else if (sk) onEvent({ type: 'toast', text: `${sk.emoji} ${sk.name} isn't learned yet. (Level ${sk.need}, then press K.)` }) }
    if (k === 'f') useSkill(racial(), { racial: true })
    if (k === 'q') drink('hp'); if (k === 'z') drink('mp')
    if (k === 'e') interact()
    if (k === 'r') toggleRide()
  }
  const ku = (e) => { keys[e.key.toLowerCase()] = false }
  const mm = (e) => { if (S.paused) return; if (S.locked || e.buttons === 2 || e.buttons === 4) { S.yaw -= e.movementX * 0.0028; S.pitch = Math.max(-0.2, Math.min(1.2, S.pitch + e.movementY * 0.0028)) } }
  const md = (e) => { audio(); if (!S.locked && !S.paused) lock(); if (e.button === 0) lDown = true; if (e.button === 2) rDown = true }
  const mu = (e) => { if (e.button === 0) lDown = false; if (e.button === 2) rDown = false }
  const wheel = (e) => { S.dist = Math.max(3.5, Math.min(16, S.dist + Math.sign(e.deltaY) * 0.8)) }
  const lock = () => { try { const r = renderer.domElement.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no pointer lock */ } }
  const onLock = () => { S.locked = document.pointerLockElement === renderer.domElement; onEvent({ type: 'lock', locked: S.locked }); if (!S.locked) lDown = rDown = false }
  const cm = (e) => e.preventDefault()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('mousemove', mm); renderer.domElement.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); renderer.domElement.addEventListener('wheel', wheel, { passive: true }); renderer.domElement.addEventListener('contextmenu', cm); document.addEventListener('pointerlockchange', onLock)
  const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
  window.addEventListener('resize', onResize)

  function dodge() { if (P.dashCd > 0 || S.dead) return; P.dashCd = 0.9; let dx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), dz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0); if (!dx && !dz) dz = -1; const a = Math.atan2(dx, dz) + S.yaw; P.dashT = 0.22; P.dvx = Math.sin(a) * 22; P.dvz = Math.cos(a) * 22; P.onDash = null; sfx.dodge(); burst(P.x, P.y + 0.6, P.z, 0xffffff, 12, 3, 0.4) }
  function drink(kind) { if (G.potions[kind] <= 0) { onEvent({ type: 'toast', text: `No ${kind === 'hp' ? 'health' : 'mana'} potions! Buy some from Merchant Gilda.` }); return } if ((S.cds['pot' + kind] || 0) > 0) return; S.cds['pot' + kind] = 2; G.potions[kind]--; if (kind === 'hp') healPlayer(stats.maxHp * 0.45); else { P.mana = Math.min(stats.maxMana, P.mana + stats.maxMana * 0.5); sfx.heal() } bump() }
  function toggleRide() {
    if (S.tour) return
    if (!G.mount) { onEvent({ type: 'toast', text: '🐴 You don\'t have a mount yet. Stable Master Hal sells them!' }); return }
    if (S.dun) { onEvent({ type: 'toast', text: `${MOUNTS[G.mount].emoji} Your ${MOUNTS[G.mount].name.toLowerCase()} won't fit in the dungeon! It waits outside.` }); return }
    if (G.race === 'truedragon' && G.mount === 'horse') { onEvent({ type: 'toast', text: '🐴 The horse takes one look at you… and faints. (Try a war boar, war goat or giant chicken — they\'re braver!)' }); return }
    if (P.riding) { if (horse.def.flies && P.y > standH(P.x, P.z, P.y) + 1) { onEvent({ type: 'toast', text: '🪂 Land first! (SHIFT to fly down)' }); return } P.riding = false; horse.x = P.x + 1.5; horse.z = P.z; horse.yy = onSky(P.x, P.z, P.y) ? SKY_ISLE.y : null; sfx.horse(); return }
    const d = Math.hypot(horse.x - P.x, horse.z - P.z)
    if (d > 4) { horse.called = true; horse.yy = null; sfx.neigh(); onEvent({ type: 'toast', text: `🎵 *whistle* Your ${horse.def.name.toLowerCase()} is coming!` }); return }
    P.riding = true; sfx.neigh()
  }

  // ── interacting (E) ──
  function nearest() {
    let best = null, bd = 3.4
    const t = (o, d) => { if (d < bd) { bd = d; best = o } }
    for (const n of Object.values(npcs)) t({ kind: 'npc', id: n.id, name: n.def.name }, Math.hypot(n.x - P.x, n.z - P.z) - (n.id === 'troll' ? 1.5 : 0))
    for (const s of world.gatherSpots) if (s.node === 'glowmoss' && !s.picked && G.quests.active.herbs && !G.quests.active.herbs.ready) t({ kind: 'gather', s, name: 'Pick glowmoss' }, Math.hypot(s.x - P.x, s.z - P.z))
    if (goat && G.quests.active.goat?.step === 0) t({ kind: 'goat', name: 'Nibbles the goat' }, Math.hypot(goat.x - P.x, goat.z - P.z))
    if (G.quests.active.treasure && !G.quests.active.treasure.ready) t({ kind: 'dig', name: 'Dig here!' }, Math.hypot(XSPOT.x - P.x, XSPOT.z - P.z) - 0.5)
    if (horse && !P.riding && !S.dun && !(G.race === 'truedragon' && horse.kind === 'horse')) t({ kind: 'horse', name: `Ride your ${horse.def.name.toLowerCase()} (R)` }, Math.hypot(horse.x - P.x, horse.z - P.z))
    for (const sp of world.gatherSpots) if (sp.node === 'ore' && !sp.picked) t({ kind: 'ore', s: sp, name: 'Mine iron ore' }, Math.hypot(sp.x - P.x, sp.z - P.z) - 0.6)
    if (!S.dun) for (const [id, D] of Object.entries(DUNGEONS)) { if (D.sky ? P.y < SKY_ISLE.y - 2 : P.y > groundH(D.door.x, D.door.z) + 3) continue; t({ kind: 'door', id, name: `Enter ${D.name} ${D.emoji} (level ${D.minLevel}+)` }, Math.hypot(D.door.x - P.x, D.door.z - P.z) - 0.5) }
    for (const id of Object.keys(CASTLES)) { const sp = stewardSpot(id), c = CASTLES[id]; if (castleOwned(id) || (id === 'sunspire' && castleStage(id) >= 3)) t({ kind: 'castle', id, name: `Your castle: ${c.name}` }, Math.hypot(sp.x - P.x, sp.z - P.z)); else if (id === 'sunspire') t({ kind: 'castle', id, name: 'Build Sunspire Keep' }, Math.hypot(c.x - P.x, c.z - P.z) - 1); else if (id === 'highcrest') t({ kind: 'castle', id, name: 'Highcrest Castle (the King\'s)' }, Math.hypot(c.x + (sp.x - c.x) * 1.9 - P.x, c.z + (sp.z - c.z) * 1.9 - P.z)) }
    if (S.ev?.npc) t({ kind: 'evnpc', name: S.ev.kind === 'merchant' ? 'Trade with Zanzibar the Wanderer' : 'Talk to Festival Fran' }, Math.hypot(S.ev.npc.x - P.x, S.ev.npc.z - P.z))
    if (S.dun) {
      const dn = S.dun
      t({ kind: 'exit', name: 'Leave the dungeon' }, Math.hypot(dn.L.exit.x - P.x, dn.L.exit.z - P.z) - 0.5)
      dn.L.chests.forEach((c) => { if (!dn.opened.has(c.id)) t({ kind: 'chest', c, name: 'Open the treasure chest' }, Math.hypot(c.x - P.x, c.z - P.z) - 0.5) })
      if (dn.bossChest && !dn.opened.has('boss')) t({ kind: 'bossChest', name: 'Open the BOSS treasure!' }, Math.hypot(dn.L.bossSpot.x - P.x, dn.L.bossSpot.z - P.z) - 1)
      if (dn.portal) t({ kind: 'exit', name: 'Take the portal home' }, Math.hypot(dn.portal.position.x - P.x, dn.portal.position.z - P.z) - 0.5)
    }
    return best
  }
  function interact() {
    const n = nearest(); if (!n || S.dead) return
    if (n.kind === 'npc') { talkTo(n.id); sfx.click() }
    else if (n.kind === 'gather') { n.s.picked = true; n.s.mesh.visible = false; setTimeout(() => { n.s.picked = false; n.s.mesh.visible = true }, 60000); const q = G.quests.active.herbs; q.count++; sfx.loot(); const s = QUESTS.herbs.steps[0]; onEvent({ type: 'progress', text: `Glowmoss: ${Math.min(q.count, s.n)}/${s.n}` }); if (q.count >= s.n) stepDone('herbs') }
    else if (n.kind === 'goat') { stepDone('goat'); sfx.goat(); onEvent({ type: 'toast', text: '🐐 "MEHHH!" Nibbles will follow you home. Probably.' }) }
    else if (n.kind === 'dig') { sfx.dig(); burst(XSPOT.x, groundH(XSPOT.x, XSPOT.z) + 0.5, XSPOT.z, 0xb8945a, 40, 5, 0.8, 8); world.X.visible = false; setTimeout(() => { sfx.epic(); burst(XSPOT.x, groundH(XSPOT.x, XSPOT.z) + 1, XSPOT.z, 0xffd23a, 80, 8, 1); dropLoot(XSPOT.x + 1, XSPOT.z, genItem(pick(['weapon', 'armor']), G.level, 'epic', G.cls, G.race)); stepDone('treasure') }, 700) }
    else if (n.kind === 'horse') toggleRide()
    else if (n.kind === 'ore') { n.s.picked = true; n.s.mesh.visible = false; setTimeout(() => { n.s.picked = false; n.s.mesh.visible = true }, 45000); sfx.dig(); burst(n.s.x, groundH(n.s.x, n.s.z) + 0.8, n.s.z, 0xb8b0a8, 30, 5, 0.6, 8); addMat('iron', 2 + (Math.random() < 0.4 ? 1 : 0), n.s); if (Math.random() < 0.1) addMat('gem', 1, n.s) }
    else if (n.kind === 'door') enterDungeon(n.id)
    else if (n.kind === 'castle') onEvent({ type: 'castle', id: n.id })
    else if (n.kind === 'evnpc') onEvent({ type: S.ev.kind === 'merchant' ? 'merchant' : 'fran' })
    else if (n.kind === 'exit') { leaveDungeon(true); onEvent({ type: 'zone', name: 'Back outside!' }) }
    else if (n.kind === 'chest') { S.dun.opened.add(n.c.id); openChest(n.c, false) }
    else if (n.kind === 'bossChest') { S.dun.opened.add('boss'); openChest({ x: S.dun.L.bossSpot.x, z: S.dun.L.bossSpot.z }, true) }
  }

  // ── allies (summons) ──
  function allyThink(a, dt) {
    a.t -= dt; a.cd -= dt
    if (a.t <= 0) { burst(a.x, groundH(a.x, a.z) + 0.6, a.z, 0xffffff, 16, 3); scene.remove(a.model); return false }
    const tgt = nearestEnemy(a.x, a.z, 16)
    if (a.kind === 'turret') { if (tgt) { a.model.userData.top.rotation.y = Math.atan2(tgt.x - a.x, tgt.z - a.z); if (a.cd <= 0) { a.cd = 0.8; const ang = Math.atan2(tgt.x - a.x, tgt.z - a.z); spawnProj({ x: a.x, y: groundH(a.x, a.z) + 0.7, z: a.z, vx: Math.sin(ang) * 26, vz: Math.cos(ang) * 26, life: 0.8, dmg: a.dmg, ally: true, color: 0xffd23a, visual: 'orb' }) } } return true }
    let tx = P.x + 2, tz = P.z + 2
    if (tgt) { tx = tgt.x; tz = tgt.z }
    const dx = tx - a.x, dz = tz - a.z, l = Math.hypot(dx, dz)
    if (l > (tgt ? 1.6 + tgt.r : 2.5)) { const sp = tgt ? 7 : 8 * Math.min(1, l / 4); a.x += dx / l * sp * dt; a.z += dz / l * sp * dt; a.walk = true } else a.walk = false
    a.face = Math.atan2(dx, dz)
    if (tgt && l < 1.8 + tgt.r && a.cd <= 0) { a.cd = 0.9; hurtEnemy(tgt, a.dmg, { ally: true, from: a, quiet: true }) }
    if (l > 30) { a.x = P.x + 1; a.z = P.z + 1 }
    a.model.position.set(a.x, groundH(a.x, a.z), a.z); a.model.rotation.y = a.face
    const ud = a.model.userData; if (ud.body) ud.body.position.y = a.walk ? Math.abs(Math.sin(S.t * 10)) * 0.1 : 0
    return true
  }

  // ── a monster's turn ──
  function think(e, dt) {
    if (e.def.ai === 'target') { e.walking = false; return }
    const st = e.st
    for (const k in st) if (st[k] > 0) st[k] -= dt
    const tick = (k, col, mult) => { if (st[k] > 0) { e['_' + k] = (e['_' + k] || 0) - dt; if (e['_' + k] <= 0) { e['_' + k] = 0.5; hurtEnemy(e, stats.atk * mult, { magic: true, quiet: true, color: col }); burst(e.x, e.y + 1.2, e.z, k === 'burn' ? 0xff6a1a : 0x8aff4a, 4, 2, 0.5) } } }
    tick('burn', '#ff9a4a', 0.15); tick('poison', '#9aff6a', 0.12)
    if (e.dead) return
    e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= Math.pow(0.02, dt); e.kz *= Math.pow(0.02, dt)
    const dP = Math.hypot(P.x - e.x, P.z - e.z), invis = buffSum('invis') > 0
    if (!e.aggro && !invis && !S.dead && dP < (e.boss ? 16 : 13) && !(G.flags.troll == null && e.kind === 'troll' && false)) { e.aggro = true; if (!e.boss) floatText('!', e.x, e.y + e.bar.h + 0.6, e.z, '#ff4a4a', 1) }
    if (invis || S.dead) e.aggro = false
    if (e.aggro && Math.hypot(e.x - e.home.x, e.z - e.home.z) > (e.boss ? 30 : 45)) { e.aggro = false; e.hp = e.max }
    if (st.stun > 0 || st.sleep > 0) { e.walking = false; e.wind = 0; return }
    const sp = e.def.speed * (st.slow > 0 ? 0.45 : 1) * (st.root > 0 ? 0 : 1)
    if (st.fear > 0) { const l = dP || 1; e.x -= (P.x - e.x) / l * sp * dt; e.z -= (P.z - e.z) / l * sp * dt; e.face = Math.atan2(e.x - P.x, e.z - P.z); e.walking = true; return }
    if (!e.aggro) { // wander home
      e.wT = (e.wT || 0) - dt; if (e.wT <= 0) { e.wT = R(2, 6); e.wx = e.home.x + R(-6, 6); e.wz = e.home.z + R(-6, 6) }
      const dx = e.wx - e.x, dz = e.wz - e.z, l = Math.hypot(dx, dz); if (l > 0.5 && !inRiver(e.x + dx / l, e.z + dz / l)) { e.x += dx / l * 1.5 * dt; e.z += dz / l * 1.5 * dt; e.face = Math.atan2(dx, dz); e.walking = true } else e.walking = false
      return
    }
    const dx = P.x - e.x, dz = P.z - e.z, l = dP || 1
    e.face = Math.atan2(dx, dz); e.cd -= dt
    const ai = e.def.ai
    if (ai === 'boss') return bossThink(e, dt, sp)
    if (ai === 'ranged') {
      let mx = 0, mz = 0; if (l < 7) { mx = -dx / l; mz = -dz / l } else if (l > 12) { mx = dx / l; mz = dz / l }
      if (e.wind <= 0) { e.x += mx * sp * dt; e.z += mz * sp * dt; e.walking = !!(mx || mz) }
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) enemyShoot(e, P.x, P.z, e.def.shot, e.dmg) } else if (e.cd <= 0 && l < 18) { e.cd = R(1.8, 2.6); e.wind = 0.45 }
      return
    }
    // melee and chargers
    if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { sfx.swing(); if (l < e.def.range + 1) hurtPlayer(e.dmg, e) } return }
    if (ai === 'charger' && e.cd <= 0 && l > 5 && l < 14) { e.cd = 4; e.charge = 0.7; e.ca = Math.atan2(dx, dz) }
    if (e.charge > 0) { e.charge -= dt; e.x += Math.sin(e.ca) * 14 * dt; e.z += Math.cos(e.ca) * 14 * dt; e.walking = true; if (l < e.r + 1 && !e.chargeHit) { e.chargeHit = true; hurtPlayer(e.dmg * 1.4, e) } if (e.charge <= 0) e.chargeHit = false; return }
    if (l > e.def.range) { const ox = e.x, oz = e.z; e.x += dx / l * sp * dt; e.z += dz / l * sp * dt; if (inRiver(e.x, e.z)) { e.x = ox; e.z = oz } e.walking = true } else e.walking = false
    if (l < e.def.range + 0.3 && e.cd <= 0) { e.cd = 1.4; e.wind = 0.45 }
  }
  function bossThink(e, dt, sp) {
    if (e.def.final && !e.phase2 && e.hp < e.max * 0.5) {
      e.phase2 = true; e.def = { ...e.def, speed: e.def.speed * 1.35, size: 2.6 }; e.dmg *= 1.2; e.move = null; e.cd = 1.5
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, mn = spawnEnemy('dreadknight', Math.max(1, e.lvl - 2), e.x + Math.cos(a) * 6, e.z + Math.sin(a) * 6, e.home); mn.aggro = true; mn.minion = true; mn.dun = e.dun }
      burst(e.x, e.y + 3, e.z, 0x8a2aff, 150, 12, 1.4); sfx.roar(); sfx.boom(); S.shake = 1.2
      onEvent({ type: 'toast', text: '👑 MORGRATH: "ENOUGH! Feel the TRUE power of the Dread King!"' })
    }
    if (e.move) return bossMove(e, dt)
    const l = Math.hypot(P.x - e.x, P.z - e.z)
    if (l > e.r + 2) { e.x += (P.x - e.x) / l * sp * dt; e.z += (P.z - e.z) / l * sp * dt; e.walking = true } else e.walking = false
    if (e.cd <= 0) { let m = pick(e.def.moves); if (m === 'summon' && enemies.filter(o => !o.dead && o.minion).length > 4) m = 'slam'; e.move = { kind: m, t: 0 }; e.cd = R(1.8, 2.8) * (e.hp < e.max * 0.5 ? 0.7 : 1) }
  }
  function bossMove(e, dt) {
    const m = e.move; m.t += dt; const ud = e.model.userData
    if (m.kind === 'slam') { if (!m.s) { m.s = 1; const tx = P.x, tz = P.z; sfx.telegraph(); telegraph(tx, tz, 3.4, 1, () => { if (Math.hypot(P.x - tx, P.z - tz) < 3.6) hurtPlayer(e.dmg * 1.3, { x: tx, z: tz }); burst(tx, groundH(tx, tz) + 0.4, tz, 0x9a8a7a, 40, 9, 0.7, 10); sfx.boom(); S.shake = 0.6 }) } if (ud.armR) ud.armR.rotation.x = m.t < 0.9 ? -2.6 : 0.3; if (m.t > 1.3) e.move = null }
    else if (m.kind === 'stomp') { if (m.t < 0.6) e.jump = Math.sin(m.t / 0.6 * Math.PI) * 2.5; else if (!m.s) { m.s = 1; e.jump = 0; sfx.boom(); S.shake = 0.8; const cx = e.x, cz = e.z, ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.4, 48), new THREE.MeshBasicMaterial({ color: 0xffaa3a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, groundH(cx, cz) + 0.2, cz); let done = false; zone({ mesh: ring, life: 1.3, update(z) { const rr = 1 + 13 * z.t / 1.3; ring.scale.setScalar(rr); ring.material.opacity = 0.85 * (1 - z.t / 1.3); if (!done && Math.abs(Math.hypot(P.x - cx, P.z - cz) - rr * 1.1) < 0.8 && P.y < groundH(P.x, P.z) + 0.6) { done = true; hurtPlayer(e.dmg, { x: cx, z: cz }) } } }) } if (m.t > 1.2) e.move = null }
    else if (m.kind === 'throw') { if (m.t > 0.5 && !m.s) { m.s = 1; enemyShoot(e, P.x, P.z, e.def.shot || 'rock', e.dmg * 0.8, 15, 0.5, 3) } if (ud.armR) ud.armR.rotation.x = -1.8; if (m.t > 1) e.move = null }
    else if (m.kind === 'charge') { if (!m.s) { m.s = 1; m.a = Math.atan2(P.x - e.x, P.z - e.z); sfx.telegraph(); const bar = new THREE.Mesh(new THREE.PlaneGeometry(e.r * 2, 18), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); bar.rotation.x = -Math.PI / 2; bar.position.set(0, 0.2, 9); const g = new THREE.Group(); g.add(bar); g.rotation.y = m.a; g.position.set(e.x, groundH(e.x, e.z), e.z); zone({ mesh: g, life: 0.8 }) } if (m.t > 0.8 && m.t < 1.6) { e.x += Math.sin(m.a) * 20 * dt; e.z += Math.cos(m.a) * 20 * dt; if (!m.hit && Math.hypot(P.x - e.x, P.z - e.z) < e.r + 1) { m.hit = 1; hurtPlayer(e.dmg * 1.4, e) } } e.face = m.a; if (m.t > 1.9) e.move = null }
    else if (m.kind === 'summon') { if (!m.s) { m.s = 1; for (let i = 0; i < 3; i++) { const a = R(0, 6.28), mn = spawnEnemy(e.def.minion, Math.max(1, e.lvl - 2), e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4, e.home); mn.aggro = true; mn.minion = true } sfx.roar(); floatText('Minions, ATTACK!', e.x, e.y + 5, e.z, '#fff', 0.7) } if (m.t > 1) e.move = null }
  }
  function enemyShoot(e, tx, tz, kind, dmg, speed = 14, spread = 0, n = 1) {
    const a0 = Math.atan2(tx - e.x, tz - e.z)
    for (let i = 0; i < n; i++) { const a = a0 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread); const mesh = makeShot(kind === 'arrow' || kind === 'rock' ? kind : 'orb', SHOT_COLOR[kind] || 0xffffff, kind === 'rock' ? 0.45 : 0.25); const y = e.y + 1.3; mesh.position.set(e.x, y, e.z); mesh.rotation.y = a; scene.add(mesh); eShots.push({ x: e.x, z: e.z, y, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, life: 2.2, dmg, mesh, kind }) }
  }

  // ── the loop ──
  let raf = 0, last = performance.now()
  const camPos = new THREE.Vector3(P.x, P.y + 6, P.z + 8)
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (S.paused) { if (!S.pausedHud || now - S.pausedHud > 300) { S.pausedHud = now; hud(); camera.position.copy(camPos); camera.lookAt(P.x, P.y + 1.8, P.z) } renderer.render(scene, camera); return }
    S.t += dt
    for (const k in S.cds) if (S.cds[k] > 0) S.cds[k] -= dt
    S.buffs.forEach(b => b.t -= dt); if (S.buffs.some(b => b.t <= 0)) S.buffs = S.buffs.filter(b => b.t > 0)
    const regen = buffSum('regen'); if (regen && !S.dead) P.hp = Math.min(stats.maxHp, P.hp + stats.maxHp * regen * dt)
    runSpawners(dt)

    // ── you ──
    if (S.dead) { S.deadT -= dt; if (S.deadT <= 0) respawn() }
    else {
      const ox = P.x, oz = P.z
      let ix = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), iz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0)
      const il = Math.hypot(ix, iz)
      const speed = stats.speed * (1 + buffSum('speed')) * (P.riding && horse ? horse.def.speed : 1)
      if (P.leap) { const L = P.leap; L.t += dt; const k = Math.min(1, L.t / L.T); P.x = L.x0 + (L.x1 - L.x0) * k; P.z = L.z0 + (L.z1 - L.z0) * k; P.y = groundH(P.x, P.z) + Math.sin(k * Math.PI) * 4; if (k >= 1) { P.leap = null; burst(P.x, P.y, P.z, 0xd8c8a8, 40, 8, 0.6, 8); sfx.boom(); S.shake = 0.5; for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.z - P.z) < L.sk.r + e.r) hurtEnemy(e, L.base, { magic: L.magic, fx: L.fx, from: P }) } }
      else if (P.dashT > 0) { P.dashT -= dt; P.x += P.dvx * dt; P.z += P.dvz * dt; P.onDash?.(dt); if (P.dashT <= 0) P.onDash = null }
      else {
        if (S.tour?.event === 'joust') { /* the joust moves you */ }
        else if (il) { const a = Math.atan2(ix, iz) + S.yaw; const tx = Math.sin(a) * speed, tz = Math.cos(a) * speed; P.vx += (tx - P.vx) * Math.min(1, dt * 10); P.vz += (tz - P.vz) * Math.min(1, dt * 10); if (P.atkT <= 0) P.face += angDiff(a, P.face) * Math.min(1, dt * 12) }
        else { P.vx *= Math.pow(0.001, dt); P.vz *= Math.pow(0.001, dt) }
        P.x += P.vx * dt; P.z += P.vz * dt
      }
      const high = flyer() && P.y - groundH(P.x, P.z) > 3.5 // flying over things
      if (!high) { pushOut(P, 0.5); riverBlock(P, ox, oz) } else { const l = Math.hypot(P.x, P.z); if (l > WORLD_R + 20 && !inDungeonArea(P.x)) { P.x *= (WORLD_R + 20) / l; P.z *= (WORLD_R + 20) / l } }
      const gh = standH(P.x, P.z, P.y)
      const chickGlide = P.riding && horse?.def.flap && keys[' '] && P.vy < 0
      if (flyer()) { const want = ((keys[' '] ? 1 : 0) - (keys.shift ? 1 : 0)) * 12; P.vy += (want - P.vy) * Math.min(1, dt * 4); P.y = Math.min(80, P.y + P.vy * dt); if (P.y <= gh) { P.y = gh; P.vy = Math.max(0, P.vy) } }
      else if (!P.leap) { P.vy -= ((P.glide || chickGlide) && P.vy < 0 ? 4 : 24) * dt; if ((P.glide || chickGlide) && P.vy < -3) P.vy = -3; P.y += P.vy * dt; if (P.y <= gh) { P.y = gh; P.vy = 0; P.glide = false; if (horse) horse.flaps = 0 } }
      if (inDungeonArea(P.x) && !S.dun) { P.x = 0; P.z = 6; P.y = groundH(0, 6); P.vx = P.vz = P.vy = 0 } // safety net: never get stuck off the map
      stepTourney(dt); stepDungeon(dt); stepEvents(dt)
      for (const id of Object.keys(CASTLES)) { const c = G.castles[id]; if (c?.owned) c.tax = Math.min(TAX_CAP, (c.tax || 0) + TAX_RATE * dt) }
      if (!castleOwned('highcrest') && (G.flags.legend || G.flags.champion) && !S.dun && !S.tour) { claimCastle('highcrest'); onEvent({ type: 'toast', text: '📜 A royal messenger: "For your great deeds, the King grants you HIGHCREST CASTLE!"' }) }
      if (S.giantT > 0) S.giantT -= dt
      world.sky.getObjectByName('gem').rotation.y += dt
      // the war boar RAMS monsters
      if (P.riding && horse?.def.ram && Math.hypot(P.vx, P.vz) > 4) for (const e of enemies) { if (e.dead || e.def.target || (e.ramT || 0) > S.t) continue; if (Math.hypot(e.x - P.x, e.z - P.z) < e.r + 1.7) { e.ramT = S.t + 1; hurtEnemy(e, stats.atk * 1.3, { fx: { knock: 12, stun: 0.7 }, from: P }); burst(e.x, e.y + 1, e.z, 0xb8945a, 20, 5, 0.5); S.shake = 0.3 } }
      P.dashCd -= dt; P.inv -= dt; P.atkT -= dt; P.atkCd -= dt
      if (lDown && S.tour?.event === 'joust') { if (S.tour.strike <= 0) { S.tour.strike = 0.7; sfx.swing() } }
      else if (lDown && P.atkCd <= 0) { const b = basicAttack(); P.atkCd = b.cd / (1 + buffSum('speed') * 0.5); S.cds._basic = 0; useSkill(b, { basic: true }) }
      P.mana = Math.min(stats.maxMana, P.mana + stats.regen * dt)
      // horse
      if (horse) {
        horse.model.visible = !(S.dun || S.tour?.event === 'joust')
        if (P.riding && S.tour?.event !== 'joust') { horse.x = P.x; horse.z = P.z; horse.face = P.face }
        else if (horse.called) { const dx = P.x - horse.x, dz = P.z - horse.z, l = Math.hypot(dx, dz); if (l > 2.5) { horse.x += dx / l * 16 * dt; horse.z += dz / l * 16 * dt; horse.face = Math.atan2(dx, dz); if (Math.random() < dt * 4) sfx.horse() } else horse.called = false }
        const hy = horse.yy ?? groundH(horse.x, horse.z), hm = horse.model, riding = P.riding && S.tour?.event !== 'joust'; hm.position.set(horse.x, riding ? P.y : hy, horse.z); hm.rotation.y = horse.face
        const mv = riding ? Math.hypot(P.vx, P.vz) > 1 : horse.called; hm.userData.legs?.forEach((L, i) => L.rotation.x = mv ? Math.sin(S.t * 14 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1 : 0)) * 0.7 : 0)
        hm.userData.wings?.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (riding && P.y > hy + 0.3 ? 0.4 + Math.sin(S.t * 22) * 0.6 : 0) })
      }
      if (P.riding && !S.tour && !flyer() && Math.hypot(P.vx, P.vz) > 3 && Math.random() < dt * 5) sfx.horse()
    }
    // the goat follows you (when she's found)
    if (goat) {
      goat.t += dt; const q = G.quests.active.goat
      if (!q) { scene.remove(goat.model); goat = null }
      else {
        if (q.step >= 1 && !q.ready) { const dx = P.x - goat.x, dz = P.z - goat.z, l = Math.hypot(dx, dz); if (l > 2.5) { const sp = Math.min(P.riding ? 15 : 8, l * 2); goat.x += dx / l * sp * dt; goat.z += dz / l * sp * dt; goat.face = Math.atan2(dx, dz); goat.walk = true } else goat.walk = false; if (l > 30) { goat.x = P.x + 2; goat.z = P.z } if (Math.hypot(goat.x - NPCS.gruffle.x, goat.z - NPCS.gruffle.z) < 6) { stepDone('goat'); sfx.goat() } }
        else if (q.step === 0) { goat.walk = Math.sin(goat.t) > 0.5; if (goat.walk) { goat.face += dt * 0.5; goat.x += Math.sin(goat.face) * dt; goat.z += Math.cos(goat.face) * dt } if (Math.random() < dt * 0.15 && Math.hypot(P.x - goat.x, P.z - goat.z) < 25) sfx.goat() }
        goat.model.position.set(goat.x, groundH(goat.x, goat.z), goat.z); goat.model.rotation.y = goat.face; goat.model.userData.legs.forEach((L, i) => L.rotation.x = goat.walk ? Math.sin(goat.t * 12 + (i % 2 ? 3 : 0)) * 0.6 : 0)
      }
    }
    // animate you
    hero.position.set(P.x, P.y + seat(), P.z); hero.rotation.y = P.face; hero.scale.setScalar((RACES[G.race].size || 1) * (S.giantT > 0 ? 1.5 : 1))
    const ud = hero.userData, moving = Math.hypot(P.vx, P.vz) > 0.8 && !P.riding
    P.walkT += dt * (moving ? 11 : 2)
    if (ud.quad) {
      ud.legs.forEach((L, i) => L.rotation.x = moving ? Math.sin(P.walkT + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : 0)
      ud.tail.rotation.y = Math.sin(S.t * 3) * 0.3; ud.head.rotation.x = P.atkT > 0 ? -0.3 : 0
      ud.body.children.forEach(c => { if (c.userData.wing) c.rotation.z = c.userData.wing * (1.2 + Math.sin(S.t * (P.vy > 0.5 ? 18 : 2)) * 0.2) })
    } else {
      ud.legL.rotation.x = P.riding ? -1.2 : moving ? Math.sin(P.walkT) * 0.7 : 0; ud.legR.rotation.x = P.riding ? -1.2 : moving ? -Math.sin(P.walkT) * 0.7 : 0
      ud.legL.rotation.z = P.riding ? 0.5 : 0; ud.legR.rotation.z = P.riding ? -0.5 : 0
      const swing = P.atkT > 0 ? -2.4 + (0.25 - P.atkT) * 10 : moving ? -Math.sin(P.walkT) * 0.6 : 0
      ud.armR.rotation.x += (swing - ud.armR.rotation.x) * Math.min(1, dt * 20); ud.armL.rotation.x = moving ? Math.sin(P.walkT) * 0.6 : 0
      if (ud.tail) ud.tail.rotation.y = Math.sin(S.t * 3) * 0.4
    }
    ud.body.position.y = moving ? Math.abs(Math.sin(P.walkT)) * 0.1 : Math.sin(S.t * 2) * 0.02
    hero.visible = !(P.inv > 0 && !S.dead && Math.floor(S.t * 20) % 2 === 0) && !S.dead
    if (buffSum('invis') > 0) hero.traverse(o => { if (o.material && !o.userData.isInkLine) { o.material.transparent = true; o.material.opacity = 0.35 } }), hero.userData.wasInvis = true
    else if (hero.userData.wasInvis) { hero.traverse(o => { if (o.material) { o.material.opacity = 1; o.material.transparent = false } }); hero.userData.wasInvis = false }
    if (ud.shadow) ud.shadow.position.y = -seat() - (P.y - standH(P.x, P.z, P.y)) + 0.02

    // ── allies, monsters ──
    for (let i = allies.length - 1; i >= 0; i--) if (!allyThink(allies[i], dt)) allies.splice(i, 1)
    for (const e of enemies) {
      if (e.dead) { e.deadT -= dt; e.model.scale.multiplyScalar(0.86); if (e.deadT <= 0 && e.model.parent) scene.remove(e.model); continue }
      const far = Math.hypot(e.x - P.x, e.z - P.z) > 110
      e.model.visible = !far; e.bar.holder.visible = !far && (e.hp < e.max || e.aggro)
      if (far) continue
      think(e, dt); if (e.dead) continue
      for (const o of enemies) { if (o === e || o.dead) continue; const dx = e.x - o.x, dz = e.z - o.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue; const l = Math.hypot(dx, dz), m = e.r + o.r; if (l < m && l > 0.001) { e.x += dx / l * (m - l) * 0.5; e.z += dz / l * (m - l) * 0.5 } }
      { const dx = e.x - P.x, dz = e.z - P.z, l = Math.hypot(dx, dz), m = e.r + 0.5; if (l < m && l > 0.001) { e.x = P.x + dx / l * m; e.z = P.z + dz / l * m } }
      pushOut(e, e.r)
      e.y = groundH(e.x, e.z)
      const mdl = e.model, u = mdl.userData, t = S.t + e.x
      const fly = u.flies || e.def.flies ? 1.2 + Math.sin(t * 3) * 0.25 : 0
      mdl.position.set(e.x, e.y + fly + (e.jump || 0), e.z); mdl.rotation.y = e.face
      if (u.body) { u.body.position.y = e.walking ? Math.abs(Math.sin(t * 9)) * 0.1 : 0; u.body.rotation.z = e.st.stun > 0 || e.st.sleep > 0 ? Math.sin(t * 6) * 0.12 : 0 }
      if (u.armR && !e.boss) u.armR.rotation.x = e.wind > 0 ? -2.2 : e.walking ? Math.sin(t * 9) * 0.5 : 0
      if (u.armL && !e.boss) u.armL.rotation.x = e.walking ? -Math.sin(t * 9) * 0.5 : 0
      if (u.legL) { u.legL.rotation.x = e.walking ? Math.sin(t * 9) * 0.6 : 0; u.legR.rotation.x = e.walking ? -Math.sin(t * 9) * 0.6 : 0 }
      u.body?.userData.legs?.forEach((L, i) => L.rotation.y = e.walking ? Math.sin(t * 14 + i) * 0.3 : 0)
      const s0 = e.def.size || 1; mdl.scale.setScalar(s0 * (e.hitT > 0 ? 1.1 : 1)); e.hitT -= dt
      e.bar.holder.position.set(e.x, e.y + fly + e.bar.h, e.z); e.bar.fg.scale.x = 1.3 * Math.max(0, e.hp / e.max)
      const st = e.st, ic = st.sleep > 0 ? '💤' : st.stun > 0 ? '💫' : st.fear > 0 ? '😱' : st.root > 0 ? '🌿' : st.burn > 0 ? '🔥' : st.poison > 0 ? '☠️' : st.slow > 0 ? '🐌' : null
      e.bar.icon.visible = !!ic; if (ic && e.bar.icon.userData.ic !== ic) { e.bar.icon.userData.ic = ic; e.bar.icon.material.map = textTex(ic, '#fff', 64); e.bar.icon.material.needsUpdate = true }
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dead && enemies[i].deadT <= 0) enemies.splice(i, 1)

    // ── your shots ──
    for (let i = shots.length - 1; i >= 0; i--) {
      const p = shots[i]; p.t += dt; let done = p.t >= p.life
      if (p.boomerang && p.t > p.life / 2 && !p.back) { p.back = true; p.hit.clear() }
      if (p.back) { const dx = P.x - p.x, dz = P.z - p.z, l = Math.hypot(dx, dz) || 1, sp = Math.hypot(p.vx, p.vz); p.vx = dx / l * sp; p.vz = dz / l * sp; if (l < 1.2) done = true }
      if (p.homing) { const b = nearestEnemy(p.x, p.z, 12, p.hit); if (b) { const sp = Math.hypot(p.vx, p.vz), want = Math.atan2(b.x - p.x, b.z - p.z); let a = Math.atan2(p.vx, p.vz); a += Math.max(-1, Math.min(1, angDiff(want, a))) * dt * 8; p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp } }
      p.x += p.vx * dt; p.z += p.vz * dt; const gh = groundH(p.x, p.z); p.y = Math.max(gh + 0.6, p.y + (gh + 1.3 - p.y) * dt * 3)
      for (const e of enemies) {
        if (e.dead || p.hit.has(e)) continue
        if (Math.hypot(e.x - p.x, e.z - p.z) < e.r + 0.45) {
          p.hit.add(e)
          if (p.aoe) { burst(p.x, p.y, p.z, p.color, 30, 7, 0.5); sfx.boom(); for (const o of enemies) if (!o.dead && Math.hypot(o.x - p.x, o.z - p.z) < p.aoe + o.r) hurtEnemy(o, p.dmg, { magic: p.magic, fx: p.fx, from: p, quiet: o !== e }) }
          else { const d = hurtEnemy(e, p.dmg, { magic: p.magic, fx: p.fx, from: { x: p.x - p.vx * 0.05, z: p.z - p.vz * 0.05 }, ally: p.ally }); if (p.lifesteal) healPlayer(d * p.lifesteal) }
          if (p.pierce > 0) p.pierce--; else { done = true; break }
        }
      }
      if (!done && collides(p.x, p.z, 0.1) && !p.boomerang) { done = true; burst(p.x, p.y, p.z, p.color, 8, 3, 0.3) }
      p.mesh.position.set(p.x, p.y, p.z); if (p.visual !== 'note') p.mesh.rotation.y = Math.atan2(p.vx, p.vz)
      if (p.mesh.userData.spin) p.mesh.rotation.x += dt * 14
      if (Math.random() < 0.4) burst(p.x, p.y, p.z, p.color, 1, 0.5, 0.3)
      if (done) { scene.remove(p.mesh); shots.splice(i, 1) }
    }
    for (let i = eShots.length - 1; i >= 0; i--) {
      const s = eShots[i]; s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt; s.mesh.position.set(s.x, s.y, s.z)
      let done = s.life <= 0
      if (!S.dead && Math.hypot(P.x - s.x, P.z - s.z) < 0.8 && Math.abs(P.y + 1 - s.y) < 1.5) { hurtPlayer(s.dmg, s); done = true }
      if (collides(s.x, s.z, 0.1)) done = true
      if (Math.random() < 0.3) burst(s.x, s.y, s.z, SHOT_COLOR[s.kind] || 0xffffff, 1, 0.5, 0.25)
      if (done) { scene.remove(s.mesh); eShots.splice(i, 1) }
    }
    for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; z.t += dt; z.update?.(z, dt); if (z.t >= z.life) { z.end?.(); if (z.mesh) scene.remove(z.mesh); zones.splice(i, 1) } }
    // loot: walk over it to pick it up
    for (let i = loot.length - 1; i >= 0; i--) { const L = loot[i]; L.t += dt; L.g.children[0].rotation.y += dt * 2; L.g.children[0].position.y = 0.3 + Math.sin(L.t * 3) * 0.1; if (Math.hypot(L.x - P.x, L.z - P.z) < 1.6 && !S.dead) { scene.remove(L.g); loot.splice(i, 1); addItem(L.item); if (L.item.rarity === 'epic' || L.item.rarity === 'legendary') sfx.epic(); else sfx.loot(); onEvent({ type: 'loot', item: L.item }); bump() } else if (L.t > 180) { scene.remove(L.g); loot.splice(i, 1) } }
    // villagers look at you, markers bob
    for (const n of Object.values(npcs)) {
      if (n.model) { const d = Math.hypot(P.x - n.x, P.z - n.z); n.t = (n.t || 0) + dt; if (d < 8 && n.id !== 'troll') n.model.rotation.y += angDiff(Math.atan2(P.x - n.x, P.z - n.z), n.model.rotation.y) * Math.min(1, dt * 4); const b = n.model.userData.body; if (b && n.id !== 'troll') b.position.y = Math.sin(n.t * 2) * 0.03 }
      if (n.mark) { const mk = npcMark(n.id); n.mark.visible = !!mk; if (mk && n.mark.userData.mk !== mk) { n.mark.userData.mk = mk; n.mark.material.map = emojiSprite(mk).material.map; n.mark.material.needsUpdate = true } if (n.id !== 'board') n.mark.position.set(n.x, groundH(n.x, n.z) + (n.id === 'troll' ? 5.5 : 3.2) + Math.sin(S.t * 3) * 0.15, n.z) }
    }
    world.wheel.rotation.z += dt * 0.8
    stepParticles(dt)
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.s.position.y += f.vy * dt; f.vy *= 0.94; f.s.material.opacity = Math.min(1, 2 - f.t * 2); if (f.t > 1) { scene.remove(f.s); floats.splice(i, 1) } }

    // ── camera ──
    S.shake = Math.max(0, (S.shake || 0) - dt * 2)
    const dist = Math.min(S.dun ? 10 : 99, S.dist * (P.riding ? 1.2 : 1) * (G.race === 'truedragon' ? 1.1 : 1)), target = new THREE.Vector3(P.x, P.y + 1.8 + seat() * 0.95, P.z)
    const pitch = S.dun ? Math.max(S.pitch, 0.85) : S.pitch // look down into the dungeon over the walls
    const want = new THREE.Vector3(target.x + Math.sin(S.yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(S.yaw) * Math.cos(pitch) * dist)
    want.y = Math.max(want.y, groundH(want.x, want.z) + 0.6)
    camPos.lerp(want, Math.min(1, dt * 10))
    camera.position.set(camPos.x + R(-1, 1) * S.shake * 0.2, camPos.y + R(-1, 1) * S.shake * 0.2, camPos.z)
    camera.lookAt(target)
    renderer.render(scene, camera)

    // which land are you in?
    const zn = S.dun ? S.dun.D.name : Object.values(ZONES).find(Z => Math.hypot(P.x - Z.x, P.z - Z.z) < Z.r)?.name || 'The Wilds'
    if (zn !== S.zone) { S.zone = zn; onEvent({ type: 'zone', name: zn }) }
    S.saveT -= dt; if (S.saveT <= 0) { S.saveT = 5; saveNow() }
    if (S.t - S.lastHud > 0.09) { S.lastHud = S.t; hud() }
  }
  function hud() {
    const it = nearest(), boss = enemies.find(e => e.boss && e.aggro && !e.dead)
    const tracked = Object.entries(G.quests.active).map(([id, q]) => { const d = questDef(id); if (!d) return null; const s = d.steps[q.step]; return { id, name: d.name, text: q.ready ? `Return to ${d.giver === 'board' ? 'the Quest Board' : NPCS[d.giver].name}` : s ? s.label + (s.n && s.type !== 'level' ? ` (${Math.min(q.count, s.n)}/${s.n})` : '') : '', ready: !!q.ready, target: questTarget(id, q), story: d.story } }).filter(Boolean)
    onHud({
      hp: P.hp, maxHp: stats.maxHp, mana: P.mana, maxMana: stats.maxMana, xp: G.xp, xpNext: xpFor(G.level), level: G.level, gold: G.gold, potions: { ...G.potions },
      bar: hotbar().map(s => ({ id: s.id, emoji: s.emoji, name: s.name, learned: s.learned, cd: Math.max(0, S.cds[s.id] || 0), max: s.cd, cost: s.cost || 0, ult: s.ult })),
      racial: (() => { const a = racial(); return { emoji: G.race === 'truedragon' ? breath.emoji : a.emoji, name: a.name, cd: Math.max(0, S.cds[a.id] || 0), max: a.cd } })(),
      buffs: S.buffs.map(b => ({ name: b.name, emoji: b.emoji, t: b.t })), prompt: it ? (it.kind === 'npc' ? `Talk to ${it.name}` : it.name) : null,
      zone: S.zone, quests: tracked, boss: boss ? { name: boss.def.name, hp: Math.max(0, boss.hp), max: boss.max, lvl: boss.lvl } : null,
      riding: P.riding && !S.tour ? (horse?.def || MOUNTS.horse) : null, dead: S.dead,
      mats: { ...G.mats },
      flying: flyer() ? Math.round(P.y - groundH(P.x, P.z)) : null,
      event: S.ev ? { kind: S.ev.kind, t: S.ev.t, wave: S.ev.wave, waves: S.ev.waves, left: S.ev.left, chase: S.ev.chase ? { t: S.ev.chase.t, caught: S.ev.chase.caught, n: S.ev.chase.n } : null } : null,
      castles: Object.fromEntries(Object.keys(CASTLES).map(id => [id, { owned: castleOwned(id), stage: castleStage(id), tax: Math.floor(G.castles[id]?.tax || 0) }])),
      dun: S.dun ? { id: S.dun.id, name: S.dun.D.name, cleared: S.dun.cleared } : null,
      tour: S.tour ? (() => { const T = S.tour; return { wave: T.wave, left: T.left, event: T.event, round: T.round, time: T.time, score: T.score, goal: T.rd.goal, pass: T.pass, you: T.you, them: T.them, aim: T.aim, shield: T.shield, tol: T.rd.tol, strike: T.strike > 0, foe: enemies.find(e => e.duel && !e.dead) ? (() => { const e = enemies.find(o => o.duel && !o.dead); return { name: e.def.name, hp: e.hp, max: e.max } })() : null } })() : null, deadT: S.deadT, hurt: (S.hurtT = (S.hurtT || 0) - 0.09) > 0, statPts: G.statPts, skillPts: G.skillPts, ver: S.ver, locked: S.locked,
      map: { castles: Object.entries(CASTLES).map(([id, c]) => [c.x, c.z, castleOwned(id) ? '🏰' : c.emoji]), sky: [SKY_ISLE.x, SKY_ISLE.z], dun: S.dun?.id || null, doors: Object.entries(DUNGEONS).map(([, D]) => [D.door.x, D.door.z, D.emoji]), px: P.x, pz: P.z, yaw: S.yaw, e: enemies.filter(e => !e.dead && Math.abs(e.x - P.x) < 70 && Math.abs(e.z - P.z) < 70).map(e => [e.x, e.z, e.boss ? 2 : e.aggro ? 1 : 0]), n: Object.values(npcs).map(n => [n.x, n.z, npcMark(n.id)]), t: tracked.map(q => q.target).filter(Boolean), horse: horse && !P.riding ? [horse.x, horse.z] : null },
    })
  }
  raf = requestAnimationFrame(frame)

  // ── what the menus can do ──
  const api = {
    G, state: S, lock, derive: () => stats,
    setPaused(p) { S.paused = p; lDown = rDown = false; for (const k in keys) keys[k] = false; if (p && document.pointerLockElement) document.exitPointerLock?.() },
    questAvail, questDef, npcMark,
    offers: (npc) => Object.keys(QUESTS).filter(id => QUESTS[id].giver === npc && questAvail(id)),
    readyHere: (npc) => Object.entries(G.quests.active).filter(([id, q]) => q.ready && questDef(id)?.giver === npc).map(([id]) => id),
    accept(id) { if (G.quests.active[id]) return; G.quests.active[id] = { step: 0, count: 0 }; sfx.quest(); const d = questDef(id); onEvent({ type: 'quest', text: `📜 New quest: ${d.name}` }); if (id === 'goat') placeGoat(); if (id === 'letter') onEvent({ type: 'toast', text: '✉️ You got the Mayor\'s letter.' }); questLevel(); questHelped(); bump(); saveNow() },
    turnIn, abandon(id) { delete G.quests.active[id]; if (id === 'goat' && goat) { scene.remove(goat.model); goat = null } bump() },
    board() { while (G.board.length < 3) G.board.push(makeBoardQuest(G.level, !!G.flags.troll, Math.random())); return G.board },
    takeBoard(id) { const b = G.board.find(x => x.id === id); if (!b || G.quests.active[id]) return; (G.boardActive ||= {})[id] = b; G.quests.active[id] = { step: 0, count: 0 }; sfx.quest(); bump() },
    trollResolve(how) {
      if (how === 'pay') { if (G.gold < 50 && !UNLOCK_ALL) return false; if (!UNLOCK_ALL) G.gold -= 50; G.flags.troll = 'paid' }
      else if (how === 'riddle') G.flags.troll = 'riddle'
      else if (how === 'fight') { scene.remove(trollNpc.model); scene.remove(trollNpc.mark); const e = spawnEnemy('troll', 7, BRIDGE.x + 4, BRIDGE.z); e.aggro = true; trollNpc = null; delete npcs.troll; sfx.roar(); return true }
      sfx.quest(); questTroll(); bump(); saveNow(); return true
    },
    rest() { P.hp = stats.maxHp; P.mana = stats.maxMana; sfx.heal(); burst(P.x, P.y + 1, P.z, 0xff8ad8, 40, 3, 1) },
    buy(id, price) { const p = Math.round(price * (1 - stats.shop)); if (G.gold < p && !UNLOCK_ALL) return false; if (!UNLOCK_ALL) G.gold -= p; if (id === 'hp' || id === 'mp') G.potions[id]++; else if (id === 'gear') { const it = genItem(pick(['weapon', 'armor', 'helm', 'ring']), G.level, rollRarity(G.level, 0.15), G.cls, G.race); addItem(it); onEvent({ type: 'loot', item: it }) } sfx.coin(); bump(); return true },
    sell(i) { const it = G.inv[i]; if (!it) return; G.gold += it.value; G.inv.splice(i, 1); sfx.coin(); bump() },
    equip(i) { const it = G.inv[i]; if (!it) return; const old = G.eq[it.slot]; G.eq[it.slot] = it; G.inv.splice(i, 1); if (old) G.inv.push(old); sfx.click(); bump(); if (it.slot === 'weapon' || it.slot === 'helm') { /* looks stay class-based */ } },
    unequip(slot) { const it = G.eq[slot]; if (!it || G.inv.length >= 30) return; G.eq[slot] = null; G.inv.push(it); bump() },
    addStat(k) { if (G.statPts <= 0) return; G.statPts--; G.stats[k]++; bump(); if (k === 'vit') P.hp += 12; if (k === 'mag') P.mana += 7 },
    learn(id) { const i = classSkills().findIndex(s => s.id === id); const r = G.skills[id] || 0; if (G.skillPts <= 0 || r >= 3 || G.level < SKILL_LEVEL[i] + r * 2) return false; G.skillPts--; G.skills[id] = r + 1; sfx.level(); bump(); return true },
    learnPassive(id, need) { if (G.skillPts <= 0 || G.passives[id] || G.level < need) return false; G.skillPts--; G.passives[id] = 1; sfx.level(); bump(); return true },
    buyHorse(color) { void HORSE_PRICE; return buyMount('horse', color) },
    respawnNow() { if (S.dead) { S.deadT = 0 } },
    // part 2
    startTourney, forge, upgrade, salvage, buyMount, setMount, hasMats, leaveDungeon,
    // part 3
    castleOwned, castleStage, buildCastleStage, collectTax, setBanner, feast, setHome, startEvent, buyMerchant, festivalTreat, startChickenChase, claimCastle,
    save: saveNow,
    destroy() {
      saveNow(); cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); window.removeEventListener('resize', onResize); document.removeEventListener('pointerlockchange', onLock)
      if (document.pointerLockElement) document.exitPointerLock?.()
      renderer.dispose(); renderer.forceContextLoss?.(); renderer.domElement.remove()
      if (window.__qk === S) delete window.__qk
    },
  }
  if (debug) { S.claimCastle = claimCastle; S.startEvent = startEvent; S.renderer = renderer; S.api = api; S.enemies = enemies; S.spawnEnemy = spawnEnemy; S.useSkill = useSkill; S.hotbar = hotbar; S.enterDungeon = enterDungeon; S.world = world; S.keys = keys; S.addMat = addMat }
  return api
}
