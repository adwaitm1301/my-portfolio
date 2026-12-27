import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { BATTER, BALLOONS, COP, GIRL, LAD, MAN, STUDENT, UNCLE } from './crowd'
import * as L from './land'
import { arched, bunting, busStop, carPark, fountain, garden, highrise, hoarding, hotel, market, pool, pump, school, shed, tank, temple, turf } from './props'
import { even, kerbside } from './roads'
import { Here, type Site } from './site'

/* Juhu and the airport: a beach that feeds half the city every evening, and the planes going over it. */

const [N, S, E, W] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!
/** The building line on the land side of the shore road. */
const front = (z1: number, z2: number) => Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => L.landward(z1 + (z2 - z1) * t))) + 4

export function juhu(k: Site) {
  sand(k)
  chowpatty(k)
  along(k)
}

/* ---------- the beach ---------- */

function sand(k: Site) {
  const { b, t } = k
  const [z1, z2] = [-924, -436]
  const tone = ['#dcc697', '#dcc697', '#d3ba88', '#bfa473', '#9c835a', '#7d6a4a']
  for (let z = z1; z < z2; z += 8) {
    const n = Math.min(z2, z + 8)
    const cut = (v: number) => [L.dune(v), (L.dune(v) + L.west(v) + 9) / 2, Math.min(L.dune(v), L.west(v) + 9), L.west(v) + 2, L.west(v) - 4, L.west(v) - 11, L.west(v) - 24]
    const [p, q] = [cut(z), cut(n)]
    const y = (x: number, v: number) => L.sands(x, v) + 0.08
    b.on('sand')
    for (let i = 0; i < 6; i++) b.quad([[p[i + 1], y(p[i + 1], z), z], [p[i], y(p[i], z), z], [q[i], y(q[i], n), n], [q[i + 1], y(q[i + 1], n), n]], tone[i])
    // the walk along the top of it
    b.on('paving').quad([[p[0], 0.1, z], [L.seaward(z), 0.1, z], [L.seaward(n), 0.1, n], [q[0], 0.1, n]], '#c9ad8c')
    t.on('paint').finish(0.8)
    for (let i = 0; i < 3; i++) {
      const v = z + i * 2.8
      if (v < z2 - 1) t.box(L.seaward(v + 1.4) + 0.04, 0.02, v + 1.4, 0.26, 0.19, 2.8, (Math.round((z - z1) / 8) * 3 + i) % 2 ? '#1a1a1e' : '#d6a72a', Math.atan2(L.seaward(v + 2.8) - L.seaward(v), -2.8))
    }
  }
  // breakwaters at both ends, so that nobody drives round
  for (const [z, x1, x2] of [[-440.5, L.west(-440) - 15, L.dune(-440)], [-919, L.west(-919) - 15, L.dune(-919)]]) {
    b.on('plaster').box((x1 + x2) / 2, -2.4, z, x2 - x1, 3.1, 7.4, '#8f857c')
    for (let i = 0; i < (x2 - x1) * 1.6; i++) {
      const x = k.between(x1 - 2, x2)
      b.add(new THREE.DodecahedronGeometry(k.between(0.8, 1.5), 0), k.pick(['#7a7068', '#8f857c', '#6b625b', '#9a9086']), place(x, k.between(-0.6, 0.7), z + k.between(-4.6, 4.6), k.r() * 3, k.r() * 3))
    }
    L.solid({ x: (x1 + x2) / 2, z, w: x2 - x1, d: 9, h: 1.4 })
    k.stay(x1 + 6, z - 1, W, 'stand', UNCLE)
    k.stay(x1 + 12, z + 2, W, 'photo', GIRL)
  }
  // a low wall to sit on between the walk and the sand, with ways through it
  for (let z = -905; z < -452; z += 12) {
    if (Math.round((z + 905) / 12) % 4 === 3 || (z > -696 && z < -612)) continue
    const [x, x2] = [L.dune(z), L.dune(z + 9)]
    const at = new Here((x + x2) / 2, z + 4.5, Math.atan2(9, x2 - x))
    at.box(b.on('plaster'), 0, 0, 0, 9.2, 0.5, 0.5, '#e2d5bd').box(b, 0, 0, 0.5, 9.3, 0.08, 0.62, '#f4ecdc').block(0, 0, 9.2, 0.6, 0.6)
    for (const o of [-3, -0.6, 2.4]) if (k.r() < 0.42) k.stay(at.at(o, 0).x, at.at(o, 0).z, W + k.between(-0.3, 0.3), 'sit', undefined, 0.58)
  }
  for (let z = -904, i = 0; z < -452; z += 6.4, i++) {
    const [d, s] = [L.dune(z), L.seaward(z)]
    if (z > -700 && z < -608) continue
    k.put('palm', s - 1.6 - k.r(), z, undefined, { s: k.between(0.85, 1.25) })
    if (i % 2) k.put('palm', d - 2 - k.r() * 7, z + 3, undefined, { s: k.between(0.8, 1.3), y: 0 })
    if (i % 4 === 1) k.put('lamp', s - 1.1, z + 3, E)
    if (i % 5 === 2) k.put('bench', (d + s) / 2, z, W)
    if (i % 7 === 3) k.put('bin', s - 2, z + 1.6, E)
    if (s - d > 13) {
      if (i % 3 === 0) k.put('bush', (d + s) / 2 + 2, z + 2, undefined, { s: 1.2, soft: true })
      if (i % 6 === 4) k.stay((d + s) / 2, z + 2, k.r() < 0.5 ? N : S, 'stand')
    }
  }
}

const EATS: [string, string, string][] = [
  ['भेळ पुरी', 'BHEL PURI', '#e8432f'], ['पाव भाजी', 'PAV BHAJI', '#e8921c'], ['बर्फ गोळा', 'ICE GOLA', '#2b8fc0'], ['वडा पाव', 'VADA PAV', '#3f9a58'],
  ['कुल्फी', 'MALAI KULFI', '#c2477a'], ['डोसा इडली', 'DOSA · IDLI', '#7a4aa0'], ['ताजा रस', 'FRESH JUICE', '#e0642a'], ['पाणी पुरी', 'PANI PURI', '#1f7a7a'],
]
/** A food stall with its name in lights and more on the counter than anybody could eat. */
export function stall(k: Site, at: Here, i: number) {
  const { b, s } = k
  const [name, english, hue] = EATS[i % EATS.length]
  at.box(b.on('paint').finish(0.6), 0.75, 0, 0, 1.1, 1, 3.6, hue).box(b, 0.75, 0, 1, 1.25, 0.07, 3.8, '#e9e4da').box(b, -1.2, 0, 0, 0.12, 2.6, 3.6, '#ffe7bd').box(b, -1.22, 0, 0, 0.12, 1.05, 3.64, hue).box(b, -1.22, 0, 1.2, 0.12, 0.12, 3.64, hue)
  for (const l of [-1.75, 1.75]) at.box(b, 1.2, l, 0, 0.1, 2.7, 0.1, '#8a8f99').box(b, -0.2, l, 0, 2, 2.6, 0.06, '#f6dcae').box(b, -0.2, l, 0, 2, 1.05, 0.1, hue)
  for (let j = 0; j < 6; j++) at.box(b, 0.3, (j - 2.5) * 0.64, 2.62 + (j % 2) * 0.01, 3.5, 0.08, 0.64, j % 2 ? '#fff8ea' : hue)
  const [p, q] = [at.at(1.62, 0), at.at(1.44, 0)]
  k.sign([name, english], p.x, at.y + 3.2, p.z, at.a, 3.7, 1.1, hue, '#fff6d8', b, 0.12)
  k.sign([name, english], q.x, at.y + 3.2, q.z, at.a + Math.PI, 3.7, 1.1, hue, '#fff6d8', b)
  const l = i % 2 ? 0.9 : -0.9
  at.add(s.on('paint').finish(0.5), new THREE.CylinderGeometry(0.2, 0.2, 0.75, 8), '#c0392b', -1.6, 0.42, l).box(s, -1.65, -l, 0, 0.5, 0.42, 0.8, '#3f7fd0').box(s, -1.65, -l, 0.42, 0.5, 0.36, 0.7, '#d8a23a')
  at.box(b.finish(0.4, 0, 2.4), 1.7, 0, 2.52, 0.06, 0.07, 3.6, '#ffe2a0')
  s.on('paint').finish(0.6)
  for (let j = 0; j < 7; j++) at.add(s, new THREE.SphereGeometry(1, 7, 5), ['#e2a93b', '#d8431f', '#4f8f2f', '#f2ecd8', '#c98a2b', '#7a3f8a', '#e8b84a'][(j + i) % 7], 0.7 + (j % 2) * 0.24, (j - 3) * 0.48, 1.12, 0, 0, 0, 0.22, 0.17, 0.22)
  at.add(s.finish(0.3, 0.8), new THREE.CylinderGeometry(0.42, 0.34, 0.12, 12), '#4a4d54', 0.4, 1.2, 1.12)
  at.block(0, 0, 2.6, 3.7, 2.6)
  const [cook, c1, c2] = [at.at(-0.3, -0.4), at.at(2.3, -0.7), at.at(2.4, 0.6)]
  k.stay(cook.x, cook.z, at.a, 'serve', i % 2 ? MAN : UNCLE)
  if (k.r() < 0.9) k.stay(c1.x, c1.z, at.a + Math.PI, 'sip')
  if (k.r() < 0.7) k.stay(c2.x, c2.z, at.a + Math.PI, 'stand')
}

/** Everybody ends up here on a Sunday. */
function chowpatty(k: Site) {
  const { b, t } = k
  for (let i = 0; i < 12; i++) {
    const z = -692 + i * 6.6
    stall(k, new Here(L.dune(z) + 3.2, z, E), i)
    if (i % 3 !== 1) stall(k, new Here(L.dune(z) + 14.6, z + 2, W), i + 5)
  }
  for (let i = 0; i < 6; i++) bunting(k, L.dune(-690) + 4, -689 + i * 13, L.dune(-690) + 15, -684 + i * 13, 4.4)
  k.sign(['जुहू चौपाटी', 'JUHU CHOWPATTY'], L.dune(-652) - 1.2, 5.6, -652, W, 11, 2, '#0f5e8c', '#ffe9b0', b, 0.2)
  k.sign(['जुहू चौपाटी', 'JUHU CHOWPATTY'], L.dune(-652) - 0.9, 5.6, -652, E, 11, 2, '#0f5e8c', '#ffe9b0', b)
  for (const o of [-5, 5]) b.on('paint').finish(0.5, 0.4).box(L.dune(-652) - 1.05, 0, -652 + o, 0.22, 6.6, 0.22, '#d8dade')
  k.mill({ x1: L.dune(-650) + 6, x2: L.dune(-650) + 12, z1: -690, z2: -616 }, 24, ['stand', 'sip', 'text', 'call'])

  const flat = (z: number) => L.west(z) + 9
  // families on the sand, and everybody looking at the sunset
  for (let i = 0; i < 46; i++) {
    const z = i % 3 ? k.between(-700, -600) : k.between(-890, -470)
    const x = k.between(flat(z) - 8, L.dune(z) - 3)
    if (k.r() < 0.3) k.chat(x, z, 2 + Math.floor(k.r() * 3))
    else k.stay(x, z, k.r() < 0.6 ? W + k.between(-0.5, 0.5) : k.r() * 6.3, k.pick(['stand', 'photo', 'stand', 'call', 'text'] as const))
  }
  for (const z of [-664, -628, -570, -770, -500]) k.snap(flat(z) - 9, z, E)
  // paddling, trousers rolled up
  for (let i = 0; i < 13; i++) {
    const z = k.between(-720, -580)
    k.stay(L.west(z) - k.between(5, 8), z, W + k.between(-0.8, 0.8), k.pick(['stand', 'jump', 'stand', 'hail'] as const), k.pick([LAD, GIRL, STUDENT, MAN]))
  }
  // cricket, with a chappal for a bowler's mark
  for (const [z, x] of [[-748, L.west(-748) + 24], [-540, L.west(-540) + 20]]) {
    k.stay(x, z, S, 'bat', BATTER)
    k.stay(x, z + 14, N, 'bowl', LAD)
    k.stay(x, z - 3, S, 'crouch', STUDENT)
    for (const [u, v] of [[-7, 6], [7, 9], [5, -1], [-6, 16]]) k.stay(x + u, z + v, Math.atan2(5 - v, -u), 'stand', LAD)
    for (const o of [-0.16, 0, 0.16]) t.on('paint').finish(0.7).box(x + o, 0.05, z - 0.9, 0.04, 0.75, 0.04, '#e8c98a')
  }
  // sandcastles
  for (const z of [-644, -610, -676]) {
    const x = flat(z) - 2
    b.on('sand').add(new THREE.CylinderGeometry(1, 1.4, 0.5, 9), '#c9ad78', place(x, 0.2, z))
    for (let j = 0; j < 5; j++) b.add(new THREE.CylinderGeometry(0.2, 0.26, 0.8, 7), '#c9ad78', place(x + Math.cos(j * 1.26) * 0.85, 0.5, z + Math.sin(j * 1.26) * 0.85)).add(new THREE.ConeGeometry(0.26, 0.35, 7), '#bd9f6a', place(x + Math.cos(j * 1.26) * 0.85, 1.05, z + Math.sin(j * 1.26) * 0.85))
    b.on('paint').finish(0.8).box(x, 0.4, z, 0.03, 1.1, 0.03, '#8a5f3c').box(x + 0.2, 1.25, z, 0.4, 0.26, 0.02, '#ff9933')
    k.stay(x + 1.9, z, W, 'crouch', LAD)
    k.stay(x - 0.2, z + 1.9, N, 'crouch', GIRL)
  }
  k.stay(L.dune(-640) - 5, -640, W, 'sell', BALLOONS)
  k.stay(L.dune(-680) - 6, -680, W, 'sell', BALLOONS)

  // the lifeguards
  for (const z of [-586, -724, -850]) {
    const at = new Here(flat(z) + 1, z, W)
    for (const [f, l] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) at.box(b.on('paint').finish(0.8), f, l, 0, 0.16, 3, 0.16, '#b5834f')
    at.box(b, 0, 0, 2.6, 2.8, 0.14, 2.8, '#c9945c').box(b, -1.2, 0, 2.74, 0.1, 1.9, 2.6, '#f1b21c').box(b, 0, -1.2, 2.74, 2.4, 0.9, 0.1, '#e8432f').box(b, 0, 1.2, 2.74, 2.4, 0.9, 0.1, '#e8432f').box(b, 0, 0, 4.7, 3.2, 0.12, 3.2, '#e8432f')
    for (let j = 0; j < 8; j++) at.box(t.on('paint').finish(0.8), -1.5 - j * 0.12, 0, 0.3 + j * 0.3, 0.3, 0.07, 0.9, '#b5834f')
    at.box(b, 1.4, 1.5, 0, 0.06, 4.8, 0.06, '#d8dade').box(b, 1.4, 2, 4.2, 0.04, 0.6, 1, '#e8432f').block(0, 0, 2.8, 2.8, 3)
    k.stay(at.at(0.5, 0.2).x, at.at(0.5, 0.2).z, W, 'sit', LAD, 2.74)
  }

  // umbrellas in front of the hotels
  for (const [z1, z2] of [[-496, -458], [-640, -604], [-838, -806]])
    for (let z = z1; z < z2; z += 5.6)
      for (const o of [6, 12]) {
        const x = L.dune(z) - o
        k.put('parasol', x, z, undefined, { tone: k.pick(['#e8432f', '#f1b21c', '#2b8fc0', '#ffffff', '#3f9a58']) })
        for (const l of [-1, 1]) t.on('paint').finish(0.8).box(x - 0.4, 0.05, z + l * 1.1, 1.8, 0.24, 0.6, '#e9dcc0').box(x + 0.6, 0.25, z + l * 1.1, 0.5, 0.4, 0.6, '#e9dcc0', 0)
      }

  // the fishing boats come up at the far end, with the nets out to dry
  for (let i = 0; i < 13; i++) {
    const z = -902 + (i % 7) * 7.2
    k.put('boat', L.west(z) + (i < 7 ? 3 : 15) + k.between(-1, 1), z, W + k.between(-0.25, 0.25), { y: i < 7 ? L.sands(L.west(z) + 3, z) + 0.1 : 0.08, tone: k.pick(['#2b6c9e', '#c43b2f', '#2f8a4c', '#e0932f', '#e9e4da']) })
  }
  for (const z of [-896, -884, -872]) {
    const x = L.west(z) + 26
    for (const o of [-3.4, 3.4]) b.on('paint').finish(0.9).box(x + o, 0, z, 0.1, 2.2, 0.1, '#8a6a4a')
    for (let j = 0; j < 6; j++) t.on('paint').finish(0.95).box(x, 0.4 + j * 0.3, z, 6.8, 0.03, 0.03, '#3f7a8a')
    for (let j = 0; j < 14; j++) t.box(x - 3.2 + j * 0.5, 0.35, z, 0.03, 1.7, 0.03, '#3f7a8a')
    k.stay(x + 1, z + 1.2, N, 'stand', UNCLE)
  }
  k.sign(['जुहू कोळीवाडा', 'JUHU KOLIWADA'], L.dune(-890) + 0.4, 2.6, -890, W, 5, 1.1, '#1f5a7a', '#ffffff', b, 0.14)
  for (const o of [-2, 2]) b.on('paint').finish(0.6).box(L.dune(-890) + 0.6, 0, -890 + o, 0.14, 2.3, 0.14, '#4a4d54')
}

/* ---------- across the road from it ---------- */

function along(k: Site) {
  const { b, t } = k
  k.floor('paving', [{ x: -20, z: -447 }, { x: 10, z: -447 }, { x: 10, z: -904 }, { x: -30, z: -904 }, { x: -36, z: -800 }, { x: -37.5, z: -700 }, { x: -37.5, z: -600 }, { x: -35.5, z: -520 }, { x: -25, z: -470 }], '#bfae98', 0.12)

  hotel(k, new Here(-5.2, -468, W), 28, 38, 'HOTEL SEA PEARL', '#e9f0f2', '#2f7f8f')
  pool(k, -12, -490, 9, 3.6)
  for (let x = -26; x < 9; x += 5) k.put('palm', x, -496.4, undefined, { s: k.between(0.8, 1.1) })
  k.put('palm', 6, -451)

  /* somebody famous lives here, and everybody knows it */
  const f = front(-540, -499)
  k.compound({ x1: f, x2: 9.4, z1: -540, z2: -499 }, [['w', 0.5, 7]], '#efe9dd', '', 2.6)
  k.floor('grass', { x1: f + 0.6, x2: 9, z1: -539.4, z2: -499.6 }, '#a4c274', 0.14)
  k.floor('paving', { x1: f + 0.6, x2: -13, z1: -523, z2: -516 }, '#d8c8ae', 0.15)
  const villa = new Here(-6, -519.5, W)
  villa.box(b.on('plaster'), 0, 0, 0, 13, 3.6, 22, '#f7f3ea').box(b, 1.4, 0, 3.6, 16.4, 0.4, 24, '#ffffff').box(b, -1.4, 2.4, 4, 11, 3.4, 16, '#f3ede1').box(b, 0.6, 2.4, 7.4, 15, 0.4, 18.4, '#ffffff').box(b, -2, 5, 7.8, 8, 3, 8, '#f7f3ea').box(b, -2, 5, 10.8, 10, 0.3, 10, '#ffffff')
  villa.block(0, 0, 13, 22, 8)
  for (const l of [-9.6, 9.6]) villa.box(b, 8.6, l, 0, 0.5, 3.6, 0.5, '#d9b48a')
  for (const [ff, l, y, w, h] of [[6.5, -7, 0.4, 5, 2.8], [6.5, 6.6, 0.4, 6, 2.8], [4.1, -2, 4.4, 5, 2.6], [4.1, 7, 4.4, 5, 2.6], [2, 5, 8.3, 5, 2]]) villa.panel(b.on('paint').finish(0.1, 0.5, 0.35), ff + 0.03, l, y, w, h, '#8fb4c4')
  villa.panel(b.finish(0.6, 0, 0.5), 6.54, 0, 0.1, 2.6, 2.9, '#8a5a34')
  for (let l = -11.6; l <= 11.6; l += 1.45) villa.box(t.on('paint').finish(0.2, 0.7), 9.4, l, 4, 0.05, 1, 0.05, '#c9ccd0')
  villa.box(t, 9.4, 0, 5, 0.07, 0.07, 23.6, '#c9ccd0')
  fountain(k, -23, -519.5, 2.2)
  for (const [x, z] of [[-26, -505], [-16, -503], [4, -503], [-26, -535], [-14, -536], [4, -536]]) k.put(k.pick(['palm', 'mast', 'rain'] as const), x, z)
  for (let x = -28; x < -14; x += 2.2) for (const z of [-524.4, -514.6]) k.put('bloom', x, z, undefined, { soft: true, tone: k.pick(['#e8437a', '#f2b632', '#ffffff', '#d8431f']) })
  k.put('car', -17.4, -508, S, { tone: '#17181c' })
  k.put('car', -14.6, -508, S, { tone: '#f1efe9' })
  k.stay(f + 1.8, -515, W, 'stand', COP)
  k.stay(f + 1.8, -524, W, 'call', MAN)
  // the crowd that waits outside every Sunday, for one wave from the balcony
  for (let i = 0; i < 17; i++) k.stay(f - 1.3 - k.r() * 1.7, -527 + i * 0.95, E + k.between(-0.25, 0.25), k.pick(['photo', 'hail', 'stand', 'jump', 'photo'] as const))
  k.stay(villa.at(8.4, 1).x, villa.at(8.4, 1).z, W, 'hail', MAN, 0, 3.9)

  /* the marble temple, where the bells never quite stop */
  const g = front(-592, -543)
  k.compound({ x1: g, x2: 9.4, z1: -592, z2: -543 }, [['w', 0.5, 10, ['श्री राधा कृष्ण मंदिर', 'HARE KRISHNA LAND']]], '#f4efe4', '', 1.9)
  k.floor('plaster', { x1: g + 0.6, x2: 9, z1: -591.4, z2: -543.6 }, '#efe9dc', 0.14)
  temple(k, new Here(-19.6, -567.5, W), 1.42, '#faf8f2', '#d9c49a', '#e8b84a')
  for (const l of [-15, 15]) temple(k, new Here(-19, -567.5 + l, W), 0.6, '#faf8f2', '#d9c49a', '#e8b84a')
  k.house(2.4, -567.5, 11, 42, 12.8, 'deco')
  for (let l = -18; l <= 18; l += 4) arched(new Here(-3.1, -567.5, W), b, 0.05, l, 0.2, 2.4, 3.4, '#6a4a34', true)
  for (const [x, z] of [[-33, -546.6], [-33, -588.6], [-10, -546.4], [-10, -588.8]]) k.put('mast', x, z)
  for (let z = -575; z < -559; z += 2) if (Math.abs(z + 567.5) > 2) k.put('bloom', g + 2, z, undefined, { soft: true, tone: '#f2981c' })
  k.mill({ x1: g + 2, x2: g + 6, z1: -586, z2: -549 }, 15, ['stand', 'photo', 'stand', 'call'])
  for (const z of [-575.4, -559.6]) {
    // garlands by the metre
    const at = new Here(g - 1.5, z, W)
    at.box(b.on('paint').finish(0.8), 0, 0, 0, 1.2, 0.8, 2.6, '#8c1d40').box(b, 0, 0, 2.3, 2, 0.08, 3, '#f1b21c')
    for (const [u, v] of [[-0.8, -1.3], [-0.8, 1.3], [0.8, -1.3], [0.8, 1.3]]) at.box(t.on('paint').finish(0.8), u, v, 0, 0.05, 2.3, 0.05, '#8a6a4a')
    for (let j = 0; j < 9; j++) at.box(t, 0.7, (j - 4) * 0.3, 1.2, 0.1, 1.05, 0.1, ['#f2981c', '#f6d24a', '#ffffff', '#d8432f'][j % 4])
    at.block(0, 0, 1.4, 2.8, 1.2)
    k.stay(at.at(-0.9, 0).x, at.at(-0.9, 0).z, W, 'serve', UNCLE)
  }

  hotel(k, new Here(-20.4, -617, W), 32, 50, 'THE JUHU GRAND', '#f7e8d6', '#c25a3c')
  pool(k, -1.6, -617, 7, 12)
  for (const z of [-597, -603, -631, -637]) for (const x of [-12, 7]) k.put('palm', x, z)
  bunting(k, -10, -632, 8, -632, 4)

  /* a small theatre with a cafe where every actor in the city has waited for a call back */
  const th = new Here(-24, -652.5, W)
  th.box(b.on('plaster'), -2, 0, 0, 20, 8.4, 17, '#b5694a').box(b, -2, 0, 8.4, 20.6, 0.5, 17.6, '#8a4a34').box(b, 3, 0, 8.9, 8, 3, 11, '#a85c40').block(-2, 0, 20, 17, 9)
  for (let l = -7; l <= 7; l += 1.75) th.box(t.on('plaster'), 8.1, l, 0, 0.3, 8.4, 0.35, '#9a5238')
  th.panel(b.on('paint').finish(0.5, 0, 0.8), 8.05, 0, 0.1, 5, 3, '#e8b46a')
  k.sign(['नाट्यगृह', 'JUHU PLAYHOUSE'], th.at(8.4, 0).x, 6, th.at(8.4, 0).z, W, 9, 1.7, '#1d1a1a', '#ffd98a')
  k.sign(['TONIGHT 9 PM', 'आज रात्री', 'नाटक'], th.at(8.4, 6.6).x, 2.4, th.at(8.4, 6.6).z, W, 2.4, 3.2, '#8c1d40', '#fff0cc')
  for (const l of [-6, -3.4, 3.4]) {
    const q = th.at(10.4, l)
    k.put('parasol', q.x, q.z, undefined, { tone: '#c9573c' })
    k.stay(q.x, q.z + 0.95, N, 'talk')
    k.stay(q.x, q.z - 0.95, S, 'sip')
  }
  for (const [z, h] of [[-668.6, 16], [-682.4, 22]]) k.house(-29.6, z, 12, 13, h, 'block', true)
  market(k, { x1: -21, x2: 9, z1: -690, z2: -663 })

  aerodrome(k)

  /* the college, with exams on and a match anyway */
  const c = front(-802, -748)
  school(k, new Here(c + 11, -775, W), 40, ['जुहू महाविद्यालय', 'JUHU COLLEGE OF ARTS & SCIENCE'], '#f2d9a8', '#7a3f34')
  k.wall([{ x: c, z: -749 }, { x: c, z: -770 }], 1.6, '#e8c79a', 'words')
  k.wall([{ x: c, z: -780 }, { x: c, z: -801 }], 1.6, '#e8c79a', 'words')
  k.gate(c, -775, W, 8.6)
  turf(k, { x1: c + 21, x2: 9, z1: -801, z2: -750 })
  k.mill({ x1: c + 2, x2: c + 8, z1: -798, z2: -752 }, 14, ['stand', 'text', 'talk', 'call'])
  for (let z = -796; z < -784; z += 1) k.put(k.r() < 0.5 ? 'scooter' : 'bike', c + 1.8, z, 0.1)

  hotel(k, new Here(front(-832, -806) + 16, -819, W), 26, 34, 'SUNSET INN', '#f9efc9', '#d98a2b')
  pool(k, 1.4, -819, 6, 8)
  k.society(-24, -843.5, 15, 12, 23.4, 2, 'सागर दर्शन', W)
  k.society(-3, -843.5, 15, 12, 29.8, 4, '', N)
  highrise(k, -23, -867, 15, 15, 58, 1)
  highrise(k, 0, -867, 15, 15, 46, 3)
  for (const x of [-12, -11, 9]) k.put('mast', x, -858)
  pump(k, new Here(-19.6, -896.4, N), 'INDIA OIL', '#e8641c')
  garden(k, { x1: -7, x2: 9.4, z1: -903, z2: -880 }, { trees: 5, middle: 'gazebo' })
  busStop(k, new Here(L.landward(-706) + 1.6, -706, W), 'JUHU BEACH · 203, 231')
  busStop(k, new Here(L.landward(-556) + 1.6, -546, W), 'HARE KRISHNA MANDIR · 231')
  kerbside(k, block('juhu-inland'), { trees: ['palm', 'rain', 'tree'], each: 9, carts: 26, park: ['auto', 'scooter', 'car'], wires: true })
}

/** India's first civil airfield. These days it is all helicopters. */
function aerodrome(k: Site) {
  const { b, t } = k
  const f = front(-746, -696)
  k.compound({ x1: f, x2: 9.4, z1: -746, z2: -696 }, [['w', 0.16, 8, ['जुहू विमानतळ', 'JUHU AERODROME · SINCE 1928']]], '#cfd6d8', '', 2.2)
  k.floor('grass', { x1: f + 0.5, x2: 9, z1: -745.6, z2: -696.4 }, '#a9bf7c', 0.135)
  k.floor('asphalt', { x1: f + 5, x2: 6, z1: -742, z2: -708 }, '#e6e6e6', 0.15)
  for (const [i, [x, z, a]] of [[-25, -732, 0.5], [-25, -716, 2.6], [-8, -732, -0.6]].entries()) {
    t.on('paint').finish(0.7).add(new THREE.RingGeometry(4.6, 5, 28).rotateX(N), '#f2f2f2', place(x, 0.165, z))
    k.mark(x - 1.2, z, 0.6, 4, '#f2f2f2', 0.165)
    k.mark(x + 1.2, z, 0.6, 4, '#f2f2f2', 0.165)
    k.mark(x, z, 2.4, 0.6, '#f2f2f2', 0.165)
    chopper(b, t, new Here(x, z, a, 0.16), ['#e8432f', '#1f4d8a', '#e9b92f'][i])
    L.solid({ x, z, w: 7, d: 3, h: 3, a })
  }
  shed(k, new Here(1.4, -728, W), 12, 26, 8, '#aebcc4', ['पवन हंस', 'HANGAR 1'])
  const m = new Here(-8, -704, N)
  m.box(b.on('plaster'), 0, 0, 0, 5, 7.6, 5, '#f4efe6').box(b.on('paint').finish(0.1, 0.5, 0.6), 0, 0, 7.6, 5.6, 2, 5.6, '#7fd0c8').box(b.on('plaster'), 0, 0, 9.6, 6.6, 0.4, 6.6, '#c23b2e').block(0, 0, 5, 5, 8)
  windsock(k, -33, -741)
  k.stay(-18, -724, W, 'direct', COP)
  k.stay(-16, -728, W, 'stand', MAN)
}
export function windsock(k: Site, x: number, z: number) {
  k.b.on('paint').finish(0.6).box(x, 0, z, 0.14, 6, 0.14, '#e9ebee')
  for (let i = 0; i < 4; i++) k.b.add(new THREE.CylinderGeometry(0.42 - i * 0.07, 0.48 - i * 0.07, 0.7, 9, 1, true), i % 2 ? '#ffffff' : '#e8642a', place(x + 0.5 + i * 0.68, 5.8 - i * 0.08, z, 0, 0, Math.PI / 2 + 0.1))
  L.post(x, z, 0.2)
}
/** A small helicopter on its skids, looking along `at`. */
export function chopper(b: Blocks, t: Blocks, at: Here, hue: string) {
  b.on('paint').finish(0.3, 0.3)
  at.add(b, new THREE.SphereGeometry(1, 14, 10), hue, 0.6, 0, 1.6, 0, 0, 0, 2.2, 1.15, 1.1).add(b, new THREE.CylinderGeometry(0.14, 0.42, 4.6, 8), hue, -3.4, 0, 1.9, 0, 0, Math.PI / 2 - 0.04)
  at.box(b, -5.5, 0, 1.7, 0.7, 1.5, 0.08, '#f2f2f2').box(b, -5.2, 0, 1.9, 0.5, 0.06, 1.6, '#f2f2f2').box(b, 0.2, 0, 2.6, 1.6, 0.45, 0.8, hue)
  at.add(b.finish(0.08, 0.5), new THREE.SphereGeometry(1, 12, 8), '#1a2a38', 1.35, 0, 1.72, 0, 0, 0, 1.55, 0.95, 1.02)
  b.finish(0.4, 0.6)
  for (const l of [-1, 1]) at.box(b, 0.3, l * 1.05, 0.05, 3.8, 0.1, 0.1, '#2f3236').box(t.on('paint').finish(0.4, 0.6), 1.2, l * 0.9, 0.1, 0.07, 0.9, 0.07, '#2f3236').box(t, -0.7, l * 0.9, 0.1, 0.07, 0.9, 0.07, '#2f3236')
  at.box(b, 0.2, 0, 3.05, 0.16, 0.5, 0.16, '#2f3236').box(b, 0.2, 0, 3.5, 9.2, 0.05, 0.26, '#2a2c30', 0.7).box(b, 0.2, 0, 3.52, 0.26, 0.05, 9.2, '#2a2c30', 0.7)
}

/* ---------- the airport ---------- */

/** An airliner about forty metres long, nose towards +z, wheels on the ground. */
/** With `tint` everything but the tail, the engines and the stripe keeps its own colour however the whole is dyed. */
export function airliner(b: Blocks, tail: string, at = new THREE.Matrix4(), tint = false) {
  const white = '#eef0f2'
  b.on('paint')
  const put = (g: THREE.BufferGeometry, color: string, m: THREE.Matrix4) => {
    if (glow === 0) b.finish(rough, metal, tint && color !== tail ? -1 : 0)
    b.add(g, color, new THREE.Matrix4().multiplyMatrices(at, m))
  }
  let [rough, metal, glow] = [0.3, 0.35, 0]
  const finish = (r: number, m: number, g = 0) => {
    ;[rough, metal, glow] = [r, m, g]
    b.finish(r, m, g)
  }
  finish(0.3, 0.35)
  put(new THREE.CylinderGeometry(2.1, 2.1, 28, 14), white, place(0, 4.6, 0, Math.PI / 2))
  put(new THREE.SphereGeometry(2.1, 14, 10), white, place(0, 4.6, 14, 0, 0, 0, 1, 1, 2.1))
  put(new THREE.ConeGeometry(2.1, 11, 14), white, place(0, 4.9, -19.4, -Math.PI / 2))
  for (const s of [-1, 1]) {
    put(new THREE.BoxGeometry(17, 0.35, 4.2), '#c9ced4', place(s * 9.5, 4, -1.4, 0, s * 0.42, s * 0.07))
    put(new THREE.BoxGeometry(0.2, 1.5, 1.3), tail, place(s * 17.4, 5.2, -5, 0, 0, s * -0.2))
    put(new THREE.CylinderGeometry(1.1, 0.95, 4.4, 12), tail, place(s * 7, 2.7, 0.4, Math.PI / 2))
    put(new THREE.CircleGeometry(0.98, 12), '#2f3236', place(s * 7, 2.7, 2.62))
    put(new THREE.BoxGeometry(6.5, 0.25, 2.2), '#c9ced4', place(s * 4, 5.2, -21, 0, s * 0.4))
    put(new THREE.BoxGeometry(0.5, 2.6, 0.5), '#3a3d44', place(s * 2.4, 1.3, -2))
    put(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 12), '#17171a', place(s * 2.4, 0.75, -2, 0, 0, Math.PI / 2))
  }
  put(new THREE.BoxGeometry(0.4, 8, 4.6), tail, place(0, 9.6, -20.4, -0.55))
  put(new THREE.BoxGeometry(0.4, 2.4, 0.4), '#3a3d44', place(0, 1.6, 11))
  put(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 10), '#17171a', place(0, 0.55, 11, 0, 0, Math.PI / 2))
  finish(0.2, 0.2, tint ? 0 : 1.4)
  for (const s of [-1, 1]) for (let z = -11; z <= 11; z += 1.25) put(new THREE.PlaneGeometry(0.42, 0.5), tint ? '#26323d' : '#ffe0a0', place(s * 2.09, 5.1, z, 0, (s * Math.PI) / 2))
  finish(0.1, 0.4)
  put(new THREE.BoxGeometry(2.4, 0.7, 1.4), '#12181f', place(0, 5.6, 15.9, -0.5))
  finish(0.35, 0.3)
  for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.08, 0.3, 26), tail, place(s * 2.1, 3.9, 0))
}

/** Terminal 2, with its white canopy on splayed columns. */
const T2 = { x: 147, z: -680, w: 40, d: 150, h: 13 }
/** Down the middle of the runway. */
export const RUNWAY = 40

export function airport(k: Site) {
  const { b, t } = k
  const { x, z, w, d, h } = T2
  const east = x + w / 2
  k.floor('grass', { x1: 11.6, x2: 169, z1: -899, z2: -451 }, '#a5b878', 0.13)

  /* tarmac */
  for (let v = -896; v < -454; v += 26) k.floor('asphalt', { x1: 24, x2: 72.4, z1: v, z2: Math.min(-454, v + 26) }, '#ffffff', 0.15)
  for (let v = -868; v < -488; v += 38) k.floor('asphalt', { x1: 72, x2: x - w / 2, z1: v, z2: Math.min(-488, v + 38) }, '#dcdcdc', 0.145)
  for (const v of [-850, -680, -510]) k.floor('asphalt', { x1: 71, x2: 73, z1: v - 9, z2: v + 9 }, '#dcdcdc', 0.147)
  for (let at = -870; at < -478; at += 16) k.mark(RUNWAY, at, 0.8, 8, '#f2f2f2', 0.16)
  for (const at of [-886, -464]) for (let o = -12; o <= 12; o += 3) k.mark(RUNWAY + o, at, 1.4, 10, '#f2f2f2', 0.16)
  k.sign(['27'], RUNWAY, 0.2, -476, S, 4, 4)
  for (let at = -790; at < -505; at += 5) k.mark(RUNWAY + 20, at, 0.2, 3.6, '#f0bb22', 0.16)
  b.on('paint').finish(0.3, 0, 5)
  for (let at = -894; at < -455; at += 14) for (const o of [24.4, 55.8]) b.box(o, 0.1, at, 0.3, 0.25, 0.3, at < -860 || at > -490 ? '#7dff9a' : '#fff3c9')
  for (let at = -866; at < -488; at += 12) for (const o of [71.6]) b.box(o, 0.1, at, 0.24, 0.22, 0.24, '#4a8cff')

  /* the terminal */
  b.on('paint').finish(0.08, 0.4, 0.7).box(x, 0, z, w, h, d, '#a9c8da')
  b.finish(0.4, 0.5)
  for (let v = -d / 2; v <= d / 2; v += 5) b.box(east + 0.05, 0, z + v, 0.14, h, 0.2, '#e7e9ec').box(x - w / 2 - 0.05, 0, z + v, 0.14, h, 0.2, '#e7e9ec')
  for (const y of [4.3, 8.6]) b.box(east + 0.06, y, z, 0.14, 0.3, d, '#e7e9ec').box(x - w / 2 - 0.06, y, z, 0.14, 0.3, d, '#e7e9ec')
  b.finish(0.55, 0.1).box(x + 5, h, z, w + 18, 1.2, d + 8, '#f4efe6')
  for (let v = -d / 2; v <= d / 2; v += 7.5) b.box(x + 5, h + 1.2, z + v, w + 14, 0.35, 0.5, '#e4ddd0')
  for (let u = -14; u <= 24; u += 9.5) for (let v = -d / 2 + 3.7; v < d / 2; v += 7.5) b.on('paint').finish(0.12, 0.5, 0.25).box(x + u, h + 1.2, z + v, 5.2, 0.24, 4.6, '#8fb6c8')
  for (let v = -d / 2 + 6; v < d / 2; v += 10) {
    b.finish(0.4, 0, 1.2)
    for (let o = -12; o <= 26; o += 9.5) b.box(x + o, h - 0.06, z + v, 4, 0.06, 4, '#ffd99a')
    // peacock feathers, spread to hold the roof up
    b.finish(0.55, 0.1).add(new THREE.CylinderGeometry(2.9, 0.45, h, 8), '#f4efe6', place(east + 8, h / 2, z + v))
    L.post(east + 8, z + v, 0.6)
  }
  k.sign(['छत्रपती शिवाजी महाराज आंतरराष्ट्रीय विमानतळ', 'MUMBAI AIRPORT · TERMINAL 2'], east + 13.2, h + 0.7, z, E, 30, 3.6, '#1b2c44', '#ffffff', b, 0.2)
  for (const [v, name, says] of [[-45, 'DEPARTURES', 'प्रस्थान'], [45, 'ARRIVALS', 'आगमन']] as const) k.sign([says, name], east + 0.5, 6.4, z + v, E, 12, 1.9, '#14202b', '#ffd07a')
  L.solid({ x, z, w, d, h })
  // kerb, trolleys, the queue of black and yellow taxis, and everybody saying goodbye
  k.floor('asphalt', { x1: 175.6, x2: 186, z1: -752, z2: -608 }, '#ffffff', 0.125)
  for (let v = -750; v < -610; v += 6) k.mark(181, v, 0.14, 3, '#f0bb22', 0.135)
  for (let v = -742; v < -616; v += 5.6) if (k.r() < 0.72) k.put(k.pick(['taxi', 'taxi', 'car', 'hatch'] as const), 177.2, v, N)
  for (const v of [-734, -702, -664, -630]) {
    for (let i = 0; i < 6; i++) t.on('paint').finish(0.3, 0.7).box(east + 2, 0.3, v + i * 0.42, 1, 0.08, 0.5, '#c9ccd0').box(east + 1.5, 0.3, v + i * 0.42, 0.06, 0.8, 0.5, '#c9ccd0')
    L.solid({ x: east + 2, z: v + 1, w: 1.2, d: 2.8, h: 1 })
  }
  k.mill({ x1: east + 3.4, x2: east + 6.8, z1: -748, z2: -612 }, 30, ['stand', 'call', 'text', 'hail', 'stand'])
  for (const v of [-690, -655]) {
    k.stay(east + 4.4, v, W, 'stand', MAN)
    k.sign(['MR IYER'], east + 4.05, 1.45, v, W, 0.8, 0.45, '#ffffff', '#222222', k.s)
  }
  k.stay(east + 7, -704, E, 'direct', COP)

  /* what goes on the other side of the glass; the planes themselves come and go, in flights.ts */
  for (const v of [-740, -700, -660, -620]) {
    for (let u = 84; u < 118; u += 5) k.mark(u, v, 3.4, 0.22, '#f0bb22', 0.16)
    b.on('paint').finish(0.4, 0.3).add(new THREE.BoxGeometry(13.6, 2.8, 2.8), '#d8dee2', place(122.6, 5.2, v + 4.4, 0, 0.2)).box(116.6, 3.7, v + 3.4, 3, 3.2, 3.4, '#aab4ba').box(121, 0, v + 4.2, 0.9, 3.9, 0.9, '#8d9096')
    // baggage on the move
    for (let i = 0; i < 4; i++) t.on('paint').finish(0.5, 0.2).box(108 + i * 2.6, 0.35, v - 13.6, 2.2, 1.5, 1.5, i ? ['#c98a3a', '#3a6fa8', '#8d9096'][i % 3] : '#f1b21c')
    k.stay(119, v - 4, W, 'direct', LAD)
  }
  // parked further out, waiting for a stand
  const parked = (x: number, z: number, yaw: number, hue: string, ink: string, name: string) => {
    airliner(b, hue, place(x, 0.05, z, 0, yaw))
    const at = new Here(x, z, (Math.PI / 2) - yaw)
    for (const s of [-1, 1]) {
      const p = at.at(6, s * 1.9)
      k.sign([name], p.x, 6.05, p.z, at.a + s * (Math.PI / 2), 8, 0.8, '#eef0f2', ink)
    }
  }
  parked(103, -823, 2.2, '#10295a', '#10295a', 'SINGAPORE AIRLINES')
  parked(103, -546, 0.9, '#1d2f6f', '#1d2f6f', 'BRITISH AIRWAYS')
  b.on('paint').finish(0.4, 0.2).box(118, 0.4, -526, 8, 2.6, 2.5, '#f1b21c').box(110, 0.4, -828, 8.6, 2.8, 2.6, '#e9ebee').box(110, 1.6, -828, 8.7, 1, 2.62, '#1a2a38')

  // the control tower
  b.on('plaster').add(new THREE.CylinderGeometry(2.2, 3.4, 40, 14), '#e9e2d6', place(136, 20, -560)).add(new THREE.CylinderGeometry(5.2, 3, 4, 14), '#f4efe6', place(136, 42, -560))
  b.on('paint').finish(0.1, 0.5, 0.8).add(new THREE.CylinderGeometry(5, 4.4, 2.6, 14), '#7fd0c8', place(136, 45, -560))
  b.finish(0.4, 0.5).add(new THREE.CylinderGeometry(5.6, 5.6, 0.5, 14), '#f4efe6', place(136, 46.5, -560)).box(136, 46.7, -560, 0.18, 6, 0.18, '#777b83')
  b.finish(0.3, 0, 6).box(136, 52.7, -560, 0.4, 0.4, 0.4, '#ff3322')
  for (let y = 6; y < 38; y += 6) b.on('paint').finish(0.7).add(new THREE.CylinderGeometry(3.5 - y * 0.03, 3.53 - y * 0.03, 0.4, 14), '#c23b2e', place(136, y, -560))

  // hangars to the north, cargo and the fire engines to the south
  for (const v of [-878, -842]) {
    shed(k, new Here(147, v, W), 38, 32, 15, v < -860 ? '#c7d2d8' : '#b7c4cc', ['एअर इंजिनिअरिंग', v < -860 ? 'HANGAR 2' : 'HANGAR 1'])
  }
  parked(108, -866, (Math.PI / 2) + 0.1, '#5c0632', '#5c0632', 'QATAR AIRWAYS')
  for (const v of [-798, -778]) tank(k, 154, v, 9, '#e6e8ea')
  b.on('paint').finish(0.4, 0.3)
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(5, 5, 7, 18), '#eceff0', place(140 + (i % 2) * 13, 3.5, -816 + Math.floor(i / 2) * 13)).add(new THREE.TorusGeometry(5.05, 0.12, 4, 20).rotateX(N), '#2b6c9e', place(140 + (i % 2) * 13, 5.6, -816 + Math.floor(i / 2) * 13))
  shed(k, new Here(142, -512, W), 32, 40, 11, '#d6c7ae', ['मालवाहू टर्मिनल', 'AIR CARGO COMPLEX'])
  for (let i = 0; i < 26; i++) k.put('crate', 100 + (i % 4) * 6.4, -478 + Math.floor(i / 8) * 2.9, E, { y: 0.14 + (Math.floor(i / 4) % 2) * 2.62, tone: k.pick(['#b5482f', '#2f6b8f', '#4f7a4a', '#c98a2b', '#8d9096']) })
  shed(k, new Here(120, -590, W), 10, 26, 6, '#c23b2e', ['अग्निशमन', 'AIRPORT FIRE STATION'])
  for (const v of [-598, -590, -582]) b.on('paint').finish(0.35, 0.2).box(110, 0.5, v, 7.6, 2.6, 2.5, '#d6281e').box(107, 0.6, v, 1.8, 2.2, 2.52, '#f2f2f2').box(111, 3.1, v, 5.4, 0.2, 0.5, '#e9ebee')
  windsock(k, 22, -480)
  windsock(k, 22, -872)
  for (const [u, v] of [[18, -500], [20, -560], [17, -640], [21, -720], [18, -800], [17, -690], [18, -860]]) for (let i = 0; i < 3; i++) k.put('bush', u + k.between(-3, 3), v + k.between(-9, 9), undefined, { soft: true, s: k.between(0.8, 1.6) })

  /* its walls */
  const tone = '#cfc9bd'
  for (const [x1, z1, x2, z2] of [[10.7, -450.3, 10.7, -900], [11, -900.3, 170, -900.3], [169.5, -899, 169.5, -755], [169.5, -605, 169.5, -450], [170, -450.3, 11, -450.3]]) {
    const line = even([{ x: x1, z: z1 }, { x: x2, z: z2 }], 40)
    k.wall(line, 2.6, tone)
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]]
      const n = Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 3)
      for (let j = 0; j < n; j++) t.on('paint').finish(0.6, 0.4).box(p.x + ((q.x - p.x) * j) / n, 2.6, p.z + ((q.z - p.z) * j) / n, 0.05, 0.8, 0.05, '#4a4d54')
      for (const y of [2.9, 3.15, 3.38]) t.box((p.x + q.x) / 2, y, (p.z + q.z) / 2, Math.hypot(q.x - p.x, q.z - p.z), 0.02, 0.02, '#6a6d74', Math.atan2(q.z - p.z, q.x - p.x))
    }
  }

  /* between the wall and the highway */
  const strip = (z1: number, z2: number) => ({ x1: 171, x2: 186.4, z1, z2 })
  hotel(k, new Here(177.6, -588, S), 13, 34, 'TRANSIT INN', '#eef2f4', '#3a6fa8')
  // you could smell the biscuits from the train
  shed(k, new Here(177.4, -548, E), 12, 34, 9, '#e9d3a4', ['ग्लुकोज बिस्किट', 'BISCUIT FACTORY'])
  b.on('plaster').add(new THREE.CylinderGeometry(0.9, 1.5, 24, 12), '#b5694a', place(174, 12, -527.6)).add(new THREE.CylinderGeometry(0.95, 0.95, 1.2, 12), '#f2ece0', place(174, 21, -527.6))
  L.solid({ x: 174, z: -527.6, w: 3, d: 3, h: 20 })
  for (let i = 0; i < 3; i++) k.put('truck', 181.4, -522 + i * 7.4, N)
  k.society(177.6, -491, 12, 14, 17, 5, 'विलेपार्ले CHS', E)
  k.society(177.6, -471, 12, 14, 20.2, 1, '', E)
  garden(k, strip(-462, -447), { trees: 4, middle: 'none' })
  hoarding(k, new Here(180, -507.6, S), 6, 12, 6, 4)
  carPark(k, strip(-792, -757), N, 0.85, ['taxi', 'auto', 'car'])
  k.sign(['टॅक्सी थांबा', 'PREPAID TAXI STAND'], 187.2, 3.6, -774, E, 8, 1.3, '#f1b21c', '#17181c', b, 0.14)
  for (const o of [-3, 3]) b.on('paint').finish(0.5, 0.3).box(187.1, 0, -774 + o, 0.14, 3, 0.14, '#4a4d54')
  k.house(178, -801, 13, 13, 16, 'block', true)
  k.house(178, -815, 13, 13, 22, 'deco', true)
  hotel(k, new Here(177.6, -838, S), 13, 40, 'RUNWAY VIEW', '#f8ecd8', '#b3452f')
  k.house(178, -864, 13, 15, 19, 'block', true)
  k.house(178, -880, 13, 15, 14, 'deco', true)
  garden(k, strip(-904, -889), { trees: 4, middle: 'none' })
  busStop(k, new Here(186.6, -598, E), 'AIRPORT · 312, 321')
  kerbside(k, block('airport'), { trees: ['palm', 'tree', 'rain'], each: 11, carts: 40, park: ['auto', 'taxi'] })
}
