// ── Into the Deep: the LOOK of each part, chosen by the player ──
// (the starting choices are the looks each part was built with)
const KEY = 'intothedeep-looks'
export const LOOK_OPTIONS = { normal: { name: 'Normal', icon: '🖍️' }, pixel: { name: 'Pixelated', icon: '👾' }, glow: { name: 'Glowing', icon: '✨' }, neon: { name: 'Starry neon', icon: '🌌' } }
export const LOOK_3D = { chunky: { name: '3D, chunky pixels', icon: '🧊' }, smooth: { name: '3D, smooth', icon: '🏔️' } }
export const PART_NAMES = { 1: 'Part 1: the Garden & the Caves', 2: 'Part 2: the Gear City', 3: 'Part 3: the Mountain & the Sky (3D)', 4: 'Part 4: the Volcano & the Sea', 5: 'Part 5: the Twisted Stars & the finale' }
export const DEFAULT_LOOKS = { 1: 'normal', 2: 'pixel', 3: 'chunky', 4: 'glow', 5: 'neon' }
export function getLooks() { try { return { ...DEFAULT_LOOKS, ...(JSON.parse(localStorage.getItem(KEY)) || {}) } } catch { return { ...DEFAULT_LOOKS } } }
export function saveLooks(l) { try { localStorage.setItem(KEY, JSON.stringify(l)) } catch { /* full */ } }
