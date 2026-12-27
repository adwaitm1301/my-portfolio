import * as THREE from 'three'
import { house } from '../shared/house'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng } from '../shared/rand'
import * as C from './city'
import { HOOPS, SHAPES, WHEELS } from './fleet'
import { board } from './station'
import { AUNTY, CALLER, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN, type Crowd } from './crowd'
import type { Act } from './acts'

/* Mumbai beyond the old town: the Western Express Highway with Bandra Kurla Complex, a mall and the
   airport beside it, and a flyover over the railway on to Atal Setu and Navi Mumbai.
   The ground is a few rectangles; anywhere inside them can be driven on. North is -z. */

interface Area {
  x1: number
  x2: number
  z1: number
  z2: number
}
const area = (x1: number, x2: number, z1: number, z2: number): Area => ({ x1, x2, z1, z2 })

const LAND = area(10, 520, -900, C.NORTH + 0.8)
const SETU = area(518, 1252, -340, -320)
const NAVI = area(1250, 1450, -440, -220)
export const AREAS = [LAND, SETU, NAVI]
/** The highway's middle, and the road that leaves it for the sea bridge. */
const HIGHWAY = 205
const EASTWAY = -330
const [RAILS1, RAILS2] = [C.STATION_YARD.FENCE - 1, C.STATION_YARD.FENCE + 62]

const holds = (a: Area, x: number, z: number) => x >= a.x1 && x <= a.x2 && z >= a.z1 && z <= a.z2
export const inside = (x: number, z: number) => AREAS.some((a) => holds(a, x, z))

/** The closest spot that is on the ground, and how far off it is. */
export function ashore(x: number, z: number) {
  let best = { x, z, d: 1e9 }
  for (const a of AREAS) {
    const [px, pz] = [Math.min(a.x2, Math.max(a.x1, x)), Math.min(a.z2, Math.max(a.z1, z))]
    const d = Math.hypot(x - px, z - pz)
    if (d < best.d) best = { x: px, z: pz, d }
  }
  return best
}

/** How high the road stands: up over the railway, along the sea bridge, and down again. */
export function lift(x: number, z: number) {
  if (z > EASTWAY + 11 || z < EASTWAY - 11) return 0
  const ramp = (a: number, b: number, from: number, to: number) => from + (to - from) * Math.min(1, Math.max(0, (x - a) / (b - a)))
  if (x < 300) return 0
  if (x < 362) return ramp(300, 362, 0, 7.5)
  if (x < 420) return 7.5
  if (x < 1190) return ramp(420, 500, 7.5, 4)
  return ramp(1190, 1250, 4, 0)
}

/** Where to put a cab that is stuck. */
export const road = (x: number, z: number) => (x > 228 && Math.abs(z - EASTWAY) < 60 ? { x, z: EASTWAY - 5 } : { x: HIGHWAY - 5, z: Math.min(C.NORTH - 6, Math.max(-890, z)) })

/* ---------- what stands where ---------- */

const r0 = rng(71)
const HOMES: { x: number; z: number; w: number; d: number; h: number; kind: string; tone: number }[] = []
const homes = (x1: number, x2: number, z1: number, z2: number, low: number, high: number, step: number) => {
  for (let x = x1; x <= x2; x += step)
    for (let z = z1; z <= z2; z += step) {
      if (Math.abs(x - C.RAIL) < 14 || Math.abs(z - EASTWAY) < 22) continue
      const h = low + r0() * (high - low)
      HOMES.push({ x, z, w: step * (0.45 + r0() * 0.2), d: step * (0.45 + r0() * 0.2), h, kind: h > 26 ? 'tower' : r0() < 0.4 ? 'deco' : 'block', tone: Math.floor(r0() * 30) })
    }
}
// Bandra and Khar west of the highway, Andheri up past the mall, and the far side of the tracks
homes(30, 172, -420, -268, 7, 17, 22)
homes(246, 342, -872, -585, 14, 40, 33)
homes(440, 506, -860, -380, 12, 32, 38)
homes(440, 506, -300, -275, 10, 22, 30)

const TOWERS = [
  [252, -278, 44],
  [292, -286, 58],
  [332, -276, 36],
  [254, -382, 52],
  [296, -398, 70],
  [336, -380, 46],
  [266, -434, 40],
  [318, -438, 54],
].map(([x, z, h]) => ({ x, z, w: 20, d: 20, h }))
const MALL = { x: 298, z: -505, w: 84, d: 72, h: 17 }
const T2 = { x: 147, z: -680, w: 40, d: 150, h: 13 }
const NEW_TOWN = Array.from({ length: 14 }, (_, i) => ({ x: 1292 + (i % 5) * 34, z: (i % 2 ? -382 : -272) - (i % 3) * 16, w: 16, d: 16, h: 24 + ((i * 17) % 34) }))

const fence = (x1: number, x2: number, z1: number, z2: number, h = 1.2): C.Box => ({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, w: Math.max(0.6, x2 - x1), d: Math.max(0.6, z2 - z1), h })

export const SOLID: C.Box[] = [
  ...HOMES,
  ...TOWERS,
  MALL,
  T2,
  ...NEW_TOWN,
  // the railway, shut off except where the flyover crosses it
  fence(RAILS1, RAILS2, -900, EASTWAY - 11),
  fence(RAILS1, RAILS2, EASTWAY + 11, C.NORTH),
  // the flyover's parapets
  fence(300, 520, EASTWAY - 10.6, EASTWAY - 10),
  fence(300, 520, EASTWAY + 10, EASTWAY + 10.6),
  // the airfield
  fence(169, 170, -900, T2.z - T2.d / 2),
  fence(169, 170, T2.z + T2.d / 2, -450),
  fence(10, 170, -450, -449),
  // the edges of the land
  fence(10, 10.6, -900, C.NORTH),
  fence(10, 520, -900, -899),
  ...Array.from({ length: 11 }, (_, i) => ({ x: C.RAIL, z: -261 - i * 28, w: 2.2, d: 2.2, h: 8 })),
]

/** Whether somebody on foot may stand here. */
export function walkable(x: number, z: number) {
  if (!holds(LAND, x, z) || lift(x, z) > 0) return false
  return !SOLID.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.3 && Math.abs(z - b.z) < b.d / 2 + 0.3)
}

/* ---------- aircraft ---------- */

/** An airliner about forty metres long, nose towards +z, wheels on the ground. */
function airliner(b: Blocks, tail: string, at: THREE.Matrix4) {
  const put = (g: THREE.BufferGeometry, color: string, m: THREE.Matrix4) => void b.add(g, color, new THREE.Matrix4().multiplyMatrices(at, m))
  const white = '#eef0f2'
  b.on('paint').finish(0.3, 0.35)
  put(new THREE.CylinderGeometry(2.1, 2.1, 28, 14), white, place(0, 4.6, 0, Math.PI / 2))
  put(new THREE.SphereGeometry(2.1, 14, 10), white, place(0, 4.6, 14, 0, 0, 0, 1, 1, 2.1))
  put(new THREE.ConeGeometry(2.1, 11, 14), white, place(0, 4.9, -19.4, -Math.PI / 2))
  for (const s of [-1, 1]) {
    put(new THREE.BoxGeometry(17, 0.35, 4.2), '#c9ced4', place(s * 9.5, 4, -1.4, 0, s * 0.42, s * 0.07))
    put(new THREE.CylinderGeometry(1.1, 0.95, 4.4, 12), tail, place(s * 7, 2.7, 0.4, Math.PI / 2))
    put(new THREE.BoxGeometry(6.5, 0.25, 2.2), '#c9ced4', place(s * 4, 5.2, -21, 0, s * 0.4))
    put(new THREE.BoxGeometry(0.5, 2.6, 0.5), '#3a3d44', place(s * 2.4, 1.3, -2))
    put(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 12), '#17171a', place(s * 2.4, 0.75, -2, 0, 0, Math.PI / 2))
  }
  put(new THREE.BoxGeometry(0.4, 8, 4.6), tail, place(0, 9.6, -20.4, -0.55))
  put(new THREE.BoxGeometry(0.4, 2.4, 0.4), '#3a3d44', place(0, 1.6, 11))
  put(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 10), '#17171a', place(0, 0.55, 11, 0, 0, Math.PI / 2))
  // a row of lit windows and the cockpit
  b.finish(0.2, 0.2, 1.4)
  for (const s of [-1, 1]) for (let z = -11; z <= 11; z += 1.25) put(new THREE.BoxGeometry(0.06, 0.55, 0.5), '#ffe0a0', place(s * 2.09, 5.1, z))
  b.finish(0.1, 0.4)
  put(new THREE.BoxGeometry(2.4, 0.7, 1.4), '#12181f', place(0, 5.6, 15.9, -0.5))
  b.finish(0.35, 0.3)
  for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.08, 0.3, 26), tail, place(s * 2.1, 3.9, 0))
}

/* ---------- everything that stands still ---------- */

export function buildNorth(b: Blocks, scene: THREE.Scene, font: string) {
  const r = rng(72)
  const flat = (a: Area, y: number, color: string) => {
    // in pieces, so that only what is in view gets drawn
    for (let x = a.x1; x < a.x2; x += 70)
      for (let z = a.z1; z < a.z2; z += 70) {
        const [x2, z2] = [Math.min(a.x2, x + 70), Math.min(a.z2, z + 70)]
        b.quad([[x, y, z], [x2, y, z], [x2, y, z2], [x, y, z2]], color)
      }
  }
  const sign = (lines: string[], x: number, y: number, z: number, yaw: number, w: number, h: number, paper = '#1c6b47', ink = '#ffffff') => {
    const m = board(font, lines, w, h, paper, ink)
    m.position.set(x, y, z)
    m.rotation.y = yaw
    scene.add(m)
  }
  const paint = (x: number, y: number, z: number, w: number, d: number, color = '#e9e4da') => b.on('paint').finish(0.7).box(x, y, z, w, 0.02, d, color)

  b.on('paving')
  flat(area(LAND.x1, LAND.x2, LAND.z1, C.NORTH), 0.04, '#a59d98')
  flat(NAVI, 0.04, '#a59d98')
  b.on('grass')
  flat(area(12, 168, -898, -452), 0.07, '#7f9a5a')
  // where the land meets the water
  b.on('plaster')
  for (const a of [LAND, NAVI]) {
    const [x, z] = [(a.x1 + a.x2) / 2, (a.z1 + a.z2) / 2]
    for (const s of [a.x1, a.x2]) b.box(s, -3, z, 1, 3.05, a.z2 - a.z1, '#8f867f')
    b.box(x, -3, a.z1, a.x2 - a.x1, 3.05, 1, '#8f867f')
    if (a === NAVI) b.box(x, -3, a.z2, a.x2 - a.x1, 3.05, 1, '#8f867f')
  }

  /* the highway: three lanes each way, a planted divider, sodium lamps and green boards */
  b.on('asphalt')
  flat(area(HIGHWAY - 17, HIGHWAY + 17, -896, C.NORTH), 0.09, '#ffffff')
  for (let z = -892; z < C.NORTH; z += 9) for (const o of [-11, -6, 6, 11]) paint(HIGHWAY + o, 0.095, z, 0.16, 3.6)
  for (const o of [-15.6, -1.6, 1.6, 15.6]) paint(HIGHWAY + o, 0.094, (C.NORTH - 896) / 2, 0.18, 896 + C.NORTH, o === -1.6 || o === 1.6 ? '#f4c21b' : '#e9e4da')
  for (let z = -890; z < C.NORTH - 8; z += 8) {
    if (Math.abs(z - EASTWAY) < 16) continue
    b.on('plaster').box(HIGHWAY, 0.09, z, 1.6, 0.35, 6, '#cfc6ba')
    b.on('paint').finish(0.95).add(new THREE.SphereGeometry(0.55, 7, 5), r() < 0.3 ? '#c0577a' : '#3f7a45', place(HIGHWAY, 0.8, z + r() * 3 - 1.5))
  }
  for (let z = -880; z < C.NORTH; z += 30) {
    b.on('paint').finish(0.45, 0.7).box(HIGHWAY, 0.4, z, 0.22, 9, 0.22, '#5b5e66').box(HIGHWAY, 9.3, z, 7, 0.1, 0.14, '#5b5e66')
    b.finish(0.3, 0, 4)
    for (const s of [-1, 1]) b.box(HIGHWAY + s * 3.5, 9.18, z, 0.9, 0.12, 0.45, '#ffb45c')
  }
  const gantry = (z: number, lines: string[]) => {
    b.on('paint').finish(0.45, 0.7)
    for (const s of [-1, 1]) b.box(HIGHWAY + s * 17.6, 0, z, 0.4, 7.4, 0.4, '#777b83')
    b.box(HIGHWAY, 7.4, z, 35.6, 0.3, 0.3, '#777b83')
    sign(lines, HIGHWAY - 8, 6.4, z, 0, 14, 2.3)
    sign(['मुंबईत आपले स्वागत', 'SOUTH MUMBAI ↓'], HIGHWAY + 8, 6.4, z, Math.PI, 14, 2.3)
  }
  gantry(-268, ['पश्चिम द्रुतगती मार्ग', 'WESTERN EXPRESS HIGHWAY'])
  gantry(-306, ['अटल सेतू →', 'ATAL SETU · RIGHT'])
  gantry(-462, ['AIRPORT T2 ↖', 'MITHI MALL ↗'])
  gantry(-620, ['विमानतळ ←', 'TERMINAL 2 · LEFT'])

  /* the road east, up over the railway and out across the bay */
  const deck = (x1: number, x2: number, step: number) => {
    for (let x = x1; x < x2 - 0.1; x += step) {
      const x3 = Math.min(x2, x + step)
      const [y, y2] = [lift(x + 0.01, EASTWAY), lift(x3, EASTWAY)]
      b.on('asphalt').quad([[x, y + 0.1, EASTWAY - 10], [x3, y2 + 0.1, EASTWAY - 10], [x3, y2 + 0.1, EASTWAY + 10], [x, y + 0.1, EASTWAY + 10]], '#ffffff')
      const tilt = Math.atan2(y2 - y, x3 - x)
      const long = Math.hypot(x3 - x, y2 - y)
      const mid = (x + x3) / 2
      const up = (y + y2) / 2
      b.on('plaster')
      for (const s of [-10.3, 10.3]) b.add(new THREE.BoxGeometry(long + 0.1, 1.15, 0.55), '#d8d2c6', place(mid, up + 0.55, EASTWAY + s, 0, 0, tilt))
      if (up > 0.6) b.add(new THREE.BoxGeometry(long + 0.1, 0.5, 20.6), '#a9a39a', place(mid, up - 0.18, EASTWAY, 0, 0, tilt))
      b.on('paint').finish(0.6)
      for (const s of [-10.3, 10.3]) b.add(new THREE.BoxGeometry(long + 0.1, 0.12, 0.6), '#e0682b', place(mid, up + 1.17, EASTWAY + s, 0, 0, tilt))
      b.add(new THREE.BoxGeometry(long * 0.5, 0.02, 0.2), '#e9e4da', place(mid, up + 0.12, EASTWAY, 0, 0, tilt))
    }
  }
  deck(HIGHWAY + 17, 300, 40)
  deck(300, 500, 10)
  deck(500, 1190, 30)
  deck(1190, 1250, 10)
  b.on('plaster')
  for (let x = 335; x < 1230; x += 30) {
    if (x > RAILS1 - 4 && x < RAILS2 + 4) continue
    const top = lift(x, EASTWAY) - 0.4
    const foot = x > 520 ? -3 : 0
    b.box(x, foot, EASTWAY, 3, top - foot, 8, '#b5aea3').box(x, top - 0.7, EASTWAY, 3.4, 0.7, 18, '#b5aea3')
  }
  for (let x = 540; x < 1190; x += 36) {
    for (const s of [-1, 1]) {
      b.on('paint').finish(0.4, 0.7).box(x, 4, EASTWAY + s * 10.3, 0.18, 8.5, 0.18, '#8a8f99').box(x, 12.4, EASTWAY + s * 9, 0.14, 0.14, 2.8, '#8a8f99')
      b.finish(0.3, 0, 4).box(x, 12.25, EASTWAY + s * 7.7, 0.9, 0.14, 0.45, '#fff1cc')
    }
  }
  sign(['अटल बिहारी वाजपेयी सेवरी-न्हावा शेवा अटल सेतू', 'ATAL SETU · NAVI MUMBAI →'], 520, 12, EASTWAY, -Math.PI / 2, 19, 3)
  sign(['← मुंबई', 'MUMBAI'], 1185, 10.5, EASTWAY, Math.PI / 2, 12, 2.6)
  b.on('paint').finish(0.45, 0.7)
  for (const [x, y] of [[520, 4], [1185, 4]]) for (const s of [-1, 1]) b.box(x, y, EASTWAY + s * 10.3, 0.4, 9, 0.4, '#777b83')
  // flamingos in the mudflats under the bridge
  for (let i = 0; i < 150; i++) {
    const [x, z] = [560 + r() * 560, EASTWAY + (r() < 0.5 ? -1 : 1) * (19 + r() * 40)]
    const pink = r() < 0.5 ? '#f08aa0' : '#f7b3c0'
    b.on('paint').finish(0.8).box(x, -1.6, z, 0.05, 1, 0.05, '#c96a78').add(new THREE.SphereGeometry(0.34, 7, 5), pink, place(x, -0.4, z, 0, r() * 6.3, 0, 1.4, 0.8, 0.8)).box(x + 0.4, -0.35, z, 0.07, 0.6, 0.07, pink).box(x + 0.5, 0.2, z, 0.24, 0.12, 0.12, pink)
  }

  /* Bandra, Andheri and the far bank */
  for (const h of HOMES) house(b, h, r, false)

  /* Bandra Kurla Complex: glass, lit floor by floor */
  for (const [i, t] of [...TOWERS, ...NEW_TOWN].entries()) {
    const glass = ['#3f6f8f', '#4c7c78', '#6a6f9a', '#8a6f62'][i % 4]
    b.on('paint').finish(0.12, 0.75).box(t.x, 0, t.z, t.w, t.h, t.d, glass)
    for (let y = 4; y < t.h - 1; y += 3.4) {
      b.finish(0.5, 0.3).box(t.x, y, t.z, t.w + 0.14, 0.2, t.d + 0.14, '#cfd4da')
      if (r() < 0.55) b.finish(0.3, 0, 1.3).box(t.x, y + 0.7, t.z, t.w + 0.06, 1.5, t.d * (0.3 + r() * 0.6), '#f6d69a')
    }
    b.finish(0.5, 0.4).box(t.x, t.h, t.z, t.w * 0.6, 2.2, t.d * 0.6, '#9aa0a8').box(t.x, t.h + 2.2, t.z, 0.2, 5, 0.2, '#777b83')
    b.finish(0.3, 0, 5).box(t.x, t.h + 7.2, t.z, 0.35, 0.35, 0.35, '#ff3322')
  }
  sign(['BANDRA KURLA COMPLEX'], 240.5, 3, -340 - 30, -Math.PI / 2, 14, 1.6, '#14202b', '#ffd07a')

  /* the mall, facing the highway, with its car park */
  {
    const { x, z, w, d, h } = MALL
    const face = x - w / 2
    b.on('plaster').box(x, 0, z, w, h, d, '#e9dfd2').box(x, h, z, w + 1.6, 0.8, d + 1.6, '#c9563a')
    b.on('paint').finish(0.08, 0.5, 0.25).box(face - 0.1, 0.3, z, 0.2, 4.2, d - 8, '#46687c').box(face - 0.1, 6, z, 0.2, 7, d - 22, '#3d5e74')
    // lit shop fronts below, and floors seen through the glass above
    const shops = ['#e8a33d', '#d9546a', '#49a6a0', '#efe0b0', '#7f6fc4', '#5fae5a']
    for (let k = -d / 2 + 8.2, i = 0; k < d / 2 - 6; k += 4.5, i++) {
      b.finish(0.5, 0, 0.9).box(face - 0.22, 0.45, z + k, 0.04, 2.5, 3.4, '#ffe3b0')
      b.finish(0.6, 0, 0.8).box(face - 0.23, 3.1, z + k, 0.04, 0.75, 3.4, shops[i % shops.length])
    }
    b.finish(0.4, 0, 0.7)
    for (const y of [7.6, 10.4]) b.box(face - 0.22, y, z, 0.04, 0.5, d - 24, '#ffd996')
    b.finish(0.4, 0.5)
    for (let k = -d / 2 + 6; k <= d / 2 - 6; k += 4.5) b.box(face - 0.25, 0.3, z + k, 0.12, 4.2, 0.18, '#3a3f47')
    for (let k = -d / 2 + 13; k <= d / 2 - 13; k += 5) b.box(face - 0.25, 6, z + k, 0.12, 7, 0.14, '#3a3f47')
    b.finish(0.5, 0.2).box(face - 2.5, 4.7, z, 5, 0.35, 26, '#c9563a')
    for (const s of [-1, 1]) b.box(face - 4.6, 0, z + s * 12, 0.3, 4.7, 0.3, '#8a8f99')
    sign(['MITHI MALL', 'मिठी मॉल'], face - 0.4, 14.6, z, -Math.PI / 2, 24, 4.4, '#8c1d40', '#ffe9b0')
    for (const [k, name] of [[-27, 'FOOD COURT'], [27, 'CINEMA · 9 SCREENS']] as const) sign([name], face - 0.4, 14, z + k, -Math.PI / 2, 14, 1.8, '#14202b', '#ffffff')
    b.on('asphalt')
    flat(area(225, face - 6, z - d / 2, z + d / 2), 0.08, '#ffffff')
    for (let k = -d / 2 + 4; k < d / 2 - 3; k += 3.2) for (const at of [229, 242]) if (Math.abs(k) > 6) paint(at, 0.085, z + k, 5, 0.1)
  }

  /* Terminal 2, with the white canopy on its splayed columns, and the airfield behind */
  {
    const { x, z, w, d, h } = T2
    const east = x + w / 2
    b.on('paint').finish(0.08, 0.4, 0.7).box(x, 0, z, w, h, d, '#a9c8da')
    b.finish(0.4, 0.5)
    for (let k = -d / 2; k <= d / 2; k += 5) b.box(east + 0.05, 0, z + k, 0.14, h, 0.2, '#e7e9ec')
    b.finish(0.55, 0.1).box(x + 5, h, z, w + 18, 1.2, d + 8, '#f4efe6')
    b.finish(0.4, 0, 1.2)
    for (let k = -d / 2 + 6; k < d / 2; k += 10) {
      for (let o = -12; o <= 26; o += 9.5) b.box(x + o, h - 0.06, z + k, 4, 0.06, 4, '#ffd99a')
      b.finish(0.55, 0.1).add(new THREE.CylinderGeometry(2.6, 0.45, h, 8), '#f4efe6', place(east + 8, h / 2, z + k))
      b.finish(0.4, 0, 1.2)
    }
    sign(['छत्रपती शिवाजी महाराज आंतरराष्ट्रीय विमानतळ', 'MUMBAI AIRPORT · TERMINAL 2'], east + 13.2, h + 0.6, z, Math.PI / 2, 30, 4)
    for (const [k, name] of [[-45, 'DEPARTURES · प्रस्थान'], [45, 'ARRIVALS · आगमन']] as const) sign([name], east + 0.4, 5, z + k, Math.PI / 2, 12, 1.4, '#14202b', '#ffd07a')
    // the control tower
    b.on('plaster').add(new THREE.CylinderGeometry(2.2, 3.4, 40, 12), '#e9e2d6', place(130, 20, -556)).add(new THREE.CylinderGeometry(5.2, 3, 4, 12), '#f4efe6', place(130, 42, -556))
    b.on('paint').finish(0.1, 0.5, 0.8).add(new THREE.CylinderGeometry(5, 4.4, 2.6, 12), '#7fd0c8', place(130, 45, -556))
    b.finish(0.4, 0.5).add(new THREE.CylinderGeometry(5.6, 5.6, 0.5, 12), '#f4efe6', place(130, 46.5, -556)).box(130, 46.7, -556, 0.18, 6, 0.18, '#777b83')
    b.finish(0.3, 0, 6).box(130, 52.7, -556, 0.4, 0.4, 0.4, '#ff3322')
    // runway, taxiway and their lights
    b.on('asphalt')
    flat(area(30, 62, -896, -454), 0.1, '#ffffff')
    flat(area(70, x - w / 2, -860, -500), 0.095, '#d9d9d9')
    for (let at = -888; at < -462; at += 16) paint(46, 0.105, at, 0.8, 8, '#f2f2f2')
    for (const at of [-886, -464]) for (let o = -12; o <= 12; o += 3) paint(46 + o, 0.105, at, 1.4, 10, '#f2f2f2')
    b.on('paint').finish(0.3, 0, 5)
    for (let at = -894; at < -455; at += 12) for (const o of [30.4, 61.6]) b.box(o, 0.1, at, 0.3, 0.25, 0.3, at < -860 || at > -490 ? '#7dff9a' : '#fff3c9')
    for (const [at, color] of [[-640, '#d9541e'], [-690, '#2b4c9b'], [-740, '#5a2b82']] as const) airliner(b, color, place(100, 0, at, 0, Math.PI / 2))
  }

  /* the metro carries on to the airport */
  for (let i = 0; i < 11; i++) b.on('plaster').box(C.RAIL, 0, -261 - i * 28, 1.9, 7.6, 1.9, '#cfc8bd')

  /* the railway carries on north */
  b.on('paint').finish(0.9)
  for (const x of C.STATION_YARD.TRACKS) {
    for (let z = -898; z < -300; z += 1.7) b.box(x, 0.09, z, 2.4, 0.05, 0.3, '#4a3b30')
    for (const o of [-0.8, 0.8]) b.finish(0.3, 0.85).box(x + o, 0.14, -680, 0.08, 0.13, 440, '#9b8d84')
    b.finish(0.9)
  }

  /* the hills of the national park close the view to the north */
  for (let i = 0; i < 26; i++) {
    const [x, h, w] = [-60 + i * 26 + r() * 14, 22 + r() * 46, 30 + r() * 34]
    b.on('plaster').add(new THREE.ConeGeometry(w, h, 9), ['#4f6b4a', '#5c7a52', '#456047'][i % 3], place(x, h / 2 - 2, -930 - r() * 50, 0, r() * 6))
  }
  sign(['नवी मुंबई', 'NAVI MUMBAI'], 1262, 7, EASTWAY - 16, -Math.PI / 2, 14, 3)
}

/* ---------- what moves ---------- */

/** How freely the road runs: it crawls past Bandra and the mall, and opens out beyond. */
const flow = (loop: number, x: number, z: number) => {
  if (loop) return x < 300 ? 0.5 : 1.25
  if (z > -440) return 0.28
  if (z > -560) return 0.6
  return z < -640 && z > -720 ? 0.7 : 1.35
}

/** Shoppers at the mall and travellers at the airport. The rest of the new town is quiet. */
export function peopleNorth(crowd: Crowd) {
  const r = rng(83)
  const bodies = [MAN, WOMAN, STUDENT, AUNTY, UNCLE, GIRL, LAD, CALLER]
  const acts: Act[] = ['stand', 'text', 'talk', 'call', 'stand']
  const some = (n: number, x1: number, x2: number, z1: number, z2: number) => {
    for (let i = 0; i < n; i++) crowd.keeper(x1 + r() * (x2 - x1), z1 + r() * (z2 - z1), r() * 6.3, acts[Math.floor(r() * acts.length)], bodies[Math.floor(r() * bodies.length)])
  }
  some(30, MALL.x - MALL.w / 2 - 6, MALL.x - MALL.w / 2 - 1.5, MALL.z - 26, MALL.z + 26)
  some(22, T2.x + T2.w / 2 + 2, T2.x + T2.w / 2 + 6, T2.z - 55, T2.z + 55)
}

interface Car {
  loop: number
  s: number
  v: number
  cruise: number
  lane: number
  x: number
  z: number
  a: number
  shape: number
}

/** Two ring roads: up and down the highway, and out and back across the bay. u runs along, o is the lane. */
const LOOPS = [
  { from: -880, to: C.NORTH - 24, at: (u: number, o: number) => ({ x: HIGHWAY + o, z: u }) },
  { from: 250, to: 1400, at: (u: number, o: number) => ({ x: u, z: EASTWAY + o }) },
]

function ring(loop: number, s: number, lane: number) {
  const l = LOOPS[loop]
  const long = l.to - l.from
  const off = loop === 0 ? 4 + lane * 5 : 3 + lane * 4.2
  const turn = Math.PI * off
  const k = ((s % (2 * (long + turn))) + 2 * (long + turn)) % (2 * (long + turn))
  // keep left: up the highway on the west side, out across the bay on the north side
  const [out, back] = loop === 0 ? [-off, off] : [-off, off]
  if (loop === 0) {
    if (k < long) return l.at(l.to - k, out)
    if (k < long + turn) {
      const t = (k - long) / off
      return l.at(l.from - Math.sin(t) * off, -Math.cos(t) * off)
    }
    if (k < 2 * long + turn) return l.at(l.from + (k - long - turn), back)
    const t = (k - 2 * long - turn) / off
    return l.at(l.to + Math.sin(t) * off, Math.cos(t) * off)
  }
  if (k < long) return l.at(l.from + k, out)
  if (k < long + turn) {
    const t = (k - long) / off
    return l.at(l.to + Math.sin(t) * off, -Math.cos(t) * off)
  }
  if (k < 2 * long + turn) return l.at(l.to - (k - long - turn), back)
  const t = (k - 2 * long - turn) / off
  return l.at(l.from - Math.sin(t) * off, Math.cos(t) * off)
}

const SHAPE = ['car', 'hatch', 'taxi'] as const
const COLOURS = ['#c23b2e', '#2f5f9e', '#e8e8e4', '#3c3f45', '#d8a021', '#5a7f4c', '#8a8f99']

export class North {
  private cars: Car[] = []
  private meshes: THREE.InstancedMesh[] = []
  private hoops: THREE.InstancedMesh
  private plane: THREE.Mesh
  private t = 9
  private r = rng(91)

  constructor(private scene: THREE.Scene, material: THREE.Material, planeShape: THREE.BufferGeometry) {
    for (const loop of [0, 1])
      for (let i = 0; i < (loop ? 14 : 38); i++) {
        const lane = i % 2
        const round = 2 * (LOOPS[loop].to - LOOPS[loop].from)
        const cruise = (loop ? 17 : 12) + lane * 2.5
        this.cars.push({ loop, lane, s: (round * i) / (loop ? 14 : 38), v: cruise, cruise, x: 0, z: 0, a: 0, shape: Math.floor(this.r() * 3) })
      }
    const tint = new THREE.Color()
    SHAPE.forEach((name, k) => {
      const mine = this.cars.filter((c) => c.shape === k)
      const m = new THREE.InstancedMesh(SHAPES[name](), material, mine.length)
      mine.forEach((_, i) => m.setColorAt(i, tint.set(COLOURS[(i * 3 + k) % COLOURS.length])))
      this.meshes.push(m)
    })
    this.hoops = new THREE.InstancedMesh(HOOPS.car(), material, this.cars.length * 4)
    for (const m of [...this.meshes, this.hoops]) {
      m.frustumCulled = false
      scene.add(m)
    }
    this.plane = new THREE.Mesh(planeShape, material)
    this.plane.rotation.order = 'YXZ'
    scene.add(this.plane)
  }

  /** `cab` is where the player is; drivers stop short of it. */
  step(dt: number, cab: { x: number; z: number }) {
    for (const c of this.cars) {
      const [cos, sin] = [Math.cos(c.a), Math.sin(c.a)]
      const ahead = (o: { x: number; z: number }, far: number) => {
        const [dx, dz] = [o.x - c.x, o.z - c.z]
        const on = dx * cos + dz * sin
        return on > 0 && on < far && Math.abs(dz * cos - dx * sin) < 2.3
      }
      const stop = ahead(cab, 11) || this.cars.some((o) => o !== c && o.loop === c.loop && ahead(o, 8))
      c.v += ((stop ? 0 : c.cruise * flow(c.loop, c.x, c.z)) - c.v) * Math.min(1, dt * (stop ? 5 : 0.8))
      c.s += c.v * dt
      // nobody here holds their lane for long
      const weave = Math.sin(c.s * 0.045 + c.cruise * 9 + c.shape * 2) ** 5 * 0.9
      const p = ring(c.loop, c.s, c.lane + weave * 0.22)
      const q = ring(c.loop, c.s + 1.2, c.lane + weave * 0.22)
      c.x = p.x
      c.z = p.z
      c.a = Math.atan2(q.z - p.z, q.x - p.x)
    }
    this.t = (this.t + dt) % 46
  }

  /** Push back a cab that has run into somebody. */
  bumps(x: number, z: number, a: number, knock: (nx: number, nz: number, deep: number) => void) {
    for (const c of this.cars) {
      if (Math.abs(c.x - x) > 7 || Math.abs(c.z - z) > 7) continue
      for (const i of [1, -1])
        for (const j of [1, -1]) {
          const dx = x + Math.cos(a) * i - (c.x + Math.cos(c.a) * j)
          const dz = z + Math.sin(a) * i - (c.z + Math.sin(c.a) * j)
          const d = Math.hypot(dx, dz)
          if (d < 2 && d > 0.001) {
            knock(dx / d, dz / d, (2 - d) * 0.5)
            c.v *= 0.9
          }
        }
    }
  }

  draw() {
    const at = [0, 0, 0]
    const spot = new THREE.Matrix4()
    const wheel = new THREE.Matrix4()
    let n = 0
    for (const c of this.cars) {
      const y = c.loop ? lift(c.x, c.z) : 0
      const tilt = c.loop ? Math.atan2(lift(c.x + Math.cos(c.a), c.z) - y, 1) : 0
      spot.copy(place(c.x, y + 0.1, c.z, 0, -c.a, tilt))
      this.meshes[c.shape].setMatrixAt(at[c.shape]++, spot)
      for (const [wx, wy, wz] of WHEELS[SHAPE[c.shape]].at) this.hoops.setMatrixAt(n++, wheel.multiplyMatrices(spot, place(wx, wy, wz)))
    }
    for (const m of [...this.meshes, this.hoops]) m.instanceMatrix.needsUpdate = true
    // off the runway, over the city, round again
    const run = 1.9 * this.t * this.t
    const air = Math.max(0, run - 240)
    this.plane.position.set(46 + air * 0.04, Math.min(220, air * air * 0.0009 + air * 0.05), -860 + run)
    this.plane.rotation.x = -Math.min(0.24, air * 0.002)
    this.plane.visible = this.plane.position.z < 700
  }

  dispose() {
    this.scene.remove(this.plane, this.hoops, ...this.meshes)
  }
}

export function planeShape(b: Blocks) {
  airliner(b, '#d9541e', new THREE.Matrix4())
  return b.geometry()
}
