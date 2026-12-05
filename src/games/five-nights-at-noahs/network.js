// ── 5 Nights at Noah's — online play with a room code ──────────────────
// Same approach as Twisted Fort / Kaboom Corral: PeerJS's free public
// broker only does the handshake, then the computers talk directly. Up to
// 4 players. The host runs Noah and the books and sends snapshots; each
// player moves their own character and sends where they are.
import Peer from 'peerjs'

export const MAX_PLAYERS = 4
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I — easy to read out loud
const PREFIX = 'five-nights-at-noahs-'
function randomCode(len = 4) {
  let s = ''
  for (let i = 0; i < len; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return s
}

export function hostRoom({ onReady, onJoin, onLeave, onMessage, onError }) {
  let peer = null
  const conns = new Map() // peerId -> DataConnection
  function attempt(retries) {
    const code = randomCode()
    const p = new Peer(PREFIX + code)
    p.on('open', () => { peer = p; onReady(code) })
    p.on('error', (err) => {
      if (err.type === 'unavailable-id' && retries > 0) { p.destroy(); attempt(retries - 1); return }
      onError?.(err)
    })
    p.on('connection', (c) => {
      c.on('open', () => {
        if (conns.size >= MAX_PLAYERS - 1) { c.send({ type: 'full' }); setTimeout(() => c.close(), 200); return }
        conns.set(c.peer, c)
        onJoin(c.peer)
      })
      c.on('data', (d) => onMessage(c.peer, d))
      c.on('close', () => { if (conns.delete(c.peer)) onLeave(c.peer) })
    })
    peer = p
  }
  attempt(3)
  return {
    broadcast(msg) { for (const c of conns.values()) if (c.open) c.send(msg) },
    sendTo(id, msg) { const c = conns.get(id); if (c?.open) c.send(msg) },
    kick(id) { conns.get(id)?.close() },
    destroy() { for (const c of conns.values()) c.close(); peer?.destroy() },
  }
}

export function joinRoom(code, { onOpen, onMessage, onClose, onError }) {
  const peer = new Peer()
  let conn = null
  peer.on('open', (myId) => {
    conn = peer.connect(PREFIX + code.trim().toUpperCase(), { reliable: true })
    conn.on('open', () => onOpen(myId))
    conn.on('data', (d) => onMessage(d))
    conn.on('close', () => onClose())
  })
  peer.on('error', (err) => onError?.(err))
  return {
    send(msg) { if (conn?.open) conn.send(msg) },
    destroy() { conn?.close(); peer.destroy() },
  }
}
