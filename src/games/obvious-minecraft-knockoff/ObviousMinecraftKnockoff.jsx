// ── The Obvious Minecraft Knockoff ─────────────────────────────────────
// Everything here is original code and procedurally-generated voxel
// geometry (no sprites, no copied assets, no copyrighted names) — the
// "knockoff" is entirely the joke, worn openly. A main menu with a live
// panorama, lots of saved worlds (Survival or Creative, with seeds and
// world types), built-in mods, settings… and an endless chunked world.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './ObviousMinecraftKnockoff.module.css'
import Game, { SettingsForm } from './Game.jsx'
import { MODS, WORLD_TYPES, MODES } from './mods.js'
import { seedFromText } from './noise.js'
import { listWorlds, saveWorldMeta, deleteWorld, newWorldId, loadSettings, saveSettings, loadDefaultMods, saveDefaultMods, importLegacyWorld } from './persistence.js'

const SPLASHES = ['Now with endless land!', 'Mods included!', 'Totally original!', 'It knows it\'s a knockoff!', 'Chunks for days!', 'Watch out for shamblers!', 'Swim in the sea!', 'Try Candy World!', 'Has cactus!', 'Look up: sky islands!']
const NAMES = ['New World', 'Block Kingdom', 'Cube Land', 'Pixel Valley', 'Shambler Shores', 'Mount Chonk', 'Sandy Pants Desert', 'Leafy McLeafface']

function legacyMeta() {
  const L = importLegacyWorld()
  if (!L) return null
  // reuse the entry if we already made one (and haven't played it yet)
  const existing = listWorlds().find(w => w.legacyPending)
  const meta = existing || { id: newWorldId(), name: 'My Old World', seed: L.seed, mode: 'survival', type: 'normal', genMods: {}, mods: {}, created: Date.now(), played: Date.now(), legacyPending: true }
  if (!existing) saveWorldMeta(meta)
  return { ...meta, legacy: L }
}

export default function ObviousMinecraftKnockoff() {
  const [screen, setScreen] = useState('title') // title | worlds | create | mods | settings | play
  const [worlds, setWorlds] = useState(() => listWorlds())
  const [playing, setPlaying] = useState(null)
  const [settings, setSettingsState] = useState(loadSettings)
  const [defaultMods, setDefaultModsState] = useState(loadDefaultMods)
  const [legacy, setLegacy] = useState(() => legacyMeta())
  const [panoSeed] = useState(() => Math.floor(Math.random() * 1e6))
  const [splash] = useState(() => SPLASHES[Math.floor(Math.random() * SPLASHES.length)])
  const setSettings = (s) => { setSettingsState(s); saveSettings(s) }
  const setDefaultMods = (m) => { setDefaultModsState(m); saveDefaultMods(m) }
  const refresh = () => setWorlds(listWorlds())

  if (screen === 'play' && playing) return <Game key={playing.id} meta={playing} settings={settings} onSettings={setSettings} onQuit={() => { setPlaying(null); refresh(); setScreen('title') }} />

  const play = (meta) => { if (legacy && meta.id === legacy.id) { setPlaying(legacy); setLegacy(null) } else setPlaying(meta); setScreen('play') }
  return (
    <div className={styles.wrapper}>
      <Game key="pano" panorama meta={{ seed: panoSeed, type: 'normal', genMods: {}, mods: {} }} settings={{ ...settings, renderDistance: 4 }} />
      <div className={styles.menuShade} />
      <div className={styles.menu}>
        {screen === 'title' && <>
          <h1 className={styles.logo}>The Obvious<br /><span>Minecraft Knockoff</span><em className={styles.splash}>{splash}</em></h1>
          <button className={styles.menuBtnBig} onClick={() => setScreen('worlds')}>▶ Play</button>
          <div className={styles.menuRow}>
            <button className={styles.menuBtn} onClick={() => setScreen('mods')}>🧩 Mods</button>
            <button className={styles.menuBtn} onClick={() => setScreen('settings')}>⚙️ Settings</button>
          </div>
          <Link to="/" className={styles.menuLink}>← Back to GameHub</Link>
        </>}

        {screen === 'worlds' && <div className={styles.menuPanel}>
          <h1 className={styles.menuTitle}>Your Worlds</h1>
          <div className={styles.worldList}>
            {worlds.length === 0 && <p className={styles.dim}>No worlds yet. Make one!</p>}
            {worlds.map(w => (
              <div key={w.id} className={styles.worldCard}>
                <div className={styles.worldIcon}>{w.mode === 'creative' ? '🕊️' : '⛏️'}</div>
                <div className={styles.worldInfo}>
                  <b>{w.name}</b>
                  <small>{MODES[w.mode]?.name} · {WORLD_TYPES[w.type]?.name} · seed {w.seed}{Object.keys(w.genMods || {}).filter(k => w.genMods[k]).map(k => ` · ${MODS[k].emoji}`).join('')}</small>
                  <small>Last played {new Date(w.played || w.created).toLocaleString()}</small>
                </div>
                <button className={styles.menuBtnSmall} onClick={() => play(w)}>Play</button>
                <button className={styles.menuBtnDanger} onClick={() => { if (window.confirm(`Delete "${w.name}" forever?`)) { deleteWorld(w.id); refresh() } }}>🗑</button>
              </div>
            ))}
          </div>
          <div className={styles.menuRow}>
            <button className={styles.menuBtn} onClick={() => setScreen('create')}>＋ Create New World</button>
            <button className={styles.menuBtn} onClick={() => setScreen('title')}>← Back</button>
          </div>
        </div>}

        {screen === 'create' && <CreateWorld defaultMods={defaultMods} onCancel={() => setScreen('worlds')} onCreate={(meta) => { saveWorldMeta(meta); refresh(); play(meta) }} />}

        {screen === 'mods' && <div className={styles.menuPanel}>
          <h1 className={styles.menuTitle}>🧩 Mod Library</h1>
          <p className={styles.dim}>Pick which mods are switched on when you make a new world. You can change the live ones any time from the pause menu, too.</p>
          <div className={styles.modGrid}>{Object.entries(MODS).map(([id, m]) => (
            <button key={id} className={`${styles.modCard} ${defaultMods[id] ? styles.modOn : ''}`} onClick={() => setDefaultMods({ ...defaultMods, [id]: !defaultMods[id] })}><span className={styles.modEmoji}>{m.emoji}</span><b>{m.name}</b><small>{m.desc}</small><i>{defaultMods[id] ? 'ON' : 'OFF'}{m.live ? '' : ' · world gen'}</i></button>
          ))}</div>
          <button className={styles.menuBtn} onClick={() => setScreen('title')}>← Back</button>
        </div>}

        {screen === 'settings' && <div className={styles.menuPanel}>
          <h1 className={styles.menuTitle}>⚙️ Settings</h1>
          <SettingsForm settings={settings} onChange={setSettings} />
          <button className={styles.menuBtn} onClick={() => setScreen('title')}>← Back</button>
        </div>}
      </div>
    </div>
  )
}

function CreateWorld({ defaultMods, onCreate, onCancel }) {
  const [name, setName] = useState(NAMES[Math.floor(Math.random() * NAMES.length)])
  const [seed, setSeed] = useState('')
  const [mode, setMode] = useState('survival')
  const [type, setType] = useState('normal')
  const [mods, setMods] = useState(() => ({ ...defaultMods }))
  const create = () => {
    const live = {}, gen = {}
    for (const [k, v] of Object.entries(mods)) if (v && MODS[k]) (MODS[k].live ? live : gen)[k] = true
    const s = seed.trim() ? seedFromText(seed) : Math.floor(Math.random() * 1e9)
    onCreate({ id: newWorldId(), name: name.trim() || 'New World', seed: s, mode, type, genMods: gen, mods: live, created: Date.now(), played: Date.now() })
  }
  return (
    <div className={styles.menuPanel}>
      <h1 className={styles.menuTitle}>Create New World</h1>
      <label className={styles.field}>World name<input value={name} maxLength={32} onChange={e => setName(e.target.value)} /></label>
      <label className={styles.field}>Seed <small>(leave empty for a random world — the same seed always makes the same world)</small><input value={seed} placeholder="random" maxLength={32} onChange={e => setSeed(e.target.value)} /></label>
      <div className={styles.field}>Game mode<div className={styles.choiceRow}>{Object.entries(MODES).map(([k, m]) => <button key={k} className={`${styles.choice} ${mode === k ? styles.choiceOn : ''}`} onClick={() => setMode(k)}><b>{m.name}</b><small>{m.desc}</small></button>)}</div></div>
      <div className={styles.field}>World type<div className={styles.choiceRow}>{Object.entries(WORLD_TYPES).map(([k, t]) => <button key={k} className={`${styles.choice} ${type === k ? styles.choiceOn : ''}`} onClick={() => setType(k)}><b>{t.name}</b><small>{t.desc}</small></button>)}</div></div>
      <div className={styles.field}>Mods<div className={styles.modChips}>{Object.entries(MODS).map(([k, m]) => <button key={k} title={m.desc} className={`${styles.chip} ${mods[k] ? styles.chipOn : ''}`} onClick={() => setMods({ ...mods, [k]: !mods[k] })}>{m.emoji} {m.name}</button>)}</div></div>
      <div className={styles.menuRow}><button className={styles.menuBtnBig} onClick={create}>Create World</button><button className={styles.menuBtn} onClick={onCancel}>Cancel</button></div>
    </div>
  )
}
