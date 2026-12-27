import * as THREE from 'three'
import { place } from '../shared/models'
import * as C from './city'
import { AUNTY, BATTER, COP, DOG, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN } from './crowd'
import * as L from './land'
import { arched, busStop, carPark, chawl, crops, fountain, garden, highrise, hoarding, lean, mosque, palace, playground, pump, school, shed, tank, temple } from './props'
import { kerbside } from './roads'
import { Here, type Site } from './site'

/* The railway from the creek to the hills, and everything on the far side of it: Sewri and its flamingos,
   Dharavi, the painted hill at Asalpha, Kurla, Vikhroli and the lake at Powai. */

const [N, S, E, W] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!
const cyl = (r1: number, r2: number, h: number, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n)

/* ---------- the railway ---------- */

const LINES = C.STATION_YARD.TRACKS
const PAIRS = [[LINES[0], LINES[1]], [LINES[2], LINES[3]]]
const [TOP, FOOT] = [L.PORTAL, L.CREEK.z1]
/** How high a platform is, and half its length. */
const [DECK, HALF_LONG] = [0.85, 50]
/** Suburban stations: where the middle is, and the name on the yellow boards. */
const STOPS: [number, string, string][] = [[-652, 'कुर्ला', 'KURLA'], [-838, 'विक्रोळी', 'VIKHROLI']]
/** Where trains sleep, between BKC and Dharavi. */
const YARD = { z1: -552, z2: -346 }

/** Ballast, sleepers and rails. `x` and `w` are the middle and width of the bed, `lines` where the tracks run. */
export function bed(k: Site, x: number, w: number, z1: number, z2: number, lines: number[]) {
  const { b, t } = k
  for (let z = z1; z < z2; z += 56) {
    const [m, d] = [(z + Math.min(z2, z + 56)) / 2, Math.min(z2, z + 56) - z]
    b.on('plaster').box(x, 0.1, m, w, 0.1, d, '#74695f')
    b.on('paint').finish(0.3, 0.85)
    for (const l of lines) for (const o of [-0.8, 0.8]) b.box(l + o, 0.16, m, 0.09, 0.11, d, '#9b8d84')
  }
  for (const l of lines) for (let z = z1 + 0.7; z < z2; z += 1.4) t.on('paint').finish(0.9).quad([[l - 1.2, 0.215, z - 0.15], [l + 1.2, 0.215, z - 0.15], [l + 1.2, 0.215, z + 0.15], [l - 1.2, 0.215, z + 0.15]], '#a89e91')
}

/** Masts and wires over pairs of tracks. */
export function overhead(k: Site, pairs: number[][], z1: number, z2: number) {
  const { b, t } = k
  const spans: number[] = []
  for (let z = z1 + 14; z < z2; z += 28) spans.push(z)
  spans.forEach((z, i) => {
    b.on('paint').finish(0.45, 0.7)
    for (const [a, c] of pairs) {
      for (const x of [a - 2.45, c + 2.45]) b.box(x, 0, z, 0.2, 5.7, 0.2, '#5b5e66')
      b.box((a + c) / 2, 5.6, z, c - a + 5, 0.12, 0.12, '#5b5e66')
      for (const x of [a, c]) t.on('paint').finish(0.4, 0.5).box(x, 5.28, z, 0.08, 0.4, 0.08, '#8a4a34')
    }
    const next = spans[i + 1] ?? z2 + 14
    for (const x of pairs.flat()) {
      k.stock.wires.push(x, 5.25, z, x, 5.25, next)
      k.wire(x, 5.6, z, x, 5.6, next, 0.28)
    }
  })
}

export function railway(k: Site) {
  const { b, t } = k
  for (let z = TOP; z < FOOT; z += 58) k.floor('sand', { x1: L.RAILS1 + 0.3, x2: L.RAILS2 - 0.3, z1: z, z2: Math.min(FOOT, z + 58) }, '#93806b', 0.12)
  for (const [a, c] of PAIRS) bed(k, (a + c) / 2, c - a + 3.6, TOP, FOOT, [a, c])

  overhead(k, PAIRS, TOP, FOOT)
  // signals, and what the men who walk the line leave beside it
  for (const [x, z, red] of [[369.4, -372, 0], [381.4, -470, 1], [393.4, -580, 0], [405.4, -728, 1], [369.4, -756, 1], [393.4, -920, 0]]) {
    b.on('paint').finish(0.5, 0.5).box(x, 0, z, 0.14, 4, 0.14, '#5b5e66').box(x, 4, z, 0.4, 1.3, 0.3, '#17181c')
    b.finish(0.4, 0, 6).box(x, red ? 4.85 : 4.25, z + 0.17, 0.2, 0.2, 0.04, red ? '#ff2a1c' : '#3dff7a')
  }

  // over the creek on steel girders
  b.on('plaster').box(387.5, -1.4, (FOOT + C.NORTH) / 2, 40, 1.4, C.NORTH - FOOT + 1.6, '#8f867c')
  b.on('paint').finish(0.6, 0.4)
  for (const x of [368.4, 383, 392.2, 406.8]) {
    b.box(x, 0, -256, 0.4, 0.4, 13, '#7c3a2c').box(x, 2.6, -256, 0.4, 0.4, 9, '#7c3a2c')
    for (const z of [-261, -258.5, -256, -253.5, -251]) b.box(x, 0.3, z, 0.24, Math.abs(z + 256) > 4 ? 1.4 : 2.4, 0.24, '#7c3a2c')
  }

  // walls on both sides, whitewashed and written on, but never under a flyover or across the gates
  const open = [[L.LEVEL.z1, L.LEVEL.z2], ...L.FLYOVERS.map((f) => [f.z - f.half - 0.8, f.z + f.half + 0.8])].sort((p, q) => p[0] - q[0])
  const ends = [TOP + 4, ...open.flat(), FOOT]
  for (let i = 0; i < ends.length; i += 2) {
    const n = Math.ceil((ends[i + 1] - ends[i]) / 46)
    for (let j = 0; j < n; j++) {
      const [z, to] = [j, j + 1].map((u) => ends[i] + ((ends[i + 1] - ends[i]) * u) / n)
      k.wall([{ x: L.RAILS1, z }, { x: L.RAILS1, z: to }], 2.2, '#cbbca6', 'words')
      k.wall([{ x: L.RAILS2, z: to }, { x: L.RAILS2, z }], 2.2, '#cbbca6', 'words')
    }
  }
  gates(k)

  for (const [z, local, name] of STOPS) platforms(k, z, local, name)
  yard(k)

  // whatever strip is left over gets planted with something to sell
  for (const [x1, x2, z1, z2] of [[359.4, 368.4, -775, -718], [407, 416.4, -775, -718], [359.4, 368.4, -590, -574], [407, 416.4, -590, -574], [383.4, 392, -770, -722], [359.4, 368.4, -907, -893], [407, 416.4, -907, -893], [359.4, 368.4, -318, -266], [407, 416.4, -318, -266], [383.4, 392, -316, -270]].flatMap(([x1, x2, z1, z2]) => (z1 < L.LEVEL.z1 && z2 > L.LEVEL.z2 ? [[x1, x2, z1, L.LEVEL.z1 - 1.5], [x1, x2, L.LEVEL.z2 + 1.5, z2]] : [[x1, x2, z1, z2]]))) {
    crops(k, { x1, x2, z1, z2 }, z2 - z1 < 20)
    for (let i = 0; i < 2; i++) if (z2 - z1 > 30) k.stay(k.between(x1 + 1, x2 - 1), k.between(z1 + 3, z2 - 3), k.r() * 6, 'crouch', k.pick([UNCLE, AUNTY, MAN]))
  }
  for (let z = TOP + 12; z < FOOT - 4; z += 7) {
    if (STOPS.some(([m]) => Math.abs(m - z) < HALF_LONG + 4) || (z > L.LEVEL.z1 - 6 && z < L.LEVEL.z2 + 2)) continue
    for (const x of [L.RAILS1 + 1.6, L.RAILS2 - 1.6]) if (k.r() < 0.8) k.put(k.pick(['tree', 'bush', 'bush', 'palm', 'mast'] as const), x, z + k.r() * 4, undefined, { soft: true, s: k.between(0.8, 1.2) })
  }
  tunnel(k)
}

const steel = '#3d5a6c'
/** A level crossing with its gates up. */
function gates(k: Site) {
  const { b, t } = k
  const { z1, z2 } = L.LEVEL
  k.floor('asphalt', { x1: L.RAILS1 - 3, x2: L.RAILS2 + 3, z1, z2 }, '#ffffff', 0.235)
  for (const [x, a] of [[L.RAILS1 - 0.4, W], [L.RAILS2 + 0.4, E]] as const)
    for (const [z, s] of [[z1 + 0.5, 1], [z2 - 0.5, -1]]) {
      b.on('paint').finish(0.5, 0.3).box(x, 0, z, 0.5, 1.3, 0.5, '#5b5e66')
      for (let i = 0; i < 6; i++) t.on('paint').finish(0.5).add(new THREE.BoxGeometry(0.14, 1.2, 0.14), i % 2 ? '#d8321f' : '#f4f1ea', place(x, 1.9 + i * 1.18, z + s * i * 0.12, s * 0.1))
      L.post(x, z, 0.35)
      if (s > 0) k.sign(['रेल्वे फाटक', 'LOOK BOTH WAYS'], x + Math.cos(a) * 0.3, 2.9, z - 1.6, a, 2.8, 1, '#f1b21c', '#17181c', b, 0.12)
    }
}

/** One platform, a hundred metres of it, with its roof, its yellow boards and everybody waiting. `edges` are the sides trains stop at. */
export function deck(k: Site, x1: number, x2: number, edges: number[], z: number, local: string, name: string) {
  const { b, t } = k
  const [x, w] = [(x1 + x2) / 2, x2 - x1]
  for (const o of [-0.5, 0.5]) {
    b.on('plaster').box(x, 0.1, z + o * HALF_LONG, w, DECK - 0.12, HALF_LONG, '#a79c90')
    b.on('paving').quad([[x1, DECK, z + (o - 0.5) * HALF_LONG], [x2, DECK, z + (o - 0.5) * HALF_LONG], [x2, DECK, z + (o + 0.5) * HALF_LONG], [x1, DECK, z + (o + 0.5) * HALF_LONG]], '#cfc3b4')
    for (const e of edges) {
      const s = e < x ? 1 : -1
      b.on('paint').finish(0.7).box(e + s * 0.6, DECK, z + o * HALF_LONG, 0.24, 0.015, HALF_LONG, '#f4c21b').box(e + s * 0.12, DECK - 0.06, z + o * HALF_LONG, 0.24, 0.08, HALF_LONG, '#efe9dc')
    }
  }
  // a roof like an open book
  for (let v = -34; v <= 34; v += 8.5) {
    b.on('paint').finish(0.5, 0.6).box(x, DECK, z + v, 0.24, 3.9, 0.24, steel).box(x, DECK + 3.55, z + v, Math.min(w, 9), 0.16, 0.14, steel)
    b.finish(0.3, 0, 2.6).box(x, DECK + 3.42, z + v + 4, 0.14, 0.07, 1.5, '#fff2d0')
  }
  const r = Math.min(w, 9.6) / 2
  for (const s of [-1, 1]) for (const o of [-1, 1]) b.on('paint').finish(0.45, 0.5).add(new THREE.BoxGeometry(r + 0.2, 0.08, 36), s < 0 ? '#7d8a86' : '#8e9b95', place(x + (s * r) / 2, DECK + 4.1, z + o * 18, 0, 0, s * 0.13))
  // the yellow boards that everybody in the city can read from a moving train
  for (const o of [-1, 1]) {
    for (const l of [-1.7, 1.7]) t.on('paint').finish(0.5, 0.5).box(x + l, DECK, z + o * 45, 0.12, 3, 0.12, '#4a4d54')
    k.sign([local, name], x, DECK + 2.4, z + o * 45 + 0.08, S, 4.2, 1.7, '#f4c21b', '#17140f', b, 0.1)
    k.sign([local, name], x, DECK + 2.4, z + o * 45 - 0.14, N, 4.2, 1.7, '#f4c21b', '#17140f', b)
    for (const a of [E, W]) k.sign([local, name], x + Math.cos(a) * 0.2, DECK + 2.6, z + o * 21, a, 3.4, 1.1, '#f4c21b', '#17140f', t, a ? 0 : 0.06)
  }
  for (let v = -42; v < 44; v += 12) k.put('bench', x + (w > 10 ? 1.4 : 0), z + v, k.pick([E, W]), { y: DECK, soft: true })
  for (const v of [-24, 9, 30]) {
    // tea, and vada pav, and yesterday's paper
    t.on('paint').finish(0.7).box(x, DECK, z + v, 1.3, 1.05, 2.4, k.pick(['#2f6f8f', '#8f3a2f', '#3f7a5a'])).box(x, DECK + 1.05, z + v, 1.5, 0.07, 2.6, '#c9ccd0').box(x, DECK + 2.4, z + v, 1.8, 0.1, 2.9, '#c0392b').finish(0.4, 0, 1.6).box(x + 0.92, DECK + 2.1, z + v, 0.03, 0.3, 2.4, '#ffd45e')
    for (const s of [-1, 1]) for (const o of [-1.1, 1.1]) t.finish(0.6).box(x + s * 0.65, DECK + 1.1, z + v + o, 0.07, 1.35, 0.07, '#44474d')
  }
  for (let i = 0; i < (w > 10 ? 22 : 13); i++) {
    const e = k.pick(edges)
    const s = e < x ? 1 : -1
    k.stay(e + s * (0.9 + k.r() ** 1.4 * (w > 10 ? 4.4 : 5.4)), z + k.between(-46, 46), (s > 0 ? W : E) + k.between(-0.5, 0.5), k.pick(['stand', 'stand', 'text', 'call', 'talk', 'listen'] as const), undefined, 0, DECK - 0.1)
  }
}

/** A footbridge from `x1` to `x2`, with steps down at each of `stairs`. */
export function footbridge(k: Site, x1: number, x2: number, z: number, stairs: number[], local: string, name: string) {
  const { b, t } = k
  const y = 6.3
  b.on('plaster').box((x1 + x2) / 2, y, z, x2 - x1, 0.34, 4, '#b9b2a8')
  b.on('paint').finish(0.45, 0.4).box((x1 + x2) / 2, y + 3.1, z, x2 - x1 + 1, 0.14, 5, '#7d8a86')
  for (const s of [-1, 1]) {
    b.box((x1 + x2) / 2, y + 0.34, z + s * 1.95, x2 - x1, 1.15, 0.08, '#2f6f8f')
    for (let x = x1; x <= x2; x += 6) t.on('paint').finish(0.5, 0.5).box(x, y + 1.4, z + s * 1.95, 0.12, 1.75, 0.12, steel)
    k.sign([local, name], (x1 + x2) / 2, y + 0.92, z + s * 2.02, s > 0 ? S : N, 7, 0.9, '#f4c21b', '#17140f', b)
  }
  for (const x of stairs) {
    for (let i = 0; i < 15; i++) t.on('plaster').box(x, y - (i + 1) * 0.36, z + 2.3 + i * 0.5, 2.6, 0.16, 0.52, '#9a948b')
    for (const o of [-1.35, 1.35]) t.on('paint').finish(0.5, 0.5).add(new THREE.BoxGeometry(0.07, 0.08, 9.4), steel, place(x + o, y - 1.7, z + 6, 0.622)).add(new THREE.BoxGeometry(0.1, 0.34, 9.4), steel, place(x + o, y - 2.9, z + 6, 0.622))
    for (const o of [-1.2, 1.2]) b.on('paint').finish(0.5, 0.5).box(x + o, 0.2, z, 0.26, y, 0.26, steel)
  }
  for (let i = 0; i < 9; i++) k.stay(k.between(x1 + 1, x2 - 1), z + k.between(-1.2, 1.2), k.r() * 6, k.pick(['stand', 'text', 'call'] as const), undefined, 0, y + 0.24)
}

/** Three platforms, a footbridge over the lot, and a thousand people who have all done this before. */
function platforms(k: Site, z: number, local: string, name: string) {
  const side = 1.82
  deck(k, 362.2, LINES[0] - side, [LINES[0] - side], z, local, name)
  deck(k, LINES[1] + side, LINES[2] - side, [LINES[1] + side, LINES[2] - side], z, local, name)
  deck(k, LINES[3] + side, 412.8, [LINES[3] + side], z, local, name)
  footbridge(k, 360.4, 414.6, z - 13, [365, 387.5, 410], local, name)
}

/** Trains having the night off, a goods train that has been waiting since Tuesday, and the shed that washes them. */
function yard(k: Site) {
  const { b, t } = k
  const { z1, z2 } = YARD
  bed(k, 363.6, 3.4, z1, z2, [363.6])
  bed(k, 387.5, 7.6, z1, z2, [385.2, 389.8])
  bed(k, 411.4, 3.4, z1, z2, [411.4])
  const rake = (x: number, from: number, n: number) => {
    for (let i = 0; i < n; i++) k.put(i === 0 || i === n - 1 ? 'motor' : 'coach', x, from + i * 13.9, i === 0 ? Math.PI : 0, { y: 0.14, soft: true })
  }
  rake(363.6, -530, 12)
  rake(411.4, -536, 8)
  rake(385.2, -470, 8)
  // containers, tankers and coal
  for (let i = 0; i < 13; i++) {
    const z = -542 + i * 14.6
    b.on('paint').finish(0.7, 0.3).box(389.8, 1.02, z, 2.5, 0.28, 13.6, '#5a4a40')
    for (const o of [-4.6, 4.6]) {
      b.box(389.8, 0.45, z + o, 2, 0.4, 2.6, '#26262b')
      for (const w of [-0.9, 0.9]) t.on('paint').finish(0.4, 0.7).add(cyl(0.44, 0.44, 1.9, 10).rotateZ(Math.PI / 2), '#3a3a40', place(389.8, 0.7, z + o + w))
    }
    if (i === 12) {
      b.finish(0.45, 0.2).box(389.8, 1.3, z, 2.9, 2.5, 13.2, '#1f5f52').box(389.8, 1.9, z, 2.94, 0.5, 13.24, '#e8d9a8').box(389.8, 3.8, z, 2.2, 0.4, 10, '#8d9096')
      b.finish(0.1, 0.4).box(389.8, 2.6, z + 6.62, 2.3, 0.8, 0.05, '#12181f').box(389.8, 2.6, z - 6.62, 2.3, 0.8, 0.05, '#12181f')
    } else if (i % 5 === 3) b.finish(0.4, 0.5).add(cyl(1.35, 1.35, 12, 14).rotateX(Math.PI / 2), i % 2 ? '#d8d6cf' : '#2c2d31', place(389.8, 2.66, z))
    else if (i % 5 === 1) {
      for (const s of [-1, 1]) b.finish(0.8, 0.2).box(389.8 + s * 1.25, 1.3, z, 0.1, 1.5, 13, '#7a4632')
      b.box(389.8, 1.3, z - 6.5, 2.5, 1.5, 0.1, '#7a4632').box(389.8, 1.3, z + 6.5, 2.5, 1.5, 0.1, '#7a4632')
      for (const o of [-4, 0, 4]) b.finish(0.95).add(new THREE.ConeGeometry(2.1, 1.3, 7), '#1c1c1f', place(389.8, 2.5, z + o, 0, i, 0, 0.62, 1, 1))
    } else for (const o of [-3.15, 3.15]) k.put('crate', 389.8, z + o, S, { y: 1.3, soft: true, tone: k.pick(['#b5482f', '#2f6b8f', '#4f7a4a', '#c98a2b', '#d8d6cf', '#6a3f7a']) })
  }
  // the washing plant that a rake goes through on its way out
  b.on('paint').finish(0.5, 0.4).box(411.4, 5.4, -398, 6.4, 0.3, 30, '#8d9aa3')
  for (const s of [-1, 1]) for (let z = -412; z <= -384; z += 7) b.box(411.4 + s * 2.9, 0, z, 0.24, 5.4, 0.24, '#5b7080')
  for (const s of [-1, 1]) for (const z of [-406, -400, -394]) t.on('paint').finish(0.9).add(cyl(0.6, 0.6, 3.6, 10), s > 0 ? '#2b6c9e' : '#e0932f', place(411.4 + s * 2.1, 2.4, z))
  k.sign(['EMU WASHING PLANT · कुर्ला कारशेड'], 411.4, 5.1, -382.9, S, 6, 0.7, '#1d5fa8', '#ffffff', b, 0.08)
  for (const [x, z] of [[367.4, -500], [381.6, -430], [393.6, -380], [407.4, -470], [367.4, -384]]) k.stay(x, z, k.r() * 6, k.pick(['stand', 'direct', 'call'] as const), k.pick([MAN, LAD]))
}

/** Stone, two arches, and the dark. */
function tunnel(k: Site) {
  const { b } = k
  const z = TOP + 5.6
  const high = (x: number) => Math.max(10.6, L.hill(x, TOP) + 0.8)
  for (let x = 352; x < 424; x += 4) {
    const [u, v] = [high(x), high(x + 4)]
    b.on('plaster').quad([[x, 0, z], [x + 4, 0, z], [x + 4, v, z], [x, u, z]], '#8d7f70').quad([[x, u, z], [x + 4, v, z], [x + 4, v, TOP - 3], [x, u, TOP - 3]], '#6f665a')
    b.box(x + 2, (u + v) / 2 - 0.25, z + 0.1, 4.1, 0.5, 0.9, '#b5a690')
  }
  const at = new Here(0, z, S)
  for (const [a, c] of PAIRS) {
    const l = -(a + c) / 2
    arched(at, b.on('plaster'), 0.07, l, 0, 14, 9.7, '#b5a690')
    arched(at, b.on('paint').finish(1), 0.16, l, 0, 12, 8.6, '#08080a')
    b.on('plaster').box((a + c) / 2, 8.5, z + 0.3, 1.2, 1.7, 0.7, '#cbbda6')
  }
  k.sign(['डोंगर बोगदा', 'HILL TUNNEL · 1916'], 387.5, 9.4, z + 0.2, S, 8, 1.5, '#4a4038', '#f1e6d0', b, 0.1)
}

/* ---------- Sewri ---------- */

/** A little fort the British built to watch for ships, and the birds everybody watches from it now. */
function sewri(k: Site) {
  const { b, t } = k
  const q = block('sewri')
  k.floor('grass', L.outline(q, -1.2, 5), '#b9c07e', 0.13)
  const [x, z, w, d] = [450, -298, 40, 27]
  const [stone, light] = ['#93836d', '#b3a48c']
  // walls that lean in, with a walk along the top
  const ring = (o: number): C.P[] => [{ x: x - w / 2 - o, z: z + d / 2 + o }, { x: x + w / 2 + o, z: z + d / 2 + o }, { x: x + w / 2 + o, z: z - d / 2 - o }, { x: x - w / 2 - o, z: z - d / 2 - o }]
  const [low, up] = [ring(1.3), ring(0)]
  low.forEach((a, i) => {
    const [c, e, f] = [low[(i + 1) % 4], up[(i + 1) % 4], up[i]]
    b.on('plaster').quad([[a.x, 0, a.z], [c.x, 0, c.z], [e.x, 6.4, e.z], [f.x, 6.4, f.z]], stone)
    const long = Math.hypot(e.x - f.x, e.z - f.z)
    for (let v = 1; v < long; v += 2) b.box(f.x + ((e.x - f.x) * v) / long, 6.4, f.z + ((e.z - f.z) * v) / long, i % 2 ? 0.6 : 1.2, 1, i % 2 ? 1.2 : 0.6, light)
  })
  b.floor(up, 5.4, '#a8a07a')
  k.floor('grass', shrinkTo(up, 3), '#a9b56c', 5.46)
  for (const [i, p] of up.entries()) {
    b.on('plaster').add(cyl(4, 5, 7.6, 16), stone, place(p.x, 3.8, p.z)).add(cyl(4.3, 4.3, 0.5, 16), light, place(p.x, 7.4, p.z))
    for (let v = 0; v < 10; v++) b.box(p.x + Math.cos(v * 0.628) * 3.9, 7.6, p.z + Math.sin(v * 0.628) * 3.9, 0.7, 0.9, 1.3, light, v * 0.628)
    // a cannon on each corner
    const at = new Here(p.x, p.z, [2.4, 0.7, -0.7, -2.4][i], 7.6)
    at.add(b.on('paint').finish(0.5, 0.6), cyl(0.2, 0.3, 2.6, 9), '#26272c', 1.6, 0, 0.8, 0, 0, -HALF - 0.05).box(b.finish(0.8), 0.9, 0, 0, 1.2, 0.6, 0.7, '#5a4030')
  }
  L.solid({ x, z, w: w + 6, d: d + 6, h: 7 })
  const door = new Here(x - w / 2 - 1.4, z, W)
  arched(door, b.on('plaster'), 0.1, 0, 0, 5, 5.6, light, true)
  arched(door, b.on('paint').finish(0.9), 0.18, 0, 0, 3.6, 4.6, '#2a1c14', true)
  k.sign(['शिवडी किल्ला', 'SEWRI FORT · 1680'], x - w / 2 - 3.6, 2.2, z + 6, W, 4.4, 1.2, '#5a3a25', '#ffe9c0', b, 0.12)
  // the watch-room, and the flag
  b.on('plaster').box(x + 7, 5.4, z, 9, 4.4, 8, light).add(new THREE.SphereGeometry(3.4, 14, 7, 0, 6.3, 0, 1.6), '#cfc2a8', place(x + 7, 9.7, z))
  b.on('paint').finish(0.7).box(x - 6, 5.4, z, 0.14, 11, 0.14, '#7a6a4a').add(new THREE.ConeGeometry(1.1, 3.2, 3), '#f07818', place(x - 4.6, 15.2, z, 0, 0, -HALF, 1, 1, 0.08))
  for (const [u, v] of [[-14, -7], [-11, 8], [14, 7], [0, -8]]) k.put(k.pick(['rain', 'tree'] as const), x + u, z + v, undefined, { y: 5.4, s: 0.8, soft: true })
  for (let i = 0; i < 7; i++) k.stay(x + k.between(-14, 2), z + k.between(-8, 8), k.r() * 6, k.pick(['photo', 'stand', 'pose', 'text'] as const), undefined, 0, 5.4)

  // the birdwatchers' jetty over the mud
  const jetty = new Here(498, -306, E)
  for (let f = -6; f < 26; f += 2) jetty.box(b.on('paint').finish(0.85), f, 0, 0.35, 1.9, 0.14, 4, f % 4 ? '#8a6a4a' : '#7d5f42')
  for (let f = -5; f < 27; f += 5) for (const l of [-1.8, 1.8]) jetty.box(t.on('paint').finish(0.85), f, l, -2.4, 0.18, 4, 0.18, '#5f4630')
  for (const l of [-1.9, 1.9]) jetty.box(b, 10, l, 1.4, 32, 0.09, 0.09, '#6a4e36')
  for (let i = 0; i < 9; i++) k.stay(jetty.at(k.between(6, 25), 0).x, -306 + k.pick([-1.3, 1.3]), k.pick([N, S]) + k.between(-0.4, 0.4), k.pick(['photo', 'photo', 'stand', 'call'] as const), undefined, 0, 0.4)
  k.sign(['शिवडी फ्लेमिंगो', 'FLAMINGO POINT'], jetty.at(-6.4, 0).x, 3, -306, W, 4.4, 1.2, '#c2477a', '#ffffff', b, 0.12)
  for (const l of [-1.9, 1.9]) jetty.box(b.on('paint').finish(0.6), -6.4, l, 0, 0.16, 3.7, 0.16, '#6a4e36')
  // mud at low tide
  for (let i = 0; i < 12; i++) b.on('sand').floor(k.oval(512 + (i % 6) * 17 + k.r() * 6, -312 + Math.floor(i / 6) * 30 + k.r() * 8, 11 + k.r() * 6, 8 + k.r() * 5, 14), -1.5, '#6d5a48')
  flock(k, 70, 512, 606, -318, -270)
  for (let i = 0; i < 26; i++) k.put('mangrove', L.east(-262 - i * 2.2) + 2 + k.r() * 6, -262 - i * 2.2, undefined, { y: -1.6, s: k.between(0.8, 1.2), soft: true })
  for (let i = 0; i < 9; i++) k.put(k.pick(['palm', 'tree', 'rain'] as const), k.between(422, 428), -314 + i * 5.6, undefined, { s: 0.9 })
  k.put('boat', 520, -279, 0.4, { y: -1.55, tone: '#2b6c9e', soft: true })
}
/** An outline pulled in by `by` on every side, for a plain rectangle that starts at its south-west corner. */
const shrinkTo = ([a, b, c, d]: C.P[], by: number): C.P[] => [{ x: a.x + by, z: a.z - by }, { x: b.x - by, z: b.z - by }, { x: c.x - by, z: c.z + by }, { x: d.x + by, z: d.z + by }]
const HALF = Math.PI / 2

/** Flamingos, in the company they like to keep: close. */
export function flock(k: Site, n: number, x1: number, x2: number, z1: number, z2: number, y = -1.62) {
  for (let i = 0; i < n; ) {
    const [x, z, a] = [k.between(x1, x2), k.between(z1, z2), k.r() * 6.3]
    const many = Math.min(n - i, 3 + Math.floor(k.r() * 9))
    for (let j = 0; j < many; j++, i++) k.put('flamingo', x + k.between(-3.4, 3.4), z + k.between(-2.6, 2.6), a + k.between(-0.6, 0.6), { y: y + k.r() * 0.1, s: k.between(0.95, 1.25), tone: k.pick(['#f08aa0', '#f7b3c0', '#ee7d95', '#fbd0d6']), soft: true })
  }
}

/* ---------- Dharavi ---------- */

const PAINTED = ['#7fc4d8', '#f2b8c6', '#a8d8b0', '#f4d58a', '#c9b3e0', '#e8a07a', '#8fb8e0', '#d8d2c4', '#b8cfc0', '#e6c9a8']
const huts = ['hutA', 'hutB', 'hutC'] as const

/** Shops shoulder to shoulder from one end of a street to the other. */
function terrace(k: Site, x: number, z1: number, z2: number, low: number, high: number) {
  const n = Math.max(1, Math.round((z2 - z1) / 10.5))
  const wide = (z2 - z1) / n
  for (let i = 0; i < n; i++) k.house(x, z1 + (i + 0.5) * wide, 8.6, wide - 0.35, k.between(low, high), k.pick(['block', 'block', 'deco']), true)
}

/** Homes back to back, with lanes between them just wide enough for a handcart. */
function lanes(k: Site, x1: number, x2: number, z1: number, z2: number, tones: string[]) {
  const pitch = 11.1
  const n = Math.floor((x2 - x1) / pitch)
  const edge = x1 + (x2 - x1 - n * pitch) / 2
  for (let i = 0; i < n; i++) {
    const x = edge + i * pitch + 2.2
    for (const [u, a] of [[x, E], [x + 6.7, W]])
      for (let z = z1 + 2.1; z < z2 - 1.9; z += 4.26) k.put(k.pick(huts), u, z, a + k.between(-0.03, 0.03), { tone: k.pick(tones), s: k.between(0.95, 1.02), tall: k.between(0.92, 1.2) })
    const mid = x + 3.35
    for (let z = z1 + 4; z < z2 - 3; z += 9) {
      if (k.r() < 0.7) k.stay(mid + k.between(-0.5, 0.5), z + k.r() * 4, k.pick([E, W]) + k.between(-0.5, 0.5), k.pick(['stand', 'talk', 'text', 'crouch', 'call', 'listen'] as const), k.pick([AUNTY, WOMAN, LAD, UNCLE, MAN, GIRL]))
      // cables across, and somebody's washing on them
      k.wire(x + 2.2, 4.6, z, x + 4.5, 4.9, z + k.between(-1.5, 1.5), 0.2)
      if (k.r() < 0.6) for (let j = 0; j < 4; j++) k.s.on('paint').finish(0.85).box(x + 2.5 + j * 0.55, 3.5 + k.r() * 0.2, z, 0.42, 0.9, 0.03, k.pick(['#c43b2f', '#e8e3d6', '#2f7a68', '#e0932f', '#2c5c8f', '#8a3a72']))
    }
  }
}

export function dharavi(k: Site) {
  dharaviWest(k)
  towersAndDepot(k)
  asalpha(k)
}

function dharaviWest(k: Site) {
  const { b, t, s } = k
  const p = L.plot('dharavi-west', 3.6)
  k.floor('paving', p, '#a8998a', 0.12)
  // one long street of shops, with openings into the lanes
  const gaps = [-528, -494, -455, -412, -385, -358]
  const ends = [p.z1, ...gaps.flatMap((g) => [g - 1.8, g + 1.8]), p.z2]
  for (let i = 0; i < ends.length; i += 2) terrace(k, 465.4, ends[i], ends[i + 1], 7, 12.6)
  for (const g of gaps) k.ways.push({ x: 472, z: g, r: 2.4 })
  k.sign(['धारावी', 'DHARAVI · MADE HERE'], 470.1, 6.2, -412, E, 6.6, 1.9, '#c2452f', '#fff1cc', b, 0.2)

  lanes(k, 421.4, 457.6, -552, -506, PAINTED)
  lanes(k, 421.4, 457.6, -476, -430, PAINTED)
  lanes(k, 421.4, 457.6, -376, -343, PAINTED)

  /* everything the city throws away, sorted by colour */
  k.floor('sand', { x1: 421, x2: 459, z1: -504, z2: -478 }, '#8a7a68', 0.135)
  const heap = ['#2b6c9e', '#d8432f', '#e8c23a', '#3f9a58', '#e9e4da', '#c2477a', '#e0862f', '#7fc4d8']
  for (let i = 0; i < 8; i++) {
    const [x, y] = [425.5 + (i % 4) * 9.6, -497 + Math.floor(i / 4) * 12]
    for (let j = 0; j < 13; j++) {
      const [a, r] = [j * 2.4, 0.3 + (j % 5) * 0.42]
      b.on('paint').finish(0.75).add(new THREE.DodecahedronGeometry(k.between(0.7, 1.1), 0), heap[i], place(x + Math.cos(a) * r, 0.5 + (2.2 - r) * 0.55 * (j % 3) * 0.7, y + Math.sin(a) * r, k.r() * 3, k.r() * 3, 0, 1, 0.8, 1))
    }
    L.solid({ x, z: y, w: 3.6, d: 3.6, h: 2 })
    k.stay(x + 2.8, y + k.between(-1, 1), W, 'crouch', k.pick([AUNTY, MAN, UNCLE]))
    if (i % 2) lean(k, new Here(x + 1, y, E), 6, 5.4, 3, k.pick(['#2f6fb0', '#2b7fa8', '#c98a1f']))
  }
  for (const [x, y] of [[456, -500], [456, -497.6], [456, -484], [422.8, -484.6]]) k.put('drums', x, y, k.r() * 6, { tone: k.pick(['#2766a8', '#2766a8', '#3f7a5a', '#c98a2b']) })
  k.sign(['प्लास्टिक पुनर्वापर', 'RECYCLING · 13 COMPOUND'], 459.8, 3.6, -494, E, 5.4, 1.2, '#2c7a4b', '#ffffff', b, 0.1)

  /* Kumbharwada: potters have been here since the 1930s */
  k.floor('sand', { x1: 421, x2: 459, z1: -428, z2: -378 }, '#b98a66', 0.135)
  k.sign(['कुंभारवाडा', 'THE POTTERS OF KUMBHARWADA'], 458.6, 4.6, -412, E, 6, 1.5, '#8f4a2c', '#ffe9c0', b, 0.14)
  for (const o of [-3.4, 3.4]) b.on('paint').finish(0.8).box(458.5, 0, -412 + o, 0.22, 5.6, 0.22, '#6a4a30')
  for (let i = 0; i < 40; i++) {
    const [x, y] = [424 + (i % 8) * 4.4, -424.5 + Math.floor(i / 8) * 10.4]
    if ((i % 8) < 6 || Math.abs(y + 412) > 3) k.put('pots', x + k.between(-0.4, 0.4), y + k.between(-1, 1), k.pick([0, HALF]), { y: 0.14, s: k.between(0.95, 1.2), soft: true })
  }
  for (const [x, y] of [[431, -419], [446, -419], [431, -398.6], [446, -398.6]]) {
    // a kiln, still warm
    b.on('plaster').add(cyl(2.3, 2.7, 1.9, 12), '#9a5a3c', place(x, 0.95, y)).add(cyl(2, 2, 0.1, 12), '#2a1a14', place(x, 1.93, y))
    b.on('paint').finish(0.6, 0, 1.6)
    for (let j = 0; j < 6; j++) b.add(new THREE.DodecahedronGeometry(0.3, 0), j % 2 ? '#ff7a2a' : '#c23a12', place(x + Math.cos(j) * 0.9, 1.95, y + Math.sin(j) * 0.9))
    L.solid({ x, z: y, w: 4.6, d: 4.6, h: 2 })
    k.stay(x + 3.6, y - 1.6, W, 'stand', k.pick([UNCLE, MAN]))
  }
  for (const [x, y] of [[424.6, -408.8], [438.6, -409.4], [438.6, -388], [452.6, -391]]) {
    // the wheel, and the man who has turned it since he was nine
    s.on('paint').finish(0.8).add(cyl(0.7, 0.75, 0.16, 16), '#7a5a40', place(x, 0.34, y)).add(new THREE.LatheGeometry([[0.05, 0], [0.24, 0.06], [0.3, 0.24], [0.2, 0.42], [0.24, 0.5]].map(([u, v]) => new THREE.Vector2(u, v)), 14), '#a85a3a', place(x, 0.42, y))
    k.stay(x + 1.05, y, W, 'sit', k.pick([UNCLE, MAN]), 0.3)
    k.stay(x - 1.5, y + 0.8, E, k.pick(['stand', 'photo'] as const))
    lean(k, new Here(x, y, E), 5, 4.4, 2.8, k.pick(['#2f6fb0', '#c98a1f', '#3f8f5a']))
  }
  tank(k, 452, -427.2, 12)
  k.put('tree', 423.4, -379.6)
  k.stay(447, -504.8, S, 'stand', DOG)
  t.on('plaster')
  kerbside(k, block('dharavi-west'), { trees: ['tree', 'rain'], each: 13, carts: 11, park: ['auto', 'scooter', 'truck', 'bike'], wires: true })
}

/** What the lanes are slowly being swapped for, a school, and where the red buses sleep. */
function towersAndDepot(k: Site) {
  const { b } = k
  const p = L.plot('dharavi-east', 3.6)
  k.floor('paving', { ...p, z1: -556 }, '#b9ae9f', 0.12)
  ;[-362, -391, -420].forEach((z, i) => {
    highrise(k, 504, z, 17, 18, [70, 61, 77][i], i + 1)
    k.sign([['साईकृपा', 'शिवनेरी', 'आदर्श'][i] + ' सोसायटी', `SRA TOWER ${i + 1}`], 494.6, 2.8, z, W, 5, 1.1, '#7a2f1c', '#ffe9c0', b)
  })
  // the sea side: a playground, and boats belonging to people who were here first
  playground(k, new Here(521.6, -372))
  garden(k, { x1: 516.6, x2: 526, z1: -430, z2: -386 }, { trees: 5, middle: 'none' })
  for (let i = 0; i < 6; i++) k.put(k.pick(['scooter', 'bike'] as const), 492.4, -376 + i * 1, 0.3)
  k.mill({ x1: 490.6, x2: 493.6, z1: -412, z2: -399 }, 5)

  school(k, new Here(521, -457, W), 36, ['मनपा शाळा क्र. ४', 'MUNICIPAL SCHOOL NO. 4'], '#e9c98a', '#2f6b8f')
  k.floor('sand', { x1: 491.6, x2: 516, z1: -474, z2: -440 }, '#c9a878', 0.14)
  k.compound({ x1: 490.6, x2: 526.6, z1: -476.6, z2: -438 }, [['w', 0.5, 6, ['शाळा']]], '#e6cf9a', 'warli', 1.7)
  for (let i = 0; i < 14; i++) k.stay(k.between(494, 510), k.between(-472, -442), k.r() * 6, k.pick(['jump', 'stand', 'jump', 'talk', 'hail'] as const), k.pick([STUDENT, LAD, GIRL]))
  k.stay(497, -466, S, 'bat', BATTER)
  k.stay(497, -452, N, 'bowl', LAD)

  const yard = { x1: 491, x2: 527, z1: -552, z2: -480 }
  k.compound(yard, [['w', 0.24, 9, ['बेस्ट', 'DHARAVI DEPOT']], ['w', 0.86, 9]], '#c9483a', 'words', 2)
  k.floor('asphalt', { x1: 491.6, x2: 526.4, z1: -551.4, z2: -480.6 }, '#ffffff', 0.125)
  carPark(k, { x1: 505, x2: 526, z1: -546, z2: -500 }, E, 0.9, ['bus'])
  shed(k, new Here(515, -489.6, W), 18, 15, 7, '#e8cfa8', ['कार्यशाळा', 'WORKSHOP'])
  k.put('bus', 498.6, -512, S)
  for (const [x, z] of [[500.6, -500], [501.8, -498.8], [499, -521]]) k.stay(x, z, k.r() * 6, k.pick(['talk', 'stand', 'sip'] as const), k.pick([MAN, UNCLE]))
  k.stay(494, -535.6, W, 'direct', COP)
  busStop(k, new Here(489.2, -494, W), 'DHARAVI DEPOT · 1, 3, 462')
  shoreline(k, -345, -556)
}

/** Boats pulled up, nets out to dry and mangroves past them, wherever this side meets the bay. */
function shoreline(k: Site, z1: number, z2: number) {
  for (let z = z1; z > z2; z -= 9.5) {
    const x = L.east(z)
    if (Math.abs(z - L.SPUR.z) < 14) continue
    if (k.r() < 0.7) k.put('boat', x + 8 + k.r() * 9, z, k.r() * 6.3, { y: -1.5, tone: k.pick(['#2b6c9e', '#d8432f', '#3f9a58', '#e0a12d', '#e9e4da']), soft: true })
    for (let i = 0; i < 3; i++) k.put('mangrove', x + 2.5 + k.r() * 7, z - i * 3, undefined, { y: -1.6, s: k.between(0.7, 1.15), soft: true })
    if (x - L.plot('dharavi-east').x2 > 5 || k.r() < 0.6) k.put(k.pick(['palm', 'palm', 'tree'] as const), x - 3, z - 3, undefined, { s: k.between(0.85, 1.1) })
  }
}

/** The hill of painted houses that you see from the metro: every wall a different colour, by the people who live there. */
function asalpha(k: Site) {
  const { b, t } = k
  const [z1, z2] = [-732, -574]
  const bright = ['#f25f8a', '#35b8c9', '#ffc93c', '#8a5bd0', '#ff8a3d', '#4aa3ff', '#7ed957', '#ff6b5a', '#f7f1e1', '#2fbf9b', '#ffd9e6', '#c9f0ff']
  const tiers = 7
  const deep = 5.1
  const x0 = 505
  k.floor('paving', { x1: 490, x2: 504.6, z1, z2 }, '#b9a995', 0.12)
  // the shops at the bottom, broken by the way up
  terrace(k, 495, z1, -660.5, 7.4, 11)
  terrace(k, 495, -643.5, z2, 7.4, 11)
  k.ways.push({ x: 488, z: -652, r: 9 })
  const end = (z: number) => L.east(z) - 3
  for (let i = 0; i < tiers; i++) {
    const [y1, y2] = [i ? 1.4 + (i - 1) * 2.7 : 0, 1.4 + i * 2.7]
    const x = x0 + i * deep
    for (let z = z1; z < z2; z += 39.5) {
      const [m, far] = [z + 19.75, end(z + 19.75)]
      if (far - x < 2) continue
      b.on('plaster').box((x + far) / 2, y1, m, far - x, y2 - y1, 39.5, i % 2 ? '#b39a84' : '#a58c78')
      // murals along the retaining walls
      for (let v = -17; v <= 17; v += 5.6) b.on('paint').finish(0.8).box(x - 0.05, y1 + 0.2, m + v, 0.1, y2 - y1 - 0.5, 5.2, bright[(i * 5 + Math.round(v + 17)) % 12])
    }
    for (let z = z1 + 2.4; z < z2 - 2; z += 4.3) {
      if (Math.abs(z + 652) < 3.4 || end(z) - x < 5) continue
      k.put(k.pick(huts), x + 2.7, z, W, { y: y2 - 0.02, tone: bright[(i * 7 + Math.round(z * 1.7) + 900 * 12) % 12], s: 0.98, tall: k.between(0.95, 1.2), soft: true })
      if (k.r() < 0.16) k.stay(x + 0.45, z, W, k.pick(['stand', 'call', 'photo', 'text'] as const), undefined, 0, y2 - 0.12)
    }
  }
  L.solid({ x: (x0 + 545) / 2, z: (z1 + z2) / 2, w: 545 - x0, d: z2 - z1, h: 20 })
  // one long flight of steps up the middle, painted like a sari
  const steps = 47
  for (let i = 0; i < steps; i++) {
    const y = ((i + 1) * (1.4 + (tiers - 1) * 2.7)) / steps
    b.on('paint').finish(0.8).box(x0 - 1.6 + i * 0.68, 0, -652, 0.7, y, 4.6, bright[i % 10])
  }
  for (const s of [-1, 1]) t.on('paint').finish(0.5, 0.5).add(new THREE.BoxGeometry(36.4, 0.09, 0.09), '#e9e4da', place(x0 + 14.4, 9.9, -652 + s * 2.4, 0, 0, Math.atan2(17.6, 32)))
  k.sign(['असल्फा', 'THE PAINTED HILL'], x0 - 3.4, 4.4, -652, W, 8, 1.8, '#ff6b5a', '#ffffff', b, 0.16)
  for (const s of [-1, 1]) b.on('paint').finish(0.7).box(x0 - 3.4, 0, -652 + s * 4.2, 0.26, 5.5, 0.26, '#8a5bd0')
  for (let i = 0; i < 6; i++) k.stay(x0 - 4.6 + k.r() * 1.6, -652 + k.between(-4, 4), k.pick([W, E]), k.pick(['photo', 'pose', 'stand'] as const))
  k.snap(x0 - 5, -648.6, W)
  // the little temple on top, and trees to hold the back of the hill together
  temple(k, new Here(x0 + tiers * deep - 1.4, -652, W, 1.4 + (tiers - 1) * 2.7), 0.6, '#ffffff', '#e8432f')
  for (let z = z1 + 3; z < z2; z += 5) k.put(k.pick(['tree', 'palm', 'rain'] as const), end(z) - k.between(0.6, 2), z, undefined, { y: 1.4 + (tiers - 1) * 2.7, s: k.between(0.8, 1.1), soft: true })
  shoreline(k, z2, z1)
  k.mill({ x1: 500.6, x2: 503.4, z1: -726, z2: -664 }, 9)
  k.mill({ x1: 500.6, x2: 503.4, z1: -640, z2: -580 }, 8)
  kerbside(k, block('dharavi-east'), { trees: ['tree', 'rain', 'palm'], each: 12, carts: 13, park: ['auto', 'scooter', 'bike'], wires: true })
}

/* ---------- Kurla ---------- */

function kurla(k: Site) {
  const { b } = k
  const p = L.plot('kurla', 3.6)
  k.floor('paving', p, '#b3a493', 0.12)
  // the station, and the rank outside it that is never empty and never full
  const at = new Here(427, -652, E)
  at.box(b.on('plaster'), 0, 0, 0, 9, 7, 34, '#e8c988').box(b, 0, 0, 7, 10, 0.5, 35, '#a8452f').box(b, 0, 0, 7.5, 8, 3.6, 12, '#e8c988').block(0, 0, 9, 34, 8)
  at.box(b, 5.4, 0, 4, 2.4, 0.3, 32, '#a8452f').box(b, 0, 0, 11, 9, 0.4, 13, '#a8452f')
  for (let l = -14; l <= 14; l += 4) arched(at, b.on('paint').finish(0.6, 0, 0.5), 4.56, l, 0.1, 2.6, 3.4, '#5a3f2a')
  for (let l = -14; l <= 14; l += 2) if (Math.abs(l) > 6) at.panel(k.t.on('paint').finish(0.2, 0.2), 4.55, l, 4.9, 1.1, 1.4, '#2b3b46')
  k.sign(['कुर्ला स्थानक', 'KURLA RAILWAY STATION'], at.at(4.7, 0).x, 9.4, -652, E, 10, 2, '#f4c21b', '#17140f', b)
  b.on('paint').finish(0.4, 0, 1.3).add(cyl(0.9, 0.9, 0.1, 18).rotateZ(HALF), '#fff0cf', place(431.2, 6, -652))
  carPark(k, { x1: 434, x2: 448, z1: -669, z2: -661.6 }, N, 0.94, ['auto'])
  carPark(k, { x1: 434, x2: 448, z1: -642.4, z2: -635 }, N, 0.94, ['auto'])
  k.mill({ x1: 432.6, x2: 440, z1: -660, z2: -644 }, 22, ['stand', 'call', 'text', 'stand', 'sip'])
  for (let i = 0; i < 6; i++) k.stay(441 + (i % 2), -658 + i * 2.6, E, 'stand')
  k.stay(441.6, -650, E, 'direct', COP)
  k.ways.push({ x: 472, z: -652, r: 8 })
  b.on('asphalt').floor([{ x: 441, z: -647 }, { x: 473.6, z: -647 }, { x: 473.6, z: -657 }, { x: 441, z: -657 }], 0.135, '#ffffff')

  // south: a market under coloured sheets, with chawls looking down on it
  chawl(k, new Here(434.4, -604, E), 48, 4, '#c9a27a')
  chawl(k, new Here(460, -604, W), 48, 4, '#a9b7a4', '#4a5a4a')
  for (let i = 0; i < 9; i++)
    for (const [x, a] of [[443.4, W], [451, E]] as const) {
      const z = -625 + i * 5
      if (k.r() < 0.1) continue
      k.put('veg', x, z, a, { tone: k.pick(['#2f6fb0', '#d98a1f', '#3f8f5a', '#c2452f', '#e6dcc4', '#7a4f9a']) })
      k.stay(x - Math.cos(a) * 0.95, z, a, k.pick(['serve', 'sell'] as const), k.pick([UNCLE, MAN, AUNTY]))
      if (k.r() < 0.6) k.stay(x + Math.cos(a) * 1.7, z + 0.6, a + Math.PI, 'stand')
    }
  k.sign(['कुर्ला मार्केट', 'KURLA MARKET'], 447.2, 6.4, -632.4, N, 6.4, 1.5, '#2b6c9e', '#ffffff', b, 0.14)
  for (const o of [-3.4, 3.4]) b.on('paint').finish(0.7).box(447.2 + o, 0, -632.3, 0.2, 7.2, 0.2, '#4a4d54')

  // north: the mosque, more chawls, and a school for the lot of them
  mosque(k, new Here(434, -716, E), 0.95, '#f6f3ea', '#2b7a8a')
  chawl(k, new Here(434.6, -685.6, S), 21, 4, '#d8b08a')
  chawl(k, new Here(461, -704, W), 52, 5, '#b7a6b8', '#54405a')
  k.floor('paving', { x1: 443, x2: 459, z1: -729, z2: -674 }, '#c2b39f', 0.135)
  k.mill({ x1: 444, x2: 457.6, z1: -724, z2: -676 }, 15)
  k.stay(451, -690, S, 'bat', BATTER)
  k.stay(451, -702, N, 'bowl', LAD)
  for (const [x, z] of [[446, -694], [456, -692], [447, -706]]) k.stay(x, z, k.r() * 6, 'stand', LAD)
  for (const [x, z] of [[445, -728], [457, -728], [444.4, -674.6]]) k.put('tree', x, z)
  for (let i = 0; i < 12; i++) if (k.r() < 0.8) k.put(k.pick(['scooter', 'bike'] as const), 456.8, -726 + i * 1.1, W)
  hoarding(k, new Here(468.6, -664, E), 7, 10, 5, 2)
  kerbside(k, block('kurla'), { trees: ['tree', 'rain'], each: 12, carts: 10, park: ['auto', 'auto', 'scooter', 'taxi'], wires: true })
}

/* ---------- Vikhroli ---------- */

/** A works that planted more trees than it built sheds. */
function vikhroli(k: Site) {
  const { b } = k
  const p = L.plot('vikhroli', 3.6)
  k.compound(p, [['e', 0.42, 11, ['विक्रोळी वर्क्स', 'VIKHROLI WORKS']], ['e', 0.9, 7]], '#b8653f', 'warli', 2)
  k.floor('grass', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#a9bf78', 0.13)
  k.floor('asphalt', { x1: 449, x2: 456, z1: p.z1 + 5, z2: p.z2 - 5 }, '#ffffff', 0.14)
  k.floor('asphalt', { x1: 456, x2: p.x2, z1: -838, z2: -830 }, '#ffffff', 0.14)
  shed(k, new Here(436, -878, E), 22, 40, 10, '#c98a68', ['प्लांट १', 'PLANT 1 · LOCKS AND SAFES'])
  shed(k, new Here(436, -832, E), 22, 38, 9, '#d9b48c', ['प्लांट २', 'PLANT 2 · CUPBOARDS'])
  shed(k, new Here(436, -789, E), 22, 36, 11, '#a8b8b0', ['प्लांट ३', 'PLANT 3 · FRIDGES'])
  b.on('plaster').add(cyl(1, 1.8, 34, 14), '#a8563c', place(428.4, 17, -811)).add(cyl(1.25, 1.25, 1.4, 14), '#f2ece0', place(428.4, 28, -811)).add(cyl(1.15, 1.15, 1.4, 14), '#f2ece0', place(428.4, 32, -811))
  L.solid({ x: 428.4, z: -811, w: 3.8, d: 3.8, h: 20 })
  // the office, the canteen and the garden that wins a prize every year
  const at = new Here(463, -862, W)
  at.box(b.on('plaster'), 0, 0, 0, 8, 10.4, 26, '#f1e6d2').box(b, 0, 0, 10.4, 9, 0.5, 27, '#b8653f').block(0, 0, 8, 26, 10)
  for (const y of [1, 4.4, 7.8]) for (const s of [0, Math.PI]) for (let l = -10.4; l <= 10.4; l += 3.4) at.from(0, 0, s).panel(k.t.on('paint').finish(0.15, 0.2, k.r() < 0.3 ? 0.5 : 0), 4.05, l, y, 2.4, 1.6, k.r() < 0.3 ? '#e0aa62' : '#33525f')
  k.sign(['SINCE 1943'], at.at(-4.1, 0).x, 9, at.at(-4.1, 0).z, E, 7, 1, '#b8653f', '#fff4dc', b)
  garden(k, { x1: 457.4, x2: p.x2 - 1, z1: -826, z2: -794 }, { trees: 5, middle: 'fountain' })
  pump(k, new Here(463, -768, E), 'BHARAT FUEL', '#1f5fa8')
  for (let i = 0; i < 7; i++) k.put('truck', 450.8 + (i % 2) * 3.4, -898 + i * 15, i % 2 ? N : S, { tone: k.pick(['#e0932f', '#2b6c9e', '#d8d7d2', '#3f7a5a']) })
  for (let i = 0; i < 8; i++) k.put('crate', 460 + (i % 2) * 3, -900 + Math.floor(i / 2) * 6.6, S, { y: 0.12, soft: true, s: 0.9, tone: k.pick(['#b5482f', '#2f6b8f', '#4f7a4a', '#c98a2b']) })
  for (let z = -902; z < -752; z += 7.5) {
    k.put(k.pick(['rain', 'tree', 'mast', 'rain'] as const), 424.6 - 0.2, z, undefined, { s: k.between(0.8, 1.1) })
    if (Math.abs(z + 834) > 7) k.put(k.pick(['rain', 'tree', 'palm'] as const), 447.8, z + 3, undefined, { s: k.between(0.8, 1) })
  }
  k.mill({ x1: 457, x2: 459, z1: -874, z2: -848 }, 8, ['stand', 'sip', 'text', 'call'])
  k.stay(467, -832, E, 'direct', COP)
  kerbside(k, block('vikhroli'), { trees: ['rain', 'rain', 'mast'], each: 9, carts: 18, park: ['truck', 'auto', 'bike'], wires: true })
}

/* ---------- Powai ---------- */

const LAKE = { x1: 519, x2: 566, z1: -889, z2: -800 }

/** A lake with crocodiles nobody has ever seen, and towers that think they are in Rome. */
export function powai(k: Site) {
  const { b, t } = k
  const q = block('powai')
  k.floor('grass', L.outline(q, -1.2, 5), '#b2c983', 0.125)
  const tops: [number, number, number, number, number, number][] = [[503, -760, 19, 19, 62, 0], [533, -760, 19, 19, 78, 0], [503, -788, 18, 19, 88, 0], [535, -786, 17, 17, 54, 0]]
  k.floor('paving', { x1: 490, x2: 550, z1: -804, z2: -750 }, '#d8ccb8', 0.135)
  for (const [x, z, w, d, h] of tops) palace(k, x, z, w, d, h)
  fountain(k, 518.6, -774, 4)
  for (const [x, z] of [[518.6, -760], [518.6, -788]]) k.stay(x, z, k.r() * 6, 'photo')
  k.sign(['हिरवाई गार्डन्स', 'POWAI GARDENS'], 490.4, 3.2, -774, W, 7, 1.7, '#5a4632', '#ffe9c0', b, 0.3)
  for (let i = 0; i < 9; i++) k.put('palm', 516.4 + (i % 2) * 4.6, -802 + i * 5.8, undefined, { s: 0.9 })
  carPark(k, { x1: 544.6, x2: 552, z1: -800, z2: -754 }, E, 0.8, ['car', 'car', 'hatch'])
  k.mill({ x1: 514, x2: 524, z1: -800, z2: -754 }, 12, ['stand', 'text', 'sip', 'call'])

  // the lake
  const [cx, cz] = [(LAKE.x1 + LAKE.x2) / 2, (LAKE.z1 + LAKE.z2) / 2]
  const [rx, rz] = [(LAKE.x2 - LAKE.x1) / 2, (LAKE.z2 - LAKE.z1) / 2]
  const shore = Array.from({ length: 34 }, (_, i) => {
    const a = (-i / 34) * Math.PI * 2
    const r = 1 + Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 5) * 0.05
    return { x: cx + Math.cos(a) * rx * r, z: cz + Math.sin(a) * rz * r }
  })
  k.floor('sand', shore.map((p) => ({ x: cx + (p.x - cx) * 1.13, z: cz + (p.z - cz) * 1.055 })), '#b4603c', 0.14)
  k.pond(shore, 0.06, '#a89c8a')
  for (let i = 0; i < 26; i++) k.put(k.pick(['bush', 'bush', 'tree', 'palm'] as const), cx + Math.cos(i * 0.24 - 1.4) * rx * 1.17, cz + Math.sin(i * 0.24 - 1.4) * rz * 1.075, undefined, { soft: true })
  // lotus leaves, a pontoon and two boats for hire
  for (let i = 0; i < 60; i++) {
    const [a, r] = [k.r() * 6.3, 0.72 + k.r() * 0.2]
    const [x, z] = [cx + Math.cos(a) * rx * r, cz + Math.sin(a) * rz * r]
    t.on('paint').finish(0.6).add(cyl(0.5, 0.5, 0.03, 9), k.pick(['#4f8a4a', '#5f9a54', '#3f7a44']), place(x, 0.21, z))
    if (k.r() < 0.3) t.finish(0.8).add(new THREE.ConeGeometry(0.2, 0.3, 6), '#f2a3bd', place(x, 0.36, z))
  }
  b.on('paint').finish(0.85)
  for (let f = 0; f < 9; f++) b.box(518 + f * 1.6, 0.3, -838, 1.5, 0.14, 3, f % 2 ? '#8a6a4a' : '#7d5f42')
  for (const [x, z, c] of [[534, -834, '#e8432f'], [531, -846, '#2b6c9e'], [545, -872, '#f1b21c']] as const) k.put('boat', x, z, k.r() * 6, { y: -0.35, s: 0.7, tone: c, soft: true })
  // the promenade
  for (let z = -874; z < -808; z += 8.5) {
    k.put(k.pick(['rain', 'tree', 'palm'] as const), 505.6 + k.r(), z)
    k.put(k.pick(['bench', 'bench', 'lamp'] as const), 511.4, z + 4, E)
    if (k.r() < 0.55) k.stay(512.8 + k.r(), z + 1.6, k.pick([E, N, S]), k.pick(['stand', 'photo', 'text', 'call'] as const))
  }
  k.sign(['पवई तलाव', 'POWAI LAKE'], 510.6, 2.6, -852, W, 5, 1.4, '#1f5a7a', '#ffffff', b, 0.14)

  // the institute, whose gate is a landmark in itself
  const gate = new Here(490.4, -884, W)
  for (const l of [-7, 7]) gate.box(b.on('plaster'), 0, l, 0, 1.6, 8.4, 1.6, '#d8cbb4').block(0, l, 1.8, 1.8, 8)
  gate.box(b, 0, 0, 7, 1.9, 1.6, 17, '#c9563a').box(b, 0, 0, 9, 1.4, 0.4, 13, '#d8cbb4')
  for (const [f, a] of [[1, W], [-1, E]] as const) k.sign(['भारतीय प्रौद्योगिकी संस्थान मुंबई', 'IIT BOMBAY'], gate.at(f, 0).x, 7.8, -884, a, 12, 1.3, '#c9563a', '#ffffff', b)
  k.floor('asphalt', { x1: 487, x2: 507, z1: -889, z2: -879 }, '#ffffff', 0.14)
  k.ways.push({ x: 488, z: -884, r: 8 })
  const hall = new Here(499, -895.8, S)
  hall.box(b.on('plaster'), 0, 0, 0, 8.4, 12, 17, '#e6d8c0').box(b, 0, 0, 12, 9.4, 0.5, 18, '#c9563a').block(0, 0, 8.4, 17, 12)
  for (let l = -7; l <= 7; l += 2) hall.box(b, 4.5, l, 0, 0.7, 12, 0.35, '#c9563a')
  for (const y of [0.6, 4.4, 8.2]) for (let l = -6; l <= 6; l += 2) hall.panel(t.on('paint').finish(0.15, 0.2, k.r() < 0.4 ? 0.5 : 0), 4.25, l, y, 1.5, 2.5, '#5f7f8a')
  for (let i = 0; i < 10; i++) k.stay(k.between(492, 506), k.between(-888, -880), k.r() * 6, k.pick(['talk', 'text', 'stand', 'listen'] as const), k.pick([STUDENT, GIRL, LAD]))
  for (let i = 0; i < 12; i++) k.put('bike', 495 + i * 0.85, -890, N + 0.1)
  // staff houses under the trees on the far shore
  for (let i = 0; i < 7; i++) k.put(k.pick(['rain', 'tree', 'palm'] as const), L.bay(-820 - i * 11) - 5, -820 - i * 11, undefined, { s: k.between(0.9, 1.15) })
  for (let z = -752; z > -890; z -= 7) for (let i = 0; i < 2; i++) k.put('mangrove', L.bay(z) + 2.5 + k.r() * 7, z - i * 3, undefined, { y: -1.6, s: k.between(0.7, 1.15), soft: true })
  kerbside(k, q, { trees: ['rain', 'mast', 'palm'], each: 9, carts: 20, park: ['car', 'auto'], wires: false })
}

export function eastside(k: Site) {
  sewri(k)
  kurla(k)
  vikhroli(k)
}
