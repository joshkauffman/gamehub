// ── Localhost: everything unlocked ───────────────────────────────────────
// When the hub runs on localhost (i.e. while we're building and testing
// it), every unlockable in the hub and in every game counts as unlocked:
// shop items and expansion packs, secret games, levels, skins, characters,
// floors, areas… The real site is unaffected. Lock checks just OR in
// UNLOCK_ALL rather than rewriting saves (a game may still save what it
// sees, but only into localhost's own localStorage).
export const UNLOCK_ALL = (() => {
  try { return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(window.location.hostname) } catch { return false }
})()
