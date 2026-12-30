// Swaps emojis for drawn icons in everything React puts on screen.
// Every <tag> React makes passes through here (see jsx-runtime.js): text with
// an emoji in it becomes text + <svg> icons. Places that can only hold plain
// text (tab titles, tooltips, dropdown options) just lose the emoji.
import { jsx as rjsx, jsxs as rjsxs, Fragment } from 'react/jsx-runtime'
import { ICONS } from '../icons.js'
import { iconFor, splitEmoji, stripEmoji } from '../emojiIcons.js'
import { iconSVG } from '../drawIcon.js'

const TEXT_ONLY = new Set(['option', 'title', 'textarea', 'style', 'script'])
const ATTRS = ['title', 'placeholder', 'aria-label', 'alt', 'label']
const svgStyle = { verticalAlign: '-0.2em', flexShrink: 0, display: 'inline-block' }
const iconEl = (e, k) => rjsx('svg', { width: '1.15em', height: '1.15em', viewBox: '0 0 24 24', style: svgStyle, 'aria-hidden': 'true', 'data-ic': '', children: (ICONS[iconFor(e)] || ICONS.token).map(([c, d], j) => rjsx('path', { fill: c, d }, j)) }, k)

function swapString(s) {
  const parts = splitEmoji(s)
  if (!parts) return s
  return rjsxs(Fragment, { children: parts.map((p, k) => (p.emoji ? iconEl(p.emoji, k) : p.text)) })
}
function swapChildren(ch) {
  if (typeof ch === 'string') return swapString(ch)
  if (Array.isArray(ch)) { let out = null; for (let i = 0; i < ch.length; i++) { const v = ch[i]; if (typeof v === 'string' || Array.isArray(v)) { const w = swapChildren(v); if (w !== v) { out = out || ch.slice(); out[i] = w } } } return out || ch }
  return ch
}
const htmlSwap = (h) => (splitEmoji(h) ? splitEmoji(h).map(p => (p.emoji ? iconSVG(p.emoji, '1.15em') : p.text)).join('') : h)

export function swapProps(type, props) {
  if (typeof type !== 'string' || !props) return props
  let out = null
  const set = (k, v) => { out = out || { ...props }; out[k] = v }
  const ch = props.children
  if (ch != null) {
    if (TEXT_ONLY.has(type)) { if (typeof ch === 'string' && splitEmoji(ch)) set('children', stripEmoji(ch)); else if (Array.isArray(ch) && ch.some(v => typeof v === 'string' && splitEmoji(v))) set('children', ch.map(v => (typeof v === 'string' ? stripEmoji(v) : v))) }
    else { const w = swapChildren(ch); if (w !== ch) set('children', w) }
  }
  for (const a of ATTRS) { const v = props[a]; if (typeof v === 'string' && splitEmoji(v)) set(a, stripEmoji(v)) }
  if (type === 'input' && typeof props.value === 'string' && props.readOnly && splitEmoji(props.value)) set('value', stripEmoji(props.value))
  const h = props.dangerouslySetInnerHTML
  if (h && typeof h.__html === 'string' && splitEmoji(h.__html)) set('dangerouslySetInnerHTML', { __html: htmlSwap(h.__html) })
  return out || props
}
