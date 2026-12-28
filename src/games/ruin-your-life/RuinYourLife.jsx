// ── Ruin Your Life (designed by pdawg) ──
// "The game where you ruin your life." Wake up in Glow City with a mask stuck
// on your face and no memory. Then do anything. Everything. Probably badly.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './RuinYourLife.module.css'
import { SAVE_KEY, newSave, ITEMS, HOTBAR, OUTFITS, CARS, HOUSES, FOOD, JOBS, STORY, RUIN, SKILLS, level, MACHINES, RECIPES, CROPS, fishInfo, INSURANCE } from './data.js'
import { createGame } from './game.js'
import { Fishing, Farm, Cook, Piano, Arcade, Keypad, Rocco, Memory, Reveal, Junk, SellList } from './Part2UI.jsx'
import { OnlineTab, TradeMaker, TradeOffer, EMOTE_LIST, itemText } from './Part3UI.jsx'
import { hostRoom, joinRoom } from './net.js'
import { audio, sfx, setMuted, isMuted } from './sound.js'
import { pkey } from '../../hub/profiles.js'
import { earn } from '../../hub/coins.js'

const KEY = () => pkey(SAVE_KEY)
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY())); return s?.v ? s : null } catch { return null } }
const store = (s) => { try { localStorage.setItem(KEY(), JSON.stringify(s)) } catch { /* full */ } }
const clock = (t) => { const h = Math.floor(t), m = Math.floor((t - h) * 60 / 10) * 10; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const ruinPct = (s) => Math.round(RUIN.filter(r => !r.good && s.ruin[r.id]).length / RUIN.filter(r => !r.good).length * 100)

export default function RuinYourLife() {
  const [save, setSave] = useState(load)
  const [playing, setPlaying] = useState(false)
  const [name, setName] = useState('')
  const [sure, setSure] = useState(false)
  const [muted, setMute] = useState(isMuted())
  if (playing && save) return <Play save={save} onQuit={() => { setSave(load()); setPlaying(false) }} />
  return (
    <div className={styles.title}>
      <div className={styles.titleBox}>
        <p className={styles.kicker}>designed by pdawg</p>
        <h1 className={styles.logo}>RUIN<br />YOUR<br /><span>LIFE</span></h1>
        <p className={styles.tag}>You wake up in an alley in Glow City with a mask stuck to your face and no idea who you are. Get a job. Buy a car. Make friends. Make enemies. Climb every building. Get chased by very polite robots. It's your life. Ruin it however you want.</p>
        {save && <button className={styles.big} onClick={() => { audio(); setPlaying(true) }}>Continue <small>Day {save.day} · ${save.money} · life {ruinPct(save)}% ruined</small></button>}
        {!save || sure ? <div className={styles.row}>
          <input className={styles.input} value={name} maxLength={14} placeholder="Your name (you'll forget it anyway)" onChange={e => setName(e.target.value)} aria-label="Your name" />
          <button className={styles.big} onClick={() => { audio(); const s = newSave(name.trim() || 'You'); store(s); setSave(s); setSure(false); setPlaying(true) }}>{save ? 'Yes, start over' : 'Wake up'}</button>
        </div> : <button className={styles.btn} onClick={() => setSure(true)}>New game</button>}
        <div className={styles.keys}>
          {[['WASD', 'walk / drive'], ['Mouse', 'look (click to start)'], ['Shift', 'run'], ['Space', 'jump · handbrake'], ['Walk into a wall', 'climb it'], ['E', 'talk · doors · get in cars'], ['F / click', 'bonk · shoot'], ['1-5', 'pick gear'], ['Q', 'drop a trap'], ['H', 'horn'], ['Tab', 'your phone'], ['6-0', 'emotes'], ['O', 'take a photo'], ['🎮', 'controllers work too']].map(([k, v]) => <div key={k}><kbd>{k}</kbd><span>{v}</span></div>)}
        </div>
        <div className={styles.row}><button className={styles.btn} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button><Link className={styles.btn} to="/">← GameHub</Link></div>
        <p className={styles.small}>All 3 parts: Glow City, the forest, the sea, the caves, the old house, and online with friends (📱 phone → 🌐 Online). Nobody really gets hurt: it's foam swords, goo and banana peels.</p>
      </div>
    </div>
  )
}

function Play({ save, onQuit }) {
  const mount = useRef(null), G = useRef(null)
  const [hud, setHud] = useState(null)
  const [prompt, setPrompt] = useState(null)
  const [toasts, setToasts] = useState([])
  const [menu, setMenuS] = useState(null)
  const [story, setStory] = useState(null)
  const [locked, setLocked] = useState(false)
  const [shake, setShake] = useState(false)
  const [flash, setFlash] = useState(false)
  const [, setTick] = useState(0)
  const menuRef = useRef(null)
  // ── online ──
  const net = useRef({ role: 'solo', link: null, code: null, peers: new Map(), photos: [], offers: new Map() })
  const [, setNetV] = useState(0)
  const bumpNet = () => setNetV(v => v + 1)
  const [offer, setOffer] = useState(null) // an offer someone sent you
  const [trading, setTrading] = useState(null) // who you're making an offer to
  const myStats = () => ({ money: save.money, ruin: ruinPct(save), jobs: save.stats.jobs, street: save.best?.street || null, forest: save.best?.forest || null, ghosts: save.stats.ghosts })
  const nameOf = (id) => net.current.peers.get(id)?.st?.name || 'A friend'
  function onNet(m) {
    const N = net.current, from = m.from
    if (m.t === 'st') { const p = N.peers.get(from) || {}; const first = !p.st; p.st = m.s; p.last = Date.now(); N.peers.set(from, p); if (first) { toast(`🌐 ${m.s.name} is here!`); bumpNet() } return }
    if (m.t === 'stats') { const p = N.peers.get(from) || {}; p.stats = m.s; N.peers.set(from, p); bumpNet(); return }
    if (m.t === 'gone') { const p = N.peers.get(from); if (p?.st) toast(`👋 ${p.st.name} left.`); N.peers.delete(from); bumpNet(); return }
    if (m.t === 'photo') { N.photos.push({ img: m.img, by: m.by }); if (N.photos.length > 30) N.photos.shift(); toast(`📸 ${m.by} shared a photo! (📱 Online → Photos)`); bumpNet(); return }
    if (m.to && m.to !== N.link?.id) return
    if (m.t === 'bonk') { G.current?.gotBonked(m.x, m.z); toast(`🥊 ${nameOf(from)} bonked you!`); return }
    if (m.t === 'offer') { setOffer({ ...m.offer, from, fromName: nameOf(from) }); return }
    if (m.t === 'accept') { // they said yes to my offer
      const o = N.offers.get(m.id); if (!o) return; N.offers.delete(m.id)
      if (!act('take', o.give)) { N.link.send({ t: 'tradefail', to: from, id: m.id }); toast('🔁 The trade fell through: you don\'t have that anymore.'); return }
      if (o.want) act('receive', o.want)
      N.link.send({ t: 'done', to: from, id: m.id, give: o.give, want: o.want }); toast(`🔁 Trade done with ${nameOf(from)}!`); return
    }
    if (m.t === 'done') { if (m.want) act('take', m.want); act('receive', m.give); toast(`🔁 Trade done! You got ${itemText(m.give)}.`); return }
    if (m.t === 'decline') { net.current.offers.delete(m.id); toast(`🔁 ${nameOf(from)} said no thanks.`); return }
    if (m.t === 'tradefail') { toast('🔁 The trade fell through.'); return }
  }
  function startNet(role, link, code) { net.current = { ...net.current, role, link, code, peers: new Map() }; bumpNet() }
  function host() {
    const link = hostRoom({ onReady: (code) => { net.current.code = code; bumpNet() }, onMessage: onNet, onError: () => { toast('🌐 Couldn\'t start a room. Check the internet and try again.'); leave() } })
    startNet('host', link, null)
  }
  function join(code) {
    const link = joinRoom(code, { onOpen: () => toast(`🌐 Joined room ${code}!`), onMessage: onNet, onClose: () => { toast('🌐 The room closed.'); leave() }, onError: () => { toast('🌐 Couldn\'t find that room. Check the code.'); leave() } })
    startNet('guest', link, code)
  }
  function leave() { const N = net.current; N.link?.close(); net.current = { ...N, role: 'solo', link: null, code: null, peers: new Map() }; G.current?.setOthers([]); bumpNet() }
  function takePhoto() {
    const raw = G.current?.snapshot(); if (!raw) return
    const img = new Image(); img.onload = () => {
      const w = 480, h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, w, h); g.fillStyle = '#0a0814aa'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#ffd23f'; g.font = 'bold 13px sans-serif'; g.fillText(`📸 ${save.name} · Glow City · Day ${save.day}`, 8, h - 7)
      const url = c.toDataURL('image/jpeg', 0.7)
      net.current.photos.push({ img: url, by: save.name + ' (you)' }); sfx.coin(); toast(net.current.link ? '📸 Photo taken and shared with your room!' : '📸 Photo taken! (📱 Online → Photos)')
      net.current.link?.send({ t: 'photo', img: url, by: save.name }); bumpNet()
    }
    img.src = raw
  }
  function sendOffer(to, give, want) {
    const id = Math.random().toString(36).slice(2, 8)
    net.current.offers.set(id, { give, want })
    net.current.link?.send({ t: 'offer', to, offer: { id, give, want } }); toast(`🔁 Offer sent to ${nameOf(to)}.`)
  }
  function answerOffer(yes) {
    const o = offer; setOffer(null); if (!o) return
    if (!yes) { net.current.link?.send({ t: 'decline', to: o.from, id: o.id }); return }
    if (o.want && !act('has', o.want)) { toast(`🔁 You don't have ${itemText(o.want)}.`); net.current.link?.send({ t: 'decline', to: o.from, id: o.id }); return }
    net.current.link?.send({ t: 'accept', to: o.from, id: o.id })
  }
  // send where you are 8 times a second, and your scores now and then
  useEffect(() => {
    let k = 0
    const t = setInterval(() => {
      const N = net.current, g = G.current; if (!N.link || !g) return
      N.link.send({ t: 'st', s: g.netState() })
      if (k++ % 32 === 0) N.link.send({ t: 'stats', s: myStats() })
      const now = Date.now()
      g.setOthers([...N.peers.entries()].filter(([, p]) => p.st && now - p.last < 6000).map(([id, p]) => ({ id, ...p.st })))
    }, 125)
    return () => { clearInterval(t); net.current.link?.close() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const toast = (text) => { const id = Math.random(); setToasts(t => [...t.slice(-3), { id, text }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500) }
  function setMenu(m) {
    menuRef.current = m; setMenuS(m)
    G.current?.setPaused(!!m)
    if (m && document.pointerLockElement) document.exitPointerLock?.()
  }
  useEffect(() => {
    const g = createGame(mount.current, save, (e) => {
      if (e.type === 'hud') setHud(e.hud)
      else if (e.type === 'msg') toast(e.text)
      else if (e.type === 'prompt') setPrompt(e.label)
      else if (e.type === 'lock') setLocked(e.locked)
      else if (e.type === 'menu') { if (!menuRef.current || e.menu === 'phone' && menuRef.current?.menu === 'phone') setMenu(menuRef.current?.menu === 'phone' && e.menu === 'phone' ? null : e) }
      else if (e.type === 'story') { const lines = [...(e.first || []), ...e.lines]; if (!lines.length) { toast(`📖 ${e.goal}`); return } setStory({ lines, goal: e.goal, i: 0 }); G.current?.setPaused(true); document.exitPointerLock?.() }
      else if (e.type === 'memory') setMenu({ menu: 'memory', memory: e.memory })
      else if (e.type === 'reveal') setMenu({ menu: 'reveal', lines: e.lines })
      else if (e.type === 'save') store(save)
      else if (e.type === 'job') { toast(e.text); if (!save.coinsEarned.job) { save.coinsEarned.job = true; earn('ruin-first-job', 5) } }
      else if (e.type === 'ruin') { const r = RUIN.find(x => x.id === e.id); toast(`${r.good ? '🌟' : '📉'} ${r.good ? 'Life goal' : 'Life ruined a little more'}: ${r.emoji} ${r.name}!`); earn('ruin-' + r.id, r.good ? 6 : 3) }
      else if (e.type === 'ghost') { if (e.on) toast('👻 You became a ghost! Fly back to your body to come back to life. (Space to float up)'); else toast(`💫 You're alive again!${e.lost ? ` Your ghost dropped $${e.lost}.` : ''}`) }
      else if (e.type === 'caught') toast(`🤖 CAUGHT! The Safety Bots fined you $${e.fine} and dropped you at Safety Bot HQ. "Have a nice day!"`)
      else if (e.type === 'shake') { setShake(true); setTimeout(() => setShake(false), 250) }
      else if (e.type === 'bonkPlayer') { const me = G.current?.netState(); net.current.link?.send({ t: 'bonk', to: e.id, x: me.x, z: me.z }) }
      else if (e.type === 'emote') toast(`${EMOTE_LIST.find(x => x[0] === e.kind)?.[1]} You ${{ wave: 'waved', dance: 'danced', laugh: 'laughed', thumbs: 'gave a thumbs up', heart: 'sent a heart' }[e.kind]}!`)
      else if (e.type === 'photo') takePhoto()
      else if (e.type === 'travel') { setFlash(true); setTimeout(() => setFlash(false), 450); toast(`🚀 Whoosh! ${e.name}`) }
    })
    G.current = g
    if (import.meta.env?.DEV) window.__ryl = g
    if (save.story === 0) { setStory({ lines: STORY[0].say.slice(0, 2), goal: STORY[0].goal, i: 0 }); g.setPaused(true) }
    const t = setInterval(() => { g.writeSave(); store(save) }, 5000)
    const bye = () => { g.writeSave(); store(save) }
    window.addEventListener('beforeunload', bye)
    return () => { clearInterval(t); window.removeEventListener('beforeunload', bye); g.dispose(); store(save) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const act = (a, arg) => { const r = G.current?.act(a, arg); setTick(x => x + 1); return r }
  const close = () => setMenu(null)
  const goal = STORY[save.story]?.goal
  const mask = OUTFITS.mask[save.outfit.mask].color
  return (
    <div className={`${styles.play} ${shake ? styles.shake : ''}`}>
      <div ref={mount} className={styles.mount} />
      {save.outfit.mask !== 'none' && <div className={styles.rim} style={{ '--mask': mask }} />}
      {hud?.ghost && <div className={styles.ghostTint} />}
      {flash && <div className={styles.whoosh} />}
      {hud?.hurt && <div className={styles.hurt} />}
      {hud && <>
        <div className={styles.tl}>
          <div className={styles.money}>${hud.money.toLocaleString()}</div>
          <div className={styles.clock}>{hud.snowing ? '❄️' : hud.raining ? '🌧️' : hud.night ? '🌙' : '☀️'} {clock(hud.time)} · Day {hud.day} · {hud.seasonEmoji} {hud.season}</div>
          <div className={styles.chips}>{hud.parts > 0 && <span>🔩 {hud.parts}</span>}{hud.keys > 0 && <span>🗝️ {hud.keys}/5</span>}{hud.memories > 0 && <span>🧠 {hud.memories}/3</span>}{hud.region !== 'city' && <span>{hud.region === 'under' ? '🕳️ The caves' : '🏚️ The old house'}</span>}</div>
          {goal && <div className={styles.goal}>📖 {goal}</div>}
          {hud.insurance && <div className={styles.chips}><span>🛡️ {hud.insurance.name}</span></div>}
          {hud.following.length > 0 && <div className={styles.goal}>🤝 With you: {hud.following.join(', ')}</div>}
        </div>
        <div className={styles.tr}>
          <div className={styles.chaos} title="Chaos: cause trouble and the Safety Bots come">{[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= hud.chaos ? styles.on : ''}>★</span>)}</div>
          <MiniMap G={G.current} hud={hud} save={save} />
        </div>
        {hud.job && <div className={styles.job}><b>{JOBS[hud.job.type].emoji} {hud.job.type === 'taxi' ? (hud.job.stage === 'pickup' ? 'Pick up the passenger' : 'Drive them there') : hud.job.type === 'windows' ? `Windows left: ${hud.job.left}` : 'Deliver the pizza'}</b>{hud.job.timer != null && <span className={hud.job.timer < 15 ? styles.warn : ''}>⏱ {hud.job.timer}s</span>}<span>{hud.job.dist} m</span><i style={{ transform: `rotate(${-hud.job.arrow}rad)` }}>⬆</i></div>}
        {hud.race && <div className={styles.job}><b>🏁 {hud.race.name}</b><span>Ring {hud.race.k + 1}/{hud.race.n}</span><span>⏱ {hud.race.t}s</span><i style={{ transform: `rotate(${-hud.race.arrow}rad)` }}>⬆</i></div>}
        {hud.ghost && <div className={styles.job}><b>👻 Float back to your body</b><span>{hud.ghost.dist} m</span><i style={{ transform: `rotate(${-hud.ghost.arrow}rad)` }}>⬆</i></div>}
        <div className={styles.bl}>
          <div className={styles.bar}><i style={{ width: `${hud.hp}%`, background: hud.hp < 30 ? '#ff3a5a' : '#5aff8a' }} /><span>❤️ {hud.hp}</span></div>
          <div className={styles.bar}><i style={{ width: `${Math.max(0, hud.stamina) * 100}%`, background: '#3af0ff' }} /><span>{hud.climbing ? '🧗 climbing' : '💨 stamina'}</span></div>
          {hud.oxygen != null && <div className={styles.bar}><i style={{ width: `${hud.oxygen * 100}%`, background: hud.oxygen < 0.25 ? '#ff3a5a' : '#9af0ff' }} /><span>🫧 air</span></div>}
          {hud.gliding && <small className={styles.alt}>🪂 gliding!</small>}
          {hud.height > 8 && <small className={styles.alt}>⬆ {hud.height} m up</small>}
        </div>
        {!hud.car && !hud.ghost && <div className={styles.hotbar}>
          {HOTBAR.map((id, k) => <div key={id} className={`${styles.slot} ${hud.equipped === id ? styles.sel : ''} ${save.items[id] ? '' : styles.locked}`}><small>{k + 1}</small>{ITEMS[id].emoji}</div>)}
          <div className={styles.slot} title="Traps (Q)"><small>Q</small>🍌{hud.traps.banana}<br />🕸️{hud.traps.net}</div>
        </div>}
        {hud.car && <div className={styles.speedo}><b>{hud.car.speed}</b><small>km/h</small><span>{hud.car.name}</span>{!hud.ride && <div className={styles.bar}><i style={{ width: `${hud.car.hp * 100}%`, background: hud.car.hp < 0.35 ? '#ff3a5a' : '#ffd23f' }} /><span>🔧 car</span></div>}</div>}
        <div className={styles.emotes}>{EMOTE_LIST.map(([k, e, key]) => <button key={k} title={`${k} (key ${key})`} onClick={() => act('emote', k)}>{e}<small>{key}</small></button>)}{net.current.role !== 'solo' && <span className={styles.chip}>🌐 {net.current.code || '…'} · {[...net.current.peers.values()].filter(p => p.st).length + 1} here</span>}</div>
        <div className={styles.cross} />
        {prompt && !menu && <div className={styles.prompt}><kbd>E</kbd> {prompt}</div>}
      </>}
      <div className={styles.toasts}>{toasts.map(t => <div key={t.id}>{t.text}</div>)}</div>
      {!locked && !menu && !story && <button className={styles.clickToPlay} onClick={() => G.current?.lock()}>🖱️ Click to play <small>Tab opens your phone · Esc lets go of the mouse</small></button>}

      {story && <div className={styles.modalWrap}><div className={styles.story} onClick={() => { if (story.i + 1 < story.lines.length) setStory({ ...story, i: story.i + 1 }); else { setStory(null); G.current?.setPaused(!!menuRef.current); toast(`📖 ${story.goal}`) } }}>
        <p>{story.lines[story.i]}</p><small>click to continue ({story.i + 1}/{story.lines.length})</small>
      </div></div>}
      {menu?.menu === 'phone' && <Phone save={save} act={act} G={G.current} onClose={close} onQuit={onQuit} tab0={menu.tab}
        online={<OnlineTab net={net.current} save={save} myStats={myStats()} onHost={host} onJoin={join} onLeave={leave} onPhoto={takePhoto}
          onGift={(to, item) => sendOffer(to, item, null)} onTrade={(to) => setTrading(to)} />} />}
      {menu?.menu === 'talk' && <Talk ped={menu.ped} save={save} onPick={(opt) => { act('talk', { id: menu.ped.id, opt }); if (['friend', 'follow', 'stay', 'rude'].includes(opt) || opt === 'bye') close(); else setMenu({ ...menu, ped: { ...menu.ped, used: [...(menu.ped.used || []), opt] } }) }} onClose={close} />}
      {menu?.menu === 'shop' && <Shop shop={menu.shop} save={save} act={act} onClose={close} />}
      {menu?.menu === 'house' && <House save={save} act={act} onClose={close} onCook={() => setMenu({ menu: 'cook' })} />}
      {menu?.menu === 'fish' && <Fishing where={menu.where} act={act} onClose={close} />}
      {menu?.menu === 'farm' && <Farm save={save} act={act} onClose={close} />}
      {menu?.menu === 'cook' && <Cook save={save} act={act} onClose={close} />}
      {menu?.menu === 'piano' && <Piano act={act} onClose={close} />}
      {menu?.menu === 'arcade' && <Arcade save={save} act={act} onClose={close} />}
      {menu?.menu === 'keypad' && <Keypad act={act} onClose={close} />}
      {menu?.menu === 'rocco' && <Rocco meals={menu.meals} act={act} onClose={close} />}
      {menu?.menu === 'memory' && <Memory memory={menu.memory} onClose={close} />}
      {menu?.menu === 'reveal' && <Reveal lines={menu.lines} act={act} onClose={close} />}
      {trading && <TradeMaker save={save} toName={nameOf(trading)} onClose={() => setTrading(null)} onSend={(give, want) => { sendOffer(trading, give, want); setTrading(null) }} />}
      {offer && <TradeOffer offer={offer} onAnswer={answerOffer} />}
    </div>
  )
}

function Modal({ title, children, onClose, wide }) {
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return <div className={styles.modalWrap} onClick={onClose}><div className={`${styles.modal} ${wide ? styles.wide : ''}`} onClick={e => e.stopPropagation()}><div className={styles.mhead}><h2>{title}</h2><button onClick={onClose} aria-label="Close">✕</button></div>{children}</div></div>
}

function MiniMap({ G, hud, save, big }) {
  const m = G?.map(); if (!m || (hud && hud.region && hud.region !== 'city' && !big)) return null
  const S = m.B * m.N
  const col = (k) => (k === 'park' ? '#1e6a32' : k === 'homes' || k === 'laundry' || k === 'cozy' ? '#5a4a6a' : k === 'docks' || k === 'warehouse' ? '#4a3a30' : k?.startsWith('shop') ? '#3a2a5a' : k === 'tower' ? '#ff3ad8' : k === 'haunted' ? '#2a2420' : '#2a2a40')
  const ICON = { pizza: '🍕', gear: '🛒', outfits: '👕', diner: '🌭', cars: '🚗', homes: '🏠', clinic: '🏥', bots: '🤖', arcade: '🕹️', haunted: '🏚️', lobby: '🛗', tiny: '🛏️', cozy: '🏡', junk: '🔧', cave: '🕳️', manhole: '⚫' }
  const view = big ? `-240 -20 ${S + 400} ${S + 40}` : `${hud.x - 70} ${hud.z - 70} 140 140`
  return (
    <svg className={big ? styles.bigMap : styles.minimap} viewBox={view}>
      <rect x={-240} y={-40} width={S + 320} height={S + 80} fill="#1e4a2a" />
      <circle cx={-120} cy={120} r={24} fill="#2a6ab8" /><text x={-83} y={258} fontSize="12" textAnchor="middle">🛖</text><text x={-90} y={44} fontSize="12" textAnchor="middle">🐴</text><text x={-190} y={300} fontSize="12" textAnchor="middle">⛰️</text>
      <text x={S + 125} y={64} fontSize="12" textAnchor="middle">🗼</text><text x={S + 100} y={232} fontSize="12" textAnchor="middle">⚓</text>
      <rect x={S + 5} y={-40} width={200} height={S + 80} fill="#103a6a" />
      <rect x={-5} y={-5} width={S + 10} height={S + 10} fill="#18181e" />
      {Array.from({ length: m.N * m.N }, (_, n) => { const i = n % m.N, j = Math.floor(n / m.N); return <rect key={n} x={i * m.B + 5} y={j * m.B + 5} width={m.B - 10} height={m.B - 10} fill={col(m.KIND[i + ',' + j])} rx="2" /> })}
      {m.doors.filter(d => ICON[d.id]).map(d => <text key={d.id} x={d.x} y={d.z} fontSize={big ? 12 : 10} textAnchor="middle" dominantBaseline="middle">{ICON[d.id]}{big && save.house === d.id ? '⭐' : ''}</text>)}
      {hud && <g transform={`translate(${hud.x} ${hud.z}) rotate(${180 - hud.heading * 180 / Math.PI})`}><path d={big ? 'M0 -9 L6 6 L0 3 L-6 6 Z' : 'M0 -6 L4 4 L0 2 L-4 4 Z'} fill="#ffd23f" stroke="#000" strokeWidth="1" /></g>}
    </svg>
  )
}

function Phone({ save, act, G, onClose, onQuit, online, tab0 }) {
  const [tab, setTab] = useState(tab0 || 'map')
  const [code, setCode] = useState('')
  const [muted, setMute] = useState(isMuted())
  const [hud, setHud] = useState(null)
  useEffect(() => { G && setHud(G.debug ? { x: G.debug.P.x, z: G.debug.P.z, heading: G.debug.P.car ? G.debug.P.car.yaw : G.debug.P.yaw + Math.PI } : null) }, [G])
  const s = save
  const TABS = [['map', '🗺️ Map'], ['jobs', '💼 Jobs'], ['bag', '🎒 Bag'], ['machines', '🔧 Machines'], ['online', '🌐 Online'], ['friends', '🤝 Friends'], ['life', '📉 My life'], ['codes', '🕹️ Codes'], ['settings', '⚙️']]
  return (
    <Modal title="📱 Your phone" onClose={onClose} wide>
      <div className={styles.tabs}>{TABS.map(([k, l]) => <button key={k} className={tab === k ? styles.on : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'map' && <><QuickTravel G={G} act={act} onClose={onClose} /><MiniMap G={G} hud={hud} save={s} big /><p className={styles.muted}>🍕 pizza jobs · 🛒 gear · 👕 outfits · 🌭 food · 🚗 cars · 🏠 houses · 🏥 clinic · 🤖 Safety Bot HQ · 🛗 Glowspire Tower (the pink one, the tallest in town)</p></>}
      {tab === 'jobs' && <div className={styles.list}>
        {Object.entries(JOBS).map(([k, J]) => <div key={k} className={styles.line}><span className={styles.big2}>{J.emoji}</span><div><b>{J.name}</b><small>{J.desc}</small></div><button onClick={() => { act('job', k); onClose() }}>{k === 'pizza' ? 'Go to Pizza Planet' : 'Start'}</button></div>)}
        <p className={styles.muted}>Pizza jobs start at Pizza Planet on Main Street (walk in and press E). Finished jobs: {s.stats.jobs}.</p>
        <button className={styles.ghostBtn} onClick={() => { act('quitJob'); onClose() }}>🚪 Quit my current job</button>
      </div>}
      {tab === 'online' && online}
      {tab === 'bag' && <div className={styles.list}>
        <p className={styles.muted}>🔩 {s.parts} parts · 🗝️ {s.keys}/5 keys · 🧠 {['haunted', 'ship', 'under'].filter(k => s.memories[k]).length}/3 memories · 🎟️ {s.tickets} tickets · 🍌 {s.traps.banana} · 🕸️ {s.traps.net}{s.items.rod ? ' · 🎣 rod' : ''}</p>
        <h3>🍲 Food you cooked</h3>
        {Object.entries(s.bag.meals).filter(([, n]) => n > 0).length ? Object.entries(s.bag.meals).filter(([, n]) => n > 0).map(([id, n]) => <div key={id} className={styles.line}><span className={styles.big2}>{RECIPES[id].emoji}</span><div><b>{RECIPES[id].name} ×{n}</b><small>Heals {RECIPES[id].heal}</small></div><button onClick={() => act('eatMeal', id)}>Eat</button></div>) : <p className={styles.muted}>Nothing yet. Cook at the campfire by the forest cabin, or in your house.</p>}
        <h3>🐟 Fish and 🥕 crops</h3>
        <p className={styles.muted}>{[...Object.entries(s.bag.fish).filter(([, n]) => n > 0).map(([id, n]) => `${fishInfo(id).emoji} ${fishInfo(id).name} ×${n}`), ...Object.entries(s.bag.crops).filter(([, n]) => n > 0).map(([id, n]) => `${CROPS[id].emoji} ${CROPS[id].name} ×${n}`)].join(' · ') || 'Empty.'}</p>
      </div>}
      {tab === 'machines' && <div className={styles.list}>
        {Object.entries(MACHINES).map(([id, M]) => <div key={id} className={styles.line}><span className={styles.big2}>{M.emoji}</span><div><b>{M.name}</b><small>{s.machines[id] ? M.desc : `Not built yet. The Junkyard needs ${M.parts} parts.`}</small></div>{(id === 'hover' || id === 'sub') && s.machines[id] && <button onClick={() => { act('summon', id); onClose() }}>{id === 'sub' ? 'Send to the pier' : 'Call it'}</button>}</div>)}
        <p className={styles.muted}>You have 🔩 {s.parts} parts. Find glowing blue bolts on rooftops, in the forest, on the sea floor, in the caves and in the old house.</p>
      </div>}
      {tab === 'friends' && <div className={styles.list}>
        {Object.entries(s.friends).length ? Object.entries(s.friends).map(([id, f]) => <div key={id} className={styles.line}><span className={styles.big2}>🙂</span><div><b>{f.name}</b><small>Your friend. Call them and they'll come and hang out (and help you in a fight).</small></div><button onClick={() => { act('callFriend', id); onClose() }}>📞 Call</button></div>) : <p className={styles.muted}>No friends yet. Walk up to people, press E, and be nice. Say hi, tell jokes, give them a few dollars. When they like you enough, ask to be friends.</p>}
      </div>}
      {tab === 'life' && <div className={styles.list}>
        <div className={styles.ruinHead}><b>{ruinPct(s)}%</b><span>of your life is ruined</span></div>
        <div className={styles.skills}>{Object.entries(SKILLS).map(([k, K]) => <div key={k}><span>{K.emoji}</span><b>{K.name}</b><small>level {level(s.xp[k])}</small></div>)}</div>
        <h3>📉 Ways to ruin your life</h3>
        <div className={styles.ruins}>{RUIN.filter(r => !r.good).map(r => <div key={r.id} className={s.ruin[r.id] ? styles.done : ''}><span>{s.ruin[r.id] ? r.emoji : '❔'}</span><b>{r.name}</b><small>{r.desc}</small></div>)}</div>
        <h3>🌟 Or… fix it</h3>
        <div className={styles.ruins}>{RUIN.filter(r => r.good).map(r => <div key={r.id} className={s.ruin[r.id] ? styles.done : ''}><span>{s.ruin[r.id] ? r.emoji : '❔'}</span><b>{r.name}</b><small>{r.desc}</small></div>)}</div>
        <p className={styles.muted}>Day {s.day} · {s.stats.jobs} jobs · {s.stats.crashes} crashes · {s.stats.hotdogs} hot dogs · became a ghost {s.stats.ghosts} times · {s.house ? `lives in the ${HOUSES[s.house].name}` : 'sleeps in an alley'}</p>
      </div>}
      {tab === 'codes' && <div className={styles.list}>
        <p className={styles.muted}>Somebody said that if you type the right words into your phone, weird stuff happens. People around town might know some…</p>
        <form className={styles.row} onSubmit={(e) => { e.preventDefault(); if (act('cheat', code)) setCode('') }}><input id="cheat-code" className={styles.input} value={code} onChange={e => setCode(e.target.value)} placeholder="TYPE A CODE" maxLength={14} /><button>Enter</button></form>
        {Object.keys(s.cheats).filter(k => k !== 'CHEATER').length > 0 && <p>Codes you found: {Object.keys(s.cheats).filter(k => k !== 'CHEATER').map(k => <span key={k} className={styles.chip}>{k} {s.cheats[k] ? 'on' : 'off'}</span>)}</p>}
        <details><summary>Stuck? A few codes to start</summary><p className={styles.muted}>MOONJUMP · BIGHEADS · ZOOMZOOM · There are more…</p></details>
      </div>}
      {tab === 'settings' && <div className={styles.list}>
        <button onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
        <button onClick={onQuit}>💾 Save and go to the title screen</button>
        <Link className={styles.ghostBtn} to="/">← Back to the GameHub</Link>
      </div>}
    </Modal>
  )
}

function QuickTravel({ G, act, onClose }) {
  const list = G?.places() || []
  const open = list.filter(p => p.open), locked = list.length - open.length
  return <div className={styles.list}>
    <h3>🚀 Quick travel</h3>
    <div className={styles.travel}>{open.map(p => <button key={p.id} onClick={() => { act('travel', p.id); onClose() }}>{p.name}</button>)}</div>
    {locked > 0 && <p className={styles.muted}>{locked} more place{locked > 1 ? 's' : ''} to discover. Go somewhere new and it gets added here.</p>}
  </div>
}

function Talk({ ped, onPick, onClose }) {
  const used = ped.used || []
  return (
    <Modal title={ped.friend ? `🙂 ${ped.name}` : '🧍 Someone in Glow City'} onClose={onClose}>
      <p className={styles.quote}>“{ped.line.replace(/^"|"$/g, '')}”</p>
      <div className={styles.choices}>
        {[['hi', '👋 Say hi'], ['joke', '😂 Tell a joke'], ['gift', '🎁 Give them $5'], ['friend', ped.friend ? null : '🤝 Want to be friends?'], ['follow', ped.friend ? '🚶 Come with me' : null], ['stay', ped.friend ? '✋ Wait here' : null], ['prank', '😜 Prank them'], ['rude', '🙄 Be rude']].filter(x => x[1]).map(([k, l]) => <button key={k} disabled={used.includes(k) && k !== 'gift'} className={k === 'prank' || k === 'rude' ? styles.bad : ''} onClick={() => onPick(k)}>{l}</button>)}
        <button className={styles.ghostBtn} onClick={() => onPick('bye')}>Bye</button>
      </div>
      <p className={styles.muted}>Nice things make people like you. Mean things make them mad, and mad people come after you.</p>
    </Modal>
  )
}

function Shop({ shop, save, act, onClose }) {
  const s = save
  const [slot, setSlot] = useState('mask')
  if (shop === 'pizza') return <Modal title="🍕 Pizza Planet" onClose={onClose}><p className={styles.quote}>“You there, with the mask! Need work? Take this pizza to the house with the orange light. Hurry, before it gets cold!”</p><button className={styles.bigBtn} onClick={() => { act('job', 'pizza'); onClose() }}>🍕 Start a delivery</button><p className={styles.muted}>Faster deliveries get bigger tips. Taxi and window-cleaning jobs are on your phone.</p></Modal>
  if (shop === 'junk') return <Junk save={s} act={act} onClose={onClose} />
  if (shop === 'gear') return <Modal title="🛒 Bonk & Blast" onClose={onClose}>
    <p className={styles.muted}>“All our gear is 100% soft. Bonk responsibly!”</p>
    <div className={styles.list}>{Object.entries(ITEMS).filter(([k]) => k !== 'fists').map(([k, I]) => <div key={k} className={styles.line}><span className={styles.big2}>{I.emoji}</span><div><b>{I.name}</b><small>{I.desc}{I.each ? ` You have ${s.traps[k]}.` : ''}</small></div><button onClick={() => act('buyItem', k)}>{!I.each && s.items[k] ? (s.equipped === k ? 'Holding' : 'Hold') : `$${I.price}`}</button></div>)}</div>
  </Modal>
  if (shop === 'outfits') return <Modal title="👕 Masks & More" onClose={onClose}>
    <p className={styles.muted}>“Your mask won't come off? Let's at least make it look good.” (A new mask also makes the Safety Bots forget your face!)</p>
    <div className={styles.tabs}>{['mask', 'jacket', 'hat'].map(k => <button key={k} className={slot === k ? styles.on : ''} onClick={() => setSlot(k)}>{{ mask: '🎭 Masks', jacket: '🧥 Jackets', hat: '🎩 Hats' }[k]}</button>)}</div>
    <div className={styles.grid}>{Object.entries(OUTFITS[slot]).filter(([k, O]) => !O.hidden || s.owned[slot + ':' + k]).map(([k, O]) => { const own = s.owned[slot + ':' + k], on = s.outfit[slot] === k; return <button key={k} className={`${styles.tile} ${on ? styles.on : ''}`} onClick={() => act('buyOutfit', { slot, id: k })}><i style={{ background: O.color ? (typeof O.color === 'number' ? '#' + O.color.toString(16).padStart(6, '0') : O.color) : '#444' }} /><b>{O.name}</b><small>{on ? 'Wearing' : own ? 'Wear' : `$${O.price}`}</small></button> })}</div>
  </Modal>
  if (shop === 'diner') return <Modal title="🌭 Dog Gone Diner" onClose={onClose}>
    <div className={styles.list}>{Object.entries(FOOD).map(([k, F]) => <div key={k} className={styles.line}><span className={styles.big2}>{F.emoji}</span><div><b>{F.name}</b><small>Heals {F.heal}. {F.desc || ''}</small></div><button onClick={() => act('eat', k)}>${F.price}</button></div>)}</div>
    <p className={styles.muted}>Hot dogs eaten: {s.stats.hotdogs}. (The cook is starting to worry about you.)</p>
    <SellList save={s} act={act} />
  </Modal>
  if (shop === 'cars') return <Modal title="🚗 Wheel Deals" onClose={onClose}>
    <div className={styles.list}>{Object.entries(CARS).map(([k, Cr]) => <div key={k} className={styles.line}><span className={styles.swatch} style={{ background: '#' + Cr.color.toString(16).padStart(6, '0') }} /><div><b>{Cr.name}</b><small>{Cr.desc} Top speed {Math.round(Cr.speed * 3.6)} km/h.</small></div><button onClick={() => { act('buyCar', k); onClose() }}>{s.cars.includes(k) ? 'Bring it here' : `$${Cr.price.toLocaleString()}`}</button></div>)}</div>
    <p className={styles.muted}>Your own car never counts as "borrowing". Bring it home and it'll be in your garage.</p>
  </Modal>
  if (shop === 'homes') return <Modal title="🏠 Home Sweet Home" onClose={onClose}>
    <div className={styles.list}>{Object.entries(HOUSES).map(([k, H]) => <div key={k} className={styles.line}><span className={styles.big2}>{H.emoji}</span><div><b>{H.name}</b><small>{H.desc}</small></div><button disabled={s.house === k} onClick={() => act('buyHouse', k)}>{s.house === k ? 'Yours' : `$${H.price.toLocaleString()}`}</button></div>)}</div>
    <p className={styles.muted}>Your home is where you sleep (it saves the game and skips to morning), change clothes and keep your cars.</p>
  </Modal>
  if (shop === 'clinic') { const pol = s.insurance ? INSURANCE[s.insurance.plan] : null; return <Modal title="🏥 Glow Clinic" onClose={onClose}>
    <p className={styles.quote}>“Bonked again? Have a seat.”</p>
    <button className={styles.bigBtn} onClick={() => act('heal')}>❤️ Heal all the way ($10)</button>
    <h3>🛡️ Insurance: get hurt, get paid</h3>
    {pol ? <p>You have the <b>{pol.emoji} {pol.name}</b>, forever. It has paid you ${s.stats.insPaid || 0} so far. You can switch to a different plan any time.</p> : <p className={styles.muted}>Falls, punches, bear hugs, car crashes: every time you get hurt, insurance pays you money.</p>}
    <div className={styles.list}>{Object.entries(INSURANCE).map(([k, I]) => <div key={k} className={styles.line}><span className={styles.big2}>{I.emoji}</span><div><b>{I.name} · lasts forever</b><small>{I.desc} Pays up to ${I.cap} a day.</small></div><button disabled={s.insurance?.plan === k} onClick={() => act('insure', k)}>{s.insurance?.plan === k ? 'Yours ✓' : `$${I.price}`}</button></div>)}</div>
    <p className={styles.muted}>If you ever turn into a ghost, this is where you'll float out of. Find your body to come back.</p>
  </Modal> }
  if (shop === 'bots') return <Modal title="🤖 Safety Bot HQ" onClose={onClose}><p className={styles.quote}>“Hello, citizen! We keep Glow City safe and calm. Mostly calm.”</p><button className={styles.bigBtn} onClick={() => act('fine')}>Pay my fine (${15 * s.chaos})</button><p className={styles.muted}>Chaos stars go away if the bots lose you for a while, if you change your mask, if you sleep, or if you pay here.</p></Modal>
  return null
}

function House({ save, act, onClose, onCook }) {
  const H = HOUSES[save.house]
  return <Modal title={`${H.emoji} Your ${H.name}`} onClose={onClose}>
    <p className={styles.muted}>{H.desc}</p>
    <div className={styles.list}>
      <button className={styles.bigBtn} onClick={() => { act('sleep'); onClose() }}>😴 Sleep until morning (saves the game)</button>
      <button onClick={() => onCook()}>🍳 Cook in the kitchen</button>
      <h3>🚗 Garage</h3>
      {save.cars.length ? <div className={styles.row}>{save.cars.map(k => <button key={k} onClick={() => { act('garage', k); onClose() }}>{CARS[k].name}</button>)}</div> : <p className={styles.muted}>No cars yet. Wheel Deals on Main Street sells them.</p>}
      <h3>🎭 Wardrobe</h3>
      <div className={styles.row}>{['mask', 'jacket', 'hat'].flatMap(slot => Object.keys(OUTFITS[slot]).filter(k => save.owned[slot + ':' + k]).map(k => <button key={slot + k} className={save.outfit[slot] === k ? styles.on : ''} onClick={() => act('buyOutfit', { slot, id: k })}>{OUTFITS[slot][k].name}</button>))}</div>
    </div>
  </Modal>
}
