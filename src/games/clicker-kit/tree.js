// ── Clicker Kit: the BIG tech tree ────────────────────────────────────
// One node in the middle. Buy it and two paths open. Every node you buy
// opens two more, six rings deep (127 nodes), fanning out in a circle.
// Around the outside, 8 FUSION nodes each need two different tips, and all
// 8 fusions open the final node. Built by code from the theme (same every time).

// what each kind of node does, and how strong it is at depth d (1-6)
export const EFFECTS = {
  click: { icon: '⛏️', names: ['Sharp Pickaxe', 'Geode Hammer', 'Crystal Drill', 'Golem Fist', 'Diamond Claws', 'Quartz Chisel', 'Mega Mallet', 'Star Pick'], val: d => 1.3 + 0.15 * d, desc: v => `Clicks ×${fmtK(v)}.` },
  clickPct: { icon: '✨', names: ['Glimmer Gloves', 'Glimmer Tap', 'Echo Click', 'Shiny Fingers', 'Crystal Touch', 'Sparkle Palm', 'Twinkle Tap', 'Glow Grip'], val: d => 0.005 * d, desc: (v, c) => `Each click also gives ${pct(v)} of your ${c.cur} per second.` },
  combo: { icon: '🔥', names: ['Combo Swings', 'Hot Streak', 'Fire Fingers', 'Rapid Taps', 'Blazing Combo', 'Endless Combo'], val: d => 0.4 * d, desc: v => `Click fast to build a COMBO: +${fmtK(v)} to your max combo.` },
  bossDmg: { icon: '💥', names: ['Boss Smasher', 'Heart Strike', 'Big Bonk', 'Crab Cracker', 'Hydra Chopper', 'Mighty Whack'], val: d => 0.25 * d, desc: v => `Your clicks hit bosses +${fmtK(v)} harder.` },
  crit: { icon: '🍀', names: ['Lucky Strike', 'Four-Leaf Pick', 'Lucky Clover', 'Rabbit Foot', 'Shooting Star', 'Lucky Crystal'], val: d => 0.015 + 0.005 * d, desc: v => `+${pct(v)} chance for a CRITICAL click (×10).` },
  goldenFreq: { icon: '👀', names: ['Shiny Eyes', 'Moth Lantern', 'Moth Whistle', 'Bright Lamp', 'Golden Trail', 'Moth Magnet'], val: d => 1 + 0.08 * d, desc: (v, c) => `${c.goldens} come ${pct(v - 1)} more often.` },
  goldenDur: { icon: '🦋', names: ['Lucky Moth', 'Slow Wings', 'Long Frenzy', 'Sticky Gold', 'Lasting Luck', 'Forever Frenzy'], val: d => 1 + 0.1 * d, desc: (v, c) => `${c.golden} bonuses last ${pct(v - 1)} longer.` },
  goldenMult: { icon: '💰', names: ['Gold Rush', "Mothwick's Deal", 'Golden Touch', 'Treasure Moth', 'Jackpot', 'Gold Mountain'], val: d => 1 + 0.08 * d, desc: (v, c) => `${c.golden} bonuses ${pct(v - 1)} bigger.` },
  auto: { icon: '🪼', names: ['Jelly Buddy', 'Baby Moth', 'Busy Jellies', 'Tap Bot', 'Shadow Tapper', 'Jelly Swarm'], val: d => 0.5 * d, desc: v => `Helpers click the crystal for you, ${fmtK(v)} more times a second.` },
  helper: { icon: '🐸', names: [], val: d => 1.3 + 0.3 * d, desc: (v, c, h) => `${h.plural || h.name + 's'} ×${fmtK(v)}.` },
  all: { icon: '🌙', names: ['Overtime', 'Moonlight', 'Crystal Choir', 'Team Spirit', 'Heart Resonance', 'Big Family', 'Glow Song', 'Night Shine'], val: d => 1 + 0.04 * d, desc: v => `ALL helpers ${pct(v - 1)} faster.` },
  cost: { icon: '🏷️', names: ['Bargain Hunter', 'Coupon Book', 'Haggling', 'Bulk Deal', 'Friendly Prices', 'Mega Sale'], val: d => 1 - 0.015 * d, desc: v => `Helpers cost ${pct(1 - v)} less.` },
  offRate: { icon: '🌜', names: ['Night Shift', 'Sleepwalkers', 'Moon Miners', 'Owl Watch', 'Dream Diggers', 'Starlight Crew'], val: d => 0.04 * d, desc: v => `Helpers work ${pct(v)} harder while you're away.` },
  offCap: { icon: '😴', names: ['Long Nap', 'Cozy Beds', 'Big Sleep', 'Hibernation', 'Pillow Fort', 'Snooze Button'], val: d => d, desc: v => `Earn while away for ${v} more hour${v > 1 ? 's' : ''}.` },
  bossReward: { icon: '🏹', names: ['Boss Hunter', 'Treasure Map', 'Boss Bounty', 'Loot Bag', 'Trophy Case', 'Dragon Gold'], val: d => 1 + 0.25 * d, desc: (v, c) => `Bosses give ${pct(v - 1)} more ${c.cur}.` },
  bossTime: { icon: '⏳', names: ['Extra Time', 'Hourglass', 'Slow Clock', 'Time Crystal', 'Pause Spell', 'Long Fight'], val: d => 2 * d, desc: v => `+${v} seconds to beat each boss.` },
  bossAuto: { icon: '👥', names: ['Shadow Copies', 'Frog Army', 'Jelly Squad', 'Golem Guard', 'Slime Team', 'Dragon Pals'], val: d => d, desc: v => `Friends help in boss fights: +${v} hits every second.` },
}
// the four corners of the tree (depth 2) and the kinds of node that grow in each
const POOLS = {
  clicks: ['click', 'clickPct', 'combo', 'bossDmg', 'click', 'clickPct'],
  luck: ['crit', 'goldenFreq', 'goldenDur', 'goldenMult', 'auto', 'crit'],
  helpers: ['helper', 'helper', 'all', 'cost', 'helper', 'all'],
  wild: ['all', 'offRate', 'offCap', 'bossReward', 'bossTime', 'bossAuto'],
}
export const DEPTH_COST = [50, 800, 3e4, 2e6, 2e8, 4e10, 1e13]
export const FUSION_COST = 3e14, HEART_COST = 1e16
// every node you own makes the rest a little pricier, so WHICH branch you grow first matters
export const TREE_COST_GROWTH = 1.045

const pct = v => `${Math.round(v * 100)}%`
function fmtK(v) { return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '') }
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII']

const cap = w => w[0].toUpperCase() + w.slice(1)
const FUSION_EFFECTS = [[{ type: 'all', v: 2 }, () => 'ALL helpers ×2.'], [{ type: 'click', v: 5 }, () => 'Clicks ×5.'], [{ type: 'goldenMult', v: 2.5 }, c => `${c.golden} bonuses ×2.5.`], [{ type: 'auto', v: 15 }, () => 'Helpers click 15 more times a second.'], [{ type: 'helper', v: 10 }, (c, h) => `${h.plural || h.name + 's'} ×10.`], [{ type: 'bossAuto', v: 20 }, () => '+20 boss hits every second.'], [{ type: 'offRate', v: 0.5 }, () => 'Helpers work 50% harder while you\'re away.'], [{ type: 'bossTime', v: 20 }, () => '+20 seconds to beat each boss.']]

export function buildTree(theme) {
  const T = theme.tree, ctx = { cur: theme.currency.name, golden: cap(theme.golden.name), goldens: cap(theme.golden.name) + 's' }
  const HELPERS = theme.helpers, HELPER_ORDER = HELPERS.map(h => h.id), HB = Object.fromEntries(HELPERS.map(h => [h.id, h]))
  const SCHOOLS = T.schools
  const names = (type) => T.names?.[type] || EFFECTS[type].names, icons = (type) => T.icons?.[type] || EFFECTS[type].icon
  const nodes = [], used = {}
  // each kind of node cycles through its list of names before adding a II, III…
  const nameOf = (key, list) => { const k = used[key] = (used[key] || 0) + 1; const i = k - 1; return list[i % list.length] + (ROMAN[Math.floor(i / list.length)] ?? ' ' + (Math.floor(i / list.length) + 1)) }
  const add = (n) => { nodes.push(n); return n }
  const root = add({ id: 'n', depth: 0, parents: [], effect: { type: 'click', v: 2 }, name: T.root.name, icon: T.root.icon, school: null, cost: DEPTH_COST[0], a0: -Math.PI / 2 - Math.PI, a1: -Math.PI / 2 + Math.PI })
  root.desc = `${T.root.desc} Clicks ×2, and it opens two paths: ${T.paths[0].name} and ${T.paths[1].name}.`
  const mk = (parent, k) => {
    const id = parent.id + k, depth = parent.depth + 1, span = (parent.a1 - parent.a0) / 2, a0 = parent.a0 + k * span
    const node = { id, depth, parents: [parent.id], a0, a1: a0 + span, cost: DEPTH_COST[depth] * (1 + 0.04 * (parseInt(id.slice(1) || '0', 2) % 5)) }
    if (depth === 1) Object.assign(node, k ? { effect: { type: 'all', v: 1.25 }, name: T.paths[1].name, icon: T.paths[1].icon, desc: `ALL helpers 25% faster. Opens ${SCHOOLS[2].name} and ${SCHOOLS[3].name}.` } : { effect: { type: 'click', v: 2 }, name: T.paths[0].name, icon: T.paths[0].icon, desc: `Clicks ×2. Opens ${SCHOOLS[0].name} and ${SCHOOLS[1].name}.` })
    else {
      node.school = depth === 2 ? SCHOOLS[parseInt(id.slice(1, 3), 2)] : parent.school
      const seq = parseInt(id.slice(3) || '0', 2) + depth * 3, type = POOLS[node.school.kind][seq % 6], E = EFFECTS[type], v = E.val(depth)
      if (depth === 2) { node.name = node.school.name; node.icon = node.school.icon }
      if (type === 'helper') {
        const hid = HELPER_ORDER[Math.min(9, Math.max(0, Math.round(depth * 1.5 - 1 + (seq % 3))))]
        node.effect = { type, v, helper: hid }; node.name ||= nameOf('h_' + hid, [HB[hid].boost]); node.icon ||= HB[hid].icon
        node.desc = E.desc(v, ctx, HB[hid])
      } else { node.effect = { type, v }; node.name ||= nameOf(type, names(type)); node.icon ||= icons(type); node.desc = E.desc(v, ctx) }
      if (depth === 2) node.desc = `Opens the ${node.school.name} branch. ${node.desc}`
    }
    add(node)
    if (depth < 6) { mk(node, 0); mk(node, 1) }
  }
  mk(root, 0); mk(root, 1)
  // two special nodes, deep in Pickaxes
  const special = { n0001: { type: 'shower', name: T.shower[0], icon: T.shower[1], desc: `Every 100th click rains down a whole MINUTE of ${ctx.cur}.` }, n00010: { type: 'double', name: 'Double Tap', icon: '✌️', desc: 'Every click counts twice (and hits bosses twice).' } }
  for (const [id, sp] of Object.entries(special)) { const n = nodes.find(q => q.id === id); n.effect = { type: sp.type, v: 1 }; n.name = sp.name; n.icon = sp.icon; n.desc = sp.desc }
  // 8 fusions around the outside, each joining two neighbouring tips from different branches
  const tips = nodes.filter(n => n.depth === 6).sort((a, b) => a.a0 - b.a0)
  const fusions = T.fusions.map(([name, icon], i) => {
    const [fx, fd] = FUSION_EFFECTS[i], effect = { ...fx }, big = HELPERS[HELPERS.length - 2]
    if (effect.type === 'helper') effect.helper = big.id
    const desc = fd(ctx, big)
    const a = tips[(i * 8 + 7) % 64], b = tips[(i * 8 + 8) % 64], mid = Math.atan2(Math.sin(a.a1) + Math.sin(b.a0), Math.cos(a.a1) + Math.cos(b.a0))
    return add({ id: 'f' + i, depth: 7, parents: [a.id, b.id], fusion: true, effect, name, icon, desc: `FUSION! Needs BOTH “${a.name}” and “${b.name}”. ${desc}`, cost: FUSION_COST * (1 + i * 0.25), a0: mid, a1: mid })
  })
  add({ id: 'heart', depth: 8, parents: fusions.map(f => f.id), effect: { type: 'all', v: 5 }, name: T.heart.name, icon: T.heart.icon, desc: 'Needs ALL 8 fusions. ALL helpers ×5 and clicks ×5. You mastered the whole tree!', cost: HEART_COST, a0: -Math.PI / 2, a1: -Math.PI / 2, capstone: true })
  // lay it out in rings
  const R = [0, 95, 185, 275, 365, 455, 545, 650, 760]
  for (const n of nodes) { const a = n.depth === 0 ? 0 : (n.a0 + n.a1) / 2; n.angle = a; n.x = Math.round(Math.cos(a) * R[n.depth]); n.y = Math.round(Math.sin(a) * R[n.depth]) }
  return nodes
}
export const TREE_RADIUS = 800

// what applying a node does to the stats
export function applyNode(st, n) {
  const { type, v, helper } = n.effect
  if (type === 'click') st.clickMult *= v
  else if (type === 'clickPct') st.clickPct += v
  else if (type === 'combo') st.comboCap += v
  else if (type === 'bossDmg') st.bossDmg += v
  else if (type === 'crit') st.crit = Math.min(0.6, st.crit + v)
  else if (type === 'goldenFreq') st.goldenFreq *= v
  else if (type === 'goldenDur') st.goldenDur *= v
  else if (type === 'goldenMult') st.goldenMult *= v
  else if (type === 'auto') st.autoClick += v
  else if (type === 'helper') st.helperMult[helper] = (st.helperMult[helper] || 1) * v
  else if (type === 'all') st.all *= v
  else if (type === 'cost') st.costMult = Math.max(0.4, st.costMult * v)
  else if (type === 'offRate') st.offRate = Math.min(1.5, st.offRate + v)
  else if (type === 'offCap') st.offCapH += v
  else if (type === 'bossReward') st.bossReward *= v
  else if (type === 'bossTime') st.bossTime += v
  else if (type === 'bossAuto') st.bossAuto += v
  else if (type === 'shower') st.shower = true
  else if (type === 'double') st.double = 2
  if (n.capstone) st.clickMult *= 5
}
