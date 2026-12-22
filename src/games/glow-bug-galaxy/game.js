// ── Glow Bug Galaxy: exploring (pure rules, no THREE) ───────────────────
// Walk around in first person, bump into monsters (that starts a card battle,
// run by the screen with battle.js), pick things up, solve puzzles.
import { SAVE_KEY, DIFFICULTY, MONSTERS, CAPTAINS, CARD_MASTER, STARTER_DECK, PLAYER_CARDS, SKILLS, WANDS, VEHICLES, BLOOP_LINES, CARDS, PRESET_DECKS, refreshCustomCards } from './data.js'
import { pixelPetPower } from '../../hub/pixelPet.js'
import { buildWorld, groundH, biomeAt, beamPath, WATER_Y, LAVA_Y, VOLCANO } from './world.js'

export function newSave(name, diff, preset) {
  const start = PRESET_DECKS[preset]?.deck || STARTER_DECK
  const cards = {}; for (const id of start) cards[id] = (cards[id] || 0) + 1
  return { v: 1, name: name || 'Nova', diff: diff || 'normal', zone: 'over', pos: null, lantern: 'home', lit: { home: true }, hp: DIFFICULTY[diff || 'normal'].hp,
    coins: 0, gems: 0, keys: 0, potions: 0, seeds: 0, orbs: 0, xp: 0, level: 1, cards, deck: start.slice(), preset: preset || 'glow', got: {}, solved: {}, badges: {}, powers: { jump: true },
    skills: {}, eggs: [], pets: [], pet: null, hat: 'none', robe: 'glow', wand: 'stick', effect: 'none', vehicle: 'none', house: 'ruins', owned: { hat: ['none'], robe: ['glow'], wand: ['stick'], effect: ['none'], vehicle: ['none'], house: ['ruins'] },
    garden: [], beatMaster: false, stars: 0, day: 0, cheats: {}, wins: 0, talked: 0 }
}

const DT = 1 / 60, R = 0.35, H = 1.6, STEP = 0.45, GRAV = 20
export const xpFor = (lvl) => 20 + lvl * 15

export function createGame(save, emit, opts = {}) {
  const W = buildWorld(), dev = !!opts.dev
  for (const c of refreshCustomCards()) if (CARDS[c.id] && !(save.cards[c.id] >= 2)) save.cards[c.id] = 2 // cards you designed: 2 of each
  save.deck = save.deck.filter(id => CARDS[id]); for (const id of Object.keys(save.cards)) if (!CARDS[id]) delete save.cards[id]
  if (save.deck.length < 8) save.deck = STARTER_DECK.slice()
  if (dev) { for (const k of ['dig', 'swim', 'fly', 'teleport']) save.powers[k] = true; for (const id of PLAYER_CARDS) save.cards[id] = Math.max(save.cards[id] || 0, 2) }
  const S = { save, W, t: 0, paused: false, over: false, p: null, mons: [], spawnT: {}, msgCool: {}, time: 0.3, weather: 'clear', weatherT: 60, tornado: null, cardRain: 0, others: {}, simon: null, race: null, safe: null, invuln: 0, cheatJump: false, tiny: false }
  const say = (text, key, cool = 8) => { const now = S.t / 60; if (key && S.msgCool[key] > now) return; if (key) S.msgCool[key] = now + cool; emit({ type: 'msg', text }) }
  const sfx = (s) => emit({ type: 'sfx', s })
  const write = () => { try { save.pos = { zone: S.p.zone, x: S.p.x, y: S.p.y, z: S.p.z }; localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  const maxHp = () => DIFFICULTY[save.diff].hp + (save.level - 1) * 3 + (save.skills.hp1 ? 5 : 0) + (save.skills.hp2 ? 8 : 0) + save.orbs * 2
  if (save.hp > maxHp()) save.hp = maxHp()

  // ── solid things ──
  const solid = (b) => b.puzzle ? !save.solved[b.puzzle] : true
  const blockBoxes = () => (W.puzzles.tomb.blocks || []).map(b => ({ x0: b.x - 1, x1: b.x + 1, y0: b.y - 1, y1: b.y + 1.8, z0: b.z - 1, z1: b.z + 1, kind: 'block', blk: b }))
  const boxes = (zone) => zone === 'over' ? W.boxes.over.concat(blockBoxes()) : W.boxes.under
  function floorAt(zone, x, z, y) {
    let f = groundH(zone, x, z), kind = 'ground'
    for (const b of boxes(zone)) if (solid(b) && b.y1 <= y + STEP && b.y1 > f && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) { f = b.y1; kind = b.kind }
    return { y: f, kind }
  }
  function collide(zone, x, z, y, ox, oz) {
    for (const b of boxes(zone)) {
      if (!solid(b) || y + STEP >= b.y1 || y + H <= b.y0) continue
      if (b.ring) { // the magma barrier: a ring around the crater
        const d = Math.hypot(x - VOLCANO.x, z - VOLCANO.z), inside = Math.hypot(ox - VOLCANO.x, oz - VOLCANO.z) < VOLCANO.crater
        if (!inside && d < VOLCANO.crater + 1) { x = ox; z = oz; say('A wall of grumpy magma blocks the crater! "Beat all FOUR Card Captains and I\'ll let you in," it grumbles.', 'magma', 12) }
        continue
      }
      if (x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R) {
        if (b.kind === 'block') { pushBlock(b.blk, x - ox, z - oz); }
        const dl = x - (b.x0 - R), dr = b.x1 + R - x, dn = z - (b.z0 - R), ds = b.z1 + R - z, m = Math.min(dl, dr, dn, ds)
        if (m === dl) x = b.x0 - R; else if (m === dr) x = b.x1 + R; else if (m === dn) z = b.z0 - R; else z = b.z1 + R
      }
    }
    for (const q of W.trees) { if (q.zone !== zone || y > q.y + 3) continue; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), mm = q.r + R; if (d < mm && d > 1e-4) { x = q.x + dx / d * mm; z = q.z + dz / d * mm } }
    const gh = groundH(zone, x, z)
    if (gh > y + STEP) { if (groundH(zone, x, oz) <= y + STEP) z = oz; else if (groundH(zone, ox, z) <= y + STEP) x = ox; else { x = ox; z = oz } }
    return [x, z]
  }
  // push a stone block (the desert tomb puzzle)
  function pushBlock(b, dx, dz) {
    const ax = Math.abs(dx) > Math.abs(dz), step = 0.06
    const nx = b.x + (ax ? Math.sign(dx) * step : 0), nz = b.z + (ax ? 0 : Math.sign(dz) * step)
    if (W.trees.some(q => q.zone === 'over' && Math.hypot(q.x - nx, q.z - nz) < 1.6)) return
    if (W.boxes.over.some(o => solid(o) && nx + 1 > o.x0 && nx - 1 < o.x1 && nz + 1 > o.z0 && nz - 1 < o.z1 && o.y1 > b.y)) return
    b.x = nx; b.z = nz; b.y = groundH('over', nx, nz)
    const T = W.puzzles.tomb
    if (!save.solved.tomb && T.plates.every(pl => T.blocks.some(bl => Math.hypot(bl.x - pl.x, bl.z - pl.z) < 1.2))) solve('tomb', 'Click… CLUNK. Both stones are on the plates, and the tomb door slides open!')
  }
  function solve(id, text) { save.solved[id] = true; sfx('solve'); say(text); emit({ type: 'solved', id }); write() }

  // ── the player ──
  function spawnAt(lanternId) {
    const L = W.lanterns.find(l => l.id === lanternId) || W.lanterns[0]
    place(L.zone, L.x - 2, L.z + 2)
  }
  function place(zone, x, z, y) { S.p = { zone, x, z, y: y ?? groundH(zone, x, z), vx: 0, vy: 0, vz: 0, yaw: S.p?.yaw ?? Math.PI, pitch: 0, ground: true, swim: false, fly: 100, inv: 60 }; S.safe = { zone, x, y: S.p.y, z } }
  if (save.pos && groundH(save.pos.zone, save.pos.x, save.pos.z) > -50) { place(save.pos.zone, save.pos.x, save.pos.z, Math.max(save.pos.y, groundH(save.pos.zone, save.pos.x, save.pos.z))); S.p.yaw = 0 }
  else { place('over', 0, 8); S.p.yaw = 0 }
  // the desert blocks remember where you pushed them
  if (save.blocks) W.puzzles.tomb.blocks.forEach((b, i) => Object.assign(b, save.blocks[i] || {}))
  for (const m of W.puzzles.lair.mirrors) m.o = save.mirrors?.[W.puzzles.lair.mirrors.indexOf(m)] ?? 0

  const fwd = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)]
  function stepPlayer(I) {
    const p = S.p, veh = VEHICLES[save.vehicle] || VEHICLES.none
    if (p.inv > 0) p.inv--
    p.yaw += I.yawDelta || 0; p.pitch = Math.max(-1.45, Math.min(1.45, p.pitch + (I.pitchDelta || 0)))
    const [fx, fz] = fwd(p.yaw), iz = (I.fwd ? 1 : 0) - (I.back ? 1 : 0), ix = (I.right ? 1 : 0) - (I.left ? 1 : 0)
    let wx = fx * iz + (-fz) * ix, wz = fz * iz + fx * ix; const wl = Math.hypot(wx, wz); if (wl) { wx /= wl; wz /= wl }
    const spd = (p.swim ? 4 : 7) * veh.speed * (I.run ? 1.35 : 1) * (S.tiny ? 0.6 : 1), acc = p.ground || p.swim ? 12 : 5
    p.vx += (wx * spd - p.vx) * Math.min(1, acc * DT); p.vz += (wz * spd - p.vz) * Math.min(1, acc * DT)
    // water: deep water needs SWIM
    const gh = groundH(p.zone, p.x, p.z), deep = p.zone === 'over' && gh < WATER_Y - 1.4 && p.y < WATER_Y + 0.2
    if (deep && !save.powers.swim) { backToSafe(); say('Too deep! Nova can\'t swim… YET. (Beat Admiral Barnacle on Bubble Beach to learn SWIM.)', 'swim', 10); return }
    p.swim = deep
    if (p.swim) {
      p.vy += ((I.jump ? 3 : p.y < WATER_Y - 0.8 ? 1.2 : -0.5) - p.vy) * 0.08
      if (p.y > WATER_Y - 0.2 && I.jumpPressed) p.vy = 6
    } else {
      if (I.jumpPressed && p.ground) { p.vy = S.cheatJump ? 18 : 8; p.ground = false; sfx('jump') }
      p.vy -= GRAV * DT
      // FLY: hold jump in the air
      if (save.powers.fly && I.jump && !p.ground && p.fly > 0 && p.vy < 3) { p.vy = Math.min(4, p.vy + 40 * DT); p.fly -= 0.45; if (S.t % 8 === 0) sfx('flap') }
      if (p.ground) p.fly = Math.min(100, p.fly + 1.5)
      p.vy = Math.max(-28, p.vy)
    }
    const [nx, nz] = collide(p.zone, p.x + p.vx * DT, p.z + p.vz * DT, p.y, p.x, p.z)
    p.x = nx; p.z = nz
    if (p.vy > 0) for (const b of boxes(p.zone)) if (solid(b) && !b.ring && p.x > b.x0 - R && p.x < b.x1 + R && p.z > b.z0 - R && p.z < b.z1 + R && b.y0 >= p.y + H - 0.05 && b.y0 <= p.y + H + p.vy * DT + 0.01) { p.vy = 0; break }
    p.y += p.vy * DT; if (p.y > 80) { p.y = 80; p.vy = Math.min(0, p.vy) }
    const f = floorAt(p.zone, p.x, p.z, p.y)
    if (p.vy <= 0 && p.y <= f.y) { if (!p.ground && p.vy < -14) sfx('land'); p.y = f.y; p.vy = 0; p.ground = true } else p.ground = p.y - f.y < 0.03
    if (p.ground && !p.swim && f.y > WATER_Y - 0.5) S.safe = { zone: p.zone, x: p.x, y: p.y, z: p.z }
    // lava in the underground
    if (p.zone === 'under' && p.ground && f.kind === 'ground' && f.y < LAVA_Y + 0.25) { save.hp -= 4; sfx('hurt'); emit({ type: 'hurt' }); say('OUCH! Hot hot HOT! Lava!', 'lava', 4); if (save.hp <= 0) return knocked(); backToSafe() }
    if (p.y < -40) backToSafe()
  }
  function backToSafe() { const s = S.safe; S.p.x = s.x; S.p.y = s.y; S.p.z = s.z; S.p.zone = s.zone; S.p.vx = S.p.vy = S.p.vz = 0 }
  function knocked() { S.over = true; save.hp = 0; emit({ type: 'knocked' }) }
  function respawn() { S.over = false; save.hp = maxHp(); spawnAt(save.lantern); S.p.inv = 120; write() }

  // ── monsters ──
  function stepMonsters() {
    const p = S.p, night = S.time > 0.75 || S.time < 0.2
    // bring monsters to life near you
    if (S.t % 30 === 0) for (const [i, sp] of W.spawns.entries()) {
      if (sp.zone !== p.zone) continue
      const d = Math.hypot(sp.x - p.x, sp.z - p.z), alive = S.mons.some(m => m.spawn === i)
      if (!alive && d < 70 && d > 16 && (S.spawnT[i] || 0) <= S.t) {
        let kinds = sp.kinds; if (night && sp.zone === 'over' && sp.biome !== 'sky') kinds = kinds.concat(['shadow', 'shadow'])
        const kind = kinds[Math.floor(Math.random() * kinds.length)], y = sp.y ?? groundH(sp.zone, sp.x, sp.z)
        S.mons.push({ id: 'm' + S.t + '-' + i, spawn: i, kind, zone: sp.zone, x: sp.x, z: sp.z, y, hx: sp.x, hz: sp.z, hy: y, sky: sp.y != null, t: Math.random() * 100, dir: Math.random() * 6.28 })
      }
    }
    S.mons = S.mons.filter(m => m.zone !== p.zone || Math.hypot(m.x - p.x, m.z - p.z) < 90)
    for (const m of S.mons) {
      if (m.zone !== p.zone) continue
      m.t++
      const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz), chase = d < 13 && Math.abs(p.y - m.y) < 4 && p.inv <= 0 && S.invuln <= 0
      if (chase) { m.dir = Math.atan2(dz, dx) } else if (m.t % 120 === 0) m.dir = Math.random() * 6.28
      const sp = chase ? 3.2 : 1.2, home = Math.hypot(m.x - m.hx, m.z - m.hz) > 14 && !chase
      const ang = home ? Math.atan2(m.hz - m.z, m.hx - m.x) : m.dir
      const nx = m.x + Math.cos(ang) * sp * DT, nz = m.z + Math.sin(ang) * sp * DT, ny = m.sky ? m.hy : groundH(m.zone, nx, nz)
      if (m.sky && !W.sky.some(s => Math.abs(s.y - m.hy) < 1 && Math.abs(nx - s.x) < s.r - 1 && Math.abs(nz - s.z) < s.r - 1)) m.dir += Math.PI
      else if (Math.abs(ny - m.y) < 1.2 && !(m.zone === 'over' && ny < WATER_Y) && !(m.zone === 'under' && ny < LAVA_Y + 0.3)) { m.x = nx; m.z = nz; m.y = ny } else m.dir += Math.PI
      if (d < 1.5 && Math.abs(p.y - m.y) < 2 && p.inv <= 0 && S.invuln <= 0) { S.mons = S.mons.filter(x => x !== m); S.spawnT[m.spawn] = S.t + 60 * 45; startBattle({ kind: 'monster', id: m.kind, biome: biomeAt(m.zone, m.x, m.z) }); return }
    }
  }
  function startBattle(foe) { sfx('battle'); S.paused = true; emit({ type: 'battle', foe }) }
  function battleDone(win, foe) {
    S.paused = false; S.invuln = 180
    if (win) {
      save.wins++
      const M = foe.kind === 'monster' ? MONSTERS[foe.id] : null
      const xp = M ? M.xp : foe.kind === 'captain' ? 60 : foe.kind === 'master' ? 200 : 20
      let coins = M ? M.coins : foe.kind === 'captain' ? 40 : 100; if (save.skills.coin1) coins = Math.round(coins * 1.5)
      save.coins += coins; addXp(xp)
      let card = null
      if (M && Math.random() < (save.skills.luck1 ? 0.45 : 0.25)) card = M.drop
      if (card) addCard(card)
      if (foe.kind === 'captain') { const C = CAPTAINS[foe.id]; save.badges[foe.id] = true; save.powers[C.power] = true; emit({ type: 'power', id: C.power, captain: foe.id }); if (Object.keys(CAPTAINS).every(k => save.badges[k])) { save.solved.volcano = true; say('Far away to the north, the Grumpy Volcano RUMBLES. The magma wall has opened! The way down is in the crater.') } }
      if (foe.kind === 'master') { save.beatMaster = true; emit({ type: 'beatMaster' }) }
      save.hp = maxHp()
      emit({ type: 'reward', coins, xp, card })
    } else { save.hp = 0; knocked() }
    write()
  }
  function addXp(n) { save.xp += n; while (save.xp >= xpFor(save.level)) { save.xp -= xpFor(save.level); save.level++; if (save.level % 2 === 0) save.gems++; emit({ type: 'levelup', level: save.level }); sfx('levelup') } }
  function addCard(id) { save.cards[id] = (save.cards[id] || 0) + 1; if (save.deck.length < 20) save.deck.push(id) }

  // ── picking things up ──
  function stepItems() {
    const p = S.p
    for (const it of W.items) {
      if (it.zone !== p.zone || save.got[it.id] || it.kind === 'chest') continue
      if (it.hidden && !save.solved[it.secret]) continue
      if (Math.hypot(it.x - p.x, it.z - p.z) > 1.3 || Math.abs((it.y) - (p.y + 0.8)) > 1.8) continue
      save.got[it.id] = true
      if (it.kind === 'coin') { save.coins += 3; sfx('coin') }
      else if (it.kind === 'gem') { save.gems++; sfx('gem'); say('A gem! Spend gems on the skill tree (Tab).', 'gem1', 999) }
      else if (it.kind === 'potion') { save.potions++; sfx('gem'); say('A potion! Drink it in a battle to heal 12.', 'potion1', 999) }
      else if (it.kind === 'seed') { save.seeds++; sfx('gem'); say('A glow seed! Plant it in your garden at home and it grows a MAGIC ORB.', 'seed1', 999) }
      else if (it.kind === 'orb') { save.orbs++; save.hp += 2; sfx('levelup'); say('A magic orb! +2 max health forever.') }
      else if (it.kind === 'key') { save.keys++; sfx('gem'); say('A key! Use it on a treasure chest (E).', 'key1', 999) }
      else if (it.kind === 'star') { save.stars++; sfx('star'); emit({ type: 'star', n: save.stars, total: W.starTotal }) }
      else if (it.kind === 'egg') { save.eggs.push(it.pet); sfx('star'); say('An EGG! Take it home to hatch it. (Something is wiggling inside.)') }
      else if (it.kind === 'raincard') { addCard(it.card); sfx('gem'); say(`A card fell out of the sky: ${CARDS[it.card].name}!`) }
      write()
    }
  }

  // ── E: talk, open, use ──
  const near = (o, r = 2.6) => o.zone === S.p.zone && Math.hypot(o.x - S.p.x, o.z - S.p.z) < r && Math.abs(o.y - S.p.y) < 3
  function use() {
    const p = S.p
    const chest = W.items.find(it => it.kind === 'chest' && !save.got[it.id] && near(it, 2.2) && (!it.hidden || save.solved[it.secret]))
    if (chest) { if (save.keys <= 0 && !dev) return say('This chest is locked. Find a key!', 'lock', 3); if (!dev) save.keys--; save.got[chest.id] = true; addCard(chest.card); save.coins += 15; sfx('chest'); emit({ type: 'chest', card: chest.card }); write(); return }
    for (const d of W.digs) if (!save.got[d.id] && near(d, 2)) { if (!save.powers.dig) return say('Something is buried here! You need the DIG power. (Pharaoh Fluffykins in the desert has a shovel.)', 'dig', 6); save.got[d.id] = true; sfx('dig'); if (d.loot === 'star') { save.stars++; emit({ type: 'star', n: save.stars, total: W.starTotal }) } else if (d.loot === 'gems') { save.gems += 2; say('You dug up 2 gems!') } else { save.coins += 25; say('You dug up 25 coins!') } write(); return }
    for (const L of W.lanterns) if (near(L, 2.4)) { save.lit[L.id] = true; save.lantern = L.id; save.hp = maxHp(); sfx('lantern'); emit({ type: 'rest', id: L.id }); write(); return }
    for (const n of W.npcs) {
      if (!near(n, n.kind === 'captain' || n.kind === 'cardmaster' ? 3.2 : 2.6)) continue
      if (n.kind === 'shop') return emit({ type: 'shop' })
      if (n.kind === 'home') return emit({ type: 'home' })
      if (n.kind === 'sphinx') { if (save.solved.riddle) return say('The Sphinx purrs. "You already answered my riddle, clever light."'); return emit({ type: 'riddle' }) }
      if (n.kind === 'villager') return say(n.line)
      if (n.kind === 'footprint') return say('A big, glowing FOOTPRINT where your house used to be. It points NORTH… toward the Grumpy Volcano.')
      if (n.kind === 'duck') { if (!save.got.duck) { save.got.duck = true; save.stars++; sfx('star'); emit({ type: 'star', n: save.stars, total: W.starTotal }); write(); return say('SQUEAK! The giant rubber duck squeaks… and a star pops out of its beak!') } return say('Squeak.') }
      if (n.kind === 'captain') { if (save.badges[n.id]) return say(CAPTAINS[n.id].lines[1]); return emit({ type: 'captain', id: n.id }) }
      if (n.kind === 'cardmaster') { if (save.beatMaster) return say('The Card Master is building a card tower. "Rematch? …Maybe tomorrow."'); return emit({ type: 'master' }) }
      if (n.kind === 'lever') return pullLever(n)
    }
    const T = W.puzzles.temple; if (near({ zone: 'over', ...T.tablet }, 2.6)) return say(`An old stone tablet. It shows three animals, in order: ${T.order.join('  ')}`)
    const sm = W.puzzles.simon; if (near({ zone: 'over', ...sm.start, y: groundH('over', sm.start.x, sm.start.z) }, 2.6)) return startSimon()
    const rc = W.puzzles.race; if (near({ zone: 'over', ...rc.start }, 3)) return startRace()
    for (const m of W.puzzles.lair.mirrors) if (p.zone === 'under' && near({ zone: 'under', ...m }, 2.4)) return turnMirror(m)
  }
  // the jungle temple levers
  function pullLever(n) {
    const T = W.puzzles.temple
    if (save.solved.temple) return say('The levers are stuck. The temple is already open!')
    S.levers = (S.levers || []).concat(n.animal); sfx('lever')
    const ok = T.order.slice(0, S.levers.length).every((a, i) => a === S.levers[i])
    if (!ok) { S.levers = []; say('CLUNK… the levers all snap back up. Wrong order! (Look at the tablet.)'); return }
    if (S.levers.length === T.order.length) { S.levers = []; solve('temple', 'RUMBLE RUMBLE… the temple door slides open!') }
    else say(`Click! (${S.levers.length} of 3)`)
  }
  // the snowy pillars: remember the pattern
  function startSimon() {
    if (save.solved.simon) return say('The pillars hum happily. You already solved them!')
    const seq = Array.from({ length: 5 }, () => Math.floor(Math.random() * 4))
    S.simon = { seq, show: 0, t: 0, got: 0, touching: -1 }; sfx('solve'); say('Watch the pillars light up… then touch them in the SAME order!')
  }
  function stepSimon() {
    const s = S.simon; if (!s) return
    s.t++
    if (s.show < s.seq.length) { if (s.t % 50 === 0) { s.show++; sfx('note' + s.seq[s.show - 1]) } return }
    const P = W.puzzles.simon.pillars, hit = P.findIndex(q => Math.hypot(q.x - S.p.x, q.z - S.p.z) < 2.2)
    if (hit >= 0 && hit !== s.touching) {
      s.touching = hit; sfx('note' + hit)
      if (hit === s.seq[s.got]) { s.got++; if (s.got === s.seq.length) { S.simon = null; solve('simon', 'The pillars all glow at once! A star appears in the middle!') } }
      else { S.simon = null; say('BZZT! Wrong pillar. Go back to the stone and try again.') }
    } else if (hit < 0) s.touching = -1
  }
  // the race through the rings in Castle City
  function startRace() { if (save.solved.race) return say('You already won the race! Speedy.'); S.race = { next: 0, t: 45 * 60 }; sfx('solve'); say('GO! Fly through all 8 glowing rings, in order, in 45 seconds!') }
  function stepRace() {
    const r = S.race; if (!r) return
    if (--r.t <= 0) { S.race = null; return say('Time\'s up! Try again at the flag.') }
    const ring = W.rings[r.next]; if (Math.hypot(ring.x - S.p.x, ring.z - S.p.z) < 3 && Math.abs(ring.y - (S.p.y + 1)) < 3) { r.next++; sfx('coin'); if (r.next === W.rings.length) { S.race = null; save.coins += 30; solve('race', 'YOU WIN THE RACE! +30 coins, and a star appears at the finish flag!') } }
  }
  // the mirrors under the volcano
  function turnMirror(m) {
    m.o = (m.o + 1) % 4; sfx('lever'); save.mirrors = W.puzzles.lair.mirrors.map(x => x.o)
    if (!save.solved.lair && beamPath(W.puzzles.lair).solved) solve('lair', 'The beam of light hits the crystal door… and it SHATTERS into sparkles! The Card Master\'s lair is open.')
    write()
  }

  // ── portals, weather, time ──
  function stepWorld() {
    const p = S.p
    for (const P of W.portals) if (P.zone === p.zone && Math.hypot(P.x - p.x, P.z - p.z) < 2.2 && Math.abs(P.y - p.y) < 3) {
      if (P.id === 'down' && !save.solved.volcano && !dev) continue
      const to = W.portals.find(q => q.id === P.to); sfx('portal'); place(to.zone, to.x, to.z + (to.zone === 'under' ? -4 : 0)); if (to.id === 'down') { place('over', VOLCANO.x + 12, VOLCANO.z + 12) }
      say(to.zone === 'under' ? 'Down, down, DOWN… into the Underground! It\'s hot down here.' : 'Back up into the sunshine!'); emit({ type: 'zone', zone: S.p.zone }); write(); return
    }
    S.time = (S.time + DT / 480) % 1
    if (S.time < DT / 480) { save.day++; emit({ type: 'season' }) }
    if (--S.weatherT <= 0) {
      const opts = ['clear', 'clear', 'clear', 'rain', 'storm', 'rainbow', 'tornado', 'frogs', 'cards', 'snow']
      S.weather = opts[Math.floor(Math.random() * opts.length)]; S.weatherT = 60 * (50 + Math.random() * 60); S.cardRain = 0
      if (S.weather === 'tornado') S.tornado = { x: p.x + 40, z: p.z + 10, a: Math.random() * 6.28 }; else S.tornado = null
      const NOTE = { rain: 'It\'s starting to rain.', storm: 'A STORM! Thunder and lightning!', rainbow: 'A rainbow!', tornado: 'A TORNADO is coming! Hide! (Or… ride it?)', frogs: 'It is… raining FROGS? Weird weather!', cards: 'WEIRD WEATHER: it\'s raining CARDS! Grab them!', snow: 'Snow is falling.' }
      if (NOTE[S.weather]) say(NOTE[S.weather])
      emit({ type: 'weather', weather: S.weather })
    }
    if (S.cheatRainbow) S.weather = 'rainbow'
    // the tornado wanders around and throws you up in the air
    if (S.tornado && p.zone === 'over') { const T = S.tornado; T.a += 0.01; T.x += Math.cos(T.a) * 0.12 + (p.x - T.x) * 0.002; T.z += Math.sin(T.a) * 0.12 + (p.z - T.z) * 0.002; if (Math.hypot(T.x - p.x, T.z - p.z) < 3.5 && p.y < groundH('over', p.x, p.z) + 6) { p.vy = 16; p.vx += (Math.random() - 0.5) * 12; p.vz += (Math.random() - 0.5) * 12; sfx('whoosh'); say('WHEEEEEE! The tornado throws you up into the sky!', 'tornado', 6) } }
    // weird weather: cards rain down near you
    if (S.weather === 'cards' && p.zone === 'over' && S.cardRain < 3 && S.t % 240 === 0) { const id = PLAYER_CARDS.filter(c => CARDS[c].rarity === 'common')[Math.floor(Math.random() * 14)], x = p.x + (Math.random() - 0.5) * 16, z = p.z + (Math.random() - 0.5) * 16; W.items.push({ kind: 'raincard', id: 'rain-' + S.t, card: id, zone: 'over', x, z, y: groundH('over', x, z) + 0.6 }); S.cardRain++ }
    // Bloop says helpful (and unhelpful) things now and then
    if (S.t % (60 * 75) === 0 && S.t > 0) say(BLOOP_LINES[(save.talked++) % BLOOP_LINES.length])
    // the garden: seeds grow into magic orbs
    for (const g of save.garden) if (!g.ready && Date.now() - g.at > 3 * 60 * 1000) { g.ready = true; say('🌱 Back home, one of your glow seeds has grown into a MAGIC ORB! Go and pick it.', 'garden', 30) }
  }

  function step(I) {
    if (S.paused || S.over) return
    S.t++; if (S.invuln > 0) S.invuln--
    if (I.usePressed) use()
    stepPlayer(I); if (S.over) return
    stepMonsters(); stepItems(); stepSimon(); stepRace(); stepWorld()
    if (S.t % 600 === 0) { save.blocks = W.puzzles.tomb.blocks.map(b => ({ x: b.x, z: b.z, y: b.y })); write() }
  }

  // ── menus call these ──
  function buy(kind, id, cost) { if (save.coins < cost) return false; save.coins -= cost; if (kind === 'card') addCard(id); else if (kind === 'potion') save.potions++; else save.owned[kind] = [...new Set([...(save.owned[kind] || []), id])]; sfx('coin'); write(); return true }
  function learn(id) { const sk = SKILLS.find(s => s.id === id); if (!sk || save.skills[id] || (sk.needs && !save.skills[sk.needs]) || save.gems < sk.cost) return false; save.gems -= sk.cost; save.skills[id] = true; sfx('levelup'); if (id.startsWith('hp')) save.hp = maxHp(); write(); return true }
  function travel(id) { if (!save.lit[id]) return false; spawnAt(id); sfx('portal'); emit({ type: 'zone', zone: S.p.zone }); write(); return true }
  function plant() { if (save.seeds <= 0) return false; save.seeds--; save.garden.push({ at: Date.now(), ready: false }); write(); return true }
  function harvest() { const g = save.garden.find(x => x.ready); if (!g) return false; save.garden = save.garden.filter(x => x !== g); save.orbs++; save.hp = maxHp(); write(); return true }
  function hatch() { const pet = save.eggs.shift(); if (!pet) return null; if (!save.pets.includes(pet)) save.pets.push(pet); save.pet = pet; write(); return pet }
  function answerRiddle(ok) { if (ok) { save.stars++; solve('riddle', 'The Sphinx bows. "Correct, clever light. Take this star."'); emit({ type: 'star', n: save.stars, total: W.starTotal }) } else say('"WRONG," says the Sphinx, and licks its paw. "Come back when you\'re smarter."') }
  function cheat(code) {
    code = String(code).toUpperCase().replace(/\s/g, '')
    if (code === 'GLOWUP') for (const id of PLAYER_CARDS) save.cards[id] = Math.max(save.cards[id] || 0, 1)
    else if (code === 'MOONJUMP') S.cheatJump = !S.cheatJump
    else if (code === 'RAINBOW') S.cheatRainbow = !S.cheatRainbow
    else if (code === 'TINYNOVA') S.tiny = !S.tiny
    else if (code === 'FROGS') { S.weather = 'frogs'; S.weatherT = 60 * 60 }
    else if (code === 'RICH') save.coins += 500
    else return false
    save.cheats[code] = true; sfx('star'); write(); return true
  }
  // what a battle needs: your deck, health and bonuses
  function playerSpec() {
    const wand = WANDS[save.wand]?.bonus, pet = save.pet, pp = pixelPetPower('glow-bug-galaxy') || {} // the GameHub pixel pet helps too!
    return { name: save.name, hp: save.hp, maxHp: maxHp(), deck: save.deck.length ? save.deck : STARTER_DECK, mods: { mana: (save.skills.mana1 ? 1 : 0) + (save.skills.mana2 ? 1 : 0) + (pp.mana || 0), hand: (save.skills.hand1 ? 6 : 5) + (pp.hand || 0), star: wand === 'star' || !!pp.star, fireBonus: wand === 'fire' || !!pp.fireBonus, iceDiscount: wand === 'ice' || !!pp.iceDiscount, fishHeal: wand === 'fish' || !!pp.fishHeal, pet, blockBonus: (save.skills.block1 ? 2 : 0) + (pp.blockBonus || 0), healBonus: (save.skills.heal1 ? 3 : 0) + (pp.healBonus || 0), startBlock: (save.skills.start1 ? 4 : 0) + (pp.startBlock || 0) } }
  }
  function foeSpec(foe) {
    const D = DIFFICULTY[save.diff], M = foe.kind === 'monster' ? MONSTERS[foe.id] : foe.kind === 'captain' ? CAPTAINS[foe.id] : CARD_MASTER
    const hp = Math.round(M.hp * D.foe * (foe.kind === 'monster' ? 1 + (save.level - 1) * 0.06 : 1))
    return { name: M.name, hp, deck: M.deck.concat(M.deck), ai: true, mods: { dmgMul: D.foe, mana: foe.kind === 'master' ? 1 : 0, hand: foe.kind === 'monster' ? 4 : 5 } }
  }

  // what pressing E would do right now (for the on-screen hint)
  function hint() {
    const chest = W.items.find(it => it.kind === 'chest' && !save.got[it.id] && near(it, 2.2) && (!it.hidden || save.solved[it.secret]))
    if (chest) return save.keys > 0 || dev ? 'E: Open the treasure chest' : 'Locked chest (find a key!)'
    if (W.digs.some(d => !save.got[d.id] && near(d, 2))) return save.powers.dig ? 'E: DIG here!' : 'Something is buried here…'
    const L = W.lanterns.find(l => near(l, 2.4)); if (L) return save.lit[L.id] ? 'E: Rest at the lantern (and travel)' : 'E: Light the lantern'
    const n = W.npcs.find(n2 => near(n2, n2.kind === 'captain' || n2.kind === 'cardmaster' ? 3.2 : 2.6))
    if (n) return { shop: 'E: Shop at Shellby\'s', home: 'E: Your home (house, garden, eggs)', sphinx: 'E: Talk to the Sphinx', villager: 'E: Talk', footprint: 'E: Look at the footprint', duck: 'E: Squeeze the duck', captain: save.badges[n.id] ? 'E: Talk' : `E: Challenge ${CAPTAINS[n.id].name}!`, cardmaster: save.beatMaster ? 'E: Talk' : 'E: Challenge THE CARD MASTER', lever: `E: Pull the ${n.animal} lever` }[n.kind] || null
    if (near({ zone: 'over', ...W.puzzles.temple.tablet }, 2.6)) return 'E: Read the tablet'
    const sm = W.puzzles.simon.start; if (near({ zone: 'over', ...sm, y: groundH('over', sm.x, sm.z) }, 2.6)) return 'E: Start the pillar puzzle'
    if (near({ zone: 'over', ...W.puzzles.race.start }, 3)) return 'E: Start the ring race'
    if (S.p.zone === 'under' && W.puzzles.lair.mirrors.some(m => near({ zone: 'under', ...m }, 2.4))) return 'E: Turn the mirror'
    return null
  }
  // switch to a ready-made deck (you get the cards for it, so it always works)
  function usePreset(id) {
    const P = PRESET_DECKS[id]; if (!P) return false
    const need = {}; for (const c of P.deck) need[c] = (need[c] || 0) + 1
    for (const [c, n] of Object.entries(need)) save.cards[c] = Math.max(save.cards[c] || 0, n)
    save.deck = P.deck.slice(); save.preset = id; write(); return true
  }
  return { S, W, save, step, respawn, hint, usePreset, write, maxHp, battleDone, buy, learn, travel, plant, harvest, hatch, answerRiddle, cheat, playerSpec, foeSpec, startBattle, place, use }
}
