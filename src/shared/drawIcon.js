// ── Draw a GameHub icon on a 2D canvas, or make an image/texture of it ──
import { ICONS } from './icons.js'
import { iconFor } from './emojiIcons.js'

const pathCache = new Map()
const pathsOf = (name) => {
  if (!pathCache.has(name)) pathCache.set(name, (ICONS[name] || ICONS.token).map(([c, d]) => [c, new Path2D(d)]))
  return pathCache.get(name)
}
// draws icon `e` (an icon name, or an old emoji) centered at x,y, `size` pixels tall
export function drawIcon(ctx, e, x, y, size = 24) {
  const name = iconFor(e), s = size / 24
  ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(s, s)
  for (const [c, p] of pathsOf(name)) { ctx.fillStyle = c; ctx.fill(p) }
  ctx.restore()
}
// a canvas with just the icon on it (for three.js textures / sprites)
const canvasCache = new Map()
export function iconCanvas(e, size = 64) {
  const name = iconFor(e), k = name + size
  if (!canvasCache.has(k)) {
    const c = document.createElement('canvas'); c.width = c.height = size
    drawIcon(c.getContext('2d'), name, size / 2, size / 2, size * 0.92)
    canvasCache.set(k, c)
  }
  return canvasCache.get(k)
}
// the icon as an SVG string (for innerHTML-built UIs)
export function iconSVG(e, size = 20) {
  const name = iconFor(e)
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="vertical-align:-0.18em;flex-shrink:0" aria-hidden="true">${(ICONS[name] || ICONS.token).map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('')}</svg>`
}
