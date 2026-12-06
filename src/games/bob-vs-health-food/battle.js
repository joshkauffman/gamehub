// ── Bob vs. the Health Food — turn-based battle in the Cloud Colosseum ─
// Bob vs. Bruiser the Beetroot Champion. Pick a move; press J just as
// your hit lands for a GREAT or PERFECT hit. When Bruiser attacks, press
// SPACE right as he reaches you to jump out of the way.

export const MOVES = {
  chomp: { name: 'Chomp', icon: '😮', dmg: 4, desc: 'A big bite. Press J as it lands!' },
  roll: { name: 'Roll Slam', icon: '⚪', dmg: 5, desc: 'Roll into him. Press J as it hits!' },
  burp: { name: 'MEGA BURP', icon: '💨', dmg: 12, desc: 'Needs a full burp meter!' },
  snack: { name: 'Snack', icon: '🍪', heal: 6, cost: 5, desc: 'Eat a snack: heal 6 (costs 5 candy).' },
}
const ENEMY = {
  charge: { name: 'Beet Charge', dmg: 5, impact: 1.25 },
  stomp: { name: 'Hoof Stomp', dmg: 4, impact: 1.0 },
  snort: { name: 'Angry Snort', buff: true },
  juice: { name: 'Beet Juice', heal: 8 },
}
export const BRUISER_HP = 62

export function createBattle(save) {
  const maxHp = 14 + (save.maxHp - 5) * 3
  return {
    phase: 'intro', t: 0,
    hero: { hp: maxHp, max: maxHp, burp: 0, snacks: 3 },
    foe: { hp: BRUISER_HP, max: BRUISER_HP, buff: false, juiced: false },
    act: null, log: ['Bruiser the Beetroot Champion stomps into the arena!'], pops: [], turn: 0,
  }
}

// timing: how close to the impact moment the key was pressed
export function timingOf(act) {
  if (act.pressedAt == null) return null
  const d = act.pressedAt - act.impactAt
  if (d >= -0.09 && d <= 0.07) return 'perfect'
  if (d >= -0.24 && d <= 0.14) return 'great'
  return 'miss'
}
export function press(b) {
  const a = b.act
  if (!a || a.pressedAt != null || a.t > a.impactAt + 0.2 || a.t < a.impactAt - 0.6) { if (a && a.pressedAt == null && a.t < a.impactAt - 0.6) a.early = true; return }
  if (a.early) return // mashing doesn't count
  a.pressedAt = a.t
}

export function heroMove(b, id, save, free = false) {
  if (b.phase !== 'menu') return false
  const m = MOVES[id]
  if (id === 'burp' && b.hero.burp < 3) return false
  if (id === 'snack' && (b.hero.snacks <= 0 || (!free && save.candy < m.cost))) return false
  b.act = { who: 'hero', id, t: 0, impactAt: id === 'snack' ? 0.4 : id === 'burp' ? 0.9 : 0.85, dur: id === 'snack' ? 1 : 1.7, done: false }
  b.phase = 'hero'
  if (id === 'snack') { if (!free) save.candy -= m.cost; b.hero.snacks-- }
  b.log = [`Bob uses ${m.name}!`]
  return true
}

function pop(b, text, who, kind) { b.pops.push({ text, who, kind, t: 0 }) }

export function stepBattle(b, dt) {
  b.t += dt
  for (const p of b.pops) p.t += dt
  b.pops = b.pops.filter(p => p.t < 1.2)
  if (b.phase === 'intro') { if (b.t > 1.5) { b.phase = 'menu'; b.log = ['Your turn! Pick a move.'] } return }
  if (b.phase === 'win' || b.phase === 'lose' || b.phase === 'menu') return
  const a = b.act
  if (!a) return
  a.t += dt
  if (!a.done && a.t >= a.impactAt + 0.14) {
    a.done = true
    const tm = timingOf(a)
    if (a.who === 'hero') {
      if (a.id === 'snack') { b.hero.hp = Math.min(b.hero.max, b.hero.hp + MOVES.snack.heal); pop(b, `+${MOVES.snack.heal}`, 'hero', 'heal'); b.log.push('MMM. SNACK.') }
      else {
        const base = MOVES[a.id].dmg
        const mult = a.id === 'burp' ? 1 : tm === 'perfect' ? 2 : tm === 'great' ? 1.5 : 1
        const dmg = Math.round(base * mult)
        b.foe.hp = Math.max(0, b.foe.hp - dmg)
        pop(b, `${dmg}`, 'foe', 'dmg')
        if (a.id !== 'burp' && tm && tm !== 'miss') pop(b, tm === 'perfect' ? 'PERFECT!' : 'GREAT!', 'hero', tm)
        if (a.id === 'burp') b.hero.burp = 0
        else b.hero.burp = Math.min(3, b.hero.burp + (tm === 'perfect' ? 2 : 1))
        b.log.push(a.id === 'burp' ? 'BUUUURRRRP! It\'s super effective!' : tm === 'perfect' ? 'PERFECT hit!' : tm === 'great' ? 'Great hit!' : `${dmg} damage.`)
      }
      b.lastTiming = tm
    } else {
      const m = ENEMY[a.id]
      if (m.dmg) {
        const mult = b.foe.buffNow ? 1.5 : 1
        const raw = Math.round(m.dmg * mult)
        const dmg = tm === 'perfect' ? 0 : tm === 'great' ? Math.ceil(raw / 2) : raw
        b.hero.hp = Math.max(0, b.hero.hp - dmg)
        pop(b, dmg ? `-${dmg}` : 'DODGED!', 'hero', dmg ? 'hurt' : 'perfect')
        b.log.push(tm === 'perfect' ? 'Bob jumped right over him!' : tm === 'great' ? 'Bob half-dodged!' : `Ouch! ${dmg} damage.`)
        b.foe.buffNow = false
      } else if (m.buff) { b.foe.buff = true; b.log.push('Bruiser is FURIOUS! His next attack is stronger!') }
      else if (m.heal) { b.foe.hp = Math.min(b.foe.max, b.foe.hp + m.heal); b.foe.juiced = true; pop(b, `+${m.heal}`, 'foe', 'heal'); b.log.push('Bruiser drinks beet juice. Gross. And healthy.') }
      b.lastTiming = tm
    }
  }
  if (a.t >= a.dur) {
    b.act = null
    if (b.foe.hp <= 0) { b.phase = 'win'; b.log = ['Bruiser is defeated!'] ; return }
    if (b.hero.hp <= 0) { b.phase = 'lose'; b.log = ['Bob is knocked out of the arena!']; return }
    if (a.who === 'hero') {
      // Bruiser's turn
      let id
      if (!b.foe.juiced && b.foe.hp < b.foe.max * 0.4) id = 'juice'
      else if (b.foe.buff) { id = Math.random() < 0.5 ? 'charge' : 'stomp'; b.foe.buff = false; b.foe.buffNow = true }
      else id = Math.random() < 0.2 ? 'snort' : Math.random() < 0.55 ? 'charge' : 'stomp'
      const m = ENEMY[id]
      b.act = { who: 'foe', id, t: 0, impactAt: m.impact || 0.5, dur: m.dmg ? (m.impact + 0.9) : 1.2, done: false }
      b.phase = 'foe'
      b.log = [`Bruiser uses ${m.name}!${m.dmg ? ' (SPACE to jump!)' : ''}`]
    } else {
      b.turn++
      b.phase = 'menu'
      b.log = ['Your turn!']
    }
  }
}
