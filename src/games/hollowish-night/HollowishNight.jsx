// ── Hollow-ish Night: a cracked-mask ant in a bug kingdom eaten by the shadow plague ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './HollowishNight.module.css'
import { createGame, newSave, SAVE_KEY, VW, VH, ROOMS, AREAS, BADGES, MASKS, POWERS } from './game.js'
import { draw, drawMap, drawHero } from './draw.js'
import { createSound } from './sound.js'
import { earn } from '../../hub/coins.js'
import { devPrice } from '../../shared/devUnlock.js'

const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s?.v === 1 ? { ...newSave(), ...s } : null } catch { return null } }
const KEYMAP = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  jump: ['Space', 'KeyZ', 'KeyK'], attack: ['KeyX', 'KeyJ'], dash: ['ShiftLeft', 'ShiftRight', 'KeyC', 'KeyL'],
  spell: ['KeyQ', 'KeyV'], heal: ['KeyF'], hook: ['KeyE', 'KeyG'], swarm: ['KeyR', 'KeyT'],
}

export default function HollowishNight() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(loadSave)
  const start = (fresh) => { const s = fresh ? newSave() : loadSave(); if (fresh) try { localStorage.removeItem(SAVE_KEY) } catch { /* ignore */ } setSave(s); setScreen('play') }
  return (
    <div className={styles.root}>
      {screen === 'title' && <Title save={save} onNew={() => start(true)} onContinue={() => start(false)} />}
      {screen === 'play' && <Play save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />}
    </div>
  )
}

function Title({ save, onNew, onContinue }) {
  const ref = useRef(null)
  useEffect(() => {
    let raf
    const P = { x: 120, y: 150, face: 1, ground: true, step: 0, hurtT: 0, atkT: 0, atkCd: 0, scarf: Array.from({ length: 8 }, (_, k) => ({ x: 114 - k * 5, y: 126 })), swarm: 0 }
    const loop = (ms) => {
      const t = ms / 1000, c = ref.current; if (!c) return
      const g = c.getContext('2d'); g.clearRect(0, 0, 240, 180)
      for (let k = 1; k < P.scarf.length; k++) { P.scarf[k].x = 114 - k * 5 + Math.sin(t * 2 + k) * 2; P.scarf[k].y = 126 + k * 1.5 + Math.sin(t * 3 + k * 0.7) * 2 }
      P.scarf[0] = { x: 114, y: 128 }
      g.save(); g.translate(0, 0); g.scale(1, 1); drawHero(g, P, t); g.restore()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className={styles.title}>
      <canvas ref={ref} width={240} height={180} className={styles.titleHero} />
      <h1>Hollow-ish Night</h1>
      <p className={styles.tagline}>A shadow plague is turning every bug in the kingdom into a monster.<br />Only one little ant, safe behind a cracked mask, is left to stop it.</p>
      <div className={styles.titleBtns}>
        {save && <button onClick={onContinue}>Continue</button>}
        <button onClick={onNew}>{save ? 'New game' : 'Begin'}</button>
      </div>
      <Controls />
      <Link to="/" className={styles.back}>← Back to GameHub</Link>
    </div>
  )
}
function Controls() {
  return (
    <div className={styles.controls}>
      <span><kbd>←</kbd><kbd>→</kbd> / <kbd>A</kbd><kbd>D</kbd> move · <kbd>Space</kbd>/<kbd>Z</kbd> jump · <kbd>X</kbd>/<kbd>J</kbd> strike (hold ↑ or ↓ to aim; hit things below you to bounce!)</span>
      <span><kbd>Shift</kbd>/<kbd>C</kbd> dash · <kbd>Q</kbd> Shadow Bolt (↓+Q Down Blast) · hold <kbd>F</kbd> to heal · <kbd>E</kbd> silk hook · <kbd>R</kbd> take off the mask (when the swarm meter is full)</span>
      <span><kbd>↑</kbd> rest, read and shop · <kbd>M</kbd> map · <kbd>Esc</kbd> pause · 🎮 gamepad works too</span>
    </div>
  )
}

function Play({ save, onQuit }) {
  const canvasRef = useRef(null), mapRef = useRef(null), gameRef = useRef(null), soundRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [panel, setPanel] = useState(null) // { kind: 'shop'|'rest'|'sign'|'power'|'pause'|'map'|'ending', ... }
  const panelRef = useRef(null); panelRef.current = panel
  const [, force] = useState(0)

  useEffect(() => {
    const sound = createSound(); soundRef.current = sound
    const say = (m) => { const id = Math.random(); setMsgs(ms => [...ms.slice(-3), { ...m, id }]); setTimeout(() => setMsgs(ms => ms.filter(q => q.id !== id)), (m.t || 3) * 1000) }
    const game = createGame(save, (type, d) => {
      if (type === 'sfx') sound.sfx(d)
      if (type === 'msg') say(d)
      if (type === 'shop') setPanel({ kind: 'shop', shop: d })
      if (type === 'sign') setPanel({ kind: 'sign', text: d.text })
      if (type === 'rest') setPanel({ kind: 'rest' })
      if (type === 'power') setPanel({ kind: 'power', ...d })
      if (type === 'area') sound.area(Object.keys(AREAS).indexOf(d.area))
      if (type === 'bossDown') { earn(`hollowish-boss-${d.id}`, d.id === 'plague' ? 150 : 50); say({ text: `✦ ${d.name} IS DEFEATED ✦`, color: '#ff8af0', t: 4 }) }
      if (type === 'ending') { earn('hollowish-ending', 100); setPanel({ kind: 'ending' }) }
    })
    gameRef.current = game
    earn('hollowish-first', 15)
    const keys = new Set(), hits = new Set()
    const kd = (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault()
      sound.resume()
      if (e.code === 'Escape' || e.code === 'KeyP') { setPanel(p => (p ? null : { kind: 'pause' })); return }
      if (e.code === 'KeyM' || e.code === 'Tab') { setPanel(p => (p?.kind === 'map' ? null : p ? p : { kind: 'map' })); return }
      if (panelRef.current && (panelRef.current.kind === 'sign' || panelRef.current.kind === 'power') && ['Space', 'KeyX', 'KeyJ', 'Enter', 'KeyZ'].includes(e.code) && !e.repeat) { setPanel(null); return }
      if (!e.repeat) hits.add(e.code); keys.add(e.code)
    }
    const ku = (e) => keys.delete(e.code)
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    let raf, last = performance.now(), hudT = 0, padPrev = []
    const ctx = canvasRef.current.getContext('2d')
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000)); last = Math.max(last, now)
      const on = (k) => KEYMAP[k].some(c => keys.has(c)), hit = (k) => KEYMAP[k].some(c => hits.has(c))
      const I = { left: on('left'), right: on('right'), up: on('up'), down: on('down'), jump: on('jump'), jumpHit: hit('jump'), attackHit: hit('attack'), dashHit: hit('dash'), spellHit: hit('spell'), heal: on('heal'), hookHit: hit('hook'), swarmHit: hit('swarm'), upHit: hit('up') }
      const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null
      if (pad) {
        const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, b = (i) => pad.buttons[i]?.pressed, bh = (i) => b(i) && !padPrev[i]
        I.left ||= ax < -0.4 || b(14); I.right ||= ax > 0.4 || b(15); I.up ||= ay < -0.5 || b(12); I.down ||= ay > 0.5 || b(13)
        I.jump ||= b(0); I.jumpHit ||= bh(0); I.attackHit ||= bh(2); I.dashHit ||= bh(1); I.spellHit ||= bh(3); I.hookHit ||= bh(4); I.swarmHit ||= bh(5); I.heal ||= (pad.buttons[6]?.value || 0) > 0.4; I.upHit ||= bh(12) || (ay < -0.5 && !padPrev.up)
        if (bh(9)) setPanel(p => (p ? null : { kind: 'pause' })); if (bh(8)) setPanel(p => (p?.kind === 'map' ? null : { kind: 'map' }))
        padPrev = pad.buttons.map(q => q.pressed); padPrev.up = ay < -0.5
      }
      I.anyMove = I.left || I.right || I.jump
      hits.clear()
      const frozen = !!panelRef.current && panelRef.current.kind !== 'sign'
      if (!frozen) game.update(dt, I)
      else if (panelRef.current?.kind === 'sign') game.update(dt, { ...I, left: false, right: false, jumpHit: false, attackHit: false })
      draw(ctx, game.G, game.G.t)
      if (panelRef.current?.kind === 'map' && mapRef.current) drawMap(mapRef.current.getContext('2d'), game.G.S, ROOMS, game.G.room.id, mapRef.current.width, mapRef.current.height, game.G.t)
      hudT -= dt
      if (hudT <= 0) {
        hudT = 0.08
        const G = game.G, P = G.P
        setHud({ hp: P.hp, maxHp: game.api.maxHp(), ink: P.ink, swarm: P.swarm, swarmT: P.swarmT, shells: G.S.shells, boss: G.boss && G.boss.state !== 'intro' ? { name: G.boss.name, f: G.boss.hp / G.boss.maxHp } : null, ghost: !!G.S.ghost, powers: { ...G.S.powers } })
      }
    }
    raf = requestAnimationFrame(loop)
    if (import.meta.env?.DEV) window.__hn = game
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); game.api.save(); sound.close() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const game = gameRef.current, S = game?.G.S
  const close = () => setPanel(null)
  return (
    <div className={styles.play} onPointerDown={() => soundRef.current?.resume()}>
      <div className={styles.stage}>
        <canvas ref={canvasRef} width={VW} height={VH} className={styles.canvas} />
        {hud && (
          <div className={styles.hud}>
            <div className={styles.vessel} title="Ink: hit things to fill it. Spells and healing use it."><span style={{ height: `${hud.ink / 99 * 100}%` }} /></div>
            <div>
              <div className={styles.pips}>{Array.from({ length: hud.maxHp }, (_, k) => <i key={k} className={k < hud.hp ? styles.pipOn : styles.pipOff} />)}</div>
              <div className={styles.shells}>◈ {hud.shells}{hud.ghost ? <span className={styles.ghostTag}> · 👻 your shadow has more</span> : null}</div>
              <div className={`${styles.swarm} ${hud.swarm >= 100 ? styles.swarmReady : ''}`}><span style={{ width: `${hud.swarmT > 0 ? 100 : hud.swarm}%` }} /><b>{hud.swarmT > 0 ? '🐜 SWARM!' : hud.swarm >= 100 ? 'R: MASK OFF!' : 'swarm'}</b></div>
            </div>
          </div>
        )}
        {hud?.boss && <div className={styles.bossBar}><b>{hud.boss.name}</b><div><span style={{ width: `${hud.boss.f * 100}%` }} /></div></div>}
        <div className={styles.msgs}>{msgs.map(m => <div key={m.id} style={{ color: m.color }}>{m.text}</div>)}</div>
        {panel?.kind === 'sign' && <div className={styles.sign}><p>{panel.text}</p><small>(press Space)</small></div>}
        {panel?.kind === 'power' && (
          <div className={styles.overlay} onPointerDown={close}>
            <div className={styles.powerCard}><div className={styles.powerIcon}>{panel.icon}</div><h2>{panel.name}</h2><p>{panel.how}</p><small>(press Space)</small></div>
          </div>
        )}
        {panel?.kind === 'shop' && <Shop shop={panel.shop} S={S} game={game} onClose={close} onChange={() => force(n => n + 1)} />}
        {panel?.kind === 'rest' && <Rest S={S} game={game} onClose={close} onChange={() => force(n => n + 1)} />}
        {panel?.kind === 'map' && (
          <div className={styles.overlay} onPointerDown={close}>
            <canvas ref={mapRef} width={900} height={520} className={styles.map} />
          </div>
        )}
        {panel?.kind === 'pause' && (
          <div className={styles.overlay}>
            <div className={styles.panel}>
              <h2>Paused</h2>
              <button onClick={close}>Keep playing</button>
              <Controls />
              <p className={styles.small}>Powers: {Object.keys(S.powers).filter(p => p !== 'royal').map(p => POWERS[p].icon + ' ' + POWERS[p].name).join(' · ') || 'none yet'}</p>
              <button onClick={() => { game.api.save(); onQuit() }}>Save and quit</button>
            </div>
          </div>
        )}
        {panel?.kind === 'ending' && (
          <div className={styles.overlay}>
            <div className={styles.panel}>
              <h2>The plague is gone.</h2>
              <p>The last of the shadow melted away, and one by one the bugs of the kingdom woke up, themselves again. The little ant put the Royal Mask on over the cracked one… and went to see what was still left to explore.</p>
              <p className={styles.small}>Deaths: {S.deaths} · Time: {Math.floor(S.time / 60)} min · Masks: {S.masks.length}/6 · Badges: {S.badges.length}/10</p>
              <button onClick={close}>Keep exploring</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Shop({ shop, S, game, onClose, onChange }) {
  const [msg, setMsg] = useState(shop.hello)
  return (
    <div className={styles.overlay}>
      <div className={styles.panel}>
        <h2>{shop.name}</h2>
        <p className={styles.npc}>“{msg}”</p>
        <div className={styles.shopList}>
          {shop.items.map(it => {
            const b = it.badge && BADGES[it.badge], owned = it.badge ? S.badges.includes(it.badge) : S.bought[it.id]
            return (
              <div key={it.id} className={styles.shopItem}>
                <span className={styles.itemIcon}>{b ? b.icon : it.icon}</span>
                <div><b>{b ? b.name : it.name}</b><small>{b ? `Badge (${b.cost} notch${b.cost > 1 ? 'es' : ''}): ${b.desc}` : it.desc}</small></div>
                <button disabled={owned || S.shells < devPrice(it.price)} onClick={() => { const err = game.api.buy(shop.id, it); setMsg(err || 'Pleasure doing business!'); onChange() }}>{owned ? 'Sold' : devPrice(it.price) ? `◈ ${it.price}` : 'FREE'}</button>
              </div>
            )
          })}
        </div>
        <p className={styles.small}>You have ◈ {S.shells} shells.</p>
        <button onClick={onClose}>Leave</button>
      </div>
    </div>
  )
}

function Rest({ S, game, onClose, onChange }) {
  const [msg, setMsg] = useState('You rest by the glowstone. Your health is full and your game is saved.')
  const used = S.worn.reduce((n, b) => n + BADGES[b].cost, 0)
  return (
    <div className={styles.overlay}>
      <div className={styles.panel}>
        <h2>🕯️ Rest stone</h2>
        <p className={styles.small}>{msg}</p>
        <h3>Masks</h3>
        <div className={styles.grid}>{Object.entries(MASKS).map(([id, m]) => { const got = S.masks.includes(id); return <button key={id} disabled={!got} className={`${styles.tile} ${S.mask === id ? styles.tileOn : ''}`} onClick={() => { game.api.mask(id); onChange() }} title={got ? m.desc : '???'}><span className={styles.maskDot} style={{ background: got ? m.color : '#222' }} /><b>{got ? m.name : '???'}</b><small>{got ? m.desc : 'not found yet'}</small></button> })}</div>
        <h3>Badges <small>({used}/{S.slots} notches)</small></h3>
        <div className={styles.grid}>{Object.entries(BADGES).map(([id, b]) => { const got = S.badges.includes(id); return <button key={id} disabled={!got} className={`${styles.tile} ${S.worn.includes(id) ? styles.tileOn : ''}`} onClick={() => { const err = game.api.wear(id); if (err) setMsg(err); onChange() }}><span className={styles.itemIcon}>{got ? b.icon : '❔'}</span><b>{got ? b.name : '???'}</b><small>{got ? `${b.desc} (${b.cost})` : 'not found yet'}</small></button> })}</div>
        <button onClick={onClose}>Get up</button>
      </div>
    </div>
  )
}
