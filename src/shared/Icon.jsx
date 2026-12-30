// <Icon e="🔥" /> or <Icon e="fire" />: a drawn GameHub icon (never an emoji)
import { ICONS } from './icons.js'
import { iconFor } from './emojiIcons.js'

export default function Icon({ e, size = '1.15em', className, style, title }) {
  const name = iconFor(e)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} style={{ verticalAlign: '-0.2em', flexShrink: 0, ...style }} role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'}>
      {title && <title>{title}</title>}
      {(ICONS[name] || ICONS.token).map(([c, d], k) => <path key={k} fill={c} d={d} />)}
    </svg>
  )
}
