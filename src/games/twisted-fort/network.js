// ── Twisted Fort — online play with a room code ─────────────────────────
// Same approach as Kaboom Corral: PeerJS's free public broker only does
// the handshake; then the two computers talk directly. The host runs the
// one real game (engine.js) and sends snapshots; the guest sends inputs.
import Peer from 'peerjs'

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I — easy to read out loud
const PREFIX = 'twisted-fort-'
function randomCode(len = 4) {
  let s = ''
  for (let i = 0; i < len; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return s
}

export function hostRoom({ onReady, onJoin, onLeave, onMessage, onError }) {
  let peer = null
  let conn = null
  function attempt(retries) {
    const code = randomCode()
    const p = new Peer(PREFIX + code)
    p.on('open', () => { peer = p; onReady(code) })
    p.on('error', (err) => {
      if (err.type === 'unavailable-id' && retries > 0) { p.destroy(); attempt(retries - 1); return }
      onError?.(err)
    })
    p.on('connection', (c) => {
      if (conn) { c.on('open', () => { c.send({ type: 'full' }); setTimeout(() => c.close(), 200) }); return } // 2 players max
      c.on('open', () => { conn = c; onJoin(c.peer) })
      c.on('data', (d) => onMessage(d))
      c.on('close', () => { if (conn === c) { conn = null; onLeave() } })
    })
    peer = p
  }
  attempt(3)
  return {
    send(msg) { if (conn?.open) conn.send(msg) },
    hasGuest() { return !!conn },
    destroy() { conn?.close(); peer?.destroy() },
  }
}

export function joinRoom(code, { onOpen, onMessage, onClose, onError }) {
  const peer = new Peer()
  let conn = null
  peer.on('open', () => {
    conn = peer.connect(PREFIX + code.trim().toUpperCase(), { reliable: true })
    conn.on('open', () => onOpen())
    conn.on('data', (d) => onMessage(d))
    conn.on('close', () => onClose())
  })
  peer.on('error', (err) => onError?.(err))
  return {
    send(msg) { if (conn?.open) conn.send(msg) },
    destroy() { conn?.close(); peer.destroy() },
  }
}
