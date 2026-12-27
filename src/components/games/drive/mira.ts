import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { wild } from './coast'
import { AUNTY, BATTER, COP, DOG, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN } from './crowd'
import { bikes, parade, street } from './far'
import { stall } from './juhu'
import * as L from './land'
import { mound } from './navi'
import { archway, arched, bunting, busStop, carousel, carPark, church, cottage, crops, fountain, garden, glass, highrise, hoarding, hotel, lean, market, mosque, panes, playground, pool, pump, rider, school, shed, tank, temple, turf, wheel } from './props'
import { kerbside } from './roads'
import { Here, type Site } from './site'
import { bed, deck, flock, overhead } from './tracks'

/* Over the city line: Mira Road, Bhayandar, the fishing villages of Uttan, and the shore of Vasai Creek
   all the way round to Gaimukh. */

const HALF = Math.PI / 2
const [N, S, E, W] = [-HALF, HALF, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!
const cyl = (r1: number, r2: number, h: number, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n)

export function mira(k: Site) {
  miraRoad(k)
  shantiNagar(k)
}
export function bhayandar(k: Site) {
  market52(k)
  goldenNest(k)
  kashimira(k)
}

/** A roadside kitchen: string cots, a tandoor, a heap of tyres and people who have driven all night. */
export function dhaba(k: Site, at: Here, name: string[]) {
  const { b, t } = k
  lean(k, at, 7, 17, 3.6, '#c2452f')
  at.box(b.on('plaster'), -5, 0, 0, 3, 3.4, 15, '#e8d2a8').box(b, -5, 0, 3.4, 3.6, 0.3, 15.8, '#b5483a').block(-5, 0, 3, 15, 3)
  const p = at.at(3.9, 0)
  k.sign(name, p.x, 4.6, p.z, at.a, 11, 1.6, '#f1b21c', '#7a1f12', b, 0.2)
  for (let i = 0; i < 4; i++) {
    const l = (i - 1.5) * 4
    at.box(b.on('paint').finish(0.85), 1.2, l, 0.42, 1, 0.1, 2, '#e6d6b0').box(b, 1.2, l, 0, 0.12, 0.42, 1.7, '#7a5230')
    if (i % 2) k.stay(at.at(1.5, l).x, at.at(1.5, l).z, at.a, 'sit', k.pick([MAN, UNCLE]), 0.5)
  }
  for (let i = 0; i < 9; i++) at.add(t.on('paint').finish(0.9), new THREE.TorusGeometry(0.46, 0.17, 6, 12), '#17171a', 2.2, 9.6 + (i % 3) * 1.05, 0.2 + Math.floor(i / 3) * 0.32, HALF)
  k.stay(at.at(-1.6, 3).x, at.at(-1.6, 3).z, at.a, 'serve', LAD)
  k.stay(at.at(3.4, 10.4).x, at.at(3.4, 10.4).z, at.a, 'crouch', LAD)
}

/* ---------- Mira Road ---------- */

/** Naya Nagar: shops all the way round, a mosque in the middle, and dinner on the pavement. */
function miraRoad(k: Site) {
  const p = L.plot('mira-road')
  k.floor('paving', p, '#c8b8a2', 0.12)
  parade(k, p.z2 - 5.8, p.x1, p.x2, 11.4, 12, 22)
  parade(k, p.z1 + 5.8, p.x1, p.x2, 11.4, 12, 24)
  street(k, p.x2 - 5.8, p.z1 + 12, p.z2 - 12, 11.4, 13, 24)
  street(k, p.x1 + 5.8, p.z1 + 12, -1561, 11.4, 11, 20)
  street(k, p.x1 + 5.8, -1541, p.z2 - 12, 11.4, 11, 20)
  archway(k, new Here(-20.2, -1551, W), 9, 5.6, ['नया नगर', 'NAYA NAGAR'], '#efe8d8', '#2f7d56')
  k.ways.push({ x: -23.5, z: -1551, r: 7 })
  mosque(k, new Here(15, -1580, S), 1.15)
  k.floor('plaster', { x1: 3, x2: 27, z1: -1571.4, z2: -1559.6 }, '#f2ede0', 0.135)
  fountain(k, 15, -1565.4, 2.3)
  for (const x of [5.4, 24.6]) k.put('palm', x, -1562)
  for (let i = 0; i < 6; i++) stall(k, new Here(-3 + i * 7, -1543.6, N), i + 2)
  for (const x of [-6, 8, 22, 36]) bunting(k, x, -1558, x, -1541, 6)
  k.mill({ x1: -6, x2: 36, z1: -1557, z2: -1548 }, 24, ['stand', 'sip', 'text', 'call', 'sip', 'stand'])
  k.society(4, -1521, 17, 13, 22, 3, 'NOOR MANZIL', N)
  k.society(26, -1521, 17, 13, 22, 9, 'POONAM CHS', N)
  bikes(k, -2, 11, -1531.6, N)
  bikes(k, 20, 33, -1531.6, N)
  tank(k, 33, -1587, 14)
  for (const [x, z] of [[-3, -1590], [-4, -1572], [32, -1566], [15, -1506], [-5, -1508], [35, -1508]]) k.put(k.pick(['tree', 'rain'] as const), x, z, undefined, { s: 0.85 })
  k.stay(30, -1555, E, 'stand', DOG)
  busStop(k, new Here(-21.9, -1520, W), 'MIRA ROAD · 10, 22')
  kerbside(k, block('mira-road'), { trees: ['tree', 'rain'], each: 10, carts: 9, park: ['auto', 'auto', 'scooter'], wires: true })
}

/** Shanti Nagar: the same five floors again and again, sector by sector, round one good garden. */
function shantiNagar(k: Site) {
  const { b } = k
  const p = L.plot('shanti-nagar')
  k.floor('paving', p, '#cdbfaa', 0.12)
  for (const z of [p.z2 - 5.4, p.z1 + 5.4]) {
    parade(k, z, p.x1, 121.6, 10.6, 9.5, 13)
    parade(k, z, 134.4, p.x2, 10.6, 9.5, 13)
  }
  for (const [z, a] of [[p.z2 + 1, S], [p.z1 - 1, N]] as const) {
    archway(k, new Here(128, z, a), 8, 5.6, ['शांती नगर', 'SHANTI NAGAR'], '#f0e2c8', '#b5563a')
    k.ways.push({ x: 128, z: z + Math.sin(a) * 3, r: 6.4 })
  }
  for (const [i, x] of [82, 107, 149, 173.6].entries()) {
    k.society(x, -1583, 19, 13, 16, i + 4, `SECTOR ${i + 1}`, S)
    k.society(x, -1517, 19, 13, 16, i + 11, `SECTOR ${i + 5}`, N)
    bikes(k, x - 9, x - 3, -1574.4, S)
    bikes(k, x + 3, x + 9, -1525.6, N)
    for (const z of [-1571.6, -1528.4]) k.put(k.pick(['tree', 'rain', 'palm'] as const), x + 11.6, z, undefined, { s: 0.85 })
  }
  // a white marble temple on one side, a school on the other
  k.floor('plaster', { x1: 74, x2: 103, z1: -1558, z2: -1542 }, '#f4f0e6', 0.135)
  temple(k, new Here(86, -1550, E), 0.9, '#fbfaf5', '#e6dfd0', '#e9c46a')
  for (let i = 0; i < 6; i++) k.stay(k.between(96, 102), k.between(-1556, -1544), k.r() * 6, k.pick(['stand', 'talk', 'photo'] as const), k.pick([AUNTY, WOMAN, UNCLE]))
  garden(k, { x1: 107, x2: 149, z1: -1568, z2: -1532 }, { trees: 8, middle: 'gazebo' })
  playground(k, new Here(140, -1539.4))
  school(k, new Here(176, -1550, W), 32, ['शांती विद्यालय', 'SHANTI NAGAR SCHOOL'], '#f6dfa0', '#a8452f')
  k.floor('sand', { x1: 153, x2: 170, z1: -1566, z2: -1534 }, '#c9a878', 0.135)
  for (let i = 0; i < 10; i++) k.stay(k.between(154, 168), k.between(-1564, -1536), k.r() * 6, k.pick(['jump', 'talk', 'stand', 'hail'] as const), k.pick([STUDENT, GIRL, LAD]))
  k.sign(['जैन मंदिर', 'JAIN TEMPLE'], 74, 2.8, -1540, W, 4.4, 1.3, '#8a5a2c', '#fff4dc', b, 0.16)
  k.mill({ x1: 124, x2: 132, z1: -1602, z2: -1572 }, 7)
  k.mill({ x1: 124, x2: 132, z1: -1528, z2: -1496 }, 7)
  kerbside(k, block('shanti-nagar'), { trees: ['tree', 'rain'], each: 10, carts: 11, park: ['auto', 'scooter', 'car'], wires: true })
}

/* ---------- Bhayandar ---------- */

/** One big shrine with fifty-one small ones round it, between a vegetable market and all the steel plates in India. */
function market52(k: Site) {
  const { b, t } = k
  const p = L.plot('bhayandar')
  k.floor('paving', p, '#c4b299', 0.12)
  parade(k, p.z2 - 5.8, p.x1, p.x2, 11.4, 11, 20)
  street(k, p.x1 + 5.8, -1743.5, -1678, 11.4, 10, 19)
  street(k, p.x1 + 5.8, -1664, p.z2 - 12, 11.4, 10, 19)
  street(k, p.x2 - 5.8, -1743.5, -1678, 11.4, 11, 21)
  street(k, p.x2 - 5.8, -1664, p.z2 - 12, 11.4, 11, 21)
  // the way through to the market from both sides
  for (const [x, a] of [[p.x1 - 0.4, W], [p.x2 + 0.4, E]] as const) {
    k.sign(['भाईंदर मंडई', 'BHAYANDAR MARKET'], x, 6.2, -1671, a, 9, 1.9, '#2f6b4f', '#fff1cc', b, 0.24)
    for (const s of [-1, 1]) b.on('paint').finish(0.6).box(x, 0, -1671 + s * 5.2, 0.3, 7.4, 0.3, '#4a4d54')
    k.ways.push({ x: x + Math.cos(a) * 3, z: -1671, r: 6 })
  }
  market(k, { x1: -6.6, x2: 36.4, z1: -1666, z2: -1645 }, true)
  for (const x of [-4, 10, 24, 36]) bunting(k, x, -1677, x, -1666, 6)
  k.mill({ x1: -16, x2: 46, z1: -1676, z2: -1667.6 }, 18, ['stand', 'text', 'call', 'sip'])
  // the shrines: white cones on white boxes, all the way round
  const [x, z] = [15, -1702]
  k.floor('plaster', { x1: x - 21, x2: x + 21, z1: z - 21, z2: z + 21 }, '#f6f2e8', 0.135)
  temple(k, new Here(x, z, S), 1.3, '#fbfaf6', '#e9e0cc', '#e9c46a')
  const small = (u: number, v: number) => {
    b.on('plaster').box(x + u, 0.1, z + v, 2.5, 2.8, 2.5, '#fbfaf6').box(x + u, 2.9, z + v, 2.8, 0.24, 2.8, '#e0d5be').add(new THREE.ConeGeometry(1.35, 3.4, 8), '#fbfaf6', place(x + u, 4.8, z + v))
    t.on('paint').finish(0.35, 0.6).add(new THREE.SphereGeometry(0.2, 6, 5), '#e2a93b', place(x + u, 6.6, z + v))
    L.solid({ x: x + u, z: z + v, w: 2.5, d: 2.5, h: 3 })
  }
  for (let i = 0; i < 14; i++) small(-19.5 + i * 3, -19.5)
  for (let i = 1; i < 13; i++) small(-19.5, -19.5 + i * 3), small(19.5, -19.5 + i * 3)
  for (let i = 0; i < 14; i++) if (Math.abs(-19.5 + i * 3) > 4) small(-19.5 + i * 3, 19.5)
  k.sign(['बावन जिनालय', 'TEMPLE OF FIFTY TWO SHRINES'], x, 5.4, z + 21.4, S, 8, 1.6, '#b5762c', '#fff8e6', b, 0.2)
  for (const s of [-1, 1]) b.on('plaster').box(x + s * 4.4, 0, z + 21.2, 0.7, 6.4, 0.7, '#fbfaf6'), L.solid({ x: x + s * 4.4, z: z + 21.2, w: 0.8, d: 0.8, h: 3 })
  for (let i = 0; i < 9; i++) k.stay(x + k.between(-15, 15), z + k.between(13, 17), k.r() * 6, k.pick(['stand', 'talk', 'photo'] as const), k.pick([AUNTY, WOMAN, UNCLE, MAN]))
  // steel: pots by weight, stacked taller than the men who sell them
  shed(k, new Here(15, -1735.6, N), 11, 42, 5.6, '#a9bac4', ['भाईंदर स्टील मार्केट', 'STEEL UTENSIL MARKET'])
  for (let i = 0; i < 22; i++) for (let j = 0; j < 2 + (i % 3); j++) t.on('paint').finish(0.16, 0.95).add(cyl(0.4 - j * 0.05, 0.3 - j * 0.04, 0.42, 10), '#dfe5ea', place(-5 + i * 1.86, 0.34 + j * 0.4, -1742.2))
  for (let i = 0; i < 6; i++) k.stay(-3 + i * 7, -1743, N, i % 2 ? 'serve' : 'stand')
  kerbside(k, block('bhayandar'), { trees: ['tree', 'rain'], each: 11, carts: 9, park: ['auto', 'truck', 'scooter'], wires: true })
}

/** Towers round a circle, and in the middle of the circle, a golden nest. */
function goldenNest(k: Site) {
  const { b, t } = k
  const p = L.plot('golden-nest')
  k.floor('paving', p, '#d2c5b2', 0.12)
  for (const [i, x] of [82.6, 112, 143.4, 172.6].entries()) highrise(k, x, -1644, 19, 19, [82, 66, 92, 74][i], i + 1)
  const [x, z] = [127.6, -1688]
  k.floor('grass', k.oval(x, z, 17, 17, 28), '#a9cb78', 0.14)
  k.pond(k.oval(x, z, 10.4, 10.4, 26), 0.05, '#e2cfa4')
  b.on('plaster').add(cyl(2.4, 4, 2.4, 14), '#d8cbb4', place(x, 1.2, z))
  b.on('paint').finish(0.32, 0.85, 0.12)
  for (let i = 0; i < 15; i++) b.add(new THREE.TorusGeometry(2.5 + Math.sin(i * 0.42) * 0.9, 0.2, 5, 18), i % 2 ? '#e8b23a' : '#c98f22', place(x + Math.sin(i * 2.3) * 0.2, 2.6 + i * 0.16, z + Math.cos(i * 1.7) * 0.2, HALF + Math.sin(i) * 0.12, Math.cos(i * 2) * 0.12))
  for (const [u, v] of [[-0.9, 0.3], [0.9, 0.5], [0, -0.9]]) b.finish(0.3).add(new THREE.SphereGeometry(1, 12, 9), '#fbf4e2', place(x + u, 5, z + v, 0, 0, 0.1, 0.8, 1.15, 0.8))
  L.post(x, z, 4)
  for (let i = 0; i < 12; i++) k.put(i % 3 ? 'bloom' : 'palm', x + Math.cos(i * 0.5236) * 14, z + Math.sin(i * 0.5236) * 14, undefined, { tone: i % 3 ? '#ffc93c' : undefined, s: i % 3 ? 1.4 : 0.9 })
  for (let i = 0; i < 6; i++) k.stay(x + Math.cos(i * 1.05 + 0.26) * 19, z + Math.sin(i * 1.05 + 0.26) * 19, i * 1.05 + 0.26 + Math.PI, k.pick(['photo', 'stand', 'text'] as const))
  // the corporation
  glass(k, 93, -1726, 38, 20, 30, '#cfe2ec', { round: 6, fins: '#f4efe4' })
  k.sign(['मिरा भाईंदर महानगरपालिका', 'MIRA BHAYANDAR MUNICIPAL CORPORATION'], 93, 8.6, -1736.2, N, 26, 3, '#14365a', '#ffffff', b, 0.2)
  for (const [i, c] of ['#e8762a', '#f4f1ea', '#2f8a4c'].entries()) b.on('paint').finish(0.8).box(116, 11.6 - i * 0.5, -1737.6, 2.4, 0.5, 0.04, c)
  b.finish(0.4, 0.6).box(114.7, 0, -1737.6, 0.14, 12.4, 0.14, '#d8d6d0')
  k.mill({ x1: 76, x2: 112, z1: -1743, z2: -1739 }, 8)
  garden(k, { x1: 73, x2: 104, z1: -1712, z2: -1662 }, { trees: 8, middle: 'gazebo' })
  // the club: water, a pitch behind nets and somewhere to park
  pool(k, 163, -1676, 8, 5.4)
  turf(k, { x1: 153, x2: 181, z1: -1709, z2: -1690 })
  playground(k, new Here(177, -1674))
  carPark(k, { x1: 122, x2: 146, z1: -1726, z2: -1712 }, N, 0.8, ['car', 'hatch', 'car'])
  parade(k, -1737.6, 122, p.x2, 11, 10, 18)
  highrise(k, 171, -1722.6, 17, 14, 58, 5)
  for (const [u, v] of [[108, -1666], [148, -1664], [150, -1714], [107, -1710], [154, -1726]]) k.put('rain', u, v, undefined, { s: 0.85 })
  k.sign(['गोल्डन नेस्ट सर्कल', 'GOLDEN NEST'], 70.4, 3, -1688, W, 7, 1.7, '#8a5a1c', '#fff1cc', b, 0.24)
  k.mill({ x1: 110, x2: 146, z1: -1668, z2: -1658 }, 10)
  kerbside(k, block('golden-nest'), { trees: ['rain', 'palm', 'mast'], each: 9, carts: 12, park: ['auto', 'car', 'scooter'], wires: false })
}

/** Where three highways meet: a king on his horse, diesel, hot rotis, and lorries asleep in rows. */
function kashimira(k: Site) {
  const { b } = k
  const p = L.plot('kashimira')
  k.floor('paving', p, '#c0b09a', 0.12)
  // the statue stands where everybody turning for Thane has to look at it
  const [x, z] = [243, -1727]
  k.floor('grass', k.oval(x, z, 14.5, 14.5, 26), '#a9cb78', 0.14)
  for (let i = 0; i < 3; i++) b.on('plaster').add(cyl(7.4 - i * 1.3, 7.6 - i * 1.3, 0.5, 20), i % 2 ? '#cbb9a0' : '#ddceb6', place(x, 0.3 + i * 0.45, z))
  rider(k, new Here(x, z, W, 1.35))
  for (let i = 0; i < 20; i++) k.put('bloom', x + Math.cos(i * 0.314) * 10.4, z + Math.sin(i * 0.314) * 10.4, undefined, { tone: i % 2 ? '#ff8a2c' : '#ffc93c', s: 1.4, soft: true })
  for (const [u, v] of [[-13, -9], [-13, 9], [4, -14.6], [4, 14.6]]) {
    b.on('paint').finish(0.7).box(x + u, 0, z + v, 0.14, 9.4, 0.14, '#8a6a3a').add(new THREE.ConeGeometry(0.9, 2.6, 3), '#f07818', place(x + u - 1.2, 8.7, z + v, 0, 0, HALF, 1, 1, 0.08))
    L.post(x + u, z + v, 0.3)
  }
  k.sign(['छत्रपती शिवाजी महाराज चौक', 'KASHIMIRA'], 227, 2.8, -1712, W, 9, 1.7, '#b5483a', '#fff4dc', b, 0.24)
  k.snap(230, z, W)
  for (let i = 0; i < 7; i++) k.stay(k.between(228, 233), z + k.between(-12, 12), k.pick([E, N, S]), k.pick(['photo', 'stand', 'call'] as const))
  const hall = new Here(279, -1731, W)
  hall.box(b.on('plaster'), 0, 0, 0, 12, 7.4, 22, '#f1e4c4').box(b, 0, 0, 7.4, 13.4, 0.4, 23.4, '#8a3a2c').box(b, 0, 0, 3.7, 12.3, 0.3, 22.3, '#c9563a').block(0, 0, 12, 22, 7)
  for (const y of [0.8, 4.4]) panes(k, hall, 6.03, y, 1.4, 1.7, [-8, -5, 5, 8, 0])
  k.sign(['काशिमीरा पोलीस ठाणे', 'POLICE STATION'], hall.at(6.2, 0).x, 6.7, -1731, W, 12, 1.4, '#1f3f7a', '#ffffff', b)
  for (let i = 0; i < 3; i++) k.stay(270 - i * 1.6, -1736 + i * 4, W, k.pick(['stand', 'talk', 'call'] as const), COP)
  k.floor('asphalt', { x1: 225, x2: 252, z1: -1705, z2: -1684 }, '#ffffff', 0.13)
  pump(k, new Here(241, -1694.6, W), 'GHAT FUELS', '#2b6fb0')
  k.ways.push({ x: 223, z: -1700, r: 5 }, { x: 223, z: -1689, r: 5 })
  carPark(k, { x1: 256, x2: 292, z1: -1712, z2: -1678 }, N, 0.55, ['truck'])
  dhaba(k, new Here(238, -1668, W), ['पाजी दा ढाबा', 'PAAJI DA DHABA'])
  hotel(k, new Here(247, -1632, W), 26, 22, 'HIGHWAY PALACE', '#f2dcc0', '#a8452f')
  // the hamlet at the foot of the hill, older than the highway
  k.floor('sand', { x1: 260, x2: 293, z1: -1672, z2: -1612 }, '#b98a5e', 0.13)
  for (const [i, [u, v]] of [[267, -1664], [284, -1660], [270, -1644], [286, -1640], [268, -1624], [285, -1620]].entries()) cottage(k, new Here(u, v, i % 2 ? W : E), 6, 7.4, 1, k.pick(['#d98a5a', '#c9764a', '#e0a870', '#b5cfa0']))
  crops(k, { x1: 274.6, x2: 281, z1: -1656, z2: -1618 })
  tank(k, 277, -1669, 11)
  k.sign(['काजूपाडा', 'KAJUPADA'], 262.4, 2.8, -1676, W, 5, 1.4, '#7a4a2c', '#ffe9c0', b, 0.16)
  for (let i = 0; i < 7; i++) k.stay(k.between(263, 290), k.between(-1652, -1650), k.r() * 6, k.pick(['stand', 'crouch', 'talk', 'push'] as const), k.pick([AUNTY, UNCLE, WOMAN, LAD]))
  for (const [u, v] of [[291, -1650], [264, -1634], [291, -1630], [263, -1654], [258, -1660], [258, -1614]]) k.put(k.pick(['tree', 'palm', 'rain'] as const), u, v)
  hoarding(k, new Here(230, -1652, W), 6, 12, 6, 3)
  for (const [u, v] of [[229, -1680], [233, -1613], [256, -1674]]) k.put('tree', u, v)
  kerbside(k, block('kashimira'), { trees: ['tree', 'rain'], each: 12, carts: 12, park: ['auto', 'truck', 'auto'], wires: true })
}
