// ── Grimstone Hotel: the game engine ──
import * as THREE from 'three'
import { GHOSTS, BOSSES, FLOORS, UPGRADES, WISP_LINES } from './data.js'
import { buildFloor } from './level.js'
import { makeHunter, makeGhost, setDizzy, makeWisp, makeBoss, makeChest, makeCoin, makeKey, makeProjectile, setInvisible } from './models.js'

const R = Math.random, V3 = THREE.Vector3, TAU = Math.PI * 2
export function newSave() { return { coins: 0, gems: 0, caught: 0, up: {}, floor: -1, unlocked: 0, progress: {}, seen: {}, intro: false, v: 1 } }

// a tiny synth for ghost sounds
function makeAudio() {
  let ctx = null, hum = null
  const get = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch { return null } } return ctx }
  const tone = (f0, f1, dur, type = 'sine', vol = 0.12, delay = 0) => { const c = get(); if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05) }
  const noise = (dur, vol = 0.15, freq = 800) => { const c = get(); if (!c) return; const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start() }
  return {
    unlock: get,
    flash() { tone(1800, 600, 0.15, 'triangle', 0.08); noise(0.15, 0.08, 3000) },
    giggle() { for (let k = 0; k < 4; k++) tone(700 + k * 60, 900 + k * 80, 0.08, 'sine', 0.05, k * 0.09) },
    scare() { noise(0.5, 0.25, 500); tone(220, 90, 0.6, 'sawtooth', 0.1); tone(880, 1400, 0.3, 'square', 0.04) },
    catch() { [0, 4, 7, 12].forEach((n, k) => tone(523 * 2 ** (n / 12), 523 * 2 ** (n / 12) * 1.01, 0.18, 'triangle', 0.08, k * 0.07)) },
    slam() { tone(90, 40, 0.35, 'sine', 0.3); noise(0.2, 0.2, 200) },
    coin() { tone(1300, 1700, 0.08, 'square', 0.03); tone(1700, 2100, 0.1, 'square', 0.03, 0.06) },
    bonk() { tone(300, 120, 0.2, 'square', 0.08) },
    bell(i) { const f = [523, 659, 784, 988][i]; tone(f, f, 0.8, 'sine', 0.12); tone(f * 2, f * 2, 0.4, 'sine', 0.03) },
    vacuum(on, pitch = 1) { const c = get(); if (!c) return; if (on && !hum) { const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = 90; o2.frequency.value = 180; g.gain.value = 0.035; o.connect(g); o2.connect(g); g.connect(c.destination); o.start(); o2.start(); hum = { o, o2, g } } if (hum) { hum.o.frequency.value = 90 * pitch; hum.o2.frequency.value = 180 * pitch } if (!on && hum) { hum.g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.15); const h = hum; setTimeout(() => { try { h.o.stop(); h.o2.stop() } catch { /* */ } }, 200); hum = null } },
    close() { if (hum) this.vacuum(false); try { ctx?.close() } catch { /* */ } },
  }
}

export function createGame(canvas, S, hooks = {}) {
  const free = !!hooks.free
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05040a'); scene.fog = new THREE.Fog('#05040a', 14, 40)
  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 200)
  const hemi = new THREE.HemisphereLight('#4a5a9a', '#1a1020', 0.35); scene.add(hemi)
  const audio = makeAudio()
  // the hunter and their flashlight
  const hunter = makeHunter(); scene.add(hunter)
  const spot = new THREE.SpotLight('#fff4d8', 60, 22, 0.5, 0.45, 1.4); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.3; spot.shadow.bias = -0.002
  scene.add(spot, spot.target)
  const glowAround = new THREE.PointLight('#8a9aff', 1.6, 7, 2); scene.add(glowAround) // so you can always see a little around you
  const wisp = makeWisp(); scene.add(wisp)
  const P = { x: 0, z: 0, yaw: 0, pitch: -0.25, vx: 0, vz: 0, hearts: 3, inv: 0, flashCd: 0, walk: 0 }
  const G = { gogBat: 1, goggles: false, S, P, level: null, ghosts: [], coins: [], shots: [], chests: [], keyItem: null, keys: {}, locked: false, menu: false, vac: false, flashT: 0, msg: null, msgT: 0, scare: 0, splat: 0, time: 0, prompt: null, tug: null, bossE: null, faint: 0 }
  const up = (k) => S.up[k] || 0
  const maxHearts = () => 3 + up('heart')
  const say = (text, t = 4) => { G.msg = text; G.msgT = t }
  const prog = (f) => (S.progress[f] = S.progress[f] || { cleared: [], key: false, boss: false, searched: [], chests: [] })

  // ── loading a floor ──
  function loadFloor(index) {
    if (G.level) scene.remove(G.level.group)
    for (const x of [...G.ghosts.map(g => g.m), ...G.coins.map(c => c.m), ...G.shots.map(s => s.m), ...G.chests.map(c => c.m), G.keyItem?.m, G.bossE?.m, ...(G.bossE?.fakes || []).map(f => f.m)]) if (x) scene.remove(x)
    G.ghosts = []; G.coins = []; G.shots = []; G.chests = []; G.keyItem = null; G.bossE = null; G.tug = null
    S.floor = index
    const L = buildFloor(index); G.level = L; scene.add(L.group)
    P.x = L.spawn.x; P.z = L.spawn.z; P.yaw = L.spawn.yaw; P.hearts = maxHearts()
    if (index >= 0) {
      const pr = prog(index)
      L.rooms.forEach((r, i) => { r.cleared = !!pr.cleared[i]; if (r.cleared) { lightUp(r, true); solveLook(r) } r.searchables.forEach((s, k) => { s.done = pr.searched.includes(i + ':' + k) }) })
      // hide the hider ghosts (and the search key) inside furniture
      L.rooms.forEach((r, i) => { if (r.cleared) return; const free2 = r.searchables.filter(s => !s.done); const shuffled = [...free2].sort(() => R() - 0.5); let k = 0; r.hidden = []; for (const kind of r.spec.ghosts) if (GHOSTS[kind].hides && shuffled[k]) { shuffled[k].ghost = kind; k++ } if (r.puzzle?.kind === 'search' && shuffled[k]) { shuffled[k].key = true; k++ } for (; k < shuffled.length; k++) if (R() < 0.6) shuffled[k].coins = 2 + Math.floor(R() * 4) })
      if (pr.boss) { lightUp(L.boss, true); L.boss.door.open = true }
      if (pr.key && !pr.boss) L.boss.door.locked = false
      for (const c of pr.chests) void c
      say(FLOORS[index].name, 3)
    } else if (S.won) { party() } else if (!S.intro) { S.intro = true; setTimeout(() => { say(WISP_LINES.intro, 6); setTimeout(() => say(WISP_LINES.howto, 7), 6500); spawnGhost('giggler', 0, -3, null) }, 1200) }
    hooks.floor?.(index); save()
  }
  // after you beat Lord Grimstone, all the ghosts are friends and throw a party in the lobby!
  function party() {
    const kinds = ['giggler', 'speedy', 'mini', 'shield', 'bully', 'splashy', 'phantom', 'hider', 'mini', 'giggler']
    kinds.forEach((k, i) => { const a = i / kinds.length * TAU, g = spawnGhost(k, Math.cos(a) * 6, 1 + Math.sin(a) * 5, null, { friendly: true, a }); void g })
    setTimeout(() => say("Everybody's friends now! The ghosts are throwing a party for you!", 6), 1000)
  }
  function toggleGoggles() { if (!S.goggles && !free) { say("You don't have Ghost Goggles yet. Professor Pepper is working on them!", 2.5); return } if (!G.goggles && G.gogBat < 0.15) { say('Your goggles need to recharge!', 1.5); return } G.goggles = !G.goggles; hooks.sound?.('click') }
  function lightUp(room, instant) { room.light.light.intensity = room.light.power; room.light.bulb.material.emissiveIntensity = 1.5; if (!instant) { room.flick = 0.6 } }
  function solveLook(r) {
    const p = r.puzzle; if (!p) return
    if (p.kind === 'candles') p.items.forEach(c => { c.lit = true; c.m.userData.flame.visible = true })
    if (p.kind === 'paintings') p.items.forEach(it => { it.done = true; it.m.rotation.z = 0 })
    if (p.kind === 'curtains') p.items.forEach(it => { it.open = 1; it.m.userData.sides.forEach(s => { s.m.position.x = s.s * 1.1; s.m.scale.x = 0.5 }) })
    p.solved = true
  }

  // ── ghosts ──
  function spawnGhost(kind, x, z, room, opts = {}) {
    const D = GHOSTS[kind], m = makeGhost(kind); m.position.set(x, 1, z); scene.add(m)
    const g = { kind, D, m, x, z, y: 1 + R() * 0.5, hp: D.hp, maxHp: D.hp, state: 'float', t: R() * 5, room, dazed: 0, face: 0, tx: x, tz: z, throwT: 2 + R() * 3, chargeT: 3 + R() * 2, ...opts }
    G.ghosts.push(g); if (!S.seen[kind]) { S.seen[kind] = true; hooks.newGhost?.(kind) }
    return g
  }
  function ghostStep(g, dt) {
    g.t += dt
    if (g.friendly) { g.a += dt * 0.5; g.x = Math.cos(g.a) * 6; g.z = 1 + Math.sin(g.a) * 5; g.y = 1.2 + Math.abs(Math.sin(g.t * 4)) * 0.8; g.m.position.set(g.x, g.y, g.z); g.m.rotation.y = g.t * 2; return }
    const dx = P.x - g.x, dz = P.z - g.z, d = Math.hypot(dx, dz) || 1
    g.dazed = Math.max(0, g.dazed - (G.tug?.g === g ? 0 : dt))
    setDizzy(g.m, g.dazed > 0)
    const b = g.room ? g.room.b : G.level.bounds
    if (G.tug?.g === g) { // fighting the vacuum!
      g.escA = (g.escA ?? R() * TAU) + dt * (R() - 0.5) * 3
      const want = new V3(P.x + Math.cos(g.escA) * 3.2, 0, P.z + Math.sin(g.escA) * 3.2)
      g.x += (want.x - g.x) * dt * 2; g.z += (want.z - g.z) * dt * 2
    } else if (g.dazed > 0) { g.y += (0.8 - g.y) * dt * 2 }
    else {
      const sp = g.D.speed * (g.kind === 'speedy' && R() < 0.02 ? 3 : 1)
      if (g.D.charges && (g.chargeT -= dt) <= 0) { g.chargeT = 4 + R() * 2; g.charging = 0.9; say('Look out, it is charging!', 1.5) }
      if (g.charging > 0) { g.charging -= dt; g.x += dx / d * 7 * dt; g.z += dz / d * 7 * dt }
      else {
        if (Math.hypot(g.tx - g.x, g.tz - g.z) < 0.6 || R() < dt * 0.4) { const near = d < 7 && R() < 0.55; g.tx = near ? P.x + (R() - 0.5) * 3 : b.x0 + 1 + R() * (b.x1 - b.x0 - 2); g.tz = near ? P.z + (R() - 0.5) * 3 : b.z0 + 1 + R() * (b.z1 - b.z0 - 2) }
        const ex = g.tx - g.x, ez = g.tz - g.z, ed = Math.hypot(ex, ez) || 1
        g.x += ex / ed * sp * dt; g.z += ez / ed * sp * dt
      }
      g.y = 1 + Math.sin(g.t * 2) * 0.3
      // throw a pillow!
      if (g.D.throws && (g.throwT -= dt) <= 0 && d < 10) { g.throwT = 3 + R() * 2; shoot(g.D.throws, g.x, g.y + 0.5, g.z, 9); if (R() < 0.5) audio.giggle() }
      // bump into you
      if (d < 0.9 * g.D.size + 0.3 && P.inv <= 0) hurt(new V3(-dx / d, 0, -dz / d))
    }
    g.x = Math.max(b.x0, Math.min(b.x1, g.x)); g.z = Math.max(b.z0, Math.min(b.z1, g.z))
    g.face += ((g.dazed > 0 || G.tug?.g === g ? Math.atan2(dx, dz) : Math.atan2(g.tx - g.x, g.tz - g.z) + (g.D.shield ? 0 : 0)) - g.face) * 0
    const wantFace = g.D.shield && g.dazed <= 0 ? Math.atan2(dx, dz) : Math.atan2(dx, dz)
    let df = wantFace - g.face; while (df > Math.PI) df -= TAU; while (df < -Math.PI) df += TAU; g.face += df * Math.min(1, dt * (g.D.shield ? 1.6 : 4))
    g.m.position.set(g.x, g.y, g.z); g.m.rotation.y = g.face
    if (g.D.invisible) setInvisible(g.m, G.goggles || g.dazed > 0 || G.tug?.g === g)
    const u = g.m.userData, wob = 1 + Math.sin(g.t * 6) * 0.04
    u.body.scale.set(wob, 1 / wob, wob)
    if (G.tug?.g === g) { const k = g.hp / g.maxHp; u.body.scale.set(0.6 + k * 0.4, 1.2 - k * 0.2 + Math.sin(g.t * 20) * 0.05, 0.6 + k * 0.4) }
  }
  function shoot(kind, x, y, z, speed) {
    const m = makeProjectile(kind); m.position.set(x, y, z); scene.add(m)
    const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz) || 1, t = d / speed
    G.shots.push({ kind, m, x, y, z, vx: dx / d * speed, vz: dz / d * speed, vy: (1.2 - y) / t + 4.9 * t, life: 4 })
  }
  function hurt(dir, n = 1) {
    if (P.inv > 0 || G.faint > 0) return
    P.hearts -= n; P.inv = 1.4; P.vx = dir.x * 9; P.vz = dir.z * 9; G.scare = Math.max(G.scare, 0.25); audio.bonk()
    if (P.hearts <= 0) { G.faint = 2.5; say('Oh no, you fainted! Wisp helps you back to the elevator...', 3); const lost = Math.min(S.coins, 10); S.coins -= lost }
  }

  // ── your gadgets ──
  function flash() {
    if (P.flashCd > 0 || G.menu || G.faint > 0) return
    P.flashCd = up('flash') ? 0.45 : 0.8; G.flashT = 0.2; audio.flash()
    const range = 9 + up('light') * 2, cone = 0.82 - up('light') * 0.04
    const fwd = new V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw))
    let hit = 0
    for (const g of G.ghosts) {
      const dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz); if (d > range + g.D.size) continue
      if ((dx * fwd.x + dz * fwd.z) / (d || 1) < cone && d > 1.2) continue
      // a shield ghost blocks your light with its tray (unless you get around it)
      const facing = new V3(Math.sin(g.face), 0, Math.cos(g.face)), toMe = new V3(-dx / d, 0, -dz / d)
      if (g.friendly || (g.D.invisible && !G.goggles)) continue
      if (g.D.shield && facing.dot(toMe) > 0.35 && g.dazed <= 0) { say('CLANK! The tray blocked your light. Get behind it!', 2); audio.bonk(); continue }
      g.dazed = 3.2; g.tx = g.x; g.tz = g.z; hit++
    }
    if (hit && !G.toldPull) { G.toldPull = true; setTimeout(() => say(WISP_LINES.howto, 5), 300) }
    bossFlash(fwd, range, cone)
  }
  function vacuumStep(dt) {
    const on = G.vac && !G.menu && G.faint <= 0
    audio.vacuum(on, G.tug ? 1.4 : 1)
    hunter.userData.tankGlow.material.emissiveIntensity = on ? 1.5 + Math.sin(G.time * 30) * 0.5 : 0.6
    if (!on) { if (G.tug) { escape(G.tug.g) } return }
    const fwd = new V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), power = 1 + up('vacuum') * 0.45
    // suck up coins and open curtains
    for (const c of G.coins) { const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz); if (d < 6 && (dx * fwd.x + dz * fwd.z) / (d || 1) > 0.7) { c.x -= dx / d * 8 * dt; c.z -= dz / d * 8 * dt } }
    const room = currentRoom()
    if (room?.puzzle?.kind === 'curtains' && !room.puzzle.solved) for (const it of room.puzzle.items) { const dx = it.x - P.x, dz = it.z - P.z, d = Math.hypot(dx, dz); if (d < 4.5 && (dx * fwd.x + dz * fwd.z) / (d || 1) > 0.7 && it.open < 1) { it.open = Math.min(1, it.open + dt * 0.8 * power); it.m.userData.sides.forEach(s => { s.m.position.x = s.s * (0.45 + it.open * 0.65); s.m.scale.x = 1 - it.open * 0.5 }); if (it.open >= 1) audio.coin() } }
    // grab a dazed ghost
    if (!G.tug) {
      let best = null, bd = 7.5
      for (const g of G.ghosts) { if (g.dazed <= 0 || g.friendly) continue; const dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fwd.x + dz * fwd.z) / (d || 1) > 0.55) { bd = d; best = g } }
      if (best) { G.tug = { g: best }; if (!G.toldTug) { G.toldTug = true; say(WISP_LINES.pull, 4) } }
      if (G.bossE && G.bossE.dazed > 0 && !G.tug) { const B = G.bossE, dx = B.x - P.x, dz = B.z - P.z, d = Math.hypot(dx, dz); if (d < 13 && (dx * fwd.x + dz * fwd.z) / (d || 1) > 0.45) G.tug = { g: B, boss: true } } // bosses are big, so you can grab them from farther away
    }
    const T = G.tug; if (!T) return
    const g = T.g, dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz) || 1
    if (d > (T.boss ? 16 : 9)) { escape(g); return }
    // pulling AWAY from the ghost makes the vacuum work better
    const mv = Math.hypot(G.moveX || 0, G.moveZ || 0), away = mv > 0.1 && ((G.moveX * dx + G.moveZ * dz) / (mv * d)) < -0.3
    T.away = away
    g.hp -= dt * 22 * power * (away ? 2.6 : 1)
    // the ghost tugs you toward it a little
    P.vx += dx / d * dt * 6; P.vz += dz / d * dt * 6
    if (g.hp <= 0) caught(g, T.boss)
  }
  function escape(g) { if (!g) return; G.tug = null; g.dazed = 0; g.hp = Math.min(g.maxHp, g.hp + g.maxHp * 0.25); if (g.boss) { g.mode = 'angry'; g.modeT = 1.5 } else say('It got away! Flash it again.', 1.5) }
  function caught(g, boss) {
    G.tug = null
    if (boss) { bossCaught(g); return }
    scene.remove(g.m); G.ghosts.splice(G.ghosts.indexOf(g), 1)
    S.caught++; audio.catch(); hooks.sound?.('win')
    for (let k = 0; k < Math.ceil(g.D.coins / 5); k++) dropCoin(g.x, g.z, k === 0 && R() < 0.3 ? '#5affd8' : null)
    say(`Caught a ${g.D.name}!`, 1.8)
    if (g.room) checkRoom(g.room)
    if (!G.level.rooms.length && !G.ghosts.length && S.floor === -1) setTimeout(() => say(WISP_LINES.elevator, 5), 1800)
    save()
  }
  function dropCoin(x, z, gem) { const m = makeCoin(gem); m.position.set(x, 0.5, z); scene.add(m); const a = R() * TAU; G.coins.push({ m, x, z, y: 1, vx: Math.cos(a) * 2.5, vz: Math.sin(a) * 2.5, vy: 4, gem }) }

  // ── rooms, puzzles, doors ──
  const inB = (b, x, z) => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3
  function currentRoom() { return G.level.rooms.find(r => inB(r.b, P.x, P.z)) || null }
  function enterRoom(r) {
    if (r.entered || r.cleared) return
    r.entered = true
    const visible = r.spec.ghosts.filter(k => !GHOSTS[k].hides)
    if (visible.length) {
      r.door.open = false; audio.slam()
      const scare = R() < 0.45
      visible.forEach((k, i) => setTimeout(() => {
        const a = R() * TAU, x = (r.b.x0 + r.b.x1) / 2 + Math.cos(a) * 4, z = (r.b.z0 + r.b.z1) / 2 + Math.sin(a) * 3
        const g = spawnGhost(k, x, z, r)
        if (i === 0 && scare) { g.x = P.x - Math.sin(P.yaw) * 1.6; g.z = P.z - Math.cos(P.yaw) * 1.6; g.y = 1.5; G.scare = 0.6; audio.scare(); g.m.scale.setScalar(1.6); setTimeout(() => g.m.scale.setScalar(1), 600) }
        else audio.giggle()
      }, 500 + i * 450))
    }
    const p = r.puzzle
    if (p && !p.solved) setTimeout(() => say(WISP_LINES[p.kind], 5), visible.length ? 2500 : 600)
    if (r.spec.ghosts.some(k => GHOSTS[k].hides) && !visible.length) setTimeout(() => say(WISP_LINES.hider, 4), 800)
    if (r.spec.ghosts.some(k => GHOSTS[k].invisible) && !G.goggles) setTimeout(() => say(WISP_LINES.goggles, 4), 3200)
  }
  function checkRoom(r) {
    if (r.cleared) return
    const ghostsLeft = G.ghosts.some(g => g.room === r) || r.searchables.some(s => s.ghost)
    const puzzleLeft = r.puzzle && !r.puzzle.solved
    if (!ghostsLeft && !r.door.open && r.entered) { r.door.open = true }
    if (ghostsLeft || puzzleLeft) return
    r.cleared = true; lightUp(r); say(WISP_LINES.clear, 3); hooks.sound?.('secret')
    const pr = prog(S.floor); pr.cleared[r.i] = true
    // a treasure chest appears!
    const c = makeChest(), cx = (r.b.x0 + r.b.x1) / 2, cz = (r.b.z0 + r.b.z1) / 2; c.position.set(cx, 0, cz); scene.add(c); G.chests.push({ m: c, x: cx, z: cz, open: false, coins: 4 + r.spec.treasure * 3 })
    if (r.spec.key && !pr.key) giveKey(cx + 1.5, cz)
    save()
  }
  function giveKey(x, z) { const k = makeKey(); k.position.set(x, 1, z); scene.add(k); G.keyItem = { m: k, x, z } }
  function puzzles(dt) {
    const r = currentRoom(); if (!r || !r.puzzle || r.puzzle.solved) return
    const p = r.puzzle, fwd = new V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw))
    if (p.kind === 'candles') {
      for (const c of p.items) { if (c.lit) continue; const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz), on = d < 8 && (dx * fwd.x + dz * fwd.z) / (d || 1) > 0.9; c.heat = on ? c.heat + dt : Math.max(0, c.heat - dt); c.m.userData.ring.visible = on; if (c.heat > 0.8) { c.lit = true; c.m.userData.flame.visible = true; c.m.userData.ring.visible = false; audio.coin() } }
      if (p.items.every(c => c.lit)) solved(r)
    }
    if (p.kind === 'curtains' && p.items.every(it => it.open >= 1)) solved(r)
    if (p.kind === 'paintings' && p.items.every(it => it.done)) solved(r)
    if (p.kind === 'bells' && p.showing > 0) { p.showing -= dt; const k = Math.floor((3.2 - p.showing) / 0.8); p.items.forEach((b, i) => { b.m.userData.bell.material.emissiveIntensity = i === p.order[k] && (3.2 - p.showing) % 0.8 < 0.5 ? 1.5 : 0.15 }); if (Math.floor((3.2 - p.showing + dt) / 0.8) !== k || p.lastShown !== k) { if (p.lastShown !== k && k < 4) { audio.bell(p.order[k]); p.lastShown = k } } if (p.showing <= 0) p.items.forEach(b => { b.m.userData.bell.material.emissiveIntensity = 0.15 }) }
  }
  function solved(r) { r.puzzle.solved = true; say('Puzzle solved!', 2); hooks.sound?.('secret'); if (r.spec.key && !prog(S.floor).key && !G.keyItem && !r.puzzle.gaveKey) { r.puzzle.gaveKey = true; giveKey((r.b.x0 + r.b.x1) / 2 - 1.5, (r.b.z0 + r.b.z1) / 2) } checkRoom(r) }

  // ── pressing E ──
  function nearest() {
    const L = G.level, out = []
    const room = currentRoom()
    if (room) {
      room.searchables.forEach((s, k) => { if (s.done) return; const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < 2.3) out.push({ d, label: 'E: Search', act: () => search(room, s, k) }) })
      const p = room.puzzle
      if (p?.kind === 'paintings' && !p.solved) for (const it of p.items) { if (it.done) continue; const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < 2.6) out.push({ d, label: 'E: Straighten the painting', act: () => { it.done = true; it.turning = true; audio.coin() } }) }
      if (p?.kind === 'clock' && !p.solved) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 2.8) out.push({ d, label: `E: Turn the clock (it says ${p.hour} o'clock)`, act: () => { p.hour = p.hour % 12 + 1; p.m.userData.hand.rotation.z = -p.hour / 12 * TAU; audio.bell(p.hour % 4); if (p.hour === p.target) solved(room) } }) }
      if (p?.kind === 'bells' && !p.solved) { p.items.forEach((b, i) => { const d = Math.hypot(b.x - P.x, b.z - P.z); if (d < 1.8) out.push({ d, label: p.showing > 0 ? 'Listen...' : 'E: Ring the bell', act: () => ringBell(p, i, room) }) }); const c = p.items[0], d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 6 && !p.heard) out.push({ d: d + 2, label: 'E: Listen to the bells', act: () => { p.heard = true; p.showing = 3.2; p.step = 0; p.lastShown = -1 } }) }
    }
    for (const c of G.chests) if (!c.open && Math.hypot(c.x - P.x, c.z - P.z) < 2) out.push({ d: 0.5, label: 'E: Open the treasure chest', act: () => openChest(c) })
    if (L.elevator && Math.hypot(L.elevator.x - P.x, L.elevator.z - P.z) < 2.8) out.push({ d: 1, label: 'E: Take the elevator', act: () => { openMenu('elevator') } })
    if (L.shop && Math.hypot(L.shop.x - P.x, L.shop.z - P.z) < 2.6) out.push({ d: 1, label: "E: Professor Pepper's gadgets", act: () => openMenu('shop') })
    if (L.boss && !L.boss.door.open && Math.hypot(48 - P.x, 0 - P.z) < 3) out.push({ d: 1, label: prog(S.floor).key ? 'E: Unlock the boss door' : 'Locked! Find the key.', act: () => { if (prog(S.floor).key) { L.boss.door.open = true; audio.slam(); say('The door creaks open...', 2) } else say(WISP_LINES.locked, 4) } })
    out.sort((a, b) => a.d - b.d)
    return out[0] || null
  }
  function search(room, s, k) {
    s.done = true; s.f.userData.shake = 0.5; prog(S.floor).searched.push(room.i + ':' + k)
    if (s.ghost) { const kind = s.ghost; s.ghost = null; const g = spawnGhost(kind, s.x, s.z, room); g.y = 1.6; G.scare = 0.5; audio.scare(); say('BOO! A ghost was hiding in there!', 2); room.door.open = false; room.entered = true; void g }
    else if (s.key) { s.key = false; giveKey(s.x, s.z); if (room.puzzle) room.puzzle.solved = true; checkRoom(room) }
    else if (s.coins) { for (let q = 0; q < s.coins; q++) dropCoin(s.x, s.z, q === 0 && R() < 0.25 ? ['#ff5a8a', '#5ab8ff', '#8aff5a'][Math.floor(R() * 3)] : null) }
    else say('Nothing in here...', 1.2)
    checkRoom(room); save()
  }
  function ringBell(p, i, room) {
    if (p.showing > 0) return
    audio.bell(i); p.items[i].m.userData.bell.material.emissiveIntensity = 1.5; setTimeout(() => { p.items[i].m.userData.bell.material.emissiveIntensity = 0.15 }, 300)
    if (!p.heard) { p.heard = true; p.showing = 3.2; p.step = 0; p.lastShown = -1; return }
    if (p.order[p.step] === i) { p.step++; if (p.step >= 4) solved(room) }
    else { p.step = 0; say('Oops, wrong bell! Listen again.', 2); setTimeout(() => { p.showing = 3.2; p.lastShown = -1 }, 900); hooks.sound?.('boom') }
  }
  function openChest(c) { c.open = true; c.m.userData.lid.rotation.x = -1.6; for (let k = 0; k < c.coins; k++) setTimeout(() => dropCoin(c.x, c.z, k === 0 ? '#ff5aff' : null), k * 60); audio.catch(); prog(S.floor).chests.push(1) }
  function openMenu(kind) { G.menu = kind; document.exitPointerLock?.(); hooks.menu?.(kind) }

  // ── bosses ──
  function bossRoomStep(dt) {
    const L = G.level; if (!L.boss) return
    const B = L.boss, pr = prog(S.floor)
    if (!pr.boss && !G.bossE && inB(B.b, P.x, P.z)) startBoss()
    if (G.bossE) bossStep(G.bossE, dt)
  }
  function startBoss() {
    const L = G.level, id = FLOORS[S.floor].boss, D = BOSSES[id], m = makeBoss(id); scene.add(m)
    G.bossE = { id, D, m, x: 62, z: 0, y: 1.2, phase: D.hp, hp: 80, maxHp: 80, dazed: 0, mode: 'move', modeT: 2, t: 0, throws: 0, boss: true, face: 0, fakes: [] }
    if (id === 'splash') { G.bossE.x = 58; G.bossE.z = 0; G.bossE.mode = 'under'; G.bossE.y = -2.5 }
    if (id === 'grimstone') G.bossE.hp = G.bossE.maxHp = 110
    L.boss.door.open = false; audio.slam(); G.scare = 0.4; audio.scare(); say(`${D.name}! ${D.desc}`, 5); hooks.boss?.(true)
    L.boss.light.light.color.set('#a87aff'); L.boss.light.light.intensity = 7 // an eerie purple glow for the boss fight
  }
  function bossStep(B, dt) {
    B.t += dt; B.modeT -= dt
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1, b = G.level.boss.b
    if (G.tug?.g === B) { B.escA = (B.escA ?? 0) + dt * (R() - 0.5) * 2; B.x += (P.x + Math.cos(B.escA) * 4 - B.x) * dt * 1.5; B.z += (P.z + Math.sin(B.escA) * 4 - B.z) * dt * 1.5 }
    else if (B.dazed > 0) { B.dazed -= dt; if (B.dazed <= 0) { B.mode = 'move'; B.modeT = 2 } }
    else if (B.id === 'bellhop') {
      if (B.mode === 'move') { B.x += Math.sin(B.t * 0.7) * 3 * dt; B.z += Math.cos(B.t * 0.5) * 3 * dt; if (B.modeT <= 0) { shoot('suitcase', B.x, B.y + 2, B.z, 10 + (3 - B.phase) * 2); B.throws++; B.modeT = 1.6 - (3 - B.phase) * 0.3; if (B.throws >= 3) { B.mode = 'tired'; B.modeT = 3.5; B.throws = 0; say('He is all tired out! FLASH him now!', 2.5) } } }
      else if (B.mode === 'tired') { if (B.modeT <= 0) { B.mode = 'move'; B.modeT = 1 } }
      else if (B.mode === 'angry' && B.modeT <= 0) B.mode = 'move'
    } else if (B.id === 'chef') {
      if (B.mode === 'move') { B.x += dx / d * 2.5 * dt * (d > 5 ? 1 : -1); B.z += Math.sin(B.t) * 3 * dt; if ((B.pieT = (B.pieT ?? 1.5) - dt) <= 0) { B.pieT = 1.3 - (3 - B.phase) * 0.25; shoot('pie', B.x, B.y + 2, B.z, 11) } if (B.modeT <= 0) { B.mode = 'tada'; B.modeT = 1.8; say('TA-DA! He lifted his hat. FLASH!', 1.8) } }
      else if (B.mode === 'tada') { B.m.userData.hat.position.y = 1.5 * 2.3 + 0.8 + Math.sin(B.t * 10) * 0.1; if (B.modeT <= 0) { B.mode = 'move'; B.modeT = 4 - (3 - B.phase) * 0.6; B.m.userData.hat.position.y = 1.5 * 2.3 } }
      else if (B.mode === 'angry' && B.modeT <= 0) { B.mode = 'move'; B.modeT = 3 }
    } else if (B.id === 'splash') {
      // hides under the water, then pops up to spit water at you
      if (B.mode !== 'up') { B.mode = 'under'; B.y += (-2.5 - B.y) * dt * 3; B.x += Math.sin(B.t * 1.3) * 3 * dt; B.z += Math.cos(B.t * 0.9) * 3 * dt
        if (B.modeT <= 0) { B.mode = 'up'; B.modeT = 2.6; for (let k = 0; k < 3; k++) setTimeout(() => { if (G.bossE === B && B.mode === 'up') shoot('water', B.x, 2, B.z, 11) }, 500 + k * 450); say('He popped up! FLASH him!', 1.5) } }
      else { B.y += (1.2 - B.y) * dt * 4; if (B.modeT <= 0) { B.mode = 'under'; B.modeT = 2.6 - (3 - B.phase) * 0.5 } }
    } else if (B.id === 'magician') {
      const boxes = G.level.boss.boxes
      if (B.mode !== 'hiding') { B.m.visible = true; B.x += Math.sin(B.t * 0.8) * 3 * dt; B.z += (2 - B.z) * dt
        if ((B.cardT = (B.cardT ?? 1) - dt) <= 0) { B.cardT = 0.9 - (3 - B.phase) * 0.15; shoot('card', B.x, 2, B.z, 13) }
        if (B.modeT <= 0) { B.mode = 'hiding'; B.modeT = 7; B.real = Math.floor(R() * boxes.length); B.m.visible = false; say('Poof! He hid in a magic box. Flash the box that WIGGLES!', 3) } }
      else { boxes.forEach((bx, i) => { bx.f.rotation.z = i === B.real ? (Math.sin(B.t * 2.2) > 0.2 ? Math.sin(B.t * 22) * 0.09 : 0) : (Math.sin(B.t * 3 + i * 7) > 0.97 ? Math.sin(B.t * 22) * 0.04 : 0) })
        if (B.modeT <= 0) { const bx = boxes[B.real]; B.x = bx.x; B.z = bx.z + 2.2; B.mode = 'move'; B.modeT = 4; boxes.forEach(q => { q.f.rotation.z = 0 }) } }
    } else if (B.id === 'grimstone' && B.phase !== 3) {
      // the hotel owner: throws everything at you, then gets tired. In phases 2 and 1 he is INVISIBLE (use your goggles!)
      if (B.mode === 'move' || B.mode === 'angry') {
        B.x += Math.sin(B.t * 0.6) * 3.5 * dt; B.z += Math.cos(B.t * 0.45) * 3.5 * dt
        if (B.modeT <= 0) { shoot(['suitcase', 'pie', 'water'][B.throws % 3], B.x, B.y + 2, B.z, 11 + (4 - B.phase) * 1.5); B.throws++; B.modeT = 1.2 - (4 - B.phase) * 0.15; if (B.throws >= 4) { B.mode = 'tired'; B.modeT = 3.2; B.throws = 0; say(B.phase <= 2 && !G.goggles ? 'He is tired, but you cannot see him! Put on your goggles (G)!' : 'He is tired! FLASH him!', 2.5) } }
        if (B.phase <= 2 && (B.sumT = (B.sumT ?? 6) - dt) <= 0) { B.sumT = 8; spawnGhost('phantom', B.x + 2, B.z, null) }
      } else if (B.mode === 'tired' && B.modeT <= 0) { B.mode = 'move'; B.modeT = 1 }
    } else if (B.id === 'mirror' || B.id === 'grimstone') {
      const mirrors = G.level.boss.mirrors
      if (B.mode === 'move' || B.mode === 'angry') { // hide in a mirror, and put fakes in the others
        if (B.modeT <= 0) { B.mode = 'hiding'; B.modeT = 5 - (3 - B.phase) * 0.8; B.real = Math.floor(R() * 4); B.m.visible = false; for (const f of B.fakes) scene.remove(f.m); B.fakes = mirrors.map((mr, i) => { const f = makeGhost('x', { color: i === B.real ? B.D.color : '#8a7aaa', size: 1.2, hat: i === B.real ? 'crown' : undefined }); f.position.set(mr.x, 1.2, mr.z); scene.add(f); return { m: f, i, x: mr.x, z: mr.z } }); say('Which mirror is the REAL Madame Mirror? The real one wears a crown!', 3) }
        else { B.x += Math.sin(B.t) * 2 * dt; B.m.visible = true }
      } else if (B.mode === 'hiding') { for (const f of B.fakes) { f.m.position.y = 1.2 + Math.sin(B.t * 3 + f.i) * 0.2; f.m.rotation.y = Math.atan2(P.x - f.x, P.z - f.z) } if (B.modeT <= 0) { for (const f of B.fakes) scene.remove(f.m); B.fakes = []; B.mode = 'move'; B.modeT = 1.5; B.m.visible = true; for (let k = 0; k < 2; k++) spawnGhost('mini', B.x, B.z, null) } }
    }
    B.x = Math.max(b.x0 + 2, Math.min(b.x1 - 2, B.x)); B.z = Math.max(b.z0 + 2, Math.min(b.z1 - 2, B.z))
    if (B.id === 'splash') { const pl = G.level.boss.pool; B.x = Math.max(pl.x0, Math.min(pl.x1, B.x)); B.z = Math.max(pl.z0, Math.min(pl.z1, B.z)) }
    if (d < 2.2 && B.dazed <= 0 && G.tug?.g !== B && B.m.visible && B.y > 0) hurt(new V3(dx / d, 0, dz / d))
    setDizzy(B.m, B.dazed > 0 || G.tug?.g === B)
    let df = Math.atan2(dx, dz) - B.face; while (df > Math.PI) df -= TAU; while (df < -Math.PI) df += TAU; B.face += df * Math.min(1, dt * 3)
    B.m.position.set(B.x, B.y + Math.sin(B.t * 2) * 0.3, B.z); B.m.rotation.y = B.face
    if (B.id === 'grimstone') setInvisible(B.m, B.phase > 2 || G.goggles || B.dazed > 0 || G.tug?.g === B)
    if (G.tug?.g === B) { const k = B.hp / B.maxHp; B.m.userData.body.scale.set(0.7 + k * 0.3, 1.15 - k * 0.15, 0.7 + k * 0.3) } else B.m.userData.body.scale.set(1, 1, 1)
  }
  function bossFlash(fwd, range, cone) {
    const B = G.bossE; if (!B || B.dazed > 0) return
    const can = B.id === 'bellhop' ? B.mode === 'tired' : B.id === 'chef' ? B.mode === 'tada' : B.id === 'splash' ? B.mode === 'up' && B.y > 0.3 : B.id === 'grimstone' ? B.mode === 'tired' && (B.phase > 2 || G.goggles) : false
    const dx = B.x - P.x, dz = B.z - P.z, d = Math.hypot(dx, dz)
    if (B.id === 'magician' && B.mode === 'hiding') {
      const boxes = G.level.boss.boxes; let hitBox = null, best = 0
      boxes.forEach((bx, i) => { const fx = bx.x - P.x, fz = bx.z - P.z, fd = Math.hypot(fx, fz), c = (fx * fwd.x + fz * fwd.z) / (fd || 1); if (fd < range + 2 && c > cone - 0.05 && c > best) { best = c; hitBox = i } })
      if (hitBox === null) return
      if (hitBox === B.real) { B.m.visible = true; B.x = boxes[hitBox].x; B.z = boxes[hitBox].z + 2.2; B.dazed = 4; B.mode = 'move'; B.modeT = 4; B.hp = B.maxHp; boxes.forEach(q => { q.f.rotation.z = 0 }); say('Found him! VACUUM!', 2) }
      else { for (let k = 0; k < 2; k++) spawnGhost('mini', boxes[hitBox].x, boxes[hitBox].z + 1.5, null); say('Empty box! Just some mini ghosts!', 1.5) }
      return
    }
    if (B.mode === 'hiding' && B.fakes.length) {
      for (const f of B.fakes) { const fx = f.x - P.x, fz = f.z - P.z, fd = Math.hypot(fx, fz); if (fd > range + 2 || (fx * fwd.x + fz * fwd.z) / fd < cone) continue
        if (f.i === B.real) { for (const q of B.fakes) scene.remove(q.m); B.fakes = []; B.x = f.x; B.z = f.z + (f.z > 0 ? -2 : 2); B.m.visible = true; B.dazed = 4; B.mode = 'move'; B.hp = B.maxHp; say('You found her! Vacuum her up!', 2); return }
        else { scene.remove(f.m); B.fakes.splice(B.fakes.indexOf(f), 1); for (let k = 0; k < 2; k++) spawnGhost('mini', f.x, f.z, null); say('That was a fake!', 1.5); return } }
      return
    }
    if (can && d < range + 3 && (dx * fwd.x + dz * fwd.z) / (d || 1) > cone - 0.1) { B.dazed = 4; B.hp = B.maxHp; say('Got him! Now VACUUM!', 2) }
  }
  function bossCaught(B) {
    B.phase--; audio.catch()
    if (B.phase > 0) { B.dazed = 0; B.mode = 'angry'; B.modeT = 1; B.hp = B.maxHp; G.scare = 0.3; say(`${B.D.name} broke free! ${B.phase} more to go!`, 3); if (B.id === 'bellhop') for (let k = 0; k < 3; k++) spawnGhost('mini', B.x + (R() - 0.5) * 3, B.z + (R() - 0.5) * 3, null); return }
    scene.remove(B.m); for (const f of B.fakes) scene.remove(f.m); G.bossE = null; hooks.boss?.(false)
    const L = G.level, pr = prog(S.floor); pr.boss = true
    L.boss.light.light.color.set('#ffe0a8'); lightUp(L.boss); L.boss.door.open = true
    S.caught++; S.unlocked = Math.max(S.unlocked, S.floor + 1)
    for (let k = 0; k < 25; k++) setTimeout(() => dropCoin(B.x + (R() - 0.5) * 2, B.z + (R() - 0.5) * 2, k % 6 === 0 ? '#ffd84a' : null), k * 50)
    if (B.D.final) { S.won = true; say('You caught Lord Grimstone! The Grimstone Hotel is SAVED!', 8); setTimeout(() => hooks.ending?.(), 2500); hooks.earn?.('ghost:the-end', 25) }
    else if (S.floor === 2) { S.goggles = true; say(WISP_LINES.gotGoggles, 8) }
    else say(`You caught ${B.D.name}! The elevator can go up to the next floor now!`, 6)
    hooks.sound?.('win'); hooks.earn?.('ghost:boss-' + B.id, 8); save()
  }

  // ── input ──
  function lockPointer() { try { const r = canvas.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* not allowed here */ } }
  const kd = (e) => { if (G.menu) return; G.keys[e.code] = true; if (e.repeat) return; if (e.code === 'KeyE') nearest()?.act(); if (e.code === 'KeyF') flash(); if (e.code === 'KeyG') toggleGoggles(); if (e.code === 'Space') { e.preventDefault(); G.vac = true } }
  const ku = (e) => { G.keys[e.code] = false; if (e.code === 'Space') G.vac = false }
  const md = (e) => { if (G.menu) return; audio.unlock(); if (!G.locked) { lockPointer(); return } if (e.button === 0) flash(); if (e.button === 2) G.vac = true }
  const mu = (e) => { if (e.button === 2) G.vac = false }
  const mm = (e) => { if (!G.locked || G.menu) return; P.yaw -= e.movementX * 0.0025; P.pitch = Math.max(-0.9, Math.min(0.5, P.pitch - e.movementY * 0.002)) }
  const plc = () => { G.locked = document.pointerLockElement === canvas; if (!G.locked) { G.vac = false; G.keys = {} } hooks.lock?.(G.locked) }
  const ctx = (e) => e.preventDefault()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); canvas.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); window.addEventListener('mousemove', mm); document.addEventListener('pointerlockchange', plc); canvas.addEventListener('contextmenu', ctx)

  // ── bumping into walls and furniture ──
  function collide(p, r) {
    const boxes = G.level.boxes
    for (const bx of boxes) push(p, r, bx)
    for (const d of G.level.doors) if (!d.open) push(p, r, d.box)
  }
  function push(p, r, bx) { const cx = Math.max(bx.x0, Math.min(bx.x1, p.x)), cz = Math.max(bx.z0, Math.min(bx.z1, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= r) return; if (d > 1e-4) { p.x = cx + dx / d * r; p.z = cz + dz / d * r } else { const o = [[p.x - bx.x0 + r, -1, 0], [bx.x1 - p.x + r, 1, 0], [p.z - bx.z0 + r, 0, -1], [bx.z1 - p.z + r, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += o[1] * o[0]; p.z += o[2] * o[0] } }
  function camBlocked(x0, z0, x1, z1) { let t = 1; for (const b of G.level.boxes) { if (!b.wall) continue; const tt = segBox(x0, z0, x1, z1, b); if (tt < t) t = tt } return t }
  function segBox(x0, z0, x1, z1, b) { let tmin = 0, tmax = 1; const dx = x1 - x0, dz = z1 - z0; for (const [p, d, lo, hi] of [[x0, dx, b.x0, b.x1], [z0, dz, b.z0, b.z1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return 1 } else { let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a]; tmin = Math.max(tmin, a); tmax = Math.min(tmax, c); if (tmin > tmax) return 1 } } return tmin }

  // ── the main step ──
  function step(dt) {
    G.time += dt
    P.inv = Math.max(0, P.inv - dt); P.flashCd = Math.max(0, P.flashCd - dt); G.flashT = Math.max(0, G.flashT - dt); G.scare = Math.max(0, G.scare - dt); G.splat = Math.max(0, G.splat - dt)
    if (G.faint > 0) { G.faint -= dt; if (G.faint <= 0) { const L = G.level; P.x = L.spawn.x; P.z = L.spawn.z; P.hearts = maxHearts(); P.inv = 2 } }
    // walking
    const k = G.keys, fwdX = -Math.sin(P.yaw), fwdZ = -Math.cos(P.yaw)
    let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), mz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0)
    if (G.faint > 0 || G.menu) mx = mz = 0
    const len = Math.hypot(mx, mz) || 1
    G.moveX = (fwdX * mz - fwdZ * mx) / len; G.moveZ = (fwdZ * mz + fwdX * mx) / len
    G.slowT = Math.max(0, (G.slowT || 0) - dt); G.wet = Math.max(0, (G.wet || 0) - dt)
    if (G.goggles) { G.gogBat -= dt * 0.06; if (G.gogBat <= 0) { G.gogBat = 0; G.goggles = false; say('Your goggles ran out of power. They will recharge!', 2) } } else G.gogBat = Math.min(1, G.gogBat + dt * 0.12)
    const speed = (G.tug ? 3 : 4.6) * (G.slowT > 0 ? 0.55 : 1)
    P.vx += (G.moveX * speed - P.vx) * Math.min(1, dt * 10); P.vz += (G.moveZ * speed - P.vz) * Math.min(1, dt * 10)
    const p = { x: P.x + P.vx * dt, z: P.z + P.vz * dt }; collide(p, 0.38); P.x = p.x; P.z = p.z
    const moving = Math.hypot(P.vx, P.vz) > 0.3; if (moving) P.walk += dt * 9
    hunter.position.set(P.x, 0, P.z); hunter.rotation.y = P.yaw + Math.PI
    hunter.userData.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(P.walk + i * Math.PI) * 0.6 : 0 })
    hunter.userData.body.position.y = moving ? Math.abs(Math.sin(P.walk)) * 0.05 : 0
    hunter.visible = !(P.inv > 0 && Math.floor(G.time * 12) % 2) && G.faint <= 0
    // the flashlight follows where you look
    const lx = P.x + fwdX * 0.5, lz = P.z + fwdZ * 0.5
    spot.position.set(lx - fwdZ * 0.3, 1.1, lz + fwdX * 0.3); spot.target.position.set(P.x + fwdX * 12, 1.1 + Math.tan(P.pitch * 0.6) * 12, P.z + fwdZ * 12)
    spot.angle = 0.42 + up('light') * 0.08; spot.intensity = (60 + up('light') * 20) * (G.flashT > 0 ? 6 : 1)
    glowAround.position.set(P.x, 2.5, P.z)
    // the camera, over your shoulder
    const dist = 5.2, cx = P.x - fwdX * dist * Math.cos(P.pitch) + fwdZ * 0.9, cz = P.z - fwdZ * dist * Math.cos(P.pitch) - fwdX * 0.9
    const t = camBlocked(P.x, P.z, cx, cz), tc = Math.max(0.12, t - 0.08)
    // when a wall is right behind you, the camera stays in front of it and rises up to look over your shoulder
    camera.position.set(P.x + (cx - P.x) * tc, 1.7 - Math.sin(P.pitch) * dist * tc + 0.6 + Math.max(0, 0.6 - tc) * 3, P.z + (cz - P.z) * tc)
    if (G.scare > 0) { camera.position.x += (R() - 0.5) * G.scare * 0.5; camera.position.y += (R() - 0.5) * G.scare * 0.5 }
    camera.lookAt(P.x + fwdX * 4, 1.5 + Math.tan(P.pitch) * 4, P.z + fwdZ * 4)
    // Wisp floats next to you
    const wx = P.x - fwdZ * 1.2 + fwdX * 0.6, wz = P.z + fwdX * 1.2 + fwdZ * 0.6
    wisp.position.lerp(new V3(wx, 2.1 + Math.sin(G.time * 2) * 0.2, wz), Math.min(1, dt * 3)); wisp.rotation.y = P.yaw + Math.PI
    // the rooms
    const room = currentRoom(); if (room && P.x > room.b.x0 + 0.8 && P.x < room.b.x1 - 0.8 && P.z > room.b.z0 + 1.2 && P.z < room.b.z1 - 1.2) enterRoom(room) // only lock the door once you're properly inside
    const where = room ? room.name : G.level.lobby ? 'Lobby' : G.level.boss && inB(G.level.boss.b, P.x, P.z) ? G.level.boss.name : 'Hallway'
    if (where !== G.where) { G.where = where; hooks.room?.(where) }
    puzzles(dt)
    for (const g of [...G.ghosts]) ghostStep(g, dt)
    vacuumStep(dt)
    bossRoomStep(dt)
    // things flying at you
    for (const s of [...G.shots]) { s.life -= dt; s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.m.position.set(s.x, s.y, s.z); s.m.rotation.x += dt * 6; s.m.rotation.z += dt * 4
      if (Math.hypot(s.x - P.x, s.z - P.z) < 0.8 && s.y < 2 && s.y > 0) { if (s.kind === 'pie') { G.splat = 2.5; say('SPLAT! Pie in your face!', 1.5); audio.bonk() } else if (s.kind === 'water') { G.slowT = 3; G.wet = 1.2; say('SPLASH! You are soaked and slow!', 1.5); audio.bonk() } else hurt(new V3(s.vx, 0, s.vz).normalize()); s.life = 0 }
      if (s.y < 0 || s.life <= 0) { scene.remove(s.m); G.shots.splice(G.shots.indexOf(s), 1) } }
    // coins
    const magnet = up('magnet') ? 4.5 : 1.8
    for (const c of [...G.coins]) { c.vy -= 14 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; if (c.y < 0.35) { c.y = 0.35; c.vy = Math.abs(c.vy) * 0.3; c.vx *= 0.8; c.vz *= 0.8 } const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz); if (d < magnet) { c.x += dx / d * 9 * dt; c.z += dz / d * 9 * dt } if (d < 0.6) { if (c.gem) S.gems++; else S.coins += 1; audio.coin(); scene.remove(c.m); G.coins.splice(G.coins.indexOf(c), 1); continue } c.m.position.set(c.x, c.y, c.z); c.m.rotation.y += dt * 4 }
    if (G.keyItem) { const K = G.keyItem; K.m.rotation.y += dt * 2; K.m.position.y = 1 + Math.sin(G.time * 3) * 0.2; if (Math.hypot(K.x - P.x, K.z - P.z) < 1.2) { scene.remove(K.m); G.keyItem = null; prog(S.floor).key = true; say(WISP_LINES.key, 4); hooks.sound?.('secret'); save() } }
    // doors swing, lights flicker, furniture wobbles when you search it
    for (const d of G.level.doors) { d.amt += ((d.open ? 1 : 0) - d.amt) * Math.min(1, dt * 5); d.pivot.rotation.y = (d.alongX ? -1 : 1) * d.amt * 1.5 }
    for (const l of G.level.hallLights) { const f = R() < 0.02 ? 0.1 : 1; l.intensity = 3 * f; l.userData.bulb.material.emissiveIntensity = f }
    for (const r of G.level.rooms) { if (r.flick > 0) { r.flick -= dt; r.light.light.intensity = R() < 0.5 ? r.light.power : 0 } else if (r.cleared) r.light.light.intensity = r.light.power
      for (const s of r.searchables) if (s.f.userData.shake > 0) { s.f.userData.shake -= dt; s.f.rotation.z = Math.sin(G.time * 40) * 0.05 * s.f.userData.shake * 2 } else s.f.rotation.z = 0
      if (r.puzzle?.kind === 'paintings') for (const it of r.puzzle.items) if (it.turning) { it.m.rotation.z *= 1 - Math.min(1, dt * 6); if (Math.abs(it.m.rotation.z) < 0.01) { it.m.rotation.z = 0; it.turning = false } } }
    // Wisp's hint: a sparkle near furniture that has something inside
    if (room) { const hint = room.searchables.find(s => !s.done && (s.key || s.ghost || s.coins) && Math.hypot(s.x - P.x, s.z - P.z) < 5); wisp.userData.light.intensity = hint ? 2.5 + Math.sin(G.time * 8) * 1.5 : 2.5 }
    G.prompt = nearest()?.label || null
  }

  // ── saving ──
  function save() { hooks.save?.(S) }

  // ── the loop ──
  let raf = 0, last = performance.now(), hudT = 0, alive = true
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize()
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now; if (!(dt > 0)) dt = 0; dt = Math.min(dt, 0.05)
    if (!G.menu) step(dt)
    renderer.render(scene, camera)
    G.msgT -= dt; if (G.msgT <= 0) G.msg = null
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; hooks.hud?.(hud()) }
  }
  function hud() {
    const B = G.bossE, T = G.tug
    return { hearts: P.hearts, max: maxHearts(), coins: S.coins, gems: S.gems, caught: S.caught, floor: S.floor, msg: G.msg, prompt: G.prompt, tug: T ? { hp: T.g.hp / T.g.maxHp, away: T.away, name: T.boss ? T.g.D.name : T.g.D.name } : null, boss: B ? { name: B.D.name, phase: B.phase, max: B.D.hp } : null, flash: P.flashCd, scare: G.scare, splat: G.splat, faint: G.faint > 0, key: S.floor >= 0 && prog(S.floor).key && !prog(S.floor).boss, vac: G.vac, locked: G.locked, goggles: G.goggles, gogBat: G.gogBat, hasGoggles: !!S.goggles || free, wet: G.wet || 0, slow: (G.slowT || 0) > 0 }
  }
  loadFloor(S.floor ?? -1)
  raf = requestAnimationFrame(frame)
  return {
    G, S,
    closeMenu() { G.menu = false; lockPointer() },
    goFloor(i) { G.menu = false; loadFloor(i); lockPointer() },
    buy(id) { const U = UPGRADES[id], lvl = up(id), cost = U.levels[lvl]; if (cost === undefined) return false; if (!free && S.coins < cost) { say(`You need ${cost} coins.`, 2); return false } if (!free) S.coins -= cost; S.up[id] = lvl + 1; if (id === 'heart') P.hearts = maxHearts(); hooks.sound?.('win'); save(); return true },
    lock() { lockPointer() },
    save,
    test: { P, flash, spawnGhost, loadFloor, step, currentRoom, nearest, setVac(on) { G.vac = on }, move(x, z) { G.keys = { KeyW: z > 0, KeyS: z < 0, KeyD: x > 0, KeyA: x < 0 } } },
    dispose() { alive = false; cancelAnimationFrame(raf); audio.close(); save(); ro.disconnect(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); canvas.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu); window.removeEventListener('mousemove', mm); document.removeEventListener('pointerlockchange', plc); canvas.removeEventListener('contextmenu', ctx); if (document.pointerLockElement === canvas) document.exitPointerLock(); renderer.dispose() },
  }
}
