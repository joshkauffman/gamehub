// ── The Obvious Pokémon Knockoff — game engine ────────────────────────
// Pure state/physics, no rendering. Two modes share one state object:
// 'overworld' (real-time top-down movement, same room-grid system as
// The Obvious Zelda Knockoff) and 'battle' (turn-based, driven by
// explicit action calls from the UI rather than held-key input).

import {
  PLAY_X0, PLAY_Y0, TILE, COLS, ROWS, PLAY_W, PLAY_H,
  PLAYER_SIZE, MOVE_SPEED, ENCOUNTER_CHANCE_PER_FRAME, PARTY_MAX,
  SOLID_TILES, GRASS_TILES, typeMultiplier,
} from './constants.js'
import { SPECIES, MOVES, freshCreature, statsOf, movesOf, xpToNext, maxHpFor, BIG_MOVE, BIG_MOVE_LEVEL, EVOLVE_LEVEL } from './creatures.js'
import { WORLDS, PORTALS, TRAINERS, STARTER_ORBS, START_WORLD, START_ROOM_KEY } from './levels.js'

export function aabb(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y }

function tileCol(px) { return Math.floor((px - PLAY_X0) / TILE) }
function tileRow(py) { return Math.floor((py - PLAY_Y0) / TILE) }
function isSolidTile(tiles, row, col) {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false
  return SOLID_TILES.has(tiles[row][col])
}
function tileCharAt(tiles, row, col) {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return '#'
  return tiles[row][col]
}

function moveWithTiles(e, tiles) {
  e.x += e.vx
  if (e.vx > 0) {
    const c1 = tileCol(e.x + e.w - 1)
    const r0 = tileRow(e.y), r1 = tileRow(e.y + e.h - 1)
    for (let r = r0; r <= r1; r++) if (isSolidTile(tiles, r, c1)) { e.x = PLAY_X0 + c1 * TILE - e.w; break }
  } else if (e.vx < 0) {
    const c0 = tileCol(e.x)
    const r0 = tileRow(e.y), r1 = tileRow(e.y + e.h - 1)
    for (let r = r0; r <= r1; r++) if (isSolidTile(tiles, r, c0)) { e.x = PLAY_X0 + (c0 + 1) * TILE; break }
  }
  e.y += e.vy
  if (e.vy > 0) {
    const r1 = tileRow(e.y + e.h - 1)
    const c0 = tileCol(e.x), c1 = tileCol(e.x + e.w - 1)
    for (let c = c0; c <= c1; c++) if (isSolidTile(tiles, r1, c)) { e.y = PLAY_Y0 + r1 * TILE - e.h; break }
  } else if (e.vy < 0) {
    const r0 = tileRow(e.y)
    const c0 = tileCol(e.x), c1 = tileCol(e.x + e.w - 1)
    for (let c = c0; c <= c1; c++) if (isSolidTile(tiles, r0, c)) { e.y = PLAY_Y0 + (r0 + 1) * TILE; break }
  }
}

function colToX(col) { return PLAY_X0 + col * TILE }
function rowToY(row) { return PLAY_Y0 + row * TILE }
function fullKey(world, roomKey) { return `${world}:${roomKey}` }

export function loadRoom(state, world, roomKey, entrySide, entryPoint) {
  const room = WORLDS[world][roomKey]
  state.world = world
  state.roomKey = roomKey
  state.roomFullKey = fullKey(world, roomKey)
  state.roomName = room.name
  state.biome = room.biome
  state.neighbors = room.neighbors
  state.wildPool = room.wild
  state.wildLevels = room.levels
  state.visitedRooms.add(state.roomFullKey)
  state.tiles = room.rows.map(r => r.slice())

  const p = state.player
  if (entryPoint) {
    p.x = colToX(entryPoint.col) + TILE / 2 - p.w / 2
    p.y = rowToY(entryPoint.row) + TILE / 2 - p.h / 2
  } else if (entrySide === 'start') {
    // Well clear of the lab doorway's portal trigger (row 5) so the
    // very first frame of the game doesn't immediately warp the player
    // inside it.
    p.x = colToX(12) - p.w / 2
    p.y = rowToY(9) - p.h / 2
  } else if (entrySide === 'left') {
    p.x = PLAY_X0 + TILE * 1.3
    p.y = rowToY(6) - p.h / 2
    p.facing = 'right'
  } else if (entrySide === 'right') {
    p.x = PLAY_X0 + PLAY_W - TILE * 1.3 - p.w
    p.y = rowToY(6) - p.h / 2
    p.facing = 'left'
  } else if (entrySide === 'top') {
    p.y = PLAY_Y0 + TILE * 1.3
    p.x = colToX(11) + TILE - p.w / 2
    p.facing = 'down'
  } else if (entrySide === 'bottom') {
    p.y = PLAY_Y0 + PLAY_H - TILE * 1.3 - p.h
    p.x = colToX(11) + TILE - p.w / 2
    p.facing = 'up'
  }
  p.vx = 0; p.vy = 0
}

export function freshState() {
  const state = {
    frame: 0,
    status: 'playing',
    mode: 'overworld',
    mapOpen: false,
    prevMapHeld: false,
    score: 0,
    message: '', messageTimer: 0,
    visitedRooms: new Set(),
    party: [],
    starterChosen: false,
    caughtSpecies: new Set(),
    defeatedTrainers: new Set(),
    badge: false,
    pcBox: [],
    battle: null,
    player: { x: 0, y: 0, w: PLAYER_SIZE.w, h: PLAYER_SIZE.h, vx: 0, vy: 0, facing: 'down' },
  }
  loadRoom(state, START_WORLD, START_ROOM_KEY, 'start')
  return state
}

function showMessage(state, text) { state.message = text; state.messageTimer = 110 }

function findFirstAlive(party) { return party.findIndex(c => c.hp > 0) }

// Every battle line carries a snapshot of what the screen should show
// while it's up (whose turn it is, both HP bars), so HP drops in step
// with the "X used Y!" text instead of all at once.
function say(state, lines, text, fx = null) {
  const b = state.battle
  const pc = state.party[b.activeIndex]
  lines.push({
    text, fx, pi: b.activeIndex,
    php: pc ? pc.hp : 0, pmax: pc ? pc.maxHp : 1, pSpecies: pc ? pc.speciesId : null, plevel: pc ? pc.level : 1,
    eSpecies: b.enemy.speciesId, ehp: b.enemy.hp, emax: b.enemy.maxHp, elevel: b.enemy.level,
  })
}

function checkEvolution(state, i, lines) {
  const c = state.party[i]
  const def = SPECIES[c.speciesId]
  if (!def.evolvesTo || c.level < EVOLVE_LEVEL) return
  say(state, lines, `What? ${def.name} is evolving!`, i === state.battle.activeIndex ? 'evolve' : null)
  c.speciesId = def.evolvesTo
  const newMax = maxHpFor(c.speciesId, c.level)
  c.hp += newMax - c.maxHp; c.maxHp = newMax
  say(state, lines, `${def.name} evolved into ${SPECIES[c.speciesId].name}!`, i === state.battle.activeIndex ? 'evolve' : null)
}

// The active creature gets full XP; everyone else still standing gets a
// third (so the whole team keeps up).
function awardXp(state, lines) {
  const b = state.battle
  const gain = Math.round((b.enemy.level || 5) * 7 * (b.kind === 'trainer' ? 1.5 : 1))
  state.party.forEach((c, i) => {
    if (c.hp <= 0) return
    const active = i === b.activeIndex
    const amt = active ? gain : Math.round(gain / 3)
    c.xp = (c.xp || 0) + amt
    if (active) say(state, lines, `${SPECIES[c.speciesId].name} gained ${amt} XP!`)
    while (c.xp >= xpToNext(c.level)) {
      c.xp -= xpToNext(c.level)
      c.level++
      const newMax = maxHpFor(c.speciesId, c.level)
      c.hp += newMax - c.maxHp; c.maxHp = newMax
      say(state, lines, `${SPECIES[c.speciesId].name} grew to level ${c.level}!`, active ? 'levelup' : null)
      const big = BIG_MOVE[SPECIES[c.speciesId].type]
      if (c.level === BIG_MOVE_LEVEL && big) say(state, lines, `${SPECIES[c.speciesId].name} learned ${MOVES[big].name}!`, active ? 'levelup' : null)
      checkEvolution(state, i, lines)
    }
  })
}

function computeDamage(a, d, move) {
  const mult = typeMultiplier(move.type, d.type)
  const base = move.power + a.atk * 0.4 - d.def * 0.25
  const variance = 0.9 + Math.random() * 0.2
  return Math.max(1, Math.round(base * mult * variance))
}

// Trainers usually pick their hardest-hitting move; wild ones pick at random.
function enemyMove(state) {
  const b = state.battle
  const moves = movesOf(b.enemy)
  if (b.kind !== 'trainer' || Math.random() < 0.35) return moves[Math.floor(Math.random() * moves.length)]
  const pc = state.party[b.activeIndex]
  const A = statsOf(b.enemy), D = statsOf(pc)
  return moves.slice().sort((m1, m2) => (MOVES[m2].power * typeMultiplier(MOVES[m2].type, D.type) * (MOVES[m2].acc || 1)) - (MOVES[m1].power * typeMultiplier(MOVES[m1].type, D.type) * (MOVES[m1].acc || 1)))[0] || moves[0]
  void A
}

function attack(state, lines, who, moveKey) {
  const b = state.battle
  const pc = state.party[b.activeIndex]
  const [atkC, defC] = who === 'player' ? [pc, b.enemy] : [b.enemy, pc]
  const A = statsOf(atkC), D = statsOf(defC), move = MOVES[moveKey]
  const label = who === 'enemy' ? `${b.kind === 'wild' ? 'Wild' : 'Foe'} ${A.name}` : A.name
  if (move.acc && Math.random() > move.acc) {
    say(state, lines, `${label} used ${move.name}!`, who === 'player' ? 'pAtk' : 'eAtk')
    say(state, lines, 'But it missed!')
    return
  }
  defC.hp = Math.max(0, defC.hp - computeDamage(A, D, move))
  say(state, lines, `${label} used ${move.name}!`, who === 'player' ? 'pAtk' : 'eAtk')
  const eff = effText(typeMultiplier(move.type, D.type))
  if (eff) say(state, lines, eff)
}

// After any hit: did someone faint? Returns an outcome, 'swap' (a new
// creature came out, so the turn ends), or null.
function afterHit(state, lines) {
  const b = state.battle
  const pc = state.party[b.activeIndex]
  if (b.enemy.hp <= 0) {
    say(state, lines, `${SPECIES[b.enemy.speciesId].name} fainted!`, 'eFaint')
    awardXp(state, lines)
    if (b.enemyQueue && b.enemyQueue.length) {
      const [sp, lv] = b.enemyQueue.shift()
      b.enemy = freshCreature(sp, lv)
      say(state, lines, `${b.trainerName} sent out ${SPECIES[sp].name}!`, 'eIn')
      return 'swap'
    }
    return b.kind === 'trainer' ? 'trainerWin' : 'wildFainted'
  }
  if (pc && pc.hp <= 0) {
    say(state, lines, `${SPECIES[pc.speciesId].name} fainted!`, 'pFaint')
    const nextIdx = findFirstAlive(state.party)
    if (nextIdx === -1) return 'playerLose'
    b.activeIndex = nextIdx
    say(state, lines, `Go, ${SPECIES[state.party[nextIdx].speciesId].name}!`, 'pIn')
    return 'swap'
  }
  return null
}

function effText(mult) {
  if (mult > 1) return "It's super effective!"
  if (mult < 1) return "It's not very effective..."
  return null
}

function checkHealSpot(state) {
  const p = state.player
  const tile = tileCharAt(state.tiles, tileRow(p.y + p.h / 2), tileCol(p.x + p.w / 2))
  if (tile !== 'H' || state.party.length === 0) return
  const wasHurt = state.party.some(c => c.hp < c.maxHp)
  state.party.forEach(c => { c.hp = c.maxHp })
  if (wasHurt) showMessage(state, 'Your party was fully healed!')
}

function checkWildEncounter(state) {
  const p = state.player
  if (!state.wildPool || state.wildPool.length === 0) return
  if (state.party.length === 0 || findFirstAlive(state.party) === -1) return
  if (p.vx === 0 && p.vy === 0) return
  const tile = tileCharAt(state.tiles, tileRow(p.y + p.h / 2), tileCol(p.x + p.w / 2))
  if (!GRASS_TILES.has(tile)) return
  if (Math.random() > ENCOUNTER_CHANCE_PER_FRAME) return
  startWildBattle(state)
}

function startWildBattle(state) {
  const pool = state.wildPool
  const totalWeight = pool.reduce((s, w) => s + w.weight, 0)
  let roll = Math.random() * totalWeight
  let chosen = pool[0].speciesId
  for (const w of pool) { if (roll < w.weight) { chosen = w.speciesId; break } roll -= w.weight }
  const def = SPECIES[chosen]
  const [lo, hi] = state.wildLevels || [5, 6]
  const level = lo + Math.floor(Math.random() * (hi - lo + 1))
  const activeIndex = findFirstAlive(state.party)
  state.mode = 'battle'
  state.battle = {
    kind: 'wild', trainerId: null, trainerName: null, reward: 0, isBoss: false,
    enemy: freshCreature(chosen, level), enemyQueue: [],
    activeIndex,
    phase: 'message', log: [], pendingTimer: 50, outcome: 'continue',
    canCatch: true, canRun: true,
  }
  const lines = []
  say(state, lines, `A wild ${def.name} (Lv ${level}) appeared!`, 'eIn')
  state.battle.log = lines
}

function checkTrainers(state) {
  const p = state.player
  if (state.party.length === 0 || findFirstAlive(state.party) === -1) return
  for (const t of TRAINERS) {
    if (t.world !== state.world || t.roomKey !== state.roomKey) continue
    if (state.defeatedTrainers.has(t.id)) continue
    const trigger = { x: colToX(t.col), y: rowToY(t.row), w: TILE, h: TILE }
    if (!aabb(p, trigger)) continue
    const [first, ...rest] = t.team
    const activeIndex = findFirstAlive(state.party)
    state.mode = 'battle'
    state.battle = {
      kind: 'trainer', trainerId: t.id, trainerName: t.name, trainerLook: t.look, reward: t.reward, isBoss: !!t.isBoss, isGym: !!t.isGym,
      enemy: freshCreature(first[0], first[1]), enemyQueue: rest.map(x => x.slice()), teamSize: t.team.length,
      activeIndex,
      phase: 'message', log: [], pendingTimer: 50, outcome: 'continue',
      canCatch: false, canRun: false,
    }
    const lines = []
    say(state, lines, `${t.name} wants to battle! (${t.team.length} creature${t.team.length > 1 ? 's' : ''})`)
    say(state, lines, `${t.name} sent out ${SPECIES[first[0]].name}!`, 'eIn')
    state.battle.log = lines
    return
  }
}

function checkStarterOrbs(state) {
  if (state.starterChosen || state.world !== 'lab') return
  const p = state.player
  for (const orb of STARTER_ORBS) {
    const trigger = { x: colToX(orb.col), y: rowToY(orb.row), w: TILE, h: TILE }
    if (!aabb(p, trigger)) continue
    const def = SPECIES[orb.speciesId]
    state.party = [freshCreature(orb.speciesId, 5)]
    state.starterChosen = true
    state.caughtSpecies.add(orb.speciesId)
    showMessage(state, `You chose ${def.name}!`)
    return
  }
}

function checkPortals(state) {
  const p = state.player
  for (const portal of PORTALS) {
    if (portal.fromWorld !== state.world || portal.fromKey !== state.roomKey) continue
    const trigger = { x: colToX(portal.col), y: rowToY(portal.row), w: TILE * 2, h: TILE }
    if (aabb(p, trigger)) {
      loadRoom(state, portal.toWorld, portal.toKey, null, { col: portal.entryCol, row: portal.entryRow })
      return true
    }
  }
  return false
}

function checkRoomTransition(state) {
  const p = state.player
  const n = state.neighbors
  if (p.x + p.w < PLAY_X0 && n.left) { loadRoom(state, state.world, n.left, 'right'); return true }
  if (p.x > PLAY_X0 + PLAY_W && n.right) {
    if (state.world === 'overworld' && n.right === '7,0' && !state.badge) {
      p.x = PLAY_X0 + PLAY_W - p.w - TILE * 1.3
      showMessage(state, 'A guard blocks the road: "Only trainers with the Gym Badge may pass!"')
      return false
    }
    loadRoom(state, state.world, n.right, 'left'); return true
  }
  if (p.y < PLAY_Y0 && n.up) { loadRoom(state, state.world, n.up, 'bottom'); return true }
  if (p.y > PLAY_Y0 + PLAY_H && n.down) { loadRoom(state, state.world, n.down, 'top'); return true }
  return false
}

function endBattle(state) { state.mode = 'overworld'; state.battle = null }

function finishBattleStep(state) {
  const b = state.battle
  if (!b) return
  switch (b.outcome) {
    case 'continue':
      b.phase = 'choose'
      break
    case 'wildFainted':
      state.score += 30
      endBattle(state)
      break
    case 'caught':
      state.score += 80
      endBattle(state)
      break
    case 'fled':
      endBattle(state)
      break
    case 'trainerWin': {
      state.defeatedTrainers.add(b.trainerId)
      state.score += b.reward || 100
      const wasBoss = b.isBoss, wasGym = b.isGym
      endBattle(state)
      if (wasBoss) state.status = 'win'
      else if (wasGym) { state.badge = true; showMessage(state, '🏅 You earned the Blaze Badge! The road east of Port Town is open.'); state.messageTimer = 300 }
      break
    }
    case 'playerLose':
      state.party.forEach(c => { c.hp = c.maxHp })
      endBattle(state)
      loadRoom(state, START_WORLD, START_ROOM_KEY, 'start')
      showMessage(state, 'You hurried home and your team rested up. (They kept their XP!)')
      break
    default:
      break
  }
}

function stepBattleMessageQueue(state) {
  const b = state.battle
  if (!b || b.phase !== 'message') return
  b.pendingTimer--
  if (b.pendingTimer > 0) return
  b.log.shift()
  if (b.log.length > 0) { b.pendingTimer = 50; return }
  finishBattleStep(state)
}

function enemyTurn(state, lines) {
  attack(state, lines, 'enemy', enemyMove(state))
  return afterHit(state, lines)
}
function finishTurn(state, lines, outcome) {
  const b = state.battle
  b.log = lines
  b.pendingTimer = 50
  b.phase = 'message'
  b.outcome = outcome && outcome !== 'swap' ? outcome : 'continue'
}

export function chooseMove(state, moveKey) {
  const b = state.battle
  if (!b || b.phase !== 'choose') return
  const pc = state.party[b.activeIndex]
  const order = statsOf(pc).spd >= statsOf(b.enemy).spd ? ['player', 'enemy'] : ['enemy', 'player']
  const lines = []
  let outcome = null
  for (const who of order) {
    if (who === 'player') attack(state, lines, 'player', moveKey)
    else attack(state, lines, 'enemy', enemyMove(state))
    outcome = afterHit(state, lines)
    if (outcome) break
  }
  finishTurn(state, lines, outcome)
}

// Swap in another (conscious) party member; the foe gets a free hit.
export function switchCreature(state, idx) {
  const b = state.battle
  if (!b || b.phase !== 'choose' || idx === b.activeIndex) return
  const c = state.party[idx]
  if (!c || c.hp <= 0) return
  const lines = []
  say(state, lines, `Come back, ${SPECIES[state.party[b.activeIndex].speciesId].name}!`)
  b.activeIndex = idx
  say(state, lines, `Go, ${SPECIES[c.speciesId].name}!`, 'pIn')
  finishTurn(state, lines, enemyTurn(state, lines))
}

export function attemptCatch(state) {
  const b = state.battle
  if (!b || b.phase !== 'choose' || !b.canCatch) return
  const enemyDef = SPECIES[b.enemy.speciesId]
  const hpFrac = b.enemy.hp / b.enemy.maxHp
  const chance = Math.min(0.95, Math.max(0.05, enemyDef.catchRate * (1 - hpFrac * 0.6) + 0.1))
  const lines = []
  say(state, lines, `You threw a Catch Orb at ${enemyDef.name}!`, 'throw')
  if (Math.random() < chance) {
    say(state, lines, `Gotcha! ${enemyDef.name} was caught!`, 'caught')
    const caught = { ...b.enemy, hp: b.enemy.maxHp, xp: 0, wins: 0 }
    if (state.party.length < PARTY_MAX) state.party.push(caught)
    else { state.pcBox.push(caught); say(state, lines, `Your party is full, so ${enemyDef.name} went to the PC box.`) }
    state.caughtSpecies.add(b.enemy.speciesId)
    finishTurn(state, lines, 'caught')
    return
  }
  say(state, lines, `${enemyDef.name} broke free!`, 'broke')
  finishTurn(state, lines, enemyTurn(state, lines))
}

export function attemptRun(state) {
  const b = state.battle
  if (!b || b.phase !== 'choose' || !b.canRun) return
  b.log = []
  say(state, b.log, 'Got away safely!')
  b.pendingTimer = 50
  b.phase = 'message'
  b.outcome = 'fled'
}

export function stepGame(state, input) {
  if (state.status !== 'playing') return
  state.frame++
  if (state.messageTimer > 0) state.messageTimer--

  if (state.mode === 'battle') { stepBattleMessageQueue(state); return }

  if (input.map && !state.prevMapHeld) state.mapOpen = !state.mapOpen
  state.prevMapHeld = input.map
  if (state.mapOpen) return

  const p = state.player
  let vx = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  let vy = (input.down ? 1 : 0) - (input.up ? 1 : 0)
  if (vx !== 0 && vy !== 0) { vx *= 0.7071; vy *= 0.7071 }
  p.vx = vx * MOVE_SPEED
  p.vy = vy * MOVE_SPEED
  if (input.down) p.facing = 'down'
  else if (input.up) p.facing = 'up'
  else if (input.left) p.facing = 'left'
  else if (input.right) p.facing = 'right'

  moveWithTiles(p, state.tiles)
  checkHealSpot(state)
  checkStarterOrbs(state)
  checkWildEncounter(state)
  if (state.mode === 'battle') return
  checkTrainers(state)
  if (state.mode === 'battle') return

  if (state.status !== 'playing') return
  if (checkPortals(state)) return
  checkRoomTransition(state)
}

export function caughtCount(state) { return state.caughtSpecies.size }
export function totalSpeciesCount() {
  return Object.values(SPECIES).filter(s => s.catchRate > 0).length // excludes the two trainer-only aces
}
