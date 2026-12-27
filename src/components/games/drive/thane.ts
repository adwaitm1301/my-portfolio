import * as THREE from 'three'
import { place } from '../shared/models'
import { swan } from './bandra'
import { AUNTY, BATTER, COP, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN } from './crowd'
import { trawler, wild } from './coast'
import { bikes, parade, street } from './far'
import { stall } from './juhu'
import * as L from './land'
import { dhaba } from './mira'
import { mound } from './navi'
import { arched, archway, bunting, busStop, carPark, church, cottage, cricket, crops, fountain, garden, glass, highrise, hoarding, market, palace, panes, playground, pool, school, tank, talkies, temple, tiles, turf } from './props'
import { slides } from './rides'
import { kerbside } from './roads'
import type { P } from './city'
import { Here, type Site } from './site'
import { bed, deck, flock, footbridge, overhead } from './tracks'
import { walls } from './vasai'

/* Over the hills: Mulund and Thane, from the Link Road up to Ghodbunder Road, with the railway under
   the hills on one side and the creek on the other. */

const HALF = Math.PI / 2
const [N, S, E, W] = [-HALF, HALF, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!
const cyl = (r1: number, r2: number, h: number, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n)

/** Thane's two tracks, where the locals stop, and the two hills they come out of. */
export const THANE = { x: [702, 706.5], stops: [-945, -1110, -1300, -1451], s: L.TUNNELS.s, n: L.TUNNELS.n }
const [MULUND, CITY] = [-1110, -1300]
const FENCE = 715.4

export function mulund(k: Site) {
  line(k)
  leafy(k)
  panchRasta(k)
}
export function thane(k: Site) {
  upvan(k)
  naupada(k)
  talao(k)
  creek(k)
}
export function ghodbunderSide(k: Site) {
  majiwada(k)
  brahmand(k)
  estate(k)
  parsik(k)
}

/* ---------- the railway ---------- */

/** Asia's first train came here from Bori Bunder in 1853. It is still the busiest thing in town. */
function line(k: Site) {
  const { b, t } = k
  const { s, n, x } = THANE
  bed(k, (x[0] + x[1]) / 2, 9, n, s, x)
  overhead(k, [[x[0], x[1]]], n, s)
  k.floor('sand', { x1: 691, x2: FENCE, z1: n, z2: s }, '#94836e', 0.09)
  for (const [z, a] of [[s, N], [n, S]] as const) {
    const mouth = new Here(704.2, z, a)
    mouth.box(b.on('plaster'), -0.8, 0, 0, 1.6, 12.4, 26, '#8d7f70').box(b, -0.7, 0, 12.4, 2.2, 0.6, 27, '#b5a690').block(-0.8, 0, 1.6, 26, 12)
    arched(mouth, b, 0.06, 0, 0, 12.4, 9.4, '#b5a690')
    arched(mouth, b.on('paint').finish(1), 0.14, 0, 0, 10.6, 8.4, '#08080a')
    k.sign(['पारसिक बोगदा', 'TUNNEL · WHISTLE'], mouth.at(0.2, 0).x, 11.4, mouth.at(0.2, 0).z, a, 7, 1.2, '#4a4038', '#f1e6d0', b)
  }
  for (const [z, local, name] of [[MULUND, 'मुलुंड', 'MULUND'], [CITY, 'ठाणे', 'THANE']] as const) {
    deck(k, 694, 700.2, [700.2], z, local, name)
    deck(k, 708.3, 713.5, [708.3], z, local, name)
    footbridge(k, 693, 715, z - 13, [697, 711.4], local, name)
  }
  k.wall([{ x: FENCE, z: s }, { x: FENCE, z: n }], 2.2, '#cbbca6', 'words')
  hall(k, MULUND, 40, ['मुलुंड', 'MULUND STATION'], '#efe0c4', '#a8452f')
  hall(k, CITY, 58, ['ठाणे', 'THANE · FIRST TRAIN HERE IN 1853'], '#e9d2a6', '#8a3a2c')

  // a garden, buses to everywhere, and more autos than there is road
  garden(k, { x1: 717, x2: 728.5, z1: -1072, z2: -1018 }, { trees: 7, middle: 'none' })
  k.floor('asphalt', { x1: 716.4, x2: 731, z1: -1256, z2: -1148 }, '#ffffff', 0.13)
  for (let z = -1246; z < -1156; z += 5.4) if (Math.abs(z + 1200) > 8 && k.r() < 0.8) k.put('bus', 722, z, E, { tone: k.pick(['#c8352b', '#c8352b', '#e9e4d8']) })
  k.ways.push({ x: 731, z: -1236, r: 7 }, { x: 731, z: -1200, r: 7 }, { x: 731, z: -1164, r: 7 })
  k.sign(['ठाणे एस टी स्थानक', 'THANE BUS STAND'], 717, 5, -1200, E, 11, 1.7, '#b5281f', '#ffffff', b, 0.2)
  for (const o of [-5, 5]) b.on('paint').finish(0.5, 0.4).box(716.8, 0, -1200 + o, 0.24, 5.6, 0.24, '#4a4d54')
  k.mill({ x1: 719, x2: 729, z1: -1207, z2: -1193 }, 16)
  k.floor('asphalt', { x1: 716.4, x2: 731, z1: -1392, z2: -1332 }, '#ffffff', 0.13)
  for (const u of [719, 722.6, 726.2]) for (let z = -1386; z < -1338; z += 3.4) if (k.r() < 0.75) k.put('auto', u, z, N)
  k.ways.push({ x: 731, z: -1386, r: 6 }, { x: 731, z: -1338, r: 6 })
  for (const z of [-1014, -1086, -1136, -1262, -1330]) k.put(k.pick(['tree', 'rain'] as const), 726, z)
  t.on('paint')
}

/** A station's front: arches, a clock, a queue for tickets and stairs up to the bridge. */
function hall(k: Site, z: number, long: number, name: string[], wall: string, trim: string) {
  const { b } = k
  const at = new Here(721.4, z, E)
  at.box(b.on('plaster'), 0, 0, 0, 9, 8, long, wall).box(b, 0, 0, 8, 10.4, 0.5, long + 1.4, trim).box(b, 0, 0, 4.3, 9.4, 0.3, long + 0.4, trim).block(0, 0, 9, long, 8)
  tiles(at, b, 8.5, 10, long + 1, 2.6, trim)
  const n = Math.floor(long / 6.5)
  for (let i = 0; i < n; i++) arched(at, b.on('paint').finish(0.8), 4.56, (i - (n - 1) / 2) * 6.5, 0, 3.6, 3.7, '#3a2c26')
  panes(k, at, 4.53, 5.2, 1.5, 1.8, Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 6.5))
  at.box(b.on('plaster'), 1, 0, 8, 5, 6.6, 6, wall).box(b, 1, 0, 14.6, 6, 0.5, 7, trim).add(b.on('paint').finish(0.4, 0, 0.6), cyl(1.6, 1.6, 0.2, 20), '#fbf6e8', 3.55, 0, 12.4, 0, 0, HALF)
  for (const [y, h, a] of [[12.4, 1, 0.4], [12.4, 1.3, 2.2]]) at.box(b.on('paint').finish(0.8), 3.7, 0, y, 0.05, h, 0.12, '#1a1a1e', a * 0)
  k.sign(name, at.at(4.72, 0).x, 9.6, z, E, Math.min(20, long * 0.45), 1.7, '#1f3f7a', '#ffffff', b, 0.16)
  for (let i = 0; i < 9; i++) k.stay(728 + k.between(-1, 1.6), z + k.between(-long / 2, long / 2), k.r() * 6, k.pick(['stand', 'call', 'text', 'talk'] as const))
}

/** The lake under the hills with a stage on the water, a gate into the forest, and slides that end in a pool. */
function upvan(k: Site) {
  const { b } = k
  k.floor('grass', { x1: 692, x2: 731, z1: -1744, z2: -1454 }, '#a9c274', 0.12)
  const lake = k.oval(710, -1492, 13, 33, 30)
  b.on('paving').strip(lake, -4.4, 0.4, 0.14, '#d9c7aa', true)
  k.pond(lake, 0.02, '#b8ab98')
  for (const [x, z, a] of [[706, -1480, 1], [714, -1502, 4], [708, -1514, 2]]) swan(k, x, z, a)
  b.on('plaster')
  for (let i = 0; i < 4; i++) b.box(727.4 - i * 1.3, 0.1, -1492, 1.3, 1.7 - i * 0.4, 26, i % 2 ? '#cbb394' : '#dcc7a8')
  L.solid({ x: 725.6, z: -1492, w: 5.4, d: 26, h: 1.6 })
  b.box(713, 0.1, -1492, 8, 0.7, 11, '#a5783f')
  k.stay(713, -1493, E, 'hail', WOMAN, 0, 0.75)
  k.stay(714, -1489, E, 'sit', MAN, 0.45, 0.75)
  for (let i = 0; i < 13; i++) k.stay(727.2 - (i % 3) * 1.3, -1503 + i * 1.8, W, 'sit', undefined, 0.42, 1.7 - (i % 3) * 0.4)
  k.sign(['उपवन तलाव', 'UPVAN LAKE'], 730.4, 3.2, -1470, E, 6, 1.5, '#1f5a7a', '#ffffff', b, 0.16)
  for (const [x, z] of [[695, -1462], [724, -1460], [694, -1524], [723, -1526], [728, -1512]]) k.put(k.pick(['rain', 'tree', 'palm'] as const), x, z)

  archway(k, new Here(729, -1556, E), 8, 5.4, ['येऊर वन', 'YEOOR HILLS · FOREST GATE'], '#7f8f5a', '#5a4030')
  k.floor('sand', { x1: 694, x2: 730, z1: -1561, z2: -1551 }, '#b98a5e', 0.14)
  for (const [x, z] of [[703, -1542], [714, -1570], [702, -1573]]) cottage(k, new Here(x, z, z > -1556 ? N : S), 6, 7, 1, k.pick(['#d98a5a', '#c9764a', '#e0a870']))
  for (let i = 0; i < 5; i++) k.put('monkey', 698 + i * 6, -1550.4, k.r() * 6, { soft: true })
  for (const [x, z] of [[724, -1540], [723, -1574], [697, -1584], [713, -1584]]) k.put('rain', x, z)

  // an afternoon at the water park
  const p = { x1: 694, x2: 729.6, z1: -1690, z2: -1590 }
  k.compound(p, [['e', 0.5, 8, ['मौज वॉटर पार्क', 'MAUJ WATER PARK']]], '#8fd0dc', '', 1.9)
  k.floor('paving', p, '#e6d6b8', 0.135)
  pool(k, 712, -1672, 12, 9)
  slides(k, new Here(700, -1650, E))
  pool(k, 723, -1650, 4, 7)
  pool(k, 710, -1616, 9, 12)
  slides(k, new Here(705, -1597.6, E))
  for (let i = 0; i < 9; i++) k.put('parasol', 697 + (i % 3) * 3.2, -1628 - Math.floor(i / 3) * 3.4, undefined, { tone: k.pick(['#e8432f', '#ffd23f', '#3fb8d8']) })
  for (let i = 0; i < 20; i++) k.stay(k.between(698, 726), k.pick([-1684, -1660, -1634, -1602]) + k.between(-1.5, 1.5), k.r() * 6, k.pick(['jump', 'stand', 'photo', 'hail'] as const), k.pick([GIRL, LAD, STUDENT, WOMAN]))
  for (const [x, z] of [[696, -1688], [727, -1688], [727, -1630], [727, -1594]]) k.put('palm', x, z)

  dhaba(k, new Here(718, -1712, E), ['कोल्हापुरी कट्टा', 'KOLHAPURI KATTA'])
  k.put('truck', 728, -1732, N)
  temple(k, new Here(703, -1732, S), 0.6, '#fff0dc', '#e8762a')
  for (const [x, z] of [[697, -1700], [698, -1720], [712, -1740]]) k.put('tree', x, z)
  garden(k, { x1: 727, x2: 731, z1: -1448, z2: -1400 }, { trees: 4, middle: 'none' })
  kerbside(k, block('foothills'), { trees: ['tree', 'rain'], each: 11, carts: 13, park: ['auto', 'scooter'], wires: true })
}

/* ---------- Mulund ---------- */

function leafy(k: Site) {
  const { b } = k
  const q = block('mulund')
  k.floor('paving', L.outline(q, -1.6, 4), '#c8bba6', 0.12)
  k.floor('grass', bank(-1050, -902, 794), '#9fbc6c', 0.13)
  const [x1, z1, z2] = [761.5, -1049.5, -904]
  street(k, x1 + 5.5, z1, -1004, 11, 12, 20)
  street(k, x1 + 5.5, -952, z2, 11, 12, 20)
  talkies(k, new Here(771, -978, W), 26, 'KALIDAS AUDITORIUM', '#e8d2a8', '#2f6f8f')
  k.ways.push({ x: 759, z: -978, r: 9 })
  for (const [i, z] of [-1040, -1019, -1000].entries()) k.society(785, z, 16, 14, 19, i + 5, ['SARVODAYA', 'NEELAM NAGAR', 'YOGI HILL'][i], E)
  for (const [i, [x, z]] of [[815, -1036], [846, -1036], [877, -1036]].entries()) highrise(k, x, z, 18, 17, [62, 78, 66][i], i + 1)
  carPark(k, { x1: 802, x2: 890, z1: -1021, z2: -1015 }, N, 0.6)
  pool(k, 816, -990, 13, 8)
  for (let i = 0; i < 9; i++) k.stay(803 + i * 3, -1000, N, k.pick(['stand', 'sit', 'hail'] as const), k.pick([LAD, GIRL, STUDENT]))
  k.sign(['तरण तलाव', 'MULUND POOL'], 800.6, 3, -990, W, 6, 1.4, '#1f5a7a', '#ffffff', b, 0.16)
  garden(k, { x1: 798, x2: 838, z1: -976, z2: -940 }, { trees: 9, middle: 'gazebo' })
  playground(k, new Here(845, -962))
  for (const [i, z] of [-954, -936, -918].entries()) k.society(785, z, 15, 13, 16, i + 14, ['', 'TAMBE NAGAR', 'VEENA'][i], E)
  school(k, new Here(804, -922, S), 24, ['मुलुंड विद्यामंदिर', 'MULUND HIGH SCHOOL'], '#f3d58a', '#a8452f')
  for (const [x, z] of [[796, -1028], [831, -1026], [862, -1026], [838, -986], [850, -998], [796, -936], [822, -934], [868, -1012], [842, -944]]) k.put(k.pick(['rain', 'tree', 'palm'] as const), x, z)
  k.mill({ x1: 788, x2: 796, z1: -990, z2: -964 }, 10)
  wild(k, 34, () => 800, 900, -1012, -912, ['rain', 'tree', 'palm', 'bush'])
  shore(k, -1050, -910, 34)
  kerbside(k, q, { trees: ['rain', 'rain', 'tree'], each: 8, carts: 12, park: ['auto', 'car', 'scooter'] })
}

function panchRasta(k: Site) {
  const p = L.plot('panch-rasta')
  k.floor('paving', p, '#c8b8a2', 0.12)
  parade(k, p.z2 - 5.8, p.x1, p.x2, 11.4, 11, 20)
  parade(k, p.z1 + 5.8, p.x1, p.x2, 11.4, 11, 20)
  street(k, p.x2 - 5.8, p.z1 + 12, p.z2 - 12, 11.4, 12, 22)
  street(k, p.x1 + 5.8, p.z1 + 12, -1126, 11.4, 10, 18)
  street(k, p.x1 + 5.8, -1114, p.z2 - 12, 11.4, 10, 18)
  archway(k, new Here(762, -1120, W), 9, 5.6, ['पाच रस्ता', 'PANCH RASTA'], '#f0e2c8', '#b5563a')
  k.ways.push({ x: 759, z: -1120, r: 7 })
  market(k, { x1: 776, x2: 821, z1: -1112, z2: -1086 })
  temple(k, new Here(808, -1140, W), 1, '#f6e8d0', '#c8502f')
  for (let i = 0; i < 5; i++) stall(k, new Here(779 + i * 5, -1154, S), i)
  for (const x of [782, 796]) bunting(k, x, -1132, x, -1114, 6)
  k.mill({ x1: 776, x2: 798, z1: -1150, z2: -1118 }, 22, ['stand', 'sip', 'talk', 'text', 'call'])
  for (const [x, z] of [[777, -1134], [820, -1118], [820, -1154], [800, -1156]]) k.put('tree', x, z, undefined, { s: 0.9 })
  kerbside(k, block('panch-rasta'), { trees: ['tree', 'rain'], each: 10, carts: 8, park: ['auto', 'scooter'], wires: true })
}

/* ---------- old Thane ---------- */

/** Tiled roofs, wooden balconies, a temple, a school, and a sweet shop everybody has an opinion about. */
function naupada(k: Site) {
  const p = L.plot('naupada')
  k.floor('paving', p, '#c9b79c', 0.12)
  parade(k, p.z2 - 5.8, p.x1, p.x2, 11.4, 9, 15)
  parade(k, p.z1 + 5.8, p.x1, p.x2, 11.4, 9, 15)
  street(k, p.x1 + 5.8, p.z1 + 12, p.z2 - 12, 11.4, 9, 16)
  for (let i = 0; i < 6; i++) {
    cottage(k, new Here(830, -1273 + i * 13, E), 9, 10, 2, k.pick(['#e6c48e', '#d9a066', '#c9d2a0', '#e8b48a']))
    if (i < 3) cottage(k, new Here(816, -1273 + i * 13, W), 9, 10, 2, k.pick(['#e6c48e', '#d9a066', '#e8b48a']))
  }
  temple(k, new Here(786, -1263, S), 1, '#fbe9c8', '#e8762a')
  k.sign(['घंटाळी मंदिर', 'GHANTALI TEMPLE'], 797, 3, -1250, S, 6, 1.4, '#8a3a1c', '#fff0d0', k.b, 0.16)
  school(k, new Here(789, -1210, N), 26, ['न्यू इंग्लिश स्कूल', 'NAUPADA SCHOOL'], '#f6dfa0', '#2f6b8f')
  k.floor('sand', { x1: 774, x2: 806, z1: -1246, z2: -1220 }, '#c9a878', 0.135)
  for (let i = 0; i < 14; i++) k.stay(k.between(776, 804), k.between(-1243, -1223), k.r() * 6, k.pick(['jump', 'talk', 'stand', 'bat', 'bowl'] as const), k.pick([STUDENT, GIRL, LAD, BATTER]))
  for (const [x, z] of [[776, -1220], [809, -1236], [808, -1208], [800, -1270], [823, -1280]]) k.put(k.pick(['rain', 'tree'] as const), x, z)
  k.mill({ x1: 806, x2: 812, z1: -1230, z2: -1208 }, 7)
  kerbside(k, block('naupada'), { trees: ['rain', 'tree'], each: 9, carts: 9, park: ['scooter', 'auto'], wires: true })
}

/** Masunda Lake, which everybody calls Talao Pali: boats, corn on the cob and a shrine in the water. */
function talao(k: Site) {
  const { b } = k
  const p = L.plot('talao')
  k.floor('paving', p, '#d2c0a4', 0.12)
  const [x, z] = [798, -1360]
  const lake = k.oval(x, z, 24, 28, 34)
  k.pond(lake, 0.02, '#b59a80')
  b.on('plaster').strip(k.oval(x, z, 27, 31, 34), -1.6, 1.6, 0.15, '#d9bf9e', true)
  // the shrine stands on its own little island
  b.on('plaster').add(cyl(5, 5.4, 1, 18), '#ddceb6', place(x, 0.3, z))
  temple(k, new Here(x, z, W), 0.42, '#fff6e6', '#e8762a')
  for (const [u, v, a] of [[-14, 10, 0.6], [12, 14, 2.8], [-9, -16, 4.4], [15, -9, 1.4]]) swan(k, x + u, z + v, a)
  fountain(k, x + 9, z + 3, 1.8)
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2
    const at = { x: x + Math.cos(a) * 30.4, z: z + Math.sin(a) * 34.4 }
    if (L.blocked(at.x, at.z, 0.8)) continue
    if (i % 3 === 0) k.put(i % 2 ? 'rain' : 'palm', at.x, at.z, undefined, { s: 0.9 })
    else if (i % 3 === 1) k.put('bench', at.x, at.z, a + Math.PI), k.stay(at.x, at.z, a + Math.PI, 'sit', undefined, 0.47)
    else k.stay(at.x, at.z, a + Math.PI + k.between(-0.5, 0.5), k.pick(['photo', 'stand', 'sip', 'call'] as const))
  }
  temple(k, new Here(777, -1322, W), 0.95, '#cdbfa6', '#8a5a3a')
  k.sign(['कोपिनेश्वर मंदिर', 'KOPINESHWAR TEMPLE'], 762.4, 3, -1330, W, 6, 1.5, '#8a3a1c', '#fff0d0', b, 0.16)
  church(k, new Here(817, -1322, N), 0.72, '#f1e8d6', '#b58f64')
  k.sign(['सेंट जॉन द बॅप्टिस्ट', 'ST JOHN THE BAPTIST · 1663'], 829, 3, -1318, S, 6, 1.4, '#5a3a25', '#ffe9c0', b, 0.16)
  talkies(k, new Here(777, -1399, W), 18, 'GADKARI RANGAYATAN', '#efe0c6', '#8a2f3f')
  k.ways.push({ x: 759, z: -1399, r: 7 }, { x: 759, z: -1360, r: 8 })
  for (let i = 0; i < 6; i++) stall(k, new Here(796 + i * 6.6, -1404, N), i + 3)
  k.mill({ x1: 794, x2: 832, z1: -1400, z2: -1396 }, 16, ['sip', 'stand', 'text', 'sip'])
  k.sign(['तलाव पाळी', 'TALAO PALI · CITY OF LAKES'], 762.6, 4.2, -1360, W, 9, 1.8, '#1f5a7a', '#ffffff', b, 0.2)
  for (const o of [-4, 4]) b.on('paint').finish(0.5, 0.3).box(763, 0, -1360 + o, 0.2, 5, 0.2, '#d8dade')
  busStop(k, new Here(841.6, -1352, E), 'TALAO PALI')
  kerbside(k, block('talao'), { trees: ['tree', 'rain'], each: 9, carts: 7, park: ['auto', 'scooter'], wires: true })
}

/** The bank of the creek between two spots, from `x1` to the water. */
function bank(z1: number, z2: number, x1 = 856.5, back = 1.4): P[] {
  const zs = [0, 0.25, 0.5, 0.75, 1].map((t) => z2 + (z1 - z2) * t)
  return [{ x: x1, z: z2 }, ...zs.map((z) => ({ x: L.creekside(z) - back, z })), { x: x1, z: z1 }]
}
/** Mangroves standing in the edge of the water, flamingos beyond them. */
function shore(k: Site, z1: number, z2: number, birds: number) {
  for (let z = z1; z < z2; z += 6.5) k.put('mangrove', L.creekside(z) + 1 + k.r() * 5, z, undefined, { y: -1.5, s: k.between(0.8, 1.3), soft: true })
  const m = (z1 + z2) / 2
  if (birds) flock(k, birds, L.creekside(m) + 12, L.creekside(m) + 34, z1 + 8, z2 - 8)
}

/** The creek side: a boardwalk, the old fort, the stadium and a very large park. */
function creek(k: Site) {
  const { b, t } = k
  k.floor('grass', bank(-1662, -1311), '#a2bd70', 0.12)
  k.floor('grass', bank(-1289, -1057), '#a2bd70', 0.12)

  // salt pans, and planks to walk out on and look for flamingos
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.floor('plaster', { x1: 862 + i * 14, x2: 874 + i * 14, z1: -1176 + j * 27, z2: -1152 + j * 27 }, k.pick(['#e9e4dc', '#dfe6e6', '#e6d2cc', '#f3f1ea']), 0.14)
  for (let i = 0; i < 9; i++) b.on('plaster').add(new THREE.ConeGeometry(1.3, 1.4, 9), '#fbfaf6', place(868 + (i % 3) * 14, 0.8, -1164 + Math.floor(i / 3) * 27))
  for (let x = 904; x < 944; x += 8) b.on('plaster').box(x + 4, 0.35, -1118, 8, 0.16, 3, '#a5783f').box(x + 4, 1.2, -1119.4, 8, 0.1, 0.1, '#7a5230').box(x + 4, 1.2, -1116.6, 8, 0.1, 0.1, '#7a5230').box(x + 4, -2.4, -1118, 0.3, 2.8, 0.3, '#7a5230')
  k.sign(['फ्लेमिंगो अभयारण्य', 'THANE CREEK · FLAMINGO SANCTUARY'], 906, 3, -1112, W, 8, 1.6, '#2f6b4f', '#ffffff', b, 0.18)
  for (let i = 0; i < 7; i++) k.stay(908 + i * 2, -1117.4 - (i % 2), E, k.pick(['photo', 'stand', 'photo'] as const))
  shore(k, -1180, -1060, 90)

  // an old Portuguese fort that has been a jail for two hundred years
  k.floor('sand', { x1: 858, x2: 922, z1: -1290, z2: -1186 }, '#b9a47e', 0.14)
  walls(k, new Here(892, -1238, W), 52, 78, 7.4, ['ठाणे किल्ला', 'THANE FORT · CENTRAL JAIL'], '#8a7a66', '#ab9a80')
  for (const z of [-1258, -1238, -1218]) {
    const cell = new Here(896, z, W)
    cell.box(b.on('plaster'), 0, 0, 0, 28, 5.6, 9, '#d9c6a6').block(0, 0, 28, 9, 5)
    tiles(cell, b, 5.6, 28, 9, 2.4)
  }
  for (const z of [-1243, -1233]) k.stay(863, z, W, 'stand', COP)
  k.stay(860, -1236, W, 'talk', COP)
  for (const [x, z] of [[859, -1282], [860, -1264], [860, -1212], [859, -1194]]) k.put('rain', x, z)

  // a ground where children in whites bowl at the nets every morning
  const [cx, cz] = [896, -1360]
  turf(k, { x1: 862, x2: 930, z1: -1406, z2: -1314 })
  cricket(k, { x1: 872, x2: 920, z1: -1396, z2: -1324 })
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.on('plaster').box(cx, 0.1, cz + s * (41 + i * 1.3), 44, 0.8 * (i + 1), 1.3, i % 2 ? '#d9cbb4' : '#c8553a')
  for (const s of [-1, 1]) {
    L.solid({ x: cx, z: cz + s * 43.8, w: 44, d: 6.8, h: 4 })
    b.on('paint').finish(0.45, 0.4).box(cx, 7.4, cz + s * 45, 46, 0.25, 7, '#e9ebee')
    for (const o of [-20, -7, 7, 20]) b.box(cx + o, 0, cz + s * 47.4, 0.3, 7.4, 0.3, '#8d9096')
    for (let i = 0; i < 16; i++) k.stay(cx - 19 + i * 2.5, cz + s * (41 + (i % 4) * 1.3), s > 0 ? N : S, 'sit', undefined, 0.42, 0.8 * ((i % 4) + 1))
    for (const u of [866, 926]) t.on('paint').finish(0.5, 0.4).box(u, 0, cz + s * 40, 0.5, 21, 0.5, '#8d9096').box(u, 19, cz + s * 40, 0.4, 3, 4.4, '#e9ebee'), L.post(u, cz + s * 40, 0.4)
  }
  k.sign(['दादोजी कोंडदेव स्टेडियम', 'THANE STADIUM'], 857.4, 4.2, -1360, W, 12, 1.9, '#1f3f7a', '#ffffff', b, 0.24)
  for (const o of [-5, 5]) b.on('paint').finish(0.5, 0.3).box(858, 0, cz + o, 0.24, 5, 0.24, '#4a4d54')

  // Central Park, Kolshet
  garden(k, { x1: 860, x2: 932, z1: -1532, z2: -1424 }, { trees: 18, middle: 'fountain' })
  k.pond(k.oval(916, -1500, 9, 14, 20), 0.03, '#d6c8b0')
  playground(k, new Here(872, -1512))
  playground(k, new Here(872, -1446))
  archway(k, new Here(858.4, -1479, W), 9, 5.4, ['ठाणे सेंट्रल पार्क', 'THANE CENTRAL PARK'], '#e9e4d8', '#2f6b4f')
  k.ways.push({ x: 854, z: -1479, r: 7 })
  k.mill({ x1: 866, x2: 924, z1: -1486, z2: -1472 }, 14, ['stand', 'photo', 'talk', 'call'])
  shore(k, -1530, -1310, 0)

  // Kolshet: new towers with a view of the water
  for (const [i, [x, z]] of [[874, -1562], [908, -1562], [874, -1602], [908, -1602], [874, -1642], [908, -1642]].entries()) highrise(k, x, z, 19, 18, [84, 70, 62, 92, 76, 66][i], i)
  pool(k, 891, -1582, 6, 4)
  carPark(k, { x1: 884, x2: 898, z1: -1628, z2: -1616 }, N, 0.6)
  for (const [x, z] of [[891, -1560], [891, -1602], [891, -1644], [926, -1580], [926, -1622], [862, -1582], [862, -1622]]) k.put(k.pick(['palm', 'tree'] as const), x, z)
  k.mill({ x1: 886, x2: 896, z1: -1596, z2: -1590 }, 6)
  wild(k, 26, () => 858, 936, -1660, -1536, ['rain', 'palm', 'bush'])
  shore(k, -1660, -1536, 40)
  kerbside(k, block('fort'), { trees: ['rain', 'tree', 'palm'], each: 11, carts: 14, park: ['auto', 'car', 'scooter'] })
  kerbside(k, block('creek'), { trees: ['rain', 'tree', 'palm'], each: 11, carts: 14, park: ['auto', 'car', 'scooter'] })
}

/* ---------- up Ghodbunder Road ---------- */

/** Majiwada: the flyover, the hospital, and a mall everybody means when they say Thane. */
function majiwada(k: Site) {
  const p = L.plot('majiwada')
  k.floor('paving', p, '#d2c6b4', 0.12)
  glass(k, 787, -1460, 48, 52, 24, '#dfe8ff', { name: 'SAROVAR MALL', fins: '#e8762a', a: 0 })
  k.sign(['सरोवर मॉल', 'SAROVAR MALL'], 762.6, 20, -1460, W, 18, 3, '#e8432f', '#ffffff', k.b)
  carPark(k, { x1: 763, x2: 810, z1: -1500, z2: -1489 }, N, 0.8)
  const ward = new Here(800, -1518, N)
  ward.box(k.b.on('plaster'), 0, 0, 0, 15, 14, 62, '#f1ead8').box(k.b, 0, 0, 14, 16.4, 0.5, 63.4, '#2f6b8f').block(0, 0, 15, 62, 14)
  for (const y of [1, 4.4, 7.8, 11]) panes(k, ward, 7.53, y, 2.2, 1.7, Array.from({ length: 13 }, (_, i) => (i - 6) * 4.6).filter((l) => y > 4 || Math.abs(l) > 5))
  k.sign(['जिल्हा सामान्य रुग्णालय', 'CIVIL HOSPITAL'], 800, 16.4, -1510, N * -1, 16, 1.9, '#ffffff', '#c8352b', k.b, 0.2)
  for (let i = 0; i < 2; i++) k.put('car', 790 + i * 7, -1506, E, { tone: '#ffffff' })
  for (const [i, z] of [-1494, -1468, -1442].entries()) highrise(k, 825, z, 17, 16, [58, 74, 64][i], i + 3)
  for (const [x, z] of [[766, -1506], [814, -1456], [814, -1480], [790, -1432]]) k.put(k.pick(['palm', 'tree'] as const), x, z)
  k.mill({ x1: 763, x2: 812, z1: -1434, z2: -1431 }, 12)
  busStop(k, new Here(755.6, -1480, W), 'MAJIWADA NAKA')
  kerbside(k, block('majiwada'), { trees: ['tree', 'palm'], each: 11, carts: 9, park: ['auto', 'car'] })
}

/** Brahmand: phase after phase of towers round one long garden, with Manpada's market on the corner. */
function brahmand(k: Site) {
  const p = L.plot('brahmand')
  k.floor('paving', p, '#cfc4b2', 0.12)
  for (const [i, [x, z]] of [[773, -1637], [798, -1637], [823, -1637], [823, -1610], [823, -1583], [773, -1610], [773, -1583]].entries()) highrise(k, x, z, 17, 16, [46, 52, 48, 56, 50, 44, 54][i], i + 2)
  garden(k, { x1: 785, x2: 811, z1: -1625, z2: -1579 }, { trees: 10, middle: 'gazebo' })
  playground(k, new Here(798, -1589))
  archway(k, new Here(762, -1597, W), 8, 5.6, ['ब्रह्मांड', 'BRAHMAND · PHASE 1 TO 8'], '#efe0c6', '#7a4a2c')
  k.ways.push({ x: 759, z: -1597, r: 6 })
  market(k, { x1: 764, x2: 800, z1: -1568, z2: -1553 })
  k.sign(['मानपाडा बाजार', 'MANPADA MARKET'], 782, 3.4, -1551.4, S, 8, 1.5, '#2f6b4f', '#ffffff', k.b, 0.18)
  temple(k, new Here(820, -1562, S), 0.8, '#fbf3e2', '#c8502f')
  tank(k, 806, -1570, 13)
  for (const [x, z] of [[786, -1646], [811, -1646], [811, -1628], [785, -1572]]) k.put('palm', x, z)
  k.mill({ x1: 764, x2: 832, z1: -1551.6, z2: -1550.8 }, 12)
  kerbside(k, block('brahmand'), { trees: ['tree', 'rain', 'palm'], each: 9, carts: 10, park: ['auto', 'scooter', 'car'] })
}

/** Hiranandani Estate: columns, domes and lawns, as if Rome had been given a gym and a clubhouse. */
function estate(k: Site) {
  const { b } = k
  const q = block('estate')
  k.floor('grass', L.outline(q, -1.6, 4), '#a6c878', 0.12)
  k.floor('paving', { x1: 760, x2: 880, z1: -1741, z2: -1725 }, '#e0d2ba', 0.135)
  k.floor('paving', { x1: 760, x2: 880, z1: -1716, z2: -1710 }, '#d8c8ac', 0.135)
  for (const [i, [x, z]] of [[789, -1693], [828, -1693], [867, -1693], [789, -1770], [828, -1770], [867, -1770]].entries()) palace(k, x, z, 25, 20, [58, 71, 64, 68, 61, 74][i], z < -1733 ? S : N, i % 2 ? '#7f8f86' : '#b5653f')
  const [x, z] = [828, -1733]
  k.floor('grass', k.oval(x, z, 11, 7.4, 24), '#b8d888', 0.15)
  for (let i = 0; i < 18; i++) k.put('bloom', x + Math.cos(i * 0.349) * 9.4, z + Math.sin(i * 0.349) * 6, undefined, { tone: i % 2 ? '#ff7ab0' : '#ffd23f', s: 1.2, soft: true })
  b.on('plaster').box(x, 0.1, z, 4.4, 1.2, 4.4, '#d9c6a6').box(x, 1.3, z, 3, 14, 3, '#efe0c6').box(x, 15.3, z, 3.8, 0.5, 3.8, '#fbf3e2').add(new THREE.ConeGeometry(2.5, 3.4, 4), '#7f8f86', place(x, 17.5, z, 0, Math.PI / 4))
  for (const a of [N, S, E, W]) b.on('paint').finish(0.4, 0, 0.7).add(cyl(1.1, 1.1, 0.12, 18), '#fffaf0', place(x + Math.cos(a) * 1.54, 13.4, z + Math.sin(a) * 1.54, a === N || a === S ? HALF : 0, 0, a === E || a === W ? HALF : 0))
  L.solid({ x, z, w: 4.4, d: 4.4, h: 15 })
  archway(k, new Here(762, z, W), 11, 7, ['हिरानंदानी इस्टेट', 'HIRANANDANI ESTATE'], '#f2e6cf', '#a8794a')
  k.ways.push({ x: 759, z, r: 9 })
  for (const u of [776, 790, 804, 852, 866]) for (const s of [-1, 1]) k.put('palm', u, z + s * 9.6), k.put('bench', u + 6, z + s * 8.6, s > 0 ? N : S)
  k.mill({ x1: 772, x2: 878, z1: -1739, z2: -1727 }, 26, ['stand', 'call', 'talk', 'text'])
  carPark(k, { x1: 776, x2: 880, z1: -1716, z2: -1710.6 }, N, 0.6)
  pool(k, 848, -1790, 9, 4)
  for (const v of [-1682, -1700, -1770, -1786]) k.house(766.6, v, 9.6, 15, 9, 'deco', true)
  for (const [u, v] of [[808.6, -1700], [847.6, -1700], [808.6, -1764], [847.6, -1764], [808.6, -1786], [872, -1790], [786, -1790]]) k.put(k.pick(['palm', 'mast'] as const), u, v)

  // Vaghbil was a village long before it had a skyline
  for (let i = 0; i < 6; i++) cottage(k, new Here(896 - (i % 2) * 2, -1686 - i * 17, i % 2 ? W : E), 7, 8, 1 + (i % 2), k.pick(['#d98a5a', '#e9c46a', '#b5cfa0', '#e0a870']))
  k.sign(['वाघबीळ गाव', 'VAGHBIL VILLAGE'], 884, 3, -1733, W, 6, 1.5, '#7a4a2c', '#ffe9c0', b, 0.16)
  crops(k, { x1: 884, x2: 900, z1: -1796, z2: -1782 }, true)
  for (let i = 0; i < 6; i++) k.stay(886, -1690 - i * 15, k.r() * 6, k.pick(['stand', 'talk', 'crouch'] as const), k.pick([AUNTY, UNCLE, WOMAN]))
  bikes(k, 885, 893, -1716, N)
  shore(k, -1798, -1670, 0)
  for (const z of [-1700, -1740, -1776]) trawler(k, new Here(L.creekside(z) + 14, z, HALF + k.between(-0.3, 0.3), 0), k.pick(['#2f6f8f', '#c8452f', '#e9b23a']))
  hoarding(k, new Here(764, -1716, W), 6, 12, 6, 2)
  kerbside(k, q, { trees: ['palm', 'palm', 'tree'], each: 9, park: ['car', 'car', 'auto'] })
}

/** The far side of the creek: Parsik's hills, with Kalwa and Airoli standing in front of them. */
function parsik(k: Site) {
  const { b } = k
  const [x1, x2, z1, z2] = [1130, 1330, -1800, -1408]
  const high = (x: number, z: number) => {
    const back = L.smooth(x1 + 26, x1 + 120, x) * L.smooth(z1, z1 + 90, z) * L.smooth(z2, z2 - 90, z)
    return 0.3 + back * (44 + 22 * Math.sin(z * 0.013) + 12 * Math.sin(z * 0.031 + 1) + 5 * Math.sin(z * 0.08 + x * 0.05))
  }
  b.on('grass')
  mound(b, x1, x2, z1, z2, 9, 44, '#8fa873', high)
  b.on('plaster').box(x1, -2.6, (z1 + z2) / 2, 1.4, 3, z2 - z1, '#6f6452')
  for (let i = 0; i < 17; i++) k.put('mangrove', x1 - 2 + k.r() * 5, z1 + 12 + i * 21 + k.between(-6, 6), undefined, { y: -0.7, s: k.between(1.1, 1.7), soft: true })
  for (let i = 0; i < 6; i++) {
    const [z, w, h] = [z1 + 70 + i * 50 + k.between(-12, 12), k.between(14, 18), k.between(30, 66)]
    const x = x1 + 18 + (i % 3) * 5
    k.prism([{ x: x - 7, z: z + w / 2 }, { x: x + 7, z: z + w / 2 }, { x: x + 7, z: z - w / 2 }, { x: x - 7, z: z - w / 2 }], 0, h, 'faceA', k.pick(['#f1e6d6', '#e6ded2', '#f3dcc8', '#dfe4e6']))
  }
  wild(k, 26, () => x1 + 40, x1 + 90, z1 + 40, z2 - 40, ['rain', 'tree'])
}
