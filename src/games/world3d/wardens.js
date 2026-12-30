// ── a guardian in every world; each one gives you a gift that changes how you play ──
import { makeStarwarden, animateStarwarden } from './guardian.js'

export const GIFTS = {
  glide: { e: '🍃', name: 'Leaf Glide', how: 'Hold Shift while falling to float down gently' },
  double: { e: '🦘', name: 'Double Jump', how: 'Press Space again in the air for a second jump' },
  magnet: { e: '🧲', name: 'Light Magnet', how: 'Light orbs fly to you from far away' },
  dash: { e: '💨', name: 'Sky Dash', how: 'Press Q to dash forward' },
  lantern: { e: '🏮', name: 'Glow Lantern', how: 'Press F to light up the dark' },
  feather: { e: '❄️', name: 'Frost Feather', how: 'Flying uses only half as much light' },
}
// where each guardian stands, what it looks like, and what it gives you
export const WARDENS = [
  { id: 'meadow', name: 'the Leafwarden', group: 'meadow', x: 15, y: 0, z: -19, ry: -0.6, gift: 'glide', theme: { robe: 0x1e5a32, robeE: 0x0e3a1a, trim: 0xffe08a, a: 0x9aff9a, b: 0xd8ffa8, c: 0xffd8a8, star: 0xe8ffc0 }, words: 'Little light, take this leaf. When you fall, it will catch the wind for you.' },
  { id: 'ruins', name: 'the Sandwarden', group: 'ruins', x: 12, y: 0, z: -140, ry: -0.9, gift: 'double', theme: { robe: 0x7a4a22, robeE: 0x4a2a10, trim: 0xffd27a, a: 0xffc86a, b: 0xffe8a8, c: 0xff9a5a, star: 0xfff0c0 }, words: 'The desert wind is light on its feet. Now you will be too.' },
  { id: 'lagoon', name: 'the Tidewarden', group: 'lagoon', x: -156, y: 0.8, z: 36, ry: 0.8, gift: 'magnet', theme: { robe: 0x14506a, robeE: 0x0a3048, trim: 0xb8f0ff, a: 0x5ad8ff, b: 0x8affd8, c: 0xffffff, star: 0xd8f8ff }, words: 'Like the tide pulls the shells, now you will pull the light.' },
  { id: 'clouds', name: 'the Skywarden', group: 'clouds', x: 136, y: 40, z: -89, ry: 0.5, gift: 'dash', theme: { robe: 0xd8d8f0, robeE: 0x5a5a8a, trim: 0xffd8f0, a: 0xffffff, b: 0xf0c8ff, c: 0xc8e8ff, star: 0xffffff }, words: 'Swift as a gust! Press Q, and the sky will push you forward.' },
  { id: 'grove', name: 'the Glowwarden', group: 'grove', x: -145, y: 0, z: -100, ry: 0.6, gift: 'lantern', theme: { robe: 0x3a1a5a, robeE: 0x2a0a4a, trim: 0xff8ad8, a: 0xc85aff, b: 0x5affc8, c: 0xffd23a, star: 0xffb8f0 }, words: 'The dark is not scary when you carry your own light. Here, little one.' },
  { id: 'frost', name: 'the Frostwarden', group: 'frost', x: 150, y: 0, z: 173, ry: -0.7, gift: 'feather', theme: { robe: 0x5a7ab8, robeE: 0x2a4a8a, trim: 0xe8f4ff, a: 0xbfe8ff, b: 0xffffff, c: 0x9ad8ff, star: 0xffffff }, words: 'A feather from the coldest, highest wind. Your light will last twice as long.' },
]
const KEY = 'skylight-gifts'
export function loadGifts() { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')) } catch { return new Set() } }
function saveGifts(g) { try { localStorage.setItem(KEY, JSON.stringify([...g])) } catch { /* full */ } }

export function buildWardens(groupFor) {
  return WARDENS.map(w => {
    const m = makeStarwarden(w.theme, true); m.scale.setScalar(0.38); m.position.set(w.x, w.y, w.z); m.rotation.y = w.ry
    groupFor(w.group).add(m)
    return { ...w, m }
  })
}
export function updateWardens(list, t, dt, player, gifts) {
  let prompt = null
  for (const w of list) {
    if (!w.m.parent?.visible) continue
    w.m.userData.awake = gifts.has(w.gift) ? 1 : 0.35
    animateStarwarden(w.m, t, dt)
    if (Math.hypot(player.x - w.x, player.z - w.z) < 5 && Math.abs(player.y - w.y) < 3) prompt = gifts.has(w.gift) ? `${GIFTS[w.gift].e} ${w.name[0].toUpperCase() + w.name.slice(1)} gave you ${GIFTS[w.gift].name}. Press E to talk` : `Press E to talk to ${w.name}`
  }
  return prompt
}
export function talkWardens(list, player, gifts, banner) {
  for (const w of list) {
    if (Math.hypot(player.x - w.x, player.z - w.z) >= 5 || Math.abs(player.y - w.y) >= 3) continue
    const G = GIFTS[w.gift]
    if (gifts.has(w.gift)) { banner(`${G.e} ${G.name}: ${G.how}.`); return 'again' }
    gifts.add(w.gift); saveGifts(gifts)
    banner(`✨ "${w.words}" ✨ You got ${G.e} ${G.name}! ${G.how}.`)
    return w.gift
  }
  return null
}
