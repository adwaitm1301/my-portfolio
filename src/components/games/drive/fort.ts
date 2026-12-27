import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import * as C from './city'
import { MAN, WOMAN } from './crowd'
import { stall } from './juhu'
import * as L from './land'
import { deckAt, HUB, LINKS, TRACK, type Pose } from './network'
import { ship } from './navi'
import { arched, crops, garden } from './props'
import { Here, type Site } from './site'

/* Round the edges of the old town: the General Post Office and its gardens, the lines out of CSMT,
   the docks, the seafront at Colaba, and the stations of the metro. */

const [E, S, W, N] = [0, Math.PI / 2, Math.PI, -Math.PI / 2]
const { FENCE, TRACKS, HEAD, FOOT } = C.STATION_YARD
const cyl = (r1: number, r2: number, h: number, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n)
const half = (r: number, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n / 2.4), 0, Math.PI * 2, 0, Math.PI / 2)

/* ---------- the post office ---------- */

function postOffice(k: Site) {
  const { b, t } = k
  const { x, z, w, d, h } = C.GPO
  const at = new Here(x, z, W)
  const [stone, pale] = ['#94816a', '#e0cda6']
  const front = w / 2
  at.box(b.on('plaster'), 0, 0, 0, w + 1.8, 0.7, d + 1.8, '#7b6c58').box(b, 0, 0, 0.7, w, h - 0.7, d, stone)
  for (const y of [5.3, 9.4]) at.box(b, 0, 0, y, w + 0.5, 0.34, d + 0.5, pale)
  at.box(b, 0, 0, h, w + 1.1, 0.55, d + 1.1, pale)
  // the way in, under three tall arches
  at.box(b, front + 1.3, 0, 0, 3.2, h + 3, 17.6, stone).box(b, front + 1.3, 0, h + 3, 3.8, 0.5, 18.4, pale)
  for (const l of [-5.5, 0, 5.5]) {
    arched(at, b.on('plaster'), front + 2.95, l, 0.4, 4.7, 9, pale, true)
    arched(at, b.on('paint').finish(0.35, 0, 1.3), front + 3.02, l, 0.4, 3.7, 8.2, '#4a3524', true)
  }
  const board = at.at(front + 3.04, 0)
  k.sign(['मुंबई जीपीओ', 'GENERAL POST OFFICE'], board.x, 11.6, board.z, W, 13, 2.3, '#b3271f', '#ffe08a', b, 0.12)
  // windows all the way round
  const windows = (side: Here, out: number, spots: number[]) => {
    for (const l of spots)
      for (const y of [1.5, 6]) {
        arched(side, b.on('plaster'), out + 0.05, l, y, 2.3, 3.1, pale, true)
        arched(side, b.on('paint').finish(0.2, 0.2, 1.2), out + 0.1, l, y + 0.2, 1.7, 2.6, '#5a4632', true)
      }
  }
  const along = (n: number, step: number, from = 0) => Array.from({ length: n }, (_, i) => from + (i - (n - 1) / 2) * step)
  windows(at, front, [...along(3, 3.3, -14), ...along(3, 3.3, 14)])
  windows(new Here(x, z, E), front, along(9, 4.2))
  for (const a of [N, S]) windows(new Here(x, z, a), d / 2, along(5, 4.2))
  const cupola = (px: number, y: number, pz: number, r: number) => {
    b.on('plaster').add(cyl(r, r * 1.05, r * 1.3, 8), stone, place(px, y + r * 0.65, pz)).add(cyl(r * 1.25, r * 1.15, r * 0.2, 8), pale, place(px, y + r * 1.4, pz))
    b.on('paint').finish(0.6, 0.1).add(half(r * 1.08, 12), '#cbb890', place(px, y + r * 1.5, pz, 0, 0, 0, 1, 1.25, 1)).add(new THREE.ConeGeometry(r * 0.12, r * 0.9, 6), '#b08a3a', place(px, y + r * 3.2, pz))
  }
  for (const f of [-1, 1])
    for (const l of [-1, 1]) {
      const p = at.at(f * (front - 1.6), l * (d / 2 - 1.6))
      b.on('plaster').box(p.x, 0, p.z, 5.4, h + 3.4, 5.4, stone).box(p.x, h + 3.4, p.z, 6, 0.4, 6, pale)
      cupola(p.x, h + 3.8, p.z, 1.9)
    }
  // the dome, copied from the Gol Gumbaz
  const y = h + 0.5
  b.on('plaster').add(cyl(9.6, 10, 1.4, 8), pale, place(x, y + 0.7, z)).add(cyl(8, 8.2, 4.4, 24), stone, place(x, y + 3.4, z)).add(cyl(8.9, 8.4, 0.6, 24), pale, place(x, y + 5.8, z))
  for (let i = 0; i < 12; i++) {
    const a = i * 0.5236
    arched(new Here(x, z, a), b.on('paint').finish(0.3, 0, 1.4), 8.16, 0, y + 1.9, 1.5, 3, '#4a3524', true)
  }
  b.on('paint').finish(0.6, 0.1).add(half(8.3, 28), '#cbb890', place(x, y + 6, z, 0, 0, 0, 1, 1.14, 1)).add(new THREE.ConeGeometry(0.5, 3.4, 8), '#b08a3a', place(x, y + 17, z))
  for (const [f, l] of [[-9.4, -9.4], [-9.4, 9.4], [9.4, -9.4], [9.4, 9.4]]) cupola(at.at(f, l).x, y, at.at(f, l).z, 1.2)
  // red boxes for the letters
  for (const l of [-10.4, 10.4]) {
    const p = at.at(front + 2.2, l)
    t.on('paint').finish(0.4, 0.1).add(cyl(0.42, 0.46, 1.5, 12), '#c8102e', place(p.x, 0.9, p.z)).add(cyl(0.5, 0.5, 0.14, 12), '#a00d24', place(p.x, 1.7, p.z))
  }

  /* the grounds */
  const out = x - front - 2.4
  k.floor('grass', { x1: FENCE + 0.4, x2: 415, z1: FOOT + 1, z2: C.SOUTH - 0.6 }, '#b2c67e', 0.125)
  k.floor('paving', { x1: FENCE + 0.4, x2: out, z1: z - 5, z2: z + 5 }, '#d9c8ab', 0.14)
  garden(k, { x1: 361, x2: 411, z1: FOOT + 3, z2: 139 }, { trees: 7, middle: 'fountain' })
  garden(k, { x1: 361, x2: 411, z1: 197, z2: 221 }, { trees: 7, middle: 'gazebo' })
  for (const s of [-1, 1]) {
    k.row('palm', FENCE + 5, z + s * 7, FENCE + 5, z + s * 26, 6.4)
    for (let i = 0; i < 9; i++) k.put('bloom', out - 1.5 - i * 1.05, z + s * 6, undefined, { soft: true, tone: ['#f2c230', '#e0506e', '#f6f3ea'][i % 3] })
  }
  k.row('rain', 408.6, 146, 408.6, 192, 11, undefined, { soft: true })
  k.mill({ x1: FENCE + 3, x2: out - 1, z1: z - 4, z2: z + 4 }, 9, ['stand', 'text', 'talk', 'call'])
}

/* ---------- the lines out of the station ---------- */

function lines(k: Site) {
  const { b, t } = k
  const [z1, z2] = [C.NORTH + 1, HEAD - 0.4]
  k.floor('grass', { x1: FENCE + 0.4, x2: TRACKS[0] - 2, z1, z2 }, '#a9b873', 0.125)
  k.floor('sand', { x1: TRACKS[1] + 2, x2: TRACKS[2] - 2, z1, z2 }, '#93806b', 0.125)
  k.floor('sand', { x1: TRACKS[3] + 2, x2: 422.8, z1, z2 }, '#93806b', 0.125)
  // the strips between the rails belong to whoever plants them first
  for (const [a, c] of [[-238, -196], [-184, -138], [-120, -76]]) crops(k, { x1: 382.4, x2: 392.6, z1: a, z2: c })
  crops(k, { x1: 359.4, x2: 368.6, z1: -166, z2: -128 })
  crops(k, { x1: 407, x2: 416.6, z1: -206, z2: -160 })
  for (const [x, a, c, step] of [[364, -244, -172, 12], [364, -122, -78, 11], [412, -244, -212, 11], [413, -150, -46, 13], [387.5, -70, -42, 9]]) k.row(x > 380 ? 'tree' : 'rain', x, a, x, c, step, undefined, { soft: true })
  // the cabin where they pull the levers
  b.on('plaster').box(364, 0, -58, 5, 3.4, 9, '#b0573c')
  b.on('paint').finish(0.15, 0.3, 1.2).box(364, 3.4, -58, 5.2, 1.9, 9.2, '#6d8494').finish(0.6).box(364, 5.3, -58, 6.4, 0.25, 10.4, '#7a3a2c')
  for (let v = -4.5; v <= 4.5; v += 1.8) t.on('paint').finish(0.5).box(364 - 2.62, 3.4, -58 + v, 0.08, 1.9, 0.12, '#f1ece0').box(364 + 2.62, 3.4, -58 + v, 0.08, 1.9, 0.12, '#f1ece0')
  k.sign(['सीएसएमटी उत्तर', 'CSMT NORTH CABIN'], 361.4, 2.5, -58, W, 6, 1.2, '#f4c21b', '#17140f', t, 0.06)
  for (const [x, z, red] of [[369.2, -96, 0], [381.6, -128, 1], [393.4, -48, 0], [405.6, -186, 1]]) {
    b.on('paint').finish(0.5, 0.5).box(x, 0, z, 0.14, 4, 0.14, '#5b5e66').box(x, 4, z, 0.4, 1.3, 0.3, '#17181c')
    b.finish(0.4, 0, 6).box(x, red ? 4.85 : 4.25, z + 0.17, 0.2, 0.2, 0.04, red ? '#ff2a1c' : '#3dff7a')
  }

  // the verge along the road outside, green between the trees
  for (let z = -226; z < 206; z += 22) {
    if (z > -58 && z < 106) continue
    k.floor('grass', { x1: 348, x2: 355.8, z1: z, z2: z + 17 }, '#b7cb82', 0.13)
    b.on('canopy').box(348.3, 0.1, z + 8.5, 0.7, 0.75, 17, '#6f9a48').box(355.5, 0.1, z + 8.5, 0.7, 0.75, 17, '#7da552')
    // leaving a clear view of the dome
    if (Math.abs(z + 8.5 - C.GPO.z) > 20) k.put('rain', 352, z + 8.5, undefined, { s: k.between(0.8, 1.1) })
    for (let i = 0; i < 4; i++) k.put('bloom', 350.6 + (i % 2) * 2.8, z + (i < 2 ? 2 : 15), undefined, { soft: true, tone: k.pick(['#f2c230', '#e0506e', '#f6f3ea', '#ef7a2c']) })
    k.put('bench', 352, z + 19.4, W)
  }
}

/* ---------- the docks ---------- */

/** A crane on four legs, with its arm out over the water. */
function crane(b: Blocks, at: Here, hue: string) {
  b.on('paint').finish(0.55, 0.3)
  for (const f of [-1.9, 1.9]) for (const l of [-2.6, 2.6]) at.box(b, f, l, 0, 0.45, 7, 0.45, hue)
  at.box(b, 0, 0, 7, 4.6, 0.6, 6, hue).box(b, -0.6, 0, 7.6, 3.6, 3, 3.2, '#e3ded2').box(b, -3, 0, 8, 1.6, 1.8, 2.6, '#4a4d54')
  at.add(b, new THREE.BoxGeometry(21, 0.7, 0.9), hue, 8.6, 0, 16, 0, 0, 0.86).add(b, new THREE.BoxGeometry(9, 0.25, 0.25), hue, 0.6, 0, 14.6, 0, 0, 1.25)
  at.box(b, 15.4, 0, 9.4, 0.07, 14.2, 0.07, '#26272c').box(b, 15.4, 0, 8.8, 0.6, 0.7, 0.4, '#26272c')
  at.block(0, 0, 4.4, 5.8, 7)
}

/** The ship that takes four thousand people to Goa for the weekend. */
function liner(k: Site, at: Here) {
  const { b } = k
  b.on('paint').finish(0.35, 0.2)
  at.box(b, -4, 0, -2.2, 92, 7.4, 14, '#f4f6f8').box(b, -4, 0, -2.2, 92.1, 1.5, 14.1, '#1f3b66')
  const [p, q, r] = [at.at(42, 7), at.at(57, 0), at.at(42, -7)]
  for (const [u, v] of [[p, q], [q, r]]) b.quad([[u.x, -2.2, u.z], [v.x, -2.2, v.z], [v.x, 6.4, v.z], [u.x, 5.2, u.z]], '#f4f6f8')
  b.quad([[p.x, 5.2, p.z], [q.x, 6.4, q.z], [q.x, 6.4, q.z], [r.x, 5.2, r.z]], '#c8b08a')
  for (const [f, y, long, wide] of [[-6, 5.2, 80, 13], [-8, 7.9, 70, 12], [-10, 10.6, 56, 11]]) {
    at.box(b.finish(0.35, 0.2), f, 0, y, long, 2.7, wide, '#ffffff')
    at.box(b.finish(0.15, 0.3, 0.8), f, 0, y + 0.75, long - 3, 1.2, wide + 0.1, '#33485a')
    b.finish(0.35, 0.2)
    for (let u = 4 - long / 2; u < long / 2 - 2; u += 4.2) at.box(b, f + u, 0, y + 0.7, 0.7, 1.3, wide + 0.18, '#ffffff')
  }
  at.box(b.finish(0.35, 0.2), 20, 0, 10.6, 6, 3, 15, '#ffffff').box(b.finish(0.1, 0.4, 0.4), 20.1, 0, 11.7, 6, 1.2, 15.1, '#22313c')
  at.box(b.finish(0.4), -24, 0, 13.3, 7, 6, 4.4, '#d8372c').box(b, -24, 0, 17.4, 7.1, 1.2, 4.5, '#1f3b66')
  for (let i = 0; i < 7; i++) for (const l of [-6.9, 6.9]) at.box(b, 16 - i * 8, l, 8.1, 5, 1.1, 1.4, '#ef7a2c')
  // portholes, and her name
  b.finish(0.2, 0.3, 0.8)
  for (let u = -44; u < 26; u += 3) at.box(b, u, 0, 2.6, 0.8, 0.8, 14.14, '#33485a')
  for (const s of [-1, 1]) {
    const p = at.at(34, s * 7.12)
    k.sign(['कोकण कन्या', 'KONKAN KANYA'], p.x, 3.2, p.z, at.a + (s * Math.PI) / 2, 9, 2, '#f4f6f8', '#1f3b66', b)
  }
}

function docks(k: Site) {
  const { b, t } = k
  const boxes = ['#b8432f', '#2f6fb0', '#d9a441', '#3f8a63', '#d8d6cf', '#c86a2e']
  // between the blocks: boxes waiting for a ship, and shade for whoever is waiting with them
  C.STREETS.forEach((z, i) => {
    if (i % 2) {
      for (const [dx, high] of [[0, 2], [3, 1 + (i % 3)]]) {
        for (let y = 0; y < high; y++) k.put('crate', 427 + dx, z, S, { y: 0.1 + y * 2.6, soft: true, tone: k.pick(boxes) })
        L.solid({ x: 427 + dx, z, w: 2.5, d: 6.2, h: high * 2.6 })
      }
    } else for (const [dx, dz] of [[0, -4], [6, 4], [5, -5], [-1, 5]]) k.put('tree', 427 + dx, z + dz, undefined, { s: k.between(0.8, 1.1) })
  })
  k.row('tree', 419.4, 112, 419.4, 216, 15)
  k.row('tree', 419.4, -28, 419.4, 100, 16)
  for (let z = C.NORTH + 8; z < C.SOUTH - 4; z += 14) t.on('paint').finish(0.5, 0.4).add(cyl(0.24, 0.3, 0.7, 8), '#26272c', place(438.7, 0.4, z)).add(cyl(0.38, 0.38, 0.16, 8), '#d6a72a', place(438.7, 0.8, z))
  for (const [z, hue] of [[-152, '#d9a441'], [-104, '#3f7a8a'], [-52, '#d9a441']] as const) crane(b, new Here(436.8, z, E), hue)
  ship(b, new Here(452.4, -98, N), '#7a2f2a', 5)
  liner(k, new Here(451.6, 104, N))
  k.sign(['मुंबई बंदर', 'BALLARD PIER · CRUISE TERMINAL'], 439.8, 3.1, 40, E, 14, 2.2, '#14315a', '#ffffff', b, 0.3)
  k.sign(['मुंबई बंदर', 'BALLARD PIER · CRUISE TERMINAL'], 439.4, 3.1, 40, W, 14, 2.2, '#14315a', '#ffffff', b)
  for (const z of [34.4, 45.6]) b.on('paint').finish(0.5, 0.4).box(439.6, 0, z, 0.3, 2.2, 0.3, '#5b5e66')
  for (const [x, z, a] of [[446, -214, N], [446, -236, 1.2], [447, 34, N], [446, 186, N], [450, 206, 2]]) k.put('boat', x, z, a, { y: -1.5, soft: true, tone: k.pick(['#2f6fb0', '#c43b2f', '#3f8a55', '#e0932f']) })
}

/* ---------- the seafront at Colaba ---------- */

function seafront(k: Site) {
  const { b, t } = k
  const [jetty, stairs] = [178, 130]
  const free = (x1: number, x2: number) => [[jetty - 9, jetty + 9], [stairs - 16, stairs + 16]].every(([a, c]) => x2 < a || x1 > c)
  let n = 0
  for (let x = 28; x < 322; x += 23.5, n++) {
    if (!free(x, x + 21)) continue
    k.floor('grass', { x1: x, x2: x + 17, z1: 214.8, z2: 218.4 }, '#b7cb82', 0.13)
    b.on('canopy').box(x + 8.5, 0.1, 215, 17, 0.7, 0.6, '#6f9a48')
    for (let i = 0; i < 6; i++) k.put('bloom', x + 1.4 + i * 2.84, 217.3, undefined, { soft: true, tone: ['#f2c230', '#e0506e', '#f6f3ea', '#ef7a2c'][n % 4] })
    k.put('lamp', x + 20.2, 213.6, S)
    k.put('bench', x + 20.2, 219.6, S)
    if (n % 2) k.stay(x + 19.8, 219.55, S, 'sit', undefined, 0.47)
    if (n % 3 === 1) k.stay(x + 11, 222.8, S, k.pick(['stand', 'call', 'text'] as const))
  }
  for (let x = 32; x < 338; x += 11.75) if (free(x - 1, x + 1)) k.put('palm', x, 221.4, undefined, { s: k.between(0.9, 1.25) })
  stall(k, new Here(76, 220.4, N), 0)
  stall(k, new Here(232, 220.4, N), 2)
  k.stay(160, 222.6, S, 'photo', WOMAN)
  k.chat(200, 217)
  k.mill({ x1: 166, x2: 192, z1: 214, z2: 222 }, 12, ['stand', 'photo', 'call', 'talk'])

  // the jetty, and the ferries to Elephanta
  b.on('plaster').box(jetty, -3, 236, 6.4, 3.3, 24, '#b9ab98').box(jetty, 0.3, 236, 6.8, 0.12, 24.4, '#d8cbb4')
  for (let z = 226; z <= 248; z += 3.6) for (const s of [-1, 1]) t.on('paint').finish(0.5, 0.4).box(jetty + s * 3.2, 0.4, z, 0.1, 1, 0.1, '#e9e4da')
  for (const s of [-1, 1]) b.on('paint').finish(0.5, 0.4).box(jetty + s * 3.2, 1.35, 237, 0.08, 0.08, 22, '#e9e4da')
  k.sign(['घारापुरी फेरी', 'ELEPHANTA FERRY'], jetty, 3.4, 225.2, N, 6, 1.5, '#1b4f8a', '#ffffff', t, 0.14)
  for (const s of [-1, 1]) t.on('paint').finish(0.5, 0.4).box(jetty + s * 2.8, 0.4, 225.3, 0.14, 3.8, 0.14, '#5b5e66')
  for (const z of [231, 238, 244]) k.stay(jetty + k.between(-2, 2), z, k.pick([N, S, E]), k.pick(['stand', 'call', 'photo'] as const), k.pick([MAN, WOMAN]), 0, 0.3)
  const hues = ['#2f6fb0', '#e9e4da', '#c43b2f', '#3f8a55', '#e0932f']
  for (const [i, [x, z, a]] of [[171, 236, S], [186, 234, N], [204, 274, 0.4], [160, 278, 0.4], [232, 286, 2.7], [138, 276, 3.6], [112, 262, 0.2], [100, 284, 5.6], [274, 280, 3.3]].entries()) k.put('boat', x, z, a, { y: -1.5, soft: true, tone: hues[i % 5] })
}

/* ---------- the metro ---------- */

const HALF = Math.PI / 2

/** Two platforms hung off the deck, and a roof over both. The line runs along `at`. */
export function halt(k: Site, at: Here, local: string, name: string) {
  const { b } = k
  const [long, top] = [60, 9.45]
  for (const s of [-1, 1]) {
    at.box(b.on('plaster'), 0, s * 5.15, 8.86, long, 0.59, 3, '#d4cdc1').box(b, 0, s * 6.7, 8.5, long, 2.3, 0.22, '#e6e0d5')
    at.box(b.on('paint').finish(0.7), 0, s * 3.95, top, long, 0.02, 0.2, '#f4c21b').box(b.finish(0.4, 0.3), 0, s * 6.84, 8.9, long, 0.45, 0.06, '#0f8f8a')
    b.finish(0.45, 0.5)
    for (let v = -25; v <= 25; v += 10) at.box(b, v, s * 6.3, top, 0.2, 3.5, 0.2, '#e9ebee')
    b.finish(0.35, 0.4)
    const [r1, r2] = [at.at(0, s * 3.6), new THREE.Matrix4().makeRotationY(-at.a)]
    b.add(new THREE.BoxGeometry(long + 3, 0.2, 7.7), '#eef0f2', new THREE.Matrix4().makeTranslation(r1.x, 13.95, r1.z).multiply(r2).multiply(new THREE.Matrix4().makeRotationX(s * 0.26)))
    at.box(b.finish(0.4, 0, 1.4), 0, s * 4.6, 13.4, long - 8, 0.1, 0.24, '#fff3d6')
    const [face, over] = [at.a + s * HALF, at.at(0, s * 6.88)]
    k.sign([local, name], over.x, 10.05, over.z, face, 18, 1.4, '#1b3f73', '#ffffff', b)
    for (const v of [-16, 0, 16]) {
      const p = at.at(v, s * 6)
      k.put('bench', p.x, p.z, face + Math.PI, { y: top, soft: true })
    }
    for (let i = 0; i < 7; i++) {
      const p = at.at(k.between(-24, 24), s * k.between(4.3, 5.6))
      k.stay(p.x, p.z, face + Math.PI, k.pick(['stand', 'text', 'call', 'talk'] as const), undefined, 0, top - 0.1)
    }
  }
  for (let v = -25; v <= 25; v += 12.5) at.box(b.on('plaster'), v, 0, 7.5, 1.3, 1.36, 13, '#c4bdb2')
}

/** Steps down to the street, from the end of the platforms. */
export function steps(k: Site, at: Here, wide = 3) {
  const { b } = k
  for (let i = 0; i < 19; i++) at.box(b.on('plaster'), i * 0.66, 0, 8.9 - i * 0.48, 0.7, 0.5, wide, '#aaa39a')
  for (const s of [-1, 1]) at.add(b.on('paint').finish(0.45, 0.4), new THREE.BoxGeometry(14.8, 0.9, 0.08), '#0f8f8a', 6, (s * wide) / 2, 5.6, 0, 0, -0.628)
  at.box(b.on('plaster'), 0.6, 0, 0, 1, 8.8, 1, '#c4bdb2').block(0.6, 0, 1, 1, 8).block(9.6, 0, 7.4, wide, 3)
}

/** A leg with its feet on the ground, or on the sea bed. */
function leg(k: Site, x: number, z: number, a: number, rail: number, wet = false) {
  const { b } = k
  const [foot, high] = [wet ? -3 : 0, rail - 2.3]
  b.on('plaster').add(cyl(0.95, 1.05, high - foot, 14), '#c9bfb5', place(x, (high + foot) / 2, z))
  new Here(x, z, a).box(b, 0, 0, high - 0.1, 2, 1, 5.6, '#c9bfb5')
  if (wet) b.add(cyl(2, 2.2, 1.6, 14), '#a89e93', place(x, -1.2, z))
  else L.solid({ x, z, w: 2.1, d: 2.1, h: 8 })
}

/** The deck that joins the old lines into a ring. */
export function link(k: Site, from: number, to: number, legs: { every: number; wet?: boolean; clear?: (x: number, z: number) => boolean } | null, tone = '#0f8f8a', path: (s: number) => Pose = deckAt) {
  const { b, t } = k
  const p = Array.from({ length: Math.ceil((to - from) / 7) + 1 }, (_, i) => path(Math.min(to, from + i * 7)))
  for (let i = 0; i + 1 < p.length; i++) {
    const [u, v] = [p[i], p[i + 1]]
    const d = Math.hypot(v.x - u.x, v.z - u.z)
    if (d < 0.05) continue
    const at = new Here((u.x + v.x) / 2, (u.z + v.z) / 2, Math.atan2(v.z - u.z, v.x - u.x))
    const y = (u.y + v.y) / 2
    // on a bend the outside edge has further to go
    const long = d + (Math.abs(Math.sin(u.a - v.a)) > 0.01 ? 0.75 : 0.02)
    at.box(b.on('plaster'), 0, 0, y - 1.45, long, 1, 5.4, '#bdb6ab').box(b, 0, 0, y - 0.5, long, 0.4, 8.8, '#cfc8bd')
    for (const s of [-1, 1]) at.box(b, 0, s * 4.3, y - 0.15, long, 1.25, 0.2, '#d9d2c7')
    b.on('paint').finish(0.45, 0.2)
    for (const s of [-1, 1]) at.box(b, 0, s * 4.42, y + 0.15, long, 0.3, 0.05, tone)
    t.on('paint').finish(0.3, 0.85)
    for (const o of [-2.9, -1.3, 1.3, 2.9]) at.box(t, 0, o, y - 0.1, d + 0.1, 0.14, 0.09, '#8b7a70')
  }
  if (!legs) return
  for (let s = from + legs.every / 2; s < to; s += legs.every) {
    const q = path(s)
    if (!legs.clear || legs.clear(q.x, q.z)) leg(k, q.x, q.z, q.a, q.y, legs.wet && (q.z > 224 || q.x > 420))
  }
}

function metro(k: Site) {
  const { b } = k
  const { z1, halts, piers } = C.METRO
  const x = C.RAIL
  // on from the creek to Bandra
  const [mid, long] = [(z1 + C.NORTH) / 2, C.NORTH - z1]
  b.on('plaster').box(x, 7.6, mid, 6.4, 0.4, long, '#c4bbb1').box(x, 8, mid, 8.8, 0.35, long, '#cfc6bd')
  for (const s of [-1, 1]) b.box(x + s * 4.3, 8, mid, 0.2, 1.25, long, '#ddd4ca')
  for (const z of piers) {
    b.add(cyl(0.95, 1.05, 6.8, 16), '#c9bfb5', place(x, 3.4, z)).box(x, 6.4, z, 5.4, 1.25, 2, '#c9bfb5')
    L.solid({ x, z, w: 2.2, d: 2.2, h: 8 })
  }
  b.on('paint').finish(0.3, 0.85)
  for (const s of [-2.9, -1.3, 1.3, 2.9]) b.box(x + s, 8.35, mid, 0.09, 0.14, long, '#8b7a70')
  b.finish(0.45, 0.7)
  for (const s of [-TRACK, TRACK]) b.box(x + s, 13.6, mid, 0.03, 0.03, long, '#26272c')
  for (let z = C.NORTH - 12; z > halts[2] + 34; z -= 22) b.add(cyl(0.07, 0.09, 6, 6), '#5b5e66', place(x, 11.3, z)).box(x, 14, z, 5.4, 0.08, 0.08, '#5b5e66')
  halt(k, new Here(x, halts[0], N), 'कुलाबा', 'COLABA')
  halt(k, new Here(x, halts[1], N), 'हुतात्मा चौक', 'HUTATMA CHOWK')
  halt(k, new Here(x, halts[2], N), 'कलानगर', 'KALANAGAR')
  const edge = halts[0] + 31.6
  b.on('plaster').box(x + 6.6, 8.9, edge, 5.2, 0.5, 3.2, '#c9c2b6')
  steps(k, new Here(x + 9.4, edge, E))

  /* the rest of the ring */
  const { x: hx, z: hz } = HUB
  halt(k, new Here(hx, hz, E), 'छत्रपती शिवाजी महाराज टर्मिनस', 'CSMT · ALL LINES')
  for (const v of [-24, -8, 8, 24]) leg(k, hx + v, hz, 0, 8.45, true)
  // over the promenade to the street outside the terminus
  b.on('plaster').box(hx, 8.9, hz - 10.4, 6, 0.5, 7.4, '#c9c2b6')
  for (const s of [-1, 1]) b.on('paint').finish(0.45, 0.4).box(hx + s * 2.9, 9.4, hz - 10.4, 0.1, 1, 7.4, '#0f8f8a')
  b.on('plaster').box(hx, -3, hz - 12.6, 4.4, 11.9, 1, '#c4bdb2')
  steps(k, new Here(hx, hz - 14, N), 5)
  k.sign(['मेट्रो  M', 'METRO · CSMT'], hx, 12, hz - 14.2, N, 7, 1.6, '#12897f', '#ffffff', b, 0.16)
  for (const s of [-1, 1]) b.on('paint').finish(0.5, 0.5).box(hx + s * 3.2, 9.4, hz - 14, 0.16, 2.8, 0.16, '#5b5e66')
  const [colaba, bandra, ghod, bay] = LINKS
  link(k, colaba[0], colaba[1], { every: 24, wet: true, clear: (u, z) => Math.abs(u - hx) > 31 && z > 206 && Math.abs(u - 171.4) > 5 })
  link(k, bandra[0], bandra[1], null)
  for (const [u, z, a, y] of [[x, -446.5, N, 8.6], [149, -455, E, 9.1], [177, -455.2, E, 9.7]]) leg(k, u, z, a, y)
  link(k, ghod[0], ghod[1], { every: 26, clear: (u) => u > L.HIGHWAY + 19 && u < L.RING - 21 }, '#c23b2e')
  link(k, bay[0], bay[1], { every: 28, wet: true, clear: (u, z) => Math.abs(u - hx) > 31 && Math.abs(z - L.EASTWAY) > 13 && u < L.RING - 13 })
}

export function fort(k: Site) {
  postOffice(k)
  lines(k)
  docks(k)
  seafront(k)
  metro(k)
}
