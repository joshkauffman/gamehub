// ── Witch of the Boiling Isles (an Owl House fan game) ──
// Make your own witch, pick your coven and carve a palisman, then explore
// the Boiling Isles in 3D: draw glyphs to fight monsters, take classes at
// Hexside, find hidden glyphs and human treasures, and spend your snails
// at the Bonesborough market.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './OwlHouse.module.css'
import Icon from '../../shared/Icon.jsx'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { COVENS, covenById, glyphById, GLYPHS, MIXES as ALL_MIXES, INGREDIENTS, ingById, POTIONS, potById, brew, SKILLS, skillPoints, OUTFITS, HATS, MASKS, AURAS, SIGN_SHAPES, SIGN_COLORS, DEMON_SHAPES, DEMON_COLORS, DUELISTS, PAL_POWERS, PAL_BODIES, PAL_OPTIONS, PAL_SIZES, PAL_EYES, blankDesign, toRecipe, activePal, palLevel, WOODS, SKIN, HAIR, HAIRSTYLES, EYES, SHOP, FURNITURE, ROOM_SLOTS, MIXES, QUESTS, loadSave, saveGame, level } from './data.js'
import { makeWitch, buildPal, drawSign } from './models.js'
import { createWorld, PLACES, TRAVEL } from './world.js'

const SOUND = { cast: 'click', spell: 'secret', defeat: 'win', hurt: 'boom', coin: 'tick', treasure: 'heart' }

export default function OwlHouse() {
  const [save, setSave] = useState(loadSave)
  const [screen, setScreen] = useState('title')
  const S = save
  const commit = () => { saveGame(S); setSave({ ...S }) }
  return (
    <div className={styles.page}>
      {screen === 'title' && <Title hasWitch={!!S.witch} onNew={() => setScreen('make')} onGo={() => setScreen('play')} />}
      {screen === 'make' && <WitchMaker initial={S.witch} initialPal={S.witch ? activePal(S) : null} onBack={() => setScreen('title')} onDone={(w, pal) => {
        // your palisman is saved with the others; the witch remembers which one is with her
        const id = pal.id || 'p' + Date.now().toString(36)
        const mine = { ...pal, id }
        S.pals = [mine, ...S.pals.filter(p => p.id !== id)]
        S.witch = { ...w, pal: id }
        commit(); setScreen('play')
      }} />}
      {screen === 'play' && S.witch && <Play S={S} commit={commit} onMenu={() => setScreen('title')} />}
    </div>
  )
}

function Title({ hasWitch, onNew, onGo }) {
  return (
    <div className={styles.title}>
      <div className={styles.titleInner}>
        <small>A fan game of The Owl House</small>
        <h1>Witch of the<br />Boiling Isles</h1>
        <p>Make your own witch, join a coven, carve a palisman and explore the Boiling Isles. Draw glyphs to fight monsters, take classes at Hexside, and spend your snails in Bonesborough.</p>
        <div className={styles.row}>
          {hasWitch && <button className={styles.big} onClick={() => { unlockAudio(); sfx('click'); onGo() }}>Continue</button>}
          <button className={hasWitch ? styles.ghost : styles.big} onClick={() => { sfx('click'); onNew() }}>{hasWitch ? 'Change my witch' : 'Make your witch'}</button>
        </div>
        <Link to="/" className={styles.back}>← Back to GameHub</Link>
      </div>
    </div>
  )
}

// ── Make Your Own Witch ──
function WitchMaker({ initial, initialPal, onDone, onBack }) {
  const [w, setW] = useState(() => initial || { name: '', coven: 'abom', look: { skin: SKIN[1], hair: HAIR[1], style: 'short', eyes: EYES[0] } })
  const [pal, setPal] = useState(() => (initialPal?.d ? initialPal : { ...(initialPal || {}), name: initialPal?.name || '', d: blankDesign('bird'), wood: initialPal?.wood || 'oak', eye: initialPal?.eye || '#ffd23a', legacy: undefined }))
  const set = (k, v) => setW(o => ({ ...o, [k]: v }))
  const setLook = (k, v) => setW(o => ({ ...o, look: { ...o.look, [k]: v } }))
  const C = covenById(w.coven)
  return (
    <div className={styles.maker}>
      <div className={styles.makerLeft}>
        <h2>Make your witch</h2>
        <Preview w={w} pal={pal} />
        <label className={styles.field}><span>Name</span><input value={w.name} maxLength={16} placeholder="Your witch name" onChange={e => set('name', e.target.value)} /></label>
        <div className={styles.row}>
          <button className={styles.ghost} onClick={onBack}>Back</button>
          <button className={styles.big} disabled={!w.name.trim()} onClick={() => { sfx('win'); onDone({ ...w, name: w.name.trim() }, { ...pal, name: pal.name.trim() || 'My palisman' }) }}>Go to the Boiling Isles!</button>
        </div>
      </div>
      <div className={styles.makerRight}>
        <h3>Skin</h3><Swatches list={SKIN} value={w.look.skin} onPick={v => setLook('skin', v)} />
        <h3>Hair</h3><Swatches list={HAIR} value={w.look.hair} onPick={v => setLook('hair', v)} />
        <div className={styles.chips}>{HAIRSTYLES.map(h => <button key={h.id} className={w.look.style === h.id ? styles.chipOn : styles.chip} onClick={() => setLook('style', h.id)}>{h.name}</button>)}</div>
        <h3>Eyes</h3><Swatches list={EYES} value={w.look.eyes} onPick={v => setLook('eyes', v)} />
        <h3>Your coven: {C.name}</h3>
        <div className={styles.covens}>
          {COVENS.map(c => <button key={c.id} className={`${styles.coven} ${w.coven === c.id ? styles.covenOn : ''}`} style={{ '--c': c.color }} onClick={() => set('coven', c.id)}><b>{c.name}</b><small>{c.spell}</small></button>)}
        </div>
        <p className={styles.small}>{C.spell}: {C.desc}</p>
        <h3>Carve your palisman</h3>
        <PalDesigner pal={pal} setPal={setPal} />
      </div>
    </div>
  )
}
function Swatches({ list, value, onPick }) {
  return <div className={styles.swatches}>{list.map(c => <button key={c} className={`${styles.swatch} ${value === c ? styles.swatchOn : ''}`} style={{ background: c }} onClick={() => onPick(c)} aria-label={c} />)}</div>
}
// a little 3D view of your witch and palisman, turning slowly
function Preview({ w, pal, extra }) {
  const ref = useRef(null), live = useRef(null)
  useEffect(() => {
    // a fresh canvas every time (a canvas can't be reused after its WebGL context is let go)
    const cv = document.createElement('canvas'); cv.className = styles.preview; ref.current.appendChild(cv)
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); r.setSize(260, 300, false); r.outputColorSpace = THREE.SRGBColorSpace
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 260 / 300, 0.1, 50); cam.position.set(0, 1.15, 3.3); cam.lookAt(0, 0.95, 0)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4a6a, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(2, 4, 3); scene.add(d)
    const holder = new THREE.Group(); scene.add(holder)
    live.current = { holder }
    let raf, t = 0
    const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; holder.rotation.y = Math.sin(t * 0.6) * 0.6; holder.children.forEach(c => c.userData.animate?.(t, 0)); r.render(scene, cam) }
    loop()
    return () => { cancelAnimationFrame(raf); r.dispose(); r.forceContextLoss(); cv.remove() }
  }, [])
  useEffect(() => {
    const L = live.current; if (!L) return
    L.holder.clear()
    const m = makeWitch({ ...w.look, outfit: covenById(w.coven).color, ...(extra || {}) }); L.holder.add(m)
    const p = buildPal(pal); p.position.set(0.5, 1.45, 0.2); p.scale.multiplyScalar(1.6); L.holder.add(p)
  }, [w, pal, JSON.stringify(extra || {})])
  return <div ref={ref} className={styles.previewBox} />
}

// ── Playing ──
function Play({ S, commit, onMenu }) {
  const cvRef = useRef(null), world = useRef(null), mapRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [modal, setModal] = useState(null) // { kind: 'talk'|'shop'|'pad'|'class'|'help', ... }
  const [toast, setToast] = useState(null)
  const [flash, setFlash] = useState(0)
  const modalRef = useRef(null); modalRef.current = modal
  const say = (t) => { setToast({ t, id: Math.random() }); clearTimeout(say.timer); say.timer = setTimeout(() => setToast(null), 3600) }
  const W = S.witch, C = covenById(W.coven)
  // quests: the first one you haven't finished
  const checkQuests = () => {
    let got = false
    while (S.quest < QUESTS.length && QUESTS[S.quest].done(S)) { S.snails += 15; S.xp += 25; say(`Quest done: ${QUESTS[S.quest].text.split(':')[0]}! +15 snails`); S.quest++; got = true }
    if (got) { sfx('win'); earn('owl-house:quest:' + S.quest, 3) }
  }
  useEffect(() => {
    const cv = document.createElement('canvas'); cv.className = styles.canvas; cvRef.current.appendChild(cv)
    const w = createWorld(cv, {
      save: S,
      paused: () => !!modalRef.current,
      onHud: (h) => { setHud(h); drawMap(mapRef.current, h) },
      onTalk: (n) => { w.unlockPointer(); setModal({ kind: 'talk', n }) },
      onLearn: (id) => { w.unlockPointer(); setModal({ kind: 'pad', glyph: id, learn: true }) },
      onDraw: (id) => { w.unlockPointer(); setModal({ kind: 'pad', glyph: id }) },
      onMap: () => { w.unlockPointer(); setModal({ kind: 'map' }) },
      onPortal: () => { w.unlockPointer(); setModal({ kind: 'map', portal: true }) },
      onPals: () => { w.unlockPointer(); setModal({ kind: 'pals' }) },
      onRoom: () => { w.unlockPointer(); setModal({ kind: 'room' }) },
      onBook: () => { w.unlockPointer(); setModal({ kind: 'book' }) },
      onSkills: () => { w.unlockPointer(); setModal({ kind: 'skills' }) },
      onWardrobe: () => { w.unlockPointer(); setModal({ kind: 'wardrobe' }) },
      onBrew: () => { w.unlockPointer(); setModal({ kind: 'brew' }) },
      onMix: (key) => { if (!S.mixesSeen.includes(key)) { S.mixesSeen.push(key); say(`New mix in your spell book: ${ALL_MIXES[key].name}!`); commit() } },
      onQuickPotion: () => { const id = Object.keys(S.potions).find(k => S.potions[k] > 0); if (id) drinkIt(id); else say('You have no potions. Brew some in a cauldron (Owl House or the Bazaar)!') },
      onFlash: () => { setFlash(Math.random()) },
      goal: () => QUESTS[S.quest]?.goal,
      toast: say,
      sound: (k) => sfx(SOUND[k] || 'click'),
      changed: () => { checkQuests(); commit() },
      onWin: () => earn('owl-house:boss', 40),
    })
    world.current = w
    checkQuests(); commit()
    window.__owl = w.debug
    const iv = setInterval(() => saveGame(S), 5000)
    const help = setTimeout(() => say('Click the screen to look around with the mouse. WASD to walk. Talk to King (E), he has a quest for you!'), 600)
    return () => { clearInterval(iv); clearTimeout(help); saveGame(S); w.destroy(); cv.remove() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e) => { if (e.code === 'Escape' && modalRef.current) setModal(null) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  const close = () => setModal(null)
  const drinkIt = (id) => { if (!(S.potions[id] > 0)) return; S.potions[id]--; world.current.drink(id); commit() }
  const q = QUESTS[S.quest]
  return (
    <div className={`${styles.play} ${hud?.hurt ? styles.hurt : ''}`}>
      <div ref={cvRef} className={styles.canvasBox} />
      {hud && (
        <>
          <div className={styles.topLeft}>
            <div className={styles.who}><b>{W.name}</b> · {C.name} coven · level {level(S.xp)}</div>
            <div className={styles.hp}><span style={{ width: `${(hud.hp / hud.max) * 100}%` }} /><em>{hud.hp} / {hud.max}</em></div>
            <div className={styles.snails}><Icon e="snail" /> {S.snails} snails · <Icon e="box" /> {S.treasures || 0}/12 treasures</div>
            <div className={styles.place}>{hud.place}</div>
            <div className={styles.clock}><Icon e={hud.night ? 'moon' : 'sun'} /> {clockOf(hud.time)}{hud.night ? ' · night (ghosts are out!)' : ''}</div>
          </div>
          <canvas ref={mapRef} width={150} height={150} className={styles.map} />
          {q && <div className={styles.quest}><small>Quest from {q.from}</small>{q.text}</div>}
          <div className={styles.glyphBar}>
            {S.glyphs.map((id, k) => { const g = glyphById(id), c = hud.cd[id] || 0; return (
              <button key={id} className={`${styles.glyph} ${hud.sel === id ? styles.glyphOn : ''}`} style={{ '--c': g.color }} onClick={() => world.current.select(id)} title={g.desc}>
                <GlyphMini g={g} /><span className={styles.key}>{k + 1}</span>{c > 0 && <span className={styles.cool} style={{ height: `${Math.min(100, c * 60)}%` }} />}
              </button>) })}
            {hud.mix && <div className={`${styles.glyph} ${styles.covenBtn}`} style={{ '--c': hud.mix.color }} title={hud.mix.desc}><b>X</b><small>{hud.mix.name}</small>{hud.mixCd > 0 && <span className={styles.cool} style={{ height: `${(hud.mixCd / 6) * 100}%` }} />}</div>}
            {W.coven === 'oracle' && <div className={`${styles.glyph} ${styles.covenBtn}`} style={{ '--c': '#c88aff' }} title="Right click: a beam from your crystal ball"><b>Right click</b><small>Crystal Beam</small>{hud.cd.crystal > 0 && <span className={styles.cool} style={{ height: `${(hud.cd.crystal / 1.2) * 100}%` }} />}</div>}
            <div className={`${styles.glyph} ${styles.covenBtn}`} style={{ '--c': C.color }} title={C.desc}>
              <b>R</b><small>{C.spell}</small>{hud.covenCd > 0 && <span className={styles.cool} style={{ height: `${(hud.covenCd / 9) * 100}%` }} />}
            </div>
          </div>
          {!S.glyphs.length && <div className={styles.tip}>No glyphs yet! The Light Glyph scroll is glowing next to the Owl House.</div>}
          {hud.prompt && <div className={styles.prompt}>{hud.prompt}</div>}
          <div className={styles.potionBar}>
            {POTIONS.filter(p => S.potions[p.id] > 0).map(p => <button key={p.id} className={styles.potion} style={{ '--c': p.color }} onClick={() => drinkIt(p.id)} title={`${p.name}: ${p.desc}`}><Icon e="potion" size="1.4em" /><b>{S.potions[p.id]}</b></button>)}
          </div>
          <div className={styles.fxList}>
            {Object.entries({ speed: 'Zoomy', giant: 'Giant', invis: 'Invisible', power: 'Power', jump: 'Bouncy', shadow: 'Shadow', beast: 'BEAST', shield: 'Shell shield' }).filter(([k]) => hud.fx?.[k] > 0).map(([k, n]) => <span key={k} className={styles.fx}>{n} {Math.ceil(hud.fx[k])}s</span>)}
            {hud.fx?.beastCd > 0 && <span className={styles.fx}>Beast form ready in {Math.ceil(hud.fx.beastCd)}s</span>}
            {hud.ride && <span className={styles.fx}>Riding your palisman</span>}
          </div>
          {hud.duel && <div className={styles.boss}><b>DUEL: {hud.duel.name}</b><div className={styles.bossBar}><span style={{ width: `${hud.duel.hp * 100}%`, background: 'linear-gradient(#ff8ae8, #b83aa8)' }} /></div></div>}
          {hud.race && <div className={styles.boss}><b>RACE: ring {hud.race.next + 1} of {hud.race.total} · {hud.race.t.toFixed(1)}s{S.raceBest ? ` · best ${S.raceBest}s` : ''}</b></div>}
          {hud.boss && <div className={styles.boss}><b>{hud.boss.name}</b><div className={styles.bossBar}><span style={{ width: `${hud.boss.hp * 100}%` }} /></div></div>}
          {hud.dead && <div className={styles.faint}>You fainted...</div>}
          <div className={styles.help}>WASD walk · Space jump · click cast · 1-0 or wheel pick glyph · Q draw BIG · X mix · R {C.spell} · F fly · V ride · T beast · Z potion · B spell book · K skills · O wardrobe · M map · P palismen · E use</div>
          <div className={styles.topRight}>
            <button className={styles.ghost} onClick={() => { world.current.unlockPointer(); setModal({ kind: 'map' }) }}>Map</button>
            <button className={styles.ghost} onClick={() => { world.current.unlockPointer(); setModal({ kind: 'pals' }) }}>Palismen</button>
            <button className={styles.ghost} onClick={() => { world.current.unlockPointer(); setModal({ kind: 'book' }) }}>Spell book</button>
            <button className={skillPoints(S) > 0 ? styles.big : styles.ghost} onClick={() => { world.current.unlockPointer(); setModal({ kind: 'skills' }) }}>Skills{skillPoints(S) > 0 ? ` (${skillPoints(S)})` : ''}</button>
            <button className={styles.ghost} onClick={() => { world.current.unlockPointer(); setModal({ kind: 'wardrobe' }) }}>Wardrobe</button>
            <button className={styles.ghost} onClick={() => { world.current.unlockPointer(); setModal({ kind: 'help' }) }}>Help</button>
            <button className={styles.ghost} onClick={onMenu}>Menu</button>
          </div>
        </>
      )}
      {toast && <div key={toast.id} className={styles.toast}>{toast.t}</div>}
      {flash ? <div key={flash} className={styles.flash} /> : null}
      {modal?.kind === 'talk' && <Talk n={modal.n} S={S} onClose={close} onDuel={(id) => { close(); world.current.startDuel(id) }} onRace={() => { close(); world.current.startRace() }} onFurn={() => setModal({ kind: 'furn' })} onGrudgby={() => setModal({ kind: 'grudgby' })} onShop={() => setModal({ kind: 'shop' })} onClass={(cl) => setModal({ kind: 'class', cl })} onKing={() => { world.current.kingFollows(); close(); say('King is following you now!') }} />}
      {modal?.kind === 'shop' && <Shop S={S} onClose={close} onBuy={(it) => {
        if (S.snails < it.price) return
        S.snails -= it.price; S.bought = (S.bought || 0) + 1; sfx('win')
        if (it.kind === 'use') world.current.heal(it.heal)
        else if (it.kind === 'ing') { const id = it.id.slice(4); S.ingredients[id] = (S.ingredients[id] || 0) + 1 }
        else if (!S.owned.includes(it.id)) S.owned.push(it.id)
        if (it.kind === 'wear' && !S.wear.includes(it.id)) { S.wear.push(it.id); world.current.redress() }
        checkQuests(); commit()
      }} onWear={(id) => { S.wear = S.wear.includes(id) ? S.wear.filter(x => x !== id) : [...S.wear, id]; world.current.redress(); commit() }} />}
      {modal?.kind === 'pad' && <GlyphPad g={glyphById(modal.glyph)} learn={modal.learn} onClose={close} onDone={() => {
        const id = modal.glyph
        if (modal.learn) { if (!S.glyphs.includes(id)) S.glyphs.push(id); world.current.learned(id); sfx('secret'); say(`You learned the ${glyphById(id).name}! Press ${S.glyphs.indexOf(id) + 1} to use it.`); checkQuests(); commit() }
        else world.current.powerCast(id)
        close()
      }} />}
      {modal?.kind === 'class' && <ClassGame cl={modal.cl} coven={W.coven} onClose={close} onDone={(score) => {
        const bonus = modal.cl.covens.includes(W.coven) ? 2 : 1
        const got = Math.round((5 + score * 3) * bonus)
        S.snails += got; S.classes = (S.classes || 0) + 1; S.xp += 15 * bonus
        say(`${modal.cl.name} done! +${got} snails${bonus > 1 ? ' (your coven class: double!)' : ''}`); sfx('win'); checkQuests(); commit(); close()
      }} />}
      {modal?.kind === 'help' && <Help onClose={close} C={C} />}
      {modal?.kind === 'map' && <TravelMap hud={hud} portal={modal.portal} onClose={close} onGo={(id) => { world.current.travel(id); close() }} />}
      {modal?.kind === 'pals' && <PalBook S={S} onClose={close} onPick={(id) => { W.pal = id; world.current.setPal(id); commit(); say(`${activePal(S).name} is with you now!`) }} onRename={(id, name) => { const p = S.pals.find(q => q.id === id); if (p) { p.name = name; commit() } }} onCarve={(p) => { S.owned = S.owned.filter(x => x !== 'carve'); S.pals.push(p); W.pal = p.id; world.current.setPal(p.id); commit(); say(`You carved ${p.name}!`); close() }} />}
      {modal?.kind === 'book' && <SpellBook S={S} onClose={close} onFound={(id) => { if (!S.glyphs.includes(id)) S.glyphs.push(id); world.current.learned(id); sfx('secret'); say(`You discovered the ${glyphById(id).name}! Press ${S.glyphs.indexOf(id) + 1 > 9 ? 0 : S.glyphs.indexOf(id) + 1} to use it.`); commit() }} />}
      {modal?.kind === 'brew' && <Brew S={S} onClose={close} onBrew={(three) => { const P2 = brew(three); for (const i of three) S.ingredients[i]--; S.potions[P2.id] = (S.potions[P2.id] || 0) + 1; if (!S.brewed.includes(P2.id)) S.brewed.push(P2.id); sfx('secret'); say(`You brewed a ${P2.name}!`); commit(); return P2 }} />}
      {modal?.kind === 'skills' && <Skills S={S} onClose={close} onLearn={(id) => { S.skills.push(id); sfx('win'); commit() }} />}
      {modal?.kind === 'wardrobe' && <Wardrobe S={S} W={W} onClose={close} onChange={() => { world.current.redress(); commit() }} />}
      {modal?.kind === 'room' && <RoomMaker S={S} onClose={close} onSet={(slot, id) => { S.room[slot] = id; world.current.refreshRoom(); commit() }} />}
      {modal?.kind === 'furn' && <FurnShop S={S} onClose={close} onBuy={(f) => { if (S.snails < f.price) return; S.snails -= f.price; S.bought = (S.bought || 0) + 1; S.furniture.push(f.id); sfx('win'); checkQuests(); commit() }} />}
      {modal?.kind === 'grudgby' && <Grudgby onClose={close} onDone={(won, score) => { if (won) { S.grudgby = (S.grudgby || 0) + 1; S.snails += 25; S.xp += 30; say(`You WON at Grudgby ${score}! +25 snails`); sfx('win') } else say(`You lost ${score}. Try again!`); checkQuests(); commit(); close() }} />}
    </div>
  )
}

// the minimap: the island, the places, monsters (red) and glyph scrolls (gold)
function drawMap(cv, h) {
  if (!cv) return
  const g = cv.getContext('2d'), s = 150 / 560, o = 75
  g.clearRect(0, 0, 150, 150)
  g.fillStyle = 'rgba(216,90,106,0.85)'; g.beginPath(); g.arc(o, o, 74, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#7a9a4a'; g.beginPath(); for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2, r = (232 + Math.sin(a * 3) * 18 + Math.sin(a * 5 + 1) * 10) * s; g.lineTo(o + Math.cos(a) * r, o + Math.sin(a) * r) } g.fill()
  g.fillStyle = '#4a6a3a'; g.beginPath(); g.arc(o + PLACES.forest.x * s, o + PLACES.forest.z * s, 70 * s, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#a89aa0'; g.beginPath(); g.arc(o + 150 * s, o + 150 * s, 30 * s, 0, Math.PI * 2); g.fill()
  for (const [id, col] of [['owl', '#ffd23a'], ['town', '#e8d0b0'], ['hexside', '#8a5cff']]) { const p = PLACES[id]; g.fillStyle = col; g.fillRect(o + p.x * s - 3, o + p.z * s - 3, 6, 6) }
  g.fillStyle = '#f0e8d8'; g.fillRect(o - 160 * s, o - 132 * s, 270 * s, 4)
  g.fillStyle = '#ffe066'; for (const [x, z] of h.mapGlyphs) { g.beginPath(); g.arc(o + x * s, o + z * s, 2.5, 0, Math.PI * 2); g.fill() }
  for (const [x, z, b] of h.mapMobs) { g.fillStyle = b ? '#ff3a3a' : 'rgba(255,60,60,0.75)'; g.beginPath(); g.arc(o + x * s, o + z * s, b ? 4 : 1.6, 0, Math.PI * 2); g.fill() }
  const [mx, mz, my] = h.mapMe
  g.save(); g.translate(o + mx * s, o + mz * s); g.rotate(-my); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 6); g.lineTo(4, -4); g.lineTo(-4, -4); g.fill(); g.restore()
}

// a glyph drawn small (for the glyph bar)
function GlyphMini({ g }) {
  const d = g.pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x * 30 + 3} ${y * 30 + 3}`).join('')
  return <svg viewBox="0 0 36 36" width="34" height="34"><circle cx="18" cy="18" r="16" fill="none" stroke={g.color} strokeWidth="2" opacity="0.6" /><path d={d} fill="none" stroke={g.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

// ── Draw a glyph: drag through the dots in order ──
function GlyphPad({ g, learn, onDone, onClose }) {
  const ref = useRef(null)
  const st = useRef({ next: 0, trail: [], down: false, done: false })
  const N = 320, pts = g.pts.map(([x, y]) => [30 + x * (N - 60), 30 + y * (N - 60)])
  const draw = () => {
    const c = ref.current; if (!c) return
    const x = c.getContext('2d'), s = st.current
    x.clearRect(0, 0, N, N)
    x.fillStyle = '#f4e8c8'; x.beginPath(); x.arc(N / 2, N / 2, N / 2 - 6, 0, Math.PI * 2); x.fill()
    x.strokeStyle = 'rgba(90,60,40,0.25)'; x.lineWidth = 3; x.setLineDash([8, 8]); x.beginPath(); pts.forEach(([px, py], k) => (k ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); x.setLineDash([])
    x.strokeStyle = g.color; x.lineWidth = 8; x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = g.color; x.shadowBlur = 12
    x.beginPath(); s.trail.forEach(([px, py], k) => (k ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); x.shadowBlur = 0
    pts.forEach(([px, py], k) => {
      if (k === pts.length - 1 && px === pts[0][0] && py === pts[0][1] && s.next < pts.length - 1) return
      x.fillStyle = k < s.next ? g.color : k === s.next ? '#ffffff' : 'rgba(90,60,40,0.5)'
      x.beginPath(); x.arc(px, py, k === s.next ? 15 : 10, 0, Math.PI * 2); x.fill()
      if (k === s.next) { x.strokeStyle = g.color; x.lineWidth = 3; x.stroke(); x.fillStyle = '#5a3a2a'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(k + 1), px, py) }
    })
  }
  useEffect(draw)
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) * N / r.width, (e.clientY - r.top) * N / r.height] }
  const move = (e) => {
    const s = st.current; if (!s.down || s.done) return
    const p = pos(e); s.trail.push(p)
    const [tx, ty] = pts[s.next]
    if (Math.hypot(p[0] - tx, p[1] - ty) < 26) { s.next++; sfx('tick'); if (s.next >= pts.length) { s.done = true; draw(); setTimeout(onDone, 250); return } }
    draw()
  }
  const down = (e) => { const s = st.current; s.down = true; const p = pos(e); if (s.next === 0) { s.trail = [p]; if (Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) < 26) { s.next = 1; sfx('tick') } } ref.current.setPointerCapture?.(e.pointerId); draw() }
  const up = () => { const s = st.current; s.down = false; if (!s.done && s.next < pts.length) { s.next = 0; s.trail = []; draw() } }
  return (
    <div className={styles.overlay}>
      <div className={styles.padBox}>
        <h2>{learn ? `Learn the ${g.name}` : `Draw the ${g.name}`}</h2>
        <p>{learn ? g.desc : 'Drawn glyphs are twice as strong!'} Start on dot 1 and drag through every dot without letting go.</p>
        <canvas ref={ref} width={N} height={N} className={styles.pad} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        <button className={styles.ghost} onClick={onClose}>Cancel</button>
      </div>
    </div>
  )
}

// ── talking to people ──
const LINES = {
  willow: ['Plants are my favorite. They can grab monsters!', 'The Plants class is at Hexside. Come try it!', 'I used to be in the half-a-witch class. Now look at me!'],
  gus: ['Did you know the humans have a thing called a "rubber duck"? AMAZING.', 'I am the president of the Human Appreciation Society!', 'Illusion class tip: watch the teacher\'s shoes.'],
  bump: ['Welcome to Hexside School of Magic and Demonics. The classrooms are the colored doors along the wall.', 'Classes in your own coven give you double snails.', 'No running in the halls. Flying is also running.'],
  hooty: ['HOOT HOOT! Do you want to be friends? I bet you do!', 'Hoot! Bring me human treasures! I love human treasures! HOOT!', 'I can see the whole island from here. Hoot!'],
  king: ['I am KING, the KING OF DEMONS! Bow before me! ...Or just pet me. That is also fine.', 'Take me with you! I want to watch you beat up monsters.', 'Talk to me for your next quest. I am VERY important.', 'The Snaggleback King on the Knee thinks HE is a king. Ha!'],
}
function Talk({ n, S, onClose, onShop, onClass, onKing, onFurn, onGrudgby, onDuel, onRace }) {
  const line = useMemo(() => { const L = LINES[n.talk] || LINES[n.id]; return L ? L[Math.floor(Math.random() * L.length)] : '' }, [n])
  let text = line, actions = []
  if (n.talk === 'king') {
    const q = QUESTS[S.quest]
    text = !S.glyphs.length ? 'Behold! I am KING, the King of Demons, and this is MY house (Hooty lives in the door). A witch with no spells? See that glowing scroll by the house? That is the Light Glyph. Go draw it, minion!'
      : q ? `${q.from === 'King' ? 'Your king commands you' : `${q.from} has a job for you`}: ${q.text}` : 'You did EVERYTHING! You are a real witch of the Boiling Isles now. I am very proud. Of me, for teaching you.'
    actions = [['Come with me, King!', onKing]]
  } else if (n.talk === 'furn') { text = 'Furniture for your room in the Owl House! Put it in your room from the decorating table there.'; actions = [['See furniture', onFurn]] }
  else if (n.talk === 'duel') { const D = DUELISTS.find(d => d.id === n.duelist), won = S.duels[n.duelist]; text = won ? `${D.name}: You beat me ${won} time${won > 1 ? 's' : ''}! Want a rematch?` : `${D.name}: Hey, new witch! Think you can beat me in a witch duel? Winner gets ${D.prize} snails!`; actions = [['Duel!', () => onDuel(n.duelist)]] }
  else if (n.talk === 'race') { text = `Race Master: Fly through all 10 golden rings around the isles as fast as you can!${S.raceBest ? ` Your best time is ${S.raceBest} seconds.` : ''}`; actions = [['Start the race!', onRace]] }
  else if (n.talk === 'coach') { text = 'Grudgby! The best sport on the Boiling Isles. Throw the ball through the other team\'s hoop. First to 3 wins!'; actions = [['Play Grudgby!', onGrudgby]] }
  else if (n.talk === 'shop') { text = 'Welcome to the Bonesborough market! Snails only, no human money.'; actions = [['Shop', onShop]] }
  else if (n.talk === 'class') { text = `${n.cls.name}: ${n.cls.desc}`; actions = [['Start the class', () => onClass(n.cls)]] }
  else if (n.talk === 'hooty') text = `${line} (You have found ${S.treasures || 0} of 12 human treasures.)`
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.talk} onClick={e => e.stopPropagation()}>
        <b>{n.name}</b>
        <p>{text}</p>
        <div className={styles.row}>{actions.map(([t, f]) => <button key={t} className={styles.big} onClick={f}>{t}</button>)}<button className={styles.ghost} onClick={onClose}>Bye!</button></div>
      </div>
    </div>
  )
}

// ── the market ──
function Shop({ S, onClose, onBuy, onWear }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.shop} onClick={e => e.stopPropagation()}>
        <h2>Bonesborough Market <small><Icon e="snail" /> {S.snails} snails</small></h2>
        <div className={styles.shopGrid}>
          {SHOP.map(it => { const own = S.owned.includes(it.id); return (
            <div key={it.id} className={styles.item}>
              <b>{it.name}</b><small>{it.desc}</small>
              {it.kind === 'ing' ? <button className={styles.big} disabled={S.snails < it.price} onClick={() => onBuy(it)}><Icon e="snail" /> {it.price} (you have {S.ingredients[it.id.slice(4)] || 0})</button> : own && it.kind === 'wear' ? <button className={S.wear.includes(it.id) ? styles.big : styles.ghost} onClick={() => onWear(it.id)}>{S.wear.includes(it.id) ? 'Wearing' : 'Wear'}</button>
                : own ? <span className={styles.owned}>Yours!</span>
                  : <button className={styles.big} disabled={S.snails < it.price} onClick={() => onBuy(it)}><Icon e="snail" /> {it.price}</button>}
            </div>) })}
        </div>
        <button className={styles.ghost} onClick={onClose}>Done</button>
      </div>
    </div>
  )
}

// ── Hexside classes: four little games ──
function ClassGame({ cl, coven, onDone, onClose }) {
  const Game = { recipe: Recipe, shell: Shell, grow: Grow, simon: Simon }[cl.game]
  return (
    <div className={styles.overlay}>
      <div className={styles.classBox}>
        <h2>{cl.name}{cl.covens.includes(coven) ? ' (your coven!)' : ''}</h2>
        <p>{cl.desc}</p>
        <Game onDone={onDone} />
        <button className={styles.ghost} onClick={onClose}>Leave class</button>
      </div>
    </div>
  )
}
const CLASS_INGS = [['Newt eye', '#5ad85a'], ['Moon dust', '#d8d8ff'], ['Fire slug', '#ff6a2a'], ['Snail shell', '#c8903a'], ['Ghost goo', '#a8f0ff'], ['Bat wing', '#5a3a6a']]
function Recipe({ onDone }) {
  const [round, setRound] = useState(0), [score, setScore] = useState(0)
  const recipe = useMemo(() => Array.from({ length: 3 + round }, () => Math.floor(Math.random() * 6)), [round])
  const [show, setShow] = useState(true), [got, setGot] = useState([])
  useEffect(() => { setShow(true); setGot([]); const t = setTimeout(() => setShow(false), 2200 + round * 600); return () => clearTimeout(t) }, [round])
  const pick = (k) => {
    if (show) return
    const next = [...got, k]
    if (recipe[got.length] !== k) { sfx('boom'); if (round >= 2) onDone(score); else setRound(r => r + 1); return }
    sfx('tick'); setGot(next)
    if (next.length === recipe.length) { const s = score + 2; setScore(s); if (round >= 2) setTimeout(() => onDone(s), 400); else setTimeout(() => setRound(r => r + 1), 500) }
  }
  return (
    <div>
      <div className={styles.recipe}>{show ? recipe.map((k, i) => <span key={i} className={styles.ing} style={{ '--c': CLASS_INGS[k][1] }}>{CLASS_INGS[k][0]}</span>) : <i>Now add them in the same order! ({got.length}/{recipe.length})</i>}</div>
      <div className={styles.cauldron}>{CLASS_INGS.map(([n, c], k) => <button key={n} className={styles.ingBtn} style={{ '--c': c }} onClick={() => pick(k)} disabled={show}>{n}</button>)}</div>
      <small>Round {round + 1} of 3 · points {score}</small>
    </div>
  )
}
function Shell({ onDone }) {
  const [order, setOrder] = useState([0, 1, 2]), [phase, setPhase] = useState('look'), [round, setRound] = useState(0), [score, setScore] = useState(0)
  useEffect(() => {
    setPhase('look'); setOrder([0, 1, 2])
    let k = 0, iv
    const t = setTimeout(() => { setPhase('shuffle'); iv = setInterval(() => { setOrder(o => { const a = [...o], i = Math.floor(Math.random() * 3), j = (i + 1 + Math.floor(Math.random() * 2)) % 3; [a[i], a[j]] = [a[j], a[i]]; return a }); if (++k >= 5 + round * 2) { clearInterval(iv); setPhase('pick') } }, Math.max(260, 520 - round * 110)) }, 1300)
    return () => { clearTimeout(t); clearInterval(iv) }
  }, [round])
  const pick = (slot) => {
    if (phase !== 'pick') return
    const ok = order[slot] === 0, s = score + (ok ? 2 : 0)
    sfx(ok ? 'win' : 'boom'); setScore(s); setPhase(ok ? 'right' : 'wrong')
    setTimeout(() => (round >= 2 ? onDone(s) : setRound(r => r + 1)), 900)
  }
  return (
    <div>
      <div className={styles.shells}>{order.map((who, slot) => <button key={slot} className={`${styles.teacher} ${(phase === 'look' || phase === 'right' || phase === 'wrong') && who === 0 ? styles.real : ''}`} onClick={() => pick(slot)}><span>{phase === 'look' || phase !== 'shuffle' && phase !== 'pick' ? (who === 0 ? 'REAL' : 'fake') : '?'}</span></button>)}</div>
      <small>{phase === 'look' ? 'Watch the real teacher...' : phase === 'shuffle' ? 'Shuffling!' : phase === 'pick' ? 'Which one is real?' : phase === 'right' ? 'Yes! That one!' : 'Nope, that was an illusion!'} · round {round + 1} of 3</small>
    </div>
  )
}
function Grow({ onDone }) {
  const [plants, setPlants] = useState(() => Array(8).fill(1)), [time, setTime] = useState(20), [score, setScore] = useState(0)
  const sc = useRef(0)
  useEffect(() => {
    const iv = setInterval(() => {
      setPlants(p => p.map(v => (v > 0 && Math.random() < 0.12 ? -1.6 : v < 0 ? v + 0.25 : v)).map(v => (v < 0 && v > -0.1 ? 0 : v)))
      setTime(t => { if (t <= 0.25) { clearInterval(iv); setTimeout(() => onDone(Math.round(sc.current / 2)), 300); return 0 } return t - 0.25 })
    }, 250)
    return () => clearInterval(iv)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const water = (k) => setPlants(p => { const a = [...p]; if (a[k] < 0) { a[k] = 1; sc.current++; setScore(sc.current); sfx('tick') } return a })
  return (
    <div>
      <div className={styles.garden}>{plants.map((v, k) => <button key={k} className={`${styles.sprout} ${v < 0 ? styles.wilt : v === 0 ? styles.dead : ''}`} onClick={() => water(k)}><Icon e={v === 0 ? 'leaf' : 'sprout'} size="2.2em" /></button>)}</div>
      <small>Click the drooping sprouts to water them! Time {Math.ceil(time)} · saved {score}</small>
    </div>
  )
}
function Simon({ onDone }) {
  const COLS = ['#8a4ad8', '#3aa84a', '#e8a020', '#3a8aff']
  const [seq, setSeq] = useState(() => [Math.floor(Math.random() * 4)]), [lit, setLit] = useState(-1), [input, setInput] = useState([]), [playing, setPlaying] = useState(true)
  useEffect(() => {
    setPlaying(true); setInput([])
    let k = 0
    const iv = setInterval(() => { if (k >= seq.length * 2) { clearInterval(iv); setLit(-1); setPlaying(false); return } setLit(k % 2 ? -1 : seq[k / 2]); if (!(k % 2)) sfx('tick'); k++ }, 380)
    return () => clearInterval(iv)
  }, [seq])
  const press = (c) => {
    if (playing) return
    const next = [...input, c]
    setLit(c); setTimeout(() => setLit(-1), 180)
    if (seq[input.length] !== c) { sfx('boom'); onDone(seq.length - 1); return }
    setInput(next)
    if (next.length === seq.length) { if (seq.length >= 6) { sfx('win'); setTimeout(() => onDone(seq.length), 400) } else setTimeout(() => setSeq(s => [...s, Math.floor(Math.random() * 4)]), 500) }
  }
  return (
    <div>
      <div className={styles.goos}>{COLS.map((c, k) => <button key={c} className={`${styles.goo} ${lit === k ? styles.gooLit : ''}`} style={{ '--c': c }} onClick={() => press(k)} />)}</div>
      <small>{playing ? 'Watch the goo...' : 'Your turn!'} · pattern {seq.length} of 6</small>
    </div>
  )
}

function Help({ onClose, C }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.talk} onClick={e => e.stopPropagation()}>
        <b>How to play</b>
        <ul className={styles.helpList}>
          <li>Click the game to look around with the mouse (Esc lets go). WASD walks, Shift runs, Space jumps. E talks, opens doors and uses portals.</li>
          <li>Click to cast your glyph. 1 to 6 picks a glyph. Q lets you DRAW it for a spell twice as strong. X mixes your last two glyphs into a new spell.</li>
          <li>R is your coven spell: {C.spell}. {C.desc}</li>
          <li>F hops on your palisman's staff to fly. Space goes up, C goes down, Shift is a big BOOST.</li>
          <li>M opens the map: click a place to go there. Portals do it too. The gold arrow over your head points to your quest.</li>
          <li>P opens your palismen. Wild ones hop around the isles; make friends with them. They grow when they help you fight.</li>
          <li>Go inside the Owl House (your room is in the back), Hexside and the Bazaar. Night comes every few minutes, and ghosts come out!</li>
        </ul>
        <button className={styles.big} onClick={onClose}>Got it</button>
      </div>
    </div>
  )
}

// 0 = midnight, 0.5 = noon
function clockOf(t = 0.5) { const m = Math.floor(t * 24 * 60), h = Math.floor(m / 60), mm = m % 60; return `${(h % 12) || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }

// ── the big map: click a place to fly there ──
function TravelMap({ hud, portal, onClose, onGo }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current; if (!c || !hud) return
    const g = c.getContext('2d'), N = 420, s = N / 560, o = N / 2
    g.fillStyle = '#c8485a'; g.fillRect(0, 0, N, N)
    g.fillStyle = '#7a9a42'; g.beginPath(); for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2, r = (232 + Math.sin(a * 3) * 18 + Math.sin(a * 5 + 1) * 10) * s; g.lineTo(o + Math.cos(a) * r, o + Math.sin(a) * r) } g.fill()
    g.fillStyle = '#4a6232'; g.beginPath(); g.arc(o + PLACES.forest.x * s, o + PLACES.forest.z * s, 70 * s, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#9a929a'; g.beginPath(); g.arc(o + 150 * s, o + 150 * s, 34 * s, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f4f0f4'; g.beginPath(); g.arc(o + 150 * s, o + 150 * s, 12 * s, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#f0e8d8'; g.lineWidth = 3; for (let k = 0; k < 8; k++) { const x = -160 + k * 34; g.beginPath(); g.moveTo(o + x * s, o + (-130 - 40) * s); g.lineTo(o + x * s, o + (-130 + 40) * s); g.stroke() }
    g.fillStyle = '#f0e8d8'; g.beginPath(); g.arc(o - 195 * s, o - 120 * s, 28 * s, 0, Math.PI * 2); g.fill()
    if (hud.mapGoal) { g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(o + hud.mapGoal[0] * s, o + hud.mapGoal[1] * s, 7, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke() }
    const [mx, mz] = hud.mapMe; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(o + mx * s, o + mz * s, 6, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#3a1a4a'; g.stroke()
  }, [hud])
  const S = 420 / 560, o = 210
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.mapBox} onClick={e => e.stopPropagation()}>
        <h2>{portal ? 'Where should the portal take you?' : 'The Boiling Isles'}</h2>
        <div className={styles.bigMapWrap}>
          <canvas ref={ref} width={420} height={420} className={styles.bigMap} />
          {TRAVEL.map(id => { const p = PLACES[id]; return <button key={id} className={styles.mapPin} style={{ left: o + p.x * S, top: o + p.z * S }} onClick={() => { sfx('secret'); onGo(id) }}>{p.name.replace(/^The /, '')}</button> })}
        </div>
        <p className={styles.small}>Click a place to go there. The gold dot is your quest, the white dot is you.</p>
        <button className={styles.ghost} onClick={onClose}>Close</button>
      </div>
    </div>
  )
}

// ── design a palisman: pick a body, then its parts ──
function PalDesigner({ pal, setPal }) {
  const d = pal.d
  const setD = (k, v) => setPal(p => ({ ...p, d: { ...p.d, [k]: v } }))
  return (
    <div className={styles.designer}>
      <label className={styles.field}><span>Palisman name</span><input value={pal.name} maxLength={14} placeholder="Give it a name" onChange={e => setPal(p => ({ ...p, name: e.target.value }))} /></label>
      <div className={styles.optRow}><span>Body</span><div className={styles.chips}>{PAL_BODIES.map(([t, n]) => <button key={t} className={d.t === t ? styles.chipOn : styles.chip} onClick={() => setPal(p => ({ ...p, d: { ...blankDesign(t), size: p.d.size } }))}>{n}</button>)}</div></div>
      {PAL_OPTIONS[d.t].map(([k, label, opts]) => (
        <div key={k} className={styles.optRow}><span>{label}</span><div className={styles.chips}>{opts.map(([v, n]) => <button key={String(v)} className={d[k] === v ? styles.chipOn : styles.chip} onClick={() => setD(k, v)}>{n}</button>)}</div></div>
      ))}
      <div className={styles.optRow}><span>Size</span><div className={styles.chips}>{PAL_SIZES.map(([v, n]) => <button key={v} className={d.size === v ? styles.chipOn : styles.chip} onClick={() => setD('size', v)}>{n}</button>)}</div></div>
      <div className={styles.optRow}><span>Wood</span><div className={styles.chips}>{WOODS.map(wd => <button key={wd.id} className={pal.wood === wd.id ? styles.chipOn : styles.chip} onClick={() => setPal(p => ({ ...p, wood: wd.id }))}>{wd.name}</button>)}</div></div>
      <div className={styles.optRow}><span>Eyes</span><Swatches list={PAL_EYES} value={pal.eye} onPick={v => setPal(p => ({ ...p, eye: v }))} /></div>
    </div>
  )
}
// a little 3D look at a palisman while you design it
function PalPreview({ pal }) {
  const ref = useRef(null), live = useRef(null)
  useEffect(() => {
    const cv = document.createElement('canvas'); cv.className = styles.palPreview; ref.current.appendChild(cv)
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); r.setSize(220, 220, false); r.outputColorSpace = THREE.SRGBColorSpace
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.05, 20); cam.position.set(0.7, 0.45, 1.5); cam.lookAt(0, 0.03, 0)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4a6a, 1.8)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(1, 2, 2); scene.add(dl)
    const holder = new THREE.Group(); scene.add(holder); live.current = holder
    let raf, t = 0
    const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; holder.rotation.y = t * 0.6; holder.children.forEach(c => c.userData.animate?.(t)); r.render(scene, cam) }
    loop()
    return () => { cancelAnimationFrame(raf); r.dispose(); r.forceContextLoss(); cv.remove() }
  }, [])
  useEffect(() => { const h = live.current; if (!h) return; h.clear(); h.add(buildPal(pal)) }, [pal])
  return <div ref={ref} className={styles.palPreviewBox} />
}

// ── the palisman book: pick who flies with you, rename them, carve new ones ──
function PalBook({ S, onClose, onPick, onCarve, onRename }) {
  const [carving, setCarving] = useState(null)
  const canCarve = S.owned.includes('carve')
  if (carving) return (
    <div className={styles.overlay}>
      <div className={styles.shop}>
        <h2>Carve a new palisman</h2>
        <div className={styles.carveRow}><PalPreview pal={carving} /><PalDesigner pal={carving} setPal={setCarving} /></div>
        <div className={styles.row}><button className={styles.big} onClick={() => onCarve({ ...carving, name: carving.name.trim() || 'New palisman', id: 'p' + Date.now().toString(36) })}>Carve it!</button><button className={styles.ghost} onClick={() => setCarving(null)}>Back</button></div>
      </div>
    </div>
  )
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.shop} onClick={e => e.stopPropagation()}>
        <h2>Your palismen ({S.pals.length})</h2>
        <p className={styles.small}>Wild palismen hop around the isles: walk up and make friends. A Palisman Carving Kit from the market lets you design a new one. They grow bigger and stronger when they help you beat monsters.</p>
        <div className={styles.palList}>
          {S.pals.map(p => { const lv = palLevel(S.palXp[p.id]), on = S.witch.pal === p.id; return (
            <div key={p.id} className={`${styles.palCard} ${on ? styles.palOn : ''}`}>
              <button className={styles.palPick} onClick={() => onPick(p.id)}><PalThumb pal={p} /></button>
              <input className={styles.palName} value={p.name} maxLength={14} onChange={e => onRename(p.id, e.target.value)} aria-label="Palisman name" />
              <small>level {lv}{on ? ' · with you' : ''}</small>
            </div>) })}
        </div>
        <div className={styles.row}>
          {canCarve && <button className={styles.big} onClick={() => setCarving({ name: '', d: blankDesign('quad'), wood: 'oak', eye: '#ffd23a' })}>Use your carving kit</button>}
          <button className={styles.ghost} onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  )
}
// a little picture of a palisman (drawn once into an image, then reused)
const thumbCache = {}
let thumbR = null
function palThumb(pal) {
  const key = JSON.stringify([pal.d, pal.legacy, pal.wood, pal.eye])
  if (thumbCache[key]) return thumbCache[key]
  if (!thumbR) { const cv = document.createElement('canvas'); thumbR = { r: new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }), scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1, 0.05, 20) }; thumbR.r.setSize(96, 96, false); thumbR.r.outputColorSpace = THREE.SRGBColorSpace; thumbR.scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4a6a, 2)); const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(1, 2, 2); thumbR.scene.add(dl); thumbR.cam.position.set(0.55, 0.35, 1.25); thumbR.cam.lookAt(0, 0.02, 0) }
  const m = buildPal(pal); m.rotation.y = 0.5; thumbR.scene.add(m)
  thumbR.r.render(thumbR.scene, thumbR.cam); thumbCache[key] = thumbR.r.domElement.toDataURL(); thumbR.scene.remove(m)
  return thumbCache[key]
}
function PalThumb({ pal }) { const src = useMemo(() => palThumb(pal), [pal]); return <img src={src} alt="" className={styles.palImg} /> }

// ── your room: put furniture in each spot ──
function RoomMaker({ S, onClose, onSet }) {
  const [slot, setSlot] = useState(0)
  const owned = FURNITURE.filter(f => S.furniture.includes(f.id))
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.shop} onClick={e => e.stopPropagation()}>
        <h2>Decorate your room</h2>
        <div className={styles.slots}>{Array.from({ length: ROOM_SLOTS }, (_, k) => <button key={k} className={slot === k ? styles.chipOn : styles.chip} onClick={() => setSlot(k)}>Spot {k + 1}: {FURNITURE.find(f => f.id === S.room[k])?.name || 'empty'}</button>)}</div>
        {owned.length ? <div className={styles.shopGrid}>
          {owned.map(f => <button key={f.id} className={styles.item} onClick={() => { sfx('click'); onSet(slot, f.id) }}><b>{f.name}</b><small>Put it in spot {slot + 1}</small></button>)}
          <button className={styles.item} onClick={() => onSet(slot, null)}><b>Empty</b><small>Clear spot {slot + 1}</small></button>
        </div> : <p>You don't have any furniture yet. Buy some from the furniture witch in the Bonesborough Bazaar!</p>}
        <button className={styles.ghost} onClick={onClose}>Done</button>
      </div>
    </div>
  )
}
function FurnShop({ S, onClose, onBuy }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.shop} onClick={e => e.stopPropagation()}>
        <h2>Furniture <small><Icon e="snail" /> {S.snails} snails</small></h2>
        <div className={styles.shopGrid}>
          {FURNITURE.map(f => { const own = S.furniture.includes(f.id); return (
            <div key={f.id} className={styles.item}><b>{f.name}</b>{own ? <span className={styles.owned}>Yours! Decorate in your room.</span> : <button className={styles.big} disabled={S.snails < f.price} onClick={() => onBuy(f)}><Icon e="snail" /> {f.price}</button>}</div>) })}
        </div>
        <button className={styles.ghost} onClick={onClose}>Done</button>
      </div>
    </div>
  )
}

// ── Grudgby: a quick match seen from above. WASD to fly, Space to throw. First to 3! ──
function Grudgby({ onClose, onDone }) {
  const ref = useRef(null)
  const [score, setScore] = useState([0, 0])
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), W = 560, H = 320
    const keys = {}
    const kd = (e) => { keys[e.code] = true; if (e.code === 'Space') e.preventDefault() }, ku = (e) => { keys[e.code] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    const me = { x: 140, y: 160, team: 0, color: '#ffb04a' }
    const players = [me, { x: 120, y: 90, team: 0, color: '#ffd8a8' }, { x: 120, y: 230, team: 0, color: '#ffd8a8' }, { x: 420, y: 160, team: 1, color: '#8a5cff' }, { x: 440, y: 90, team: 1, color: '#c8a8ff' }, { x: 440, y: 230, team: 1, color: '#c8a8ff' }]
    const ball = { x: 280, y: 160, vx: 0, vy: 0, holder: null }
    const sc = [0, 0]
    let raf, last = performance.now(), over = false, cool = 0
    const reset = () => { ball.x = 280; ball.y = 160; ball.vx = ball.vy = 0; ball.holder = null; players.forEach((p, i) => { p.x = [140, 120, 120, 420, 440, 440][i]; p.y = [160, 90, 230, 160, 90, 230][i] }) }
    const goal = (team) => { sc[team]++; setScore([...sc]); sfx(team === 0 ? 'win' : 'boom'); if (sc[team] >= 3) { over = true; setTimeout(() => onDone(team === 0, `${sc[0]} to ${sc[1]}`), 700) } else reset() }
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (over) return
      cool -= dt
      const sp = 150 * dt
      me.x += ((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)) * sp
      me.y += ((keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)) * sp
      if (keys.Space && ball.holder === me && cool <= 0) { const dx = 545 - me.x, dy = 160 - me.y, d = Math.hypot(dx, dy); ball.holder = null; ball.vx = dx / d * 420; ball.vy = dy / d * 420 + (Math.random() - 0.5) * 60; cool = 0.4; sfx('click') }
      for (const p of players) {
        if (p === me) continue
        const target = ball.holder && ball.holder.team === p.team ? { x: p.team ? 60 : 500, y: p.y } : ball.holder ? ball.holder : ball
        const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy) || 1
        const s = (p.team ? 95 : 105) * dt
        if (ball.holder === p) { p.x += (p.team ? -1 : 1) * s; p.y += (160 - p.y) * dt; if (Math.abs(p.x - (p.team ? 15 : 545)) < 120 && Math.random() < dt * 2) { ball.holder = null; ball.vx = (p.team ? -1 : 1) * 380; ball.vy = (160 - p.y) * 1.5 + (Math.random() - 0.5) * 90 } }
        else if (d > 4) { p.x += dx / d * s; p.y += dy / d * s }
      }
      for (const p of players) { p.x = Math.max(10, Math.min(W - 10, p.x)); p.y = Math.max(10, Math.min(H - 10, p.y)) }
      // grab / steal the ball
      for (const p of players) { const d = Math.hypot(p.x - ball.x, p.y - ball.y); if (d < 16 && ball.holder !== p && (!ball.holder || (ball.holder.team !== p.team && Math.random() < dt * 3)) && cool <= 0) { ball.holder = p; cool = 0.25 } }
      if (ball.holder) { ball.x = ball.holder.x + (ball.holder.team ? -10 : 10); ball.y = ball.holder.y }
      else { ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.vx *= 0.985; ball.vy *= 0.985; if (ball.y < 8 || ball.y > H - 8) ball.vy *= -1 }
      // hoops at each end
      if (Math.hypot(ball.x - 545, ball.y - 160) < 22 && !ball.holder) goal(0)
      else if (Math.hypot(ball.x - 15, ball.y - 160) < 22 && !ball.holder) goal(1)
      if (ball.x < 0 || ball.x > W) { ball.vx *= -1; ball.x = Math.max(0, Math.min(W, ball.x)) }
      // draw
      g.fillStyle = '#4a8a32'; g.fillRect(0, 0, W, H)
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.strokeRect(4, 4, W - 8, H - 8); g.beginPath(); g.moveTo(W / 2, 4); g.lineTo(W / 2, H - 4); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 40, 0, Math.PI * 2); g.stroke()
      for (const [x, col] of [[15, '#8a5cff'], [545, '#ffb04a']]) { g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, 160, 20, 0, Math.PI * 2); g.stroke() }
      for (const p of players) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(p.x, p.y + 9, 9, 4, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, 10, 0, Math.PI * 2); g.fill(); if (p === me) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke() } }
      g.fillStyle = '#e8402a'; g.beginPath(); g.arc(ball.x, ball.y, 6, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke()
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={styles.overlay}>
      <div className={styles.classBox}>
        <h2>Grudgby! You {score[0]} · Them {score[1]}</h2>
        <p>You're the orange witch with the white ring. WASD to fly, grab the red ball, press Space to throw it at their hoop (on the right). First to 3!</p>
        <canvas ref={ref} width={560} height={320} className={styles.grudgby} />
        <button className={styles.ghost} onClick={onClose}>Quit</button>
      </div>
    </div>
  )
}

// ── the spell book: every glyph, mix and potion you know, and a page to DISCOVER new glyphs ──
function SpellBook({ S, onClose, onFound }) {
  const [tab, setTab] = useState('glyphs')
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={`${styles.shop} ${styles.book}`} onClick={e => e.stopPropagation()}>
        <h2>Your spell book</h2>
        <div className={styles.chips}>{[['glyphs', 'Glyphs'], ['discover', 'Discover glyphs'], ['mixes', 'Mixes'], ['potions', 'Potions']].map(([id, n]) => <button key={id} className={tab === id ? styles.chipOn : styles.chip} onClick={() => setTab(id)}>{n}</button>)}</div>
        {tab === 'glyphs' && <div className={styles.bookGrid}>{GLYPHS.map(g => { const have = S.glyphs.includes(g.id); return <div key={g.id} className={styles.bookItem} style={{ opacity: have ? 1 : 0.55 }}>{have ? <GlyphMini g={g} /> : <Icon e="question" size="34" />}<b>{have ? g.name : '???'}</b><small>{have ? g.desc : g.find ? `Discover it! Hint: ${g.hint}` : 'Hidden somewhere on the isles.'}</small></div> })}</div>}
        {tab === 'mixes' && <div className={styles.bookGrid}>{Object.entries(ALL_MIXES).map(([k, m]) => { const seen = S.mixesSeen.includes(k), [a, b] = k.split('+'); return <div key={k} className={styles.bookItem} style={{ opacity: seen ? 1 : 0.55 }}><b style={{ color: seen ? m.color : undefined }}>{seen ? m.name : '???'}</b><small>{glyphById(a)?.name.replace(' Glyph', '').replace(' (secret)', '')} + {glyphById(b)?.name.replace(' Glyph', '').replace(' (secret)', '')}{seen ? `: ${m.desc}` : '. Pick one glyph, then the other, and press X!'}</small></div> })}</div>}
        {tab === 'potions' && <div className={styles.bookGrid}>{POTIONS.map(p => { const known = S.brewed.includes(p.id); return <div key={p.id} className={styles.bookItem} style={{ opacity: known ? 1 : 0.55 }}><span style={{ color: p.color }}><Icon e="potion" size="30" /></span><b>{known ? p.name : '???'}</b><small>{known ? `${p.desc} Recipe: ${p.recipe ? p.recipe.map(i => ingById(i).name).join(' + ') : 'any other mix'}` : 'Brew it in a cauldron to find out!'}</small></div> })}<div className={styles.bookItem}><b>Ingredients</b><small>{INGREDIENTS.map(i => `${i.name}: ${S.ingredients[i.id] || 0} (${i.where})`).join(' · ')}</small></div></div>}
        {tab === 'discover' && <Discover S={S} onFound={onFound} />}
        <button className={styles.ghost} onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
// draw ANY shape: if it looks like a secret glyph (or you get lucky), you discover it
function Discover({ S, onFound }) {
  const ref = useRef(null), pts = useRef([]), [msg, setMsg] = useState('Draw any shape you want. If it matches a secret glyph, you discover it! Random squiggles sometimes work too...')
  const N = 300
  const left = GLYPHS.filter(g => g.find && !S.glyphs.includes(g.id))
  const clear = () => { const g = ref.current.getContext('2d'); g.fillStyle = '#f4e8c8'; g.fillRect(0, 0, N, N); g.strokeStyle = 'rgba(90,60,40,0.2)'; g.lineWidth = 2; g.beginPath(); g.arc(N / 2, N / 2, N / 2 - 8, 0, Math.PI * 2); g.stroke() }
  useEffect(() => { clear() }, [])
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }
  const down = (e) => { clear(); pts.current = [pos(e)]; ref.current.setPointerCapture?.(e.pointerId) }
  const move = (e) => { if (!pts.current.length || e.buttons === 0) return; const p = pos(e), q = pts.current[pts.current.length - 1]; pts.current.push(p); const g = ref.current.getContext('2d'); g.strokeStyle = '#8a4ad8'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] * N, q[1] * N); g.lineTo(p[0] * N, p[1] * N); g.stroke() }
  const up = () => {
    const P = pts.current; pts.current = []
    if (P.length < 8) return
    if (!left.length) { setMsg('You have discovered every secret glyph! Amazing!'); return }
    let best = null, bd = 9
    for (const g of left) { const d = Math.min(shapeDist(P, g.pts), shapeDist(P, [...g.pts].reverse())); if (d < bd) { bd = d; best = g } }
    const lucky = Math.random() < 0.22
    if (bd < 0.2 || lucky) { const g = bd < 0.2 ? best : left[Math.floor(Math.random() * left.length)]; setMsg(bd < 0.2 ? `Your shape glows... it's the ${g.name}!` : `Whoa! Your random squiggle turned into the ${g.name}!`); onFound(g.id) }
    else setMsg(`Nothing happened... try another shape! Hint: ${left[Math.floor(Math.random() * left.length)].hint}`)
  }
  return (
    <div className={styles.discover}>
      <canvas ref={ref} width={N} height={N} className={styles.pad} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <p>{msg}</p>
      <small>{left.length} secret glyph{left.length === 1 ? '' : 's'} left to discover.</small>
    </div>
  )
}
// how different a drawing is from a glyph's shape (0 = the same). Both are squashed into a square and walked at even steps.
function shapeDist(a, b) {
  const walk = (pts, n = 32) => { const L = []; let total = 0; for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); total += d; L.push(d) } const out = [pts[0]]; let acc = 0, k = 1, step = total / (n - 1), cur = pts[0]; while (out.length < n && k < pts.length) { const d = Math.hypot(pts[k][0] - cur[0], pts[k][1] - cur[1]); if (acc + d >= step && d > 0) { const t = (step - acc) / d; cur = [cur[0] + (pts[k][0] - cur[0]) * t, cur[1] + (pts[k][1] - cur[1]) * t]; out.push(cur); acc = 0 } else { acc += d; cur = pts[k]; k++ } } while (out.length < n) out.push(pts[pts.length - 1]); return out }
  const norm = (pts) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0) || 1; return pts.map(([x, y]) => [(x - x0) / s, (y - y0) / s]) }
  const A = norm(walk(a)), B = norm(walk(b))
  return A.reduce((sum, p, k) => sum + Math.hypot(p[0] - B[k][0], p[1] - B[k][1]), 0) / A.length
}

// ── the cauldron: pick 3 ingredients and brew ──
function Brew({ S, onClose, onBrew }) {
  const [pot, setPot] = useState([]), [made, setMade] = useState(null)
  const left = (id) => (S.ingredients[id] || 0) - pot.filter(x => x === id).length
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.shop} onClick={e => e.stopPropagation()}>
        <h2>The cauldron</h2>
        <p className={styles.small}>Put in 3 ingredients and brew! Find ingredients around the isles (or buy some at the market). Try new mixes: your spell book remembers every potion you make.</p>
        <div className={styles.cauldronSlots}>{[0, 1, 2].map(k => <button key={k} className={styles.slot} style={{ '--c': pot[k] ? ingById(pot[k]).color : 'transparent' }} onClick={() => setPot(p => p.filter((_, j) => j !== k))}>{pot[k] ? ingById(pot[k]).name : 'empty'}</button>)}</div>
        <div className={styles.cauldron}>{INGREDIENTS.map(i => <button key={i.id} className={styles.ingBtn} style={{ '--c': i.color }} disabled={left(i.id) <= 0 || pot.length >= 3} onClick={() => { sfx('tick'); setPot(p => [...p, i.id]) }}>{i.name} ({left(i.id)})</button>)}</div>
        {made && <p className={styles.brewed}>You made a <b style={{ color: made.color }}>{made.name}</b>! {made.desc}</p>}
        <div className={styles.row}><button className={styles.big} disabled={pot.length < 3} onClick={() => { setMade(onBrew(pot)); setPot([]) }}>Brew!</button><button className={styles.ghost} onClick={onClose}>Done</button></div>
      </div>
    </div>
  )
}

// ── the skill tree ──
function Skills({ S, onClose, onLearn }) {
  const pts = skillPoints(S)
  const branches = [...new Set(SKILLS.map(k => k.branch))]
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.shop} onClick={e => e.stopPropagation()}>
        <h2>Skill tree <small>{pts} point{pts === 1 ? '' : 's'} to spend</small></h2>
        <p className={styles.small}>You get a skill point every time you level up. Each skill unlocks the one under it.</p>
        <div className={styles.tree}>{branches.map(b => <div key={b} className={styles.branch}><h3>{b}</h3>{SKILLS.filter(k => k.branch === b).map(k => { const have = S.skills.includes(k.id), can = !have && pts > 0 && (!k.needs || S.skills.includes(k.needs)); return <button key={k.id} className={`${styles.skill} ${have ? styles.skillOn : ''}`} disabled={!can && !have} onClick={() => can && onLearn(k.id)}><b>{k.name}</b><small>{k.desc}</small>{have ? <em>learned</em> : can ? <em>learn it!</em> : null}</button> })}</div>)}</div>
        <button className={styles.ghost} onClick={onClose}>Done</button>
      </div>
    </div>
  )
}

// ── the wardrobe: outfits, hats, masks, aura, wings, your demon buddy and your coven sign ──
function Wardrobe({ S, W, onClose, onChange }) {
  const [tab, setTab] = useState('outfit'), [, force] = useState(0)
  const st = S.style
  const set = (k, v) => { st[k] = v; onChange(); force(n => n + 1) }
  const row = (list, k) => <div className={styles.chips}>{list.map(([v, n]) => <button key={String(v)} className={st[k] === v ? styles.chipOn : styles.chip} onClick={() => set(k, v)}>{n}</button>)}</div>
  const sign = S.sign, setSign = (k, v) => { S.sign = { ...sign, [k]: v }; onChange(); force(n => n + 1) }
  const dm = S.demon, setDemon = (d) => { S.demon = d; onChange(); force(n => n + 1) }
  const look = { wear: [...S.wear, st.hat, st.mask].filter(Boolean), outfitStyle: st.outfit, sign: S.sign, wings: st.flight === 'wings' ? '#d8c8ff' : null }
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.shop} onClick={e => e.stopPropagation()}>
        <h2>Wardrobe</h2>
        <div className={styles.carveRow}>
          <div><Preview w={W} pal={activePal(S)} extra={look} /></div>
          <div className={styles.designer} style={{ flex: 1, minWidth: 260 }}>
            <div className={styles.chips}>{[['outfit', 'Outfit'], ['hat', 'Hats'], ['mask', 'Masks'], ['aura', 'Aura and wings'], ['sign', 'Coven sign'], ['demon', 'Demon buddy']].map(([id, n]) => <button key={id} className={tab === id ? styles.chipOn : styles.chip} onClick={() => setTab(id)}>{n}</button>)}</div>
            {tab === 'outfit' && row(OUTFITS, 'outfit')}
            {tab === 'hat' && row(HATS, 'hat')}
            {tab === 'mask' && row(MASKS, 'mask')}
            {tab === 'aura' && <>
              <div className={styles.optRow}><span>Magic aura</span>{row(AURAS, 'aura')}</div>
              <p className={styles.small}>Your aura gets bigger as you level up.</p>
              <div className={styles.optRow}><span>Fly with</span>{row([['staff', 'My palisman staff'], ['wings', 'Real wings']], 'flight')}</div>
            </>}
            {tab === 'sign' && <>
              <SignPreview sign={sign} />
              <label className={styles.field}><span>Your coven's name</span><input value={sign.name || ''} maxLength={20} placeholder="The ____ Coven" onChange={e => setSign('name', e.target.value)} /></label>
              <div className={styles.optRow}><span>Shape</span><div className={styles.chips}>{SIGN_SHAPES.map(([v, n]) => <button key={v} className={sign.shape === v ? styles.chipOn : styles.chip} onClick={() => setSign('shape', v)}>{n}</button>)}</div></div>
              <div className={styles.optRow}><span>Back color</span><Swatches list={SIGN_COLORS} value={sign.c1} onPick={v => setSign('c1', v)} /></div>
              <div className={styles.optRow}><span>Sign color</span><Swatches list={SIGN_COLORS} value={sign.c2} onPick={v => setSign('c2', v)} /></div>
              <p className={styles.small}>Your sign shows on your back.</p>
            </>}
            {tab === 'demon' && <>
              <div className={styles.chips}><button className={!dm ? styles.chipOn : styles.chip} onClick={() => setDemon(null)}>No buddy</button>{DEMON_SHAPES.map(([v, n]) => <button key={v} className={dm?.shape === v ? styles.chipOn : styles.chip} onClick={() => setDemon({ name: dm?.name || 'Buddy', color: dm?.color || DEMON_COLORS[0], shape: v })}>{n}</button>)}</div>
              {dm && <>
                <div className={styles.optRow}><span>Color</span><Swatches list={DEMON_COLORS} value={dm.color} onPick={v => setDemon({ ...dm, color: v })} /></div>
                <label className={styles.field}><span>Name</span><input value={dm.name} maxLength={14} onChange={e => setDemon({ ...dm, name: e.target.value })} /></label>
                <p className={styles.small}>{dm.name || 'Your buddy'} follows you around and throws little fireballs at monsters.</p>
              </>}
            </>}
          </div>
        </div>
        <button className={styles.ghost} onClick={onClose}>Done</button>
      </div>
    </div>
  )
}
function SignPreview({ sign }) {
  const ref = useRef(null)
  useEffect(() => { drawSign(ref.current.getContext('2d'), sign, 120) }, [sign])
  return <canvas ref={ref} width={120} height={120} className={styles.signPreview} />
}
