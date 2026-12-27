import * as THREE from 'three'
import { place } from '../shared/models'
import { BATTER, COP, DOG, GIRL, LAD, MAN, STUDENT } from './crowd'
import * as L from './land'
import { bunting, busStop, carPark, church, cottage, fountain, garden, glass, hoarding, hotel, mosque, playground, pump, school, shed, tank, temple } from './props'
import { kerbside } from './roads'
import { ADVERTS, FILMS } from './signs'
import { Here, type Site } from './site'

/* East of the highway: the glass offices of BKC, the mall, and Andheri, which makes and mends everything. */

const [N, S, E, W] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!

export function bkc(k: Site) {
  grounds(k)
  offices(k)
  bullet(k)
  mall(k)
}
export function andheri(k: Site) {
  marol(k)
  sahar(k)
  midc(k)
  seepz(k)
}

/* ---------- Bandra Kurla Complex ---------- */

/** The open ground where every big concert in the city is held, and the hall next to it. */
function grounds(k: Site) {
  const { b, t, s } = k
  const p = L.plot('bkc-south', 3.6)
  k.floor('paving', p, '#c9c0b4', 0.12)
  const field = { x1: 232, x2: 302, z1: -314, z2: -272 }
  k.floor('grass', field, '#a9b872', 0.135)
  k.compound({ ...field, x1: 230, x2: 304, z1: -316 }, [['w', 0.5, 9, ['एमएमआरडीए मैदान', 'BKC EXHIBITION GROUNDS']], ['n', 0.3, 7]], '#d8d0c4', 'words', 2)

  // the stage
  const at = new Here(293, -293, W)
  at.box(b.on('paint').finish(0.7), 0, 0, 0, 12, 1.5, 24, '#1b1c22').box(b, -3.4, 0, 1.5, 0.4, 9, 19, '#111218')
  const shade = ['#ff4f8b', '#ffb02e', '#39c6ff', '#8a5bff', '#46e0a0']
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) at.box(b.finish(0.4, 0, 1.8), -3.16, (i - 4) * 2, 2.2 + j * 2, 0.06, 1.9, 1.9, shade[(i * 2 + j * 3 + (i > 4 ? 1 : 0)) % 5])
  b.finish(0.5, 0.6)
  for (const l of [-12, 12]) for (const f of [-4, 5]) for (let q = 0; q < 4; q++) at.box(b, f + (q % 2 ? 0.35 : -0.35), l + (q > 1 ? 0.35 : -0.35), 0, 0.1, 12.6, 0.1, '#8d9096')
  for (const l of [-12, 12]) for (let y = 1; y < 12.6; y += 1.2) at.box(t.on('paint').finish(0.5, 0.6), 5, l, y, 0.8, 0.07, 0.8, '#8d9096').box(t, -4, l, y, 0.8, 0.07, 0.8, '#8d9096')
  at.box(b, 0.5, 0, 12.4, 11, 0.7, 26, '#3a3d44').box(b, 0.5, 0, 13.1, 12, 0.14, 27, '#1b1c22')
  for (const l of [-9.4, 9.4]) for (let y = 0; y < 6; y++) at.box(b.finish(0.9), 5.6 - y * 0.12, l, 2.2 + y * 1.1, 1.5, 1.04, 3, y % 2 ? '#17181c' : '#22242a')
  for (let i = 0; i < 12; i++) at.box(t.finish(0.3, 0, 5), 5.6, (i - 5.5) * 1.9, 12.1, 0.36, 0.3, 0.36, shade[i % 5])
  const p1 = at.at(6.2, 0)
  k.sign(['मुंबई संगीत महोत्सव', 'MUMBAI MUSIC FESTIVAL'], p1.x, 11.2, p1.z, W, 16, 1.9, '#17181c', '#ffd35c', b)
  at.block(0, 0, 12, 24, 3)
  for (const [l, body, act] of [[0, GIRL, 'call'], [-3.4, LAD, 'jump'], [3.4, STUDENT, 'talk'], [6.4, MAN, 'serve']] as const) k.stay(at.at(3.4, l).x, at.at(3.4, l).z, W, act, body, 0, 1.4)
  at.box(b.on('paint').finish(0.4, 0.4), -0.6, -6.4, 1.5, 1.4, 1, 2.2, '#c23b2e').add(b, new THREE.CylinderGeometry(0.5, 0.5, 0.4, 14).rotateX(Math.PI / 2), '#e9e4da', -0.4, 6.6, 2.1)
  // the front rows are jumping, the back rows are buying vada pav
  for (let i = 0; i < 74; i++) {
    const f = 8.6 + (i % 13) * 1.75 + k.r() * 0.7
    const q = at.at(f, (Math.floor(i / 13) - 2.6) * 3.1 + k.between(-1, 1))
    k.stay(q.x, q.z, E + k.between(-0.2, 0.2), f < 20 ? k.pick(['jump', 'photo', 'hail', 'jump', 'photo'] as const) : k.pick(['stand', 'photo', 'hail', 'sip'] as const))
  }
  bunting(k, 262, -313, 262, -274, 7)
  bunting(k, 248, -313, 248, -274, 7)
  for (const x of [248, 262]) for (const z of [-313, -274]) b.on('paint').finish(0.6).box(x, 0, z, 0.16, 7.2, 0.16, '#8a8f99')
  for (const [i, z] of [-309, -302, -284, -277].entries()) {
    // food trucks
    const v = new Here(237, z, E)
    const hue = ['#e8432f', '#2b8fc0', '#3f9a58', '#e8921c'][i]
    v.box(b.on('paint').finish(0.4, 0.1), 0, 0, 0.55, 2.4, 2.4, 5.4, hue).box(b, 0, -3.3, 0.5, 2.2, 1.7, 1.4, '#f2ece0').box(b, 1.9, 0.4, 2.7, 1.6, 0.08, 3.6, '#fff1d6').box(b.finish(0.5, 0, 1), 1.22, 0.4, 1.6, 0.05, 1.1, 3.2, '#ffdf9a').block(0, -0.7, 2.5, 7, 3)
    for (const l of [-3.2, 1.8]) for (const f of [-1, 1]) v.add(b.finish(0.8), new THREE.CylinderGeometry(0.45, 0.45, 0.3, 12).rotateX(Math.PI / 2), '#17171a', f, l, 0.45, 0, Math.PI / 2)
    const q = v.at(1.26, 0.4)
    k.sign([['BURGER BHAU', 'MOMO MANIA', 'DOSA ON WHEELS', 'FRANKIE WALA'][i]], q.x, 3.3, q.z, E, 4.4, 0.7, hue, '#fff6d8')
    k.stay(v.at(2.6, 0).x, v.at(2.6, 0).z, W, 'stand')
    k.stay(v.at(2.6, 1.2).x, v.at(2.6, 1.2).z, W, 'text')
  }
  k.stay(231, -300, W, 'stand', COP)

  // the convention centre, with fountains that dance after dark
  glass(k, 331, -296, 36, 30, 17, '#cfe0f0', { name: 'BKC CONVENTION CENTRE', slant: 2 })
  fountain(k, 325, -273.6, 4)
  fountain(k, 340, -273.6, 3)
  for (const x of [309, 316, 333, 348]) k.put('palm', x, -270.4)
  k.mill({ x1: 308, x2: 350, z1: -279.4, z2: -277.8 }, 8)
  // mangroves, and the walk beside them
  for (let x = 224; x < 354; x += 2.6) k.put('mangrove', x + k.r() * 2, -259.4 + k.r() * 2.2, undefined, { y: -1.6, s: k.between(0.8, 1.25), soft: true })
  k.floor('sand', { x1: 226, x2: 352, z1: -268.4, z2: -265.4 }, '#b4603c', 0.14)
  for (let x = 230; x < 350; x += 13) {
    k.put(k.pick(['bench', 'bench', 'lamp'] as const), x, -270, S)
    if (k.r() < 0.4) k.stay(x + 4, -267, k.r() < 0.5 ? E : W, 'stand')
  }
  hoarding(k, new Here(224.6, -268, W), 6, 12, 6, 4)
  busStop(k, new Here(262, -318.6, N), 'BKC GROUNDS · 303, 310')
  kerbside(k, block('bkc-south'), { trees: ['rain', 'mast', 'tree'], each: 9, carts: 40 })
}

/** Glass on every side, and a queue for tea at the bottom of all of it. */
function offices(k: Site) {
  const { b, t } = k
  const p = L.plot('bkc-west')
  k.floor('paving', p, '#cdc6bc', 0.12)
  const towers: [number, number, number, number, number, string, Parameters<typeof glass>[7]][] = [
    [238.4, -357, 22, 21, 66, '#c8dcf0', { name: 'MITHI BANK', fins: '#e9ecef' }],
    [266, -356.4, 21, 20, 88, '#bfe0dc', { round: 4, name: 'LAHAR TOWER' }],
    [237.4, -390, 19, 24, 58, '#d8dcf0', { name: 'DIAMOND BOURSE', fins: '#d9b46a' }],
    [268, -391, 19, 22, 104, '#cfe4f4', { slant: 9, name: 'AAKASH TELECOM' }],
    [239, -428, 23, 24, 74, '#e8dcc8', { fins: '#8a6a4a', name: 'NIRMAN GROUP' }],
    [268, -429, 19, 22, 52, '#d0e8dc', { round: 3 }],
  ]
  for (const [x, z, w, d, h, hue, o] of towers) glass(k, x, z, w, d, h, hue, o)
  fountain(k, 253, -409, 4.6)
  // where every company in the building eats lunch
  for (let i = 0; i < 6; i++) k.put('parasol', 249 + (i % 3) * 4, -375 + Math.floor(i / 3) * 4, undefined, { tone: k.pick(['#e8432f', '#f1b21c', '#2b8fc0', '#ffffff']) })
  k.sign(['खाऊ गल्ली', 'KHAU GALLI'], 253, 4.4, -368, S, 5, 1.3, '#c9573c', '#fff1cc', b, 0.14)
  for (const o of [-2.4, 2.4]) b.on('paint').finish(0.6).box(253 + o, 0, -368.2, 0.14, 5, 0.14, '#4a4d54')
  k.mill({ x1: 247.5, x2: 259, z1: -377, z2: -369 }, 12, ['sip', 'stand', 'text', 'call'])
  k.mill({ x1: 246, x2: 260, z1: -404, z2: -380 }, 10, ['call', 'text', 'stand', 'call'])
  k.mill({ x1: 251, x2: 258, z1: -442, z2: -416 }, 6, ['call', 'text'])
  for (let z = -440; z < -346; z += 11.5) for (const x of [252, 257]) if (Math.abs(z + 409) > 7 && Math.abs(z + 372) > 7) k.put(k.pick(['tree', 'mast', 'rain'] as const), x, z, undefined, { s: 0.8 })
  // blocks of granite with the letters on them
  k.sign(['BKC'], 228.4, 1.7, -374, W, 6, 2.4, '#e9ecef', '#1b3f73', b, 0.5)
  k.sign(['वांद्रे-कुर्ला संकुल'], 228.4, 3.5, -374, W, 6, 0.8, '#1b3f73', '#ffffff', b, 0.3)
  for (const [z, i] of [[-406, 1], [-441, 5]]) hoarding(k, new Here(226.4, z, W), 5, 10, 5, i)
  t.on('plaster')
  busStop(k, new Here(281.4, -374, E), 'BKC · 303, 310, 317')
  kerbside(k, block('bkc-west'), { trees: ['rain', 'mast'], each: 8, carts: 26, park: ['car', 'taxi'] })
}

/** More offices, and the hole in the ground that will one day be a bullet train. */
function bullet(k: Site) {
  const { b, t } = k
  const p = L.plot('bkc-east')
  k.floor('paving', p, '#cdc6bc', 0.12)
  glass(k, 313, -356.6, 21, 21, 70, '#d2e0ea', { name: 'SWARAJ INSURANCE', fins: '#c9ccd0' })
  glass(k, 340, -357, 19, 22, 46, '#e6dcc6', { round: 3 })
  glass(k, 313, -386, 20, 20, 94, '#bcd4ec', { slant: 7, name: 'INDUS SOFTWARE' })
  garden(k, { x1: 328, x2: 351, z1: -396, z2: -374 }, { trees: 7, middle: 'fountain' })
  // the site
  const [x1, x2, z1, z2] = [303, 350, -441, -404]
  k.floor('sand', { x1, x2, z1, z2 }, '#a67a55', 0.13)
  const pit = { x1: 311, x2: 343, z1: -434, z2: -412 }
  k.floor('plaster', pit, '#4a3a2e', 0.14)
  for (const [x, z, w, d] of [[327, pit.z1, 32, 1], [327, pit.z2, 32, 1], [pit.x1, -423, 1, 22], [pit.x2, -423, 1, 22]]) b.on('plaster').box(x, 0, z, w, 1, d, '#c9c2b6')
  for (let x = 314; x < 342; x += 4) b.on('paint').finish(0.7).box(x, 0.5, -423, 0.5, 0.5, 21, '#c23b2e')
  L.solid({ x: 327, z: -423, w: 33, d: 23, h: 1 })
  for (let x = x1; x <= x2; x += 2.44) for (const z of [z1 - 0.6, z2 + 0.6]) if (Math.abs(x - 306) > 3 || z < -420) k.put('barricade', x, z, z < -420 ? N : S)
  for (let z = z1 + 1; z <= z2 - 1; z += 2.44) for (const x of [x1 - 0.6, x2 + 0.6]) k.put('barricade', x, z, x < 310 ? W : E)
  crane(k, 306.4, -431, 44, 0.5, 32)
  crane(k, 347, -410, 34, 2.6, 26)
  for (const [x, z, a] of [[306.5, -411, S], [346, -436, N]]) k.put('truck', x, z, a, { tone: '#e0932f' })
  for (let i = 0; i < 9; i++) b.on('paint').finish(0.6, 0.5).add(new THREE.CylinderGeometry(0.12, 0.12, 9, 6).rotateZ(Math.PI / 2), '#8a4a30', place(333 + (i % 3) * 0.3, 0.3 + Math.floor(i / 3) * 0.26, -438))
  k.sign(['मुंबई – अहमदाबाद अतिजलद रेल्वे', 'BULLET TRAIN · WORK IN PROGRESS'], 327, 4.2, z2 + 0.9, S, 15, 2.2, '#1d5fa8', '#ffffff', b, 0.16)
  for (const o of [-6, 6]) b.on('paint').finish(0.6).box(327 + o, 0, z2 + 0.8, 0.2, 5.3, 0.2, '#4a4d54')
  for (const [x, z] of [[309, -414], [345, -431], [344, -414], [309, -437]]) k.stay(x, z, k.r() * 6, k.pick(['direct', 'stand', 'call'] as const), LAD)
  t.on('plaster')
  kerbside(k, block('bkc-east'), { trees: ['rain', 'mast'], each: 9, carts: 34, park: ['taxi'] })
}
/** A tower crane, `h` metres to the cab, swung round to `a`. */
export function crane(k: Site, x: number, z: number, h: number, a: number, reach = 30) {
  const { b, t } = k
  const at = new Here(x, z, a)
  b.on('paint').finish(0.5, 0.4)
  for (const [u, v] of [[-0.7, -0.7], [-0.7, 0.7], [0.7, -0.7], [0.7, 0.7]]) at.box(b, u, v, 0, 0.16, h + 5, 0.16, '#f1b21c')
  for (let y = 1; y < h; y += 1.6) at.box(t.on('paint').finish(0.5, 0.4), 0, -0.7, y, 1.9, 0.1, 0.1, '#f1b21c').box(t, 0, 0.7, y, 1.9, 0.1, 0.1, '#f1b21c').box(t, -0.7, 0, y + 0.8, 0.1, 0.1, 1.9, '#f1b21c').box(t, 0.7, 0, y + 0.8, 0.1, 0.1, 1.9, '#f1b21c')
  for (const [l, y] of [[-0.5, h + 1], [0.5, h + 1], [0, h + 2.1]]) at.box(b, reach / 2 - 4, l, y, reach + 9, 0.14, 0.14, '#f1b21c')
  for (let f = -8; f < reach; f += 1.6) at.box(t, f, 0, h + 1, 0.08, 1.15, 0.9, '#f1b21c')
  at.box(b, -7.4, 0, h - 0.8, 2.6, 2, 1.6, '#8d9096').box(b.finish(0.2, 0.3, 0.3), 1.4, 1, h - 0.6, 1.8, 1.7, 1.4, '#9fc4d4').box(b.finish(0.5, 0.4), reach - 5, 0, h - 11, 0.05, 12, 0.05, '#2a2b30').box(b, reach - 5, 0, h - 12.6, 0.9, 1.5, 0.9, '#c9862a')
  at.block(0, 0, 2, 2, 6)
}

/* ---------- the mall ---------- */

const MALL = { x: 298, z: -505, w: 84, d: 72, h: 17 }
function mall(k: Site) {
  const { b, t } = k
  const { x, z, w, d, h } = MALL
  const face = x - w / 2
  k.floor('paving', L.plot('mall', 3.6), '#c4bcb2', 0.12)
  b.on('plaster').box(x, 0, z, w, h, d, '#e9dfd2').box(x, h, z, w + 1.6, 0.8, d + 1.6, '#c9563a')
  L.solid({ x, z, w, d, h })
  b.on('paint').finish(0.08, 0.5, 0.25).box(face - 0.1, 0.3, z, 0.2, 4.2, d - 8, '#46687c').box(face - 0.1, 6, z, 0.2, 7, d - 22, '#3d5e74')
  // lit shop fronts below, and floors seen through the glass above
  const shops = [['#e8a33d', 'SHOPPERS DEN'], ['#d9546a', 'SAREE SANSAR'], ['#49a6a0', 'CHAI STUDIO'], ['#efe0b0', 'BOOK DEPOT'], ['#7f6fc4', 'GAME ZONE'], ['#5fae5a', 'BIG BAZAAR WALA']]
  for (let v = -d / 2 + 8.2, i = 0; v < d / 2 - 6; v += 4.5, i++) {
    b.on('paint').finish(0.5, 0, 0.9).box(face - 0.22, 0.45, z + v, 0.04, 2.5, 3.4, '#ffe3b0')
    if (Math.abs(v) > 13) k.sign([shops[i % 6][1]], face - 0.28, 3.5, z + v, W, 3.5, 0.75, shops[i % 6][0], '#ffffff')
    for (let j = 0; j < 3; j++) t.on('paint').finish(0.8).box(face - 0.3, 0.45, z + v - 1 + j, 0.05, 1.6, 0.42, k.pick(['#c43b2f', '#2c5c8f', '#e0932f', '#8a3a72', '#3f7a5a']))
  }
  b.on('paint').finish(0.4, 0, 0.7)
  for (const y of [7.6, 10.4]) b.box(face - 0.22, y, z, 0.04, 0.5, d - 24, '#ffd996')
  b.finish(0.4, 0.5)
  for (let v = -d / 2 + 6; v <= d / 2 - 6; v += 4.5) b.box(face - 0.25, 0.3, z + v, 0.12, 4.2, 0.18, '#3a3f47')
  for (let v = -d / 2 + 13; v <= d / 2 - 13; v += 5) b.box(face - 0.25, 6, z + v, 0.12, 7, 0.14, '#3a3f47')
  b.finish(0.5, 0.2).box(face - 2.5, 4.7, z, 5, 0.35, 26, '#c9563a')
  for (const s of [-1, 1]) b.box(face - 4.6, 0, z + s * 12, 0.3, 4.7, 0.3, '#8a8f99')
  k.sign(['MITHI MALL', 'मिठी मॉल'], face - 0.4, 14.9, z, W, 22, 4, '#8c1d40', '#ffe9b0', b, 0.3)
  for (const [v, name] of [[-27, 'FOOD COURT'], [27, 'CINEMA · 9 SCREENS']] as const) k.sign([name], face - 0.4, 15.2, z + v, W, 14, 1.8, '#14202b', '#ffffff', b)
  for (const [v, i] of [[-28.5, 1], [28.5, 5]]) k.picture(k.stock.signs.advert(...ADVERTS[i]), face - 0.36, 9.6, z + v, W, 13, 6.4, b)
  // films on the side that the flyover passes
  for (let i = 0; i < 4; i++) k.picture(k.stock.signs.film(...FILMS[i]), 270 + i * 17, 9.4, z - d / 2 - 0.12, N, 10, 9, b)
  for (let i = 0; i < 3; i++) k.picture(k.stock.signs.advert(...ADVERTS[(i * 2 + 2) % 6]), 274 + i * 24, 9.6, z + d / 2 + 0.12, S, 16, 7.6, b)
  // the roof, because you can see it from the flyover
  b.on('paint').finish(0.15, 0.4, 0.3)
  for (const [u, v, r] of [[-20, 0, 9], [6, 0, 7], [26, 0, 5.4]]) b.add(new THREE.SphereGeometry(r, 18, 6, 0, Math.PI * 2, 0, 1), '#a8ccd8', place(x + u, h + 0.8 - r * 0.54, z + v))
  for (let u = -36; u <= 36; u += 6) for (const v of [-29, -23, 24, 30]) if (k.r() < 0.75) k.put('cooler', x + u, z + v, k.pick([0, Math.PI / 2]), { y: h + 0.8, soft: true })
  b.on('plaster').box(x + 34, h, z - 8, 9, 4.4, 8, '#d8cdbd').box(x - 36, h, z + 10, 7, 3.6, 7, '#d8cdbd')

  const lot = { x1: 227, x2: face - 7, z1: z - d / 2 + 2, z2: z + d / 2 - 2 }
  carPark(k, lot, N, 0.86, ['car', 'car', 'hatch', 'taxi'])
  k.ways.push({ x: 224, z: -512, r: 6 }, { x: 224, z: -496, r: 6 })
  for (let v = -d / 2 + 4; v < d / 2; v += 8) k.put('palm', face - 5.6, z + v, undefined, { s: 0.85 })
  k.mill({ x1: face - 4.4, x2: face - 1.6, z1: z - 26, z2: z + 26 }, 24, ['stand', 'text', 'call', 'sip', 'photo'])
  k.snap(face - 5, z - 4, W)
  k.stay(face - 1.4, z - 2, W, 'stand', COP)
  k.stay(face - 1.4, z + 2, W, 'hail', COP)
  // loading bays round the back
  for (const v of [-24, -8, 10, 26]) {
    b.on('paint').finish(0.6, 0.3).box(x + w / 2 + 0.1, 0.4, z + v, 0.16, 3.4, 5, '#8d9096')
    if (k.r() < 0.8) k.put('truck', 346, z + v, W, { tone: k.pick(['#e0932f', '#2b6c9e', '#c43b2f']) })
  }
  k.floor('asphalt', { x1: 340.6, x2: 352, z1: z - d / 2, z2: z + d / 2 }, '#ffffff', 0.125)
  for (let u = 258; u < 340; u += 9) for (const v of [-547.4, -466.4]) k.put(k.pick(['tree', 'rain', 'mast'] as const), u, v)
  kerbside(k, block('mall'), { trees: ['rain', 'palm', 'tree'], each: 9, carts: 24, park: ['auto', 'taxi'] })
}

/* ---------- Andheri ---------- */

function marol(k: Site) {
  const { b, s } = k
  {
    // four streets of shops with a court full of children behind them
    const p = L.plot('marol-1')
    const mid = k.round(p, { deep: 11, low: 11, high: 24, skip: 'e' })
    k.house(p.x2 - 5.5, -620.4, 11, 15.4, 19, 'deco', true)
    k.house(p.x2 - 5.5, -596, 11, 15, 16, 'block', true)
    k.gate(p.x2, -608, E, 7, ['विलेपार्ले कॉलनी', 'STATE BANK COLONY'])
    k.floor('paving', mid, '#c2ab90', 0.12)
    playground(k, new Here(mid.x1 + 7.4, -599))
    temple(k, new Here(mid.x1 + 8, -620, E), 0.55)
    for (let x = mid.x1 + 17; x < p.x2 - 12; x += 1.1) if (k.r() < 0.7) k.put(k.pick(['scooter', 'bike'] as const), x, -613.4, N + 0.2)
    k.mill({ x1: mid.x1 + 16, x2: p.x2 - 12, z1: -606, z2: -596 }, 6)
    // the box for underarm cricket is wherever the uncles are not looking
    k.stay(259, -603, W, 'bat', BATTER)
    k.stay(249, -603, E, 'bowl', LAD)
    for (const [x, z] of [[257, -598], [250, -608], [262, -608]]) k.stay(x, z, Math.atan2(-603 - z, 256 - x), 'stand', LAD)
    for (const [x, z] of [[246, -588], [260, -588], [264, -628], [250, -628]]) k.put('tree', x, z)
    kerbside(k, block('marol-1'), { each: 10, carts: 11, park: ['auto', 'scooter'], wires: true })
  }
  {
    // the biggest dried fish market in the city, which you can find with your eyes closed
    const p = L.plot('marol-2')
    k.floor('paving', p, '#b5a896', 0.12)
    const at = new Here(326, -627.4, S)
    shed(k, at, 18, 48, 7.4, '#8fb0b8', ['मरोळ मासळी बाजार', 'MAROL FISH MARKET'])
    for (let i = 0; i < 9; i++) {
      const [x, z] = [304 + i * 5.4, -615.4]
      b.on('paint').finish(0.6).box(x, 0, z, 3, 0.8, 1.3, i % 2 ? '#2b8fc0' : '#e9e4da')
      for (let j = 0; j < 12; j++) s.on('paint').finish(0.3, 0.4).add(new THREE.SphereGeometry(1, 6, 4), k.pick(['#b9c4cc', '#d8a0a0', '#8fa0b0', '#e0b8a0']), place(x - 1.2 + (j % 6) * 0.48, 0.86, z - 0.3 + Math.floor(j / 6) * 0.6, 0, k.r(), 0, 0.26, 0.05, 0.09))
      b.on('paint').finish(0.8).box(x, 2.4, z, 3.6, 0.06, 2.6, ['#2b6c9e', '#e8a01c', '#c43b2f'][i % 3])
      for (const o of [-1.6, 1.6]) b.box(x + o, 0, z - 1, 0.07, 2.4, 0.07, '#8a6a4a').box(x + o, 0, z + 1, 0.07, 2.4, 0.07, '#8a6a4a')
      k.stay(x, z - 1.2, S, 'serve', 4)
      if (k.r() < 0.7) k.stay(x + 0.7, z + 1.6, N, 'stand')
    }
    L.solid({ x: 325.6, z: -615.4, w: 47, d: 1.6, h: 1 })
    mosque(k, new Here(317, -589, W), 0.86)
    k.house(344, -583.5, 14, 13, 16, 'block', true)
    k.house(344, -599, 14, 14, 20, 'deco', true)
    k.house(303.4, -606.6, 6, 6, 8, 'block')
    k.mill({ x1: 304, x2: 334, z1: -611.6, z2: -608 }, 9, ['stand', 'call', 'stand'])
    for (const [x, z] of [[332, -580], [332, -598], [304, -580]]) k.put('tree', x, z)
    for (let i = 0; i < 3; i++) k.put('truck', 349, -624 + i * 4, W, { tone: '#2b8fc0' })
    k.stay(336, -607, W, 'stand', DOG)
    kerbside(k, block('marol-2'), { each: 11, carts: 16, park: ['auto', 'truck'], wires: true })
  }
}

function sahar(k: Site) {
  const { b, t } = k
  {
    // everybody with an early flight stays in one of these
    const p = L.plot('sahar-1')
    k.floor('paving', p, '#c6bdb0', 0.12)
    hotel(k, new Here(242, -676, W), 30, 54, 'HOTEL SKYWAY', '#eef0f2', '#8c1d40')
    glass(k, 269, -672, 18, 24, 40, '#d8e4ea', { name: 'CARGO HOUSE', round: 3 })
    hotel(k, new Here(242, -712, W), 26, 40, 'THE LAYOVER', '#f7e6cc', '#2f6b8f')
    k.house(272.5, -716.5, 12, 14, 18, 'deco', true)
    k.house(272.5, -700, 12, 14, 24, 'block', true)
    garden(k, { x1: 252, x2: 264.6, z1: -704, z2: -688 }, { trees: 4, middle: 'fountain' })
    carPark(k, { x1: 251, x2: 265, z1: -724, z2: -708 }, N, 0.9, ['taxi', 'car'])
    hoarding(k, new Here(227, -694, W), 7, 13, 6.4, 3)
    kerbside(k, block('sahar-1'), { trees: ['palm', 'rain'], each: 9, carts: 15, park: ['taxi', 'auto'], wires: true })
  }
  {
    // Sahar was a village long before it was an airport
    const p = L.plot('sahar-2')
    k.floor('paving', p, '#c9b196', 0.12)
    church(k, new Here(317.5, -704, W), 0.8, '#f2ead8', '#5f87a6', '#2f5f7a')
    k.sign(['SAHAR GAOTHAN', 'सहार गावठाण'], 303.4, 2.6, -690, W, 4.6, 1, '#1f5a7a', '#ffffff', b, 0.12)
    const homes: [number, number, number, number, number, number][] = [
      [307, -665.6, N, 6.2, 8, 2], [317, -665.8, N, 6, 8.4, 2], [327, -665.4, N, 6.4, 7.8, 1], [337, -665.6, N, 6, 8.2, 2], [347, -665.6, N, 6.2, 7.6, 3],
      [307, -677.4, S, 6, 8, 2], [317.4, -677.6, S, 6, 8, 1], [327.6, -677.4, S, 6, 8.2, 2], [337.6, -677.6, S, 6, 7.8, 2], [347.4, -677.4, S, 6, 7.4, 2],
      [335, -690.4, W, 6, 8, 2], [335, -701, W, 6, 8.4, 3], [335, -710.6, W, 6, 7.4, 2], [347, -690.4, E, 6, 8, 2], [347, -701, E, 6, 8.2, 1], [347, -711.6, E, 6, 8, 2],
    ]
    for (const [x, z, a, w, d, f] of homes) cottage(k, new Here(x, z, a), w, d, f)
    for (const [x1, x2] of [[303, 326], [326, 350]]) bunting(k, x1, -671.6, x2, -671.4, 5.4)
    k.mill({ x1: 304, x2: 350, z1: -672.8, z2: -670.4 }, 8)
    school(k, new Here(326, -721.8, N), 32, ['सहार विद्यालय', 'SAHAR SCHOOL'], '#cfe0e8', '#a33f3a')
    for (const [x, z] of [[303, -695], [341, -696], [341, -706], [303, -715]]) k.put('tree', x, z, undefined, { s: 0.9 })
    b.on('plaster').box(306, 0, -688, 1.6, 0.5, 1.6, '#d9cdb9').box(306, 0.5, -688, 0.24, 2.6, 0.24, '#ffffff').box(306, 2, -688, 0.24, 0.24, 1.2, '#ffffff')
    L.solid({ x: 306, z: -688, w: 1.6, d: 1.6, h: 2 })
    kerbside(k, block('sahar-2'), { trees: ['rain', 'tree', 'palm'], each: 9, carts: 18, park: ['scooter', 'bike'], wires: true })
  }
  t.on('plaster')
}

function midc(k: Site) {
  const { b, t } = k
  {
    const p = L.plot('midc-1')
    k.floor('paving', p, '#b9b0a4', 0.12)
    pump(k, new Here(233.4, -753.5, W), 'BHARAT FUEL', '#1f5fa8')
    shed(k, new Here(263, -757, E), 22, 28, 9, '#b9c7cc', ['प्लॉट क्र. ४२', 'PRECISION TOOLS PVT LTD'])
    shed(k, new Here(263, -790, E), 26, 32, 10.4, '#d6b48c', ['वस्त्र उद्योग', 'SUPREME GARMENTS'])
    glass(k, 236, -789, 18, 30, 34, '#cfe0dc', { name: 'ANDHERI TECH PARK', fins: '#e9ecef' })
    b.on('plaster').add(new THREE.CylinderGeometry(0.9, 1.6, 30, 12), '#a8563c', place(272, 15, -773.6))
    for (const y of [22, 26]) b.add(new THREE.CylinderGeometry(1.2 - (y - 22) * 0.02, 1.22 - (y - 22) * 0.02, 1.4, 12), '#f2ece0', place(272, y, -773.6))
    L.solid({ x: 272, z: -773.6, w: 3, d: 3, h: 20 })
    for (let i = 0; i < 4; i++) k.put('truck', 251.4, -770 + i * 3.4, W, { tone: k.pick(['#e0932f', '#2b6c9e', '#c43b2f', '#3f7a5a']) })
    k.mill({ x1: 249, x2: 256, z1: -775.4, z2: -771.6 }, 6, ['stand', 'sip', 'call'])
    kerbside(k, block('midc-1'), { each: 10, carts: 14, park: ['truck', 'auto', 'scooter'], wires: true })
  }
  {
    const p = L.plot('midc-2')
    k.floor('paving', p, '#b5ada2', 0.12)
    shed(k, new Here(313, -759.6, W), 24, 27, 9, '#c9a98a', ['कुरिअर', 'PATEL PARCEL SERVICE'])
    shed(k, new Here(340.6, -759.6, E), 20, 27, 11, '#aebcc4', ['MIDC COLD STORAGE', 'शीतगृह'])
    shed(k, new Here(326, -797, S), 26, 48, 10, '#d8c0a0', ['औद्योगिक वसाहत', 'ANDHERI INDUSTRIAL ESTATE'])
    for (let i = 0; i < 6; i++) k.put('truck', 304 + i * 8.6, -778.6, i % 2 ? N : S, { tone: k.pick(['#e0932f', '#2b6c9e', '#c43b2f', '#d8d7d2']) })
    for (let i = 0; i < 11; i++) k.put('crate', 326.4 + (i % 2) * 2.7, -750 - Math.floor((i % 8) / 2) * 6.4, S, { y: 0.12 + (i > 7 ? 2.62 : 0), s: 0.96, soft: i > 7, tone: k.pick(['#b5482f', '#2f6b8f', '#4f7a4a', '#c98a2b']) })
    k.mill({ x1: 303, x2: 350, z1: -776, z2: -774 }, 8, ['stand', 'sip', 'call'])
    k.stay(327, -775, E, 'push', MAN)
    kerbside(k, block('midc-2'), { each: 11, carts: 18, park: ['truck', 'auto'], wires: true })
  }
  t.on('plaster')
}

/** Where half the city writes software and the other half cuts diamonds, then the shed the metro sleeps in. */
function seepz(k: Site) {
  const { b, t, s } = k
  {
    const p = L.plot('seepz-1')
    k.compound(p, [['s', 0.5, 12, ['सीप्झ', 'SEEPZ · ELECTRONICS ZONE']]], '#d8d0c4', '', 1.8)
    k.floor('grass', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#aec27e', 0.13)
    k.floor('paving', { x1: 246, x2: 259.6, z1: p.z1 + 6, z2: p.z2 }, '#cdc6bc', 0.14)
    glass(k, 236, -849, 16, 24, 44, '#cfe0f0', { name: 'BLOCK A', fins: '#e9ecef' })
    glass(k, 269.6, -849, 16, 24, 56, '#d6ece4', { round: 3 })
    glass(k, 236, -884, 16, 26, 60, '#e0dcf0', { slant: 5 })
    glass(k, 269.6, -884, 16, 26, 38, '#e8e0d0', { fins: '#c9a26a', name: 'GEMS AND JEWELLERY' })
    fountain(k, 252.8, -868, 4)
    k.mill({ x1: 247, x2: 258.6, z1: -896, z2: -834 }, 15, ['call', 'text', 'stand', 'sip'])
    for (let z = -898; z < -834; z += 8) for (const x of [246.4, 259.2]) if (Math.abs(z + 868) > 6) k.put(k.pick(['tree', 'mast'] as const), x, z, undefined, { s: 0.85 })
    kerbside(k, block('seepz-1'), { trees: ['rain', 'mast'], each: 9, carts: 15, park: ['auto', 'bike', 'bus'], wires: true })
  }
  {
    const p = L.plot('seepz-2')
    k.compound(p, [['w', 0.3, 8, ['आरे कारशेड', 'METRO CAR DEPOT']]], '#cfd6d8', 'warli', 2)
    k.floor('sand', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#9a8c7c', 0.13)
    // six roads of track under one roof, and the trains with their noses out
    const [x1, z1, z2] = [309, -900, -858]
    for (let i = 0; i < 6; i++) {
      const x = x1 + 2 + i * 6.6
      for (const o of [-0.8, 0.8]) t.on('paint').finish(0.3, 0.85).box(x + o, 0.13, -866, 0.08, 0.12, 66, '#9b8d84')
      for (let z = -898; z < -834; z += 1.6) s.on('paint').finish(0.9).box(x, 0.1, z, 2.4, 0.06, 0.4, '#4a3b30')
      if (i === 3) continue
      const nose = -838 - (i % 3) * 5
      metro(k, x, nose, ['#e5a81c', '#7fc4d8', '#c23b2e'][i % 3])
    }
    for (let x = x1 - 1; x <= x1 + 38; x += 13) for (let z = z1; z <= z2; z += 14) b.on('paint').finish(0.5, 0.4).box(x - 1.3, 0, z, 0.5, 8.6, 0.5, '#8d9096')
    for (let i = 0; i < 3; i++) b.on('paint').finish(0.45, 0.3).add(new THREE.CylinderGeometry(6.9, 6.9, z2 - z1 + 4, 14, 1, true, -0.95, 1.9).rotateX(Math.PI / 2), '#c7d2d8', place(x1 + 4.6 + i * 13, 4.4, (z1 + z2) / 2, 0, 0, Math.PI))
    L.solid({ x: 328.4, z: -870, w: 42, d: 64, h: 6 })
    for (const z of [-890, -874, -846]) k.put('tree', 303.6, z)
    k.stay(304.4, -842, E, 'direct', LAD)
    k.stay(305, -858, E, 'stand', MAN)
    kerbside(k, block('seepz-2'), { each: 9, carts: 22, park: ['auto', 'truck'], wires: true })
  }
}
/** Three coaches of a metro train standing still, nose to the south. */
export function metro(k: Site, x: number, nose: number, hue: string, y = 0.25, coaches = 3) {
  const { b, t } = k
  for (let i = 0; i < coaches; i++) {
    const z = nose - 9.2 - i * 18.6
    b.on('paint').finish(0.3, 0.5).box(x, y + 0.7, z, 2.9, 2.9, 18, '#dfe4e8').box(x, y + 0.2, z, 2.6, 0.5, 17, '#3a3d42').box(x, y + 3.6, z, 2.3, 0.3, 17.4, '#b5bcc2')
    b.finish(0.12, 0.4, 0.35).box(x, y + 1.9, z, 2.96, 1, 17, '#22303a')
    b.finish(0.4, 0.2).box(x, y + 1.35, z, 2.97, 0.26, 18, hue)
    for (const v of [-6.4, -2.1, 2.1, 6.4]) t.on('paint').finish(0.4, 0.4).box(x, y + 0.75, z + v, 3, 2.5, 1.5, '#c9d0d5')
  }
  b.on('paint').finish(0.3, 0.3).add(new THREE.SphereGeometry(1, 12, 8), hue, place(x, y + 2.1, nose - 0.4, 0, 0, 0, 1.42, 1.45, 0.9))
  b.finish(0.08, 0.5).box(x, y + 2.1, nose + 0.32, 2.1, 1, 0.3, '#12181f')
  b.finish(0.3, 0, 3).box(x - 0.9, y + 1.1, nose + 0.38, 0.3, 0.18, 0.1, '#fff3d6').box(x + 0.9, y + 1.1, nose + 0.38, 0.3, 0.18, 0.1, '#fff3d6')
}
