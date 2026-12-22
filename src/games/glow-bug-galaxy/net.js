// ── Glow Bug Galaxy: room codes (play with friends online) ───────────────
// Like the other GameHub online games: PeerJS's free broker only does the
// handshake, then everyone talks peer-to-peer. The host relays: guests send
// to the host, and the host passes messages on (to everyone, or to one player).
import Peer from 'peerjs'

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const PREFIX = 'glowbug-galaxy-'
const code4 = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')

// onMessage(msg): msg.from is who sent it
export function hostRoom({ onReady, onJoin, onLeave, onMessage, onError }) {
  const conns = new Map()
  let peer = null
  const attempt = (left) => {
    const code = code4(), p = new Peer(PREFIX + code)
    p.on('open', () => { peer = p; onReady(code) })
    p.on('error', (e) => { if (e.type === 'unavailable-id' && left > 0) { p.destroy(); attempt(left - 1) } else onError?.(e) })
    p.on('connection', (c) => {
      c.on('open', () => { conns.set(c.peer, c); onJoin?.(c.peer) })
      c.on('data', (m) => {
        if (!m || typeof m !== 'object') return
        const msg = { ...m, from: c.peer }
        if (msg.to && msg.to !== 'host') { conns.get(msg.to)?.send(msg); return } // pass it on to one player
        if (!msg.to) for (const [id, o] of conns) if (id !== c.peer) o.send(msg) // pass it on to everyone else
        onMessage(msg)
      })
      c.on('close', () => { conns.delete(c.peer); onLeave?.(c.peer); for (const o of conns.values()) o.send({ t: 'gone', from: c.peer }) })
    })
    peer = p
  }
  attempt(3)
  return {
    id: 'host',
    send(m) { const msg = { ...m, from: 'host' }; if (m.to) conns.get(m.to)?.send(msg); else for (const o of conns.values()) o.send(msg) },
    count: () => conns.size,
    close() { for (const c of conns.values()) c.close(); peer?.destroy() },
  }
}
export function joinRoom(code, { onOpen, onMessage, onClose, onError }) {
  const peer = new Peer()
  let conn = null, me = null
  peer.on('open', (id) => {
    me = id
    conn = peer.connect(PREFIX + String(code).trim().toUpperCase(), { reliable: true })
    conn.on('open', () => onOpen?.(id))
    conn.on('data', (m) => { if (m && typeof m === 'object') onMessage(m) })
    conn.on('close', () => onClose?.())
  })
  peer.on('error', (e) => onError?.(e))
  return {
    get id() { return me },
    send(m) { conn?.send(m) },
    count: () => 1,
    close() { conn?.close(); peer.destroy() },
  }
}
