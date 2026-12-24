// ── Dungeon Crawler Max: Free Roam online: room codes ──
// PeerJS's free broker only does the handshake; then everyone talks
// peer-to-peer. The host relays: guests send to the host, and the host passes
// messages on to everyone else.
import Peer from 'peerjs'

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const PREFIX = 'dcfr-room-'
const code4 = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')

export function hostRoom({ onReady, onJoin, onLeave, onMessage, onError }) {
  const conns = new Map()
  let peer = null
  const listeners = new Set([onMessage])
  const attempt = (left) => {
    const code = code4(), p = new Peer(PREFIX + code)
    p.on('open', () => { peer = p; onReady(code) })
    p.on('error', (e) => { if (e.type === 'unavailable-id' && left > 0) { p.destroy(); attempt(left - 1) } else onError?.(e) })
    p.on('connection', (c) => {
      c.on('open', () => { conns.set(c.peer, c); onJoin?.(c.peer) })
      c.on('data', (m) => {
        if (!m || typeof m !== 'object') return
        const msg = { ...m, from: c.peer }
        if (msg.to && msg.to !== 'host') { conns.get(msg.to)?.send(msg); return }
        if (!msg.to) for (const [id, o] of conns) if (id !== c.peer) o.send(msg)
        for (const l of listeners) l?.(msg)
      })
      c.on('close', () => { conns.delete(c.peer); onLeave?.(c.peer); for (const o of conns.values()) o.send({ t: 'gone', from: c.peer }); for (const l of listeners) l?.({ t: 'gone', from: c.peer }) })
    })
    peer = p
  }
  attempt(3)
  return {
    id: 'host', isHost: true,
    send(m) { const msg = { ...m, from: 'host' }; if (m.to) conns.get(m.to)?.send(msg); else for (const o of conns.values()) o.send(msg) },
    listen(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    count: () => conns.size,
    close() { for (const c of conns.values()) c.close(); peer?.destroy() },
  }
}

export function joinRoom(code, { onOpen, onMessage, onClose, onError }) {
  const peer = new Peer()
  let conn = null, me = null
  const listeners = new Set([onMessage])
  peer.on('open', (id) => {
    me = id
    conn = peer.connect(PREFIX + String(code).trim().toUpperCase(), { reliable: true })
    conn.on('open', () => onOpen?.(id))
    conn.on('data', (m) => { if (m && typeof m === 'object') for (const l of listeners) l?.(m) })
    conn.on('close', () => onClose?.())
  })
  peer.on('error', (e) => onError?.(e))
  return {
    get id() { return me }, isHost: false,
    send(m) { conn?.send({ ...m, from: me }) },
    listen(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    count: () => 1,
    close() { conn?.close(); peer.destroy() },
  }
}
