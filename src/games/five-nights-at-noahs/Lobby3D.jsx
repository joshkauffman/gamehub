// ── 5 Nights at Noah's — the 3D lobby ──────────────────────────────────
// A cozy (slightly creepy) library you walk around in first person:
//   • the night doors along the back wall (5 nights + 3 expansions)
//   • the shop counter, run by Bolt the friendly shop robot
//   • the red phone booth for playing with friends (room codes)
//   • a mirror showing your hat and outfit, a trophy shelf, and the
//     switched-off Noah animatronic slumped in the corner…
// Decorations you buy in the shop appear around the room.

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import styles from './FiveNightsAtNoahs.module.css'
import { ALL_NIGHTS } from './constants.js'
import { makeNoah, makeKid, animateNoah } from './models.js'
import { toonMat, addInkOutline } from '../shared/charKit.js'

const ROOM_W = 26, ROOM_D = 20, ROOM_H = 6
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
const cyl = (rt, rb, h, mat, s = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), mat)
const sph = (r, mat, ws = 16, hs = 12) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat)
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })

function textTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}
function sign(text, w, h, { bg = '#2a1a3a', fg = '#ffd86a', size = 44 } = {}) {
  const tex = textTex(512, 128, (ctx, cw, ch) => {
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(4, 4, cw - 8, ch - 8, 28); ctx.fill()
    ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.stroke()
    ctx.fillStyle = fg; ctx.font = `900 ${size}px "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(text, cw / 2, ch / 2 + 2)
  })
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0')

// Night doors: positions along the back wall (z = -ROOM_D/2).
export const DOOR_X = (i) => -ROOM_W / 2 + 2.2 + i * ((ROOM_W - 4.4) / 7)

function buildRoom(scene, info) {
  const g = new THREE.Group(); scene.add(g)
  // floor: warm planks + a big round rug
  const plank = textTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6a4428'; ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 16) { ctx.fillStyle = y % 32 ? '#73492b' : '#5e3c22'; ctx.fillRect(0, y, w, 14); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, y + 14, w, 2); ctx.fillRect(((y * 7) % w), y, 2, 14) }
  })
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(ROOM_W / 3, ROOM_D / 3)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), new THREE.MeshLambertMaterial({ map: plank }))
  floor.rotation.x = -Math.PI / 2; g.add(floor)
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshLambertMaterial({ color: 0x7a1a2a }))
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, 1); g.add(rug)
  const rugIn = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.5, 40), new THREE.MeshLambertMaterial({ color: 0xd8a83a }))
  rugIn.rotation.x = -Math.PI / 2; rugIn.position.set(0, 0.02, 1); g.add(rugIn)
  // walls + ceiling
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x3a2a3a })
  const back = box(ROOM_W, ROOM_H, 0.3, wallMat); back.position.set(0, ROOM_H / 2, -ROOM_D / 2); g.add(back)
  const front = box(ROOM_W, ROOM_H, 0.3, wallMat); front.position.set(0, ROOM_H / 2, ROOM_D / 2); g.add(front)
  const left = box(0.3, ROOM_H, ROOM_D, wallMat); left.position.set(-ROOM_W / 2, ROOM_H / 2, 0); g.add(left)
  const right = box(0.3, ROOM_H, ROOM_D, wallMat); right.position.set(ROOM_W / 2, ROOM_H / 2, 0); g.add(right)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), new THREE.MeshLambertMaterial({ color: 0x1e141e }))
  ceil.rotation.x = Math.PI / 2; ceil.position.y = ROOM_H; g.add(ceil)
  // wood trim
  for (const [x, z, w, d] of [[0, -ROOM_D / 2 + 0.2, ROOM_W, 0.1], [0, ROOM_D / 2 - 0.2, ROOM_W, 0.1]]) { const t = box(w, 0.4, d, toonMat(0x4a2e1a)); t.position.set(x, 0.2, z); g.add(t) }

  // bookshelves along the side walls, full of colorful books
  const bookColors = [0x8a1a2a, 0x1a4a8a, 0x2a6a3a, 0xd8a83a, 0x6a2a8a, 0xc85a1a, 0x2a8a8a]
  const shelfMat = toonMat(0x4a2e1a)
  for (const sideX of [-ROOM_W / 2 + 0.5, ROOM_W / 2 - 0.5]) {
    for (let k = 0; k < 3; k++) {
      const z = -5 + k * 5
      if (sideX > 0 && k === 1) continue // the shop sits here
      if (sideX < 0 && k === 1) continue // the phone booth sits here
      const sh = new THREE.Group(); sh.position.set(sideX, 0, z); sh.rotation.y = sideX < 0 ? Math.PI / 2 : -Math.PI / 2
      const frame = box(3.2, 3.6, 0.7, shelfMat); frame.position.y = 1.8; sh.add(frame)
      for (let r = 0; r < 4; r++) {
        let x = -1.45
        while (x < 1.4) {
          const bw = 0.12 + ((x * 97 + r * 13) % 7) * 0.02
          const b = box(bw, 0.6 + ((x * 31 + r) % 3) * 0.08, 0.5, toonMat(bookColors[Math.abs(Math.round(x * 50 + r * 3)) % bookColors.length]))
          b.position.set(x + bw / 2, 0.45 + r * 0.85 + b.geometry.parameters.height / 2 - 0.3, 0.12); sh.add(b)
          x += bw + 0.02
        }
      }
      g.add(sh)
    }
  }

  // warm hanging lamps
  for (const [x, z] of [[-7, -2], [0, 1], [7, -2], [-6, 6], [6, 6]]) {
    const cord = cyl(0.02, 0.02, 1.4, toonMat(0x1a1a1a)); cord.position.set(x, ROOM_H - 0.7, z); g.add(cord)
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.45, 16, 1, true), toonMat(0xd8a83a, { side: THREE.DoubleSide })); shade.position.set(x, ROOM_H - 1.55, z); g.add(shade)
    const bulb = sph(0.14, glow(0xfff0c0), 10, 8); bulb.position.set(x, ROOM_H - 1.72, z); g.add(bulb)
    const l = new THREE.PointLight(0xffd8a0, 9, 11, 1.6); l.position.set(x, ROOM_H - 1.9, z); g.add(l)
  }

  // ── night doors
  const doors = []
  ALL_NIGHTS.forEach((n, i) => {
    const x = DOOR_X(i), z = -ROOM_D / 2 + 0.2
    const dg = new THREE.Group(); dg.position.set(x, 0, z); g.add(dg)
    const locked = !info.unlocked[i]
    const frame = box(2.1, 3.3, 0.3, toonMat(0x2a1a12)); frame.position.y = 1.65; dg.add(frame)
    const panel = box(1.7, 2.9, 0.1, new THREE.MeshLambertMaterial({ color: locked ? 0x3a3a3a : n.bookColor })); panel.position.set(0, 1.45, 0.16); dg.add(panel)
    const knob = sph(0.07, toonMat(0xffd23a)); knob.position.set(0.6, 1.4, 0.24); dg.add(knob)
    // book-cover sign over the door
    const label = sign(n.book.length > 14 ? n.book.replace('Diary of a ', '') : n.book, 2.2, 0.55, { bg: hex(n.bookColor), fg: '#fff6d8', size: n.book.length > 12 ? 38 : 46 })
    label.position.set(0, 3.6, 0.2); dg.add(label)
    const num = sign(n.pack ? '★ BONUS' : `NIGHT ${i + 1}`, 1.4, 0.35, { bg: '#1a1020', fg: n.pack ? '#ff8ae8' : '#ffd86a', size: 54 })
    num.position.set(0, 4.15, 0.2); dg.add(num)
    // status emblem on the door: lock / star / glowing book
    const emb = sign(locked ? (n.pack ? '🛒 SHOP' : '🔒') : info.cleared[i] ? '⭐' : '📖', 0.9, 0.45, { bg: 'rgba(0,0,0,0.6)', fg: locked ? '#ff8a8a' : '#ffd86a', size: 58 })
    emb.position.set(0, 1.9, 0.23); dg.add(emb)
    // glow on the floor in front of open doors
    if (!locked) { const gl = new THREE.PointLight(n.bookColor, 4, 4, 2); gl.position.set(0, 1.2, 1.0); dg.add(gl) }
    doors.push({ i, x, z: z + 1.4, locked })
  })

  // ── shop counter (right wall) with Bolt the shop robot
  const shop = new THREE.Group(); shop.position.set(ROOM_W / 2 - 2.2, 0, 0); g.add(shop)
  const counter = box(1.4, 1.1, 4.2, toonMat(0x8a5a2a)); counter.position.y = 0.55; shop.add(counter)
  const top = box(1.6, 0.1, 4.4, toonMat(0xd8a83a)); top.position.y = 1.15; shop.add(top)
  for (let k = 0; k < 4; k++) { const jar = cyl(0.18, 0.18, 0.35, new THREE.MeshLambertMaterial({ color: [0xff5a5a, 0x5ab8ff, 0xffd23a, 0x6aff8a][k], transparent: true, opacity: 0.8 })); jar.position.set(0, 1.38, -1.5 + k); shop.add(jar) }
  const bolt = new THREE.Group(); bolt.position.set(1.0, 0, 0); shop.add(bolt)
  const bBody = cyl(0.4, 0.45, 1.1, toonMat(0x5ac8d8)); bBody.position.y = 1.2; bolt.add(bBody)
  const bHead = box(0.7, 0.55, 0.6, toonMat(0x8ae0ec)); bHead.position.y = 2.05; bolt.add(bHead)
  for (const s of [-1, 1]) { const e = sph(0.09, glow(0x2a2a40)); e.position.set(-0.31, 2.1, s * 0.15); bolt.add(e) }
  const smile = box(0.03, 0.06, 0.26, glow(0x2a2a40)); smile.position.set(-0.31, 1.92, 0); bolt.add(smile)
  const ant = cyl(0.02, 0.02, 0.3, toonMat(0x3a3a44)); ant.position.y = 2.45; bolt.add(ant)
  const antB = sph(0.07, glow(0xff5a5a)); antB.position.y = 2.62; bolt.add(antB)
  const tie = box(0.05, 0.15, 0.3, toonMat(0xff5a5a)); tie.position.set(-0.4, 1.65, 0); bolt.add(tie)
  addInkOutline(bolt, { width: 0.006 })
  const shopSign = sign('🛒 SHOP', 2.6, 0.7, { bg: '#1a3a2a', fg: '#6aff8a' }); shopSign.position.set(ROOM_W / 2 - 0.2, 3.6, 0); shopSign.rotation.y = -Math.PI / 2; g.add(shopSign)
  const shopLight = new THREE.PointLight(0x9affb0, 6, 7, 1.6); shopLight.position.set(ROOM_W / 2 - 2.5, 3, 0); g.add(shopLight)

  // ── phone booth (left wall) for playing with friends
  const booth = new THREE.Group(); booth.position.set(-ROOM_W / 2 + 1.4, 0, 0); g.add(booth)
  const red = toonMat(0xc82a2a)
  for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const post = box(0.16, 3, 0.16, red); post.position.set(x, 1.5, z); booth.add(post) }
  const roof = box(1.7, 0.35, 1.7, red); roof.position.y = 3.15; booth.add(roof)
  const boothBack = box(0.1, 3, 1.4, red); boothBack.position.set(-0.75, 1.5, 0); booth.add(boothBack)
  for (const z of [-0.75, 0.75]) { const glass = box(1.4, 2.4, 0.05, new THREE.MeshLambertMaterial({ color: 0xa8d8ff, transparent: true, opacity: 0.25 })); glass.position.set(0, 1.5, z); booth.add(glass) }
  const phone = box(0.2, 0.45, 0.35, toonMat(0x1a1a1a)); phone.position.set(-0.6, 1.6, 0); booth.add(phone)
  const boothSign = sign('👥 FRIENDS', 1.6, 0.4, { bg: '#c82a2a', fg: '#fff', size: 48 }); boothSign.position.set(0.86, 3.15, 0); boothSign.rotation.y = Math.PI / 2; booth.add(boothSign)
  const boothLight = new THREE.PointLight(0xffb0a0, 5, 6, 1.6); boothLight.position.set(-ROOM_W / 2 + 2.5, 2.6, 0); g.add(boothLight)

  // ── mirror + your character (front wall, left)
  const mirrorX = -5, mirrorZ = ROOM_D / 2 - 0.3
  const mFrame = box(2.2, 3.2, 0.15, toonMat(0xd8a83a)); mFrame.position.set(mirrorX, 1.9, mirrorZ); g.add(mFrame)
  const mGlass = box(1.9, 2.9, 0.05, new THREE.MeshLambertMaterial({ color: 0x9ab8d8 })); mGlass.position.set(mirrorX, 1.9, mirrorZ - 0.1); g.add(mGlass)
  const youSign = sign('🪞 YOU', 1.2, 0.3, { bg: '#1a1020', fg: '#ffd86a', size: 56 }); youSign.position.set(mirrorX, 3.75, mirrorZ - 0.1); youSign.rotation.y = Math.PI; g.add(youSign)
  const kid = makeKid('#ff5a5a', info.look); kid.position.set(mirrorX, 0.25, mirrorZ - 0.6)
  const pedestal = cyl(0.6, 0.7, 0.25, toonMat(0x4a2e1a)); pedestal.position.set(mirrorX, 0.12, mirrorZ - 0.6); g.add(pedestal)
  addInkOutline(kid, { width: 0.006 })
  g.add(kid)

  // ── trophy shelf (front wall, right): a star for every night survived
  const tX = 5, tZ = ROOM_D / 2 - 0.4
  const tShelf = box(4.4, 0.12, 0.6, toonMat(0x4a2e1a)); tShelf.position.set(tX, 1.6, tZ); g.add(tShelf)
  const tShelf2 = tShelf.clone(); tShelf2.position.y = 2.6; g.add(tShelf2)
  const tSign = sign('🏆 TROPHIES', 2.2, 0.5, { bg: '#1a1020', fg: '#ffd86a', size: 48 }); tSign.position.set(tX, 3.4, tZ - 0.1); tSign.rotation.y = Math.PI; g.add(tSign)
  ALL_NIGHTS.forEach((n, i) => {
    const row = i < 4 ? 0 : 1, col = i % 4
    const x = tX - 1.6 + col * 1.07, y = 1.66 + row
    if (info.cleared[i]) {
      const cup = new THREE.Group(); cup.position.set(x, y, tZ)
      const bowl = cyl(0.2, 0.08, 0.3, toonMat(0xffd23a)); bowl.position.y = 0.35; cup.add(bowl)
      const stem = cyl(0.04, 0.04, 0.2, toonMat(0xffd23a)); stem.position.y = 0.1; cup.add(stem)
      const base = box(0.3, 0.06, 0.3, toonMat(n.bookColor)); base.position.y = 0.03; cup.add(base)
      g.add(cup)
    } else { const ph = box(0.22, 0.02, 0.22, toonMat(0x2a1a12)); ph.position.set(x, y + 0.02, tZ); g.add(ph) }
  })

  // ── Noah, switched off, slumped in the corner… (his eyes flicker now and then)
  const noah = makeNoah('rider')
  noah.position.set(ROOM_W / 2 - 1.5, 0, ROOM_D / 2 - 1.6); noah.rotation.y = -Math.PI * 0.75
  noah.userData.body.rotation.x = 0.25; noah.userData.head.rotation.z = 0.5
  g.add(noah)
  const chainSign = sign('DO NOT TURN ON', 1.6, 0.4, { bg: '#ffd23a', fg: '#1a1020', size: 40 }); chainSign.position.set(ROOM_W / 2 - 2.2, 1.1, ROOM_D / 2 - 2.5); chainSign.rotation.y = -Math.PI * 0.75; g.add(chainSign)

  // ── exit back to the GameHub (front wall center)
  const exitDoor = box(1.8, 3, 0.15, toonMat(0x5a3a22)); exitDoor.position.set(0, 1.5, ROOM_D / 2 - 0.2); g.add(exitDoor)
  const exitSign = sign('← GAMEHUB', 1.8, 0.45, { bg: '#0a2a0a', fg: '#5aff7a', size: 50 }); exitSign.position.set(0, 3.4, ROOM_D / 2 - 0.3); exitSign.rotation.y = Math.PI; g.add(exitSign)

  // ── decorations from the shop
  const decor = new Set(info.decor)
  const extras = { disco: null, fish: [] }
  if (decor.has('decor:couch')) {
    const c = new THREE.Group(); c.position.set(-3.4, 0, 3.2)
    const seat = box(3.2, 0.5, 1.1, toonMat(0x3a6ab8)); seat.position.y = 0.45; c.add(seat)
    const backrest = box(3.2, 0.9, 0.3, toonMat(0x3a6ab8)); backrest.position.set(0, 0.95, 0.45); c.add(backrest)
    for (const s of [-1, 1]) { const arm = box(0.3, 0.75, 1.1, toonMat(0x2a5aa8)); arm.position.set(s * 1.6, 0.6, 0); c.add(arm) }
    for (let k = 0; k < 2; k++) { const pillow = box(0.6, 0.5, 0.2, toonMat([0xffd23a, 0xff5a8a][k])); pillow.position.set(-0.8 + k * 1.6, 1.0, 0.25); pillow.rotation.z = 0.2 - k * 0.4; c.add(pillow) }
    addInkOutline(c, { width: 0.005 }); g.add(c)
  }
  if (decor.has('decor:lavalamp')) {
    for (const [x, z, col] of [[-8, 7.8, 0xff4a2a], [8, 7.8, 0x4aff9a], [-11.5, -8.4, 0xb04aff]]) {
      const l = new THREE.Group(); l.position.set(x, 0, z)
      const base = cyl(0.25, 0.3, 0.35, toonMat(0xc8c8d0)); base.position.y = 0.18; l.add(base)
      const glass = cyl(0.15, 0.25, 1.0, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75 })); glass.position.y = 0.85; l.add(glass)
      for (let k = 0; k < 3; k++) { const blob = sph(0.08 + k * 0.02, glow(0xffffff)); blob.position.y = 0.6 + k * 0.25; blob.userData.lava = k; l.add(blob); extras.fish.push(blob) }
      const pl = new THREE.PointLight(col, 4, 5, 1.8); pl.position.y = 1; l.add(pl)
      g.add(l)
    }
  }
  if (decor.has('decor:fort')) {
    const f = new THREE.Group(); f.position.set(-8.5, 0, 4.5)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { if (r === 3 && k % 2) continue; const b = box(0.55, 0.22, 0.4, toonMat(bookColors[(r + k) % bookColors.length])); const a = k / 6 * Math.PI * 2; b.position.set(Math.cos(a) * 1.0, 0.11 + r * 0.23, Math.sin(a) * 1.0); b.rotation.y = -a; f.add(b) }
    const flag = box(0.02, 0.9, 0.02, toonMat(0x4a2e1a)); flag.position.set(0, 1.4, 0); f.add(flag)
    const cloth = box(0.4, 0.25, 0.02, toonMat(0xff4a4a)); cloth.position.set(0.2, 1.7, 0); f.add(cloth)
    g.add(f)
  }
  if (decor.has('decor:fishtank')) {
    const t = new THREE.Group(); t.position.set(8.5, 0, 4)
    const stand = box(2.2, 0.8, 0.9, toonMat(0x4a2e1a)); stand.position.y = 0.4; t.add(stand)
    const water = box(2.0, 1.2, 0.8, new THREE.MeshLambertMaterial({ color: 0x3ab8ff, transparent: true, opacity: 0.45 })); water.position.y = 1.4; t.add(water)
    for (let k = 0; k < 4; k++) { const fish = sph(0.1, toonMat([0xff8a1a, 0xffd23a, 0xff5ab8, 0x5affe8][k])); fish.scale.set(1.6, 1, 0.6); fish.position.set(-0.6 + k * 0.4, 1.2 + (k % 2) * 0.4, 0); fish.userData.fish = k; t.add(fish); extras.fish.push(fish) }
    const pl = new THREE.PointLight(0x5ac8ff, 3, 4, 2); pl.position.set(0, 1.6, 0.5); t.add(pl)
    g.add(t)
  }
  if (decor.has('decor:disco')) {
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: 0xe8e8f0, metalness: 0.9, roughness: 0.2, flatShading: true }))
    ball.position.set(0, ROOM_H - 1.2, 1); g.add(ball)
    const spots = []
    for (let k = 0; k < 3; k++) { const sp = new THREE.SpotLight([0xff4ad8, 0x4ad8ff, 0xffd23a][k], 18, 16, 0.3, 0.5, 1.2); sp.position.copy(ball.position); sp.target.position.set(0, 0, 1); g.add(sp, sp.target); spots.push(sp) }
    extras.disco = { ball, spots }
  }
  if (decor.has('decor:arcade')) {
    const a = new THREE.Group(); a.position.set(-10.5, 0, 7.5); a.rotation.y = Math.PI * 0.75
    const cab = box(1.1, 2.2, 0.9, toonMat(0x2a1a5a)); cab.position.y = 1.1; a.add(cab)
    const screen = box(0.9, 0.7, 0.05, glow(0x5affe8)); screen.position.set(0, 1.55, -0.46); a.add(screen)
    const panel = box(1.0, 0.1, 0.4, toonMat(0xff4ad8)); panel.position.set(0, 1.0, -0.6); a.add(panel)
    addInkOutline(a, { width: 0.005 }); g.add(a)
    extras.arcadeScreen = screen
  }
  if (decor.has('decor:statue')) {
    const st = makeNoah('wizard')
    st.traverse(o => { if (o.isMesh && !o.material?.userData?.isInk) o.material = new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.8, roughness: 0.3 }) })
    st.position.set(0, 0.6, -4.2); st.scale.setScalar(0.9)
    const plinth = box(1.4, 0.6, 1.4, toonMat(0xe8e4d8)); plinth.position.set(0, 0.3, -4.2)
    g.add(plinth, st)
  }
  if (decor.has('decor:dragon')) {
    const d = new THREE.Group(); d.position.set(9.5, 0, -6.5); d.rotation.y = -Math.PI * 0.3
    const body = sph(1.0, toonMat(0x3aa85a)); body.scale.set(1, 0.8, 1.3); body.position.y = 0.8; d.add(body)
    const head = sph(0.6, toonMat(0x3aa85a)); head.position.set(0, 1.6, -1.0); d.add(head)
    for (const s of [-1, 1]) { const e = sph(0.13, toonMat(0xffffff)); e.position.set(s * 0.22, 1.75, -1.5); d.add(e); const pu = sph(0.06, glow(0x1a1a1a)); pu.position.set(s * 0.22, 1.75, -1.62); d.add(pu); const wing = box(0.1, 0.8, 1.0, toonMat(0x8ae08a)); wing.position.set(s * 1.0, 1.3, 0); wing.rotation.z = s * 0.6; d.add(wing) }
    const belly = sph(0.7, toonMat(0xffe8a0)); belly.scale.set(0.9, 0.7, 0.5); belly.position.set(0, 0.7, -0.7); d.add(belly)
    addInkOutline(d, { width: 0.006 }); g.add(d)
  }

  // things you can walk up to (x, z, radius, what)
  const spots = [
    ...doors.map(d => ({ x: d.x, z: d.z, r: 1.3, kind: 'door', i: d.i })),
    { x: ROOM_W / 2 - 3.6, z: 0, r: 2.0, kind: 'shop' },
    { x: -ROOM_W / 2 + 2.8, z: 0, r: 1.8, kind: 'friends' },
    { x: mirrorX, z: mirrorZ - 1.9, r: 1.5, kind: 'mirror' },
    { x: 0, z: ROOM_D / 2 - 1.3, r: 1.3, kind: 'exit' },
    { x: tX, z: tZ - 1.4, r: 1.5, kind: 'trophies' },
    { x: ROOM_W / 2 - 2.6, z: ROOM_D / 2 - 2.6, r: 1.6, kind: 'noah' },
  ]
  // solid things you bump into (axis-aligned boxes: x0, z0, x1, z1)
  const solids = [
    [ROOM_W / 2 - 3.0, -2.3, ROOM_W / 2, 2.3], // shop
    [-ROOM_W / 2, -0.9, -ROOM_W / 2 + 2.3, 0.9], // booth
    [ROOM_W / 2 - 2.4, ROOM_D / 2 - 2.4, ROOM_W / 2, ROOM_D / 2], // Noah
    [mirrorX - 0.8, mirrorZ - 1.1, mirrorX + 0.8, ROOM_D / 2], // mirror pedestal
  ]
  if (decor.has('decor:couch')) solids.push([-5.2, 2.6, -1.6, 3.9])
  if (decor.has('decor:fort')) solids.push([-9.7, 3.3, -7.3, 5.7])
  if (decor.has('decor:fishtank')) solids.push([7.3, 3.5, 9.7, 4.5])
  if (decor.has('decor:statue')) solids.push([-0.8, -4.9, 0.8, -3.5])
  if (decor.has('decor:dragon')) solids.push([8.2, -7.8, 10.8, -5.2])
  if (decor.has('decor:arcade')) solids.push([-11.2, 6.8, -9.8, 8.2])
  return { g, spots, solids, noah, kid, extras, antB }
}

export default function Lobby3D({ info, onAction, overlayOpen, startPos }) {
  const mountRef = useRef(null)
  const [prompt, setPrompt] = useState(null)
  const [locked, setLocked] = useState(false)
  const overlayRef = useRef(overlayOpen)
  overlayRef.current = overlayOpen
  const actionRef = useRef(onAction)
  actionRef.current = onAction

  useEffect(() => {
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x120a14)
    scene.fog = new THREE.Fog(0x120a14, 14, 34)
    scene.add(new THREE.AmbientLight(0x8a7a9a, 0.9))
    scene.add(new THREE.HemisphereLight(0xffe0c0, 0x2a1a2a, 0.5))
    const camera = new THREE.PerspectiveCamera(70, mount.clientWidth / mount.clientHeight, 0.05, 100)
    const room = buildRoom(scene, info)
    if (import.meta.env.DEV) window.__lobby3d = { player: null, spots: room.spots }

    const p = { x: startPos?.x ?? 0, z: startPos?.z ?? 7.6, yaw: startPos?.yaw ?? 0, pitch: -0.05 }
    if (import.meta.env.DEV) window.__lobby3d.player = p
    const keys = new Set()
    let mdx = 0, mdy = 0, interact = false
    const onKeyDown = (e) => {
      if (overlayRef.current) return
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) interact = true
      keys.add(e.code)
    }
    const onKeyUp = (e) => keys.delete(e.code)
    const onMouseMove = (e) => { if (document.pointerLockElement === renderer.domElement) { mdx += e.movementX; mdy += e.movementY } }
    const onMouseDown = () => {
      if (overlayRef.current) return
      if (document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.()
      else interact = true
    }
    const onLockChange = () => setLocked(document.pointerLockElement === renderer.domElement)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('mousemove', onMouseMove)
    document.addEventListener('pointerlockchange', onLockChange)
    renderer.domElement.addEventListener('mousedown', onMouseDown)
    const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
    window.addEventListener('resize', onResize)

    const blocked = (x, z) => {
      const r = 0.35
      if (x < -ROOM_W / 2 + 0.9 || x > ROOM_W / 2 - 0.9 || z < -ROOM_D / 2 + 1.0 || z > ROOM_D / 2 - 0.8) return true
      return room.solids.some(([x0, z0, x1, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r)
    }
    let near = null, last = performance.now(), raf = 0, t = 0
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt
      if (!overlayRef.current) {
        p.yaw -= mdx * 0.0024 + ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * 2.2 * dt
        p.pitch = Math.max(-1.1, Math.min(1.1, p.pitch - mdy * 0.0022))
        const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw)
        let mx = 0, mz = 0
        if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += fx; mz += fz }
        if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= fx; mz -= fz }
        if (keys.has('KeyA')) { mx -= rx; mz -= rz }
        if (keys.has('KeyD')) { mx += rx; mz += rz }
        const ml = Math.hypot(mx, mz)
        if (ml > 0) {
          const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6 : 3.6) * dt / ml
          if (!blocked(p.x + mx * sp, p.z)) p.x += mx * sp
          if (!blocked(p.x, p.z + mz * sp)) p.z += mz * sp
        }
      }
      mdx = 0; mdy = 0
      // what are you standing next to (and roughly facing)?
      let best = null
      for (const s of room.spots) {
        const d = Math.hypot(s.x - p.x, s.z - p.z)
        if (d < s.r + 0.6 && (!best || d < best.d)) best = { ...s, d }
      }
      const key = best ? `${best.kind}:${best.i ?? ''}` : null
      if (key !== near) { near = key; setPrompt(best ? { kind: best.kind, i: best.i } : null) }
      if (interact && best && !overlayRef.current) actionRef.current(best.kind, best.i, { x: p.x, z: p.z, yaw: p.yaw })
      interact = false

      // little bits of life
      const n = room.noah
      const flick = Math.sin(t * 0.7) > 0.97 || (Math.sin(t * 3.1) > 0.995)
      n.userData.eyeMat.color.setHex(flick ? 0xff2a1a : 0x1a1a1a)
      n.userData.head.rotation.y = flick ? Math.sin(t * 30) * 0.1 : 0
      room.antB.material.color.setHex(Math.floor(t * 2) % 2 ? 0xff5a5a : 0x5aff7a)
      room.kid.rotation.y = Math.sin(t * 0.8) * 0.4
      for (const f of room.extras.fish) {
        if (f.userData.fish != null) { f.position.x = Math.sin(t * 0.6 + f.userData.fish * 1.7) * 0.75; f.rotation.y = Math.cos(t * 0.6 + f.userData.fish * 1.7) > 0 ? 0 : Math.PI }
        else if (f.userData.lava != null) f.position.y = 0.55 + ((t * 0.12 + f.userData.lava * 0.33) % 1) * 0.65
      }
      if (room.extras.disco) {
        room.extras.disco.ball.rotation.y = t * 0.8
        room.extras.disco.spots.forEach((sp, k) => sp.target.position.set(Math.sin(t * 0.9 + k * 2.1) * 8, 0, 1 + Math.cos(t * 0.7 + k * 2.1) * 6))
      }
      if (room.extras.arcadeScreen) room.extras.arcadeScreen.material.color.setHSL((t * 0.2) % 1, 0.9, 0.6)

      camera.position.set(p.x, 1.6, p.z)
      camera.rotation.set(0, 0, 0); camera.rotateY(p.yaw); camera.rotateX(p.pitch)
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('pointerlockchange', onLockChange)
      if (document.pointerLockElement) document.exitPointerLock?.()
      renderer.dispose()
      scene.traverse(o => { o.geometry?.dispose?.(); if (Array.isArray(o.material)) o.material.forEach(m => m.dispose?.()); else o.material?.dispose?.() })
      mount.removeChild(renderer.domElement)
    }
    // rebuild the room when what's in it changes (decor, outfit, unlocks)
  }, [info.key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (overlayOpen && document.pointerLockElement) document.exitPointerLock?.() }, [overlayOpen])

  const promptFor = {
    door: (i) => { const n = ALL_NIGHTS[i]; return !info.unlocked[i] ? (n.pack ? `🛒 ${n.book} — buy this expansion at the shop` : `🔒 ${n.book} — survive the night before first`) : `E — Play ${n.pack ? 'Bonus Night' : `Night ${i + 1}`}: ${n.book}${info.cleared[i] ? ' ⭐' : ''}` },
    shop: () => 'E — Shop with Bolt the robot',
    friends: () => 'E — Play with Friends (room code)',
    mirror: () => 'E — Change your hat & outfit',
    exit: () => 'E — Back to the GameHub',
    trophies: () => `🏆 ${info.clearedCount} of ${ALL_NIGHTS.length} nights survived`,
    noah: () => '…he\'s switched off. Probably.',
  }
  const promptText = prompt ? promptFor[prompt.kind](prompt.i) : null

  return (
    <div className={styles.stage}>
      <div ref={mountRef} className={styles.mount} />
      {!overlayOpen && (
        <>
          <div className={styles.topBar}>
            <span className={styles.pill}>📚 Noah's Library</span>
            <span className={styles.pill}>🪙 {info.coins} hub coins</span>
          </div>
          {promptText && <div className={styles.lobbyPrompt}>{promptText}</div>}
          {!locked && <div className={styles.lobbyHint}>Click to look around · WASD / arrows to walk · E to use things</div>}
          <div className={styles.crosshair}>+</div>
        </>
      )}
    </div>
  )
}
