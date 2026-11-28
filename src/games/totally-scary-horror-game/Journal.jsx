import { useEffect, useMemo, useState } from 'react'
import styles from './TotallyScaryHorrorGame.module.css'
import { MONSTER_DEFS, MONSTER_ORDER, JOURNAL } from './constants.js'
import { loadProgress } from './progress.js'

// ── The monster journal ────────────────────────────────────────────────
// A book with one monster per page, in floor order. Flip with the arrows
// (or ← / → keys), or jump with the icon strip along the top. A faced
// monster's page shows its photo-album picture, where it lives, how to get
// past it and your record against it; its full backstory unlocks once it
// has actually caught you (that's the whole point of getting caught in
// this game). Monsters you haven't faced yet are a mystery page.

const FLOOR_ORDER = [1, 2, 3, 4, 5, -1, 'secret']
const PAGES = FLOOR_ORDER.flatMap(f => MONSTER_ORDER.filter(id => JOURNAL[id].floor === f))

const FLOOR_NAME = {
  1: 'Floor 1 — the hotel',
  2: 'Floor 2 — the basement & mines',
  3: 'Floor 3 — the attic',
  4: 'Floor 4 — the garden',
  5: 'Floor 5 — the pool (expansion pack)',
  [-1]: 'Floor -A0001 — the dark',
  secret: '🤫 Secret — hidden somewhere',
}

export default function Journal({ journal, onClose }) {
  const entries = journal?.entries ?? {}
  const photos = useMemo(() => loadProgress().photos, [])
  const facedCount = MONSTER_ORDER.filter(id => entries[id]?.faced).length
  const [page, setPage] = useState(() => Math.max(0, PAGES.findIndex(id => entries[id]?.faced)))

  const flip = (d) => setPage(p => (p + d + PAGES.length) % PAGES.length)
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'ArrowRight') { e.preventDefault(); flip(1) }
      if (e.code === 'ArrowLeft') { e.preventDefault(); flip(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const id = PAGES[page]
  const def = MONSTER_DEFS[id]
  const info = JOURNAL[id]
  const e = entries[id]
  const faced = !!e?.faced
  const secret = info.floor === 'secret'
  const photo = faced ? photos[id] : null
  const storyOpen = faced && (secret || e.caught > 0)

  return (
    <div className={`${styles.shopWrap} ${styles.journalWrap}`} onClick={onClose}>
      <div className={`${styles.shopBox} ${styles.journalBox} ${styles.journalWide}`} onClick={ev => ev.stopPropagation()}>
        <div className={styles.shopHead}>
          <span className={styles.shopTitle}>📖 Monster Journal</span>
          <span className={styles.shopCoins}>{facedCount} / {MONSTER_ORDER.length} faced</span>
        </div>

        <div className={styles.journalTabs}>
          {PAGES.map((pid, i) => {
            const f = !!entries[pid]?.faced
            return (
              <button key={pid} className={`${styles.journalTab} ${i === page ? styles.journalTabOn : ''} ${f ? '' : styles.journalTabUnknown}`}
                onClick={() => setPage(i)} title={f ? MONSTER_DEFS[pid].name : '???'}>
                {f ? MONSTER_DEFS[pid].icon : JOURNAL[pid].floor === 'secret' ? '🔒' : '❔'}
              </button>
            )
          })}
        </div>

        <div className={styles.journalBook}>
          <button className={styles.journalArrow} onClick={() => flip(-1)} aria-label="Previous page">‹</button>

          <div className={styles.journalSheet}>
            <div className={styles.journalFloor}>{FLOOR_NAME[info.floor]}</div>

            <div className={styles.journalSpread}>
            <div className={styles.journalPhoto}>
              {photo
                ? <img src={photo} alt={def.name} className={styles.journalPhotoImg} />
                : <div className={styles.journalPhotoBlank}>
                    <span>{faced ? def.icon : secret ? '🔒' : '❔'}</span>
                    <small>{faced ? 'No photo yet — let them sit down and talk to you to snap one.' : 'Not met yet'}</small>
                  </div>}
            </div>
            <div className={styles.journalInfo}>

            {faced ? (
              <>
                <div>
                  <div className={styles.journalName}>{def.icon} {def.name}</div>
                  <div className={styles.dialogueTitle}>{def.title}</div>
                </div>

                <div className={styles.journalSection}>
                  <b>🛡️ How to get past them</b>
                  <div className={styles.journalTip}>{info.tip}</div>
                </div>

                {!secret && (
                  <div className={styles.journalSection}>
                    <b>📊 Your record</b>
                    <div className={styles.journalStat}>
                      😵 Caught you {e.caught || 0} time{e.caught === 1 ? '' : 's'} · 🏃 You got past them {e.dodged || 0} time{e.dodged === 1 ? '' : 's'}
                    </div>
                  </div>
                )}

                <div className={styles.journalSection}>
                  <b>📜 Their story</b>
                  {storyOpen ? (
                    <div className={styles.journalStory}>
                      {def.lines.map((l, i) => <p key={i}>“{l}”</p>)}
                      {def.repeatLine && <p className={styles.journalAgain}>Next time you meet: “{def.repeatLine}”</p>}
                    </div>
                  ) : (
                    <div className={styles.journalStory}><i>🔒 Get caught by {def.name} to hear their side of the story.</i></div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className={styles.journalName}>???</div>
                <div className={styles.journalStory}>
                  <i>{info.hint || "You haven't run into this one yet. Keep exploring — face it to fill in this page."}</i>
                </div>
              </>
            )}
            </div>
            </div>
          </div>

          <button className={styles.journalArrow} onClick={() => flip(1)} aria-label="Next page">›</button>
        </div>

        <div className={styles.journalPageNum}>Page {page + 1} of {PAGES.length} · ← → to flip</div>
        <button className={styles.dialogueBtn} onClick={onClose}>Close journal (J)</button>
      </div>
    </div>
  )
}
