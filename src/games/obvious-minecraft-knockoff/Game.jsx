// ── The Obvious Minecraft Knockoff — the game itself ───────────────────
// First-person voxel sandbox in an endless chunked world. Mine, craft,
// build, swim, survive shamblers at night (Survival) or build with
// unlimited blocks and fly (Creative). Mods change the rules live.
// Also runs as the slowly-orbiting panorama behind the main menu.
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import styles from './ObviousMinecraftKnockoff.module.css'
import {
  createWorld, getBlock, setBlock, buildChunkMesh, getChunk, chunkKey, columnInfo, findSpawn,
  raycastVoxels, collidesBox, groundHeightBelow, isBlockNearby, moveWithStep, isSolid,
  BLOCK, BLOCK_DROP, BLOCK_REQUIRED_TIER, BLOCK_HARDNESS, CHUNK, SIZE_Y, BIOME_NAMES,
} from './voxelWorld.js'
import {
  ITEM_META, ALWAYS_VISIBLE_ITEMS, PLACEABLE_ITEM_BLOCK, CREATIVE_ITEMS,
  RECIPES, freshInventory, canCraft, craft, addItem, removeItem,
  pickaxeTierOf, swordDamageOf, PICKAXE_SPEED,
} from './items.js'
import { stepMob, mobTouchesPlayer, damageMob, raycastMobs, trySpawnMob, MOB_CONTACT_DAMAGE, MOB_DESPAWN_RANGE } from './mobs.js'
import { saveWorldData, loadWorldData, saveWorldMeta, LEGACY_LIFT } from './persistence.js'
import { makeAtlasCanvas } from './textures.js'
import { MODS } from './mods.js'
import {
  GRAVITY, JUMP_SPEED, MOVE_SPEED, MAX_FALL_SPEED, PLAYER_HALF_W, PLAYER_HEIGHT, EYE_HEIGHT, REACH,
  PLAYER_MAX_HP, STEP_HEIGHT, CYCLE_LENGTH, FURNACE_RANGE, SAVE_DEBOUNCE_MS, dayFactorAt,
} from './constants.js'

const ATTACK_COOLDOWN = 0.4, MOB_SPAWN_INTERVAL = 5
const DAY_SKY = new THREE.Color(0x8fc7e8), NIGHT_SKY = new THREE.Color(0x0a0f24), WATER_FOG = new THREE.Color(0x1a4a8a)
const TIER_NAMES = ['hand', 'wood', 'stone', 'iron', 'diamond']
function miningTimeFor(blockId, pickaxeTier) {
  const base = BLOCK_HARDNESS[blockId] ?? 1, required = BLOCK_REQUIRED_TIER[blockId] || 0
  return base / (PICKAXE_SPEED[TIER_NAMES[pickaxeTier >= required ? pickaxeTier : 0]] ?? PICKAXE_SPEED.hand)
}

// ── the shambler ── a blocky monster with tiny hand-drawn pixel textures
const MOB_PALETTE = { g: '#5e8c3a', d: '#466b2a', D: '#34521f', k: '#141414', r: '#ff3a2a', m: '#2a3a18', t: '#2b8a8a', T: '#1f6464', b: '#3a3f8f', B: '#2b2f6e', s: '#3a3a3a', '.': null }
const mobTexCache = new Map()
function pixelTex(rows) {
  const k = rows.join('|'); let tex = mobTexCache.get(k); if (tex) return tex
  const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length
  const ctx = c.getContext('2d')
  rows.forEach((row, y) => [...row].forEach((ch, x) => { const col = MOB_PALETTE[ch]; if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1) } }))
  tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace
  mobTexCache.set(k, tex); return tex
}
const fill = (ch, w, h) => Array.from({ length: h }, () => ch.repeat(w))
const MOB_TEX = {
  face: ['DDDDDDDD', 'dgggggdg', 'gggggggg', 'gkkggkkg', 'gkrggrkg', 'gggddggg', 'ggmmmmgg', 'gdgggggg'],
  headSide: ['DDDDDDDD', 'dggggdgg', 'gggggggg', 'ggdggggg', 'gggggdgg', 'gggggggg', 'gdgggggg', 'gggggggg'],
  headBack: ['DDDDDDDD', 'DDDDDDDD', 'dddddddd', 'gddddddg', 'gggddggg', 'gggggggg', 'gggggggg', 'gggggggg'],
  headTop: fill('D', 8, 8), headBottom: fill('g', 8, 8),
  shirtFront: ['tttttttt', 'tTttttTt', 'tttttttt', 'ttttTttt', 'tttttttt', 'tTtttttt', 'tttttTtt', 'tttttttt', 'ttTttttt', 'tttttttt', 'tgttTgtt', 'ggtgggtg'],
  shirtBack: ['tttttttt', 'tttttttt', 'tTtttttt', 'tttttttt', 'ttttTttt', 'tttttttt', 'tttttttt', 'tTtttttt', 'tttttttt', 'tttTtttt', 'tttttttt', 'tgtttgtt'],
  shirtSide: ['tttt', 'tTtt', 'tttt', 'tttt', 'ttTt', 'tttt', 'tttt', 'tttt', 'tTtt', 'tttt', 'tttt', 'tgtt'],
  shirtTop: fill('t', 8, 4),
  arm: ['tttt', 'tTtt', 'tttt', 'gttT', 'gggg', 'gdgg', 'gggg', 'gggd', 'gggg', 'gdgg', 'gggg', 'dddd'], armEnd: fill('g', 4, 4),
  leg: ['bbbb', 'bBbb', 'bbbb', 'bbbb', 'bbBb', 'bbbb', 'bbbb', 'bBbb', 'bbbb', 'bbbb', 'ssss', 'ssss'], legEnd: fill('s', 4, 4),
}
const pixMat = (rows) => new THREE.MeshStandardMaterial({ map: pixelTex(rows), roughness: 0.95 })
const boxMats = (side, top, bottom, front, back) => [pixMat(side), pixMat(side), pixMat(top), pixMat(bottom), pixMat(front), pixMat(back ?? side)]
export function makeMobMesh() {
  const g = new THREE.Group()
  const add = (parent, geo, mats, x, y, z) => { const m = new THREE.Mesh(geo, mats); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m }
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.125, 0.75, 0); g.add(p); add(p, new THREE.BoxGeometry(0.25, 0.75, 0.25), boxMats(MOB_TEX.leg, MOB_TEX.legEnd, MOB_TEX.legEnd, MOB_TEX.leg), 0, -0.375, 0); return p })
  add(g, new THREE.BoxGeometry(0.5, 0.75, 0.25), boxMats(MOB_TEX.shirtSide, MOB_TEX.shirtTop, MOB_TEX.shirtTop, MOB_TEX.shirtFront, MOB_TEX.shirtBack), 0, 1.125, 0)
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.375, 1.4, 0); p.rotation.x = -Math.PI / 2 + 0.15; g.add(p); add(p, new THREE.BoxGeometry(0.25, 0.75, 0.25), boxMats(MOB_TEX.arm, MOB_TEX.armEnd, MOB_TEX.armEnd, MOB_TEX.arm), 0, -0.3, 0); return p })
  const head = add(g, new THREE.BoxGeometry(0.5, 0.5, 0.5), boxMats(MOB_TEX.headSide, MOB_TEX.headTop, MOB_TEX.headBottom, MOB_TEX.face, MOB_TEX.headBack), 0, 1.75, 0)
  const glow = new THREE.MeshBasicMaterial({ color: 0xff3a2a })
  for (const x of [-0.09375, 0.09375]) add(head, new THREE.PlaneGeometry(0.0625, 0.0625), glow, x, -0.03125, 0.252)
  let lastX = null, lastZ = null, stride = 0
  g.userData.animate = (t) => {
    if (lastX !== null) stride += Math.hypot(g.position.x - lastX, g.position.z - lastZ) * 5.5
    lastX = g.position.x; lastZ = g.position.z
    const swing = Math.sin(stride) * 0.6
    legs[0].rotation.x = swing; legs[1].rotation.x = -swing
    arms.forEach((a, i) => { a.rotation.x = -Math.PI / 2 + 0.15 + Math.sin(t * 2.2 + i * 1.3) * 0.08 })
    head.rotation.z = Math.sin(t * 1.3) * 0.06
  }
  return g
}

// ── the game ──
// meta: { id, name, seed, mode, type, genMods, mods, legacy? }   panorama: just a pretty background
export default function Game({ meta, settings, panorama = false, onQuit, onSettings }) {
  const mountRef = useRef(null)
  const creative = meta.mode === 'creative'
  const [locked, setLocked] = useState(false)
  const [inventory, setInventory] = useState(freshInventory)
  const [selected, setSelected] = useState(0)
  const [hp, setHp] = useState(PLAYER_MAX_HP)
  const [miningProgress, setMiningProgress] = useState(null)
  const [craftingOpen, setCraftingOpen] = useState(false)
  const [nearFurnace, setNearFurnace] = useState(false)
  const [isNight, setIsNight] = useState(false)
  const [toast, setToast] = useState(null)
  const [panel, setPanel] = useState('pause') // 'pause' | 'mods' | 'settings' | null
  const [mods, setMods] = useState(() => ({ ...(meta.mods || {}) }))
  const [debug, setDebug] = useState(null)
  const [hud, setHud] = useState({ flying: false, under: false })
  const [started, setStarted] = useState(false)

  const selectedRef = useRef(0), inventoryRef = useRef(freshInventory()), hpRef = useRef(PLAYER_MAX_HP)
  const craftingOpenRef = useRef(false), modsRef = useRef(mods), settingsRef = useRef(settings), debugOnRef = useRef(false)
  useEffect(() => { selectedRef.current = selected }, [selected])
  useEffect(() => { inventoryRef.current = inventory }, [inventory])
  useEffect(() => { hpRef.current = hp }, [hp])
  useEffect(() => { craftingOpenRef.current = craftingOpen }, [craftingOpen])
  useEffect(() => { settingsRef.current = settings; applySettingsRef.current?.() }, [settings])
  const actionsRef = useRef({})
  const applySettingsRef = useRef(null)

  const itemsFor = (inv) => creative ? CREATIVE_ITEMS : Object.keys(ITEM_META).filter(id => ALWAYS_VISIBLE_ITEMS.includes(id) || (inv[id] || 0) > 0)
  const visibleItems = itemsFor(inventory)
  useEffect(() => { if (visibleItems.length > 0 && selected >= visibleItems.length) setSelected(visibleItems.length - 1) }, [visibleItems.length]) // eslint-disable-line react-hooks/exhaustive-deps

  function showToast(text) { setToast(text) }
  function craftRecipe(recipe) {
    if (recipe.needsFurnace && !nearFurnace) return
    if (!canCraft(inventoryRef.current, recipe)) return
    setInventory(inv => craft(inv, recipe))
    showToast(`Crafted ${ITEM_META[recipe.output.item]?.label || recipe.output.item}`)
  }
  function toggleMod(id) {
    const next = { ...modsRef.current, [id]: !modsRef.current[id] }
    modsRef.current = next; setMods(next)
    actionsRef.current.modsChanged?.(id)
    if (!panorama) saveWorldMeta({ ...meta, mods: next, played: Date.now(), legacy: undefined, legacyPending: undefined })
  }

  useEffect(() => {
    const mount = mountRef.current
    const scene = new THREE.Scene()
    scene.background = DAY_SKY.clone()
    scene.fog = new THREE.Fog(DAY_SKY.getHex(), 30, 80)
    const camera = new THREE.PerspectiveCamera(settings.fov, mount.clientWidth / mount.clientHeight, 0.08, 600)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mount.appendChild(renderer.domElement)
    const hemi = new THREE.HemisphereLight(0xffffff, 0x4a6b3a, 0.9); scene.add(hemi)
    const ambient = new THREE.AmbientLight(0xffffff, 0.35); scene.add(ambient)
    const sun = new THREE.DirectionalLight(0xfff3d6, 1.15)
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 200 })
    scene.add(sun); scene.add(sun.target)

    // ── the world: load what you changed, everything else grows from the seed ──
    const world = createWorld({ seed: meta.seed, type: meta.type, genMods: meta.genMods || {} })
    const saved = panorama ? null : loadWorldData(meta.id)
    if (saved) for (const [k, c] of saved.chunks) { world.chunks.set(k, c); world.modified.add(k) }
    if (meta.legacy && !saved) {
      // bring the old 64×28×64 world over, lifted up to the new ground level
      const L = meta.legacy, [SX, SY, SZ] = L.sizes
      for (let y = 0; y < SY; y++) for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) { const id = L.blocks[(y * SZ + z) * SX + x]; setBlock(world, x, y + LEGACY_LIFT, z, id === 0 && y === 0 ? BLOCK.BEDROCK : id) }
      for (let y = SY + LEGACY_LIFT; y < SIZE_Y; y++) for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) setBlock(world, x, y, z, BLOCK.AIR)
      world.dirty.clear()
    }
    const st0 = saved?.state || (meta.legacy && !saved ? meta.legacy.state : null)

    const atlasTex = new THREE.CanvasTexture(makeAtlasCanvas({ candy: !!modsRef.current.candy }))
    const setupTex = (t) => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace }
    setupTex(atlasTex)
    const terrainMaterial = new THREE.MeshStandardMaterial({ map: atlasTex, vertexColors: true, roughness: 1, metalness: 0 })
    const waterMaterial = new THREE.MeshStandardMaterial({ map: atlasTex, vertexColors: true, roughness: 0.3, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide })

    // ── chunk meshes, built a few at a time as you move ──
    const meshes = new Map() // key → { solid, water }
    const toGeo = (d) => { if (!d.indices.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.positions, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.normals, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.colors, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uvs, 2)); g.setIndex(d.indices); return g }
    function dropMesh(k) { const m = meshes.get(k); if (!m) return; for (const part of [m.solid, m.water]) if (part) { scene.remove(part); part.geometry.dispose() } meshes.delete(k) }
    function buildMesh(cx, cz) {
      const k = chunkKey(cx, cz); dropMesh(k)
      const d = buildChunkMesh(world, cx, cz), entry = { solid: null, water: null }
      const sg = toGeo(d.solid); if (sg) { entry.solid = new THREE.Mesh(sg, terrainMaterial); entry.solid.castShadow = entry.solid.receiveShadow = true; scene.add(entry.solid) }
      const wg = toGeo(d.water); if (wg) { entry.water = new THREE.Mesh(wg, waterMaterial); entry.water.renderOrder = 1; scene.add(entry.water) }
      meshes.set(k, entry)
    }
    function updateChunks(px, pz, budgetMs) {
      const R = panorama ? 4 : settingsRef.current.renderDistance, pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK), t0 = performance.now()
      for (const k of world.dirty) { if (meshes.has(k)) { const [a, b] = k.split(',').map(Number); buildMesh(a, b) } }
      world.dirty.clear()
      const want = []
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (a * a + b * b <= R * R + 1 && !meshes.has(chunkKey(pcx + a, pcz + b))) want.push([a * a + b * b, pcx + a, pcz + b])
      want.sort((p, q) => p[0] - q[0])
      for (const [, cx, cz] of want) { if (performance.now() - t0 > budgetMs) break; buildMesh(cx, cz) }
      for (const k of [...meshes.keys()]) { const [a, b] = k.split(',').map(Number); if ((a - pcx) ** 2 + (b - pcz) ** 2 > (R + 1.5) ** 2) dropMesh(k) }
      // forget far-away chunk data we never changed (it can be regrown from the seed)
      if (world.chunks.size > (2 * R + 8) ** 2) for (const k of [...world.chunks.keys()]) { if (world.modified.has(k)) continue; const [a, b] = k.split(',').map(Number); if ((a - pcx) ** 2 + (b - pcz) ** 2 > (R + 4) ** 2) world.chunks.delete(k) }
    }

    const highlight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x111111 }))
    highlight.visible = false; scene.add(highlight)

    // ── player ──
    const spawn = findSpawn(world)
    const player = st0?.player ? { ...st0.player } : { ...spawn }
    const velocity = { y: 0 }
    let yaw = st0?.yaw ?? 0.6, pitch = st0?.pitch ?? -0.12, onGround = false, flying = !!st0?.flying && creative
    let timeOfDay = st0?.timeOfDay ?? 10
    if (st0) {
      const inv = st0.inventory || freshInventory()
      inventoryRef.current = inv; setInventory(inv)
      selectedRef.current = st0.selected || 0; setSelected(st0.selected || 0)
      hpRef.current = st0.hp ?? PLAYER_MAX_HP; setHp(st0.hp ?? PLAYER_MAX_HP)
    }
    // make sure the ground under you exists before the first frame
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) getChunk(world, Math.floor(player.x / CHUNK) + a, Math.floor(player.z / CHUNK) + b)
    if (collidesBox(world, player.x, player.y, player.z, PLAYER_HALF_W, PLAYER_HEIGHT)) player.y = groundHeightBelow(world, player.x, player.z, SIZE_Y - 1)
    camera.rotation.order = 'YXZ'
    camera.position.set(player.x, player.y + EYE_HEIGHT, player.z)
    updateChunks(player.x, player.z, panorama ? 400 : 250)

    // ── mobs ──
    let mobEntities = [], mobSpawnTimer = MOB_SPAWN_INTERVAL
    const removeMobEntity = (entity) => { scene.remove(entity.mesh); mobEntities = mobEntities.filter(e => e !== entity) }

    // ── rainbow trail mod ──
    const sparkles = []
    const sparkleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18)

    // ── saving ──
    let saveTimer = null
    const snapshot = () => ({ player: { x: player.x, y: player.y, z: player.z }, yaw, pitch, inventory: inventoryRef.current, selected: selectedRef.current, hp: hpRef.current, timeOfDay, flying })
    function saveNow() {
      if (panorama) return
      const ok = saveWorldData(meta.id, world, snapshot())
      saveWorldMeta({ ...meta, mods: modsRef.current, played: Date.now(), legacy: undefined, legacyPending: undefined })
      if (!ok) showToast('⚠️ Could not save — your browser storage is full!')
    }
    function scheduleSave() { if (saveTimer) clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, SAVE_DEBOUNCE_MS) }
    if (meta.legacy && !saved) { meta.legacy.done?.(); saveNow() }

    const currentVisibleItems = () => itemsFor(inventoryRef.current)
    const selectedItemId = () => currentVisibleItems()[selectedRef.current]

    // ── input ──
    const keys = new Set()
    let leftDown = false, lastSpace = 0
    const DIGIT_SLOT = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8 }
    const isLocked = () => document.pointerLockElement === renderer.domElement
    function toggleCrafting(open) { craftingOpenRef.current = open; setCraftingOpen(open); if (open && isLocked()) document.exitPointerLock() }
    function onKeyDown(e) {
      if (panorama) return
      keys.add(e.code)
      if (e.code === 'Space') {
        e.preventDefault()
        const now = performance.now()
        if (creative && !e.repeat && now - lastSpace < 300) { flying = !flying; velocity.y = 0; showToast(flying ? '🕊️ Flying (Space up, Shift down)' : 'Walking') }
        if (!e.repeat) lastSpace = now
      }
      if (e.code === 'F3') { e.preventDefault(); debugOnRef.current = !debugOnRef.current; if (!debugOnRef.current) setDebug(null) }
      if (e.code === 'KeyC' && !creative) { toggleCrafting(!craftingOpenRef.current); return }
      if (craftingOpenRef.current) return
      if (e.code in DIGIT_SLOT) { const i = DIGIT_SLOT[e.code]; if (i < currentVisibleItems().length) { selectedRef.current = i; setSelected(i) } }
    }
    const onKeyUp = (e) => keys.delete(e.code)
    window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp)
    function onWheel(e) { if (!isLocked()) return; const n = currentVisibleItems().length; if (!n) return; const i = (selectedRef.current + (e.deltaY > 0 ? 1 : n - 1)) % n; selectedRef.current = i; setSelected(i) }
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true })
    function onMouseMove(e) { if (!isLocked()) return; const s = 0.0022 * settingsRef.current.sensitivity; yaw -= e.movementX * s; pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch - e.movementY * s)) }
    document.addEventListener('mousemove', onMouseMove)
    function lock() { if (panorama || craftingOpenRef.current) return; const req = renderer.domElement.requestPointerLock?.(); if (req?.catch) req.catch(() => {}) }
    renderer.domElement.addEventListener('click', () => { if (!isLocked()) lock() })
    function onLockChange() { const l = isLocked(); setLocked(l); if (l) { setPanel(null); setStarted(true) } else if (!craftingOpenRef.current) { setPanel(p => p || 'pause'); keys.clear(); leftDown = false; saveNow() } }
    document.addEventListener('pointerlockchange', onLockChange)

    const aimDir = new THREE.Vector3()
    const currentAim = () => { camera.getWorldDirection(aimDir); return aimDir }
    function overlapsPlayer(px, py, pz) { return px < player.x + PLAYER_HALF_W && px + 1 > player.x - PLAYER_HALF_W && pz < player.z + PLAYER_HALF_W && pz + 1 > player.z - PLAYER_HALF_W && py < player.y + PLAYER_HEIGHT && py + 1 > player.y }

    let miningTarget = null, miningElapsed = 0, attackCooldown = 0
    function resetMining() { miningTarget = null; miningElapsed = 0; setMiningProgress(null) }
    function finishBreak(x, y, z, block) {
      setBlock(world, x, y, z, BLOCK.AIR)
      // water next door flows into the hole you made (one simple step)
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) if (getBlock(world, x + dx, y + dy, z + dz) === BLOCK.WATER) { setBlock(world, x, y, z, BLOCK.WATER); break }
      scheduleSave()
      if (creative) return
      const drop = BLOCK_DROP[block]
      if (drop != null && pickaxeTierOf(selectedItemId()) >= (BLOCK_REQUIRED_TIER[block] || 0)) { setInventory(inv => addItem(inv, drop, 1)); showToast(`+1 ${ITEM_META[drop]?.label || drop}`) }
    }
    function tryPlace() {
      const hit = raycastVoxels(world, camera.position, currentAim(), REACH)
      if (!hit.hit) return
      const px = hit.x + hit.normal.x, py = hit.y + hit.normal.y, pz = hit.z + hit.normal.z
      const itemId = selectedItemId(), blockName = itemId && PLACEABLE_ITEM_BLOCK[itemId]
      if (!blockName) return
      if (!creative && (inventoryRef.current[itemId] || 0) <= 0) return
      const there = getBlock(world, px, py, pz)
      if (there !== BLOCK.AIR && there !== BLOCK.WATER) return
      if (overlapsPlayer(px, py, pz) || py >= SIZE_Y) return
      setBlock(world, px, py, pz, BLOCK[blockName.toUpperCase()])
      scheduleSave()
      if (!creative) setInventory(inv => removeItem(inv, itemId, 1))
    }
    function onMouseDown(e) {
      if (!isLocked() || craftingOpenRef.current) return
      if (e.button === 0) {
        const mobHit = raycastMobs(mobEntities.map(en => en.mob), camera.position, currentAim(), REACH)
        if (mobHit && attackCooldown <= 0) {
          damageMob(mobHit, creative ? 99 : swordDamageOf(selectedItemId())); attackCooldown = ATTACK_COOLDOWN
          if (!mobHit.alive) { const en = mobEntities.find(x => x.mob === mobHit); if (en) removeMobEntity(en); showToast('Shambler defeated') }
          return
        }
        leftDown = true
      } else if (e.button === 2) tryPlace()
    }
    const onMouseUp = (e) => { if (e.button === 0) { leftDown = false; resetMining() } }
    const onContextMenu = (e) => e.preventDefault()
    renderer.domElement.addEventListener('mousedown', onMouseDown); window.addEventListener('mouseup', onMouseUp); renderer.domElement.addEventListener('contextmenu', onContextMenu)

    function respawnPlayer() { Object.assign(player, findSpawn(world)); velocity.y = 0; hpRef.current = PLAYER_MAX_HP; setHp(PLAYER_MAX_HP); showToast('You respawned.') }
    actionsRef.current = {
      lock, save: saveNow,
      resetSpawn() { Object.assign(player, findSpawn(world)); velocity.y = 0; showToast('Teleported to spawn.') },
      modsChanged(id) {
        if (id === 'candy') { const old = terrainMaterial.map; const t = new THREE.CanvasTexture(makeAtlasCanvas({ candy: !!modsRef.current.candy })); setupTex(t); terrainMaterial.map = t; waterMaterial.map = t; terrainMaterial.needsUpdate = waterMaterial.needsUpdate = true; old.dispose() }
        if (id === 'peaceful' && modsRef.current.peaceful) for (const en of mobEntities.slice()) removeMobEntity(en)
      },
    }
    applySettingsRef.current = () => { camera.fov = settingsRef.current.fov; camera.updateProjectionMatrix(); renderer.shadowMap.enabled = settingsRef.current.shadows; sun.castShadow = settingsRef.current.shadows }
    applySettingsRef.current()

    // ── game loop ──
    const clock = new THREE.Clock()
    let raf, furnaceCheckTimer = 0, hudTimer = 0, autoSave = 15, panoAngle = Math.random() * 6, fpsN = 0, fpsT = 0, fps = 0
    const panoCenter = { ...spawn }
    function tick() {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(clock.getDelta(), 0.1)
      const M = modsRef.current
      const active = isLocked() && !craftingOpenRef.current
      if (attackCooldown > 0) attackCooldown -= dt
      fpsN++; fpsT += dt; if (fpsT > 0.5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0 }

      if (panorama) {
        // slowly circle over the land
        panoAngle += dt * 0.05
        const r = 22, cxp = panoCenter.x + Math.cos(panoAngle) * r, czp = panoCenter.z + Math.sin(panoAngle) * r
        const gy = Math.max(groundHeightBelow(world, cxp, czp, SIZE_Y - 1), 24)
        camera.position.set(cxp, Math.max(camera.position.y * 0.98 + (gy + 14) * 0.02, gy + 6), czp)
        camera.lookAt(panoCenter.x, panoCenter.y + 4, panoCenter.z)
        updateChunks(camera.position.x, camera.position.z, 6)
        scene.fog.near = 30; scene.fog.far = 4 * CHUNK - 4
        renderer.render(scene, camera); return
      }

      const inWaterAt = (y) => getBlock(world, player.x, y, player.z) === BLOCK.WATER
      const swimming = !flying && inWaterAt(player.y + 0.4)
      if (active) {
        const fwd = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, right = { x: Math.cos(yaw), z: -Math.sin(yaw) }
        let mx = 0, mz = 0
        if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += fwd.x; mz += fwd.z }
        if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= fwd.x; mz -= fwd.z }
        if (keys.has('KeyD') || keys.has('ArrowRight')) { mx += right.x; mz += right.z }
        if (keys.has('KeyA') || keys.has('ArrowLeft')) { mx -= right.x; mz -= right.z }
        const len = Math.hypot(mx, mz); if (len > 0) { mx /= len; mz /= len }
        const sprint = (keys.has('ShiftLeft') || keys.has('ControlLeft')) && !flying ? 1.35 : 1
        const speed = MOVE_SPEED * (M.speedy ? 2 : 1) * (flying ? 2.2 : swimming ? 0.55 : sprint)
        const moved = moveWithStep(world, player, mx * speed * dt, mz * speed * dt, PLAYER_HALF_W, PLAYER_HEIGHT, flying ? 0 : STEP_HEIGHT)
        player.x = moved.x; player.y = moved.y; player.z = moved.z
        if (keys.has('Space') && onGround && !flying) { velocity.y = JUMP_SPEED * (M.moon ? 1.55 : 1); onGround = false }
      }
      // vertical movement: flying, swimming, jetpack, or plain old gravity
      if (flying) {
        const want = active ? ((keys.has('Space') ? 1 : 0) - (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0)) * 9 : 0
        velocity.y += (want - velocity.y) * Math.min(1, dt * 8)
      } else if (swimming) {
        velocity.y += (active && keys.has('Space') ? 14 : -6) * dt; velocity.y = Math.max(-2.5, Math.min(3.5, velocity.y))
      } else {
        velocity.y -= GRAVITY * (M.moon ? 0.35 : 1) * dt
        if (M.jetpack && active && keys.has('Space') && !onGround) velocity.y = Math.min(7, velocity.y + 34 * dt)
        velocity.y = Math.max(velocity.y, MAX_FALL_SPEED * (M.moon ? 0.4 : 1))
      }
      const newY = player.y + velocity.y * dt
      if (velocity.y <= 0) {
        const groundY = groundHeightBelow(world, Math.floor(player.x), Math.floor(player.z), player.y + 0.01)
        if (newY <= groundY) { player.y = groundY; velocity.y = 0; onGround = true; if (flying && creative && active && !keys.has('ShiftLeft')) { /* hovering on the ground */ } } else { player.y = newY; onGround = false }
      } else if (collidesBox(world, player.x, newY, player.z, PLAYER_HALF_W, PLAYER_HEIGHT)) velocity.y = 0
      else { player.y = Math.min(SIZE_Y + 20, newY); onGround = false }
      if (player.y < -10) respawnPlayer()

      camera.position.set(player.x, player.y + EYE_HEIGHT, player.z)
      camera.rotation.set(pitch, yaw, 0)

      // ── mining ──
      if (active) {
        const hit = raycastVoxels(world, camera.position, currentAim(), REACH)
        if (hit.hit) { highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5); highlight.visible = true } else highlight.visible = false
        if (leftDown) {
          if (!hit.hit) resetMining()
          else {
            const block = getBlock(world, hit.x, hit.y, hit.z)
            if (block === BLOCK.BEDROCK && !creative) resetMining()
            else if (!miningTarget || miningTarget.x !== hit.x || miningTarget.y !== hit.y || miningTarget.z !== hit.z) { miningTarget = { x: hit.x, y: hit.y, z: hit.z, block }; miningElapsed = 0 }
            else {
              miningElapsed += dt
              const need = creative || M.instamine ? 0.06 : miningTimeFor(block, pickaxeTierOf(selectedItemId()))
              setMiningProgress(Math.min(1, miningElapsed / need))
              if (miningElapsed >= need) { finishBreak(hit.x, hit.y, hit.z, block); resetMining(); if (creative) miningElapsed = -0.12 }
            }
          }
        }
      } else { highlight.visible = false; if (leftDown) resetMining() }

      // ── day & night ──
      timeOfDay = (timeOfDay + dt) % CYCLE_LENGTH
      const dayFactor = dayFactorAt(timeOfDay), light = M.nightvision ? Math.max(0.75, dayFactor) : dayFactor
      const nightNow = dayFactor < 0.4
      setIsNight(p => (p === nightNow ? p : nightNow))
      const under = getBlock(world, camera.position.x, camera.position.y, camera.position.z) === BLOCK.WATER
      const sky = NIGHT_SKY.clone().lerp(DAY_SKY, dayFactor)
      const fogCol = under ? WATER_FOG.clone().multiplyScalar(0.35 + light * 0.65) : sky
      scene.background = fogCol; scene.fog.color.copy(fogCol)
      const R = settingsRef.current.renderDistance
      scene.fog.near = under ? 1 : R * CHUNK * 0.5; scene.fog.far = under ? 14 : R * CHUNK - 2
      sun.intensity = 0.15 + light; hemi.intensity = 0.25 + light * 0.65; ambient.intensity = 0.12 + light * 0.23
      sun.position.set(player.x + 40, player.y + 60, player.z + 20); sun.target.position.set(player.x, player.y, player.z)

      updateChunks(player.x, player.z, 7)

      furnaceCheckTimer -= dt
      if (furnaceCheckTimer <= 0) { furnaceCheckTimer = 0.25; const near = isBlockNearby(world, player.x, player.y, player.z, BLOCK.FURNACE, FURNACE_RANGE); setNearFurnace(p => (p === near ? p : near)) }

      // ── shamblers ──
      mobSpawnTimer -= dt
      const ground = (x, z, fromY) => groundHeightBelow(world, Math.floor(x), Math.floor(z), fromY)
      if (mobSpawnTimer <= 0) {
        mobSpawnTimer = MOB_SPAWN_INTERVAL
        if (!M.peaceful && !creative) { const sp = trySpawnMob(ground, player, mobEntities.length, nightNow); if (sp && getBlock(world, sp.x, sp.y, sp.z) !== BLOCK.WATER) { const mesh = makeMobMesh(); scene.add(mesh); mobEntities.push({ mob: sp, mesh }) } }
      }
      for (const en of mobEntities.slice()) {
        stepMob(en.mob, ground, player, dt)
        if (Math.hypot(en.mob.x - player.x, en.mob.z - player.z) > MOB_DESPAWN_RANGE) { removeMobEntity(en); continue }
        if (!creative && mobTouchesPlayer(en.mob, player)) { hpRef.current = Math.max(0, hpRef.current - MOB_CONTACT_DAMAGE); setHp(hpRef.current); if (hpRef.current <= 0) respawnPlayer() }
        en.mesh.position.set(en.mob.x, en.mob.y, en.mob.z); en.mesh.rotation.y = Math.atan2(player.x - en.mob.x, player.z - en.mob.z); en.mesh.userData.animate?.(performance.now() / 1000)
      }

      // ── rainbow trail ──
      if (M.rainbow && (Math.abs(velocity.y) > 0.5 || keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD')) && active) {
        const m = new THREE.Mesh(sparkleGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL((performance.now() / 1500) % 1, 1, 0.6), transparent: true }))
        m.position.set(player.x + (Math.random() - 0.5) * 0.6, player.y + 0.3 + Math.random() * 0.6, player.z + (Math.random() - 0.5) * 0.6); scene.add(m); sparkles.push({ m, t: 0 })
      }
      for (let i = sparkles.length - 1; i >= 0; i--) { const s = sparkles[i]; s.t += dt; s.m.position.y += dt * 0.6; s.m.rotation.y += dt * 3; s.m.material.opacity = 1 - s.t / 1.6; if (s.t > 1.6) { scene.remove(s.m); s.m.material.dispose(); sparkles.splice(i, 1) } }

      autoSave -= dt; if (autoSave <= 0) { autoSave = 15; saveNow() }
      hudTimer -= dt
      if (hudTimer <= 0) {
        hudTimer = 0.2
        setHud(h => (h.flying === flying && h.under === under ? h : { flying, under }))
        if (debugOnRef.current) { const info = columnInfo(world, Math.floor(player.x), Math.floor(player.z)); setDebug({ x: player.x.toFixed(1), y: player.y.toFixed(1), z: player.z.toFixed(1), chunk: `${Math.floor(player.x / CHUNK)}, ${Math.floor(player.z / CHUNK)}`, biome: BIOME_NAMES[info.biome], loaded: meshes.size, fps, seed: meta.seed }) }
      }
      renderer.render(scene, camera)
    }
    tick()

    function onResize() { camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(mount.clientWidth, mount.clientHeight) }
    window.addEventListener('resize', onResize)
    const onVis = () => { if (document.visibilityState === 'hidden') saveNow() }
    document.addEventListener('visibilitychange', onVis)
    if (!panorama) window.__omk = { world, player, get flying() { return flying }, setFlying: (f) => { flying = f } } // handy for testing

    return () => {
      cancelAnimationFrame(raf); if (saveTimer) clearTimeout(saveTimer); saveNow()
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('resize', onResize); window.removeEventListener('mouseup', onMouseUp)
      document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('pointerlockchange', onLockChange); document.removeEventListener('visibilitychange', onVis)
      if (isLocked()) document.exitPointerLock()
      for (const k of [...meshes.keys()]) dropMesh(k)
      renderer.dispose(); renderer.forceContextLoss(); mount.removeChild(renderer.domElement)
      if (window.__omk?.world === world) delete window.__omk
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 2600); return () => clearTimeout(id) }, [toast])

  if (panorama) return <div ref={mountRef} className={styles.canvasWrap} style={{ cursor: 'default' }} />
  const quit = () => { actionsRef.current.save?.(); onQuit() }
  return (
    <div className={styles.wrapper}>
      <div ref={mountRef} className={styles.canvasWrap} />
      {hud.under && <div className={styles.underwater} />}
      <div className={styles.hud}>
        <div className={styles.counter}>🌍 {meta.name}{creative ? ' · Creative' : ''}</div>
        {!creative && <div className={styles.hpRow}><span className={styles.hpLabel}>❤️ HP</span><div className={styles.hpBar}><div className={styles.hpFill} style={{ width: `${(hp / PLAYER_MAX_HP) * 100}%` }} /></div></div>}
        <div className={styles.timeOfDay}>{isNight ? '🌙 Night' : '☀️ Day'}{hud.flying ? ' · 🕊️ Flying' : ''}</div>
        {Object.entries(mods).some(([, v]) => v) && <div className={styles.modIcons}>{Object.entries(mods).filter(([, v]) => v).map(([k]) => <span key={k} title={MODS[k]?.name}>{MODS[k]?.emoji}</span>)}</div>}
      </div>
      {debug && <div className={styles.debug}>
        <b>Debug (F3)</b><span>XYZ: {debug.x} / {debug.y} / {debug.z}</span><span>Chunk: {debug.chunk}</span><span>Biome: {debug.biome}</span><span>Chunks drawn: {debug.loaded}</span><span>FPS: {debug.fps}</span><span>Seed: {debug.seed}</span>
      </div>}
      {toast && <div className={styles.toast}>{toast}</div>}
      {miningProgress != null && <div className={styles.miningBarWrap}><div className={styles.miningBarFill} style={{ width: `${miningProgress * 100}%` }} /></div>}
      <div className={styles.hotbar}>
        {visibleItems.slice(0, 12).map((itemId, i) => (
          <button key={itemId} className={`${styles.hotbarSlot}${i === selected ? ' ' + styles.hotbarSlotActive : ''}`} onClick={() => setSelected(i)}>
            <span className={styles.hotbarKey}>{i < 9 ? i + 1 : ''}</span>
            <span className={styles.hotbarSwatch} style={{ background: ITEM_META[itemId].color }} />
            <span className={styles.hotbarLabel}>{ITEM_META[itemId].label}</span>
            <span className={styles.hotbarCount}>{creative ? '∞' : inventory[itemId] || 0}</span>
          </button>
        ))}
      </div>
      {locked && !craftingOpen && <div className={styles.crosshair} />}

      {!locked && !craftingOpen && panel && (
        <div className={styles.overlay} style={{ zIndex: 20, background: 'rgba(0,0,0,0.35)' }}>
          <div className={styles.menuPanel}>
            {panel === 'pause' && <>
              <h1 className={styles.menuTitle}>{started ? 'Paused' : meta.name}</h1>
              <button className={styles.menuBtn} onClick={() => actionsRef.current.lock?.()}>{started ? '▶ Back to Game' : '▶ Click to Play'}</button>
              <button className={styles.menuBtn} onClick={() => setPanel('mods')}>🧩 Mods</button>
              <button className={styles.menuBtn} onClick={() => setPanel('settings')}>⚙️ Settings</button>
              <button className={styles.menuBtn} onClick={() => actionsRef.current.resetSpawn?.()}>📍 Back to Spawn</button>
              <button className={styles.menuBtn} onClick={quit}>💾 Save &amp; Quit to Title</button>
              <p className={styles.controls}>WASD walk · Shift sprint · Space jump{creative ? ' (double-tap to fly)' : ''} · Left click mine/attack · Right click place · 1–9 / wheel pick item{creative ? '' : ' · C craft'} · F3 debug · Esc pause</p>
            </>}
            {panel === 'mods' && <>
              <h1 className={styles.menuTitle}>🧩 Mods</h1>
              <div className={styles.modGrid}>{Object.entries(MODS).map(([id, m]) => m.live ? (
                <button key={id} className={`${styles.modCard} ${mods[id] ? styles.modOn : ''}`} onClick={() => toggleMod(id)}><span className={styles.modEmoji}>{m.emoji}</span><b>{m.name}</b><small>{m.desc}</small><i>{mods[id] ? 'ON' : 'OFF'}</i></button>
              ) : (
                <div key={id} className={`${styles.modCard} ${styles.modFixed} ${meta.genMods?.[id] ? styles.modOn : ''}`}><span className={styles.modEmoji}>{m.emoji}</span><b>{m.name}</b><small>{m.desc}</small><i>{meta.genMods?.[id] ? 'ON (this world)' : 'set when creating a world'}</i></div>
              ))}</div>
              <button className={styles.menuBtn} onClick={() => setPanel('pause')}>← Back</button>
            </>}
            {panel === 'settings' && <>
              <h1 className={styles.menuTitle}>⚙️ Settings</h1>
              <SettingsForm settings={settings} onChange={onSettings} />
              <button className={styles.menuBtn} onClick={() => setPanel('pause')}>← Back</button>
            </>}
          </div>
        </div>
      )}

      {craftingOpen && (
        <div className={styles.craftingOverlay}>
          <div className={styles.craftingPanel}>
            <h2 className={styles.craftingTitle}>Crafting</h2>
            {!nearFurnace && <p className={styles.craftingHint}>Stand near a furnace to smelt ore.</p>}
            <div className={styles.recipeList}>
              {RECIPES.map(r => {
                const lockedR = r.needsFurnace && !nearFurnace, has = canCraft(inventory, r)
                return <button key={r.id} className={styles.recipeRow} disabled={!has || lockedR} onClick={() => craftRecipe(r)}><span className={styles.recipeLabel}>{r.label}</span><span className={styles.recipeInputs}>{r.inputs.map(inp => `${inp.count} ${ITEM_META[inp.item]?.label || inp.item}`).join(' + ')}{lockedR ? ' (needs furnace)' : ''}</span></button>
              })}
            </div>
            <button className={styles.craftingClose} onClick={() => { setCraftingOpen(false); craftingOpenRef.current = false; actionsRef.current.lock?.() }}>Close (C)</button>
          </div>
        </div>
      )}
    </div>
  )
}

export function SettingsForm({ settings, onChange }) {
  const set = (k, v) => onChange({ ...settings, [k]: v })
  return (
    <div className={styles.settings}>
      <label>Render distance: <b>{settings.renderDistance} chunks</b><input type="range" min={2} max={8} value={settings.renderDistance} onChange={e => set('renderDistance', +e.target.value)} /><small>Further = see more, but slower.</small></label>
      <label>Field of view: <b>{settings.fov}°</b><input type="range" min={55} max={100} value={settings.fov} onChange={e => set('fov', +e.target.value)} /></label>
      <label>Mouse sensitivity: <b>{settings.sensitivity.toFixed(1)}×</b><input type="range" min={0.3} max={2.5} step={0.1} value={settings.sensitivity} onChange={e => set('sensitivity', +e.target.value)} /></label>
      <label className={styles.check}><input type="checkbox" checked={settings.shadows} onChange={e => set('shadows', e.target.checked)} /> Shadows</label>
    </div>
  )
}
