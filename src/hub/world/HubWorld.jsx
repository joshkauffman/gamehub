// ── GameHub island world ── (the home page, as islands you walk around)
// Designed by pdawg: islands, walk a character, portals, 12 themed places,
// games as arcade machines / treasure chests / TV screens, pixel art + 3D,
// welcome signs, postcards, music for each place, and places that unlock.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './HubWorld.module.css'
import { createWorld } from './world3d.js'
import { ISLANDS, islandById, sortGames, isOpen, islandOf, WORLD_KEY, blankWorld } from './islands.js'
import { pkey } from '../profiles.js'
import { SECRETS, SECRET_IDS, SECRET_COINS } from './secrets.js'
import { earn, loadWallet } from '../coins.js'
import { activePixelPet, petSprite } from '../pixelPet.js'
import { GameArt, Token, Lock, Coin, Floaty, Avatar, IslandArt } from '../Art.jsx'

const POS_KEY = 'hub-world-pos'
const loadWorld = () => { try { return { ...blankWorld(), ...JSON.parse(localStorage.getItem(pkey(WORLD_KEY)) || '{}') } } catch { return blankWorld() } }
const saveWorld = (w) => { try { localStorage.setItem(pkey(WORLD_KEY), JSON.stringify(w)) } catch { /* no storage */ } }
const loadPos = () => { try { return JSON.parse(sessionStorage.getItem(pkey(POS_KEY)) || 'null') } catch { return null } }
const savePos = (p) => { try { sessionStorage.setItem(pkey(POS_KEY), JSON.stringify(p)) } catch { /* no storage */ } }
export const worldPostcards = () => Object.keys(loadWorld().visited)
const colorFor = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h}, 70%, 55%)` }

export default function HubWorld(props) {
  const { games, favorites, stats, tried, unlockAll, profile, wallet, season, sound, onSound, onPlay, onOpen, onList, onFav, onRate, ratings, onPostcard, onSecret, onIsland, blocked, gotw, petPic, toast } = props
  const wrap = useRef(null)
  const W = useRef(null)
  const navigate = useNavigate()
  const [near, setNear] = useState(null)
  const [island, setIsland] = useState('home')
  const [welcome, setWelcome] = useState(null)
  const [flying, setFlying] = useState(null)
  const [pip, setPip] = useState(null)
  const [menu, setMenu] = useState(false)
  const [world, setWorld] = useState(loadWorld)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState(null) // the search box (null = closed)
  const [found, setFound] = useState(null) // a secret you just found
  const [gift, setGift] = useState(false) // the present from the creators, just opened
  const GIFT_KEY = 'creators-gift-100000'
  const byIsland = useMemo(() => sortGames(games, favorites, stats), [games, favorites, stats])
  const open = useMemo(() => Object.fromEntries(ISLANDS.map(i => [i.id, isOpen(i, tried, unlockAll)])), [tried, unlockAll])
  // the world reads these through a ref, so it doesn't have to be rebuilt
  const live = useRef({})
  live.current = { props, byIsland, open, world }
  const blockedRef = useRef(blocked)
  blockedRef.current = blocked || menu || search != null || !!found

  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = styles.canvas
    wrap.current.prepend(cv)
    const petId = activePixelPet()
    let w
    try {
      w = createWorld(cv, {
        getState: () => ({ secrets: live.current.world.secrets || {}, games: live.current.byIsland, open: live.current.open, favorites: live.current.props.favorites, season: live.current.props.season, face: profile.avatar, color: colorFor(profile.id), petSprites: petId ? [petSprite(petId, 0), petSprite(petId, 1)] : petPic && petPic !== 'egg' ? [petSprite(petPic, 0), petSprite(petPic, 1)] : null, petGame: null, gotwEmoji: gotw?.emoji }),
        start: loadPos() || { island: loadWorld().last },
        blocked: () => blockedRef.current,
        onNear: setNear,
        onUse: (th) => use(th),
        onTravel: (id) => { setFlying(islandById(id)); setNear(null) },
        onArrive: (id) => arrive(id),
        onSecret: (e) => secret(e),
        giftOpened: () => !!loadWallet().earned[GIFT_KEY],
      })
    } catch (e) {
      console.warn('island world failed', e)
      setFailed(true)
      cv.remove()
      return
    }
    W.current = w
    const here = w.where().island
    setIsland(here)
    onIsland?.(here)
    if (here === 'home') setTimeout(() => sayPip(islandById('home').hello), 900)
    let raf = 0, last = performance.now(), alive = true
    const frame = (now) => {
      if (!alive) return
      raf = requestAnimationFrame(frame)
      let dt = (now - last) / 1000; last = now
      if (!(dt >= 0)) dt = 0
      w.render(Math.min(dt, 0.1))
    }
    raf = requestAnimationFrame(frame)
    const keep = () => savePos(w.where())
    window.addEventListener('beforeunload', keep)
    if (import.meta.env?.DEV) window.__world = w
    return () => { alive = false; cancelAnimationFrame(raf); keep(); window.removeEventListener('beforeunload', keep); w.dispose(); cv.remove(); W.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (failed) onList?.(false) }, [failed]) // eslint-disable-line react-hooks/exhaustive-deps

  // press / to find a game
  useEffect(() => {
    const k = (e) => { if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(e.target?.tagName) && !blockedRef.current) { e.preventDefault(); setSearch('') } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const pipTimer = useRef(null)
  function sayPip(text) { clearTimeout(pipTimer.current); setPip(text); pipTimer.current = setTimeout(() => setPip(null), 7000) }
  useEffect(() => () => clearTimeout(pipTimer.current), [])

  function arrive(id) {
    const isl = islandById(id)
    setFlying(null)
    setIsland(id)
    onIsland?.(id)
    setWelcome({ isl, id: Math.random() })
    setTimeout(() => setWelcome(w => (w?.isl === isl ? null : w)), 2800)
    sayPip(SECRETS[id] && !live.current.world.secrets?.[id] && Math.random() < 0.45 ? SECRETS[id].hint : isl.hello)
    const wd = live.current.world
    if (!wd.visited[id]) {
      const next = { ...wd, visited: { ...wd.visited, [id]: new Date().toISOString().slice(0, 10) }, last: id }
      if (id === 'secret') { next.secret = true; onSecret?.() }
      saveWorld(next); setWorld(next)
      onPostcard?.(isl)
    } else { const next = { ...wd, last: id }; saveWorld(next); setWorld(next) }
  }
  // the secret rooms on every island
  function secret(e) {
    const S = SECRETS[e.id], wd = live.current.world
    if (e.kind === 'enter') { sayPip(`Whoa… ${S.name}! Nobody's been in here for ages.`); return }
    if (e.kind === 'chest') {
      if (wd.secrets?.[e.id]) { live.current.props.toast?.(`${S.treasure} is already yours. The chest is empty now.`); return }
      const next = { ...wd, secrets: { ...(wd.secrets || {}), [e.id]: new Date().toISOString().slice(0, 10) } }
      saveWorld(next); setWorld(next)
      earn('hub-secret-' + e.id, SECRET_COINS)
      const n = Object.keys(next.secrets).length
      setFound({ S, n, id: Math.random() })
      if (n === SECRET_IDS.length) earn('hub-secret-all', 50)
    }
  }
  function play(game) {
    if (W.current) savePos(W.current.where())
    onPlay(game)
    if (game.external) window.open(game.path, '_blank', 'noopener')
    else navigate(game.path)
  }
  function use(th) {
    const p = live.current.props
    if (th.kind === 'game') play(th.game)
    else if (th.kind === 'building') p.onOpen(th.id)
    else if (th.kind === 'x') p.onOpen('map')
    else if (th.kind === 'gift') { if (earn(GIFT_KEY, 100000)) setGift(true); else p.toast?.('You already opened your present from the creators. Enjoy the coins!') }
    else if (th.kind === 'locked') { const isl = islandById(th.id); p.toast?.(`${isl.name} opens when you've tried ${isl.need} different games. You've tried ${p.tried}!`) }
  }

  if (failed) return null
  const isl = islandById(island)
  const nearGame = near?.kind === 'game' ? near.game : null
  const myStars = nearGame && ratings?.[nearGame.id]?.[profile.id]?.stars
  const cards = ISLANDS.filter(i => !i.hidden || world.secret)
  return (
    <div className={styles.world} ref={wrap} style={{ '--accent': isl.accent }}>
      <div className={styles.topLeft}>
        <div className={styles.here}><span><IslandArt isl={isl} size={22} /></span>{isl.name}</div>
        <button className={styles.chip} onClick={() => setMenu(true)}>Islands</button>
        <button className={styles.chip} onClick={() => onOpen('house')}>{Object.keys(world.visited).length}/{ISLANDS.filter(i => !i.hidden).length + (world.secret ? 1 : 0)}</button>
      </div>
      <div className={styles.topRight}>
        <button className={styles.chip} onClick={() => onOpen('card')}><span><Avatar value={profile.avatar} size={20} /></span>{profile.name}</button>
        <button className={styles.chip} onClick={() => onOpen('shop')}><Coin size={14} /> {wallet.balance}</button>
        <button className={styles.chip} onClick={() => setSearch('')} title="Find a game (/)">Find a game</button>
        <button className={`${styles.chip} ${sound.music ? styles.on : ''}`} onClick={() => onSound({ ...sound, music: !sound.music })} title="Music">Music</button>
        <button className={`${styles.chip} ${sound.sfx ? styles.on : ''}`} onClick={() => onSound({ ...sound, sfx: !sound.sfx })} title="Sounds">{sound.sfx ? 'Sound on' : 'Sound off'}</button>
      </div>
      {pip && !flying && <div className={styles.pip}><b>Pip:</b> {pip}</div>}
      {flying && <div className={styles.flying}>Flying to {flying.name}…</div>}
      {welcome && <div key={welcome.id} className={styles.welcome}><small>Welcome to</small><b>{welcome.isl.name}</b></div>}

      {nearGame && (
        <div className={styles.card}>
          <span className={styles.cardEmoji}><GameArt id={nearGame.id} title={nearGame.title} size={56} /></span>
          <div className={styles.cardBody}>
            <b>{nearGame.title}</b>
            <p>{nearGame.description}</p>
            <div className={styles.cardRow}>
              <button className={styles.play} onClick={() => play(nearGame)}>{nearGame.external ? 'Open ↗' : '▶ Play'} <kbd>E</kbd></button>
              <button className={styles.small} onClick={() => onFav(nearGame)}>{favorites.includes(nearGame.id) ? 'Favorite' : 'Add to favorites'}</button>
              {!nearGame.external && <button className={styles.small} onClick={() => onRate(nearGame)}>{myStars ? '★'.repeat(myStars) : '☆ Rate'}</button>}
            </div>
          </div>
        </div>
      )}
      {near?.kind === 'building' && <div className={styles.card}><span className={styles.cardEmoji}><Token label={near.name} size={56} /></span><div className={styles.cardBody}><b>{near.name}</b><div className={styles.cardRow}><button className={styles.play} onClick={() => onOpen(near.id)}>Go in <kbd>E</kbd></button></div></div></div>}
      {near?.kind === 'portal' && (() => {
        const to = islandById(near.to), ok = near.to === 'home' || near.to === 'secret' || open[near.to]
        return <div className={styles.card}><span className={styles.cardEmoji}>{near.secret ? <Token label="?" size={56} color={260} /> : ok ? <IslandArt isl={to} size={56} /> : <Lock size={44} />}</span><div className={styles.cardBody}><b>{near.secret ? 'A strange, dark portal…' : `Portal to ${to.name}`}</b>{!ok && <p>Opens when you've tried {to.need} different games. You've tried {tried}.</p>}<div className={styles.cardRow}><button className={styles.play} onClick={() => W.current?.use()} disabled={!ok}>{ok ? 'Jump in' : 'Locked'} <kbd>E</kbd></button></div></div></div>
      })()}
      {near?.kind === 'x' && <div className={styles.card}><span className={styles.cardEmoji}><Token label="X" size={56} color={0} /></span><div className={styles.cardBody}><b>A big red X on the sand!</b><p>X marks the spot. Is this where the treasure map leads?</p><div className={styles.cardRow}><button className={styles.play} onClick={() => onOpen('map')}>Look closer <kbd>E</kbd></button></div></div></div>}

      {near?.kind === 'secret' && <div className={styles.card}><span className={styles.cardEmoji}><Floaty e="sparkle" size={52} /></span><div className={styles.cardBody}><b>{world.secrets?.[near.id] ? SECRETS[near.id].name : 'Something is hidden here…'}</b><p>{near.where}</p><div className={styles.cardRow}><button className={styles.play} onClick={() => W.current?.use()}>Go in <kbd>E</kbd></button></div></div></div>}
      {near?.kind === 'secretChest' && <div className={styles.card}><span className={styles.cardEmoji}><Floaty e="gift" size={52} /></span><div className={styles.cardBody}><b>{world.secrets?.[near.id] ? 'An empty treasure chest' : 'A treasure chest!'}</b><p>{world.secrets?.[near.id] ? `You already took ${near.treasure}.` : 'It looks like nobody has opened it in a very long time.'}</p><div className={styles.cardRow}><button className={styles.play} onClick={() => W.current?.use()}>{world.secrets?.[near.id] ? 'Look inside' : 'Open it'} <kbd>E</kbd></button></div></div></div>}
      {near?.kind === 'secretExit' && <div className={styles.card}><span className={styles.cardEmoji}><Token label="Exit" size={56} color={30} /></span><div className={styles.cardBody}><b>The way back out</b><div className={styles.cardRow}><button className={styles.play} onClick={() => W.current?.use()}>Go outside <kbd>E</kbd></button></div></div></div>}
      {near?.kind === 'gift' && <div className={styles.card}><span className={styles.cardEmoji}><Floaty e="gift" size={52} /></span><div className={styles.cardBody}><b>{loadWallet().earned[GIFT_KEY] ? 'Your opened present' : 'A present under the tree!'}</b><p>{loadWallet().earned[GIFT_KEY] ? 'You already opened it. Thanks for playing GameHub!' : 'The tag says: "To you, from the creators of GameHub."'}</p><div className={styles.cardRow}><button className={styles.play} onClick={() => W.current?.use()}>Open it <kbd>E</kbd></button></div></div></div>}
      {gift && <div className={styles.menuWrap} onClick={() => setGift(false)}><div className={styles.menu} onClick={e => e.stopPropagation()}>
        <h2>A gift from the creators!</h2>
        <p style={{ margin: '6px 0' }}><Coin size={40} /> <Coin size={40} /> <Coin size={40} /></p>
        <p><b>100,000 GameHub coins!</b></p>
        <p>Thank you for playing GameHub. Happy holidays from the creators!</p>
        <button className={styles.play} onClick={() => setGift(false)}>Thank you!</button>
      </div></div>}
      {found && <div className={styles.menuWrap} onClick={() => setFound(null)}><div className={styles.menu} onClick={e => e.stopPropagation()}>
        <h2>You found a secret!</h2>
        <p><b>{found.S.name}</b></p>
        <p>Inside the chest: <b>{found.S.treasure}</b> and {SECRET_COINS} coins!</p>
        <p>Secrets found: <b>{found.n} of {SECRET_IDS.length}</b>{found.n === SECRET_IDS.length ? ' · You found EVERY secret! +50 bonus coins!' : '. Every island has one…'}</p>
        <button className={styles.play} onClick={() => setFound(null)}>Awesome!</button>
      </div></div>}
      {!near && !flying && <div className={styles.help}><kbd>W</kbd><kbd>S</kbd> walk · <kbd>A</kbd><kbd>D</kbd> step · drag or <kbd>←</kbd><kbd>→</kbd> to look · tap the ground to walk there · walk up to a game and press <kbd>E</kbd> · secrets found {Object.keys(world.secrets || {}).length}/{SECRET_IDS.length}</div>}

      {search != null && <Finder q={search} setQ={setSearch} games={games} open={open} onPlay={(g) => { setSearch(null); play(g) }} onFly={(id) => { setSearch(null); W.current?.go(id) }} here={island} />}
      {menu && (
        <div className={styles.menuWrap} onClick={() => setMenu(false)}>
          <div className={styles.menu} onClick={e => e.stopPropagation()}>
            <h3>Where to?</h3>
            <div className={styles.isles}>
              {cards.map(i => {
                const ok = i.id === 'home' || i.id === 'secret' || open[i.id]
                return (
                  <button key={i.id} className={`${styles.isle} ${i.id === island ? styles.here2 : ''}`} disabled={!ok || i.id === island} style={{ '--c': i.accent }} onClick={() => { setMenu(false); W.current?.go(i.id) }}>
                    <span>{ok ? <IslandArt isl={i} size={40} /> : <Lock size={30} />}</span><b>{i.name}</b>
                    <small>{ok ? `${(byIsland[i.id] || []).length || (i.id === 'home' ? 'shop, arena, house' : 0)}${i.id === 'home' ? '' : ' games'}${world.visited[i.id] ? ' ·' : ''}` : `try ${i.need} different games (${tried} so far)`}</small>
                  </button>
                )
              })}
            </div>
            <button className={styles.small} onClick={() => setMenu(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── find a game: type to search, then play it or fly to its island ──
function Finder({ q, setQ, games, open, onPlay, onFly, here }) {
  const t = q.trim().toLowerCase()
  const list = (t ? games.filter(g => `${g.title} ${g.description}`.toLowerCase().includes(t)) : games).slice(0, 12)
  return (
    <div className={styles.menuWrap} onClick={() => setQ(null)}>
      <div className={styles.menu} onClick={e => e.stopPropagation()}>
        <h3>Find a game</h3>
        <input className={styles.find} autoFocus value={q} placeholder="Type a game's name…" onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ(null); if (e.key === 'Enter' && list[0]) onPlay(list[0]) }} />
        <div className={styles.found}>
          {list.map(g => { const isl = islandById(islandOf(g)), ok = isl.id === 'secret' || open[isl.id]; return (
            <div key={g.id} className={styles.foundRow}>
              <span><GameArt id={g.id} title={g.title} size={36} /></span><b>{g.title}</b><small>{isl.name}</small>
              <button className={styles.play} onClick={() => onPlay(g)}>▶ Play</button>
              {isl.id !== here && <button className={styles.small} disabled={!ok} onClick={() => onFly(isl.id)} title={ok ? `Fly to ${isl.name}` : 'That island is still locked'}>{ok ? 'Go there' : 'Locked'}</button>}
            </div>) })}
          {!list.length && <p>No games match that. Try another word?</p>}
        </div>
        <button className={styles.small} onClick={() => setQ(null)}>Close</button>
      </div>
    </div>
  )
}

// The postcards you've collected (shown in your house)
export function Postcards() {
  const w = loadWorld()
  return (
    <div className={styles.cards}>
      {ISLANDS.filter(i => !i.hidden || w.secret).map(i => {
        const got = w.visited[i.id]
        return (
          <div key={i.id} className={`${styles.postcard} ${got ? '' : styles.blank}`} style={{ '--c': '#' + i.sky.toString(16).padStart(6, '0'), '--g': '#' + i.ground.toString(16).padStart(6, '0') }}>
            <span>{got ? <IslandArt isl={i} size={48} /> : '?'}</span>
            <b>{got ? i.name : '???'}</b>
            <small>{got ? `Visited ${got}` : 'Not visited yet'}</small>
          </div>
        )
      })}
    </div>
  )
}
