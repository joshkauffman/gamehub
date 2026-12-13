// ── Wizard Wars: the battle (real time, 3D) ──────────────────────────────
// FIRST PERSON: you explore a whole land through your wizard's eyes. WASD to
// walk, the mouse to look, click to cast whatever two magics you mixed (press
// two number keys), SPACE to jump, SHIFT to dodge, right mouse for a shield.
// Monster camps, treasure chests, a hidden spell book… and the boss lair.
import * as THREE from 'three'
import { ELEMENTS, ENEMIES, BOSSES, makeSpell, mixKey, SPECIALS, HAT_LINES } from './data.js'
import { makeWizard, makeEnemy, makeEvilWizard, makeBoss, makePet, makeShot, makeWorld, makeChest, glowSprite, glowTexture, setStaffGlow } from './models.js'
import { sfx, audio } from './sound.js'

const R = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const SHOT_COLOR = { arrow: 0xd8c8a0, snowball: 0xffffff, ice: 0x7ad8ff, poison: 0x8aff4a, fire: 0xff6a1a, shadow: 0xa05aff, axe: 0xc0c8d0, rock: 0x9a9488 }

// ── little text pictures (damage numbers, status icons) ──
const texCache = new Map()
function textTex(text, color = '#fff', px = 64) {
  const key = text + color + px
  if (texCache.has(key)) return texCache.get(key)
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = `900 ${px}px system-ui, sans-serif`
  const w = Math.ceil(x.measureText(text).width) + 16; c.width = w; c.height = px + 20
  x.font = `900 ${px}px system-ui, sans-serif`; x.textBaseline = 'middle'; x.lineWidth = px / 7; x.strokeStyle = 'rgba(0,0,0,0.85)'; x.strokeText(text, 8, c.height / 2); x.fillStyle = color; x.fillText(text, 8, c.height / 2)
  const t = new THREE.CanvasTexture(c); t.userData = { aspect: w / c.height }; texCache.set(key, t); return t
}
function textSprite(text, color, h) { const t = textTex(text, color); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(h * t.userData.aspect, h, 1); s.renderOrder = 10; return s }
const barTex = (() => { let t; return () => { if (!t) { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); t = new THREE.CanvasTexture(c) } return t } })()

export function createBattle(mount, opts) {
  const { land, stats, equipped, pet: petKind, look, found: found0, onHud, onEvent, training } = opts
  audio()
  const W0 = mount.clientWidth, H0 = mount.clientHeight
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(W0, H0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  mount.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(land.sky); scene.fog = new THREE.Fog(land.fog, 28, 120)
  const camera = new THREE.PerspectiveCamera(72, W0 / H0, 0.05, 400); camera.rotation.order = 'YXZ'; scene.add(camera)
  scene.add(new THREE.HemisphereLight(0xffffff, land.ground2, 1.2))
  const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(10, 30, 15); scene.add(sun)
  const world = makeWorld(land, { training }); scene.add(world.group)
  const arena = world, ARENA_R = world.radius
  const MAP = { x: 0, z: 0, r: ARENA_R }

  // ── particles ──
  const PN = 2500, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pBase = new Float32Array(PN * 3), pGrav = new Float32Array(PN)
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
  const pMat = new THREE.PointsMaterial({ size: 0.45, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points)
  let pNext = 0; const tmpC = new THREE.Color()
  for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -999
  function burst(x, y, z, color, n = 10, speed = 4, life = 0.6, grav = 0, spread = 1) {
    tmpC.setHex(color)
    for (let k = 0; k < n; k++) {
      const i = pNext; pNext = (pNext + 1) % PN
      pPos[i * 3] = x + R(-0.2, 0.2) * spread; pPos[i * 3 + 1] = y + R(-0.2, 0.2) * spread; pPos[i * 3 + 2] = z + R(-0.2, 0.2) * spread
      const a = Math.random() * Math.PI * 2, e = R(-1, 1), s = speed * R(0.3, 1)
      pVel[i * 3] = Math.cos(a) * Math.sqrt(1 - e * e) * s; pVel[i * 3 + 1] = e * s + grav * -0.2; pVel[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - e * e) * s
      pLife[i] = pMax[i] = life * R(0.6, 1.2); pGrav[i] = grav
      pBase[i * 3] = tmpC.r; pBase[i * 3 + 1] = tmpC.g; pBase[i * 3 + 2] = tmpC.b
    }
  }
  function stepParticles(dt) {
    for (let i = 0; i < PN; i++) {
      if (pLife[i] <= 0) continue
      pLife[i] -= dt
      if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue }
      pVel[i * 3 + 1] -= pGrav[i] * dt
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt
      const k = pLife[i] / pMax[i]; pCol[i * 3] = pBase[i * 3] * k; pCol[i * 3 + 1] = pBase[i * 3 + 1] * k; pCol[i * 3 + 2] = pBase[i * 3 + 2] * k
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true
  }

  // ── floating words ──
  const floats = []
  function floatText(text, x, y, z, color = '#fff', h = 0.7) { const s = textSprite(text, color, h); s.position.set(x + R(-0.3, 0.3), y, z); scene.add(s); floats.push({ s, t: 0, vy: 2.4 }); if (floats.length > 40) { const f = floats.shift(); scene.remove(f.s) } }

  // ── state ──
  const S = {
    t: 0, paused: false, over: false, wave: -1, waveT: 2, boss: null, gold: 0, shake: 0, found: new Set(found0), spell: makeSpell(equipped[0], equipped[1] || equipped[0]), pending: null,
    timers: [], kills: 0, bookIds: [], winT: -1, mouseAim: null, hatT: 8, petT: 1, lastHudT: 0, castCd: 0, bound: MAP, yaw: 0, pitch: -0.05, locked: false, chestsOpen: 0, bossDone: false, alerted: 0,
  }
  if (opts.debug) window.__ww = S
  const dbg = () => { S.enemies = enemies; S.killAll = () => enemies.forEach(e => { if (!e.dead && e.spawnT <= 0) hurtEnemy(e, 99999, null, null) }); S.hurtBoss = (f) => { if (S.boss) hurtEnemy(S.boss, S.boss.max * f, null, null) } }

  // ── you ──
  const P = { x: world.start.x, z: world.start.z, y: 0, vy: 0, vx: 0, vz: 0, face: Math.PI, hp: stats.maxHp, mana: stats.maxMana, dashT: 0, dashCd: 0, inv: 0, shield: false, hurtT: 0, walkT: 0, dead: false }
  const wiz = makeWizard({ robe: look.robe, hat: look.hat, staffGlow: S.spell.color }); scene.add(wiz)
  const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.25, depthWrite: false })); shieldMesh.visible = false; scene.add(shieldMesh)
  const aimRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.65, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })); aimRing.rotation.x = -Math.PI / 2; aimRing.position.y = 0.05; scene.add(aimRing)
  S.player = P
  wiz.visible = false; shieldMesh.material.opacity = 0.12
  const vm = new THREE.Group(); camera.add(vm); vm.position.set(0.4, -0.42, -0.72)
  const vmM = (c) => new THREE.MeshToonMaterial({ color: c })
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.5, 10), vmM(look.robe)); sleeve.rotation.x = -1.2; sleeve.position.set(0.06, -0.12, 0.22); vm.add(sleeve)
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), vmM(0xf2c8a0)); hand.position.set(0, 0, 0); vm.add(hand)
  const staffG = new THREE.Group(); staffG.rotation.set(-0.25, 0, -0.12); vm.add(staffG)
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.95, 8), vmM(0x7a4a2a)); stick.position.y = 0.05; staffG.add(stick)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.12, 8), vmM(0xffd23a)); cap.position.y = 0.55; staffG.add(cap)
  const vmOrbMat = new THREE.MeshBasicMaterial({ color: S.spell.color }); const vmOrb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), vmOrbMat); vmOrb.position.y = 0.66; staffG.add(vmOrb)
  const vmGlow = glowSprite(S.spell.color, 0.26); vmGlow.position.y = 0.66; staffG.add(vmGlow)
  vm.traverse(o => { o.renderOrder = 20; if (o.material) { o.material.depthTest = false; o.material.fog = false } })
  const vmState = { kick: 0, bob: 0 }
  // the boss lair barrier, treasure chests, the hidden spell book
  const chests = (world.chests || []).map(c => { const m = makeChest(); m.position.set(c.x, 0, c.z); m.rotation.y = Math.random() * 6; scene.add(m); return { ...c, model: m, open: false, t: 0 } })
  world.chests.forEach(c => arena.obstacles.push({ x: c.x, z: c.z, r: 0.8 }))

  // ── your pet ──
  const pet = petKind ? { kind: petKind, model: makePet(petKind), x: 1, y: 2, z: 8, t: 0, cd: 2, target: null, mode: 'follow' } : null
  if (pet) scene.add(pet.model)
  const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff6a8a })); tongue.visible = false; scene.add(tongue)

  // ── monsters ──
  const enemies = []
  function spawnEnemy(kind, x, z, opts2 = {}) {
    const def = ENEMIES[kind]
    const model = kind === 'dummy' ? makeEnemy('dummy', def) : def.evil ? makeEvilWizard(def) : makeEnemy(kind, def)
    model.scale.multiplyScalar(def.evil ? def.size * 0.9 : 1)
    model.position.set(x, 0, z); scene.add(model)
    const e = { kind, def, model, x, z, y: 0, vy: 0, kx: 0, kz: 0, hp: def.hp * (opts2.hpMult || 1), max: def.hp * (opts2.hpMult || 1), st: {}, cd: R(0.8, 2), wind: 0, face: 0, r: 0.6 * def.size, boss: false, shieldHp: 0, blinkCd: R(4, 7), hopT: R(0.5, 1.2), spawnT: opts2.instant ? 0 : 0.8, hitT: 0, dead: false, deadT: 0, lastHit: 0 }
    addBars(e)
    if (e.spawnT > 0) { model.visible = false; const ring = portal(x, z, 0x8a4aff); e.portal = ring }
    enemies.push(e); return e
  }
  function spawnBoss(kind) {
    const def = BOSSES[kind]
    const model = makeBoss(kind, def); const x = world.lair.x, z = world.lair.z - 4
    model.position.set(x, 0, z); scene.add(model)
    const e = { kind, def, model, x, z, y: 0, vy: 0, kx: 0, kz: 0, hp: def.hp, max: def.hp, st: {}, cd: 2.5, wind: 0, face: 0, r: 0.75 * def.size, boss: true, move: null, moveT: 0, phase: 1, splits: 0, spawnT: 0, hitT: 0, dead: false, deadT: 0, lastHit: 0, scale0: model.scale.x }
    enemies.push(e); S.boss = e
    S.shake = 1; sfx.roar(); burst(x, 2, z, def.color, 60, 10, 1.2)
    onEvent({ type: 'boss', name: def.name })
    return e
  }
  function addBars(e) {
    const h = e.model.userData.height * (e.def.evil ? e.def.size * 0.9 : e.def.size)
    const bg = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex(), color: 0x1a1a1a, depthTest: false })); bg.center.set(0, 0.5); bg.scale.set(1.2, 0.14, 1); bg.renderOrder = 9
    const fg = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex(), color: 0xff4a4a, depthTest: false })); fg.center.set(0, 0.5); fg.scale.set(1.2, 0.14, 1); fg.renderOrder = 10
    const holder = new THREE.Group(); holder.add(bg, fg); scene.add(holder); bg.position.x = fg.position.x = -0.6
    e.bar = { holder, fg, h: h + 0.5 }
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); icon.scale.set(0.6, 0.6, 1); icon.visible = false; icon.renderOrder = 11; holder.add(icon); icon.position.y = 0.45; e.icon = icon
  }
  function portal(x, z, color) { const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 1.2, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); scene.add(m); return m }

  // ── shots, zones and telegraphs ──
  const shots = [], eShots = [], zones = [], pickups = []
  function spawnProj(o) {
    const mesh = makeShot(o.kind || 'orb', o.color, o.size); mesh.position.set(o.x, o.y ?? 1.2, o.z); scene.add(mesh)
    const p = { y: 1.2, life: 1.2, t: 0, hit: new Set(), pierce: 0, bounce: 0, homing: false, ...o, mesh }
    shots.push(p); return p
  }
  function zone(o) { const z = { t: 0, tick: 0, ...o }; zones.push(z); if (z.mesh) scene.add(z.mesh); return z }
  function disc(x, z, r, color, opacity = 0.35) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z); return m }
  function telegraphCircle(x, z, r, t, onBoom) {
    const g = new THREE.Group(); const fill = disc(0, 0, r, 0xff2a2a, 0.18); fill.position.set(0, 0.08, 0); g.add(fill)
    const grow = disc(0, 0, r, 0xff2a2a, 0.35); grow.position.y = 0.09; g.add(grow); const edge = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r, 40), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.9, depthWrite: false })); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.1; g.add(edge)
    g.position.set(x, 0, z)
    zone({ mesh: g, x, z, life: t, update(zz) { const k = zz.t / t; grow.scale.setScalar(Math.max(0.01, k)) }, end() { onBoom() } })
  }

  // ── hurting things ──
  const elementsOf = (spell) => spell ? spell.elements : []
  function hurtEnemy(e, dmg, spell, from, opt = {}) {
    if (e.dead || e.spawnT > 0) return
    let mult = stats.power
    const els = elementsOf(spell), weak = els.some(x => e.def.weak?.includes(x)), resist = els.some(x => e.def.resist?.includes(x))
    if (weak && !resist) mult *= 1.6; else if (resist && !weak) mult *= 0.45
    if (e.st.weaken > 0) mult *= 1.5
    let amount = Math.max(1, Math.round(dmg * mult))
    if (e.shieldHp > 0) { const ab = Math.min(e.shieldHp, amount); e.shieldHp -= ab; amount -= ab; if (e.shieldHp <= 0 && e.shieldMesh) { scene.remove(e.shieldMesh); e.shieldMesh = null; burst(e.x, 1.4, e.z, 0x9ad8ff, 20, 5) } if (amount <= 0) { floatText('🛡️', e.x, 2.4, e.z, '#9ad8ff', 0.6); return } }
    e.hp -= amount; e.hitT = 0.12; e.lastHit = S.t
    const top = (e.bar?.h || e.model.userData.height * e.def.size) + 0.3
    floatText(String(amount) + (weak && !resist ? '!' : ''), e.x, top, e.z, weak && !resist ? '#ff9a2a' : resist && !weak ? '#9a9aa8' : '#ffe14a', weak && !resist ? 1 : resist && !weak ? 0.55 : 0.75)
    if (weak && !resist) sfx.hit(true); else if (resist && !weak) sfx.resist(); else if (!opt.quiet) sfx.hit(false)
    if (spell) applyFx(e, spell, from, amount)
    if (e.hp <= 0) killEnemy(e)
  }
  function applyFx(e, spell, from, amount) {
    const boss = e.boss
    for (const f of spell.fx) {
      if (f === 'burn') e.st.burn = 3, e.burnDps = Math.max(2, spell.dmg * 0.25)
      else if (f === 'slow') e.st.slow = 3
      else if (f === 'freeze') { if (boss) e.st.slow = 2.5; else e.st.freeze = 1.6 }
      else if (f === 'stun') e.st.stun = boss ? 0.25 : 0.9
      else if (f === 'push' && from) { const dx = e.x - from.x, dz = e.z - from.z, l = Math.hypot(dx, dz) || 1, k = (boss ? 1.5 : 9) * (spell.twist === 'heavy' ? 1.4 : 1); e.kx += dx / l * k; e.kz += dz / l * k }
      else if (f === 'heal') { P.hp = Math.min(stats.maxHp, P.hp + amount * 0.2) }
      else if (f === 'weaken') e.st.weaken = 4
      else if (f === 'root') e.st.root = boss ? 0.6 : 2.5
      else if (f === 'trap' && !boss) e.st.trap = 2.2
      else if (f === 'snack' && !boss) e.st.snack = 2
      else if (f === 'charm' && !boss && e.kind !== 'dummy') e.st.charm = 4.5
    }
    if (spell.twist === 'sweet') P.hp = Math.min(stats.maxHp, P.hp + 1.5)
  }
  function killEnemy(e) {
    e.dead = true; e.deadT = 0.35; S.kills++
    burst(e.x, 1, e.z, e.def.color || 0xffffff, e.boss ? 120 : 24, e.boss ? 12 : 6, e.boss ? 1.6 : 0.8)
    if (e.kind === 'dummy') { e.dead = false; e.hp = e.max; floatText('💥 POOF! (it\'s fine)', e.x, 3, e.z, '#fff', 0.6); return }
    sfx.die()
    if (e.boss) { sfx.boom(); S.shake = 1.2; bossDefeated(e) }
    else {
      for (let i = 0; i < Math.ceil((e.def.gold || 0) / 3); i++) dropCoin(e.x, e.z, 3)
      if (Math.random() < 0.16) pickups.push(makePickup('heart', e.x, e.z))
    }
    if (e.bar) scene.remove(e.bar.holder)
    if (e.shieldMesh) scene.remove(e.shieldMesh)
    if (e.trapMesh) scene.remove(e.trapMesh)
  }
  function dropCoin(x, z, v) { pickups.push(makePickup('coin', x + R(-1, 1), z + R(-1, 1), v)) }
  function makePickup(kind, x, z, v = 0, el) {
    let mesh
    if (kind === 'coin') { mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 16), new THREE.MeshToonMaterial({ color: 0xffd23a })); mesh.rotation.x = Math.PI / 2 }
    else if (kind === 'heart') { mesh = textSprite('💖', '#fff', 0.9) }
    else { mesh = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 1), new THREE.MeshToonMaterial({ color: ELEMENTS[el].color })); mesh.add(b); const pg = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.92), new THREE.MeshToonMaterial({ color: 0xfff6e0 })); pg.position.x = 0.06; mesh.add(pg); const gl = glowSprite(ELEMENTS[el].color, 3); mesh.add(gl); const ic = textSprite(ELEMENTS[el].emoji, '#fff', 0.8); ic.position.y = 1; mesh.add(ic) }
    const g = new THREE.Group(); g.add(mesh); g.position.set(x, 0.6, z); scene.add(g)
    return { kind, x, z, v, el, g, t: 0, vy: kind === 'coin' ? R(4, 7) : 0, y: 0.6 }
  }
  function hurtPlayer(dmg, from) {
    if (P.dead || P.inv > 0 || P.dashT > 0 || S.over) return
    if (P.shield) { dmg *= 0.2; sfx.block(); burst(P.x, 1.3, P.z, 0x9ad8ff, 10, 4) }
    else sfx.hurt()
    P.hp -= dmg; P.inv = 0.45; P.hurtT = 0.25; S.shake = Math.max(S.shake, 0.35)
    floatText('-' + Math.round(dmg), P.x, 3, P.z, '#ff5a5a', 0.7)
    if (from) { const dx = P.x - from.x, dz = P.z - from.z, l = Math.hypot(dx, dz) || 1; P.vx += dx / l * 6; P.vz += dz / l * 6 }
    if (P.hp <= 0) { P.hp = 0; P.dead = true; S.over = true; sfx.lose(); setTimeout(() => onEvent({ type: 'lose', gold: S.gold, kills: S.kills }), 1800) }
  }

  // ── casting ──
  function cast(spell, echo = false) {
    const dir = P.face, ox = P.x + Math.sin(dir) * 0.9 + Math.cos(dir) * 0.25, oz = P.z + Math.cos(dir) * 0.9 - Math.sin(dir) * 0.25
    const aim = S.mouseAim || { x: P.x + Math.sin(dir) * 8, z: P.z + Math.cos(dir) * 8 }
    const dmg = spell.dmg, size = 0.26 * spell.big, color = spell.rainbow ? 0xff6ac8 : spell.color
    const twist = spell.twist, homing = twist === 'homing', pierce = twist === 'pierce' ? 99 : 0, bounce = twist === 'bounce' ? 2 : 0, speedK = (spell.fast ? 1.5 : 1) * (twist === 'floaty' ? 0.6 : 1)
    const base = { spell, color, size, dmg, homing, pierce, bounce, kind: 'orb' }
    const fan = (n, spread, f) => { for (let i = 0; i < n; i++) { const a = dir + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread); f(a, i) } }
    const F = spell.form
    if (F === 'bolt') fan(1 + spell.many, 0.25, (a) => spawnProj({ ...base, x: ox, z: oz, vx: Math.sin(a) * 26 * speedK, vz: Math.cos(a) * 26 * speedK, life: 1.1 }))
    else if (F === 'spray') fan(5 + spell.many, 0.7, (a) => spawnProj({ ...base, size: size * 0.7, dmg: dmg * 0.45, x: ox, z: oz, vx: Math.sin(a) * 22 * speedK, vz: Math.cos(a) * 22 * speedK, life: 0.5, kind: spell.a === 'metal' || spell.b === 'metal' ? 'boulder' : 'orb' }))
    else if (F === 'bubbles') fan(3 + spell.many, 0.6, (a) => spawnProj({ ...base, kind: 'bubble', size: size * 2, x: ox, z: oz, vx: Math.sin(a) * 8 * speedK, vz: Math.cos(a) * 8 * speedK, life: 2.6, wobble: R(0, 6) }))
    else if (F === 'seek') fan(3 + spell.many, 1.2, (a) => spawnProj({ ...base, homing: true, x: ox, z: oz, vx: Math.sin(a) * 12, vz: Math.cos(a) * 12, life: 3 }))
    else if (F === 'bounce') fan(1 + spell.many, 0.3, (a) => spawnProj({ ...base, kind: spell.a === 'earth' || spell.b === 'earth' ? 'boulder' : 'orb', size: size * 1.3, bounce: 3 + bounce, x: ox, z: oz, vx: Math.sin(a) * 20 * speedK, vz: Math.cos(a) * 20 * speedK, life: 1.2, y: 0.8 }))
    else if (F === 'roll') fan(1 + spell.many, 0.3, (a) => spawnProj({ ...base, kind: spell.a === 'cheese' || spell.b === 'cheese' ? 'cheese' : 'boulder', size: size * 2.2, pierce: 3 + pierce, x: ox, z: oz, y: size * 2.2, vx: Math.sin(a) * 15 * speedK, vz: Math.cos(a) * 15 * speedK, life: 1.8, ground: true }))
    else if (F === 'wave') { const p = spawnProj({ ...base, size: size * 1.2, pierce: 99, x: ox, z: oz, vx: Math.sin(dir) * 15 * speedK, vz: Math.cos(dir) * 15 * speedK, life: 1.3, width: 2.6 * spell.big, y: 0.6 }); p.mesh.scale.set(4 * spell.big, 1.2, 1); p.mesh.rotation.y = dir }
    else if (F === 'beam') {
      const p = spawnProj({ ...base, pierce: 99, x: ox, z: oz, vx: Math.sin(dir) * 70, vz: Math.cos(dir) * 70, life: 0.32, size: size * 0.8 })
      const len = 22, beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * spell.big, 0.12 * spell.big, len, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
      beam.position.set(ox + Math.sin(dir) * len / 2, 1.2, oz + Math.cos(dir) * len / 2); beam.rotation.set(Math.PI / 2, 0, -dir); beam.rotation.order = 'YXZ'; beam.rotation.set(Math.PI / 2, dir, 0)
      zone({ mesh: beam, life: 0.25, update(z) { beam.material.opacity = 0.85 * (1 - z.t / 0.25); if (spell.rainbow) beam.material.color.setHSL((S.t * 2) % 1, 1, 0.6) } })
      p.mesh.visible = false
    }
    else if (F === 'orb') fan(1 + spell.many, 0.4, (a, i) => { const dist = Math.min(14, Math.hypot(aim.x - P.x, aim.z - P.z)) + i * 0.5; spawnProj({ ...base, kind: spell.a === 'earth' || spell.b === 'earth' ? 'boulder' : 'orb', size: size * 1.8, x: ox, z: oz, lob: { x0: ox, z0: oz, x1: P.x + Math.sin(a) * dist, z1: P.z + Math.cos(a) * dist, T: 0.65 }, life: 0.65, aoe: 3 * spell.big }) })
    else if (F === 'zap') {
      let from = { x: ox, z: oz }, n = 3 + spell.many, hitSet = new Set()
      let first = null, bestScore = Infinity
      for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.st.charm > 0) continue; const dd = d2(e, P); if (dd > 15) continue; const ang = Math.abs(((Math.atan2(e.x - P.x, e.z - P.z) - dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI); const sc = dd * 0.4 + ang * 8; if (ang < 0.9 && sc < bestScore) { bestScore = sc; first = e } }
      let cur = first
      if (!cur) lightning(from, { x: ox + Math.sin(dir) * 10, z: oz + Math.cos(dir) * 10 }, color)
      while (cur && n-- > 0) { lightning(from, cur, color); hurtEnemy(cur, dmg, spell, from); hitSet.add(cur); from = cur; let nb = null, nd = 7; for (const e of enemies) { if (e.dead || hitSet.has(e) || e.spawnT > 0 || e.st.charm > 0) continue; const dd = d2(e, from); if (dd < nd) { nd = dd; nb = e } } cur = nb }
    }
    else if (F === 'nova') {
      const maxR = 6.5 * spell.big, hitSet = new Set(), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.15, 6, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.set(P.x, 0.6, P.z)
      zone({ mesh: ring, life: 0.4, x: P.x, z: P.z, update(z) { const rr = 0.5 + maxR * z.t / 0.4; ring.scale.setScalar(rr); ring.material.opacity = 0.9 * (1 - z.t / 0.4); if (spell.rainbow) ring.material.color.setHSL((S.t * 2) % 1, 1, 0.6); for (const e of enemies) { if (e.dead || hitSet.has(e) || e.st.charm > 0) continue; if (d2(e, z) < rr + e.r) { hitSet.add(e); hurtEnemy(e, dmg, spell, z) } } } })
      burst(P.x, 0.8, P.z, color, 40, 9, 0.5)
    }
    else if (F === 'rain') {
      const x = aim.x, z = aim.z, rad = 3.5 * spell.big, n = 12 + spell.many * 4
      const area = disc(x, z, rad, color, 0.2)
      zone({ mesh: area, life: 1.7, x, z, update(zz, dt) { zz.tick -= dt; if (zz.tick <= 0) { zz.tick = 1.6 / n; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * rad; spawnProj({ ...base, kind: spell.a === 'earth' || spell.b === 'earth' ? 'boulder' : spell.a === 'cheese' || spell.b === 'cheese' ? 'cheese' : 'orb', size: size * 1.2, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: 9, vx: 0, vz: 0, vy: -22, life: 1, aoe: 1.4, dmg: dmg * 0.5, drop: true }) } } })
    }
    else if (F === 'cloud') {
      const x = aim.x, z = aim.z, rad = 3.6 * spell.big
      const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(R(1, 1.6) * spell.big, 12, 10), new THREE.MeshBasicMaterial({ color: i % 2 ? spell.color : spell.color2, transparent: true, opacity: 0.28, depthWrite: false })); s.position.set(Math.cos(i) * rad * 0.5, R(0.6, 1.6), Math.sin(i) * rad * 0.5); g.add(s) }
      g.position.set(x, 0, z)
      zone({ mesh: g, life: 5, x, z, update(zz, dt) { g.rotation.y += dt * 0.4; zz.tick -= dt; if (zz.tick <= 0) { zz.tick = 0.5; for (const e of enemies) if (!e.dead && !(e.st.charm > 0) && d2(e, zz) < rad + e.r) hurtEnemy(e, dmg * 0.28, spell, null, { quiet: true }); burst(x + R(-rad, rad) * 0.6, 1, z + R(-rad, rad) * 0.6, spell.color, 4, 1, 1) } g.children.forEach(c => c.material.opacity = 0.28 * Math.min(1, (5 - zz.t) * 2)) } })
    }
    else if (F === 'tornado') {
      const rad = 1.7 * spell.big, g = new THREE.Group()
      for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(rad * (1 - i * 0.15), 3.6 * spell.big, 12, 1, true), new THREE.MeshBasicMaterial({ color: i % 2 ? spell.color : spell.color2, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })); c.rotation.x = Math.PI; c.position.y = 1.8 * spell.big; c.scale.setScalar(1 + i * 0.12); g.add(c) }
      const vx = Math.sin(dir) * 5, vz = Math.cos(dir) * 5
      zone({ mesh: g, life: 4, x: ox, z: oz, update(zz, dt) { zz.x += vx * dt; zz.z += vz * dt; const cc = clampIn(zz.x, zz.z, 0); zz.x = cc.x; zz.z = cc.z; g.position.set(zz.x, 0, zz.z); g.children.forEach((c, i) => c.rotation.y += dt * (8 + i * 2)); zz.tick -= dt; burst(zz.x, R(0.3, 3), zz.z, spell.color, 1, 3, 0.4); for (const e of enemies) { if (e.dead || e.st.charm > 0) continue; const dd = d2(e, zz); if (dd < rad + 2 && !e.boss) { e.kx += (zz.x - e.x) * dt * 6; e.kz += (zz.z - e.z) * dt * 6 } } if (zz.tick <= 0) { zz.tick = 0.3; for (const e of enemies) if (!e.dead && !(e.st.charm > 0) && d2(e, zz) < rad + e.r) hurtEnemy(e, dmg * 0.4, spell, zz, { quiet: true }) } } })
    }
    else if (F === 'summon') {
      fan(1 + spell.many, 1.2, (a, i) => {
        const dist = Math.min(10, Math.hypot(aim.x - P.x, aim.z - P.z)), x = P.x + Math.sin(a) * dist + i * 0.8, z = P.z + Math.cos(a) * dist
        const g = new THREE.Group(), stalkM = new THREE.MeshToonMaterial({ color: 0x3aa83a })
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.6 * spell.big, 8), stalkM); stalk.position.y = 0.8 * spell.big; g.add(stalk)
        const headM = new THREE.Mesh(new THREE.SphereGeometry(0.5 * spell.big, 14, 10), new THREE.MeshToonMaterial({ color: spell.color2 })); headM.position.y = 1.8 * spell.big; g.add(headM)
        for (let k = 0; k < 6; k++) { const tth = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), new THREE.MeshToonMaterial({ color: 0xffffff })); tth.position.set(Math.cos(k) * 0.4 * spell.big, 1.8 * spell.big, Math.sin(k) * 0.4 * spell.big + 0.2); g.add(tth) }
        for (let k = 0; k < 4; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), stalkM); lf.scale.set(1, 0.3, 0.6); lf.position.set(Math.cos(k * 1.6) * 0.45, 0.2, Math.sin(k * 1.6) * 0.45); g.add(lf) }
        g.position.set(x, 0, z); g.scale.setScalar(0.01)
        burst(x, 0.5, z, 0x4ad04a, 20, 4)
        zone({ mesh: g, life: 7, x, z, cd: 0.3, update(zz, dt) { g.scale.setScalar(Math.min(1, zz.t * 4)); zz.cd -= dt; let tgt = null, best = 5 * spell.big; for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.st.charm > 0) continue; const dd = d2(e, zz); if (dd < best) { best = dd; tgt = e } } if (tgt) { g.rotation.y = Math.atan2(tgt.x - zz.x, tgt.z - zz.z); if (zz.cd <= 0) { zz.cd = 0.75; headM.position.z = 0.8; setTimeout(() => headM.position.z = 0, 120); hurtEnemy(tgt, dmg * 0.6, spell, zz); burst(tgt.x, 1, tgt.z, spell.color2, 8, 3) } } if (zz.t > 6.5) g.scale.setScalar(Math.max(0.01, (7 - zz.t) * 2)) } })
      })
    }
    // the staff flashes, little sparkles
    burst(ox, 1.6, oz, color, 8, 3, 0.35)
    wiz.userData.armR.rotation.x = -1.2; vmState.kick = 1
    if (!echo) sfx.cast(spell)
    if (twist === 'echo' && !echo) S.timers.push({ t: 0.35, fn: () => cast(spell, true) })
  }
  function lightning(a, b, color) {
    const pts = [], n = 8
    for (let i = 0; i <= n; i++) { const k = i / n; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * k + (i && i < n ? R(-0.5, 0.5) : 0), 1.3 + (i && i < n ? R(-0.4, 0.4) : 0), a.z + (b.z - a.z) * k + (i && i < n ? R(-0.5, 0.5) : 0))) }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true }))
    zone({ mesh: line, life: 0.22, update(z) { line.material.opacity = 1 - z.t / 0.22 } })
    burst(b.x, 1.3, b.z, color, 10, 5, 0.3)
  }
  function explodeAt(x, z, r, dmg, spell, color) {
    burst(x, 0.8, z, color, 30, 8, 0.6); const ring = disc(x, z, r, color, 0.5)
    zone({ mesh: ring, life: 0.3, update(zz) { ring.material.opacity = 0.5 * (1 - zz.t / 0.3); ring.scale.setScalar(0.5 + zz.t / 0.3 * 0.6) } })
    for (const e of enemies) if (!e.dead && !(e.st.charm > 0) && Math.hypot(e.x - x, e.z - z) < r + e.r) hurtEnemy(e, dmg, spell, { x, z }, { quiet: true })
    sfx.boom()
  }
  function shotHit(p, e) {
    const sp = p.spell
    hurtEnemy(e, p.dmg, sp, { x: p.x - (p.vx || 0) * 0.05, z: p.z - (p.vz || 0) * 0.05 })
    p.hit.add(e)
    if (sp.twist === 'explode') explodeAt(p.x, p.z, 2.2, p.dmg * 0.5, sp, sp.color2)
    if (sp.twist === 'shards' && !p.shard) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; const s = spawnProj({ spell: sp, color: sp.color2, size: 0.15, dmg: p.dmg * 0.3, x: p.x, z: p.z, vx: Math.cos(a) * 16, vz: Math.sin(a) * 16, life: 0.4, shard: true, kind: 'orb' }); s.hit.add(e) }
    if (sp.twist === 'linger') thorns(p.x, p.z, sp)
    if (sp.twist === 'stinky') stink(p.x, p.z, sp)
    if (p.bounce > 0) {
      let nb = null, nd = 10; for (const o of enemies) { if (o.dead || p.hit.has(o) || o.spawnT > 0 || o.st.charm > 0) continue; const dd = Math.hypot(o.x - p.x, o.z - p.z); if (dd < nd) { nd = dd; nb = o } }
      if (nb) { p.bounce--; const sp2 = Math.hypot(p.vx, p.vz); const l = nd || 1; p.vx = (nb.x - p.x) / l * sp2; p.vz = (nb.z - p.z) / l * sp2; p.t = 0; p.life = Math.max(p.life, 1); p.vy = 5; sfx.cast({ a: 'bouncy', b: 'bouncy' }); return false }
    }
    if (p.pierce > 0) { p.pierce--; return false }
    return true
  }
  function thorns(x, z, sp) { const m = disc(x, z, 1.6, 0x2a8a2a, 0.45); zone({ mesh: m, life: 3, x, z, update(zz, dt) { zz.tick -= dt; if (zz.tick <= 0) { zz.tick = 0.5; for (const e of enemies) if (!e.dead && !(e.st.charm > 0) && d2(e, zz) < 1.6 + e.r) { hurtEnemy(e, sp.dmg * 0.12, null, null, { quiet: true }); e.st.root = Math.max(e.st.root || 0, e.boss ? 0.2 : 0.6) } } } }) }
  function stink(x, z, sp) { const m = disc(x, z, 2, 0x9ac83a, 0.3); zone({ mesh: m, life: 3, x, z, update(zz, dt) { zz.tick -= dt; if (zz.tick <= 0) { zz.tick = 0.6; burst(x, 0.8, z, 0x9ac83a, 4, 1, 0.8); for (const e of enemies) if (!e.dead && !(e.st.charm > 0) && d2(e, zz) < 2 + e.r) { hurtEnemy(e, sp.dmg * 0.1, null, null, { quiet: true }); e.st.weaken = Math.max(e.st.weaken || 0, 1) } } } }) }

  // ── enemy attacks ──
  function enemyShoot(e, tx, tz, kind, dmg, speed = 13, spread = 0, n = 1) {
    const a0 = Math.atan2(tx - e.x, tz - e.z)
    for (let i = 0; i < n; i++) {
      const a = a0 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread)
      const sz = kind === 'rock' ? 0.45 : 0.28, mesh = makeShot(kind, SHOT_COLOR[kind] || 0xffffff, sz)
      const y = e.boss ? 1.4 * e.def.size * 0.6 : 1.2
      mesh.position.set(e.x, y, e.z); mesh.rotation.y = a; scene.add(mesh)
      eShots.push({ x: e.x, z: e.z, y, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, life: 2.4, dmg, mesh, kind, from: e, charmed: e.st.charm > 0 })
    }
    sfx.enemyShoot()
  }

  // ── input ──
  const keys = {}
  let mouseNdc = null, lDown = false, rDown = false
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitV = new THREE.Vector3()
  const kd = (e) => {
    if (S.paused) return
    const k = e.key.toLowerCase()
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault()
    if (k === ' ') jump()
    if (k === 'shift') dash()
    const n = parseInt(k, 10); if (n >= 1 && n <= equipped.length) choose(equipped[n - 1])
    if (k === 'f' || k === 'enter') keys.castKey = true
    keys[k] = true
  }
  const ku = (e) => { const k = e.key.toLowerCase(); keys[k] = false; if (k === 'f' || k === 'enter') keys.castKey = false }
  const mm = (e) => { if (S.paused) return; if (S.locked || e.buttons) { S.yaw -= e.movementX * 0.0024; S.pitch = Math.max(-1.35, Math.min(1.2, S.pitch - e.movementY * 0.0024)) } }
  const md = (e) => { audio(); if (!S.locked && !S.paused) lock(); if (e.button === 0) lDown = true; if (e.button === 2) rDown = true }
  const lock = () => { try { const r = renderer.domElement.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no pointer lock */ } }
  const onLock = () => { S.locked = document.pointerLockElement === renderer.domElement; onEvent({ type: 'lock', locked: S.locked }); if (!S.locked && !S.over) { lDown = rDown = false } }
  document.addEventListener('pointerlockchange', onLock)
  const mu = (e) => { if (e.button === 0) lDown = false; if (e.button === 2) rDown = false }
  const cm = (e) => e.preventDefault()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  renderer.domElement.addEventListener('mousemove', mm); renderer.domElement.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); renderer.domElement.addEventListener('contextmenu', cm)
  const onResize = () => { const w = mount.clientWidth, h = mount.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix() }
  window.addEventListener('resize', onResize)

  function choose(el) {
    if (!ELEMENTS[el]) return
    sfx.pick()
    if (S.pending == null) { S.pending = el; S.pendingT = 3 }
    else { setSpell(S.pending, el); S.pending = null }
    hud(true)
  }
  function setSpell(a, b) {
    S.spell = makeSpell(a, b); setStaffGlow(wiz, S.spell.color); vmOrbMat.color.setHex(S.spell.color); vmGlow.material.color.setHex(S.spell.color); sfx.mix()
    burst(P.x, 2, P.z, S.spell.color, 16, 3, 0.5); burst(P.x, 2, P.z, S.spell.color2, 16, 3, 0.5)
    onEvent({ type: 'mixed', spell: S.spell })
  }
  function moveDir() { const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), st = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw); return { x: fx * f + Math.cos(S.yaw) * st, z: fz * f - Math.sin(S.yaw) * st } }
  function jump() { if (P.y <= 0.001 && !P.dead) { P.vy = 7.5; sfx.dash() } }
  function dash() { if (P.dashCd > 0 || P.dead) return; P.dashT = 0.22; P.dashCd = 0.85; let { x: dx, z: dz } = moveDir(); if (!dx && !dz) { dx = Math.sin(P.face); dz = Math.cos(P.face) } const l = Math.hypot(dx, dz); P.dvx = dx / l * 22; P.dvz = dz / l * 22; sfx.dash(); burst(P.x, 1, P.z, 0xffffff, 12, 3, 0.4) }

  // ── waves ──
  function clampIn(x, z, m, b = S.bound) { const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz), lim = b.r - m; return l > lim ? { x: b.x + dx / l * lim, z: b.z + dz / l * lim } : { x, z } }
  function startWave(i) {
    S.wave = i; const list = land.waves[i]
    list.forEach((k, j) => { const a = (j / list.length) * Math.PI * 2 + R(-0.3, 0.3), d = ARENA_R - 2; S.timers.push({ t: j * 0.35, fn: () => spawnEnemy(k, Math.cos(a) * d, Math.sin(a) * d) }) })
    sfx.wave(); onEvent({ type: 'wave', n: i + 1, of: land.waves.length })
  }
  if (training) { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI * 1.15; spawnEnemy('dummy', world.start.x + Math.cos(a) * 9, world.start.z + Math.sin(a) * 9 - 2, { instant: true }) } }
  else {
    const order = [0, 1, 0, 2, 1, 2]
    world.camps.forEach((c, i) => { const list = land.waves[order[i % order.length]]; list.forEach((k, j) => { const a = j / list.length * Math.PI * 2; const e = spawnEnemy(k, c.x + Math.cos(a) * 3.5, c.z + Math.sin(a) * 3.5, { instant: true }); e.camp = i; e.home = c; e.aggro = false; e.face = a + Math.PI / 2 }) })
    // the hidden spell book is guarded by the camp farthest from the start
    const far = world.camps.reduce((b, c) => Math.hypot(c.x - world.start.x, c.z - world.start.z) > Math.hypot(b.x - world.start.x, b.z - world.start.z) ? c : b, world.camps[0])
    if (far && land.reward[0]) { const bk = makePickup('book', far.x, far.z, 0, land.reward[0]); bk.world = true; const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: ELEMENTS[land.reward[0]].color, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.y = 30; bk.g.add(beam); pickups.push(bk); S.worldBook = bk }
  }
  function alertCamp(e) { if (e.camp == null) { e.aggro = true; return } for (const o of enemies) if (o.camp === e.camp && !o.dead && !o.aggro) { o.aggro = true; floatText('!', o.x, (o.bar?.h || 2) + 0.6, o.z, '#ff4a4a', 1.1) } sfx.telegraph() }
  function startBossFight() {
    S.bound = { x: world.lair.x, z: world.lair.z, r: 13.6 }
    world.lair.group.userData.barrier.visible = true
    for (const o of enemies) if (!o.dead && Math.hypot(o.x - world.lair.x, o.z - world.lair.z) > 14) o.aggro = false
    spawnBoss(land.boss)
  }

  function bossDefeated(e) {
    S.gold += 40; onEvent({ type: 'bossDown', name: e.def.name })
    for (let i = 0; i < 12; i++) dropCoin(e.x, e.z, 5)
    S.bossDone = true; S.bound = MAP; world.lair.group.userData.barrier.visible = false
    land.reward.forEach((el, i) => { if (i === 0 && !S.worldBook) { S.bookIds.push(el); return } if (i === 0 && S.worldBook) { scene.remove(S.worldBook.g); pickups.splice(pickups.indexOf(S.worldBook), 1); S.worldBook = null } const p = makePickup('book', e.x + (i ? 1.6 : -1.6), e.z, 0, el); pickups.push(p); S.bookIds.push(el) })
    if (!pickups.some(q => q.kind === 'book' && !q.world)) S.winT = 3
    for (const o of enemies) if (!o.dead && o !== e) { o.hp = 0; killEnemy(o) }
  }

  // ── the boss's moves ──
  function bossThink(e, dt) {
    const def = e.def, tgt = P
    const enraged = e.hp < e.max * 0.5, rate = enraged ? 0.7 : 1
    if (def.split && e.splits < 2 && e.hp < e.max * (e.splits === 0 ? 0.66 : 0.33)) { e.splits++; e.model.scale.setScalar(e.model.scale.x * 0.85); e.r *= 0.85; for (let i = 0; i < 3; i++) { const a = i * 2.1; spawnEnemy('slime', e.x + Math.cos(a) * 3, e.z + Math.sin(a) * 3) } floatText('SPLAT! She split!', e.x, 4, e.z, '#8af06a', 0.8); sfx.boom() }
    if (def.final && e.phase < 3 && e.hp < e.max * 0.33) { e.phase = 3; onEvent({ type: 'say', who: '⛰️ GRUKK', text: 'ENOUGH! NOW GRUKK IS *ANGRY*!' }); const aura = glowSprite(0xff2a1a, 9); aura.position.y = 4; e.model.add(aura); S.shake = 1 }
    else if (def.final && e.phase < 2 && e.hp < e.max * 0.66) { e.phase = 2; onEvent({ type: 'say', who: '⛰️ GRUKK', text: 'Little wizard is… annoying. ORCS! GET HIM!' }) }
    if (e.move) return runMove(e, dt)
    e.cd -= dt
    // walk at you (slowly) between moves
    const dx = tgt.x - e.x, dz = tgt.z - e.z, l = Math.hypot(dx, dz) || 1
    e.face = Math.atan2(dx, dz)
    const sp = def.speed * (e.st.slow > 0 ? 0.5 : 1)
    if (l > e.r + 2) { e.x += dx / l * sp * dt; e.z += dz / l * sp * dt; e.walking = true } else e.walking = false
    if (e.cd <= 0) {
      let m = pick(def.moves)
      if (m === 'summon' && enemies.filter(o => !o.dead).length > 7) m = 'volley'
      if (def.final && e.phase === 3 && Math.random() < 0.35) m = 'rain'
      e.move = { kind: m, t: 0 }; e.cd = R(1.6, 2.6) * rate
    }
  }
  function runMove(e, dt) {
    const def = e.def, m = e.move, enr = e.hp < e.max * 0.5
    m.t += dt
    const ua = e.model.userData
    if (m.kind === 'slam') {
      if (!m.started) { m.started = true; const tx = P.x, tz = P.z; sfx.telegraph(); telegraphCircle(tx, tz, 3.2, 1.0, () => { const ddd = Math.hypot(P.x - tx, P.z - tz); if (ddd < 3.4) hurtPlayer(def.dmg, { x: tx, z: tz }); burst(tx, 0.4, tz, 0x9a8a7a, 40, 9, 0.7, 10); sfx.boom(); S.shake = 0.6 }); m.tx = tx; m.tz = tz }
      if (ua.armR) ua.armR.rotation.x = m.t < 0.9 ? -2.6 * Math.min(1, m.t * 2) : 0.3
      e.face = Math.atan2(m.tx - e.x, m.tz - e.z)
      if (m.t > 1.3) e.move = null
    } else if (m.kind === 'stomp') {
      if (m.t < 0.6) { e.y = Math.sin(m.t / 0.6 * Math.PI) * 2.5 }
      else if (!m.landed) { m.landed = true; e.y = 0; sfx.boom(); S.shake = 0.8; const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.4, 48), new THREE.MeshBasicMaterial({ color: 0xffaa3a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(e.x, 0.15, e.z); let hitDone = false; const cx = e.x, cz = e.z
        zone({ mesh: ring, life: 1.3, update(z) { const rr = 1 + 15 * z.t / 1.3; ring.scale.setScalar(rr); ring.material.opacity = 0.85 * (1 - z.t / 1.3); const pd = Math.hypot(P.x - cx, P.z - cz); if (!hitDone && Math.abs(pd - rr * 1.1) < 0.8) { hitDone = true; hurtPlayer(def.dmg * 0.7, { x: cx, z: cz }) } } })
        burst(e.x, 0.3, e.z, 0x9a8a7a, 50, 10, 0.8, 8) }
      if (m.t > 1.2) e.move = null
    } else if (m.kind === 'volley') {
      if (!m.started) { m.started = true; m.n = 0 }
      if (ua.armR) ua.armR.rotation.x = -1.6
      if (m.t > 0.35 + m.n * 0.3 && m.n < (enr ? 3 : 2)) { m.n++; enemyShoot(e, P.x, P.z, def.shot, def.dmg * 0.45, 14, 0.9, enr ? 9 : 7) }
      if (m.t > 1.4) e.move = null
    } else if (m.kind === 'charge') {
      if (!m.started) { m.started = true; const a = Math.atan2(P.x - e.x, P.z - e.z); m.a = a; const len = 20, bar = new THREE.Mesh(new THREE.PlaneGeometry(e.r * 2, len), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); bar.rotation.x = -Math.PI / 2; bar.position.set(0, 0.08, len / 2); const g = new THREE.Group(); g.add(bar); g.rotation.y = a; g.position.set(e.x, 0, e.z); zone({ mesh: g, life: 0.8 }); sfx.telegraph(); e.face = a }
      if (m.t > 0.8 && m.t < 1.65) { const sp = 22; e.x += Math.sin(m.a) * sp * dt; e.z += Math.cos(m.a) * sp * dt; burst(e.x, 0.3, e.z, 0x9a8a7a, 2, 3, 0.4); if (!m.hit && Math.hypot(P.x - e.x, P.z - e.z) < e.r + 0.8) { m.hit = true; hurtPlayer(def.dmg, e) } if (Math.hypot(e.x - S.bound.x, e.z - S.bound.z) > S.bound.r - e.r) { m.t = 1.65; S.shake = 0.5; sfx.boom() } }
      if (m.t > 1.9) e.move = null
    } else if (m.kind === 'breath') {
      if (!m.started) { m.started = true; sfx.roar() }
      const want = Math.atan2(P.x - e.x, P.z - e.z); let df = ((want - e.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI; e.face += Math.max(-1, Math.min(1, df)) * dt * 1.2
      if (m.t > 0.4) {
        const col = SHOT_COLOR[def.shot] || 0xff6a1a; for (let i = 0; i < 6; i++) { const a = e.face + R(-0.45, 0.45), s = R(6, 14), i3 = pNext; burst(e.x + Math.sin(e.face) * e.r, 1.6, e.z + Math.cos(e.face) * e.r, col, 1, 0, 0.7); pVel[i3 * 3] = Math.sin(a) * s; pVel[i3 * 3 + 1] = R(-1, 1); pVel[i3 * 3 + 2] = Math.cos(a) * s }
        m.tick = (m.tick || 0) - dt
        if (m.tick <= 0) { m.tick = 0.2; const pd = Math.hypot(P.x - e.x, P.z - e.z), pa = Math.atan2(P.x - e.x, P.z - e.z); const ad = Math.abs(((pa - e.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (pd < 10 && ad < 0.5) hurtPlayer(def.dmg * 0.18, e) }
      }
      if (m.t > 2.2) e.move = null
    } else if (m.kind === 'rain') {
      if (!m.started) { m.started = true; const n = enr ? 8 : 6; for (let i = 0; i < n; i++) { const tx = P.x + R(-5, 5), tz = P.z + R(-5, 5); S.timers.push({ t: i * 0.12, fn: () => telegraphCircle(tx, tz, 2, 1.1, () => { if (Math.hypot(P.x - tx, P.z - tz) < 2.2) hurtPlayer(def.dmg * 0.55, { x: tx, z: tz }); burst(tx, 0.5, tz, SHOT_COLOR[def.shot] || 0xff6a1a, 25, 7, 0.6); sfx.boom() }) }) } if (ua.armL) ua.armL.rotation.z = 2.5 }
      if (m.t > 1.5) { e.move = null; if (ua.armL) ua.armL.rotation.z = 0 }
    } else if (m.kind === 'summon') {
      if (!m.started) { m.started = true; const n = enemies.filter(o => !o.dead).length > 5 ? 1 : 3; for (let i = 0; i < n; i++) { const a = R(0, 6.28); spawnEnemy(def.minion, e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4) } sfx.roar(); floatText('Minions, attack!', e.x, 5, e.z, '#fff', 0.7) }
      if (m.t > 1) e.move = null
    } else if (m.kind === 'blink') {
      if (!m.started) { m.started = true; burst(e.x, 1.5, e.z, 0x8a4aff, 40, 6, 0.6); let a = R(0, 6.28), d = R(9, 15), nx = P.x + Math.cos(a) * d, nz = P.z + Math.sin(a) * d; const c = clampIn(nx, nz, 2); e.x = c.x; e.z = c.z; burst(e.x, 1.5, e.z, 0x8a4aff, 40, 6, 0.6) }
      if (m.t > 0.5 && !m.shot) { m.shot = true; enemyShoot(e, P.x, P.z, def.shot, def.dmg * 0.45, 15, 0.6, 5) }
      if (m.t > 0.9) e.move = null
    }
  }

  // ── a monster's turn ──
  function think(e, dt) {
    const def = e.def, st = e.st
    for (const k in st) if (st[k] > 0) st[k] -= dt
    if (st.burn > 0) { e.burnTick = (e.burnTick || 0) - dt; if (e.burnTick <= 0) { e.burnTick = 0.5; hurtEnemy(e, e.burnDps * 0.5, null, null, { quiet: true }); burst(e.x, 1.2, e.z, 0xff6a1a, 4, 2, 0.5) } }
    if (e.dead) return
    // knockback
    e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= Math.pow(0.02, dt); e.kz *= Math.pow(0.02, dt)
    if (e.boss) { if (!(st.stun > 0)) bossThink(e, dt); return }
    if (e.kind === 'dummy') { if (S.t - e.lastHit > 3 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + 80 * dt); return }
    if (e.home && !e.aggro) {
      if (e.hp < e.max || (Math.hypot(P.x - e.x, P.z - e.z) < 15 && !P.dead && S.bound === MAP)) { alertCamp(e) }
      else { e.wT = (e.wT || 0) - dt; if (e.wT <= 0) { e.wT = R(2, 5); const a = R(0, 6.28), d = R(0, 4.5); e.wx = e.home.x + Math.cos(a) * d; e.wz = e.home.z + Math.sin(a) * d } const dx = (e.wx ?? e.x) - e.x, dz = (e.wz ?? e.z) - e.z, l = Math.hypot(dx, dz); if (l > 0.4) { e.x += dx / l * 1.4 * dt; e.z += dz / l * 1.4 * dt; e.face = Math.atan2(dx, dz); e.walking = true } else e.walking = false; return }
    }
    if (e.home && e.aggro && Math.hypot(P.x - e.x, P.z - e.z) > 45) { e.aggro = false; e.wT = 0 }
    const stopped = st.freeze > 0 || st.stun > 0 || st.trap > 0 || st.snack > 0
    // who am I after? (charmed monsters fight the other monsters)
    let tgt = P
    if (st.charm > 0) { let best = 30; tgt = null; for (const o of enemies) { if (o === e || o.dead || o.st.charm > 0 || o.spawnT > 0) continue; const dd = d2(o, e); if (dd < best) { best = dd; tgt = o } } if (!tgt) return }
    const dx = tgt.x - e.x, dz = tgt.z - e.z, dist = Math.hypot(dx, dz) || 1
    e.face = Math.atan2(dx, dz)
    if (stopped) { e.wind = 0; return }
    const canMove = !(st.root > 0)
    const sp = def.speed * (st.slow > 0 ? 0.45 : 1)
    const hit = (dmg) => { if (tgt === P) hurtPlayer(dmg, e); else hurtEnemy(tgt, dmg * 1.5, null, e) }
    e.cd -= dt
    if (def.ai === 'melee' || def.ai === 'tank') {
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { sfx.swing(); if (def.ai === 'tank') { if (Math.hypot(tgt.x - e.wx, tgt.z - e.wz) < 2.8) hit(def.dmg); burst(e.wx, 0.3, e.wz, 0xff6a1a, 20, 6, 0.5); sfx.boom() } else if (dist < def.range + 0.9) hit(def.dmg) } return }
      if (dist > def.range && canMove) { e.x += dx / dist * sp * dt; e.z += dz / dist * sp * dt; e.walking = true } else e.walking = false
      if (dist < def.range + 0.4 && e.cd <= 0) { e.cd = def.ai === 'tank' ? 2.4 : 1.3; e.wind = def.ai === 'tank' ? 0.8 : 0.45; if (def.ai === 'tank') { e.wx = tgt.x; e.wz = tgt.z; telegraphCircle(e.wx, e.wz, 2.6, 0.8, () => {}) } }
    } else if (def.ai === 'hopper') {
      e.hopT -= dt
      if (e.y <= 0 && e.hopT <= 0 && canMove) { e.vy = 7; e.hopT = R(0.9, 1.3); const k = Math.min(dist, 5) / 0.9; e.hvx = dx / dist * k; e.hvz = dz / dist * k }
      if (e.y > 0 || e.vy > 0) { e.vy -= 18 * dt; e.y += e.vy * dt; e.x += (e.hvx || 0) * dt * (st.slow > 0 ? 0.5 : 1); e.z += (e.hvz || 0) * dt * (st.slow > 0 ? 0.5 : 1); if (e.y <= 0) { e.y = 0; e.vy = 0; e.squash = 0.25; if (dist < def.range + 0.6) hit(def.dmg) } }
    } else { // ranged, flyer, wizard
      const want = 10
      let mvx = 0, mvz = 0
      if (dist < want - 3) { mvx = -dx / dist; mvz = -dz / dist } else if (dist > want + 3) { mvx = dx / dist; mvz = dz / dist } else { e.strafe = e.strafe || (Math.random() < 0.5 ? 1 : -1); mvx = dz / dist * e.strafe * 0.6; mvz = -dx / dist * e.strafe * 0.6; if (Math.random() < dt * 0.3) e.strafe *= -1 }
      if (canMove && e.wind <= 0) { e.x += mvx * sp * dt; e.z += mvz * sp * dt; e.walking = true } else e.walking = false
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) enemyShoot(e, tgt.x, tgt.z, def.shot, def.dmg, def.ai === 'wizard' ? 14 : 12, 0.3, def.ai === 'wizard' ? 3 : 1) }
      else if (e.cd <= 0 && dist < 18) { e.cd = R(1.8, 2.6); e.wind = 0.45 }
      if (def.ai === 'wizard') {
        e.blinkCd -= dt
        if (e.blinkCd <= 0) { e.blinkCd = R(5, 8); burst(e.x, 1.4, e.z, def.color, 24, 5, 0.5); const a = R(0, 6.28), d = R(8, 12); let nx = P.x + Math.cos(a) * d, nz = P.z + Math.sin(a) * d; const c = clampIn(nx, nz, 1.5); e.x = c.x; e.z = c.z; burst(e.x, 1.4, e.z, def.color, 24, 5, 0.5) }
        if (!e.shielded && e.hp < e.max * 0.6) { e.shielded = true; e.shieldHp = 22; e.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 12), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.25, depthWrite: false })); scene.add(e.shieldMesh); floatText('Shield!', e.x, 3, e.z, '#9ad8ff', 0.6) }
      }
    }
  }

  // ── your pet's turn ──
  function petThink(dt) {
    if (!pet || P.dead) return
    pet.t += dt; pet.cd -= dt
    const m = pet.model, flier = pet.kind !== 'frog'
    const nearest = (rr) => { let b = null, bd = rr; for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.st.charm > 0) continue; const dd = Math.hypot(e.x - pet.x, e.z - pet.z); if (dd < bd) { bd = dd; b = e } } return b }
    let hx = P.x + Math.sin(P.face - 1.05) * 3.2, hz = P.z + Math.cos(P.face - 1.05) * 3.2, hy = flier ? 2.9 + Math.sin(pet.t * 3) * 0.2 : 0
    if (pet.kind === 'owl' && pet.mode === 'peck' && pet.target && !pet.target.dead) { hx = pet.target.x; hz = pet.target.z; hy = 1.5; if (Math.hypot(hx - pet.x, hz - pet.z) < 0.8) { hurtEnemy(pet.target, 7, { elements: [], fx: [] }, pet); pet.mode = 'follow'; pet.cd = 1.4 } }
    else if (pet.mode === 'peck') pet.mode = 'follow'
    const k = Math.min(1, dt * (pet.mode === 'peck' ? 7 : 4)); pet.x += (hx - pet.x) * k; pet.z += (hz - pet.z) * k; pet.y += (hy - pet.y) * k
    m.position.set(pet.x, pet.y, pet.z); m.rotation.y = pet.mode === 'peck' && pet.target ? Math.atan2(pet.target.x - pet.x, pet.target.z - pet.z) : P.face
    m.userData.body.children.forEach(c => { if (c.userData.wing) c.rotation.z = c.userData.wing * (0.4 + Math.sin(pet.t * 18) * 0.5) })
    if (m.userData.shadow) m.userData.shadow.position.y = -pet.y + 0.02
    if (pet.cd > 0) return
    if (pet.kind === 'owl') { const t = nearest(11); if (t) { pet.mode = 'peck'; pet.target = t; pet.cd = 3 } else pet.cd = 0.5 }
    else if (pet.kind === 'dragon') { const t = nearest(13); if (t) { const a = Math.atan2(t.x - pet.x, t.z - pet.z); spawnProj({ spell: { ...makeSpell('fire', 'fire'), dmg: 8, twist: null, fx: ['burn'] }, color: 0xff6a1a, size: 0.18, dmg: 8, x: pet.x, z: pet.z, y: pet.y, vx: Math.sin(a) * 20, vz: Math.cos(a) * 20, life: 1, kind: 'orb' }); pet.cd = 1.8; sfx.cast({ a: 'fire', b: 'fire' }) } else pet.cd = 0.5 }
    else if (pet.kind === 'frog') { const t = nearest(8); if (t) { const dx = t.x - pet.x, dz = t.z - pet.z, l = Math.hypot(dx, dz); tongue.visible = true; tongue.scale.y = l; tongue.position.set((pet.x + t.x) / 2, 0.5, (pet.z + t.z) / 2); tongue.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, 0, dz / l)); setTimeout(() => tongue.visible = false, 200); hurtEnemy(t, 6, { elements: [], fx: [] }, pet); if (!t.boss) { t.kx += (P.x - t.x) / l * 6; t.kz += (P.z - t.z) / l * 6; t.st.stun = 1 } pet.cd = 2.8 } else pet.cd = 0.5 }
    else if (pet.kind === 'hat') {
      pet.cd = 1; S.hatT -= 1
      if (P.hp < stats.maxHp * 0.7 && (pet.healCd = (pet.healCd || 0) - 1) <= 0) { pet.healCd = 9; P.hp = Math.min(stats.maxHp, P.hp + 8); burst(P.x, 2, P.z, 0xff8ad8, 16, 3, 0.6); floatText('+8 💖', P.x, 3.2, P.z, '#ff8ad8', 0.6); sfx.heal() }
      if (S.hatT <= 0) { S.hatT = R(14, 20); const tryList = Object.keys(SPECIALS).filter(k => !S.found.has(k) && k.split('+').every(x => equipped.includes(x))); if (tryList.length && Math.random() < 0.65) { const [a, b] = pick(tryList).split('+'); onEvent({ type: 'say', who: '🎩 Sir Hatsalot', text: `Psst! Try mixing ${ELEMENTS[a].emoji} ${ELEMENTS[a].name} and ${ELEMENTS[b].emoji} ${ELEMENTS[b].name}!` }) } else onEvent({ type: 'say', who: '🎩 Sir Hatsalot', text: pick(HAT_LINES) }) }
    }
  }

  // ── the loop ──
  let raf = 0, last = performance.now()
  const camPos = new THREE.Vector3(0, 15.5, 22.5)
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (S.paused) { renderer.render(scene, camera); return }
    S.t += dt
    // timers
    for (let i = S.timers.length - 1; i >= 0; i--) { const tm = S.timers[i]; tm.t -= dt; if (tm.t <= 0) { S.timers.splice(i, 1); tm.fn() } }
    if (S.pending != null) { S.pendingT -= dt; if (S.pendingT <= 0) { setSpell(S.pending, S.pending); S.pending = null } } // waited too long? same magic twice = MEGA
    // waves
    if (!training && !S.over && !S.boss && !S.bossDone && world.lair && Math.hypot(P.x - world.lair.x, P.z - world.lair.z) < 11.5) startBossFight()
    if (world.lair) { const u = world.lair.group.userData; u.rune.rotation.z += dt * 0.6; u.beam.material.opacity = S.bossDone ? 0 : 0.36 + Math.sin(S.t * 3) * 0.08; u.barrier.material.opacity = 0.14 + Math.sin(S.t * 5) * 0.05 }
    // treasure chests open when you walk up to them
    for (const c of chests) { if (c.open) { c.t = Math.min(1, c.t + dt * 3); c.model.userData.lid.rotation.x = -c.t * 1.9; continue } if (Math.hypot(P.x - c.x, P.z - c.z) < 2.4 && !P.dead) { c.open = true; S.chestsOpen++; for (let i = 0; i < 6; i++) dropCoin(c.x, c.z, 3); if (Math.random() < 0.5) pickups.push(makePickup('heart', c.x + 1, c.z)); burst(c.x, 1, c.z, 0xffd23a, 40, 6, 0.8); sfx.discover(); floatText('TREASURE!', c.x, 2.6, c.z, '#ffd23a', 0.9); onEvent({ type: 'chest', n: S.chestsOpen, of: chests.length }) } }
    if (S.winT > 0) { S.winT -= dt; if (S.winT <= 0) { S.over = true; sfx.win(); onEvent({ type: 'win', gold: S.gold, kills: S.kills, learned: S.bookIds }) } }

    // ── you ──
    if (!P.dead) {
      if (keys.arrowleft) S.yaw += dt * 2.4
      if (keys.arrowright) S.yaw -= dt * 2.4
      let { x: ix, z: iz } = moveDir()
      const il = Math.hypot(ix, iz); if (il) { ix /= il; iz /= il }
      P.vy -= 22 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y <= 0) P.vy = Math.max(0, P.vy)
      P.shield = rDown && P.mana > 2
      if (P.shield) { P.mana -= 22 * dt; if (!shieldMesh.visible) sfx.shield() }
      shieldMesh.visible = P.shield; shieldMesh.position.set(P.x, 1.2, P.z)
      const spd = (P.shield ? 3.5 : 7.5) * stats.speed
      if (P.dashT > 0) { P.dashT -= dt; P.x += P.dvx * dt; P.z += P.dvz * dt; if (Math.random() < 0.6) burst(P.x, 1, P.z, S.spell.color, 1, 1, 0.4) }
      else { P.vx += (ix * spd - P.vx) * Math.min(1, dt * 12); P.vz += (iz * spd - P.vz) * Math.min(1, dt * 12); P.x += P.vx * dt; P.z += P.vz * dt }
      P.dashCd -= dt; P.inv -= dt; P.hurtT -= dt
      // aim
      P.face = S.yaw + Math.PI
      ray.setFromCamera({ x: 0, y: 0 }, camera)
      { let ax, az; if (ray.ray.intersectPlane(plane, hitV) && Math.hypot(hitV.x - P.x, hitV.z - P.z) < 18) { ax = hitV.x; az = hitV.z } else { ax = P.x + Math.sin(P.face) * 18; az = P.z + Math.cos(P.face) * 18 } S.mouseAim = { x: ax, z: az } }
      const ground = ['orb', 'rain', 'cloud', 'summon'].includes(S.spell.form)
      aimRing.visible = ground; aimRing.position.x = S.mouseAim.x; aimRing.position.z = S.mouseAim.z; aimRing.material.color.setHex(S.spell.color); aimRing.scale.setScalar(S.spell.form === 'rain' || S.spell.form === 'cloud' ? 3.5 * S.spell.big / 0.6 : 1.5)
      // mana
      P.mana = Math.min(stats.maxMana, P.mana + stats.regen * dt * (P.shield ? 0 : 1))
      S.castCd -= dt
      if ((lDown || keys.castKey) && S.castCd <= 0 && !P.shield && !S.over) {
        if (P.mana >= S.spell.mana) { P.mana -= S.spell.mana; S.castCd = S.spell.cd; cast(S.spell); if (!S.found.has(S.spell.key)) { S.found.add(S.spell.key); sfx.discover(); onEvent({ type: 'discover', spell: S.spell }) } }
        else { S.castCd = 0.3; sfx.nomana(); floatText('no mana!', P.x, 3, P.z, '#9ab8ff', 0.5) }
      }
    }
    // stay in the arena and out of the rocks
    const pushOut = (o, r) => { for (const ob of arena.obstacles) { const dx = o.x - ob.x, dz = o.z - ob.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const l = Math.hypot(dx, dz), m = ob.r + r; if (l < m && l > 0.001) { o.x = ob.x + dx / l * m; o.z = ob.z + dz / l * m } } const c = clampIn(o.x, o.z, r, o.home ? MAP : S.bound); o.x = c.x; o.z = c.z }
    pushOut(P, 0.5)
    // animate you
    wiz.position.set(P.x, 0, P.z); wiz.rotation.y = P.face
    const moving = Math.hypot(P.vx, P.vz) > 0.8
    P.walkT += dt * (moving ? 10 : 2)
    const ud = wiz.userData
    ud.body.position.y = moving ? Math.abs(Math.sin(P.walkT)) * 0.12 : Math.sin(P.walkT) * 0.03
    ud.body.rotation.z = moving ? Math.sin(P.walkT) * 0.05 : 0
    ud.armR.rotation.x += (-0.4 - ud.armR.rotation.x) * Math.min(1, dt * 8)
    ud.armL.rotation.x = moving ? Math.sin(P.walkT) * 0.5 : 0
    if (P.dashT > 0) ud.body.rotation.x = 0.5; else ud.body.rotation.x *= 0.8
    wiz.visible = false
    if (S.spell.rainbow) ud.orbMat.color.setHSL((S.t * 1.5) % 1, 1, 0.6)
    burst(P.x + Math.sin(P.face + 0.4) * 0.5, 2.4, P.z + Math.cos(P.face + 0.4) * 0.5, S.spell.color, Math.random() < 0.3 ? 1 : 0, 0.5, 0.5)

    petThink(dt)

    // ── monsters ──
    for (const e of enemies) {
      if (e.spawnT > 0) { e.spawnT -= dt; if (e.portal) e.portal.rotation.z += dt * 6; if (e.spawnT <= 0) { e.model.visible = true; if (e.portal) { scene.remove(e.portal); e.portal = null } burst(e.x, 1, e.z, 0x8a4aff, 20, 4, 0.5) } continue }
      if (e.dead) { e.deadT -= dt; e.model.scale.multiplyScalar(0.85); e.model.position.y += dt * 2; if (e.deadT <= 0 && e.model.parent) scene.remove(e.model); continue }
      think(e, dt)
      if (e.dead) continue
      // keep apart
      for (const o of enemies) { if (o === e || o.dead || o.spawnT > 0) continue; const dx = e.x - o.x, dz = e.z - o.z, l = Math.hypot(dx, dz), m = e.r + o.r; if (l < m && l > 0.001) { const push = (m - l) * 0.5; e.x += dx / l * push * (e.boss ? 0.1 : 1); e.z += dz / l * push * (e.boss ? 0.1 : 1) } }
      // bump into you
      if (!e.boss && !(e.st.charm > 0)) { const dx = e.x - P.x, dz = e.z - P.z, l = Math.hypot(dx, dz), m = e.r + 0.5; if (l < m && l > 0.001) { e.x = P.x + dx / l * m; e.z = P.z + dz / l * m } }
      if (e.boss) { const dx = P.x - e.x, dz = P.z - e.z, l = Math.hypot(dx, dz), m = e.r + 0.5; if (l < m && l > 0.001 && e.y < 1) { P.x = e.x + dx / l * m; P.z = e.z + dz / l * m; hurtPlayer(8, e) } }
      pushOut(e, e.r)
      // animate
      const mdl = e.model, u = mdl.userData, t = S.t + e.x
      const fly = u.flies ? 1.4 + Math.sin(t * 3) * 0.25 : 0
      const trapUp = e.st.trap > 0 ? 1.3 + Math.sin(t * 4) * 0.2 : 0
      mdl.position.set(e.x, e.y + fly + trapUp, e.z)
      mdl.rotation.y = e.face
      if (u.body) { u.body.position.y = e.walking ? Math.abs(Math.sin(t * 9)) * 0.12 : 0; u.body.rotation.z = e.st.stun > 0 ? Math.sin(t * 12) * 0.15 : 0 }
      if (e.squash > 0) { e.squash -= dt; u.body.scale.set(1 + e.squash, 1 - e.squash, 1 + e.squash) } else if (u.body) u.body.scale.set(1, 1, 1)
      if (u.armR && !e.boss) u.armR.rotation.x = e.wind > 0 ? -2.2 : (e.walking ? Math.sin(t * 9) * 0.5 : 0)
      if (u.armL && !e.boss) u.armL.rotation.x = e.walking ? -Math.sin(t * 9) * 0.5 : 0
      if (e.boss && u.armL && !e.move) { u.armL.rotation.x = e.walking ? -Math.sin(t * 5) * 0.4 : 0; if (u.armR) u.armR.rotation.x = e.walking ? Math.sin(t * 5) * 0.4 : 0 }
      u.body?.children.forEach(c => { if (c.userData.wing) c.rotation.z = c.userData.wing * (1.2 + Math.sin(t * 14) * 0.4) })
      if (u.aura) u.aura.scale.setScalar(1 + Math.sin(t * 3) * 0.1)
      if (u.shadow) u.shadow.position.y = -(fly + trapUp + e.y) / mdl.scale.y + 0.02
      const s0 = e.boss ? e.scale0 * (e.def.split ? Math.pow(0.85, e.splits) : 1) : (e.def.evil ? e.def.size * 0.9 : 1)
      mdl.scale.setScalar(s0 * (e.hitT > 0 ? 1.12 : 1)); e.hitT -= dt
      // health bar + status
      if (e.bar) { e.bar.holder.position.set(e.x, e.bar.h + fly + trapUp, e.z); e.bar.fg.scale.x = 1.2 * Math.max(0, e.hp / e.max); e.bar.fg.material.color.setHex(e.st.charm > 0 ? 0xff8ad8 : 0xff4a4a); e.bar.holder.visible = e.hp < e.max || e.st.charm > 0 }
      if (e.icon) { const st = e.st, ic = st.charm > 0 ? '💕' : st.freeze > 0 ? '🧊' : st.trap > 0 ? '🫧' : st.snack > 0 ? '🧀' : st.stun > 0 ? '💫' : st.root > 0 ? '🌿' : st.burn > 0 ? '🔥' : st.weaken > 0 ? '💔' : st.slow > 0 ? '🐌' : null; e.icon.visible = !!ic; if (ic && e.icon.userData.ic !== ic) { e.icon.userData.ic = ic; e.icon.material.map = textTex(ic, '#fff', 64); e.icon.material.needsUpdate = true } }
      if (e.st.trap > 0) { if (!e.trapMesh) { e.trapMesh = new THREE.Mesh(new THREE.SphereGeometry(1.1 * e.def.size, 16, 12), new THREE.MeshBasicMaterial({ color: 0xa8f0ff, transparent: true, opacity: 0.3, depthWrite: false })); scene.add(e.trapMesh) } e.trapMesh.position.set(e.x, mdl.position.y + 0.8 * e.def.size, e.z) } else if (e.trapMesh) { scene.remove(e.trapMesh); e.trapMesh = null; burst(e.x, 1.5, e.z, 0xa8f0ff, 14, 4) }
      if (e.shieldMesh) e.shieldMesh.position.set(e.x, mdl.position.y + 1.2, e.z)
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dead && enemies[i].deadT <= 0) enemies.splice(i, 1)

    // ── your spells ──
    for (let i = shots.length - 1; i >= 0; i--) {
      const p = shots[i]; p.t += dt
      let done = p.t >= p.life
      if (p.lob) { const k = Math.min(1, p.t / p.lob.T); p.x = p.lob.x0 + (p.lob.x1 - p.lob.x0) * k; p.z = p.lob.z0 + (p.lob.z1 - p.lob.z0) * k; p.y = 1.2 + Math.sin(k * Math.PI) * 4; if (k >= 1) { explodeAt(p.x, p.z, p.aoe, p.dmg, p.spell, p.color); if (p.spell.twist === 'linger') thorns(p.x, p.z, p.spell); if (p.spell.twist === 'stinky') stink(p.x, p.z, p.spell); done = true } }
      else if (p.drop) { p.y += p.vy * dt; if (p.y <= 0.3) { explodeAt(p.x, p.z, p.aoe, p.dmg, p.spell, p.color); done = true } }
      else {
        if (p.homing) { let b = null, bd = 14; for (const e of enemies) { if (e.dead || e.spawnT > 0 || e.st.charm > 0 || p.hit.has(e)) continue; const dd = Math.hypot(e.x - p.x, e.z - p.z); if (dd < bd) { bd = dd; b = e } } if (b) { const sp = Math.hypot(p.vx, p.vz), want = Math.atan2(b.x - p.x, b.z - p.z); let a = Math.atan2(p.vx, p.vz), df = ((want - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; a += Math.max(-1, Math.min(1, df)) * dt * 7; p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp } }
        p.x += p.vx * dt; p.z += p.vz * dt
        if (p.vy) { p.vy -= 20 * dt; p.y += p.vy * dt; if (p.y < 0.8) { p.y = 0.8; p.vy = 0 } }
        if (p.wobble != null) p.y = 1.2 + Math.sin(p.t * 5 + p.wobble) * 0.3
        // hit monsters
        for (const e of enemies) {
          if (e.dead || e.spawnT > 0 || p.hit.has(e) || e.st.charm > 0) continue
          const rr = e.r + p.size + (p.width ? p.width / 2 : 0)
          if (Math.hypot(e.x - p.x, e.z - p.z) < rr) { if (shotHit(p, e)) { done = true; break } }
        }
        // walls
        if (!done && !p.ground) for (const ob of arena.obstacles) if (Math.hypot(p.x - ob.x, p.z - ob.z) < ob.r) { done = true; if (p.spell.twist === 'explode') explodeAt(p.x, p.z, 2.2, p.dmg * 0.5, p.spell, p.spell.color2); burst(p.x, p.y, p.z, p.color, 8, 3, 0.3) }
        if (Math.hypot(p.x - P.x, p.z - P.z) > 45) done = true
        if (done && p.spell?.twist === 'linger' && !p.shard) thorns(p.x, p.z, p.spell)
        if (!done && Math.random() < 0.5) burst(p.x, p.y, p.z, p.spell?.rainbow ? new THREE.Color().setHSL((S.t * 2) % 1, 1, 0.6).getHex() : p.color, 1, 0.6, 0.3)
      }
      p.mesh.position.set(p.x, p.y, p.z)
      if (p.mesh.userData.spin) { p.mesh.rotation.x += dt * 10; p.mesh.rotation.z += dt * 7 }
      if (p.mesh.userData.roll) { p.mesh.rotation.y = Math.atan2(p.vx, p.vz) + Math.PI / 2; p.mesh.userData.roll.rotation.y += dt * 12 }
      if (done) { scene.remove(p.mesh); shots.splice(i, 1) }
    }
    // ── monster shots ──
    for (let i = eShots.length - 1; i >= 0; i--) {
      const s = eShots[i]; s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt
      s.mesh.position.set(s.x, s.y, s.z); if (s.mesh.userData.spin) { s.mesh.rotation.x += dt * 14 }
      let done = s.life <= 0
      if (s.charmed) { for (const e of enemies) { if (e === s.from || e.dead || e.st.charm > 0) continue; if (Math.hypot(e.x - s.x, e.z - s.z) < e.r + 0.4) { hurtEnemy(e, s.dmg * 1.5, null, s); done = true; break } } }
      else if (!P.dead && Math.hypot(P.x - s.x, P.z - s.z) < (P.shield ? 1.4 : 0.7)) { if (P.shield) { sfx.block(); burst(s.x, s.y, s.z, 0x9ad8ff, 10, 4, 0.3); P.mana -= 4 } else hurtPlayer(s.dmg, s); done = true }
      if (!done) for (const ob of arena.obstacles) if (Math.hypot(s.x - ob.x, s.z - ob.z) < ob.r) { done = true; break }
      if (Math.random() < 0.3) burst(s.x, s.y, s.z, SHOT_COLOR[s.kind] || 0xffffff, 1, 0.5, 0.25)
      if (done) { burst(s.x, s.y, s.z, SHOT_COLOR[s.kind] || 0xffffff, 6, 3, 0.3); scene.remove(s.mesh); eShots.splice(i, 1) }
    }
    // ── zones ──
    for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; z.t += dt; z.update?.(z, dt); if (z.t >= z.life) { z.end?.(); if (z.mesh) scene.remove(z.mesh); zones.splice(i, 1) } }
    // ── pickups ──
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i]; p.t += dt
      if (p.vy) { p.vy -= 18 * dt; p.y += p.vy * dt; if (p.y < 0.4) { p.y = 0.4; p.vy = 0 } }
      const d = Math.hypot(P.x - p.x, P.z - p.z), magnet = p.kind === 'book' ? (p.world ? 3 : p.t > 1.5 ? 99 : 0) : 4
      if (d < magnet && !P.dead) { const k = Math.min(1, dt * (p.kind === 'book' ? 3 : 8)); p.x += (P.x - p.x) * k; p.z += (P.z - p.z) * k }
      p.g.position.set(p.x, p.y + Math.sin(p.t * 4) * 0.15, p.z); p.g.rotation.y += dt * 3
      if (d < 1.2 && !P.dead) {
        scene.remove(p.g); pickups.splice(i, 1)
        if (p.kind === 'coin') { S.gold += p.v; sfx.coin() }
        else if (p.kind === 'heart') { P.hp = Math.min(stats.maxHp, P.hp + 18); sfx.heal(); floatText('+18 💖', P.x, 3, P.z, '#ff8ad8', 0.6) }
        else { sfx.discover(); burst(P.x, 1.5, P.z, ELEMENTS[p.el].color, 50, 6, 1); onEvent({ type: 'book', el: p.el }); if (p.world) S.worldBook = null; if (S.bossDone && !pickups.some(q => q.kind === 'book' && !q.world)) S.winT = 2.2 }
      }
      if (p.t > 25 && p.kind !== 'book') { scene.remove(p.g); pickups.splice(i, 1) }
    }
    stepParticles(dt)
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.s.position.y += f.vy * dt; f.vy *= 0.94; f.s.material.opacity = Math.min(1, 2 - f.t * 2); if (f.t > 1) { scene.remove(f.s); floats.splice(i, 1) } }

    // ── camera ──
    S.shake = Math.max(0, S.shake - dt * 2)
    const walkBob = P.y <= 0 && moving ? Math.sin(P.walkT) * 0.06 : 0
    const eye = P.dead ? 0.4 : 1.65
    camera.position.set(P.x + R(-1, 1) * S.shake * 0.12, P.y + eye + walkBob + R(-1, 1) * S.shake * 0.12, P.z)
    camera.rotation.set(S.pitch, S.yaw, P.dead ? 0.6 : 0)
    // your hand and staff
    vmState.kick = Math.max(0, vmState.kick - dt * 5)
    vm.position.set(0.4 + (moving ? Math.cos(P.walkT * 0.5) * 0.02 : 0), -0.42 + (moving ? Math.abs(Math.sin(P.walkT * 0.5)) * -0.025 : Math.sin(S.t * 2) * 0.008) + vmState.kick * 0.05, -0.7 - vmState.kick * 0.18)
    staffG.rotation.x = -0.25 - vmState.kick * 0.5
    vmGlow.scale.setScalar(0.26 + Math.sin(S.t * 6) * 0.03 + vmState.kick * 0.35)
    if (S.spell.rainbow) { const c = new THREE.Color().setHSL((S.t * 1.5) % 1, 1, 0.6); vmOrbMat.color.copy(c); vmGlow.material.color.copy(c) }
    vm.visible = !P.dead
    renderer.render(scene, camera)
    if (S.t - S.lastHudT > 0.08) { S.lastHudT = S.t; hud() }
  }
  function hud() {
    const b = S.boss && !S.boss.dead ? { name: S.boss.def.name, hp: Math.max(0, S.boss.hp), max: S.boss.max } : null
    onHud({ hp: P.hp, maxHp: stats.maxHp, mana: P.mana, maxMana: stats.maxMana, spell: S.spell, pending: S.pending, wave: S.wave + 1, waves: land.waves.length, boss: b, gold: S.gold, dash: P.dashCd <= 0, shield: P.shield, left: enemies.filter(e => !e.dead && e.kind !== 'dummy').length,
      hurt: P.hurtT > 0, dead: P.dead, locked: S.locked, chests: S.chestsOpen, chestsOf: chests.length, book: !!S.worldBook, bookEl: land.reward[0], bossDone: S.bossDone, fighting: !!(S.boss && !S.boss.dead), training,
      map: { r: ARENA_R, px: P.x, pz: P.z, yaw: S.yaw, lair: world.lair && !S.bossDone ? [world.lair.x, world.lair.z] : null, e: enemies.filter(e => !e.dead && e.kind !== 'dummy').map(e => [e.x, e.z, e.boss ? 2 : e.aggro ? 1 : 0]), c: chests.filter(c => !c.open).map(c => [c.x, c.z]), b: S.worldBook ? [S.worldBook.x, S.worldBook.z] : null } })
  }
  if (opts.debug) dbg()
  raf = requestAnimationFrame(frame)

  return {
    choose, setSpell, state: S,
    setPaused(p) { S.paused = p; lDown = rDown = false; if (p && document.pointerLockElement) document.exitPointerLock?.() },
    lock,
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mouseup', mu); window.removeEventListener('resize', onResize); document.removeEventListener('pointerlockchange', onLock); if (document.pointerLockElement) document.exitPointerLock?.()
      scene.traverse(o => { if (o.geometry) o.geometry.dispose() })
      renderer.dispose(); renderer.forceContextLoss?.(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
      if (window.__ww === S) delete window.__ww
    },
  }
}
