// ── Pick up new versions of GameHub without a manual refresh ───────────
// GameHub is a single-page app: once a tab has loaded, moving between
// games never re-downloads the code, so a tab left open across a deploy
// keeps running the OLD games. This quietly checks the live index.html
// for a different main script (on load, every few minutes, and whenever
// the tab comes back into view). When there's a new one, the very next
// page change does a full reload — so it never interrupts a game in play.
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

const mainScript = (html) => html.match(/<script[^>]+type="module"[^>]+src="([^"]*\/assets\/[^"]+\.js)"/)?.[1] || null

export default function useAutoUpdate() {
  const location = useLocation()
  const stale = useRef(false)
  const first = useRef(true)
  useEffect(() => {
    if (import.meta.env.DEV) return
    const mine = document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src')
    if (!mine) return
    const check = async () => {
      try {
        const res = await fetch('/', { cache: 'no-store' })
        const live = mainScript(await res.text())
        if (live && live !== mine) stale.current = true
      } catch { /* offline — try again later */ }
    }
    check()
    const id = setInterval(check, 5 * 60 * 1000)
    const onVis = () => { if (document.visibilityState === 'visible') check() }
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (stale.current) window.location.reload()
  }, [location.pathname])
}
