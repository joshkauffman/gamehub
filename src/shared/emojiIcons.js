// ── Old emoji → drawn icon ──
// Games used to put emojis on screen. Those emoji characters are still used
// as lookup keys in some game data, but nothing shows them any more: every
// one is turned into a drawn icon from icons.js (or a plain round token).
const GROUPS = {
  coin: '🪙', moneybag: '💰💸', money: '💵💲🧾', star: '⭐🌟★✦✧✻✿☆🌠', sparkle: '✨💫🎆🎇💥', trophy: '🏆', medal: '🏅🥇🥈🥉🎖🎗',
  fire: '🔥🌶♨', flame: '🕯', bolt: '⚡🔌', swords: '⚔🤺', sword: '🗡', dagger: '🔪', shield: '🛡', heart: '❤💖💗💕💘💝💓💞💛💚💙💜🖤🤍🩷♥', lock: '🔒🔐', unlock: '🔓', key: '🔑🗝',
  crown: '👑', boom: '💥💢', rocket: '🚀', house: '🏠🏡🏘🏚🛖🏨🏪🏬🏢🏫🏦🏥🏭🏗', castle: '🏰🏯⛩🏛🗼🕌⛪', gem: '💎💠🔷🔹🔶', diamond: '♦',
  gear: '⚙🛠', wrench: '🔧', hammer: '🔨⚒🪓', pickaxe: '⛏', bow: '🏹', wand: '🪄', potion: '🧪⚗🍷🫙', bomb: '💣🧨', skull: '💀☠', ghost: '👻', zombie: '🧟🧌',
  robot: '🤖🦾', person: '🧑🧍🚶🏃👤👨👩👦👧🧒👶🧓👴👵🧔🙋🙅🤷💁🙆🧏🕵💂👮🤸🧗🏊🏄🏇🧘👸🤴', people: '👥👫👬👭👪👯', wave: '👋✋🖐🤚', handshake: '🤝🙏', hand: '👆👇👈👉👊✊🤛🤜🫳🫴🙌👏👍👎✌🤞🤟',
  muscle: '💪🦵🦶', dragon: '🐉🐲🦖🦕', dino: '🦎🐊', cat: '🐱🐈😺😸😼🐯🐅🐆🦁', dog: '🐶🐕🐩🦮🐺🦊🐻🐼🐨🐹🐭🐀🐁🐿🦝🦡🦫🦦', paw: '🐾', bunny: '🐰🐇', frog: '🐸',
  fish: '🐟🐠🐡🐋🐳🦈🐬🦐🦑🐙🦞🦀🪼🦭', bird: '🐦🦜🦅🦆🦉🕊🐧🦩🦚🪿🦃', chicken: '🐔🐓🐣🐤🐥', bat: '🦇', bug: '🐞🪲🐛🐜🐝🦗🪳🦟🪱', butterfly: '🦋', snail: '🐌', turtle: '🐢', spider: '🕷🦂', web: '🕸',
  horse: '🐴🐎🦄🦓🐂🐄🐃🐮🐐🐑🐏🦌🐫🐪🦒🐘🦣🦏🦛🐖🐷🐗🦘🐒🐵🦍🙈🙉🙊', egg: '🥚🪺', tree: '🌳🌲🎄🌴🌵', pine: '🌲', leaf: '🌿🍃🍂🍁☘🍀🌱🪴🌾', sprout: '🌱🪴', flower: '🌸🌼🌻🌷🌹🌺💐🪷', mushroom: '🍄', wheat: '🌾',
  rock: '🪨🗿🌑⚫', wood: '🪵', brick: '🧱', bricks: '🟫', ice: '🧊', snow: '❄⛄☃🌨🥶', drop: '💧💦🩸', water: '🌊🏊', sun: '☀🌞🌅🌇🔆🌄', moon: '🌙🌕🌛🌜🌝🌚🌗🌘🌖🌔🌓🌒', cloud: '☁🌫', rain: '🌧⛈🌩☔', wind: '💨🌬🎐', tornado: '🌪🌀', rainbow: '🌈',
  volcano: '🌋', mountain: '🏔⛰🗻', globe: '🌍🌎🌏🌐🗺', swirl: '🌀😵‍💫', orb: '🔮🪩', target: '🎯🎳', flag: '🏁🚩🏳🏴🎌', box: '📦🗄🧰🎁', chest: '🧳', gift: '🎁', bag: '🛍👜👛🧺', cart: '🛒', backpack: '🎒',
  scroll: '📜📄📃📋📝📰🗞', book: '📖📚📕📗📘📙📓📔📒🔖', map: '🗺', card: '🃏🎴🂡🂠🁫♠♣', dice: '🎲', controller: '🎮', joystick: '🕹', music: '🎵🎶🎼🎸🎹🎺🎷🥁🎻🪕🎤🎧🎙📯', speaker: '🔊🔉🔈📢📣', mute: '🔇🔕',
  bulb: '💡', lantern: '🏮🪔', candle: '🕯', flashlight: '🔦', door: '🚪', bed: '🛏🛋🪑', phone: '📱📞☎📲', tv: '📺🖥💻🖱⌨📡', save: '💾💿📀', trash: '🗑🚮', pencil: '✏✎🖍🖊🖋✒📐', check: '✅✔☑✓', cross: '❌✖✗❎🚫⛔', question: '❓❔🤔', exclaim: '❗❕‼', warning: '⚠🚧',
  repeat: '🔁🔄🔃🔀♻', dot: '🟢🟩✳', reddot: '🔴🟥🔺', party: '🎉🎊🥳🎈', balloon: '🎈', dizzy: '😵💫', hat: '🎩🧢👒🎓', ring: '💍', wing: '🪽', feather: '🪶', car: '🚗🚙🏎🚕🚓🚔🚘🚖🛻🚐🚌🚒🚑🚚🚛🚜🛵🏍🛺🚲🛴🛹', boat: '⛵🚤🛶🚢⛴🛥🛟⚓', plane: '✈🛩🛫🛬🚁🪂', train: '🚂🚆🚇🚉🚃🚋🚝🛤🚞', elevator: '🛗', hole: '🕳',
  pizza: '🍕', donut: '🍩', burger: '🍔🥪🌮🌯🥙', hotdog: '🌭', apple: '🍎🍏🍒🍓🍑🍐🍊🍋🍌🍉🍇🫐🍍🥭🥝🍅🥥', carrot: '🥕🥒🌽🥬🥦🧅🧄🥔🫑🍆🥗', candy: '🍬🍭🍫🍡🍧🍦🍨', cake: '🍰🎂🧁🥧🍮', cookie: '🍪🥐🍞🥖🥨🥯🥞🧇🫓🍘🍙🍚', cup: '🧃🥤🧋☕🍵🥛🍺🍶🫖🥃', pan: '🍳🥘🍲🍝🍜🍛🥣🍽🍴🥄🥢', bone: '🦴🍖🍗🥩🥓🦷', fishing: '🎣🪝',
  scared: '😱😨😰😧😦😮😲🫨😬', happy: '🙂😊😄😃😀😁😆😂🤣😉😋😎🤩😇🤠😌😏🥰', sad: '😢😭😞😔😟😕🙁☹😩😫😖😣🥺', angry: '😠😡🤬😤👿😈👹👺', love: '😍🥰😘', sleepy: '😴💤🥱😪', speech: '💬🗨🗯💭', eye: '👀👁', hourglass: '⏳⌛', clock: '⏰⏱⏲🕰🕐🕑🕒⌚', calendar: '📅📆🗓', chart: '📊📈📉',
  puzzle: '🧩', magnet: '🧲', battery: '🔋🪫', nut: '🔩', magnify: '🔍🔎🔬🔭', camera: '📸📷🎥📹🎬', paint: '🎨🖌🖼', tent: '⛺🏕', island: '🏝🏖🏜', statue: '🗿🗽', pillar: '🏛', alien: '👽👾', ufo: '🛸', planet: '🪐🌌', comet: '☄🌠', satellite: '🛰📡',
  shoe: '👟👞👢🥾🩴', shirt: '👕👔👗👘🥋🧥🩳👖🧦🧣🧤', glasses: '🕶👓🥽', stop: '🛑⏹', play: '▶⏩⏭', pause: '⏸', up: '⬆🔼', down: '⬇🔽', right: '➡➜→', left: '⬅', siren: '🚨', bell: '🔔🛎', tool: '🔧🪛🪚', ruler: '📏', scissors: '✂', thermometer: '🌡', baby: '👶🍼', wizard: '🧙🧝🧚🧞', ninja: '🥷', knight: '💂🗡', pirate: '🏴‍☠️', king: '🤴👸',
}
// more matches (added after the first list; same icon names can appear in both)
const MORE = {
  bubble: '🫧', ball: '⚽🏀🏈⚾🥎🎾🏐🏉🎱🏓🏸🥏🪀', snake: '🐍', city: '🏙🌆🌃🌉🏟🌇', pumpkin: '🎃', ferris: '🎡🎢🎠🎪', broom: '🧹', brain: '🧠', ticket: '🎟🎫🪪🏷', mask: '🎭🤡🥸', ladder: '🪜', hedgehog: '🦔', spiky: '🦠🌰', can: '🥫🛢🧴', cheese: '🧀🧈', chain: '⛓🪢', teddy: '🧸🪆', yarn: '🧶🧵', shell: '🐚🦪🪸', fuel: '⛽', mirror: '🪞', dna: '🧬', trident: '🔱', pin: '📍📌', bandage: '🩹💊💉🩺', window: '🪟', bucket: '🪣', fountain: '⛲', vase: '🏺⚱', briefcase: '💼🗂📂', tombstone: '🪦⚰', popcorn: '🍿',
  circle: '🔵⚪🟡🟣🟠🟪⬛⬜🟤🔘⭕🟨🟦🟧🔲🔸', heart: '💔🤎', boom: '🔫', speech: '🗣🤫🤭', happy: '🙃😜🤪😅🫠😑😐🙄😶🫥😳🫣🤗', sad: '🤢🥵🤧', person: '🦸🦹💃🏋🧕🧜👷🤵🧛🫃🫂👣', castle: '🗳', question: 'ℹ', exclaim: '🆕🆘🆙🔜🔰', eye: '👄👅👃👂', hat: '🪖⛑🎀', bed: '🛁🛝', water: '🤿🏊', cup: '🍾🍯', apple: '🍈', burger: '🍣🍢🍱🍟🥜🫘🫕', sun: '⛅🌥🌦⛱', snow: '🛷⛷⛸', plus: '➕➖➗♾', repeat: '↩↪↔⏫', scroll: '📬📤📮✉🗒🖨📼', flag: '🇺🇸🇫🇷🇳🇱', card: '♟🁢', dot: '⏺', target: '⛳🏌🥍🏏🏒', boat: '🪁🪃', tool: '🪤🪠🪏🧽🧼🪥🛞🦿🎛', wand: '📿🧿🪭✝✡☸⚜☢',
}
// a third list, so names already used above can get more emojis without overwriting them
const LAST = {
  muscle: '🥊', globe: '🧭', rock: '💩', scroll: '🪧🔤🔢', car: '🅿🚡', clock: '🕛', tool: '⚖', hand: '☝✍', shoe: '🛼🩰', shirt: '🦺🩲', bug: '🪰', dog: '🦨', heart: '🫀', person: '💇', music: '🪈', mute: '📵',
  circle: '▫', wave: '〰',
}
// one emoji cluster (with skin tones, joiners, variation selectors)
const CLUSTER = /(?:\p{Regional_Indicator}{2}|[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}](?:️|‍[\p{Extended_Pictographic}♀♂⚕⚖✈❤\u{1F3FB}-\u{1F3FF}]️?|[\u{1F3FB}-\u{1F3FF}])*|[☀-➿⬀-⯿]️?)/gu
const MAP = new Map()
const norm = (e) => String(e).replace(/[️\u{1F3FB}-\u{1F3FF}]/gu, '')
for (const [name, list] of [...Object.entries(GROUPS), ...Object.entries(MORE), ...Object.entries(LAST)]) for (const e of list.match(CLUSTER) || []) { const k = norm(e); if (!MAP.has(k)) MAP.set(k, name) }

// the drawn icon name for an emoji (or a plain name that's already an icon)
import { ICONS } from './icons.js'
export function iconFor(e) {
  if (!e) return 'token'
  if (ICONS[e]) return e
  const k = norm(e)
  if (MAP.has(k)) return MAP.get(k)
  const first = (String(e).match(CLUSTER) || [])[0]
  if (first && MAP.has(norm(first))) return MAP.get(norm(first))
  const base = [...k][0]; if (base && MAP.has(base)) return MAP.get(base)
  return 'token'
}
export const EMOJI_RE = CLUSTER
export const hasEmoji = (s) => { CLUSTER.lastIndex = 0; const r = CLUSTER.test(String(s ?? '')); CLUSTER.lastIndex = 0; return r }
export const noEmoji = (s) => stripEmoji(String(s ?? ''))

// ── Find the emojis in a bit of text ──
// Only real emojis count: pictures like 🔥 or ❤️. Plain text symbols such as
// ★ ✓ ✕ ▶ ← © stay as they are.
const EXTRA = new Set([...'❤☀☁✈✏✂⚠⚔⚙❄☠☘✉✌♻⏱⏲☎⛏⚒☂☃☄⚛⚜⚗⚰⚱☮☯☸☹☺♟⛑⛩⛰⛱⛴⛷⛸⛹✍✝✡❇❣➡⬅⤴⤵〽㊗㊙⏭⏮⏯⏸⏹⏺⏏☑✳✴'])
const PIC = /\p{Extended_Pictographic}/u, PRES = /\p{Emoji_Presentation}/u
const isBase = (cp, next) => {
  if (cp < 0x2000) return false
  const ch = String.fromCodePoint(cp)
  if (cp >= 0x1f000 && PIC.test(ch)) return true
  if (cp >= 0x1f1e6 && cp <= 0x1f1ff) return true
  if (PRES.test(ch) || EXTRA.has(ch)) return true
  return next === 0xfe0f && PIC.test(ch) && cp !== 0x2122
}
const isJoin = (cp) => cp === 0xfe0f || cp === 0x200d || cp === 0x20e3 || (cp >= 0x1f3fb && cp <= 0x1f3ff) || (cp >= 0xe0020 && cp <= 0xe007f)
const QUICK = /[\u2000-\u2bff\u3030\u303d\u3297\u3299\ufe0f]|[\ud83c-\ud83e]/
// [{ text }, { emoji }, ...] in order; null when there are no emojis (the fast, usual case)
export function splitEmoji(str) {
  if (typeof str !== 'string' || !QUICK.test(str)) return null
  const cps = Array.from(str, c => c.codePointAt(0))
  let parts = null, text = ''
  for (let i = 0; i < cps.length; i++) {
    const cp = cps[i]
    if (isBase(cp, cps[i + 1])) {
      let e = String.fromCodePoint(cp)
      while (i + 1 < cps.length && (isJoin(cps[i + 1]) || (cps[i] === 0x200d && PIC.test(String.fromCodePoint(cps[i + 1]))) || (cp >= 0x1f1e6 && cp <= 0x1f1ff && cps[i + 1] >= 0x1f1e6 && cps[i + 1] <= 0x1f1ff && e.length < 4))) e += String.fromCodePoint(cps[++i])
      parts = parts || []
      if (text) parts.push({ text }), text = ''
      parts.push({ emoji: e })
      continue
    }
    text += String.fromCodePoint(cp)
  }
  if (!parts) return null
  if (text) parts.push({ text })
  return parts
}
// text with the emojis taken out (for places a picture can't go: tab titles, tooltips, dropdowns)
export function stripEmoji(str) {
  const parts = splitEmoji(str)
  if (!parts) return str
  return parts.map(p => p.text ?? ' ').join('').replace(/ {2,}/g, ' ').trim()
}
