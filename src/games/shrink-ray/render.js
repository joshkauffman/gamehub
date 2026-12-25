// ── Shrink Ray Backyard: draws the giant backyard ──
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as W from './world.js'
import { heroDef, NPCS, STABLES, QUEST_ITEMS, PIECES, fwd, npcY } from './sim.js'
import { makeHero, makeMount, makeDuchess, makeNPC, makeEnemy, makeQueenWasp, makeSpiderKing, makePickup, makePiece } from './models.js'
import { toonMat, addInkOutline } from '../shared/charKit.js'

const mesh = (g, c) => new THREE.Mesh(g, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }

function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rep[0], rep[1])
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const brickTex = () => canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#c9b8a8'; g.fillRect(0, 0, w, h)
  for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) {
    const ox = (y % 2) * 16
    const v = 150 + Math.floor(Math.random() * 40)
    g.fillStyle = `rgb(${v + 30},${v - 40},${v - 60})`
    g.fillRect(x * 32 + ox + 1, y * 16 + 1, 30, 14)
  }
}, [8, 4])
const woodTex = (base = [150, 105, 65], rep = [4, 1]) => canvasTex(256, 256, (g, w, h) => {
  for (let x = 0; x < 8; x++) {
    const v = Math.random() * 25 - 12
    g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`
    g.fillRect(x * 32, 0, 32, h)
    g.fillStyle = 'rgba(60,35,15,0.5)'
    g.fillRect(x * 32, 0, 2, h)
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(80,50,25,0.25)'; g.fillRect(x * 32 + 4 + Math.random() * 24, Math.random() * h, 1.5, 30 + Math.random() * 60) }
  }
}, rep)
const webTex = () => canvasTex(256, 256, (g) => {
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); g.stroke() }
  for (let r = 14; r < 128; r += 14) { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.stroke() }
})
const dotTex = () => canvasTex(32, 32, (g) => { const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, 32, 32) })

const REG_COL = {
  grass: [0x4f9a3a, 0x3f8a32], path: [0x9a7a52, 0x8a6a46], village: [0x6aaa4a, 0x5a9a42], patio: [0xb8b4ac, 0xaaa69e],
  pond: [0x8a8a6a, 0x6a7a6a], garden: [0x5a3a24, 0x4a3020], anthill: [0xb08a5a, 0xa07a4a], shed: [0x9a7048, 0x8a6040], antcity: [0x6a4a30, 0x5a3e28],
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  const SKY = new THREE.Color(0x9fd4ff)
  scene.background = SKY.clone()
  scene.fog = new THREE.Fog(0xcfe8ff, 80, 520)
  const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x5a6a3a, 1.6)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.4)
  sun.position.set(120, 200, 80)
  scene.add(sun)
  const lantern = new THREE.PointLight(0xffe9a0, 0, 40, 1.4)
  scene.add(lantern)
  const cam = new THREE.PerspectiveCamera(62, 1, 0.1, 1400)

  // sky dome with clouds and a sun
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false }))
  sunBall.position.set(400, 600, -500)
  scene.add(sunBall)
  const cloudM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x99aacc, emissiveIntensity: 0.5, fog: false })
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group()
    for (let k = 0; k < 5; k++) cg.add(at(new THREE.Mesh(new THREE.SphereGeometry(30 + Math.random() * 25, 12, 8), cloudM), k * 35 - 70, Math.random() * 15, Math.random() * 20))
    const a = i / 14 * Math.PI * 2
    cg.position.set(Math.cos(a) * 800, 330 + Math.random() * 120, Math.sin(a) * 800)
    cg.lookAt(0, cg.position.y, 0)
    scene.add(cg)
  }

  // ── terrain ──
  function buildTerrain(cx, cz, size, seg, fn, regFn) {
    const geo = new THREE.PlaneGeometry(size, size, seg, seg)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    const col = new Float32Array(pos.count * 3)
    const c = new THREE.Color(), c2 = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + cx, z = pos.getZ(i) + cz
      pos.setY(i, fn(x, z))
      const reg = regFn(x, z)
      const pair = REG_COL[reg] || REG_COL.grass
      c.setHex(pair[0]); c2.setHex(pair[1])
      c.lerp(c2, (Math.sin(x * 0.37) * Math.cos(z * 0.29) + 1) / 2)
      const n = 0.92 + Math.random() * 0.12
      col[i * 3] = c.r * n; col[i * 3 + 1] = c.g * n; col[i * 3 + 2] = c.b * n
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }))
    m.position.set(cx, 0, cz)
    scene.add(m)
    return m
  }
  buildTerrain(0, 0, W.YARD * 2 + 40, 170, W.groundAt, W.regionAt)
  // outside the fence (so the horizon isn't empty)
  const outer = new THREE.Mesh(new THREE.RingGeometry(W.YARD * 1.4, 1400, 48, 1), new THREE.MeshLambertMaterial({ color: 0x5aa04a }))
  outer.rotation.x = -Math.PI / 2
  outer.position.y = -0.5
  scene.add(outer)
  // pond water
  const water = new THREE.Mesh(new THREE.CircleGeometry(W.PLACES.pond.r + 6, 64), new THREE.MeshPhongMaterial({ color: 0x3a9ad8, transparent: true, opacity: 0.72, shininess: 140, specular: 0xffffff }))
  water.rotation.x = -Math.PI / 2
  water.position.set(W.PLACES.pond.x, W.WATER_Y, W.PLACES.pond.z)
  scene.add(water)

  // ── grass jungle (instanced swaying blades) ──
  const grassTime = { value: 0 }
  {
    const bg = new THREE.BufferGeometry()
    const v = [-0.5, 0, 0, 0.5, 0, 0, -0.3, 0.5, 0.05, 0.3, 0.5, 0.05, 0, 1, 0.15]
    bg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
    bg.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4])
    bg.computeVertexNormals()
    const gm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    gm.onBeforeCompile = (sh) => {
      sh.uniforms.uT = grassTime
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uT * 1.6 + wp.x * 0.05 + wp.z * 0.07) * 0.18 * position.y * position.y;
        transformed.x += sway; transformed.z += sway * 0.6;`)
    }
    const N = 20000
    const blades = new THREE.InstancedMesh(bg, gm, N)
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3()
    const cc = new THREE.Color()
    let n = 0, tries = 0
    while (n < N && tries++ < N * 4) {
      const x = (Math.random() * 2 - 1) * (W.YARD - 2), z = (Math.random() * 2 - 1) * (W.YARD - 2)
      const reg = W.regionAt(x, z)
      if (reg !== 'grass' && !(reg === 'anthill' && Math.random() < 0.15) && !(reg === 'pond' && Math.random() < 0.05)) continue
      if (z > 238) continue
      const h = 5 + Math.random() * 10
      e.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.3)
      q.setFromEuler(e)
      sc.set(0.8 + Math.random() * 0.8, h, 1)
      p.set(x, W.groundAt(x, z) - 0.2, z)
      m4.compose(p, q, sc)
      blades.setMatrixAt(n, m4)
      cc.setHSL(0.24 + Math.random() * 0.08, 0.55 + Math.random() * 0.2, 0.28 + Math.random() * 0.18)
      blades.setColorAt(n, cc)
      n++
    }
    blades.count = n
    blades.frustumCulled = false
    scene.add(blades)
    // reeds round the pond
    const reeds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 1, 5), toonMat(0x5a8a3a), 160)
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2, d = W.PLACES.pond.r - 8 + Math.random() * 14
      const x = W.PLACES.pond.x + Math.cos(a) * d, z = W.PLACES.pond.z + Math.sin(a) * d
      const h = 14 + Math.random() * 14
      m4.compose(p.set(x, W.groundAt(x, z) + h / 2, z), q.identity(), sc.set(1, h, 1))
      reeds.setMatrixAt(i, m4)
    }
    scene.add(reeds)
    // clover and dandelions dotted about
    const flowerG = new THREE.Group()
    for (let i = 0; i < 40; i++) {
      const x = (Math.random() * 2 - 1) * 280, z = (Math.random() * 2 - 1) * 220
      if (W.regionAt(x, z) !== 'grass') continue
      const fg = new THREE.Group()
      const h = 14 + Math.random() * 12
      fg.add(at(mesh(new THREE.CylinderGeometry(0.3, 0.4, h, 6), 0x4a8a2a), 0, h / 2, 0))
      const col = Math.random() < 0.5 ? 0xffd81f : 0xffffff
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const pt = mesh(new THREE.SphereGeometry(1.4, 8, 6), col); pt.scale.set(1, 0.3, 0.5); pt.position.set(Math.cos(a) * 2, h, Math.sin(a) * 2); pt.rotation.y = -a; fg.add(pt) }
      fg.add(at(mesh(new THREE.SphereGeometry(1.3, 10, 8), 0xf0a81f), 0, h + 0.3, 0))
      fg.position.set(x, W.groundAt(x, z), z)
      flowerG.add(fg)
    }
    scene.add(flowerG)
  }

  // ── the house & the fence ──
  {
    const house = new THREE.Mesh(new THREE.BoxGeometry(W.YARD * 2 + 40, 140, 80), new THREE.MeshLambertMaterial({ map: brickTex() }))
    house.position.set(0, 70, 286)
    scene.add(house)
    // giant door and windows
    const door = mesh(new THREE.BoxGeometry(60, 110, 2), 0x6a3a22)
    door.position.set(0, 55 + 3, 245)
    scene.add(door)
    scene.add(at(mesh(new THREE.SphereGeometry(3, 12, 10), 0xffd23f), 22, 58, 244))
    for (const x of [-170, 170]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshPhongMaterial({ color: 0xa8d8ff, shininess: 150, specular: 0xffffff }))
      win.position.set(x, 80, 245.5)
      win.rotation.y = Math.PI
      scene.add(win)
      scene.add(at(mesh(new THREE.BoxGeometry(86, 4, 6), 0xffffff), x, 48, 245))
    }
    // the fence: giant wooden planks
    const wood = new THREE.MeshLambertMaterial({ map: woodTex([170, 125, 80], [40, 1]) })
    for (const [x, z, w, d] of [[0, -W.YARD - 2, W.YARD * 2 + 8, 4], [-W.YARD - 2, -30, 4, W.YARD * 2 - 60], [W.YARD + 2, -30, 4, W.YARD * 2 - 60]]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, 90, d), wood)
      f.position.set(x, 45, z)
      scene.add(f)
    }
  }

  // ── the shed ──
  {
    const S = W.SHED
    const wood = new THREE.MeshLambertMaterial({ map: woodTex([140, 100, 70], [6, 2]) })
    for (const s of W.SOLIDS) {
      if (s.t !== 'box' || (s.tag !== 'shed' && s.tag !== 'shedroof')) continue
      const b = new THREE.Mesh(new THREE.BoxGeometry(s.x1 - s.x0, Math.min(s.y1, 70) - Math.max(s.y0, -1), s.z1 - s.z0), wood)
      b.position.set((s.x0 + s.x1) / 2, (Math.min(s.y1, 70) + Math.max(s.y0, -1)) / 2, (s.z0 + s.z1) / 2)
      scene.add(b)
    }
    // slanted roof on top
    const roof = new THREE.Mesh(new THREE.ConeGeometry(70, 26, 4), toonMat(0x6a3a2a))
    roof.rotation.y = Math.PI / 4
    roof.scale.set(1, 1, (S.z1 - S.z0) / (S.x1 - S.x0))
    roof.position.set((S.x0 + S.x1) / 2, S.h + 16, (S.z0 + S.z1) / 2)
    scene.add(roof)
    // inside: crates, shelves, pots, toolbox (from the solid list)
    const crate = new THREE.MeshLambertMaterial({ map: woodTex([190, 150, 95], [1, 1]) })
    for (const s of W.SOLIDS) {
      if (s.t === 'box' && ['crate', 'shelf', 'toolbox'].includes(s.tag)) {
        const y0 = Math.max(s.y0, 0.4)
        const b = new THREE.Mesh(new THREE.BoxGeometry(s.x1 - s.x0, s.y1 - y0, s.z1 - s.z0), s.tag === 'toolbox' ? toonMat(0xd83a2a) : crate)
        b.position.set((s.x0 + s.x1) / 2, (s.y1 + y0) / 2, (s.z0 + s.z1) / 2)
        scene.add(b)
      }
      if (s.t === 'cyl' && s.tag === 'pot') {
        const pot = mesh(new THREE.CylinderGeometry(s.r, s.r * 0.75, s.y1, 16), 0xc8642a)
        pot.position.set(s.x, s.y1 / 2, s.z)
        scene.add(pot)
        scene.add(at(mesh(new THREE.CylinderGeometry(s.r * 0.9, s.r * 0.9, 0.3, 16), 0x4a2a1a), s.x, s.y1 - 0.2, s.z))
      }
    }
    // a giant screwdriver and rake leaning on the wall
    const sd = new THREE.Group()
    sd.add(at(mesh(new THREE.CylinderGeometry(1.4, 1.4, 10, 10), 0xffd23f), 0, 5, 0))
    sd.add(at(mesh(new THREE.CylinderGeometry(0.4, 0.4, 16, 8), 0xc8c8d0), 0, 18, 0))
    sd.rotation.z = 0.25
    sd.position.set(-244, 0, -110)
    scene.add(sd)
    // spider webs in the corners
    const wm = new THREE.MeshBasicMaterial({ map: webTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false })
    for (const [x, y, z, r] of [[-246, 40, -157, 0.6], [-246, 50, -94, -0.6], [-165, 45, -157, 2.4], [-225, 30, -125, Math.PI / 2]]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), wm)
      w.position.set(x, y, z)
      w.rotation.y = r
      scene.add(w)
    }
    // the king's web floor
    const kw = new THREE.Mesh(new THREE.CircleGeometry(16, 24), wm)
    kw.rotation.x = -Math.PI / 2
    kw.position.set(-228, 0.6, -125)
    scene.add(kw)
    // the door (the gap underneath is your way in)
    const door = new THREE.Mesh(new THREE.BoxGeometry(1, S.h - S.door.h - 2, S.door.z1 - S.door.z0 + 14), new THREE.MeshLambertMaterial({ map: woodTex([110, 75, 50], [2, 2]) }))
    door.position.set(S.x1 + 3.6, (S.h + S.door.h) / 2, (S.door.z0 + S.door.z1) / 2)
    scene.add(door)
  }

  // ── trash can, soda can, birdhouse, toy car, gnome ──
  {
    const T = W.PLACES.trash
    const tc = new THREE.Mesh(new THREE.CylinderGeometry(18, 16, 42, 28, 1), new THREE.MeshPhongMaterial({ color: 0x8a9aa8, shininess: 60 }))
    tc.position.set(T.x, 21, T.z)
    scene.add(tc)
    for (const y of [8, 20, 32]) { const r = new THREE.Mesh(new THREE.TorusGeometry(17.4, 0.6, 6, 32), new THREE.MeshPhongMaterial({ color: 0x6a7a88 })); r.rotation.x = Math.PI / 2; r.position.set(T.x, y, T.z); scene.add(r) }
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 2.5, 28), new THREE.MeshPhongMaterial({ color: 0x6a7a88, shininess: 60 }))
    lid.position.set(T.x + 3, 43.5, T.z)
    lid.rotation.z = 0.12
    scene.add(lid)
    const can = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 6.5, 18), toonMat(0xe23a3a))
    can.rotation.z = Math.PI / 2
    can.position.set(-60, W.groundAt(-60, 222) + 3.2, 222)
    scene.add(can)
    const B = W.PLACES.birdhouse
    scene.add(at(mesh(new THREE.CylinderGeometry(1.8, 1.8, 90, 10), 0xe8e0d0), B.x, 45, B.z))
    const bh = new THREE.Group()
    bh.add(at(mesh(new THREE.BoxGeometry(16, 14, 16), 0x6ab8e8), 0, 7, 0))
    const broof = mesh(new THREE.ConeGeometry(13, 8, 4), 0xe85a3a)
    broof.rotation.y = Math.PI / 4
    broof.position.y = 18
    bh.add(broof)
    bh.add(at(mesh(new THREE.CircleGeometry(2.5, 16), 0x1a1a1a), 0, 9, 8.05))
    bh.add(at(mesh(new THREE.CylinderGeometry(0.4, 0.4, 4, 6), 0x8a5a2a), 0, 5, 9.5)).rotation.x = Math.PI / 2
    bh.position.set(B.x, 90, B.z)
    scene.add(bh)
    // toy car
    const TC = W.TOYCAR
    const car = new THREE.Group()
    car.add(at(mesh(new THREE.BoxGeometry(18, 7, 36), 0xe23a3a), 0, 6, 0))
    car.add(at(mesh(new THREE.BoxGeometry(15, 6, 16), 0xe23a3a), 0, 12, -2))
    car.add(at(new THREE.Mesh(new THREE.BoxGeometry(14, 5, 15), new THREE.MeshPhongMaterial({ color: 0xa8d8ff, shininess: 120 })), 0, 12.2, -2))
    for (const [x, z] of [[-9, 11], [9, 11], [-9, -11], [9, -11]]) { const w = mesh(new THREE.CylinderGeometry(4, 4, 3, 16), 0x1a1a1a); w.rotation.z = Math.PI / 2; w.position.set(x, 4, z); car.add(w) }
    car.add(at(mesh(new THREE.BoxGeometry(18.2, 1.2, 2), 0xffffff), 0, 9, 0))
    car.position.set(TC.x, W.groundAt(TC.x, TC.z), TC.z)
    car.rotation.y = 0
    addInkOutline(car)
    scene.add(car)
    // garden gnome (giant!)
    const G = W.GNOME
    const gn = new THREE.Group()
    gn.add(at(mesh(new THREE.CylinderGeometry(8, 9, 12, 16), 0x3a6ad8), 0, 6, 0))
    gn.add(at(mesh(new THREE.SphereGeometry(5.5, 16, 12), 0xf2c49b), 0, 15, 0))
    const beard = mesh(new THREE.ConeGeometry(5, 10, 14), 0xffffff); beard.rotation.x = Math.PI; beard.position.set(0, 10, 3); gn.add(beard)
    gn.add(at(mesh(new THREE.ConeGeometry(6, 14, 16), 0xe23a3a), 0, 25, 0))
    gn.add(at(mesh(new THREE.SphereGeometry(1.4, 10, 8), 0xff9a8a), 0, 15, 5.4))
    for (const sx of [-1, 1]) gn.add(at(mesh(new THREE.SphereGeometry(0.7, 8, 6), 0x1a1a1a), sx * 2, 17, 4.8))
    gn.position.set(G.x, W.groundAt(G.x, G.z), G.z)
    gn.rotation.y = -0.6
    addInkOutline(gn)
    scene.add(gn)
  }

  // ── garden ──
  {
    for (const [x, z, r] of W.PUMPKINS) {
      const pg = new THREE.Group()
      for (let k = 0; k < 8; k++) { const seg = mesh(new THREE.SphereGeometry(r * 0.55, 14, 10), k % 2 ? 0xf07a1a : 0xe86a12); const a = k / 8 * Math.PI * 2; seg.scale.set(0.7, 1, 1); seg.position.set(Math.cos(a) * r * 0.45, r * 0.7, Math.sin(a) * r * 0.45); seg.rotation.y = -a; pg.add(seg) }
      pg.add(at(mesh(new THREE.CylinderGeometry(r * 0.08, r * 0.12, r * 0.5, 8), 0x5a7a2a), 0, r * 1.45, 0))
      pg.position.set(x, W.groundAt(x, z), z)
      scene.add(pg)
      // big leaf
      const leaf = mesh(new THREE.CircleGeometry(r * 0.9, 12), 0x3a8a2a)
      leaf.rotation.x = -Math.PI / 2 + 0.2
      leaf.position.set(x + r * 1.2, W.groundAt(x, z) + 0.5, z + r * 0.4)
      scene.add(leaf)
    }
    for (const [x, z] of W.TOMATOES) {
      const tg = new THREE.Group()
      tg.add(at(mesh(new THREE.CylinderGeometry(1.2, 1.5, 55, 8), 0x4a8a2a), 0, 27.5, 0))
      for (let k = 0; k < 9; k++) {
        const y = 12 + k * 5, a = k * 2.3
        const lf = mesh(new THREE.SphereGeometry(5, 10, 6), 0x3a7a22); lf.scale.set(1, 0.25, 0.6); lf.position.set(Math.cos(a) * 6, y, Math.sin(a) * 6); lf.rotation.y = -a; tg.add(lf)
        if (k % 2) { const tom = mesh(new THREE.SphereGeometry(4, 14, 12), 0xe8281f); tom.position.set(Math.cos(a + 1) * 5, y - 3, Math.sin(a + 1) * 5); tg.add(tom) }
      }
      tg.position.set(x, W.groundAt(x, z), z)
      scene.add(tg)
    }
    for (const [x, z] of W.SUNFLOWERS) {
      const sg = new THREE.Group()
      sg.add(at(mesh(new THREE.CylinderGeometry(1.4, 1.8, 85, 8), 0x4a8a2a), 0, 42, 0))
      const head = new THREE.Group()
      head.position.y = 86
      head.add(mesh(new THREE.CylinderGeometry(9, 9, 3, 24), 0x5a3a1a))
      for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; const pt = mesh(new THREE.SphereGeometry(5, 8, 6), 0xffc81f); pt.scale.set(0.45, 0.2, 1); pt.position.set(Math.sin(a) * 13, 0, Math.cos(a) * 13); pt.rotation.y = a; head.add(pt) }
      head.rotation.x = Math.PI / 2 - 0.3
      sg.add(head)
      for (const sx of [-1, 1]) { const lf = mesh(new THREE.SphereGeometry(8, 10, 6), 0x3a7a22); lf.scale.set(1, 0.2, 0.5); lf.position.set(sx * 8, 35, 0); lf.rotation.z = sx * 0.4; sg.add(lf) }
      sg.position.set(x, W.groundAt(x, z), z)
      sg.rotation.y = Math.atan2(-x, 200 - z)
      scene.add(sg)
    }
    for (const [x, z] of W.CARROTS) {
      const cg = new THREE.Group()
      cg.add(at(mesh(new THREE.CylinderGeometry(3, 2.5, 3, 12), 0xf07a1a), 0, 1, 0))
      for (let k = 0; k < 6; k++) { const fr = mesh(new THREE.ConeGeometry(0.8, 18, 5), 0x4aa82a); const a = k / 6 * Math.PI * 2; fr.position.set(Math.cos(a) * 1.4, 11, Math.sin(a) * 1.4); fr.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); cg.add(fr) }
      cg.position.set(x, W.groundAt(x, z), z)
      scene.add(cg)
    }
    // the wasp hive (paper nest) on a stick by the arena
    const hive = new THREE.Group()
    hive.add(at(mesh(new THREE.CylinderGeometry(0.8, 0.8, 40, 8), 0x7a5a32), 0, 20, 0))
    const nest = mesh(new THREE.SphereGeometry(8, 16, 12), 0xc8b89a)
    nest.scale.set(1, 1.3, 1)
    nest.position.y = 30
    hive.add(nest)
    for (let k = 0; k < 5; k++) { const ring = mesh(new THREE.TorusGeometry(7.6 - Math.abs(k - 2) * 1.2, 0.5, 6, 18), 0xb8a888); ring.rotation.x = Math.PI / 2; ring.position.y = 22 + k * 4; hive.add(ring) }
    hive.add(at(mesh(new THREE.CircleGeometry(2, 12), 0x1a1a1a), 0, 24, 7.8))
    hive.position.set(40, W.groundAt(40, -280), -280)
    scene.add(hive)
  }

  // ── pebbles, mushrooms village, lily pads, mud puddles, stables, workbench ──
  let rayPieces = []
  {
    const rockG = new THREE.DodecahedronGeometry(1, 0)
    for (const [x, z, r] of W.PEBBLES) {
      const rk = new THREE.Mesh(rockG, toonMat([0x9a9a9a, 0x8a8a8e, 0xaaa49a][Math.floor(Math.abs(x) % 3)]))
      rk.scale.set(r, r * 1.2, r * 0.9)
      rk.rotation.set(x, z, 0)
      rk.position.set(x, W.groundAt(x, z) + r * 0.4, z)
      scene.add(rk)
    }
    const capCols = [0xe23a3a, 0xe8a81f, 0x8a5ad8]
    for (const [x, z, r, ci] of W.MUSHROOMS) {
      const g = new THREE.Group()
      g.add(at(mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.55, r * 1.6, 14), 0xfff2dc), 0, r * 0.8, 0))
      const cap = mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), capCols[ci])
      cap.scale.y = 0.6
      cap.position.y = r * 1.5
      g.add(cap)
      for (let k = 0; k < 7; k++) { const a = k * 1.7, el = 0.3 + (k % 3) * 0.3; g.add(at(mesh(new THREE.SphereGeometry(r * 0.13, 8, 6), 0xffffff), Math.cos(a) * Math.cos(el) * r * 0.98, r * 1.5 + Math.sin(el) * r * 0.58, Math.sin(a) * Math.cos(el) * r * 0.98)) }
      const door = mesh(new THREE.CircleGeometry(r * 0.22, 12), 0x8a5a32)
      door.position.set(0, r * 0.35, r * 0.5)
      g.add(door)
      const win = new THREE.Mesh(new THREE.CircleGeometry(r * 0.12, 10), new THREE.MeshBasicMaterial({ color: 0xffd98a }))
      win.position.set(r * 0.2, r * 0.95, r * 0.47)
      g.add(win)
      g.position.set(x, W.groundAt(x, z), z)
      g.rotation.y = Math.atan2(-x, 120 - z) + Math.PI
      addInkOutline(g)
      scene.add(g)
    }
    // village bunting + a sign
    const sign = new THREE.Group()
    sign.add(at(mesh(new THREE.BoxGeometry(0.4, 5, 0.4), 0x8a5a32), 0, 2.5, 0))
    sign.add(at(mesh(new THREE.BoxGeometry(6, 2, 0.3), 0xfff2c8), 0, 5, 0))
    sign.position.set(-6, W.groundAt(-6, 150), 152)
    scene.add(sign)
    const lilyM = toonMat(0x4aa83a)
    for (const [x, z, r] of W.LILYPADS) {
      const lp = new THREE.Mesh(new THREE.CircleGeometry(r, 20, 0.3, Math.PI * 2 - 0.4), lilyM)
      lp.rotation.x = -Math.PI / 2
      lp.rotation.z = x
      lp.position.set(x, W.WATER_Y + 0.32, z)
      scene.add(lp)
    }
    // island rock
    for (const [x, z] of W.MUD) {
      const md = new THREE.Mesh(new THREE.CircleGeometry(6, 20), new THREE.MeshPhongMaterial({ color: 0x5a3a1a, shininess: 80 }))
      md.rotation.x = -Math.PI / 2
      md.position.set(x, W.groundAt(x, z) + 0.12, z)
      scene.add(md)
    }
    // hitching posts at the stables
    for (const st of STABLES) {
      const post = new THREE.Group()
      post.add(at(mesh(new THREE.CylinderGeometry(0.2, 0.25, 3, 6), 0x8a5a32), 0, 1.5, 0))
      post.add(at(mesh(new THREE.BoxGeometry(1.8, 0.8, 0.15), 0xfff2c8), 0, 3, 0))
      post.position.set(st.x - 2.5, W.groundAt(st.x - 2.5, st.z), st.z)
      scene.add(post)
    }
    // workbench: a matchbox with the Shrink-O-Matic on top
    const wb = new THREE.Group()
    wb.add(at(mesh(new THREE.BoxGeometry(10, 3, 6), 0xd8402a), 0, 1.5, 0))
    wb.add(at(mesh(new THREE.BoxGeometry(10.2, 1.2, 6.2), 0xf2e2c8), 0, 1.5, 0))
    const ray = new THREE.Group()
    ray.position.set(0, 3, 0)
    ray.add(at(mesh(new THREE.CylinderGeometry(1, 1.4, 4, 14), 0x8a9ab8), 0, 1, 0)).rotation.z = Math.PI / 2
    const nose = mesh(new THREE.ConeGeometry(1, 2, 14), 0x6a7a98); nose.rotation.z = -Math.PI / 2; nose.position.set(3, 1, 0); ray.add(nose)
    wb.add(ray)
    wb.userData.keep = true
    wb.position.set(W.WORKBENCH.x, W.groundAt(W.WORKBENCH.x, W.WORKBENCH.z), W.WORKBENCH.z)
    scene.add(wb)
    rayPieces = PIECES.map((pc, i) => { const m = makePiece(pc.id); m.scale.setScalar(0.5); m.position.set(-3 + i * 1.5, 4.8, 0); m.userData.halo.visible = false; wb.add(m); return m })
  }

  // ── ant city ──
  {
    buildTerrain(W.CITY_X, 0, 230, 90, W.groundAt, () => 'antcity')
    const dome = new THREE.Mesh(new THREE.SphereGeometry(W.CITY_R + 10, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4a3020, side: THREE.BackSide }))
    dome.position.set(W.CITY_X, 0, 0)
    dome.scale.y = 0.6
    scene.add(dome)
    for (const [x, z, r] of W.CITY_PILLARS) scene.add(at(mesh(new THREE.CylinderGeometry(r, r * 1.3, 80, 10), 0x7a5232), x, 40, z))
    const glowM = new THREE.MeshBasicMaterial({ color: 0x7affd8 })
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2, d = 15 + Math.random() * 70
      const x = W.CITY_X + Math.cos(a) * d, z = Math.sin(a) * d
      const g = new THREE.Group()
      const h = 2 + Math.random() * 3
      g.add(at(mesh(new THREE.CylinderGeometry(0.3, 0.4, h, 6), 0xd8e8d0), 0, h / 2, 0))
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glowM)
      cap.position.y = h
      g.add(cap)
      g.position.set(x, W.groundAt(x, z), z)
      scene.add(g)
    }
    for (const [x, z, c] of [[W.CITY_X - 30, -40, 0x7affd8], [W.CITY_X + 30, 30, 0xffd27a], [W.CITY_X, -60, 0xff9a7a]]) { const l = new THREE.PointLight(c, 120, 90, 1.2); l.position.set(x, 14, z); scene.add(l) }
    // tunnel exit
    const tun = mesh(new THREE.TorusGeometry(4, 1.2, 8, 16), 0x5a3a20)
    tun.position.set(W.CITY_EXIT.x, W.groundAt(W.CITY_EXIT.x, W.CITY_EXIT.z) + 2, W.CITY_EXIT.z)
    scene.add(tun)
    const hole = new THREE.Mesh(new THREE.CircleGeometry(3.6, 16), new THREE.MeshBasicMaterial({ color: 0xfff6c8 }))
    hole.position.copy(tun.position)
    scene.add(hole)
  }
  // ant hill hole marker
  {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(3.4, 18), new THREE.MeshBasicMaterial({ color: 0x1a0e06 }))
    hole.rotation.x = -Math.PI / 2
    hole.position.set(W.ANTHOLE.x, W.groundAt(W.ANTHOLE.x, W.ANTHOLE.z) + 0.15, W.ANTHOLE.z)
    scene.add(hole)
  }

  // ── bake all the static scenery into a few big meshes (one per material) ──
  {
    scene.updateMatrixWorld(true)
    const byMat = new Map()
    const drop = []
    for (const child of [...scene.children]) {
      if (child.userData.keep || child.isLight || child.isPoints || child.isSprite || child.isInstancedMesh) continue
      let ok = false
      child.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes?.normal) return
        if (o.geometry.attributes.position.count > 20000 || o.geometry.attributes.color) return
        const mat = o.material
        if (Array.isArray(mat)) return
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && mat.map)) g.deleteAttribute(k)
        if (mat.map && !g.attributes.uv) return
        g.morphAttributes = {}
        g.applyMatrix4(o.matrixWorld)
        if (!byMat.has(mat)) byMat.set(mat, [])
        byMat.get(mat).push(g)
        o.userData.baked = true
        ok = true
      })
      if (ok) drop.push(child)
    }
    for (const child of drop) {
      // keep anything that wasn't baked (e.g. lights inside groups)
      const left = []
      child.traverse(o => { if (o !== child && !o.userData.baked && (o.isLight || o.isSprite)) left.push(o) })
      scene.remove(child)
      for (const o of left) { o.updateMatrixWorld(true); o.matrixWorld.decompose(o.position, o.quaternion, o.scale); scene.add(o) }
    }
    for (const [mat, geos] of byMat) {
      const merged = mergeGeometries(geos, false)
      if (!merged) continue
      const m = new THREE.Mesh(merged, mat)
      m.matrixAutoUpdate = false
      scene.add(m)
    }
  }

  // ── living things ──
  const duchess = makeDuchess()
  duchess.position.set(W.CAT.x, W.groundAt(W.CAT.x, W.CAT.z), W.CAT.z)
  duchess.rotation.y = W.CAT.yaw + Math.PI
  scene.add(duchess)
  const npcObjs = NPCS.filter(n => n.kind !== 'cat').map(n => {
    const o = makeNPC(n.kind)
    o.position.set(n.x, npcY(n), n.z)
    o.rotation.y = Math.atan2(-(0 - n.x), -(150 - n.z)) + Math.PI
    scene.add(o)
    const tag = makeTag('💬')
    tag.position.set(n.x, npcY(n) + (n.kind === 'antqueen' ? 5.5 : 3.2), n.z)
    scene.add(tag)
    return { n, o, tag }
  })
  const stableObjs = STABLES.map(st => {
    const o = makeMount(st.mount)
    o.position.set(st.x, st.mount === 'boat' ? W.WATER_Y - 0.1 : W.groundAt(st.x, st.z), st.z)
    o.rotation.y = 0.5
    scene.add(o)
    return { st, o }
  })

  // a little emoji speech bubble
  function makeTag(txt) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(32, 30, 26, 0, 7); g.fill()
    g.font = '32px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 32, 31)
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false }))
    sp.scale.setScalar(1.6)
    return sp
  }

  const playerObjs = new Map(), mountObjs = new Map(), enemyObjs = new Map()
  const disp = new Map()
  const queenObj = makeQueenWasp(), kingObj = makeSpiderKing()
  scene.add(queenObj, kingObj)
  const markM = new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })
  const marks = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 36), markM); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m })
  const waveM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })
  const waves = []
  // pickups
  const itemObjs = new Map()
  for (const it of QUEST_ITEMS) {
    const o = makePickup(it.kind, it.piece)
    o.position.set(it.x, it.y ?? W.groundAt(it.x, it.z), it.z)
    o.visible = false
    scene.add(o)
    itemObjs.set(it.id, { it, o })
  }
  const MAXB = 220
  const berryMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 12, 10), toonMat(0x4a3ad8), MAXB)
  const leafMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.15, 5), toonMat(0x3a8a3a), MAXB)
  berryMesh.frustumCulled = leafMesh.frustumCulled = false
  berryMesh.count = leafMesh.count = 0
  scene.add(berryMesh, leafMesh)
  const bm4 = new THREE.Matrix4()
  // projectiles & puddles
  const projM = { seed: toonMat(0xc89a5a), mud: toonMat(0x5a3a1a), web: toonMat(0xf8f8ff), honey: new THREE.MeshPhongMaterial({ color: 0xffb81f, shininess: 100 }) }
  const projG = new THREE.SphereGeometry(1, 10, 8)
  const projPool = []
  const puddlePool = []
  const puddleM = { mud: new THREE.MeshPhongMaterial({ color: 0x4a2a12, shininess: 90, transparent: true, opacity: 0.9 }), honey: new THREE.MeshPhongMaterial({ color: 0xffb81f, shininess: 120, transparent: true, opacity: 0.85 }) }
  // particles
  const NP = 900
  const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP)
  for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -999
  const pGeo = new THREE.BufferGeometry()
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.5, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false }))
  parts.frustumCulled = false
  scene.add(parts)
  let pNext = 0
  function burst(x, y, z, n, col, spd = 6, up = 4, grav = 14) {
    for (let k = 0; k < n; k++) {
      const i = pNext = (pNext + 1) % NP
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z
      pVel[i * 3] = (Math.random() - 0.5) * spd; pVel[i * 3 + 1] = Math.random() * up + 1; pVel[i * 3 + 2] = (Math.random() - 0.5) * spd
      const c = Array.isArray(col) ? col : [1, 1, 1]
      pCol[i * 3] = c[0]; pCol[i * 3 + 1] = c[1]; pCol[i * 3 + 2] = c[2]
      pLife[i] = 0.6 + Math.random() * 0.6
      pVel[i * 3 + 1] += grav * 0
    }
  }

  let Wd = 1, Hd = 1
  function resize() { Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight; renderer.setSize(Wd, Hd, false); cam.aspect = Wd / Hd; cam.updateProjectionMatrix() }
  resize()
  window.addEventListener('resize', resize)

  const smooth = (id, x, y, z, yaw, k) => {
    let d = disp.get(id)
    if (!d || Math.hypot(x - d.x, z - d.z) > 30) { d = { x, y, z, yaw }; disp.set(id, d) }
    d.x += (x - d.x) * k; d.y += (y - d.y) * k; d.z += (z - d.z) * k
    let dy = yaw - d.yaw
    while (dy > Math.PI) dy -= Math.PI * 2
    while (dy < -Math.PI) dy += Math.PI * 2
    d.yaw += dy * Math.min(1, k * 1.5)
    return d
  }
  let T = 0, dark = 0
  const camS = { x: 0, y: 10, z: 160 }
  const fogDay = new THREE.Color(0xcfe8ff), fogDark = new THREE.Color(0x0a0806), fogCity = new THREE.Color(0x2a1a10)

  function render(s, view, dt, opts = {}) {
    T += dt
    grassTime.value = T
    const kk = 1 - Math.exp(-dt * 14)
    const me = s.players.find(p => p.id === view.me)
    // players
    const seen = new Set()
    for (const p of s.players) {
      seen.add(p.id)
      const key = p.hero + '|' + (p.hat || '')
      let o = playerObjs.get(p.id)
      if (!o || o.userData.key !== key) {
        if (o) scene.remove(o)
        o = makeHero(heroDef(p.hero), p.hat)
        o.userData.key = key
        scene.add(o)
        playerObjs.set(p.id, o)
      }
      const u = o.userData
      const d = p.id === view.me ? { x: p.x, y: p.y, z: p.z, yaw: p.yaw } : smooth(p.id, p.x, p.y, p.z, p.yaw, kk)
      // mount under the player
      let mo = mountObjs.get(p.id)
      if (p.mount && (!mo || mo.userData.kind !== p.mount)) { if (mo) scene.remove(mo); mo = makeMount(p.mount); scene.add(mo); mountObjs.set(p.id, mo) }
      if (!p.mount && mo) { scene.remove(mo); mountObjs.delete(p.id); mo = null }
      const seat = mo ? mo.userData.seat : 0
      if (mo) {
        mo.position.set(d.x, d.y, d.z)
        mo.rotation.y = d.yaw + Math.PI
        const sp = Math.hypot(p.vx, p.vz)
        mo.userData.legs?.forEach((l, i) => { l.rotation.x = Math.sin(T * 14 + i) * 0.5 * Math.min(1, sp / 6) })
        mo.userData.wings?.forEach((w, i) => { w.rotation.z = Math.sin(T * 50 + i * Math.PI) * 0.6 })
        if (p.mount === 'fly') mo.position.y += Math.sin(T * 4) * 0.15
        if (p.mount === 'cat' && mo.userData.cat) mo.userData.cat.tail.rotation.y = Math.sin(T * 3) * 0.4
      }
      const giant = p.id === view.me ? (opts.giant || 0) : 0
      o.scale.setScalar(1 + giant * 59)
      o.position.set(d.x, d.y + seat, d.z)
      o.rotation.y = d.yaw + Math.PI
      o.visible = !(p.down > 0)
      const sp = Math.hypot(p.vx || 0, p.vz || 0)
      const walk = (p.anim || T * 3) * 1.6
      const sw = p.mount ? 0 : Math.min(1, sp / 6)
      u.legs.forEach((l, i) => { l.rotation.x = p.mount ? -1.2 : Math.sin(walk + i * Math.PI) * 0.8 * sw })
      u.body.position.y = Math.abs(Math.sin(walk)) * 0.07 * sw
      u.body.rotation.x = p.sneak ? 0.5 : p.swim ? 1.1 : 0
      u.arms[0].rotation.x = Math.sin(walk + Math.PI) * 0.6 * sw
      u.arms[1].rotation.x = p.atkT > 0 ? -2.2 + (0.3 - p.atkT) * 9 : Math.sin(walk) * 0.6 * sw
      u.wings?.forEach((w, i) => { w.rotation.z = (!p.grounded && !p.mount) ? Math.sin(T * 40 + i * Math.PI) * 0.7 : 0.15 * (i ? 1 : -1) })
      u.blink?.(T)
      if (p.hurtT > 0 || (p.inv > 0 && Math.sin(T * 30) > 0)) o.visible = o.visible && Math.sin(T * 40) > -0.3
    }
    for (const [id, o] of playerObjs) if (!seen.has(id)) { scene.remove(o); playerObjs.delete(id); const mo = mountObjs.get(id); if (mo) { scene.remove(mo); mountObjs.delete(id) } }
    const catRidden = s.players.some(p => p.mount === 'cat')
    duchess.visible = !catRidden
    const du = duchess.userData
    du.tail.rotation.y = Math.sin(T * 0.8) * 0.35
    du.head.rotation.y = me ? Math.max(-0.5, Math.min(0.5, Math.atan2(me.x - W.CAT.x, me.z - W.CAT.z) * 0.3)) : 0
    du.head.position.y = 15 + Math.sin(T * 0.9) * 0.3
    const awake = me && Math.hypot(me.x - W.CAT.x, me.z - W.CAT.z) < 45
    for (let i = 0; i < du.eyes.length; i++) du.eyes[i].visible = i % 2 === 0 ? awake : !awake
    du.bell.visible = s.save.quests.duchess === 'done'
    // NPCs
    for (const { n, o, tag } of npcObjs) {
      const u = o.userData
      o.visible = !me || Math.hypot(n.x - me.x, n.z - me.z) < 160
      u.wings?.forEach((w, i) => { w.rotation.z = Math.sin(T * (n.kind === 'moth' ? 4 : 30) + i * Math.PI) * 0.5 })
      if (u.hover) o.position.y = npcY(n) + Math.sin(T * 2) * 0.3
      if (u.shell) u.shell.visible = s.save.quests.shelly === 'done'
      if (me) o.rotation.y = Math.atan2(me.x - n.x, me.z - n.z)
      const q = s.save.quests[n.id]
      tag.visible = !q || (q === 'active' && n.id !== 'prof') || (n.id === 'prof' && s.save.pieces.length >= 5 && !s.save.fixed) || (n.id === 'buzz')
      tag.position.y = npcY(n) + (n.kind === 'antqueen' ? 5.5 : 3.2) + Math.sin(T * 3) * 0.15
    }
    for (const { st, o } of stableObjs) {
      o.visible = (!me || Math.hypot(st.x - me.x, st.z - me.z) < 160) && !s.players.some(p => p.id === view.me && p.mount === st.mount && Math.hypot(p.x - st.x, p.z - st.z) < 3)
      o.userData.wings?.forEach((w, i) => { w.rotation.z = Math.sin(T * 40 + i * Math.PI) * 0.5 })
      if (st.mount === 'boat') o.position.y = W.WATER_Y - 0.1 + Math.sin(T * 1.5) * 0.08
      if (st.mount === 'fly') o.position.y = W.groundAt(st.x, st.z) + 1.5 + Math.sin(T * 3) * 0.4
    }
    rayPieces.forEach((m, i) => { m.visible = s.save.pieces.includes(PIECES[i].id); m.rotation.y = T })
    // enemies
    const es = new Set()
    for (const e of s.enemies) {
      if (e.dead) continue
      es.add(e.id)
      let o = enemyObjs.get(e.id)
      if (!o) { o = makeEnemy(e.kind); scene.add(o); enemyObjs.set(e.id, o) }
      const d = smooth(e.id, e.x, e.y, e.z, e.yaw, kk)
      o.visible = !me || Math.hypot(d.x - me.x, d.z - me.z) < 150
      o.position.set(d.x, d.y, d.z)
      o.rotation.y = d.yaw + Math.PI
      o.rotation.x = e.dive > 0 ? 0.6 : 0
      const u = o.userData
      u.wings?.forEach((w, i) => { w.rotation.z = Math.sin(T * 55 + i * Math.PI) * 0.7 })
      u.legs?.forEach((l, i) => { l.rotation.x = Math.sin(T * 16 + i * 1.3) * 0.3 })
      o.scale.setScalar(e.flash > 0 ? 1.2 : 1)
      if (e.stun > 0) o.rotation.z = Math.sin(T * 10) * 0.3
      else o.rotation.z = 0
    }
    for (const [id, o] of enemyObjs) if (!es.has(id)) { scene.remove(o); enemyObjs.delete(id); disp.delete(id) }
    // bosses
    for (const [b, o] of [[s.queen, queenObj], [s.king, kingObj]]) {
      o.visible = !!b && !b.dead
      if (!b || b.dead) continue
      const d = smooth(b.kind, b.x, b.y, b.z, b.yaw, kk)
      o.position.set(d.x, d.y, d.z)
      o.rotation.y = d.yaw + Math.PI
      const u = o.userData
      u.wings?.forEach((w, i) => { w.rotation.z = b.stun > 0 ? 0.1 : Math.sin(T * 45 + i * Math.PI) * 0.7 })
      if (b.kind === 'queen') { o.rotation.x = b.state === 'dive' || b.state === 'stuck' ? 1.0 : 0; o.rotation.z = b.stun > 0 ? Math.sin(T * 6) * 0.4 : 0 }
      else { u.legs?.forEach((l, i) => { l.rotation.x = Math.sin(T * (b.state === 'tired' ? 3 : 12) + i * 1.3) * 0.3 }); o.rotation.z = b.stun > 0 ? Math.sin(T * 8) * 0.15 : 0 }
      o.scale.setScalar(b.flash > 0 ? 1.08 : 1)
    }
    const mk = [s.queen?.mark, s.king?.mark]
    marks.forEach((m, i) => { const k = mk[i]; m.visible = !!k; if (k) { m.position.set(k.x, W.floorAt(k.x, k.z, 60) + 0.2, k.z); m.scale.setScalar(k.r * (1 + Math.sin(T * 10) * 0.05)) } })
    // shockwaves
    waves.forEach(w => { w.visible = false })
    s.waves.forEach((w, i) => { let m = waves[i]; if (!m) { m = waves[i] = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), waveM); m.rotation.x = -Math.PI / 2; scene.add(m) } m.visible = true; m.position.set(w.x, w.y + 0.3, w.z); m.scale.setScalar(w.r) })
    // pickups
    for (const { it, o } of itemObjs.values()) {
      const active = !it.quest || s.save.quests[it.quest] === 'active' || s.dev
      o.visible = active && !s.save.got.includes(it.id) && (!me || Math.hypot(it.x - me.x, it.z - me.z) < 170)
      if (o.visible) { o.rotation.y = T * 1.5; if (it.kind !== 'cocoon') o.position.y = (it.y ?? W.groundAt(it.x, it.z)) + Math.sin(T * 3 + it.x) * 0.2 }
    }
    let bn = 0
    for (const d of s.drops) {
      if (d.gone > 0 || bn >= MAXB) continue
      if (d.y == null) d.y = W.floorAt(d.x, d.z, 120)
      if (me && Math.hypot(d.x - me.x, d.z - me.z) > 160) continue
      bm4.makeRotationY(T * 2 + d.x)
      bm4.setPosition(d.x, d.y + 0.45 + Math.sin(T * 3 + d.z) * 0.1, d.z)
      berryMesh.setMatrixAt(bn, bm4)
      bm4.setPosition(d.x, d.y + 0.82 + Math.sin(T * 3 + d.z) * 0.1, d.z)
      leafMesh.setMatrixAt(bn, bm4)
      bn++
    }
    berryMesh.count = leafMesh.count = bn
    berryMesh.instanceMatrix.needsUpdate = leafMesh.instanceMatrix.needsUpdate = true
    // projectiles & puddles
    projPool.forEach(m => { m.visible = false })
    s.proj.forEach((q, i) => {
      let m = projPool[i]
      if (!m) { m = projPool[i] = new THREE.Mesh(projG, projM.seed); scene.add(m) }
      m.visible = true
      m.material = projM[q.kind] || projM.seed
      m.scale.setScalar(q.kind === 'seed' ? 0.18 : q.kind === 'mud' ? 0.55 : 0.45)
      m.position.set(q.x, q.y, q.z)
    })
    puddlePool.forEach(m => { m.visible = false })
    s.puddles.forEach((pd, i) => {
      let m = puddlePool[i]
      if (!m) { m = puddlePool[i] = new THREE.Mesh(new THREE.CircleGeometry(1, 20), puddleM.mud); m.rotation.x = -Math.PI / 2; scene.add(m) }
      m.visible = true
      m.material = pd.honey ? puddleM.honey : puddleM.mud
      m.position.set(pd.x, pd.y + 0.15, pd.z)
      m.scale.setScalar(pd.r)
    })
    // particles
    for (let i = 0; i < NP; i++) {
      if (pLife[i] <= 0) continue
      pLife[i] -= dt
      pVel[i * 3 + 1] -= 14 * dt
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt
      if (pLife[i] <= 0) pPos[i * 3 + 1] = -999
    }
    pGeo.attributes.position.needsUpdate = true
    pGeo.attributes.color.needsUpdate = true

    // lighting: dark in the shed and the ant city
    const inShed = me && W.inShed(me.x, me.z)
    const inCity = me && me.x > W.CITY_X - 400
    const seeDark = me && heroDef(me.hero).dark
    const wantDark = inShed ? (seeDark ? 0.35 : 0.82) : inCity ? 0.6 : 0
    dark += (wantDark - dark) * Math.min(1, dt * 3)
    hemi.intensity = 1.6 * (1 - dark * 0.8)
    sun.intensity = 2.4 * (1 - dark)
    scene.fog.color.copy(fogDay).lerp(inCity ? fogCity : fogDark, dark)
    scene.fog.near = 80 * (1 - dark * 0.8); scene.fog.far = 520 * (1 - dark * 0.75)
    scene.background.copy(SKY).lerp(inCity ? fogCity : fogDark, dark)
    lantern.intensity = (inShed || inCity) ? 70 : 0
    if (me) lantern.position.set(me.x, me.y + 4, me.z)

    // camera
    if (me) {
      const giant = opts.giant || 0
      const yaw = view.yaw, pitch = view.pitch
      const m = me.mount
      let dist = (m === 'cat' ? 16 : m === 'fly' ? 10 : m ? 8 : 6) * (1 + giant * 30)
      const hy = me.y + (m ? 2.5 : 1.4) * (1 + giant * 40)
      const [fx, fz] = fwd(yaw)
      const cp = Math.cos(pitch), spn = Math.sin(pitch)
      // pull the camera in front of walls & grass-free solids
      let dd = dist
      if (!giant) for (let r = 1; r <= dist; r += 0.5) {
        const x = me.x - fx * r * cp, z = me.z - fz * r * cp, y = hy + spn * r
        if (W.blockedAt(x, y, z)) { dd = Math.max(1.2, r - 0.6); break }
      }
      const tx = me.x - fx * dd * cp, tz = me.z - fz * dd * cp
      const ty = Math.max(hy + spn * dd, W.groundAt(tx, tz) + 0.6)
      camS.x += (tx - camS.x) * Math.min(1, dt * 14); camS.y += (ty - camS.y) * Math.min(1, dt * 14); camS.z += (tz - camS.z) * Math.min(1, dt * 14)
      if (Math.hypot(camS.x - tx, camS.z - tz) > 40) { camS.x = tx; camS.y = ty; camS.z = tz }
      cam.position.set(camS.x, camS.y, camS.z)
      cam.lookAt(me.x + fx * 3, hy + 0.3 - spn * 2, me.z + fz * 3)
    }
    renderer.render(scene, cam)
  }

  function effect(e) {
    switch (e.type) {
      case 'hit': burst(e.x, e.y, e.z, 10, [1, 0.95, 0.6], 6, 4); break
      case 'poof': burst(e.x, e.y, e.z, 30, [1, 1, 1], 8, 5); break
      case 'boom': burst(e.x, e.y + 0.5, e.z, 80, [0.36, 0.22, 0.1], (e.r || 6) * 2.2, 9); break
      case 'splat': burst(e.x, e.y, e.z, 12, e.kind === 'honey' ? [1, 0.75, 0.15] : e.kind === 'web' ? [1, 1, 1] : [0.8, 0.6, 0.35], 4, 3); break
      case 'stomp': burst(e.x, e.y + 0.5, e.z, 50, [0.8, 0.7, 0.55], 14, 5); break
      case 'berry': burst(e.x, e.y + 0.6, e.z, 10, [0.5, 0.4, 1], 3, 3); break
      case 'got': burst(e.x, (e.y ?? 0) + 1, e.z, 30, [1, 0.9, 0.3], 5, 6); break
      case 'bossHit': burst(e.x, e.y, e.z, 14, [1, 1, 0.7], 8, 5); break
      case 'ram': burst(e.x, e.y + 1, e.z, 16, [1, 1, 1], 8, 5); break
      default:
    }
  }

  return {
    render, effect,
    dispose() { window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.() },
    camera: cam,
    scene,
    renderer,
  }
}
