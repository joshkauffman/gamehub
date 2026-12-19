// ── The Obvious Minecraft Knockoff — worlds & saving ───────────────────
// Many worlds, each saved in localStorage: a small list of world info,
// plus one save per world holding the player and ONLY the chunks you've
// changed (everything else regrows from the seed). Chunks are squeezed
// with run-length encoding first. Everything is wrapped in try/catch —
// a broken or full save should never crash the game.
import { SIZE_Y, CHUNK } from './voxelWorld.js'

const LIST_KEY = 'omk:worlds'
const WORLD_KEY = (id) => 'omk:world:' + id
const SETTINGS_KEY = 'omk:settings'
const DEFAULT_MODS_KEY = 'omk:defaultMods'
const LEGACY_KEY = 'obvious-minecraft-knockoff:save-v1'

export function bytesToBase64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s) }
export function base64ToBytes(b64) { const s = atob(b64), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out }
// run-length encoding: [count, value] pairs (count 1..255)
export function rleEncode(bytes) {
  const out = []
  for (let i = 0; i < bytes.length;) { const v = bytes[i]; let n = 1; while (i + n < bytes.length && bytes[i + n] === v && n < 255) n++; out.push(n, v); i += n }
  return Uint8Array.from(out)
}
export function rleDecode(enc, size) {
  const out = new Uint8Array(size); let o = 0
  for (let i = 0; i + 1 < enc.length && o < size; i += 2) { out.fill(enc[i + 1], o, Math.min(size, o + enc[i])); o += enc[i] }
  return out
}
const CHUNK_BYTES = CHUNK * SIZE_Y * CHUNK

const read = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback } catch { return fallback } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export function listWorlds() { const l = read(LIST_KEY, []); return Array.isArray(l) ? l.sort((a, b) => (b.played || 0) - (a.played || 0)) : [] }
export function saveWorldMeta(meta) { const l = listWorlds().filter(w => w.id !== meta.id); l.push(meta); write(LIST_KEY, l) }
export function deleteWorld(id) { write(LIST_KEY, listWorlds().filter(w => w.id !== id)); try { localStorage.removeItem(WORLD_KEY(id)) } catch { /* ignore */ } }
export const newWorldId = () => 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36)

// state: { player, yaw, pitch, inventory, selected, hp, timeOfDay, flying }
export function saveWorldData(id, world, state) {
  const chunks = {}
  for (const k of world.modified) { const c = world.chunks.get(k); if (c) chunks[k] = bytesToBase64(rleEncode(c)) }
  return write(WORLD_KEY(id), { v: 2, ...state, chunks })
}
// returns { state, chunks: Map(key → Uint8Array) } or null
export function loadWorldData(id) {
  const d = read(WORLD_KEY(id), null)
  if (!d || d.v !== 2) return null
  const chunks = new Map()
  for (const [k, b64] of Object.entries(d.chunks || {})) { try { chunks.set(k, rleDecode(base64ToBytes(b64), CHUNK_BYTES)) } catch { /* skip a broken chunk */ } }
  const { chunks: _c, ...state } = d
  void _c
  return { state, chunks }
}

export const DEFAULT_SETTINGS = { renderDistance: 4, fov: 72, sensitivity: 1, shadows: true }
export function loadSettings() { return { ...DEFAULT_SETTINGS, ...read(SETTINGS_KEY, {}) } }
export function saveSettings(s) { write(SETTINGS_KEY, s) }
export function loadDefaultMods() { return read(DEFAULT_MODS_KEY, {}) }
export function saveDefaultMods(m) { write(DEFAULT_MODS_KEY, m) }

// The old single 64×28×64 world (before endless worlds): if it's there,
// turn it into a normal world called "My Old World" (once). Its blocks are
// copied into the new chunks, raised up to roughly the new ground level.
export const LEGACY_LIFT = 12
export function importLegacyWorld() {
  let raw
  try { raw = localStorage.getItem(LEGACY_KEY) } catch { return null }
  if (!raw || read('omk:legacyImported', false)) return null
  let d
  try { d = JSON.parse(raw) } catch { return null }
  if (!d || d.v !== 1 || !d.blocks) return null
  let blocks
  try { blocks = base64ToBytes(d.blocks) } catch { return null }
  const SX = d.sizeX, SY = d.sizeY, SZ = d.sizeZ
  if (blocks.length !== SX * SY * SZ) return null
  return {
    seed: 1337, sizes: [SX, SY, SZ], blocks,
    state: { player: d.player ? { ...d.player, y: d.player.y + LEGACY_LIFT } : null, inventory: d.inventory || {}, selected: d.selected || 0, hp: d.hp ?? 10, timeOfDay: d.timeOfDay || 10 },
    done: () => write('omk:legacyImported', true),
  }
}
