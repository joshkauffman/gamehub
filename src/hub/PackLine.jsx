import { ownedPacks, packsFor } from './coins.js'

// A game's title screen line about its GameHub expansion packs:
// which ones are installed, and which you could get in the Hub Shop.
export default function PackLine({ game, className }) {
  const owned = new Set(ownedPacks(game))
  const all = packsFor(game)
  if (!all.length) return null
  return (
    <div className={className}>
      {all.map(p => (
        <span key={p.id} style={{ opacity: owned.has(p.flag) ? 1 : 0.6 }}>
          {p.icon} {p.name} {owned.has(p.flag) ? '✓ installed' : `(🪙 ${p.price} in the GameHub Shop)`}
        </span>
      ))}
    </div>
  )
}
