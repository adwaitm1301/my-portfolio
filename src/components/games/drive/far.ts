import * as THREE from 'three'
import { place } from '../shared/models'
import { AUNTY, BATTER, COP, DOG, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN } from './crowd'
import { stall } from './juhu'
import * as L from './land'
import { arched, bunting, busStop, carousel, carPark, chawl, church, cottage, cricket, fountain, garden, highrise, hoarding, market, mosque, panes, playground, pool, school, shed, talkies, tank, temple, turf, wheel } from './props'
import { coaster, ship, slides } from './rides'
import { kerbside } from './roads'
import { ADVERTS, FILMS } from './signs'
import { Here, type Site } from './site'

/* The western suburbs from JVLR up to Dahisar, between the sea and the highway: where most of the city
   actually lives, shops, plays cricket and gets married. */

const HALF = Math.PI / 2
const [N, S, E, W] = [-HALF, HALF, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!

export function goregaonSide(k: Site) {
  lokhandwala(k)
  goregaon(k)
  gokuldham(k)
}
export function maladSide(k: Site) {
  malad(k)
  gymkhana(k)
  nesco(k)
}
export function kandivaliSide(k: Site) {
  mastiWorld(k)
  kandivali(k)
  hospital(k)
}
export function borivaliSide(k: Site) {
  borivali(k)
  dahisar(k)
  thakur(k)
}

/** Shoulder to shoulder along a street that runs north to south. */
export function street(k: Site, x: number, z1: number, z2: number, w: number, low: number, high: number, kinds: readonly string[] = ['block', 'block', 'deco']) {
  const n = Math.max(1, Math.round((z2 - z1) / 12))
  const wide = (z2 - z1) / n
  for (let i = 0; i < n; i++) k.house(x, z1 + (i + 0.5) * wide, w, wide - 0.4, k.between(low, high), k.pick(kinds), true)
}
/** The same, along a street that runs east to west. */
export function parade(k: Site, z: number, x1: number, x2: number, d: number, low: number, high: number, kinds: readonly string[] = ['block', 'block', 'deco']) {
  const n = Math.max(1, Math.round((x2 - x1) / 12))
  const wide = (x2 - x1) / n
  for (let i = 0; i < n; i++) k.house(x1 + (i + 0.5) * wide, z, wide - 0.4, d, k.between(low, high), k.pick(kinds), true)
}
/** Two-wheelers side by side along a wall. */
export function bikes(k: Site, x1: number, x2: number, z: number, a: number) {
  for (let x = x1; x < x2; x += 0.95) if (k.r() < 0.78) k.put(k.pick(['scooter', 'bike'] as const), x, z, a + 0.12)
}

/* ---------- JVLR to Film City Road ---------- */

/** Towers round a small lake, and the back road where everybody from television buys their vegetables. */
function lokhandwala(k: Site) {
  const { b } = k
  const p = L.plot('lokhandwala')
  k.floor('paving', p, '#c4b8a8', 0.12)
  for (const [i, z] of [-941, -970, -1005, -1036].entries()) {
    highrise(k, -9.6, z, 17, 18, [66, 82, 74, 90][i], i)
    k.sign([['समुद्र महाल', 'SAMUDRA MAHAL'], ['सिद्धी टॉवर', 'SIDDHI TOWER'], ['लेक व्ह्यू', 'LAKE VIEW'], ['ओमकार', 'OMKAR HEIGHTS']][i], -0.6, 2.6, z, E, 5, 1.1, '#5a3a25', '#ffe9c0', b)
  }
  // the lake
  k.floor('sand', k.oval(17.4, -989, 13.4, 33, 28), '#b4603c', 0.135)
  k.pond(k.oval(17.4, -989, 10.6, 29.6, 28), 0.05, '#a89c8a')
  for (let i = 0; i < 22; i++) {
    const a = i * 0.2856
    k.put(k.pick(['bush', 'tree', 'palm', 'bush', 'rain'] as const), 17.4 + Math.cos(a) * 14.6, -989 + Math.sin(a) * 34.4, undefined, { s: 0.8, soft: i % 2 > 0 })
    if (i % 3 === 0) k.put('bench', 17.4 + Math.cos(a) * 12.3, -989 + Math.sin(a) * 31.8, a + Math.PI)
    if (i % 4 === 1) k.stay(17.4 + Math.cos(a) * 12.2, -989 + Math.sin(a) * 31.6, a + k.pick([Math.PI, HALF, -HALF]), k.pick(['stand', 'photo', 'call', 'text'] as const))
  }
  fountain(k, 17.4, -989, 2.6)
  for (let i = 0; i < 9; i++) k.put('flamingo', 17.4 + k.between(-7, 7), -989 + k.pick([-1, 1]) * k.between(9, 22), undefined, { y: 0.02, s: 0.7, tone: '#ffffff', soft: true })
  // the market street
  street(k, 42.6, p.z1, -996, 12.6, 10, 19)
  street(k, 42.6, -984, p.z2, 12.6, 10, 19)
  k.gate(48.6, -990, E, 7, ['लोखंडवाला', 'LOKHANDWALA'], '#8c4a6a')
  parade(k, -932.6, 4, 35.6, 9.4, 11, 18)
  parade(k, -1045, 4, 35.6, 9.4, 11, 18)
  k.mill({ x1: 32, x2: 35, z1: -1030, z2: -948 }, 12)
  bikes(k, 6, 32, -1037.6, N)
  busStop(k, new Here(51.4, -1010, E), 'LOKHANDWALA · 251, 266')
  kerbside(k, block('lokhandwala'), { trees: ['rain', 'tree', 'palm'], each: 9, carts: 11, park: ['auto', 'scooter', 'car'], wires: true })
}

/** Goregaon: a market with a street round it, and no room for anything else, so there is everything else too. */
function goregaon(k: Site) {
  const { b } = k
  const p = L.plot('goregaon')
  const mid = k.round(p, { deep: 11, low: 10, high: 22, skip: 'w' })
  street(k, p.x1 + 5.5, mid.z1, -998, 11, 10, 20)
  street(k, p.x1 + 5.5, -986, mid.z2, 11, 9, 18)
  k.sign(['गोरेगाव मार्केट', 'TOPIWALA MARKET'], p.x1 + 0.2, 6.6, -992, W, 9, 2, '#c2452f', '#fff1cc', b, 0.24)
  for (const s of [-1, 1]) b.on('paint').finish(0.6).box(p.x1 + 0.4, 0, -992 + s * 5.2, 0.3, 7.8, 0.3, '#4a4d54')
  k.ways.push({ x: 68.6, z: -992, r: 5.6 })
  market(k, { x1: mid.x1 + 11.6, x2: mid.x2 - 0.6, z1: -1026, z2: -994 }, true)
  chawl(k, new Here(mid.x1 + 22, -968, W), 34, 4, '#b7a6b8', '#54405a')
  temple(k, new Here(mid.x1 + 15.6, -948, S), 0.5, '#fff4e0', '#e8762a')
  k.floor('paving', { x1: mid.x1 + 0.4, x2: mid.x2 - 0.4, z1: -985, z2: mid.z2 }, '#c2ab90', 0.13)
  bunting(k, mid.x1 + 11.5, -990, mid.x2, -990, 6)
  bunting(k, mid.x1 + 11.5, -961, mid.x1 + 15, -950, 5)
  k.mill({ x1: mid.x1 + 11.6, x2: mid.x1 + 15.4, z1: -984, z2: -954 }, 9)
  for (const [x, z] of [[mid.x1 + 12, -975], [mid.x1 + 13, -1032]]) k.put('tree', x, z)
  k.stay(mid.x1 + 14, -989, E, 'stand', DOG)
  kerbside(k, block('goregaon'), { trees: ['tree', 'rain'], each: 11, carts: 9, park: ['auto', 'auto', 'scooter'], wires: true })
}

/** One society, four wings, a courtyard, and a committee meeting about the water every Sunday. */
function gokuldham(k: Site) {
  const { b } = k
  const p = L.plot('gokuldham')
  k.compound(p, [['w', 0.42, 8, ['गोकुळधाम सोसायटी', 'GOKULDHAM SOCIETY']], ['e', 0.62, 7]], '#e6cf9a', 'warli', 1.8)
  k.floor('paving', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#cbb59a', 0.13)
  const [x, z] = [160.75, -996]
  k.society(x - 13, -950, 17, 14, 26, 6, 'A WING', S)
  k.society(x + 13, -950, 17, 14, 26, 8, 'B WING', S)
  k.society(x - 13, -1036, 17, 14, 26, 10, 'C WING', S)
  k.society(x + 13, -1036, 17, 14, 26, 12, 'D WING', S)
  // the courtyard: a small temple, a lawn, and the wall everyone sits on
  garden(k, { x1: 141, x2: 180.6, z1: z - 13, z2: z + 13 }, { trees: 6, middle: 'gazebo' })
  temple(k, new Here(177, -972, W), 0.42, '#ffffff', '#e8432f')
  for (const [zz, y] of [[-977, 6], [-1015.6, 6]]) bunting(k, 142, zz, 180, zz, y)
  playground(k, new Here(150, -1020))
  k.floor('grass', { x1: 160, x2: 181, z1: -1026, z2: -1014 }, '#b9d089', 0.145)
  // the soda shop outside B wing, which is where decisions are really made
  stall(k, new Here(146, -974, E), 5)
  for (let i = 0; i < 4; i++) k.stay(149.4 + Math.cos(i * 1.4) * 0.9, -974 + Math.sin(i * 1.4) * 0.9, i * 1.4 + Math.PI, i ? 'listen' : 'talk', [UNCLE, MAN, UNCLE, LAD][i])
  k.stay(164, -1020, E, 'bat', BATTER)
  k.stay(176, -1020, W, 'bowl', LAD)
  for (const [u, v] of [[170, -1016], [172, -1024], [160, -1023]]) k.stay(u, v, k.r() * 6, 'stand', LAD)
  for (const [u, v] of [[158, -976], [168, -975], [163, -1010]]) k.chat(u, v, 3)
  k.stay(139.6, -1000, W, 'stand', COP)
  bikes(k, 143, 156, -961.6, N)
  bikes(k, 166, 180, -961.6, N)
  carPark(k, { x1: 141.5, x2: 180, z1: -934.6, z2: -929 }, N, 0.85, ['car', 'hatch', 'car'])
  tank(k, 178.6, -1046, 13)
  kerbside(k, block('gokuldham'), { trees: ['rain', 'tree', 'mast'], each: 9, carts: 16, park: ['auto', 'scooter'], wires: true })
}

/* ---------- Film City Road to MG Road ---------- */

/** Orlem: a big church, the houses round it, and the best chikki in the city. */
function malad(k: Site) {
  const { b } = k
  const p = L.plot('malad')
  k.floor('paving', p, '#c9b8a0', 0.12)
  church(k, new Here(10, -1131, E), 1.15, '#f6f0e4', '#c9a25a', '#6b7f8a')
  k.floor('sand', { x1: 24, x2: 34, z1: -1146, z2: -1116 }, '#c9a878', 0.135)
  k.sign(['अवर लेडी ऑफ लूर्डस्', 'ORLEM CHURCH · 1916'], 29, 2.4, -1147, S, 6, 1.4, '#1f5a7a', '#ffffff', b, 0.16)
  // a grotto in the garden
  b.on('plaster')
  for (let i = 0; i < 22; i++) b.add(new THREE.DodecahedronGeometry(k.between(0.7, 1.2), 0), k.pick(['#8a7d6c', '#9a8d7a', '#7a6e60']), place(29 + Math.cos(i * 0.34) * 2.6, 0.5 + Math.sin(i * 0.3) * 1.6, -1112 + (i % 3) * 0.7, i, i * 2))
  b.on('paint').finish(0.7).box(29, 1.2, -1110.8, 0.5, 1.5, 0.4, '#dfe9f2').add(new THREE.SphereGeometry(0.2, 8, 6), '#e0b89a', place(29, 2.9, -1110.8))
  L.solid({ x: 29, z: -1112, w: 6, d: 3, h: 2 })
  for (let i = 0; i < 9; i++) k.stay(25 + (i % 3) * 2.4, -1138 + Math.floor(i / 3) * 5, k.r() * 6, k.pick(['talk', 'stand', 'listen', 'photo'] as const), k.pick([AUNTY, WOMAN, UNCLE, STUDENT]))
  // cottages north and south of it
  for (const [x, z, a, f] of [[-15, -1080, S, 2], [-6, -1080, S, 2], [3, -1080, S, 1], [12, -1080, S, 2], [21, -1080, S, 2], [-15, -1094, N, 2], [-6, -1094, N, 1], [3, -1094, N, 2], [12, -1094, N, 2], [21, -1094, N, 3], [-15, -1163, S, 2], [-6, -1163, S, 2], [3, -1163, S, 2], [12, -1163, S, 1]] as const) cottage(k, new Here(x, z, a), 6.2, 7.4, f)
  bunting(k, -18, -1087, 26, -1087, 5.6)
  k.mill({ x1: -16, x2: 24, z1: -1088, z2: -1086 }, 7)
  school(k, new Here(2, -1181.4, S), 34, ['सेंट अँन्स स्कूल', 'ST ANNE’S HIGH SCHOOL'], '#cfe0e8', '#a33f3a')
  for (let i = 0; i < 8; i++) k.stay(k.between(-12, 16), k.between(-1176, -1170), k.r() * 6, k.pick(['jump', 'talk', 'stand'] as const), k.pick([STUDENT, GIRL, LAD]))
  // chikki, mithai and medicine
  street(k, 43, p.z1, p.z2, 12, 11, 21)
  k.sign(['मगनलाल चिक्की', 'PEANUT · SESAME · ROSE'], 49.3, 5.6, -1124, E, 8, 1.6, '#e0932f', '#5a1a10', b, 0.2)
  for (const [x, z] of [[-17.6, -1106], [-17.6, -1152], [33, -1156], [34, -1100], [32, -1176]]) k.put(k.pick(['rain', 'palm', 'tree'] as const), x, z)
  bikes(k, 24, 35, -1163, N)
  kerbside(k, block('malad'), { trees: ['palm', 'rain', 'tree'], each: 10, carts: 12, park: ['scooter', 'auto', 'car'], wires: true })
}

/** Green from one end to the other, and a wooden pavilion that remembers when all of this was fields. */
function gymkhana(k: Site) {
  const { b, t } = k
  const p = L.plot('gymkhana')
  k.compound(p, [['s', 0.5, 7, ['पोयसर जिमखाना', 'SUBURBAN GYMKHANA']], ['w', 0.75, 6]], '#e6dcc4', '', 1.1)
  k.floor('grass', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#c3d48c', 0.13)
  cricket(k, { x1: 74, x2: 113.6, z1: -1160, z2: -1088 })
  // the boundary rope, the sightscreens and the scoreboard
  for (let i = 0; i < 44; i++) {
    const a = i * 0.1428
    b.on('paint').finish(0.8).box(93.8 + Math.cos(a) * 18.8, 0.14, -1124 + Math.sin(a) * 34.4, 0.28, 0.14, 2.6 + Math.abs(Math.cos(a)) * 1.9, i % 2 ? '#f4f1ea' : '#e8432f', Math.atan2(34.4 * Math.cos(a), -18.8 * Math.sin(a)) - HALF)
  }
  for (const z of [-1161.6, -1086.4]) b.on('paint').finish(0.8).box(93.8, 0.8, z, 8, 4, 0.2, '#ffffff').box(90.4, 0, z, 0.2, 0.9, 1.4, '#4a4d54').box(97.2, 0, z, 0.2, 0.9, 1.4, '#4a4d54')
  k.sign(['धावफलक', '142 - 6    OVERS 23'], 78, 3.7, -1163.4, S, 7, 2.6, '#17251c', '#f4e9b0', b, 0.3)
  for (const o of [-3, 3]) b.on('paint').finish(0.7).box(78 + o, 0, -1163.5, 0.24, 2.6, 0.24, '#e9e4da')
  // the pavilion
  const at = new Here(94, -1177, S)
  at.box(b.on('plaster'), 0, 0, 0, 13, 0.9, 32, '#b9a58c').box(b, -1.6, 0, 0.9, 8.6, 6.4, 29, '#f3ead6').block(0, 0, 13, 32, 6)
  for (const l of [-10, 0, 10]) at.add(b, new THREE.ConeGeometry(l ? 5.6 : 7.4, l ? 3.4 : 5.2, 4), '#8f3f2c', -1.6, l, l ? 9 : 9.9, 0, Math.PI / 4)
  b.on('plaster')
  for (let l = -14.4; l <= 14.4; l += 3.2) at.box(b.on('paint').finish(0.7), 5.4, l, 0.9, 0.24, 3.2, 0.24, '#ffffff').box(t.on('paint').finish(0.7), 5.4, l, 1.8, 0.1, 0.1, 3.2, '#ffffff')
  at.add(b.on('paint').finish(0.6, 0.2), new THREE.BoxGeometry(5.6, 0.14, 32), '#8f3f2c', 4.6, 0, 4.5, 0, 0, -0.16).box(b, 2.75, 0, 7.4, 0.16, 1.5, 1.5, '#f4f1ea')
  panes(k, at, 2.7, 1.8, 1.5, 1.9, [-12, -8.6, -5.2, 5.2, 8.6, 12], '#8f3f2c')
  for (let l = -11; l <= 11; l += 2.4) k.stay(at.at(4, l).x, at.at(4, l).z, S, k.pick(['sit', 'sip', 'stand', 'talk'] as const), k.pick([UNCLE, MAN, AUNTY]), 0.45, 0.8)
  // nets, tennis, and a row of rain trees to sleep under
  for (let i = 0; i < 2; i++) {
    const x = 81 + i * 22
    k.floor('plaster', { x1: x - 8, x2: x + 8, z1: -1083, z2: -1073 }, i ? '#3f7a5a' : '#a8552f', 0.14)
    k.mark(x, -1078, 14, 0.1), k.mark(x, -1078, 0.1, 8), k.mark(x - 7, -1078, 0.1, 8), k.mark(x + 7, -1078, 0.1, 8), k.mark(x, -1082, 14, 0.1), k.mark(x, -1074, 14, 0.1)
    t.on('paint').finish(0.8).box(x, 0.14, -1078, 0.05, 0.95, 9, '#e9ebee')
    k.stay(x - 6, -1079, E, 'bat', BATTER)
    k.stay(x + 6, -1077, W, 'bat', LAD)
  }
  for (let z = -1158; z < -1090; z += 9.5) for (const x of [72.6, 115]) k.put(k.pick(['rain', 'tree', 'rain'] as const), x, z, undefined, { s: 0.9 })
  for (const x of [73.6, 114]) for (const z of [-1150, -1098]) {
    b.on('paint').finish(0.5, 0.5).box(x, 0, z, 0.4, 19, 0.4, '#8d9096').finish(0.4, 0, 5).box(x, 18, z, 0.6, 2, 3.4, '#fdf6e0')
    L.post(x, z, 0.4)
  }
  kerbside(k, block('gymkhana'), { trees: ['rain', 'rain', 'tree'], each: 9, carts: 13, park: ['bike', 'car', 'scooter'], wires: false })
}

/** Halls as big as railway stations, with a different fair in them every week. */
function nesco(k: Site) {
  const { b, t } = k
  const p = L.plot('nesco')
  k.compound(p, [['e', 0.52, 12, ['नेस्को प्रदर्शन केंद्र', 'EXPO GROUNDS']], ['w', 0.52, 8]], '#cfd6d8', '', 2)
  k.floor('paving', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#c9c2b6', 0.13)
  for (const [i, z] of [-1166, -1098].entries()) {
    // a long vault of white steel
    const at = new Here(159, z, E)
    at.box(b.on('plaster'), 0, 0, 0, 34, 6, 33, '#e9ecee').block(0, 0, 34, 33, 9)
    b.on('paint').finish(0.4, 0.4).add(new THREE.CylinderGeometry(17.6, 17.6, 35, 22, 1, true, -0.98, 1.96).rotateZ(HALF).rotateX(HALF), '#dfe6ea', place(159, -4, z, 0, 0, 0), (v) => void (v.y = Math.max(v.y, 9.7)))
    for (let f = -16; f <= 16; f += 5.3) b.finish(0.4, 0.4).add(new THREE.TorusGeometry(17.7, 0.22, 5, 22, 1.96), '#8c9aa4', place(159 + f, -4, z, 0, HALF, 0).multiply(place(0, 0, 0, 0, 0, HALF - 0.98)))
    for (const s of [-1, 1]) {
      const g = at.from(s * 17.05, 0, s > 0 ? 0 : Math.PI)
      g.panel(b.on('paint').finish(0.12, 0.3, 0.35), 0.06, 0, 0.2, 20, 5.2, '#7fa3b3')
      for (let l = -9; l <= 9; l += 3) g.box(t.on('paint').finish(0.4, 0.4), 0.1, l, 0.2, 0.12, 5.2, 0.14, '#3a3d44')
      const q = g.at(0.3, 0)
      k.sign([['हॉल १', 'TECH AND ROBOTICS FAIR'], ['हॉल २', 'MUMBAI BOOK FAIR']][i], q.x, 7.6, q.z, g.a, 19, 2.6, ['#123f5c', '#7a1f12'][i], '#ffe9a8', b, 0.2)
      for (const l of [-13, 13]) k.picture(k.stock.signs.advert(...ADVERTS[(i * 2 + (l > 0 ? 1 : 3)) % 6]), g.at(0.2, l).x, 3.8, g.at(0.2, l).z, g.a, 6, 4.4, b)
    }
  }
  // the queue between the two, which bends back on itself
  for (let i = 0; i < 26; i++) {
    const row = Math.floor(i / 9)
    k.stay(172 - (row % 2 ? 8 - (i % 9) : i % 9) * 1.15, -1138.6 + row * 2.4, row % 2 ? W : E, k.pick(['stand', 'text', 'stand', 'call', 'photo'] as const))
  }
  for (const z of [-1139.8, -1137.4, -1135, -1132.6]) t.on('paint').finish(0.4, 0.6).box(167.4, 1, z, 11, 0.05, 0.05, '#c23b2e')
  for (let i = 0; i < 4; i++) stall(k, new Here(145 + (i % 2) * 7.6, i < 2 ? -1143.6 : -1121, i < 2 ? S : N), i + 2)
  for (const [x, z] of [[179.6, -1146], [179.6, -1118], [141.4, -1146], [141.4, -1118], [160, -1144.6], [160, -1119.6]]) k.put('palm', x, z)
  for (const z of [-1142, -1133, -1124]) {
    b.on('paint').finish(0.5, 0.4).box(181.6, 0, z, 0.16, 8.4, 0.16, '#d8d6d0')
    b.finish(0.8).box(181.6, 5.6, z + 0.9, 0.04, 2.6, 1.6, k.pick(['#e8432f', '#f1b21c', '#2b8fc0', '#3f9a58']))
  }
  k.stay(181, -1127, E, 'direct', COP)
  busStop(k, new Here(135.6, -1150, W), 'EXPO GROUNDS · 40, 646')
  kerbside(k, block('nesco'), { trees: ['mast', 'rain'], each: 9, carts: 15, park: ['auto', 'taxi', 'bus'], wires: false })
}

/* ---------- MG Road to Eksar Road ---------- */

/** The amusement park every school in the city goes to once a year. */
function mastiWorld(k: Site) {
  const { b, t } = k
  const p = L.plot('essel')
  k.compound(p, [['e', 0.5, 10], ['s', 0.4, 6]], '#f2c9a0', 'warli', 1.9)
  k.floor('paving', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#d8b89a', 0.13)
  // a castle for a gate
  const gate = new Here(45, -1270, E)
  for (const l of [-9, 9]) {
    gate.add(b.on('plaster'), new THREE.CylinderGeometry(2.4, 2.7, 13, 14), '#f7d7e4', 0, l, 6.5).add(b, new THREE.CylinderGeometry(2.9, 2.5, 1, 14), '#ffffff', 0, l, 13.2).block(0, l, 5, 5, 10)
    gate.add(b.on('paint').finish(0.5), new THREE.ConeGeometry(3, 5.4, 14), '#6a4fb0', 0, l, 16.4).box(b, 0, l, 19, 0.1, 2.4, 0.1, '#e2b64a').box(b, 0.7, l, 20.4, 1.3, 0.8, 0.04, '#e8432f')
    for (let i = 0; i < 5; i++) arched(gate, b.on('paint').finish(0.4, 0, 0.7), 2.62, l + (i - 2) * 0.01, 2 + i * 2.2, 0.8, 1.4, '#ffd98a')
  }
  gate.box(b.on('plaster'), 0, 0, 6.4, 3, 3.4, 14, '#f7d7e4').box(b, 0, 0, 9.8, 3.4, 0.4, 14.4, '#ffffff')
  for (let l = -6.4; l <= 6.4; l += 1.6) gate.box(b, 0, l, 10.2, 3, 0.9, 0.8, '#f7d7e4')
  for (const [f, a] of [[1.62, E], [-1.62, W]] as const) k.sign(['मस्ती वर्ल्ड', 'MASTI WORLD'], gate.at(f, 0).x, 8, -1270, a, 12.6, 2.9, '#6a4fb0', '#ffe27a', b)
  for (let i = 0; i < 24; i++) gate.box(b.on('paint').finish(0.4, 0, 4), 1.7, (i - 11.5) * 0.56, 6.6, 0.1, 0.16, 0.16, ['#ff5a7a', '#ffd23f', '#5affc0', '#6ab4ff'][i % 4])
  for (const l of [-3.4, 0, 3.4]) gate.box(b.on('plaster'), -3.4, l, 0, 1.4, 2.3, 1.1, '#6a4fb0').block(-3.4, l, 1.4, 1.1, 2)

  coaster(k, -3.4, -1282)
  wheel(k, new Here(27, -1312.6, N), 11)
  ship(k, new Here(28, -1294.6, E))
  carousel(k, 31, -1252, 4.6)
  // the water park next door
  const wet = { x1: -18, x2: 26, z1: -1238, z2: -1212.4 }
  k.floor('paving', wet, '#f1e2cc', 0.14)
  slides(k, new Here(-11, -1225, E))
  k.pond(k.oval(14.6, -1225, 9.6, 9.4, 24), 0.03, '#eef2f0')
  b.on('paint').finish(0.2, 0, 0.12).floor(k.oval(14.6, -1225, 9.5, 9.3, 24), 0.1, '#48b4d8')
  for (let i = 0; i < 12; i++) {
    // heads above the water
    const [a, r] = [i * 2.4, 2 + (i % 4) * 1.7]
    b.on('paint').finish(0.7).add(new THREE.SphereGeometry(0.17, 7, 5), k.pick(['#8a5839', '#b97f5c', '#a06a48']), place(14.6 + Math.cos(a) * r, 0.42, -1225 + Math.sin(a) * r))
    if (i % 3 === 0) b.add(new THREE.TorusGeometry(0.5, 0.17, 6, 12).rotateX(HALF), k.pick(['#e8432f', '#ffd23f', '#ff7ab0']), place(14.6 + Math.cos(a) * r, 0.24, -1225 + Math.sin(a) * r))
  }
  for (const [x, z, c] of [[1, -1214.6, '#e8b04a'], [7, -1214, '#ffffff'], [22, -1214, '#d8604a'], [0, -1235.6, '#4aa0a8'], [23.6, -1235.4, '#e8b04a']] as const) k.put('parasol', x, z, undefined, { tone: c })
  k.sign(['पाण्याची मजा', 'WATER KINGDOM'], 26.6, 3.4, -1238.4, S, 7, 1.7, '#2b8fc0', '#ffffff', b, 0.16)
  for (const o of [-3, 3]) b.on('paint').finish(0.6).box(26.6 + o, 0, -1238.6, 0.2, 4.4, 0.2, '#e9ebee')
  // ice cream, popcorn, and the hall of mirrors
  for (let i = 0; i < 5; i++) stall(k, new Here(36 - i * 0.2, -1322 + i * 6.4, E), i * 2 + 1)
  const hall = new Here(38, -1232, W)
  hall.box(b.on('plaster'), 0, 0, 0, 12, 7, 18, '#4a2f7a').box(b, 0, 0, 7, 13, 0.5, 19, '#ffd23f').block(0, 0, 12, 18, 7)
  for (let l = -8; l <= 8; l += 2) hall.box(b.on('paint').finish(0.6), 6.08, l, 0.4, 0.1, 6.2, 1, l % 4 ? '#ffd23f' : '#ff7ab0')
  arched(hall, b.on('paint').finish(0.9), 6.2, 0, 0, 3.4, 4.6, '#150d24')
  k.sign(['भूतबंगला', 'HAUNTED HOUSE'], hall.at(6.3, 0).x, 6, hall.at(6.3, 0).z, W, 10, 1.6, '#150d24', '#a8ff7a', b)
  k.mill({ x1: 14, x2: 34, z1: -1284, z2: -1260 }, 26, ['stand', 'photo', 'call', 'sip', 'hail', 'pose'])
  k.mill({ x1: 33, x2: 34.6, z1: -1322, z2: -1294 }, 7, ['sip', 'stand'])
  k.snap(41, -1264, W)
  k.stay(22, -1270, E, 'sell', 11)
  k.stay(26, -1279, W, 'sell', 11)
  for (const [x, z] of [[12.6, -1246], [18, -1246], [44.6, -1290], [44.6, -1250], [12.6, -1322], [-17, -1246]]) k.put(k.pick(['palm', 'tree'] as const), x, z)
  for (const [x1, z1, x2, z2] of [[14, -1258, 34, -1258], [14, -1288, 20, -1278]]) bunting(k, x1, z1, x2, z2, 5.4)
  t.on('plaster')
  hoarding(k, new Here(47, -1222, E), 5, 10, 5, 2)
  kerbside(k, block('essel'), { trees: ['palm', 'rain', 'tree'], each: 9, carts: 12, park: ['bus', 'auto', 'bus'], wires: false })
}

/** Khau galli: a street you can eat your way down, below towers full of people who do. */
function kandivali(k: Site) {
  const { b } = k
  const p = L.plot('kandivali')
  k.floor('paving', p, '#c6b7a4', 0.12)
  highrise(k, 82, -1317, 19, 19, 78, 4)
  highrise(k, 105.6, -1317, 18, 19, 64, 1)
  highrise(k, 82, -1224, 19, 19, 70, 6)
  highrise(k, 105.6, -1224, 18, 19, 86, 2)
  // a white marble temple, cool to walk on in May
  temple(k, new Here(101, -1286, W), 0.95, '#fbfaf5', '#e6dfd0', '#e9c46a')
  k.floor('plaster', { x1: 82, x2: 92, z1: -1294, z2: -1278 }, '#f4f0e6', 0.135)
  for (let i = 0; i < 5; i++) k.stay(k.between(83, 90), k.between(-1292, -1280), k.r() * 6, k.pick(['stand', 'talk', 'photo'] as const), k.pick([AUNTY, WOMAN, UNCLE]))
  garden(k, { x1: 72, x2: 81, z1: -1302, z2: -1270 }, { trees: 5, middle: 'none' })
  // the street itself
  for (let i = 0; i < 6; i++) {
    stall(k, new Here(77 + i * 7, -1262.4, S), i)
    if (i !== 3) stall(k, new Here(77 + i * 7, -1246.4, N), i + 6)
  }
  bunting(k, 72, -1259, 115, -1259, 6)
  bunting(k, 72, -1250, 115, -1250, 6)
  k.mill({ x1: 74, x2: 114, z1: -1258, z2: -1251 }, 26, ['sip', 'stand', 'sip', 'text', 'call'])
  k.sign(['महावीर नगर खाऊ गल्ली', 'EAT STREET'], 70.6, 5.6, -1254.4, W, 9, 1.9, '#c2452f', '#fff1cc', b, 0.24)
  for (const s of [-1, 1]) b.on('paint').finish(0.6).box(70.9, 0, -1254.4 + s * 5, 0.3, 6.8, 0.3, '#4a4d54')
  k.ways.push({ x: 68.6, z: -1254.4, r: 5.4 }, { x: 119, z: -1254.4, r: 5 })
  turf(k, { x1: 73, x2: 90, z1: -1242.6, z2: -1236 })
  bikes(k, 93, 113, -1240.4, N)
  k.put('tree', 112, -1272)
  k.put('rain', 95, -1300)
  k.stay(88, -1254, E, 'stand', DOG)
  busStop(k, new Here(118.4, -1290, E), 'MAHAVIR NAGAR · 281')
  kerbside(k, block('kandivali'), { trees: ['tree', 'rain', 'mast'], each: 9, carts: 11, park: ['scooter', 'auto', 'car'], wires: true })
}

/** A public hospital: always open, always full. */
function hospital(k: Site) {
  const { b, t } = k
  const p = L.plot('hospital')
  k.compound(p, [['e', 0.5, 12, ['शताब्दी रुग्णालय', 'CENTENARY HOSPITAL']], ['w', 0.24, 7]], '#e9e4da', '', 1.8)
  k.floor('paving', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#cfc9be', 0.13)
  const [wall, green] = ['#f4f1ea', '#5fa08a']
  const wing = (x: number, z: number, w: number, d: number, h: number) => {
    b.on('plaster').box(x, 0, z, w, 0.8, d, green).box(x, h, z, w + 0.8, 0.5, d + 0.8, green)
    k.prism([{ x: x - w / 2, z: z + d / 2 }, { x: x + w / 2, z: z + d / 2 }, { x: x + w / 2, z: z - d / 2 }, { x: x - w / 2, z: z - d / 2 }], 0.6, h, 'faceB', wall)
    for (let y = 4; y < h - 1; y += 3.2) t.on('plaster').box(x, y, z, w + 0.9, 0.16, d + 0.9, '#ffffff')
    L.solid({ x, z, w, d, h })
  }
  wing(150, -1270, 15, 84, 26)
  wing(163, -1302, 18, 15, 20)
  wing(163, -1238, 18, 15, 20)
  const at = new Here(157.6, -1270, E)
  // the red cross, the porch and what is parked under it
  at.box(b.on('paint').finish(0.4, 0, 1.6), 0.1, 0, 19.4, 0.2, 5, 1.6, '#e02a1c').box(b, 0.1, 0, 21.1, 0.2, 1.6, 5, '#e02a1c')
  k.sign(['बृहन्मुंबई महानगरपालिका', 'CENTENARY HOSPITAL'], at.at(0.14, 0).x, 15.8, -1270, E, 20, 3, '#1f6b5a', '#ffffff', b)
  at.box(b.on('plaster'), 5, 0, 4.2, 10, 0.5, 16, green)
  for (const l of [-7, 7]) at.box(b, 9, l, 0, 0.6, 4.2, 0.6, wall).block(9, l, 0.8, 0.8)
  at.panel(b.on('paint').finish(0.2, 0.2, 0.7), 0.06, 0, 0.2, 9, 3.4, '#ffe9c0')
  k.sign(['अपघात विभाग', 'EMERGENCY'], at.at(10.1, 0).x, 4.5, -1270, E, 8, 0.9, '#c42a18', '#ffffff', b)
  for (const [f, l] of [[6, -3.4], [15, 9], [15, 12.4]]) {
    // ambulances
    const q = at.from(f, l, HALF)
    q.box(b.on('paint').finish(0.4), -0.5, 0, 0.5, 3.6, 1.9, 1.9, '#f8f8f5').box(b, 1.9, 0, 0.5, 1.2, 1.2, 1.8, '#f8f8f5').box(b.finish(0.12, 0.3), 1.6, 0, 1.6, 0.7, 0.7, 1.7, '#25323b').box(b.finish(0.5), -0.5, 0, 1.2, 3.62, 0.22, 1.92, '#d22a1c').box(b.finish(0.4, 0, 4), 0.8, 0, 2.4, 0.3, 0.2, 1.1, '#3b8bff').block(0, 0, 4.8, 2)
    for (const u of [-1.5, 1.5]) for (const v of [-0.85, 0.85]) q.add(b.finish(0.8), new THREE.CylinderGeometry(0.36, 0.36, 0.24, 11).rotateX(HALF), '#17171a', u, v, 0.36)
  }
  // a helipad nobody has used, on a roof everybody can see
  b.on('plaster').add(new THREE.CylinderGeometry(6.4, 6.4, 0.5, 24), '#7d8186', place(150, 27.4, -1288))
  t.on('paint').finish(0.7).add(new THREE.RingGeometry(4.6, 5.1, 28).rotateX(-HALF), '#ffffff', place(150, 27.7, -1288)).box(148.6, 27.66, -1288, 0.6, 0.04, 4, '#ffffff').box(151.4, 27.66, -1288, 0.6, 0.04, 4, '#ffffff').box(150, 27.66, -1288, 2.8, 0.04, 0.6, '#ffffff')
  garden(k, { x1: 173.6, x2: 182.6, z1: -1326, z2: -1284 }, { trees: 6, middle: 'none' })
  garden(k, { x1: 173.6, x2: 182.6, z1: -1256, z2: -1214 }, { trees: 6, middle: 'none' })
  carPark(k, { x1: 141.4, x2: 170, z1: -1328, z2: -1316 }, N, 0.8, ['car', 'hatch', 'taxi'])
  parade(k, -1217.6, 141.6, 171, 8.4, 9, 14)
  k.mill({ x1: 159, x2: 171, z1: -1292, z2: -1280 }, 9, ['stand', 'sit', 'call', 'text'])
  k.mill({ x1: 159, x2: 171, z1: -1259, z2: -1250 }, 8, ['stand', 'call', 'text'])
  k.stay(171, -1264, E, 'direct', COP)
  kerbside(k, block('hospital'), { trees: ['rain', 'tree'], each: 9, carts: 11, park: ['auto', 'taxi', 'auto'], wires: true })
}

/* ---------- Eksar Road to Dahisar Road ---------- */

/** Borivali: a temple with a tank, a cinema with one screen, and a market that starts before the trains do. */
function borivali(k: Site) {
  const { b } = k
  const p = L.plot('borivali')
  const mid = k.round(p, { deep: 11.5, low: 11, high: 24, skip: 'e' })
  street(k, p.x2 - 5.8, mid.z1, -1432, 11.5, 11, 20)
  talkies(k, new Here(p.x2 - 1.4, -1412, E), 30, 'जया टॉकीज')
  street(k, p.x2 - 5.8, -1394, mid.z2, 11.5, 11, 22)
  k.floor('paving', mid, '#c9b196', 0.12)
  temple(k, new Here(9.6, -1384, S), 1.05, '#fff0dc', '#d8432f')
  k.sign(['वझिरा नाका गणपती', 'VAZIRA GANESH TEMPLE'], 21.4, 2.8, -1371, S, 5.4, 1.4, '#e8762a', '#fff6e0', b, 0.16)
  // the tank, with steps down on every side
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.on('plaster').box(10, 0.1, -1412 + s * (9.4 - i * 0.7), 22 - i * 1.4, 0.7 - i * 0.16, 0.7, '#c4b49a').box(10 + s * (11.4 - i * 0.7), 0.1, -1412, 0.7, 0.7 - i * 0.16, 18 - i * 1.4, '#c4b49a')
  k.pond([{ x: 1.4, z: -1405.6 }, { x: 18.6, z: -1405.6 }, { x: 18.6, z: -1418.4 }, { x: 1.4, z: -1418.4 }], 0.04, '#d8c9ae')
  for (const [x, z] of [[-1.6, -1402.6], [21.4, -1402.6], [-1.6, -1421.4], [21.4, -1421.4]]) b.on('plaster').add(new THREE.CylinderGeometry(0.4, 0.7, 5, 8), '#f4ead6', place(x, 2.6, z)).add(new THREE.SphereGeometry(0.6, 9, 6), '#e2a93b', place(x, 5.4, z))
  for (let i = 0; i < 12; i++) k.stay(k.between(2, 18), k.between(-1378, -1370), k.r() * 6, k.pick(['stand', 'talk', 'photo', 'stand'] as const))
  for (let i = 0; i < 4; i++) k.stay(-1 + i * 7, -1400.6, S, 'sit', undefined, 0.6)
  market(k, { x1: mid.x1 + 1, x2: 36, z1: -1450, z2: -1428 }, true)
  bunting(k, mid.x1 + 0.5, -1426, 37, -1426, 6)
  bunting(k, mid.x1 + 0.5, -1398, 37, -1398, 6)
  for (const [x, z] of [[27, -1404], [27, -1420], [-5.6, -1392], [30, -1376]]) k.put(k.pick(['rain', 'tree'] as const), x, z)
  bikes(k, 25, 36, -1366.6, N)
  k.stay(24, -1396, S, 'stand', DOG)
  kerbside(k, block('borivali'), { trees: ['tree', 'rain'], each: 11, carts: 9, park: ['auto', 'auto', 'scooter'], wires: true })
}

/** Dahisar: a river that is a road eight months of the year, timber yards and long low chawls. */
function dahisar(k: Site) {
  const { b, t } = k
  const p = L.plot('dahisar')
  k.floor('paving', p, '#bba88f', 0.12)
  chawl(k, new Here(79.6, -1370, E), 36, 4, '#d8b08a')
  chawl(k, new Here(108, -1370, W), 36, 4, '#a9b7a4', '#4a5a4a')
  k.floor('sand', { x1: 85, x2: 102.6, z1: -1387, z2: -1353 }, '#c9a878', 0.135)
  k.stay(94, -1360, S, 'bat', BATTER)
  k.stay(94, -1376, N, 'bowl', LAD)
  for (const [x, z] of [[88, -1364], [100, -1368], [90, -1380], [98, -1355]]) k.stay(x, z, k.r() * 6, 'stand', k.pick([LAD, STUDENT]))
  // the river, between stone banks, with a footbridge
  k.pond([{ x: p.x1 + 0.6, z: -1391.6 }, { x: 93, z: -1392.4 }, { x: p.x2 - 0.6, z: -1391 }, { x: p.x2 - 0.6, z: -1400.6 }, { x: 93, z: -1401.6 }, { x: p.x1 + 0.6, z: -1400.8 }], 0.02, '#9a8f84')
  b.on('plaster').box(94, 0.7, -1396.4, 3, 0.4, 14, '#b9b2a8')
  for (const s of [-1, 1]) t.on('paint').finish(0.5, 0.4).box(94 + s * 1.4, 1.1, -1396.4, 0.09, 1, 14, '#2f6f8f')
  for (let x = p.x1 + 3; x < p.x2; x += 6.4) for (const z of [-1389.6, -1403.4]) if (Math.abs(x - 94) > 3) k.put(k.pick(['tree', 'bush', 'palm'] as const), x, z, undefined, { s: 0.85, soft: true })
  // washing done the way it always was
  for (let i = 0; i < 5; i++) k.stay(76 + i * 3, -1389.8, N, 'crouch', k.pick([AUNTY, WOMAN]))
  // timber
  shed(k, new Here(82, -1419, E), 18, 24, 7, '#b98a5a', ['लाकूड वखार', 'SHREE TIMBER MART'])
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5 - (i % 3); j++) for (let q = 0; q < 5 - j; q++) b.on('paint').finish(0.85).add(new THREE.CylinderGeometry(0.34, 0.36, 6.4, 7).rotateX(HALF), k.pick(['#8a5a34', '#9b6a40', '#7a4d2c']), place(97 + (i % 2) * 8 + (q + j * 0.5) * 0.7, 0.45 + j * 0.6, -1427 + Math.floor(i / 2) * 7.6))
  L.solid({ x: 98.6, z: -1419.4, w: 4, d: 22, h: 2 })
  L.solid({ x: 106.6, z: -1419.4, w: 4, d: 22, h: 2 })
  mosque(k, new Here(82, -1452, S), 0.8, '#f4f1e6', '#2b7a8a')
  parade(k, -1464, 96, p.x2, 10.6, 10, 17)
  k.floor('paving', { x1: 73, x2: 114, z1: -1440.6, z2: -1434 }, '#c2b39f', 0.13)
  k.mill({ x1: 74, x2: 113, z1: -1440, z2: -1435 }, 12)
  k.put('truck', 106, -1438, E, { tone: '#e0932f' })
  k.stay(92, -1410, S, 'stand', MAN)
  kerbside(k, block('dahisar'), { trees: ['tree', 'rain'], each: 11, carts: 11, park: ['truck', 'auto', 'scooter'], wires: true })
}

/** Thakur Village, which is forty towers and a very good Saturday. */
function thakur(k: Site) {
  const { b } = k
  const p = L.plot('thakur')
  k.floor('paving', p, '#cdbfad', 0.12)
  highrise(k, 149, -1455, 19, 19, 88, 0)
  highrise(k, 174, -1455, 17, 19, 72, 3)
  highrise(k, 149, -1420, 19, 19, 76, 5)
  highrise(k, 174, -1366, 17, 19, 94, 1)
  school(k, new Here(145.6, -1376, E), 34, ['ठाकूर विद्या मंदिर', 'THAKUR PUBLIC SCHOOL'], '#f3d58a', '#2f6b8f')
  k.floor('sand', { x1: 148.6, x2: 162.6, z1: -1393, z2: -1359 }, '#c9a878', 0.135)
  for (let i = 0; i < 9; i++) k.stay(k.between(150, 161), k.between(-1391, -1361), k.r() * 6, k.pick(['jump', 'talk', 'stand', 'hail'] as const), k.pick([STUDENT, GIRL, LAD]))
  // the clubhouse
  pool(k, 173, -1424, 6.4, 8)
  const club = new Here(173.6, -1405, S)
  club.box(b.on('plaster'), 0, 0, 0, 8, 5, 17, '#f4efe4').box(b, 0, 0, 5, 9.4, 0.4, 18.4, '#c9824a').block(0, 0, 8, 17, 5)
  club.panel(b.on('paint').finish(0.15, 0.2, 0.4), 4.05, 0, 0.3, 13, 3.6, '#7fa3b3')
  k.sign(['EVERGREEN CLUB'], club.at(4.2, 0).x, 4.5, club.at(4.2, 0).z, S, 7, 0.8, '#1f5a4a', '#ffffff', b)
  garden(k, { x1: 163.6, x2: 182, z1: -1398, z2: -1380 }, { trees: 6, middle: 'fountain' })
  carPark(k, { x1: 139, x2: 163, z1: -1439.6, z2: -1433 }, N, 0.85, ['car', 'car', 'hatch'])
  playground(k, new Here(152, -1403.6))
  k.mill({ x1: 161, x2: 163.6, z1: -1430, z2: -1398 }, 6)
  k.sign(['ठाकूर व्हिलेज', 'THAKUR VILLAGE'], 184.4, 3, -1441, E, 8, 1.9, '#5a4632', '#ffe9c0', b, 0.3)
  kerbside(k, block('thakur'), { trees: ['rain', 'palm', 'mast'], each: 9, carts: 15, park: ['car', 'auto', 'scooter'], wires: false })
}

/* ---------- Film City ---------- */

/** Streets with nothing behind them, where it rains on command. */
export function filmCity(k: Site) {
  const { b, t } = k
  const p = L.plot('film-city', 3.6)
  k.compound(p, [['w', 0.5, 11, ['दादासाहेब फाळके चित्रनगरी', 'FILM CITY']], ['s', 0.72, 8]], '#d8b48a', 'warli', 1.9)
  k.floor('grass', { x1: p.x1 + 0.4, x2: p.x2 - 0.4, z1: p.z1 + 0.4, z2: p.z2 - 0.4 }, '#c3c98a', 0.12)
  k.floor('asphalt', { x1: 226, x2: 318, z1: -959, z2: -951 }, '#ffffff', 0.135)
  /** A front held up from behind by timber. */
  const front = (x: number, a: number, wide: number, h: number, wall: string, trim: string, floors: number, name: string[], how: 'arch' | 'plain' | 'round') => {
    const z = a > 0 ? -965.4 : -944.6
    const at = new Here(x, z, a)
    at.box(b.on('plaster'), 0, 0, 0, 0.5, h, wide, wall).box(b, 0.2, 0, h, 1, 0.5, wide + 0.8, trim).block(-1, 0, 3, wide, h)
    for (const l of [-wide / 2 + 0.5, wide / 2 - 0.5]) at.box(b, 0.35, l, 0, 0.4, h, 0.9, trim)
    const n = Math.floor(wide / 3)
    for (let y = 0; y < floors; y++)
      for (let i = 0; i < n; i++) {
        const [l, hue] = [(i - (n - 1) / 2) * 3, k.r() < 0.5 ? '#c9925a' : '#3a4248']
        const up = 0.4 + (y * (h - 1)) / floors
        if (how === 'plain') at.panel(t.on('paint').finish(0.5, 0, 0.3), 0.3, l, up + 0.6, 1.4, 2, hue)
        else arched(at, t.on('paint').finish(0.5, 0, 0.3), 0.3, l, up, 1.7, Math.min(3.4, (h - 1) / floors - 0.5), hue, how === 'arch')
      }
    for (const l of [-wide * 0.3, 0, wide * 0.3]) at.add(b.on('paint').finish(0.9), new THREE.BoxGeometry(0.2, h * 1.02, 0.2), '#a5783f', -2.2, l, h * 0.42, 0, 0, -0.5).box(b, -1.8, l, h * 0.4, 3.4, 0.2, 0.2, '#a5783f')
    k.sign(name, at.at(0.62, 0).x, h * 0.62 + 1.2, at.at(0.62, 0).z, a, Math.min(wide * 0.7, 9), 1.3, trim, '#fff4dc', b)
  }
  front(238, S, 20, 12, '#efe3cc', '#8a7a5a', 2, ['उच्च न्यायालय', 'HIGH COURT'], 'round')
  front(262, S, 22, 10, '#e8b48a', '#a8452f', 2, ['ठाकुर की हवेली', 'THE HAVELI'], 'arch')
  front(286, S, 20, 8, '#c9b8a0', '#5a3a25', 1, ['रामगढ़ स्टेशन', 'RAMGARH JUNCTION'], 'arch')
  front(240, N, 18, 9, '#8fb8c4', '#2f5f6a', 2, ['पुलिस थाना', 'POLICE STATION'], 'plain')
  front(262, N, 20, 11, '#d8a0a8', '#7a2f4a', 2, ['कॉलेज', 'CITY COLLEGE'], 'round')
  front(286, N, 22, 9, '#e6d08a', '#7a5a1f', 2, ['LONDON STREET', 'BY APPOINTMENT'], 'plain')
  // a take in progress: crane, lamps, director, hero, heroine, forty people waiting
  const shot = new Here(304, -955, W)
  shot.box(b.on('paint').finish(0.5, 0.5), 0, 0, 0.3, 2.4, 0.7, 1.6, '#2c2d33').add(b, new THREE.BoxGeometry(9, 0.22, 0.22), '#8d9096', 2.4, 0, 3.4, 0, 0, 0.42).box(b, 6.4, 0, 4.7, 0.9, 0.7, 0.5, '#17181c').box(b, 0, 0, 1, 0.3, 1.8, 0.3, '#8d9096').block(0, 0, 3, 2, 3)
  for (const [f, l, h] of [[3, -4, 5.4], [3, 4, 5.4], [11, -4.6, 4.4], [11, 4.6, 4.4]]) {
    for (const o of [0, 2.1, 4.2]) shot.add(b.finish(0.5, 0.5), new THREE.CylinderGeometry(0.03, 0.03, h, 4), '#26272c', f + Math.cos(o) * 0.5, l + Math.sin(o) * 0.5, h / 2, Math.sin(o) * 0.18, 0, -Math.cos(o) * 0.18)
    shot.box(b.finish(0.4, 0, 6), f, l, h, 0.9, 0.9, 0.9, '#fff6dc')
    L.post(shot.at(f, l).x, shot.at(f, l).z, 0.5)
  }
  k.stay(shot.at(11, -0.7).x, shot.at(11, -0.7).z, S, 'pose', LAD)
  k.stay(shot.at(11, 0.9).x, shot.at(11, 0.9).z, N, 'pose', GIRL)
  for (let i = 0; i < 6; i++) k.stay(shot.at(15 + (i % 2) * 1.6, (i - 2.5) * 1.5).x, shot.at(15, (i - 2.5) * 1.5).z, E, 'hail', k.pick([GIRL, WOMAN, LAD]))
  k.stay(shot.at(-1.6, 2.2).x, shot.at(-1.6, 2.2).z, W, 'direct', UNCLE)
  k.stay(shot.at(5.4, -1.6).x, shot.at(5.4, -1.6).z, W, 'photo', MAN)
  for (let i = 0; i < 12; i++) k.stay(shot.at(-4 - (i % 3) * 1.6, (Math.floor(i / 3) - 1.5) * 2).x, shot.at(-4, (Math.floor(i / 3) - 1.5) * 2).z, W + k.between(-0.5, 0.5), k.pick(['stand', 'text', 'sip', 'call', 'talk'] as const))
  k.sign(['दृश्य ७ · टेक ३१', 'SILENCE PLEASE'], shot.at(-2.6, -5).x, 1.9, shot.at(-2.6, -5).z, W, 3.4, 1.2, '#17181c', '#ffffff', b, 0.1)
  // studios, vans with the star's name on them, and last week's posters
  shed(k, new Here(333, -969, W), 24, 26, 12, '#c4ccd2', ['स्टुडिओ ८', 'STUDIO 8'])
  shed(k, new Here(333, -939.6, W), 24, 19, 11, '#d8c0a0', ['स्टुडिओ ९', 'STUDIO 9'])
  for (let i = 0; i < 4; i++) {
    const v = new Here(231 + i * 12, -974.6, S)
    v.box(b.on('paint').finish(0.4), 0, 0, 0.6, 2.5, 2.6, 8, '#f4f1ea').box(b, 0, 0, 1.5, 2.54, 0.3, 8.04, ['#c43b2f', '#2b6c9e', '#8a3a72', '#e0932f'][i]).box(b, 1.32, 1.6, 0.4, 0.6, 0.2, 1.2, '#5b5e66').block(0, 0, 2.6, 8, 3)
    for (const l of [-2.6, 2.6]) for (const f of [-1.1, 1.1]) v.add(b.finish(0.8), new THREE.CylinderGeometry(0.45, 0.45, 0.28, 11), '#17171a', f, l, 0.45, 0, 0, HALF)
  }
  FILMS.forEach((f, i) => k.picture(k.stock.signs.film(...f), 225.2, 4.6, -970 + i * 6.4 + (i > 1 ? 13 : 0), W, 4.6, 5.8, b))
  for (const z of [-970, -963.6, -944.2, -937.8]) b.on('paint').finish(0.6).box(225.5, 0, z, 0.3, 7.6, 4.9, '#4a4d54')
  for (const [x, z] of [[229, -934], [244, -932], [258, -933], [272, -931], [300, -932], [312, -978], [300, -977], [286, -978], [314, -934]]) k.put(k.pick(['rain', 'tree', 'palm'] as const), x, z)
  carPark(k, { x1: 296, x2: 318, z1: -945, z2: -937 }, N, 0.8, ['car', 'hatch', 'car'])
  k.stay(222.6, -949, W, 'stand', COP)
  kerbside(k, block('film-city'), { trees: ['rain', 'tree', 'palm'], each: 8, carts: 18, park: ['auto', 'car'], wires: false })
}
