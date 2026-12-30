// ── Talon Clash, Dragon Lands Part 3: boss fights, the tribe war and story mode ──
import * as THREE from 'three'

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }

export const BOSSES = {
  serpent: { name: 'the Great Sea Serpent', e: '🐍', x: 400, z: -190, hp: 420, reward: 'scale', wake: 130 },
  lava: { name: 'the Lava Beast', e: '🌋', x: -500, z: 400, hp: 520, reward: 'lavaheart', wake: 160 },
  shadow: { name: 'the Shadow Dragon', e: '🌑', x: -20, z: -260, hp: 750, reward: 'shadowcrown', wake: 150 },
}
export const BOSS_DECOS = { scale: { e: '🐍', name: 'Sea Serpent scale' }, lavaheart: { e: '❤️‍🔥', name: 'Heart of the Lava Beast' }, shadowcrown: { e: '👑', name: 'Crown of the Shadow Dragon' } }
export const SIDES = {
  sun: { name: 'the Sun Alliance', e: '🔥', tribes: ['skywing', 'sandwing', 'mudwing'], color: 0xff8a3a },
  moon: { name: 'the Moon Alliance', e: '🌙', tribes: ['icewing', 'seawing', 'nightwing', 'rainwing'], color: 0x8ab8ff },
}
export const WAR_CAMP = { x: 40, z: 70 }
export const FIELDS = [[-120, 10], [70, -30], [-40, -110], [150, 170], [-200, -170]]
export const STORY = [
  { title: 'A Prophecy at Jade Mountain', goal: 'Go inside Jade Mountain Academy', text: 'Strange shadows are falling across the sky. The teachers at Jade Mountain have found an old prophecy… and they think it is about YOU. Fly to Jade Mountain Academy and go inside.' },
  { title: 'The Lost Scrolls', goal: 'Find the 3 prophecy scrolls 📜', text: '"When the three moons shine brightest, a shadow will rise, and one small dragon will stand against it." The rest of the prophecy is on 3 lost scrolls: on the Ice Palace, the Desert Stronghold and the Sea Palace. Find them!' },
  { title: 'The Monster Under the Waves', goal: 'Defeat the Great Sea Serpent 🐍', text: 'The scrolls say the shadow woke an ancient monster in the Sea Kingdom: the Great Sea Serpent. It is attacking SeaWing towns. Fly to the bay and defeat it!' },
  { title: 'The Fire Mountain', goal: 'Defeat the Lava Beast 🌋', text: 'Far to the southwest, the volcano of the NightWings is rumbling. Something huge is climbing out of the lava. Stop the Lava Beast!' },
  { title: 'Wings Together', goal: 'Join a side at the war camp ⚔️ and win 2 battlefields', text: 'The shadow has made the kingdoms fight each other! Go to the war camp on the plains, pick a side, and win battles to show that dragons are stronger together.' },
  { title: 'Across the Endless Ocean', goal: 'Fly to Pantala and go inside the Great Hive 🐝', text: 'The last scroll says the answer lies across the ocean. Fly west all the way to Pantala and visit the Great Hive.' },
  { title: 'The Brightest Night', goal: 'At night, defeat the Shadow Dragon 🌑', text: 'The three moons are almost full. When night falls, the Shadow Dragon will rise over the mountains of the Ice Kingdom. This is it. Fly there at night and face it!' },
]
export const SCROLLS = [[-60, 64, -370], [-300, 34, 60], [420, 40, -50]]

function serpentModel() {
  const g = new THREE.Group(), skin = M(0x2a9aaa, { roughness: 0.35, metalness: 0.3, emissive: 0x0a3a4a, emissiveIntensity: 0.4 }), fin = M(0x5ad8c8, { side: THREE.DoubleSide, emissive: 0x1a5a5a })
  const segs = []
  for (let k = 0; k < 14; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(4.2 - k * 0.18, 14, 10), skin); g.add(s); segs.push(s); if (k % 2 === 0) { const f = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4, 4), fin); f.position.y = 4; s.add(f) } }
  const head = new THREE.Group(); g.add(head)
  head.add(at(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), skin), 0, 0, 0)); const jaw = at(new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, 7), skin), 0, -2.6, -4); head.add(jaw)
  head.add(at(new THREE.Mesh(new THREE.BoxGeometry(5.4, 2, 8), skin), 0, 0.4, -5))
  for (const sd of [-1, 1]) { head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe14a })), sd * 2.4, 1.6, -4)); const h = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 6), M(0xd8f0f0)); h.position.set(sd * 2.2, 4, 1); h.rotation.x = -0.6; head.add(h) }
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return { g, segs, head }
}
function lavaModel() {
  const g = new THREE.Group(), rock = M(0x2a2020, { flatShading: true }), glow = new THREE.MeshStandardMaterial({ color: 0xff5a1a, emissive: 0xff3a00, emissiveIntensity: 1.6 })
  const body = at(new THREE.Mesh(new THREE.DodecahedronGeometry(11, 1), rock), 0, 10, 0); g.add(body)
  for (let k = 0; k < 18; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, 0.6), glow); const a = k * 0.35; c.position.set(Math.cos(a) * 10.6, 6 + (k % 5) * 2.5, Math.sin(a) * 10.6); c.rotation.set(Math.random(), a, Math.random()); g.add(c) }
  const head = at(new THREE.Group(), 0, 24, -3); g.add(head); head.add(new THREE.Mesh(new THREE.DodecahedronGeometry(6, 0), rock))
  for (const sd of [-1, 1]) { head.add(at(new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), glow), sd * 2.4, 1, -4.8)); head.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.2, 6, 5), rock), sd * 3.5, 5, 0)) }
  const arms = [-1, 1].map(sd => { const a = new THREE.Group(); a.position.set(sd * 11, 16, 0); a.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(4, 0), rock), sd * 3, -4, 0)); a.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 0), rock), sd * 5, -11, 0)); a.add(at(new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), glow), sd * 5, -11, -4)); g.add(a); return a })
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return { g, head, arms }
}

export function createPart3(C) {
  const { scene, P, height, emit, msg, xp, save, getTribe, tribeKey, makeDragonModel } = C
  save.bosses ||= {}; save.war ||= { side: null, fields: [] }; save.story ??= 0; save.scrolls ||= []
  const TR = () => getTribe(tribeKey)
  P.maxHp = Math.round((TR().maxHp || 100) * 1.6); P.hp ??= P.maxHp
  const enemyShots = [], foes = []
  let clawCd = 0, hurtT = 0
  // ── your health ──
  function hurt(n) {
    if (C.inside()) return
    n *= 1 - (TR().resist || 0); P.hp -= n; hurtT = 0.3; emit({ type: 'hurt' })
    if (P.hp <= 0) { P.hp = P.maxHp; Object.assign(P, { x: C.home.x, y: Math.max(height(C.home.x, C.home.z), 0) + 30, z: C.home.z, v: 0, vy: 0 }); msg('😵 You got knocked out! Your friends carried you back home. Heal up and try again!'); for (const b of Object.values(boss)) if (b.awake) { b.awake = false; b.hp = Math.min(b.max, b.hp + b.max * 0.3) } endBattle(false) }
  }
  const shoot = (from, to, speed, dmg, color, size = 1.4, arc = 0) => {
    const d = to.clone().sub(from), len = d.length() || 1, v = d.multiplyScalar(speed / len); v.y += arc
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3 })); m.position.copy(from); scene.add(m)
    enemyShots.push({ m, v, dmg, t: 4, arc: !!arc })
  }
  // ── the bosses ──
  const serp = serpentModel(), lava = lavaModel(), shadowM = makeDragonModel('nightwing')
  serp.g.visible = false; lava.g.visible = false; shadowM.visible = false
  shadowM.scale.multiplyScalar(6); shadowM.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (o.material.color) o.material.color.multiplyScalar(0.45); if (o.material.emissive) { o.material.emissive.setHex(0x3a0a5a); o.material.emissiveIntensity = 0.5 } } })
  scene.add(serp.g, lava.g, shadowM)
  const lavaY = height(-500, 400) - 2
  const boss = Object.fromEntries(Object.entries(BOSSES).map(([id, D]) => [id, { id, ...D, max: D.hp, hp: D.hp, awake: false, t: 0, atk: 3, x: D.x, y: 30, z: D.z, a: 0 }]))
  const bossPos = (b) => b.id === 'serpent' ? serp.head.getWorldPosition(new THREE.Vector3()) : b.id === 'lava' ? new THREE.Vector3(b.x, lavaY + 32, b.z) : shadowM.position.clone()
  const bossR = { serpent: 9, lava: 16, shadow: 14 }
  function damageBoss(b, n) {
    if (!b.awake || b.hp <= 0) return
    b.hp -= n
    if (b.id === 'shadow' && b.hp < b.max / 2 && !b.minions) { b.minions = true; for (let k = 0; k < 2; k++) spawnFoe('nightwing', b.x + (k ? 20 : -20), b.y, b.z, true); msg('🌑 The Shadow Dragon calls its shadow minions!') }
    if (b.hp <= 0) {
      b.awake = false; save.bosses[b.id] = true; save.decos ||= []; save.decos.push(b.reward)
      emit({ type: 'dialog', who: `🏆 You defeated ${b.name}!`, text: `The whole land cheers! You earned 200 XP and 50 coins, and the ${BOSS_DECOS[b.reward].e} ${BOSS_DECOS[b.reward].name} is now a decoration for your den.` })
      emit({ type: 'earn', key: `wof-boss-${b.id}`, n: 50 }); xp(200); emit({ type: 'save' })
      if (b.id === 'serpent') serp.g.visible = false; if (b.id === 'shadow') shadowM.visible = false
      checkStory()
    }
  }
  function stepBoss(b, dt, T) {
    if (save.bosses[b.id]) return
    const d = Math.hypot(P.x - b.x, P.z - b.z)
    const allowed = b.id !== 'shadow' || (save.story >= 6 && C.night() > 0.45)
    if (!b.awake && allowed && d < b.wake && !C.inside()) { b.awake = true; b.hp = Math.max(b.hp, b.max * 0.5); emit({ type: 'boss', name: b.name, e: b.e }) }
    if (b.awake && (d > 320 || C.inside() || !allowed)) { b.awake = false; b.hp = b.max }
    b.t += dt
    const target = new THREE.Vector3(P.x, P.y, P.z)
    if (b.id === 'serpent') {
      serp.g.visible = b.awake || d < 400
      // the serpent's body arcs out of the water, and it dives and pops up somewhere else
      if (b.awake && b.t > 9) { b.t = 0; b.x = BOSSES.serpent.x + (Math.random() - 0.5) * 120; b.z = BOSSES.serpent.z + (Math.random() - 0.5) * 120; msg('🐍 The serpent dived under the waves… where will it come up?') }
      const rise = Math.min(1, b.t / 1.2), face = Math.atan2(P.x - b.x, P.z - b.z)
      serp.segs.forEach((s, k) => { const u = k / 13, ang = face + Math.PI * 0.6; s.position.set(b.x + Math.sin(ang) * u * 40, (Math.sin(u * Math.PI) * 22 - 8) * rise + Math.sin(T * 2 + k * 0.6) * 1.2, b.z + Math.cos(ang) * u * 40) })
      serp.head.position.set(b.x - Math.sin(face) * 0, 18 * rise + Math.sin(T * 2) * 1.5, b.z); serp.head.lookAt(P.x, P.y, P.z)
      if (b.awake && (b.atk -= dt) <= 0) { b.atk = 2.6; shoot(bossPos(b), target, 42, 14, 0x3ab8ff, 1.6) }
    } else if (b.id === 'lava') {
      lava.g.visible = b.awake || d < 300
      const up = b.awake ? Math.min(1, (b.up = (b.up || 0) + dt * 0.4)) : Math.max(0, (b.up = (b.up || 0) - dt * 0.4))
      lava.g.position.set(b.x, lavaY - 30 + up * 46, b.z); lava.g.rotation.y = Math.atan2(P.x - b.x, P.z - b.z) + Math.PI
      lava.arms.forEach((a, i) => (a.rotation.x = Math.sin(T * 1.5 + i * 3) * 0.4))
      if (b.awake && up > 0.9 && (b.atk -= dt) <= 0) { b.atk = 2.2; shoot(new THREE.Vector3(b.x, lavaY + 50, b.z), target, 34, 16, 0xff5a1a, 2.2, 18) }
      if (b.awake && up > 0.9 && (b.ring = (b.ring ?? 8) - dt) <= 0) { b.ring = 9; b.ringR = 2; msg('🌋 ERUPTION! Fly up high to dodge the lava wave!') }
      if (b.ringR) { b.ringR += dt * 45; ring.visible = true; ring.position.set(b.x, lavaY + 4, b.z); ring.scale.setScalar(b.ringR); if (Math.abs(Math.hypot(P.x - b.x, P.z - b.z) - b.ringR) < 5 && P.y < lavaY + 22) { hurt(18); b.ringR = null; ring.visible = false } if (b.ringR > 140) { b.ringR = null; ring.visible = false } }
    } else {
      shadowM.visible = b.awake
      if (b.awake) {
        // the Shadow Dragon circles, then dives straight at you
        if (!b.dive) { b.a += dt * 0.35; b.x = BOSSES.shadow.x + Math.cos(b.a) * 70; b.z = BOSSES.shadow.z + Math.sin(b.a) * 70; b.y = 90 + Math.sin(T) * 10 } else { const tgt = b.dive; b.x += (tgt.x - b.x) * dt * 1.6; b.y += (tgt.y - b.y) * dt * 1.6; b.z += (tgt.z - b.z) * dt * 1.6; if (Math.hypot(P.x - b.x, P.y - b.y, P.z - b.z) < 14) { hurt(22); b.dive = null } if ((b.diveT -= dt) <= 0) b.dive = null }
        shadowM.position.set(b.x, b.y, b.z); shadowM.rotation.y = b.dive ? Math.atan2(-(P.x - b.x), -(P.z - b.z)) : -b.a - Math.PI; shadowM.userData.animate(T * 0.6, null, null)
        if ((b.atk -= dt) <= 0) { b.atk = 2.6; if (Math.random() < 0.35) { b.dive = { x: P.x, y: P.y, z: P.z }; b.diveT = 2.5; msg('🌑 The Shadow Dragon is diving at you! Dodge!') } else for (let k = -1; k <= 1; k++) shoot(new THREE.Vector3(b.x, b.y, b.z), target.clone().add(new THREE.Vector3(k * 12, 0, 0)), 38, 12, 0x8a3aff, 1.6) }
      }
    }
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring)
  // ── the war ──
  const camp = new THREE.Group(); camp.position.set(WAR_CAMP.x, Math.max(height(WAR_CAMP.x, WAR_CAMP.z), 0), WAR_CAMP.z); scene.add(camp)
  camp.add(at(new THREE.Mesh(new THREE.ConeGeometry(8, 9, 6), M(0xd8c8a0)), 0, 4.5, 0))
  for (const [sd, col] of [[-1, SIDES.sun.color], [1, SIDES.moon.color]]) { camp.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 14, 6), M(0x5a4030)), sd * 11, 7, 0)); camp.add(at(new THREE.Mesh(new THREE.PlaneGeometry(5, 3.2), M(col, { side: THREE.DoubleSide })), sd * 11 + sd * 2.5, 12, 0)) }
  const campSign = C.sprite('⚔️', 7); campSign.position.y = 20; camp.add(campSign)
  const flags = FIELDS.map(([x, z], i) => { const g = new THREE.Group(), h = Math.max(height(x, z), 0); g.position.set(x, h, z); scene.add(g); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 22, 6), M(0x3a3a3a)), 0, 11, 0)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), M(0xaaaaaa, { side: THREE.DoubleSide })); fl.position.set(4, 19, 0); g.add(fl); const rg = new THREE.Mesh(new THREE.RingGeometry(58, 60, 64), new THREE.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); rg.rotation.x = -Math.PI / 2; rg.position.y = 1; g.add(rg); return { g, fl, rg, x, z, i } })
  const paintFlags = () => flags.forEach(f => { const won = save.war.fields.includes(f.i), side = save.war.side; f.fl.material.color.setHex(won && side ? SIDES[side].color : 0x8a8a8a); f.rg.visible = !!side && !won })
  paintFlags()
  let battle = null
  function spawnFoe(tribe, x, y, z, enemy, field) { const m = makeDragonModel(tribe); scene.add(m); const f = { tribe, m, x, y, z, hp: enemy ? 45 : 60, enemy, atk: 1 + Math.random() * 2, yaw: 0, field }; foes.push(f); return f }
  function startBattle(f) {
    const side = SIDES[save.war.side], other = SIDES[save.war.side === 'sun' ? 'moon' : 'sun']
    battle = { f, n: 6 }
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; spawnFoe(other.tribes[k % other.tribes.length], f.x + Math.cos(a) * 45, 40 + k * 3, f.z + Math.sin(a) * 45, true, f.i) }
    for (let k = 0; k < 3; k++) spawnFoe(side.tribes[k % side.tribes.length], P.x + (k - 1) * 10, P.y, P.z + 8, false, f.i)
    emit({ type: 'boss', name: `Battle for battlefield ${f.i + 1}!`, e: '⚔️' }); msg(`⚔️ ${other.name} attacks! Your ${side.name} soldiers are with you. Defeat all 6 enemies!`)
  }
  function endBattle(won) {
    if (!battle) return
    const f = battle.f
    for (const q of [...foes]) if (q.field === f.i) { scene.remove(q.m); foes.splice(foes.indexOf(q), 1) }
    battle = null
    if (won) {
      save.war.fields.push(f.i); paintFlags(); xp(60); emit({ type: 'earn', key: `wof-field-${f.i}`, n: 15 })
      if (save.war.fields.length >= FIELDS.length) { emit({ type: 'dialog', who: `${SIDES[save.war.side].e} ${SIDES[save.war.side].name} WINS THE WAR!`, text: 'You won every battlefield! The kingdoms agree to make peace, and they will sing songs about you. +150 XP and a victory banner for your den!' }); save.decos ||= []; save.decos.push('warbanner'); xp(150); emit({ type: 'earn', key: 'wof-war-won', n: 50 }) }
      else msg(`🏳️ Battlefield won! (${save.war.fields.length}/${FIELDS.length}) Fly to the next red ring.`)
      emit({ type: 'save' }); checkStory()
    } else msg('🏳️ You retreated from the battle. Try again when you are ready!')
  }
  function stepFoes(dt) {
    for (const q of [...foes]) {
      let tgt = null, td = 1e9
      if (q.enemy) { const dp = Math.hypot(P.x - q.x, P.y - q.y, P.z - q.z); tgt = { x: P.x, y: P.y, z: P.z, me: true }; td = dp; for (const a of foes) if (!a.enemy) { const d2 = Math.hypot(a.x - q.x, a.y - q.y, a.z - q.z); if (d2 < td) { td = d2; tgt = a } } }
      else for (const a of foes) if (a.enemy) { const d2 = Math.hypot(a.x - q.x, a.y - q.y, a.z - q.z); if (d2 < td) { td = d2; tgt = a } }
      if (!tgt) { const tx = P.x + 10, tz = P.z + 10; q.x += (tx - q.x) * dt; q.z += (tz - q.z) * dt; q.y += (P.y - q.y) * dt } else {
        const dx = tgt.x - q.x, dy = tgt.y - q.y, dz = tgt.z - q.z, d = Math.hypot(dx, dy, dz) || 1, want = 18
        const sp = (d > want ? 26 : -8) * dt; q.x += dx / d * sp; q.y += dy / d * sp; q.z += dz / d * sp; q.yaw = Math.atan2(-dx, -dz)
        if ((q.atk -= dt) <= 0 && d < 60) { q.atk = 1.8 + Math.random() * 1.5; if (tgt.me) shoot(new THREE.Vector3(q.x, q.y, q.z), new THREE.Vector3(P.x, P.y, P.z), 40, 6, getTribe(q.tribe).breath?.color ?? 0xff5a1a, 0.8); else { tgt.hp -= 12; if (tgt.hp <= 0) killFoe(tgt) } }
      }
      q.y = Math.max(q.y, Math.max(height(q.x, q.z), 0) + 4)
      q.m.position.set(q.x, q.y, q.z); q.m.rotation.y = q.yaw; q.m.userData.animate(performance.now() / 1000 + q.atk, null, null)
    }
  }
  function killFoe(q) {
    scene.remove(q.m); foes.splice(foes.indexOf(q), 1)
    if (q.enemy && battle && q.field === battle.f.i) { battle.n--; if (battle.n <= 0) endBattle(true) }
  }
  // ── story mode: scrolls, and keeping track of chapters ──
  const scrollSprites = SCROLLS.map(([x, y, z], i) => { const s = C.sprite('📜', 4); s.position.set(x, y, z); s.visible = false; scene.add(s); return { s, x, y, z, i } })
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 400, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(beam)
  const storyTarget = () => [[185, -60], [null], [boss.serpent.x, boss.serpent.z], [-500, 400], [WAR_CAMP.x, WAR_CAMP.z], [-1230, -120], [BOSSES.shadow.x, BOSSES.shadow.z]][save.story]
  function checkStory() {
    const ch = save.story; if (ch >= STORY.length) return
    let done = false
    if (ch === 1) done = save.scrolls.length >= 3
    if (ch === 2) done = !!save.bosses.serpent
    if (ch === 3) done = !!save.bosses.lava
    if (ch === 4) done = save.war.fields.length >= 2
    if (ch === 6) done = !!save.bosses.shadow
    if (done) advance()
  }
  function advance() {
    save.story++; xp(75); emit({ type: 'earn', key: `wof-story-${save.story}`, n: 15 }); emit({ type: 'save' })
    if (save.story >= STORY.length) { save.decos ||= []; save.decos.push('herocrown'); emit({ type: 'dialog', who: '📖 THE END: Hero of the Two Continents', text: 'The Shadow Dragon fades into the light of the three moons. Every tribe, from Pyrrhia to Pantala to the Dungeon Isles, flies out to celebrate. The prophecy was about you all along. 🌕🌕🌕 (+100 coins and the Hero Crown for your den!)' }); emit({ type: 'earn', key: 'wof-story-end', n: 100 }) }
    else { const S = STORY[save.story]; setTimeout(() => emit({ type: 'dialog', who: `📖 Chapter ${save.story + 1}: ${S.title}`, text: S.text }), 400) }
  }
  function onEnter(id) { if (save.story === 0 && id === 'jade') advance(); if (save.story === 5 && id === 'hive') advance() }
  if (save.story === 0 && !save.storyShown) { save.storyShown = true; setTimeout(() => emit({ type: 'dialog', who: `📖 Chapter 1: ${STORY[0].title}`, text: STORY[0].text }), 2500) }

  return {
    // breath shots steer toward the nearest boss or enemy in front of you
    aim() {
      const me = new THREE.Vector3(P.x, P.y, P.z), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let best = null, bd = 120
      const consider = (pos) => { const d = pos.distanceTo(me); if (d < bd && ((pos.x - P.x) * fx + (pos.z - P.z) * fz) / (d || 1) > 0.5) { bd = d; best = pos } }
      for (const b of Object.values(boss)) if (b.awake) consider(bossPos(b))
      for (const q of foes) if (q.enemy) consider(new THREE.Vector3(q.x, q.y, q.z))
      return best
    },
    // your breath shots and claws hit bosses and enemy soldiers
    hitShot(pos, dmg) {
      for (const b of Object.values(boss)) if (b.awake && pos.distanceTo(bossPos(b)) < bossR[b.id] + 2) { damageBoss(b, dmg); return true }
      for (const q of foes) if (q.enemy && Math.hypot(pos.x - q.x, pos.y - q.y, pos.z - q.z) < 5) { q.hp -= dmg; if (q.hp <= 0) killFoe(q); return true }
      return false
    },
    claw() {
      if (clawCd > 0) return; clawCd = 0.45
      const dmg = (TR().claw?.damage ?? 8) * 2, me = new THREE.Vector3(P.x, P.y, P.z)
      for (const b of Object.values(boss)) if (b.awake && me.distanceTo(bossPos(b)) < bossR[b.id] + 8) { damageBoss(b, dmg); return }
      for (const q of foes) if (q.enemy && Math.hypot(P.x - q.x, P.y - q.y, P.z - q.z) < 9) { q.hp -= dmg; if (q.hp <= 0) killFoe(q); return }
    },
    interact() {
      if (Math.hypot(P.x - WAR_CAMP.x, P.z - WAR_CAMP.z) < 18) { if (save.war.side) emit({ type: 'dialog', who: `${SIDES[save.war.side].e} War camp of ${SIDES[save.war.side].name}`, text: `Battlefields won: ${save.war.fields.length}/${FIELDS.length}. Fly into a red ring ⚔️ to start a battle!`, actions: [['switchSide', null, 'Switch sides']] }); else emit({ type: 'dialog', who: '⚔️ The War Camp', text: 'The shadow has turned the kingdoms against each other! Which side will you fight for? Win battlefields to end the war.', actions: [['side', 'sun', '🔥 Sun Alliance (SkyWing, SandWing, MudWing)'], ['side', 'moon', '🌙 Moon Alliance (IceWing, SeaWing, NightWing, RainWing)']] }); return true }
      return false
    },
    act(kind, arg) { if (kind === 'side') { save.war.side = arg; paintFlags(); msg(`${SIDES[arg].e} You joined ${SIDES[arg].name}! Fly into a red ring on the map ⚔️ to start a battle.`); emit({ type: 'save' }) } if (kind === 'switchSide') { save.war = { side: null, fields: [] }; paintFlags(); emit({ type: 'save' }) } },
    onEnter,
    update(dt, T) {
      clawCd -= dt; hurtT -= dt
      if (P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + dt * (TR().regen ? 4 : 1.5))
      for (const b of Object.values(boss)) stepBoss(b, dt, T)
      // battles start when you fly into a battlefield
      if (save.war.side && !battle && !C.inside()) for (const f of flags) if (!save.war.fields.includes(f.i) && Math.hypot(P.x - f.x, P.z - f.z) < 58) { startBattle(f); break }
      if (battle && Math.hypot(P.x - battle.f.x, P.z - battle.f.z) > 160) endBattle(false)
      stepFoes(dt)
      for (const f of flags) { f.fl.rotation.y = Math.sin(T * 2 + f.i) * 0.3 }
      // enemy shots
      for (const s of [...enemyShots]) { s.t -= dt; if (s.arc) s.v.y -= 22 * dt; s.m.position.addScaledVector(s.v, dt); const hit = s.m.position.distanceTo(new THREE.Vector3(P.x, P.y, P.z)) < 3.5; if (hit) hurt(s.dmg); if (hit || s.t <= 0 || s.m.position.y < Math.max(height(s.m.position.x, s.m.position.z), 0) - 1) { scene.remove(s.m); enemyShots.splice(enemyShots.indexOf(s), 1) } }
      // story: scrolls appear during chapter 2, and a beam of light shows where to go
      for (const sc of scrollSprites) { sc.s.visible = save.story === 1 && !save.scrolls.includes(sc.i); if (sc.s.visible) { sc.s.position.y = sc.y + Math.sin(T * 2 + sc.i) * 0.8; if (Math.hypot(P.x - sc.x, P.y - sc.y, P.z - sc.z) < 8) { save.scrolls.push(sc.i); msg(`📜 You found a prophecy scroll! (${save.scrolls.length}/3)`); emit({ type: 'save' }); checkStory() } } }
      const tg = storyTarget(); beam.visible = !!(tg && tg[0] != null) && !C.inside(); if (beam.visible) beam.position.set(tg[0], 150, tg[1])
      if (save.story === 1 && !C.inside()) { const left = scrollSprites.filter(q => !save.scrolls.includes(q.i)); beam.visible = left.length > 0; if (left[0]) beam.position.set(left[0].x, 150, left[0].z) }
    },
    hud() {
      const awake = Object.values(boss).find(b => b.awake)
      return {
        hp: Math.round(P.hp), maxHp: P.maxHp, hurt: hurtT > 0,
        boss: awake ? { name: awake.name, e: awake.e, hp: Math.max(0, awake.hp), max: awake.max } : battle ? { name: `Battle! Enemies left: ${battle.n}`, e: '⚔️', hp: battle.n, max: 6 } : null,
        story: save.story < STORY.length ? { ch: save.story + 1, title: STORY[save.story].title, goal: STORY[save.story].goal + (save.story === 1 ? ` (${save.scrolls.length}/3)` : save.story === 4 ? ` (${save.war.fields.length}/2)` : '') } : { ch: 0, title: 'The End', goal: 'You saved the Dragon Lands! 🌕' },
        war: save.war.side ? `${SIDES[save.war.side].e} ${save.war.fields.length}/${FIELDS.length}` : null,
        marks: [...Object.values(boss).filter(b => !save.bosses[b.id]).map(b => [b.x, b.z, '💀', true]), [WAR_CAMP.x, WAR_CAMP.z, '⚔️', true], ...(save.war.side ? flags.filter(f => !save.war.fields.includes(f.i)).map(f => [f.x, f.z, '🚩', true]) : [])],
        prompt: Math.hypot(P.x - WAR_CAMP.x, P.z - WAR_CAMP.z) < 18 ? '⚔️ Press E at the war camp' : null,
      }
    },
    debug: { boss, foes, flags, startBattle, damageBoss, advance, enemyShots },
  }
}
