// ── The Blacksmith's Apprentice: the 3D world (first person) ──
// You walk around Highwall and most places (WASD / arrows, drag to look). Your forge has a furnace,
// anvil, quench barrel, grindstone, workbench, display rack and a door.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ITEMS, METALS, GEMS } from './data.js'
import { buildTown, buildTunnels } from './town.js'

const lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o })
const M = (g, m) => new THREE.Mesh(g, typeof m === 'number' ? lam(m) : m)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const box = (w, h, d, c) => M(new THREE.BoxGeometry(w, h, d), c)
const cyl = (r1, r2, h, c, s = 10) => M(new THREE.CylinderGeometry(r1, r2, h, s), c)
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } return t }
const emojiTexCache = new Map()
function emojiSprite(e, s = 1) {
  if (!emojiTexCache.has(e)) emojiTexCache.set(e, canvasTex(128, 128, (g) => { g.font = '100px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 72) }))
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTexCache.get(e), transparent: true }))
  sp.scale.setScalar(s)
  return sp
}
// what colour hot metal glows: 0 cold → dull red → orange → yellow → white
export function heatColor(t) {
  const stops = [[0, 0x000000], [0.3, 0x5a0a00], [0.45, 0xb82a00], [0.6, 0xff6a10], [0.75, 0xffb030], [0.88, 0xffe890], [1, 0xffffff]]
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]); return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k) }
  return new THREE.Color(0xffffff)
}
// wood planks, stone, bricks
const woodTex = canvasTex(128, 128, (g) => { g.fillStyle = '#6a4a2e'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) { g.fillStyle = y % 32 ? '#5e4128' : '#73502f'; g.fillRect(0, y, 128, 15); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y + 15, 128, 1) } for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(30,15,5,0.25)'; g.fillRect(Math.random() * 128, Math.random() * 128, 18, 1) } }, [4, 4])
const stoneTex = canvasTex(128, 128, (g) => { g.fillStyle = '#5a5654'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 32) for (let x = (y / 32 % 2) * 24; x < 128 + 48; x += 48) { const v = Math.random() * 24; g.fillStyle = `rgb(${80 + v},${76 + v},${72 + v})`; g.fillRect(x - 46, y + 2, 44, 28) } }, [3, 2])
const brickTex = canvasTex(64, 64, (g) => { g.fillStyle = '#4a2a22'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 16) for (let x = (y / 16 % 2) * 16; x < 80; x += 32) { g.fillStyle = `rgb(${130 + Math.random() * 30},${58 + Math.random() * 15},${42})`; g.fillRect(x - 30, y + 1, 29, 14) } }, [2, 2])
const patternTex = canvasTex(256, 32, (g) => { g.fillStyle = '#8a92a0'; g.fillRect(0, 0, 256, 32); g.strokeStyle = 'rgba(40,46,56,0.6)'; g.lineWidth = 2; for (let k = 0; k < 10; k++) { g.beginPath(); for (let x = 0; x <= 256; x += 4) g.lineTo(x, (k * 3.5) + Math.sin(x / 14 + k) * 4); g.stroke() } })

// ── a piece of work, built from its item, metal and how far along it is ──
export function buildItem(itemId, metalId, o = {}) {
  const I = ITEMS[itemId], Mt = METALS[metalId] || METALS.iron
  const p = o.progress ?? 1
  const polish = o.polish ?? 0.5
  const metal = new THREE.MeshStandardMaterial({ color: Mt.color, metalness: 0.85, roughness: 0.55 - polish * 0.4, emissive: 0x000000 })
  if (metalId === 'pattern') { metal.map = patternTex }
  if (metalId === 'adamantium') { metal.emissive.setHex(0x0a3a34); metal.emissiveIntensity = 0.6 }
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a4428, roughness: 0.8 })
  const leather = new THREE.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.9 })
  const g = new THREE.Group()
  g.userData.metal = metal
  const hilt = o.hilt
  const gemMesh = (s = 0.03) => { const G = GEMS[o.gem]; const m = new THREE.Mesh(new THREE.OctahedronGeometry(s), new THREE.MeshStandardMaterial({ color: G.color, emissive: G.color, emissiveIntensity: 0.8, metalness: 0.2, roughness: 0.1 })); return m }
  const kind = I.kind
  // a bar of metal slowly drawn out into its final shape
  const bladeShape = (len, w, tip, curve = 0) => {
    const s = new THREE.Shape()
    const L = 0.18 + (len - 0.18) * p, W = 0.06 + (w - 0.06) * p, T = tip * p
    s.moveTo(0, -W / 2)
    s.lineTo(L - T, -W / 2 + curve * p)
    s.lineTo(L, 0)
    s.lineTo(L - T, W / 2)
    s.lineTo(0, W / 2)
    s.lineTo(0, -W / 2)
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012 + 0.02 * (1 - p), bevelEnabled: true, bevelThickness: 0.006 * p + 0.004, bevelSize: 0.006 * p, bevelSegments: 1 })
    geo.translate(0, 0, -0.01)
    return new THREE.Mesh(geo, metal)
  }
  if (kind === 'blade') {
    const len = I.len || 0.8
    const b = bladeShape(len, itemId === 'dagger' || itemId === 'shadowfang' ? 0.055 : 0.07, len * 0.18)
    g.add(b)
    if (p > 0.6) { const f = new THREE.Mesh(new THREE.BoxGeometry(len * 0.6 * p, 0.012, 0.03), new THREE.MeshStandardMaterial({ color: 0x404650, metalness: 0.9, roughness: 0.4 })); f.position.set(len * 0.32 * p, 0, 0); f.scale.z = 0.5; g.add(f) }
    if (hilt) {
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.03, itemId === 'dagger' ? 0.14 : 0.24, 0.04), metal), -0.015, 0, 0))
      const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, len > 1 ? 0.3 : 0.16, 8), leather); gr.rotation.z = Math.PI / 2; gr.position.x = -(len > 1 ? 0.18 : 0.11); g.add(gr)
      const pm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), metal); pm.position.x = -(len > 1 ? 0.35 : 0.21); g.add(pm)
      if (o.gem) { const gm = gemMesh(0.022); gm.position.set(-0.015, 0, 0.03); g.add(gm); g.userData.gem = gm }
    }
  } else if (kind === 'axe' || kind === 'halberd' || kind === 'spear' || kind === 'hammer' || kind === 'mace') {
    const long = kind === 'halberd' || kind === 'spear' ? 1.6 : 0.8
    if (hilt || kind === 'spear' || kind === 'halberd') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, long, 8), wood); h.rotation.z = Math.PI / 2; h.position.x = -long / 2 + 0.05; h.visible = !!hilt; g.add(h) }
    if (kind === 'axe' || kind === 'halberd') {
      const s = new THREE.Shape(); const r = (0.08 + 0.1 * p)
      s.moveTo(0, -0.03); s.lineTo(0.05, -0.04); s.quadraticCurveTo(0.08 + r * 0.6, -r, 0.06 + r, -r * 0.9); s.quadraticCurveTo(0.1 + r * 0.8, 0, 0.06 + r, r * 0.9); s.quadraticCurveTo(0.08 + r * 0.6, r, 0.05, 0.04); s.lineTo(0, 0.03)
      const head = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1 }), metal)
      head.rotation.z = -Math.PI / 2; head.position.set(0.02, 0.03, -0.015); g.add(head)
      if (kind === 'halberd') g.add(bladeShape(0.35, 0.04, 0.12))
    } else if (kind === 'spear') g.add(bladeShape(0.32, 0.07, 0.16))
    else if (kind === 'hammer') { g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08 + 0.1 * p, 0.09), metal), 0.04, 0.02, 0)); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12 * p + 0.02, 6), metal); sp.position.set(0.04, -0.1 * p - 0.03, 0); sp.rotation.z = Math.PI; g.add(sp) }
    else { g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), metal), 0.05, 0, 0)); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02 + 0.05 * p, 0.012), metal); const a = i / 6 * Math.PI * 2; f.position.set(0.05, Math.cos(a) * 0.05 * p, Math.sin(a) * 0.05 * p); f.rotation.x = a; g.add(f) } }
    if (hilt && o.gem) { const gm = gemMesh(0.025); gm.position.set(-0.05, 0, 0.03); g.add(gm); g.userData.gem = gm }
  } else if (kind === 'flail') {
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05 + 0.02 * p, 10, 8), metal), 0.28, -0.1, 0))
    for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05 * p + 0.01, 5), metal); const d = new THREE.Vector3().randomDirection(); sp.position.copy(d.clone().multiplyScalar(0.07)).add(new THREE.Vector3(0.28, -0.1, 0)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(sp) }
    if (o.chain || hilt) for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 5, 10), metal); l.position.set(0.06 + i * 0.04, -i * 0.02, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(l) }
    if (hilt) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.4, 8), wood); h.rotation.z = Math.PI / 2; h.position.x = -0.16; g.add(h) }
  } else if (kind === 'bow' || kind === 'crossbow') {
    const carved = o.carved ?? 1
    const arc = new THREE.Mesh(new THREE.TorusGeometry(kind === 'bow' ? 0.7 : 0.3, 0.016, 6, 24, Math.PI * 0.75 * (0.3 + 0.7 * carved)), wood)
    arc.rotation.z = Math.PI / 2 + Math.PI * 0.125; arc.position.x = kind === 'bow' ? -0.55 : 0.15; g.add(arc)
    if (kind === 'crossbow') g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.06), wood), -0.15, -0.05, 0))
    if (o.string) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, kind === 'bow' ? 1.3 : 0.56, 4), lam(0xf0e8d0)); st.position.x = kind === 'bow' ? 0.02 : 0.38; g.add(st) }
    if (p > 0.05 && kind === 'bow') for (let i = 0; i < 3; i++) { const a = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.7, 4), wood); sh.rotation.z = Math.PI / 2; a.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 4), metal); hd.rotation.z = -Math.PI / 2; hd.position.x = 0.37; a.add(hd); a.position.set(0.1, -0.25 - i * 0.04, 0.08); g.add(a) }
    if (o.gadget) { const gear = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 4, 10), new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.9, roughness: 0.3 })); gear.position.set(-0.2, 0.02, 0.05); g.add(gear); g.userData.spin = gear }
  } else if (kind === 'shield') {
    const s = new THREE.Shape(); s.moveTo(0, 0.32); s.quadraticCurveTo(0.24, 0.3, 0.22, 0.05); s.quadraticCurveTo(0.18, -0.25, 0, -0.42); s.quadraticCurveTo(-0.18, -0.25, -0.22, 0.05); s.quadraticCurveTo(-0.24, 0.3, 0, 0.32)
    g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), wood))
    const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.015, bevelSegments: 1 }), metal); rim.scale.setScalar(0.4 + 0.6 * p); rim.position.z = 0.025; g.add(rim)
    if (p > 0.5) { const boss = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal); boss.rotation.x = Math.PI / 2; boss.position.set(0, 0.05, 0.045); g.add(boss) }
    if (o.gem) { const gm = gemMesh(0.03); gm.position.set(0, 0.05, 0.1); g.add(gm); g.userData.gem = gm }
    g.rotation.y = Math.PI / 2
  } else if (kind === 'helmet') {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.13 + 0.01 * p, 0.14, 0.12 + 0.12 * p, 14, 1, false), metal); h.position.y = 0.12; g.add(h)
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 14), metal), 0, 0.12 + 0.06 + 0.06 * p, 0))
    if (p > 0.4) { g.add(at(box(0.2, 0.015, 0.02, 0x101010), 0, 0.16, 0.138)); for (let i = 0; i < 4; i++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.008, 4, 3), lam(0x101010)), -0.05 + i * 0.033, 0.09, 0.14)) }
    if (o.gem) { const gm = gemMesh(0.022); gm.position.set(0, 0.26, 0.1); g.add(gm); g.userData.gem = gm }
  } else if (kind === 'gauntlets') {
    for (const sx of [-0.12, 0.12]) { const hand = new THREE.Group(); hand.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.11), metal), 0, 0, 0)); for (let i = 0; i < 4; i++) hand.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.03, 0.06 * p + 0.02), metal), -0.03 + i * 0.02, 0, 0.08)); hand.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 10), metal), 0, 0, -0.1)).children; hand.children[hand.children.length - 1].rotation.x = Math.PI / 2; hand.position.x = sx; g.add(hand) }
  } else if (kind === 'chainmail') {
    const ringTex = canvasTex(64, 64, (c) => { c.fillStyle = '#2a2a30'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#b8bcc8'; c.lineWidth = 2; for (let y = 0; y < 64; y += 8) for (let x = (y / 8 % 2) * 4; x < 64; x += 8) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.stroke() } }, [4, 4])
    const mm = new THREE.MeshStandardMaterial({ map: ringTex, metalness: 0.8, roughness: 0.4, color: Mt.color })
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.5 * Math.max(0.15, p), 14, 1, true), mm); body.position.y = 0.25 * Math.max(0.15, p); g.add(body)
    if (p > 0.6) for (const sx of [-1, 1]) { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.25, 8, 1, true), mm); sl.position.set(sx * 0.26, 0.42, 0); sl.rotation.z = sx * 1.1; g.add(sl) }
    g.userData.metal = mm
  } else if (kind === 'plate' || kind === 'chicken') {
    const s = kind === 'chicken' ? 0.35 : 1
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 14, 10, 0, Math.PI, 0, Math.PI * (0.4 + 0.25 * p)), metal); chest.rotation.y = -Math.PI / 2; chest.scale.set(1, 1.3, 0.7); chest.position.y = 0.25 * s; g.add(chest)
    if (p > 0.5) for (const sx of [-1, 1]) { const pa = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), metal); pa.position.set(sx * 0.2 * s, 0.42 * s, 0); pa.rotation.z = -sx * 0.5; g.add(pa) }
    if (kind === 'chicken' && o.wearer) { const ch = new THREE.Group(); ch.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), lam(0xffffff)), 0, 0.12, 0)); ch.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lam(0xffffff)), 0, 0.25, 0.08)); ch.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 4), lam(0xffa02a)), 0, 0.24, 0.16)).children; ch.children[2].rotation.x = Math.PI / 2; ch.add(at(box(0.02, 0.05, 0.05, 0xe82a2a), 0, 0.33, 0.08)); g.add(ch); chest.position.y = 0.14; chest.position.z = 0.02 }
    if (o.gem) { const gm = gemMesh(0.03 * s); gm.position.set(0, 0.28 * s, 0.15 * s); g.add(gm); g.userData.gem = gm }
  } else if (kind === 'barding') {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12 + 0.04 * p, 0.5 * (0.4 + 0.6 * p)), metal); head.position.y = 0.1; g.add(head)
    if (p > 0.5) for (const sx of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), metal), sx * 0.06, 0.2, -0.18))
    g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.14 * p + 0.01, 6), metal), 0, 0.2, 0.05))
    if (o.gem) { const gm = gemMesh(0.025); gm.position.set(0, 0.2, 0.12); g.add(gm); g.userData.gem = gm }
  } else if (kind === 'automaton') {
    const brass = new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.9, roughness: 0.3 })
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2 * (0.4 + 0.6 * p), 0.12), brass), 0, 0.12, 0))
    if (p > 0.5) { g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brass), 0, 0.3, 0)); for (const sx of [-0.035, 0.035]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 5), new THREE.MeshBasicMaterial({ color: 0x5ad8ff })), sx, 0.31, 0.06)) }
    if (o.gadget) { const gear = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 10), brass); gear.position.set(0, 0.13, -0.07); g.add(gear); g.userData.spin = gear }
  }
  // magic: a glow that follows the gem's colour
  if (o.gem && (hilt || I.armor)) { const G = GEMS[o.gem]; const l = new THREE.PointLight(G.color, 0.6, 0.8); l.position.set(0.2, 0.05, 0.1); g.add(l); g.userData.magic = l }
  return g
}
export function setHeat(obj, t) {
  const m = obj.userData.metal
  if (!m) return
  const c = heatColor(t)
  m.emissive.copy(c)
  m.emissiveIntensity = t > 0.25 ? 1 : 0
}

// ── the world ──
export function createScene(canvas, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.35
  const cam = new THREE.PerspectiveCamera(62, 1, 0.03, 300)
  scene.add(cam)
  const places = {}
  const clickable = []
  const addClick = (obj, id, place) => { obj.userData.click = id; obj.userData.place = place; clickable.push(obj); return obj }

  // ── your forge ──
  {
    const g = new THREE.Group(); places.forge = g; scene.add(g)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshLambertMaterial({ map: stoneTex })); floor.rotation.x = -Math.PI / 2; g.add(floor)
    const wallM = new THREE.MeshLambertMaterial({ map: woodTex })
    for (const [x, z, ry, w] of [[0, -4.5, 0, 12], [0, 5.5, Math.PI, 12], [-6, 0.5, Math.PI / 2, 10], [6, 0.5, -Math.PI / 2, 10]]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(w, 5), wallM); wl.position.set(x, 2.5, z); wl.rotation.y = ry; g.add(wl) }
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), lam(0x2a1a10)); roof.rotation.x = Math.PI / 2; roof.position.set(0, 4.2, 0.5); g.add(roof)
    for (let x = -5; x <= 5; x += 2.5) g.add(at(box(0.25, 0.3, 10, 0x3a2414), x, 4, 0.5))
    // furnace
    const furn = new THREE.Group(); furn.position.set(-4.2, 0, -3.3); g.add(furn)
    const fb = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 1.6), new THREE.MeshLambertMaterial({ map: brickTex })); fb.position.y = 0.8; furn.add(fb)
    furn.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.6, 8), new THREE.MeshLambertMaterial({ map: brickTex })), 0, 2.9, -0.2))
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({ color: 0xff6a1a })); mouth.position.set(0.3, 0.95, 0.81); furn.add(mouth)
    const fireL = new THREE.PointLight(0xff7a2a, 4, 9, 1.6); fireL.position.set(0.3, 1, 1.4); furn.add(fireL)
    const coals = []; for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xff4a10 })); c.position.set(0.3 + (Math.random() - 0.5) * 0.7, 0.78, 0.6 + Math.random() * 0.15); furn.add(c); coals.push(c) }
    // bellows
    const bel = new THREE.Group(); bel.position.set(-2.9, 0, -3.1); g.add(bel)
    const belTop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.5), lam(0x5a3a22)); belTop.position.y = 0.75; bel.add(belTop)
    const belBag = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.25, 0.45), lam(0x3a2414)); belBag.position.y = 0.6; bel.add(belBag)
    bel.add(at(box(0.8, 0.08, 0.5, 0x5a3a22), 0, 0.45, 0)); bel.add(at(cyl(0.05, 0.05, 0.45, 0x3a3a3a), -0.5, 0.6, 0).rotateZ(Math.PI / 2)); bel.add(at(box(0.1, 0.45, 0.1, 0x3a2414), 0, 0.22, 0))
    addClick(bel, 'bellows', 'forge'); addClick(furn, 'furnace', 'forge')
    // anvil on a stump
    const anv = new THREE.Group(); anv.position.set(0, 0, -2.6); g.add(anv)
    anv.add(at(cyl(0.38, 0.42, 0.55, 0x6a4428), 0, 0.27, 0))
    const iron = new THREE.MeshStandardMaterial({ color: 0x2e3036, metalness: 0.8, roughness: 0.45 })
    anv.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.26), iron), 0, 0.64, 0))
    anv.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.13, 0.28), iron), 0, 0.82, 0))
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 10), iron); horn.rotation.z = -Math.PI / 2; horn.position.set(0.55, 0.82, 0); anv.add(horn)
    addClick(anv, 'anvil', 'forge')
    // quench barrel
    const qb = new THREE.Group(); qb.position.set(1.6, 0, -2.9); g.add(qb)
    qb.add(at(cyl(0.38, 0.34, 0.75, 0x6a4428, 14), 0, 0.37, 0))
    for (const y of [0.15, 0.6]) qb.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.018, 4, 16), iron), 0, y, 0).rotateX(Math.PI / 2))
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.34, 18), new THREE.MeshStandardMaterial({ color: 0x1a3a4a, metalness: 0.3, roughness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.7; qb.add(water)
    addClick(qb, 'quench', 'forge')
    // grindstone
    const gs = new THREE.Group(); gs.position.set(4, 0, -2.8); g.add(gs)
    gs.add(at(box(0.9, 0.08, 0.4, 0x5a3a22), 0, 0.5, 0)); for (const x of [-0.35, 0.35]) gs.add(at(box(0.08, 0.5, 0.08, 0x5a3a22), x, 0.25, 0))
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 20), lam(0x9a948a)); wheel.rotation.x = Math.PI / 2; wheel.position.set(0, 0.92, 0); gs.add(wheel)
    addClick(gs, 'grind', 'forge')
    // workbench with tools
    const bench = new THREE.Group(); bench.position.set(4.9, 0, 1.2); bench.rotation.y = -Math.PI / 2; g.add(bench)
    bench.add(at(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.8), new THREE.MeshLambertMaterial({ map: woodTex })), 0, 0.9, 0))
    for (const x of [-1.1, 1.1]) bench.add(at(box(0.1, 0.9, 0.7, 0x4a3018), x, 0.45, 0))
    for (let i = 0; i < 5; i++) bench.add(at(box(0.04, 0.3, 0.04, 0x3a3a3a), -0.8 + i * 0.4, 1.6, -0.38))
    bench.add(at(box(2.2, 0.06, 0.06, 0x4a3018), 0, 1.75, -0.38))
    addClick(bench, 'bench', 'forge')
    // display rack
    const rack = new THREE.Group(); rack.position.set(-5.85, 0, 1.4); rack.rotation.y = Math.PI / 2; g.add(rack)
    rack.add(at(new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.1), new THREE.MeshLambertMaterial({ map: woodTex })), 0, 1.6, 0))
    for (const y of [1, 2]) rack.add(at(box(3.4, 0.06, 0.2, 0x3a2414), 0, y - 0.1, 0.1))
    addClick(rack, 'rack', 'forge')
    // the door and the order board
    const door = new THREE.Group(); door.position.set(0, 0, 5.45); g.add(door)
    door.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.1), new THREE.MeshLambertMaterial({ map: woodTex })), 0, 1.3, 0))
    door.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 5, 12), iron), 0.55, 1.3, -0.07))
    addClick(door, 'door', 'forge')
    const board = new THREE.Group(); board.position.set(2.4, 0, 5.4); g.add(board)
    board.add(at(box(1.3, 1, 0.06, 0x5a3a22), 0, 1.6, 0))
    for (let i = 0; i < 4; i++) board.add(at(box(0.32, 0.4, 0.01, 0xf0e2c0), -0.4 + (i % 2) * 0.8 + (i > 1 ? 0.2 : 0), 1.65 + (i > 1 ? -0.22 : 0.18), -0.04))
    addClick(board, 'board', 'forge')
    // a lantern or two
    for (const x of [-2.5, 2.5]) { const l = new THREE.PointLight(0xffc88a, 1.6, 9, 1.5); l.position.set(x, 3.3, 1.5); g.add(l); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd8a0 })), x, 3.3, 1.5)) }
    g.add(new THREE.HemisphereLight(0x8a7a6a, 0x2a1a10, 0.6))
    g.userData = { fireL, mouth, coals, belTop, belBag, wheel, water, rack }
  }
  // ── the mines ──
  {
    const g = new THREE.Group(); places.mines = g; scene.add(g)
    const cave = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 2), new THREE.MeshLambertMaterial({ color: 0x4a4038, side: THREE.BackSide, flatShading: true })); cave.scale.set(1.4, 0.6, 1.4); cave.position.y = 2; g.add(cave)
    const lan = new THREE.PointLight(0xffb86a, 3, 14, 1.4); lan.position.set(0, 2.4, 0); g.add(lan)
    g.add(new THREE.HemisphereLight(0x5a4a3a, 0x1a1410, 0.5))
    const veins = [['ore_iron', 0x8a4a3a], ['ore_iron', 0x8a4a3a], ['ore_copper', 0x3aa88a], ['ore_silver', 0xd8dce8], ['gem', 0xff3a3a], ['ore_copper', 0x3aa88a], ['ore_iron', 0x8a4a3a], ['gem', 0x3a6aff]]
    veins.forEach(([kind, c], i) => {
      const a = i / veins.length * Math.PI * 2, v = new THREE.Group()
      v.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), new THREE.MeshLambertMaterial({ color: 0x5a5048, flatShading: true })))
      for (let k = 0; k < 6; k++) { const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshStandardMaterial({ color: c, emissive: kind === 'gem' ? c : 0x000000, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.3 })); cr.position.copy(new THREE.Vector3().randomDirection().multiplyScalar(0.5)); v.add(cr) }
      v.position.set(Math.cos(a) * 5.2, 0.5 + (i % 3) * 0.8, Math.sin(a) * 5.2)
      g.add(v); addClick(v, 'vein:' + i + ':' + kind, 'mines')
    })
    g.userData = { veins: g.children.filter(c => c.userData.click?.startsWith('vein')) }
  }
  // ── the forest ──
  {
    const g = new THREE.Group(); places.forest = g; scene.add(g)
    const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 30), lam(0x3a6a2a)); ground.rotation.x = -Math.PI / 2; g.add(ground)
    g.add(new THREE.HemisphereLight(0xbfe0ff, 0x3a5a2a, 1)); const sun = new THREE.DirectionalLight(0xfff2d0, 1.4); sun.position.set(10, 20, 5); g.add(sun)
    const trees = []
    for (let i = 0; i < 26; i++) {
      const t = new THREE.Group(), a = i / 26 * Math.PI * 2 + Math.random() * 0.2, d = i < 8 ? 4 + Math.random() * 1.5 : 8 + Math.random() * 16
      t.add(at(cyl(0.22, 0.3, 3, 0x5a3a22, 8), 0, 1.5, 0)); t.add(at(M(new THREE.ConeGeometry(1.6, 3.6, 8), 0x2a5a2a), 0, 4, 0)); t.add(at(M(new THREE.ConeGeometry(1.1, 2.6, 8), 0x2a6a32), 0, 5.4, 0))
      t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.add(t)
      if (i < 8) { addClick(t, 'tree:' + i, 'forest'); trees.push(t) }
    }
    const pit = new THREE.Group(); pit.position.set(0, 0, 3); g.add(pit)
    pit.add(at(M(new THREE.SphereGeometry(0.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x3a2a1a), 0, 0, 0))
    const smoke = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), new THREE.MeshBasicMaterial({ color: 0x8a8a8a, transparent: true, opacity: 0.4 })); s.position.y = 1 + i * 0.4; pit.add(s); smoke.push(s) }
    addClick(pit, 'pit', 'forest')
    scene.fog = null
    g.userData = { trees, smoke }
  }
  // ── the castle: throne room ──
  {
    const g = new THREE.Group(); places.castle = g; scene.add(g)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 20), new THREE.MeshLambertMaterial({ map: stoneTex })); floor.rotation.x = -Math.PI / 2; g.add(floor)
    g.add(at(box(2, 0.02, 16, 0x8a1a2a), 0, 0.01, -1))
    for (const x of [-4, 4]) for (let z = -8; z <= 4; z += 4) { g.add(at(cyl(0.4, 0.45, 7, 0x8a8478, 12), x, 3.5, z)); g.add(at(box(0.08, 2.2, 0.9, [0x2a4aa8, 0x8a1a2a][(z / 4 + 2) % 2]), x + (x > 0 ? -0.45 : 0.45), 4.6, z)) }
    const wallM = new THREE.MeshLambertMaterial({ map: stoneTex })
    for (const [x, z, ry, w] of [[0, -10, 0, 14], [-7, -1, Math.PI / 2, 20], [7, -1, -Math.PI / 2, 20], [0, 9, Math.PI, 14]]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(w, 8), wallM); wl.position.set(x, 4, z); wl.rotation.y = ry; g.add(wl) }
    g.add(at(box(2.4, 0.4, 2, 0x6a5a4a), 0, 0.2, -8)); g.add(at(box(1.2, 2.4, 0.3, 0xd8a83a), 0, 1.6, -8.7)); g.add(at(box(1.2, 0.2, 1, 0x8a1a2a), 0, 0.9, -8.2))
    const queen = emojiSprite('👸', 1.5); queen.position.set(0, 1.9, -8.1); g.add(queen); addClick(queen, 'queen', 'castle')
    const shelf = new THREE.Group(); shelf.position.set(-6.6, 0, 2); g.add(shelf)
    shelf.add(at(box(0.6, 3.2, 3, 0x4a3018), 0, 1.6, 0)); for (let y = 0.6; y < 3; y += 0.7) for (let k = 0; k < 8; k++) shelf.add(at(box(0.3, 0.45, 0.12, [0x8a1a2a, 0x2a4aa8, 0x3a6a2a, 0x8a6a2a][k % 4]), 0.2, y, -1.3 + k * 0.33))
    const lib = emojiSprite('🧙', 1.3); lib.position.set(-5.6, 1.2, 2); g.add(lib); addClick(lib, 'librarian', 'castle'); addClick(shelf, 'librarian', 'castle')
    const toYard = new THREE.Group(); toYard.position.set(6.95, 0, 2); toYard.rotation.y = -Math.PI / 2; g.add(toYard); toYard.add(at(box(2, 3, 0.1, 0x5a3a22), 0, 1.5, 0)); addClick(toYard, 'yard', 'castle')
    for (const x of [-3, 3]) { const l = new THREE.PointLight(0xffc88a, 2, 14, 1.4); l.position.set(x, 5, -3); g.add(l) }
    g.add(new THREE.HemisphereLight(0xbfb8d8, 0x3a2a2a, 0.7))
  }
  // ── the castle yard: sparring, and the test range at your forge ──
  function guardModel(color, stone) {
    const m = new THREE.Group()
    const mat = stone ? new THREE.MeshLambertMaterial({ color: 0x6a6a7a, flatShading: true }) : new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 0.7, roughness: 0.4 })
    const s = stone ? 2.2 : 1
    m.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.6 * s, 0.8 * s, 0.35 * s), mat), 0, 1.15 * s, 0))
    m.add(at(new THREE.Mesh(stone ? new THREE.DodecahedronGeometry(0.28 * s, 0) : new THREE.CylinderGeometry(0.16, 0.17, 0.3, 10), mat), 0, 1.75 * s, 0))
    if (!stone) m.add(at(box(0.25, 0.03, 0.02, 0x101010), 0, 1.78, 0.17))
    else for (const sx of [-0.1, 0.1]) m.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 6, 5), new THREE.MeshBasicMaterial({ color: 0x5ad8ff })), sx * s, 1.8 * s, 0.24 * s))
    for (const sx of [-0.15, 0.15]) m.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.2 * s, 0.75 * s, 0.22 * s), mat), sx * s, 0.38 * s, 0))
    const armR = new THREE.Group(); armR.position.set(0.4 * s, 1.45 * s, 0); m.add(armR); armR.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 0.6 * s, 0.16 * s), mat), 0, -0.25 * s, 0))
    const armL = new THREE.Group(); armL.position.set(-0.4 * s, 1.45 * s, 0); m.add(armL); armL.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 0.6 * s, 0.16 * s), mat), 0, -0.25 * s, 0))
    if (!stone) { const sw = buildItem('arming', 'steel', { hilt: true }); sw.rotation.z = -Math.PI / 2; sw.position.set(0, -0.5, 0.1); armR.add(sw); const sh = buildItem('shield', 'iron', {}); sh.position.set(0, -0.35, 0.15); sh.rotation.y = 0; armL.add(sh) }
    else for (const k of [0, 1, 2]) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), new THREE.MeshStandardMaterial({ color: 0x5ad8c8, emissive: 0x2a8a80, emissiveIntensity: 0.6 })); c.position.set(-0.2 + k * 0.2, 1.4 * s + k * 0.1, 0.2 * s); m.add(c) }
    m.userData = { armR, armL }
    return m
  }
  {
    const g = new THREE.Group(); places.yard = g; scene.add(g)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), lam(0x8a7a5a)); ground.rotation.x = -Math.PI / 2; g.add(ground)
    for (const [x, z, ry] of [[0, -8, 0], [-8, 0, Math.PI / 2], [8, 0, -Math.PI / 2]]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshLambertMaterial({ map: stoneTex })); wl.position.set(x, 3.5, z); wl.rotation.y = ry; g.add(wl) }
    g.add(new THREE.HemisphereLight(0xcfe0ff, 0x5a4a3a, 1.1)); const sun = new THREE.DirectionalLight(0xfff2d0, 1.2); sun.position.set(5, 12, 6); g.add(sun)
    const guard = guardModel(); guard.position.set(0, 0, -2.2); g.add(guard)
    g.userData = { guard }
  }
  {
    const g = new THREE.Group(); places.range = g; scene.add(g)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), lam(0x5a7a3a)); ground.rotation.x = -Math.PI / 2; g.add(ground)
    g.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a5a3a, 1.1)); const sun = new THREE.DirectionalLight(0xfff2d0, 1.2); sun.position.set(5, 12, 6); g.add(sun)
    for (let i = 0; i < 8; i++) g.add(at(box(0.12, 1.2, 0.12, 0x6a4428), -6 + i * 1.7, 0.6, -6))
    g.add(at(box(14, 0.1, 0.08, 0x6a4428), 0, 1, -6))
    // a straw dummy, a test plate and an archery target
    const dummy = new THREE.Group(); dummy.position.set(0, 0, -1.8); g.add(dummy)
    dummy.add(at(cyl(0.05, 0.05, 1.8, 0x5a3a22), 0, 0.9, 0))
    const top = new THREE.Group(); top.position.y = 1.1; dummy.add(top)
    top.add(at(cyl(0.22, 0.25, 0.5, 0xd8b85a), 0, 0.15, 0)); top.add(at(M(new THREE.SphereGeometry(0.17, 10, 8), 0xd8b85a), 0, 0.55, 0))
    dummy.add(at(cyl(0.25, 0.22, 0.5, 0xd8b85a), 0, 0.95, 0))
    const plate = new THREE.Group(); plate.position.set(2.4, 0, -2.4); g.add(plate)
    plate.add(at(cyl(0.05, 0.05, 1.4, 0x5a3a22), 0, 0.7, 0)); plate.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.05), new THREE.MeshStandardMaterial({ color: 0x8a8a92, metalness: 0.8, roughness: 0.4 })), 0, 1.3, 0))
    const target = new THREE.Group(); target.position.set(-2.6, 0, -4.5); g.add(target)
    const tt = canvasTex(64, 64, (c) => { ['#fff', '#2a2a2a', '#3a7ad8', '#e83a3a', '#ffd23f'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(32, 32, 32 - i * 6, 0, 7); c.fill() }) })
    target.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshLambertMaterial({ map: tt })), 0, 1.3, 0.06)); target.add(at(cyl(0.65, 0.65, 0.1, 0xd8b85a, 18), 0, 1.3, 0).rotateX(Math.PI / 2))
    g.userData = { dummy, top, plate, target }
  }
  // ── tournament grounds ──
  {
    const g = new THREE.Group(); places.tourney = g; scene.add(g)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), lam(0x6a9a3a)); ground.rotation.x = -Math.PI / 2; g.add(ground)
    g.add(new THREE.HemisphereLight(0xcfe8ff, 0x4a6a3a, 1.1)); const sun = new THREE.DirectionalLight(0xfff2d0, 1.3); sun.position.set(-8, 14, 6); g.add(sun)
    scene.background = new THREE.Color(0x0a0806)
    g.add(at(box(0.15, 1, 30, 0xf0e8d0), 0, 0.5, -6))
    for (let i = 0; i < 7; i++) { const t = new THREE.Group(); const c = [0xe83a3a, 0x3a6ad8, 0xffd23f, 0x3ad86a][i % 4]; t.add(at(cyl(1.2, 1.4, 2, c, 10), 0, 1, 0)); t.add(at(M(new THREE.ConeGeometry(1.4, 1.4, 10), 0xffffff), 0, 2.7, 0)); t.add(at(box(0.04, 1.4, 0.04, 0x5a3a22), 0, 4, 0)); t.add(at(box(0.6, 0.4, 0.02, c), 0.3, 4.4, 0)); t.position.set(-15 + i * 5, 0, -15); g.add(t) }
    for (let i = 0; i < 2; i++) { const k = guardModel(); k.position.set(i ? 3 : -3, 0, -6); k.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; g.add(k) }
    for (let i = 0; i < 14; i++) { const p = emojiSprite(['🧑', '👩', '🧔', '👧', '👴', '🧑‍🌾'][i % 6], 0.9); p.position.set(-9 + i * 1.4, 1, -10); g.add(p) }
    g.userData = { knights: g.children.filter(c => c.userData?.armR) }
  }
  // ── the mountain pass ──
  {
    const g = new THREE.Group(); places.pass = g; scene.add(g)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60, 20, 20), new THREE.MeshLambertMaterial({ color: 0xe8eef8, flatShading: true })); ground.rotation.x = -Math.PI / 2
    const pa = ground.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.max(0, -pa.getY(i) - 4) * 0.4 + Math.random() * 0.2); ground.geometry.computeVertexNormals(); g.add(ground)
    for (let i = 0; i < 8; i++) { const m = M(new THREE.ConeGeometry(6 + Math.random() * 4, 14 + Math.random() * 8, 6), new THREE.MeshLambertMaterial({ color: 0x8a8a9a, flatShading: true })); m.position.set(-25 + i * 7, 6, -22 - Math.random() * 6); g.add(m) }
    g.add(new THREE.HemisphereLight(0xdfe8ff, 0x8a8a9a, 1.1)); const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(8, 14, 4); g.add(sun)
    const vein = new THREE.Group(); vein.position.set(0, 0.6, -4); g.add(vein)
    vein.add(new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), new THREE.MeshLambertMaterial({ color: 0x5a5a6a, flatShading: true })))
    for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0x5ad8c8, emissive: 0x2a8a80, emissiveIntensity: 0.8 })); c.position.copy(new THREE.Vector3().randomDirection().multiplyScalar(1)); vein.add(c) }
    addClick(vein, 'adamantium', 'pass')
    const golem = guardModel(0, true); golem.position.set(0, 0, -7); golem.visible = false; g.add(golem)
    g.userData = { vein, golem }
  }
  // ── the market ──
  {
    const g = new THREE.Group(); places.market = g; scene.add(g)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ map: stoneTex })); ground.rotation.x = -Math.PI / 2; g.add(ground)
    g.add(new THREE.HemisphereLight(0xcfe0ff, 0x5a4a3a, 1.1)); const sun = new THREE.DirectionalLight(0xfff2d0, 1.2); sun.position.set(6, 12, 4); g.add(sun)
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Group(); const c = [0xe83a3a, 0x3a6ad8, 0x3ad86a, 0xffd23f, 0xb86aff][i]
      s.add(at(box(2.4, 1, 1, 0x6a4428), 0, 0.5, 0)); for (const x of [-1.1, 1.1]) s.add(at(box(0.08, 2.2, 0.08, 0x5a3a22), x, 1.1, -0.4))
      for (let k = 0; k < 6; k++) { const a = M(new THREE.BoxGeometry(0.4, 0.05, 1.3), k % 2 ? 0xffffff : c); a.position.set(-1 + k * 0.4, 2.3, -0.1); a.rotation.x = 0.3; s.add(a) }
      const who = emojiSprite(['🧔', '👩‍🦰', '👨‍🦳', '👩', '🧑'][i], 0.9); who.position.set(0, 1.5, -0.6); s.add(who)
      const a2 = (i - 2) * 0.55; s.position.set(Math.sin(a2) * 6, 0, -Math.cos(a2) * 6); s.rotation.y = -a2; g.add(s)
    }
  }
  // ── the town, and the tunnels under it: places you walk around ──
  const ctx = { lam, M, at, box, cyl, canvasTex, emojiSprite, stoneTex, woodTex, brickTex, addClick }
  const TOWN = buildTown(ctx); places.town = TOWN.group; scene.add(TOWN.group)
  const TUN = buildTunnels(ctx); places.tunnels = TUN.group; scene.add(TUN.group)
  const chests = [...TOWN.chests, ...TUN.chests]
  const treeSolids = places.forest.userData.trees.map(t => ({ x0: t.position.x - 0.4, x1: t.position.x + 0.4, z0: t.position.z - 0.4, z1: t.position.z + 0.4, y0: 0, y1: 6, obj: t }))
  const WALK = {
    town: TOWN.walk, tunnels: TUN.walk,
    forge: { bounds: { x0: -4.8, x1: 4.1, z0: -1.7, z1: 4.9 }, start: { x: 0, z: 3.4, yaw: 0 } },
    mines: { circle: 4.1, start: { x: 0, z: 1.5, yaw: 0 } },
    forest: { circle: 20, solids: treeSolids, start: { x: 0, z: 0, yaw: 0 } },
    castle: { bounds: { x0: -5.9, x1: 6.3, z0: -7.2, z1: 8.3 }, start: { x: 0, z: 6, yaw: 0 } },
    tourney: { bounds: { x0: -14, x1: 14, z0: -5.3, z1: 9 }, start: { x: 0, z: 5, yaw: 0 } },
    pass: { bounds: { x0: -10, x1: 10, z0: -2.4, z1: 8 }, start: { x: 0, z: 3, yaw: 0 } },
    market: { circle: 4.6, start: { x: 0, z: 2, yaw: 0 } },
  }
  for (const k in places) places[k].visible = false

  // ── what's on the anvil / in your hands ──
  let piece = null, pieceKey = ''
  let held = null, heldKey = '' // the first-person view-model (hammer, pickaxe, axe, your weapon)
  const sparks = []
  const sparkGeo = new THREE.SphereGeometry(0.012, 4, 3)
  function burst(pos, n = 14, color = 0xffb030, speed = 2.4) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color }))
      m.position.copy(pos)
      m.userData = { v: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed, (Math.random() - 0.5) * speed), t: 0.5 + Math.random() * 0.4 }
      scene.add(m); sparks.push(m)
    }
  }
  const steam = []
  function puff(pos) { for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); s.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3)); s.userData = { t: 1 + Math.random() }; scene.add(s); steam.push(s) } }

  // ── camera: views you glide between, plus looking around by dragging ──
  const VIEWS = {
    town: { pos: [0, 1.65, 14], look: [0, 1.6, 0] }, tunnels: { pos: [0, 1.65, 0], look: [0, 1.6, -5] },
    forge: { pos: [0, 1.65, 2.2], look: [0, 1.2, -2] },
    furnace: { pos: [-3.1, 1.55, -1.3], look: [-3.9, 0.95, -2.6] },
    bellows: { pos: [-3.1, 1.55, -1.3], look: [-3.9, 0.95, -2.6] },
    anvil: { pos: [0, 1.7, -1.35], look: [0, 0.85, -2.6] },
    quench: { pos: [1.4, 1.55, -1.75], look: [1.6, 0.7, -2.9] },
    grind: { pos: [3.7, 1.55, -1.45], look: [4, 0.95, -2.7] },
    bench: { pos: [3.4, 1.6, 1.2], look: [4.9, 0.9, 1.2] },
    rack: { pos: [-3.6, 1.6, 1.4], look: [-5.8, 1.4, 1.4] },
    door: { pos: [0, 1.65, 3.2], look: [0, 1.4, 5.4] },
    board: { pos: [1.6, 1.65, 3.6], look: [2.4, 1.6, 5.4] },
    mines: { pos: [0, 1.6, 0], look: [0, 1.2, -5] },
    forest: { pos: [0, 1.65, 0], look: [0, 1.4, -5] },
    castle: { pos: [0, 1.65, 4], look: [0, 1.8, -8] },
    yard: { pos: [0, 1.65, 0.6], look: [0, 1.4, -2.2] },
    range: { pos: [0, 1.6, 0.4], look: [0, 1.2, -2] },
    tourney: { pos: [0, 2, 4], look: [0, 1.2, -6] },
    pass: { pos: [0, 1.7, 2], look: [0, 1.2, -6] },
    market: { pos: [0, 1.65, 1], look: [0, 1.4, -6] },
  }
  const camPos = new THREE.Vector3(...VIEWS.forge.pos), camLook = new THREE.Vector3(...VIEWS.forge.look)
  const wantPos = camPos.clone(), wantLook = camLook.clone()
  let yaw = 0, pitch = 0, freeLook = true
  let place = 'forge', view = 'forge'
  // ── walking ──
  const me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vy: 0, moved: 0 }
  const keys = {}
  let near = null, nearT = 0, inZone = new Set()
  const R = 0.3
  const walking = () => !!WALK[place] && view === place
  const solidsOf = (Wk) => Wk.solids || []
  function blocked(Wk, x, z, y) {
    const b = Wk.bounds
    if (b && (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1)) return true
    if (Wk.circle && Math.hypot(x, z) > Wk.circle) return true
    for (const sd of solidsOf(Wk)) {
      if (sd.obj?.userData.gone) continue
      if (x + R > sd.x0 && x - R < sd.x1 && z + R > sd.z0 && z - R < sd.z1 && sd.y1 > y + 0.45 && sd.y0 < y + 1.7) return true
    }
    return false
  }
  function groundAt(Wk, x, z, y) {
    let g = 0
    for (const sd of solidsOf(Wk)) if (x > sd.x0 - 0.15 && x < sd.x1 + 0.15 && z > sd.z0 - 0.15 && z < sd.z1 + 0.15 && sd.y1 <= y + 0.45 && sd.y1 > g) g = sd.y1
    return g
  }
  function moveMe(dt) {
    const Wk = WALK[place]
    const f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0), st = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), turn = (keys.tl ? 1 : 0) - (keys.tr ? 1 : 0)
    me.yaw += turn * dt * 2.2
    const sp = (keys.run ? 6.5 : 3.8) * dt
    let dx = -Math.sin(me.yaw) * f + Math.cos(me.yaw) * st, dz = -Math.cos(me.yaw) * f - Math.sin(me.yaw) * st
    const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l }
    if (l > 0) {
      const ox = me.x, oz = me.z
      if (!blocked(Wk, me.x + dx * sp, me.z, me.y)) me.x += dx * sp
      if (!blocked(Wk, me.x, me.z + dz * sp, me.y)) me.z += dz * sp
      me.moved += Math.hypot(me.x - ox, me.z - oz)
    }
    const gnd = groundAt(Wk, me.x, me.z, me.y)
    if (gnd >= me.y && me.vy <= 0) { me.y = gnd; me.vy = 0; if (keys.jump) { me.vy = 5.5; keys.jump = false } }
    else { me.vy -= 16 * dt; me.y += me.vy * dt; if (me.y <= gnd) { me.y = gnd; me.vy = 0 } }
    // doors and hidden places nearby
    nearT -= dt
    if (nearT <= 0) {
      nearT = 0.15
      let best = null, bd = 1e9
      for (const d of Wk.doors || []) { const dd = Math.hypot(d.x - me.x, d.z - me.z); if (dd < d.r && dd < bd && me.y < 1.2) { best = d; bd = dd } }
      if (best !== near) { near = best; opts.onNear?.(near) }
      for (const z of Wk.secrets || []) {
        const inside = Math.hypot(z.x - me.x, z.z - me.z) < z.r && (z.minY != null ? me.y >= z.minY : me.y < 1.5)
        if (inside && !inZone.has(z.id)) { inZone.add(z.id); opts.onSecret?.(z.id) } else if (!inside) inZone.delete(z.id)
      }
    }
  }
  const KEYMAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run' }
  const kd = (e) => {
    if (e.target?.tagName === 'INPUT' || !walking() || opts.canWalk?.() === false) return
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; if (e.code.startsWith('Arrow')) e.preventDefault() }
    if (e.code === 'Space') { keys.jump = true; e.preventDefault() }
    if ((e.code === 'KeyE' || e.code === 'Enter') && near) opts.onEnter?.(near)
  }
  const ku = (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false }
  const blur = () => { for (const k in keys) keys[k] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur)
  function setPlace(p, from) {
    for (const k in places) places[k].visible = k === p
    place = p
    near = null; inZone = new Set(); opts.onNear?.(null); blur()
    scene.background = new THREE.Color({ town: 0x9ad0ff, tunnels: 0x050403, forge: 0x0a0806, mines: 0x050403, forest: 0x9ad0ff, castle: 0x0a0806, yard: 0x9ad0ff, range: 0x9ad0ff, tourney: 0x8ac8ff, pass: 0xc8d8f0, market: 0x9ad0ff }[p] ?? 0x000000)
    scene.fog = p === 'town' ? new THREE.Fog(0x9ad0ff, 35, 110) : p === 'tunnels' ? new THREE.Fog(0x050403, 3, 18) : p === 'pass' ? new THREE.Fog(0xc8d8f0, 10, 45) : p === 'mines' ? new THREE.Fog(0x050403, 4, 14) : p === 'forest' ? new THREE.Fog(0x9ad0ff, 12, 40) : null
    setView(p, true)
    const Wk = WALK[p]
    if (Wk) {
      const s = (from && Wk.spots?.[from]) || Wk.start
      me.x = s.x; me.z = s.z; me.yaw = s.yaw; me.pitch = 0; me.vy = 0; me.y = groundAt(Wk, me.x, me.z, 0)
      camPos.set(me.x, me.y + 1.62, me.z)
    }
  }
  function setView(v, snap) {
    const V = VIEWS[v] || VIEWS[place]
    view = v
    wantPos.set(...V.pos); wantLook.set(...V.look)
    yaw = 0; pitch = 0
    freeLook = ['forge', 'mines', 'forest', 'castle', 'tourney', 'pass', 'market'].includes(v)
    if (snap) { camPos.copy(wantPos); camLook.copy(wantLook) }
  }
  // input
  let drag = null
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  const pd = (e) => { drag = { x: e.clientX, y: e.clientY, m: 0 }; canvas.setPointerCapture?.(e.pointerId) }
  const pm = (e) => {
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    opts.onMove?.(mouse.x, mouse.y)
    if (!drag) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY
    if (walking()) { me.yaw -= dx * 0.005; me.pitch = Math.max(-1.1, Math.min(1.1, me.pitch - dy * 0.004)) }
    else if (freeLook) { yaw -= dx * 0.005; pitch = Math.max(-0.7, Math.min(0.6, pitch - dy * 0.004)) }
  }
  const pu = (e) => {
    const d = drag; drag = null
    if (!d || d.m > 8) return
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, cam)
    const list = clickable.filter(o => o.userData.place === place && o.visible)
    const hit = ray.intersectObjects(list, true)[0]
    if (hit) { let o = hit.object; while (o && !o.userData.click) o = o.parent; if (o) { if (walking() && hit.distance > 7.5) { opts.onClick?.('far', o); return } opts.onClick?.(o.userData.click, o); return } }
    opts.onClick?.(null)
  }
  canvas.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu)
  let Wd = 1, Hd = 1
  function resize() { Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight; renderer.setSize(Wd, Hd, false); cam.aspect = Wd / Hd; cam.updateProjectionMatrix() }
  resize(); window.addEventListener('resize', resize)

  // where the piece sits at each station
  const SPOTS = {
    furnace: { pos: [-3.95, 0.97, -2.55], rot: [0, 0.3, 0] }, bellows: { pos: [-3.95, 0.97, -2.55], rot: [0, 0.3, 0] },
    anvil: { pos: [-0.25, 0.92, -2.6], rot: [0, 0, 0] }, quench: { pos: [1.55, 0.95, -2.85], rot: [0, 0.4, 0] },
    grind: { pos: [3.75, 0.98, -2.55], rot: [0, 0, 0] }, bench: { pos: [4.45, 0.97, 1.2], rot: [-Math.PI / 2, 0, -Math.PI / 2] },
    range: { pos: [0, 1.2, -1.2], rot: [0, 0, 0] },
  }
  let heat = 0, dip = 0, strikeT = 0, grindT = 0, pumpT = 0
  function setPiece(p) {
    // p: { item, metal, progress, hilt, gem, carved, string, gadget, chain, polish, at } or null
    const key = p ? JSON.stringify([p.item, p.metal, Math.round((p.progress ?? 1) * 20), p.hilt, p.gem, p.carved, p.string, p.gadget, p.chain, Math.round((p.polish ?? 0.5) * 5)]) : ''
    if (key !== pieceKey) {
      if (piece) scene.remove(piece)
      piece = null; pieceKey = key
      if (p) { piece = buildItem(p.item, p.metal, p); scene.add(piece) }
    }
    if (piece && p) {
      const S = SPOTS[p.at] || SPOTS.anvil
      piece.position.set(...S.pos); piece.rotation.set(...S.rot)
      if (ITEMS[p.item].armor && p.at !== 'bench') piece.rotation.set(0, 0, 0)
      piece.userData.at = p.at
    }
  }
  function setHeld(kind, item) {
    const key = kind + (item ? JSON.stringify(item) : '')
    if (key === heldKey) return
    heldKey = key
    if (held) cam.remove(held)
    held = null
    if (!kind) return
    const g = new THREE.Group()
    if (kind === 'hammer') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 8), lam(0x6a4428)); h.position.y = -0.1; g.add(h); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.07), new THREE.MeshStandardMaterial({ color: 0x3a3c44, metalness: 0.8, roughness: 0.4 })), 0, 0.12, 0)) }
    else if (kind === 'pick') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 8), lam(0x6a4428)); g.add(h); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 5, 12, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: 0x5a5c64, metalness: 0.8, roughness: 0.4 })); hd.position.y = 0.12; hd.rotation.z = Math.PI * 0.1; g.add(hd) }
    else if (kind === 'axe') { const w = buildItem('axe', 'iron', { hilt: true }); w.rotation.z = Math.PI / 2; w.scale.setScalar(0.6); g.add(w) }
    else if (kind === 'tongs') { for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.8 })), s * 0.02, 0, 0)) }
    else if (kind === 'weapon' && item) { const w = buildItem(item.item, item.metal, { hilt: true, gem: item.gem, string: true, gadget: true, chain: true, polish: 1 }); w.rotation.z = Math.PI / 2; const big = ['spear', 'halberd'].includes(ITEMS[item.item].kind); w.scale.setScalar(big ? 0.5 : 0.75); w.position.y = big ? -0.2 : -0.05; g.add(w) }
    g.position.set(0.32, -0.32, -0.6)
    g.rotation.set(0.2, -0.3, -0.25)
    g.userData.base = { y: g.position.y, rx: g.rotation.x }
    cam.add(g)
    held = g
  }
  let swingT = 0, blockT = 0, blockSide = 0, rackKey = ''
  // armored chickens wander around your forge (the one silly thing)
  const chickens = []
  function setChickens(n) {
    while (chickens.length < Math.min(6, n)) { const c = buildItem('chickenarmor', 'steel', { wearer: true, polish: 0.8 }); c.position.set(-2 + chickens.length, 0, 0.5); c.userData.goal = c.position.clone(); places.forge.add(c); chickens.push(c) }
  }
  const api = {
    setPlace, setView, setChickens,
    setPiece, setHeld,
    setHeat(t) { heat = t },
    setDip(d) { dip = d },
    pump() { pumpT = 0.3 },
    strike(good) {
      strikeT = 0.22; swingT = 0.25
      if (piece) burst(piece.position.clone().add(new THREE.Vector3(0.15, 0.05, 0)), good ? 18 : 8, good ? 0xffc040 : 0xff6a20)
    },
    grinding(on) { grindT = on ? 1 : 0 },
    swing() { swingT = 0.3 },
    block(side) { blockT = 0.3; blockSide = side },
    hiss() { if (piece) puff(piece.position.clone().add(new THREE.Vector3(0, 0.1, 0))) },
    shatter(where) { burst(where || piece?.position || new THREE.Vector3(0, 1, -2), 30, 0xd8d8e8, 3.5) },
    // mining and chopping
    hitThing(obj) { if (!obj) return; obj.userData.shake = 0.25; burst(obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.3, 0.3)), 10, place === 'forest' ? 0xc8a070 : 0xd8d0c0, 2) },
    breakThing(obj) { if (obj) obj.userData.gone = 1 },
    // stand chopped trees back up and bring mined veins back (only the things you can click, not the ground!)
    resetPlace(p) { for (const o of places[p]?.children || []) { if (!o.userData.click) continue; o.visible = true; o.userData.gone = 0; o.rotation.x = 0; o.scale.setScalar(1) } if (p === 'pass') places.pass.userData.golem.visible = false },
    // rack: show your best pieces
    setRack(list) {
      const key = JSON.stringify(list.map(i => [i.id, i.q]))
      if (key === rackKey) return
      rackKey = key
      const rack = places.forge.userData.rack
      for (const c of [...rack.children]) if (c.userData.shown) rack.remove(c)
      list.forEach((it, i) => {
        const o = buildItem(it.item, it.metal, { hilt: true, gem: it.gem, string: true, gadget: true, chain: true, polish: it.q / 100, wearer: true })
        const col = i % 3, row = Math.floor(i / 3)
        o.position.set(-1.1 + col * 1.1, 1.35 - row * 1, 0.25)
        if (ITEMS[it.item].armor) o.position.y -= 0.25
        else o.rotation.z = Math.PI / 2 - 0.3
        o.scale.setScalar(ITEMS[it.item].kind === 'halberd' || ITEMS[it.item].kind === 'spear' || ITEMS[it.item].kind === 'bow' ? 0.5 : 0.8)
        o.userData.shown = true
        rack.add(o)
      })
    },
    // sparring / the guardian
    foe(which) { return which === 'golem' ? places.pass.userData.golem : places.yard.userData.guard },
    showGolem(on) { places.pass.userData.golem.visible = on },
    pose(which, p, t) {
      const f = api.foe(which), { armR, armL } = f.userData
      // p: 'idle' | 'left' | 'right' | 'high' | 'hit' | 'down'
      const want = { idle: [0, 0], left: [-1.2, 0.9], right: [-1.2, -0.9], high: [-2.6, 0], hit: [0.4, 0], down: [0, 0] }[p] || [0, 0]
      armR.rotation.x += (want[0] - armR.rotation.x) * Math.min(1, t * 10)
      armR.rotation.z += (want[1] - armR.rotation.z) * Math.min(1, t * 10)
      armL.rotation.x = p === 'hit' ? -0.6 : -0.3
      f.rotation.x = p === 'hit' ? -0.15 : p === 'down' ? -1.4 : 0
    },
    cutDummy(clean) { const r = places.range.userData; r.top.userData.fall = clean ? 1 : 0.3; burst(r.top.getWorldPosition(new THREE.Vector3()), 20, 0xd8b85a, 2) },
    resetRange() { const r = places.range.userData; r.top.position.set(0, 1.1, 0); r.top.rotation.set(0, 0, 0); r.top.userData.fall = 0 },
    clangPlate() { const r = places.range.userData; burst(r.plate.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.3, 0.1)), 16, 0xffd23f, 2.5); r.plate.userData.shake = 0.3 },
    arrow(score) { const r = places.range.userData; const a = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), lam(0x6a4428)); a.rotation.x = Math.PI / 2; const off = (1 - score) * 0.5; a.position.set(r.target.position.x + (Math.random() - 0.5) * off, 1.3 + (Math.random() - 0.5) * off, r.target.position.z + 0.3); r.target.parent.add(a); setTimeout(() => r.target.parent.remove(a), 6000) },
    dispose() {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur)
      canvas.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('resize', resize)
      renderer.dispose(); pmrem.dispose(); renderer.forceContextLoss?.()
    },
    debug: { scene, cam, places, THREE, me, WALK },
    // walking: on-screen buttons, the little map, and treasure you've found
    press(k, on) { if (k === 'jump') { if (on) keys.jump = true } else keys[k] = on },
    where() { return { place, x: me.x, z: me.z, y: me.y, yaw: me.yaw, walking: walking() } },
    enterNear() { if (near && walking()) opts.onEnter?.(near) },
    setFound(found) { for (const c of chests) { const open = !!found[c.userData.secret]; c.userData.lid.rotation.x = open ? -1.9 : 0; c.userData.glow.visible = !open; if (c.userData.gem) c.userData.gem.visible = !open } },
  }
  // ── every frame ──
  let T = 0, last = performance.now(), raf = 0
  function frame(now) {
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.1)
    T += dt
    if (walking()) {
      if (opts.canWalk?.() !== false) moveMe(dt); else blur()
      const bob = me.y > 0.01 && me.vy !== 0 ? 0 : Math.sin(me.moved * 2.4) * 0.04
      camPos.lerp(new THREE.Vector3(me.x, me.y + 1.62 + bob, me.z), Math.min(1, dt * 12))
      cam.position.copy(camPos)
      const cp = Math.cos(me.pitch), dir = new THREE.Vector3(-Math.sin(me.yaw) * cp, Math.sin(me.pitch), -Math.cos(me.yaw) * cp)
      camLook.copy(camPos).add(dir.multiplyScalar(3)); wantLook.copy(camLook)
      cam.lookAt(camLook)
    } else {
      camPos.lerp(wantPos, Math.min(1, dt * 4)); camLook.lerp(wantLook, Math.min(1, dt * 4))
      cam.position.copy(camPos)
      const dir = camLook.clone().sub(camPos)
      if (freeLook) { dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); const r = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(); dir.applyAxisAngle(r, pitch) }
      cam.lookAt(camPos.clone().add(dir))
    }
    if (place === 'town') TOWN.folk.forEach((f, i) => { f.position.y = (f.scale.x < 1 ? 0.3 : 1) + Math.abs(Math.sin(T * 2 + i)) * 0.06 })
    for (const c of chests) if (c.visible && c.userData.glow.visible) c.userData.glow.intensity = 1.2 + Math.sin(T * 3) * 0.5
    // the fire
    const F = places.forge.userData
    const fire = 0.5 + heat * 0.8
    F.fireL.intensity = (3 + fire * 4) * (0.9 + Math.sin(T * 17) * 0.06 + Math.sin(T * 7.3) * 0.05)
    F.mouth.material.color.copy(heatColor(0.55 + heat * 0.4))
    F.coals.forEach((c, i) => c.material.color.copy(heatColor(0.5 + heat * 0.45 + Math.sin(T * 3 + i) * 0.05)))
    pumpT = Math.max(0, pumpT - dt)
    const sq = Math.sin(Math.min(1, pumpT / 0.3) * Math.PI)
    F.belTop.position.y = 0.75 - sq * 0.15; F.belBag.scale.y = 1 - sq * 0.6
    F.wheel.rotation.y += dt * (grindT ? 18 : 0.3)
    if (grindT && piece && Math.random() < 0.7) burst(piece.position.clone().add(new THREE.Vector3(0.2, 0, 0)), 2, 0xffc040, 3)
    if (piece) {
      setHeat(piece, piece.userData.at === 'furnace' || piece.userData.at === 'anvil' || piece.userData.at === 'quench' ? heat : 0)
      if (piece.userData.at === 'quench') piece.position.y = 0.95 - dip * 0.5
      if (piece.userData.magic) piece.userData.magic.intensity = 0.5 + Math.sin(T * 4) * 0.25
      if (piece.userData.gem) piece.userData.gem.rotation.y += dt * 2
      if (piece.userData.spin) piece.userData.spin.rotation.z += dt * 2
    }
    // sparks and steam
    for (const s of [...sparks]) { s.userData.t -= dt; s.userData.v.y -= dt * 6; s.position.addScaledVector(s.userData.v, dt); if (s.userData.t <= 0) { scene.remove(s); sparks.splice(sparks.indexOf(s), 1) } }
    for (const s of [...steam]) { s.userData.t -= dt; s.position.y += dt * 0.8; s.scale.setScalar(1 + (2 - s.userData.t)); s.material.opacity = Math.max(0, s.userData.t * 0.3); if (s.userData.t <= 0) { scene.remove(s); steam.splice(steam.indexOf(s), 1) } }
    // the thing in your hands
    if (held) {
      swingT = Math.max(0, swingT - dt); blockT = Math.max(0, blockT - dt)
      const b = held.userData.base, k = Math.sin(Math.min(1, swingT / 0.25) * Math.PI)
      held.position.y = b.y + Math.sin(T * 2) * 0.005 + k * 0.08
      held.rotation.x = b.rx - k * 1.3
      held.position.x = 0.32 - (blockT > 0 ? 0.25 * blockSide : 0)
      held.rotation.z = -0.25 + (blockT > 0 ? 0.9 * blockSide : 0)
    }
    // shaking & falling things
    for (const p of [places.mines, places.forest]) for (const o of p.children) {
      if (o.userData.shake > 0) { o.userData.shake -= dt; o.rotation.z = Math.sin(o.userData.shake * 60) * 0.05 }
      if (o.userData.gone) { if (p === places.forest) { o.rotation.x = Math.min(Math.PI / 2, o.rotation.x + dt * 1.5); if (o.rotation.x >= Math.PI / 2) o.visible = false } else { o.scale.multiplyScalar(0.9); if (o.scale.x < 0.05) { o.visible = false; o.scale.setScalar(1) } } }
    }
    places.forest.userData.smoke.forEach((s, i) => { s.position.y = 1 + ((T * 0.4 + i * 0.4) % 2.4); s.material.opacity = 0.4 - (s.position.y - 1) * 0.15 })
    const R = places.range.userData
    if (R.top.userData.fall) { R.top.position.y = Math.max(0.2, R.top.position.y - dt * 2 * R.top.userData.fall); R.top.rotation.z = Math.min(1.4, R.top.rotation.z + dt * 3 * R.top.userData.fall); R.top.position.x += dt * 0.6 * R.top.userData.fall }
    if (R.plate.userData.shake > 0) { R.plate.userData.shake -= dt; R.plate.rotation.z = Math.sin(R.plate.userData.shake * 80) * 0.05 }
    for (const c of chickens) {
      const d = c.userData.goal.clone().sub(c.position); d.y = 0
      if (d.length() < 0.1 || Math.random() < dt * 0.3) c.userData.goal.set(-4 + Math.random() * 7, 0, -0.5 + Math.random() * 4)
      else { d.normalize(); c.position.addScaledVector(d, dt * 0.6); c.rotation.y = Math.atan2(d.x, d.z) }
      c.position.y = Math.abs(Math.sin(T * 9 + c.position.x)) * 0.03
    }
    for (const k of places.tourney.userData.knights) k.userData.armR.rotation.x = Math.sin(T * 3 + k.position.x) * 1.2 - 0.6
    renderer.render(scene, cam)
  }
  raf = requestAnimationFrame(frame)
  const dispose0 = api.dispose
  api.dispose = () => { cancelAnimationFrame(raf); dispose0() }
  setPlace('forge')
  return api
}
