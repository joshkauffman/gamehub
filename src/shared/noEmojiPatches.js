// ── No emojis on screen, anywhere ──
// Loaded first (main.jsx). React screens are handled by the JSX runtime
// (shared/jsx/). This file covers everything else games draw with:
//   • canvas fillText (2D games, and every three.js sign/sprite made from a canvas)
//   • innerHTML / textContent set by hand
//   • tab titles, tooltips and alert boxes
// Each emoji becomes a drawn icon (shared/icons.js) or, where a picture can't go, is left out.
import { splitEmoji, stripEmoji } from './emojiIcons.js'
import { drawIcon, iconSVG } from './drawIcon.js'

function patchCanvas(proto) {
  if (!proto || proto.__ghIcons) return
  proto.__ghIcons = true
  const fill = proto.fillText, stroke = proto.strokeText, measure = proto.measureText
  const layout = (ctx, parts, x, y) => {
    const px = parseFloat((/(\d+(?:\.\d+)?)px/.exec(ctx.font) || [])[1]) || 10
    const size = px * 1.08
    const ws = parts.map(p => (p.text != null ? measure.call(ctx, p.text).width : size))
    const total = ws.reduce((a, b) => a + b, 0)
    const al = ctx.textAlign, rtl = ctx.direction === 'rtl'
    let sx = al === 'center' ? x - total / 2 : al === 'right' || (al === 'end' && !rtl) || (al === 'start' && rtl) ? x - total : x
    const bl = ctx.textBaseline
    const cy = bl === 'middle' ? y : bl === 'top' || bl === 'hanging' ? y + px * 0.55 : bl === 'bottom' || bl === 'ideographic' ? y - px * 0.5 : y - px * 0.36
    return { ws, sx, cy, size }
  }
  proto.fillText = function (text, x, y, maxWidth) {
    const parts = splitEmoji(typeof text === 'string' ? text : String(text))
    if (!parts) return fill.apply(this, arguments)
    const { ws, sx, cy, size } = layout(this, parts, x, y)
    const al = this.textAlign; this.textAlign = 'left'
    let cx = sx
    parts.forEach((p, k) => { if (p.text != null) fill.call(this, p.text, cx, y); else drawIcon(this, p.emoji, cx + size / 2, cy, size); cx += ws[k] })
    this.textAlign = al
  }
  proto.strokeText = function (text, x, y, maxWidth) {
    const parts = splitEmoji(typeof text === 'string' ? text : String(text))
    if (!parts) return stroke.apply(this, arguments)
    const { ws, sx } = layout(this, parts, x, y)
    const al = this.textAlign; this.textAlign = 'left'
    let cx = sx
    parts.forEach((p, k) => { if (p.text != null) stroke.call(this, p.text, cx, y); cx += ws[k] })
    this.textAlign = al
  }
}

// html text with emojis → html with drawn icons (emojis inside tags or in text-only tags are just removed)
const TEXT_ONLY = /^<(option|title|textarea|script|style|text|tspan)\b/i
export function swapHTML(html) {
  if (!splitEmoji(html)) return html
  let textOnly = false
  return html.replace(/(<[^>]*>)|([^<]+)/g, (m, tag, text) => {
    if (tag) { if (TEXT_ONLY.test(tag)) textOnly = true; else if (/^<\/(option|title|textarea|script|style|text|tspan)/i.test(tag)) textOnly = false; return stripEmoji(tag) }
    if (textOnly) return stripEmoji(text)
    const parts = splitEmoji(text)
    return parts ? parts.map(p => (p.emoji ? iconSVG(p.emoji, '1.15em') : p.text)).join('') : text
  })
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function patchProp(proto, name, wrap) {
  const d = proto && Object.getOwnPropertyDescriptor(proto, name)
  if (!d || !d.set || d.set.__gh) return
  const set = wrap(d.set)
  set.__gh = true
  Object.defineProperty(proto, name, { ...d, set })
}

if (typeof window !== 'undefined' && !window.__ghNoEmoji) {
  window.__ghNoEmoji = true
  patchCanvas(window.CanvasRenderingContext2D?.prototype)
  patchCanvas(window.OffscreenCanvasRenderingContext2D?.prototype)
  patchProp(Element.prototype, 'innerHTML', (set) => function (v) { set.call(this, typeof v === 'string' && !TEXT_ONLY.test('<' + this.localName) ? swapHTML(v) : typeof v === 'string' ? stripEmoji(v) : v) })
  patchProp(Element.prototype, 'outerHTML', (set) => function (v) { set.call(this, typeof v === 'string' ? swapHTML(v) : v) })
  const ins = Element.prototype.insertAdjacentHTML
  Element.prototype.insertAdjacentHTML = function (pos, html) { return ins.call(this, pos, typeof html === 'string' ? swapHTML(html) : html) }
  // textContent / innerText with an emoji: an element gets icons, a plain text node just loses the emoji
  const textSet = (set) => function (v) {
    if (typeof v === 'string' && splitEmoji(v)) {
      if (this.nodeType === 1 && !TEXT_ONLY.test('<' + this.localName)) { Element.prototype.__lookupSetter__('innerHTML').call(this, esc(v)); return }
      return set.call(this, stripEmoji(v))
    }
    return set.call(this, v)
  }
  patchProp(Node.prototype, 'textContent', textSet)
  patchProp(HTMLElement.prototype, 'innerText', textSet)
  patchProp(Node.prototype, 'nodeValue', (set) => function (v) { set.call(this, typeof v === 'string' ? stripEmoji(v) : v) })
  patchProp(CharacterData.prototype, 'data', (set) => function (v) { set.call(this, typeof v === 'string' ? stripEmoji(v) : v) })
  patchProp(Document.prototype, 'title', (set) => function (v) { set.call(this, typeof v === 'string' ? stripEmoji(v) : v) })
  for (const [P, names] of [[HTMLElement.prototype, ['title']], [HTMLInputElement.prototype, ['placeholder']], [HTMLTextAreaElement.prototype, ['placeholder']]]) for (const n of names) patchProp(P, n, (set) => function (v) { set.call(this, typeof v === 'string' ? stripEmoji(v) : v) })
  const setAttr = Element.prototype.setAttribute
  Element.prototype.setAttribute = function (n, v) { return setAttr.call(this, n, typeof v === 'string' && /^(title|placeholder|aria-label|alt|label)$/.test(n) ? stripEmoji(v) : v) }
  for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; if (o) window[f] = function (msg, ...rest) { return o.call(window, typeof msg === 'string' ? stripEmoji(msg) : msg, ...rest) } }
  // text nodes made by hand
  const mk = Document.prototype.createTextNode
  Document.prototype.createTextNode = function (t) { return mk.call(this, typeof t === 'string' ? stripEmoji(t) : t) }
}
