import * as THREE from 'three'
import { place } from '../shared/models'
import { AUNTY, COP, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN } from './crowd'
import { wild } from './coast'
import { parade } from './far'
import { halt, link, steps } from './fort'
import { airliner } from './juhu'
import * as L from './land'
import { FEET, HARBOUR_LONG, HARBOUR_STOPS, harbourAt, HUB, PIER } from './network'
import { archway, busStop, carPark, cricket, crops, fountain, garden, glass, highrise, hoarding, hotel, market, playground, pool, school, shed, tank, temple, turf } from './props'
import { kerbside } from './roads'
import { Here, type Site } from './site'
import { flock } from './tracks'

/* Navi Mumbai: a city drawn on a blank sheet in the seventies. Wide roads, sector numbers, flamingos on the creek
   and an airport of its own, with a bridge and a metro line to Thane. */

const HALF = Math.PI / 2
const [N, S, E, W] = [-HALF, HALF, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!
const cyl = (r1: number, r2: number, h: number, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n)
const { PALM, BELAPUR, AIROLI } = L
/** Between the kerbs of the two long roads. */
const [X1, X2] = [PALM + 12, BELAPUR - 12]

/* ---------- Seawoods and Vashi ---------- */

export function vashi(k: Site) {
  // the roads lie on this
  for (let z = -1306.5; z < -583; z += 40) for (const x of [1282, 1331, 1380]) k.b.on('asphalt').floor(cell(x, Math.min(1428, x + 49), z, Math.min(-583, z + 40)), 0.06, '#ffffff')
  seawoods(k)
  stadium(k)
  promenade(k)
  offices(k)
  airfield(k)
}
const cell = (x1: number, x2: number, z1: number, z2: number) => [{ x: x1, z: z2 }, { x: x2, z: z2 }, { x: x2, z: z1 }, { x: x1, z: z1 }]

/** A mall you could land a plane in, towers behind it, and a garden between the two. */
function seawoods(k: Site) {
  const { b, t } = k
  k.floor('paving', { x1: X1, x2: X2, z1: -829, z2: -601 }, '#cfc6ba', 0.12)
  // the mall: long, white and curved at both ends
  const [x, z, w, d] = [1372, -642, 66, 62]
  const line = [...arc(x + w / 2 - 14, z - d / 2 + 14, 14, -HALF, 0), ...arc(x + w / 2 - 14, z + d / 2 - 14, 14, 0, HALF), { x: x - w / 2, z: z + d / 2 }, { x: x - w / 2, z: z - d / 2 }].reverse()
  k.prism(line, 0.1, 21, 'glass', '#dfe8ff', '#e8e4dc')
  L.solid({ x, z, w, d, h: 21 })
  b.on('plaster')
  for (const y of [5.4, 11, 16.6]) b.strip([...line, line[0]], -1.1, 0.1, y, '#f4f1ea').strip([...line, line[0]], -1.12, -1.08, y - 0.9, '#f4f1ea', false, y)
  for (let i = 0; i < 6; i++) b.on('paint').finish(0.15, 0.4, 0.4).add(new THREE.SphereGeometry(4.4, 16, 8, 0, Math.PI * 2, 0, HALF), '#a9d2dc', place(x - 22 + (i % 3) * 22, 20.6, z - 14 + Math.floor(i / 3) * 28, 0, 0, 0, 1, 0.5, 1))
  k.sign(['सीवूड्स', 'SEAWOODS MALL'], x + w / 2 + 1.3, 14, z, E, 30, 4.4, '#8a1f4f', '#ffffff', b, 0.3)
  k.sign(['SEAWOODS MALL'], x, 14, z + d / 2 + 0.4, S, 26, 3.4, '#8a1f4f', '#ffffff', b, 0.3)
  for (let i = 0; i < 5; i++) hoarding(k, new Here(x + w / 2 + 0.6, z - 24 + i * 12, E, 3), 0, 9, 4)
  t.on('paint').finish(0.2, 0.3, 1.2)
  for (let v = -26; v <= 26; v += 6.5) t.box(x + w / 2 + 0.06, 0.3, z + v, 0.08, 3.4, 5, '#ffe2ae')
  b.on('paint').finish(0.4, 0.2).box(x + w / 2 + 3, 4.6, z, 6, 0.4, 16, '#8a1f4f')
  for (const v of [-7, 7]) b.box(x + w / 2 + 5.4, 0, z + v, 0.4, 4.6, 0.4, '#e9ebee'), L.post(x + w / 2 + 5.4, z + v, 0.4)
  fountain(k, 1321, -642, 4)
  carPark(k, { x1: 1304, x2: 1334, z1: -632, z2: -604 }, E, 0.8)
  carPark(k, { x1: 1304, x2: 1334, z1: -684, z2: -652 }, E, 0.7, ['car', 'hatch', 'taxi'])
  k.mill({ x1: 1406, x2: 1408, z1: -668, z2: -614 }, 26, ['stand', 'call', 'text', 'talk', 'photo'])

  /* flats: six towers round a garden and a pool */
  k.floor('grass', { x1: X1 + 2, x2: X2 - 2, z1: -826, z2: -692 }, '#aac47a', 0.13)
  const homes: [number, number, number][] = [[1314, -706, 74], [1314, -760, 92], [1314, -812, 80], [1396, -706, 88], [1396, -760, 70], [1396, -812, 96]]
  homes.forEach(([u, v, h], i) => highrise(k, u, v, 19, 19, h, i))
  garden(k, { x1: 1332, x2: 1378, z1: -790, z2: -736 }, { trees: 10, middle: 'fountain' })
  pool(k, 1355, -716, 9, 5)
  playground(k, new Here(1355, -808))
  for (const [u, v] of [[1335, -700], [1376, -700], [1335, -820], [1376, -820], [1314, -734], [1314, -786], [1396, -734], [1396, -786]]) k.put(k.pick(['rain', 'palm', 'tree'] as const), u, v)
  k.mill({ x1: 1330, x2: 1380, z1: -731, z2: -726 }, 9)
  k.sign(['सेक्टर ४०', 'SECTOR 40 · SEAWOODS'], X1 + 0.4, 2.6, -733, W, 6, 1.4, '#1f5a7a', '#ffffff', t, 0.12)
  kerbside(k, block('seawoods'), { trees: ['palm', 'rain', 'tree'], each: 9, carts: 11, park: ['auto', 'car', 'scooter'] })
  busStop(k, new Here(1300, -770, W), 'SEAWOODS SECTOR 40')
}
const arc = (x: number, z: number, r: number, a: number, b: number) => Array.from({ length: 7 }, (_, i) => ({ x: x + Math.cos(a + ((b - a) * i) / 6) * r, z: z + Math.sin(a + ((b - a) * i) / 6) * r }))

/** The cricket ground, with a roof like a string of sails, and Vashi's sectors to the north of it. */
function stadium(k: Site) {
  const { b, t } = k
  k.floor('paving', { x1: X1, x2: X2, z1: -1069, z2: -851 }, '#cbbfb2', 0.12)
  const [x, z] = [1355, -905]
  const [rx, rz] = [1, 0.98]
  const bowl = (p: [number, number][], hue: string, from = 0, wide = Math.PI * 2) => b.add(new THREE.LatheGeometry(p.map(([u, v]) => new THREE.Vector2(u, v)), Math.max(3, Math.round(wide * 9)), from, wide), hue, place(x, 0.1, z, 0, 0, 0, rx, 1, rz))
  k.floor('grass', k.oval(x, z, 33, 32, 30), '#cfe0a4', 0.13)
  cricket(k, { x1: x - 21, x2: x + 21, z1: z - 25, z2: z + 25 })
  b.on('plaster')
  bowl([[33, 1.4], [33, 0]], '#1f3f7a')
  // seats in blocks of colour, lower and upper
  const tones = ['#2b5fae', '#e8762a', '#f0ece2', '#2b8f6a']
  for (let i = 0; i < 16; i++) {
    const [a, wide] = [(i / 16) * Math.PI * 2, Math.PI / 8 - 0.03]
    bowl([[41, 6], [33.4, 1.4]], tones[i % 4], a, wide)
    bowl([[49, 14], [42, 7.6]], tones[(i + 2) % 4], a, wide)
  }
  bowl([[42, 7.6], [41, 6]], '#c9c2b6')
  bowl([[50.4, 0], [50.4, 14.4]], '#e9e4da')
  bowl([[50.4, 14.4], [49, 14]], '#c9c2b6')
  b.on('paint').finish(0.4, 0.3)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    bowl([[53, 17.5], [47, 20.5], [40, 19]], i % 2 ? '#ffffff' : '#e6ebef', a, Math.PI / 8)
    bowl([[40, 18.9], [47, 20.4], [53, 17.4]], '#cfd6db', a, Math.PI / 8)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    b.box(x + c * 50.8, 0, z + s * 49.8, 0.9, 18, 0.9, '#8d9399', a)
    L.solid({ x: x + c * 48, z: z + s * 47, w: 6, d: 20, h: 16, a })
    t.on('paint').finish(0.3, 0, 0.9).box(x + c * 50.7, 0.4, z + s * 49.7, 0.1, 3.4, 6, '#ffd89a', a + 0.196)
  }
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [px, pz] = [x + u * 41, z + v * 40]
    b.on('paint').finish(0.5, 0.4).box(px, 0, pz, 0.8, 36, 0.8, '#8d9096')
    b.finish(0.3, 0, 3).add(new THREE.BoxGeometry(6, 4, 0.4), '#fff6dc', place(px, 36, pz, 0, Math.atan2(-u, -v)))
    L.post(px, pz, 0.7)
  }
  for (let i = 0; i < 90; i++) {
    const [a, r] = [k.r() * Math.PI * 2, k.between(35, 40)]
    k.stay(x + Math.cos(a) * r, z + Math.sin(a) * r * rz, a + Math.PI, 'sit', undefined, 0.42, 1.4 + (r - 33.4) * 0.6)
  }
  k.sign(['नवी मुंबई क्रीडा संकुल', 'NAVI MUMBAI STADIUM'], x + 51.6, 11, z, E, 26, 4, '#1f3f7a', '#ffffff', b, 0.3)
  k.sign(['VASHI STADIUM'], x - 51.6, 11, z, W, 24, 3.4, '#1f3f7a', '#ffffff', b, 0.3)

  /* sectors: a ring of houses with shops, a school and a temple inside */
  const p = k.round({ x1: X1 + 1, x2: X2 - 1, z1: -1068, z2: -964 }, { deep: 13, low: 12, high: 24, skip: 's' })
  k.floor('sand', { x1: p.x1 + 1, x2: p.x2 - 1, z1: p.z1 + 1, z2: -966 }, '#cbb48e', 0.13)
  school(k, new Here(1356, -1040, S), 34, ['सेक्टर ९ विद्यालय', 'VASHI SCHOOL'], '#f6dfa0', '#2f6b8f')
  for (let i = 0; i < 16; i++) k.stay(k.between(1336, 1376), k.between(-1026, -1016), k.r() * 6, k.pick(['jump', 'talk', 'stand', 'bat'] as const), k.pick([STUDENT, GIRL, LAD]))
  garden(k, { x1: 1322, x2: 1352, z1: -1008, z2: -970 }, { trees: 7, middle: 'gazebo' })
  temple(k, new Here(1376, -986, S), 1, '#fbe9c8', '#e8762a')
  turf(k, { x1: 1358, x2: 1388, z1: -1014, z2: -1002 })
  kerbside(k, block('vashi'), { trees: ['rain', 'tree', 'palm'], each: 9, carts: 8, park: ['auto', 'scooter', 'car'], wires: true })
  busStop(k, new Here(1410, -1040, E), 'VASHI SECTOR 9')
}

/** Along the creek: a cycle path, a place to look at flamingos from, and somewhere to sit. */
function promenade(k: Site) {
  const { b, t } = k
  k.floor('grass', { x1: 1251, x2: 1278, z1: -1290, z2: -587 }, '#a9c67c', 0.12)
  k.floor('paving', { x1: 1252.4, x2: 1257, z1: -1288, z2: -588 }, '#d8c6a8', 0.14)
  k.floor('asphalt', { x1: 1259, x2: 1262.4, z1: -1288, z2: -588 }, '#c9604a', 0.14)
  for (let z = -1284; z < -590; z += 12) k.mark(1260.7, z, 0.12, 3, '#ffffff', 0.16)
  for (let z = -1286; z < -589; z += 3) t.on('paint').finish(0.5, 0.4).box(1251.4, 0.1, z, 0.08, 1.05, 0.08, '#e9ebee')
  t.box(1251.4, 1.1, -937.5, 0.1, 0.07, 697, '#e9ebee').box(1251.4, 0.6, -937.5, 0.05, 0.05, 697, '#e9ebee')
  for (let z = -1280; z < -592; z += 17) {
    k.put('palm', 1264.6, z, undefined, { s: k.between(0.95, 1.2) })
    k.put('bench', 1257.6, z + 8, W)
    if (k.r() < 0.6) k.stay(1257.6, z + 8, W, 'sit', undefined, 0.47)
    if (k.r() < 0.5) k.stay(1253, z + 4, W, k.pick(['photo', 'stand', 'call'] as const), k.pick([UNCLE, AUNTY, WOMAN, LAD]))
  }
  // decks out over the mud, and who they are for
  for (const z of [-1180, -985, -760]) {
    b.on('plaster').box(1240, 0.3, z, 24, 0.2, 5, '#a5783f')
    for (const o of [-2.4, 2.4]) b.box(1240, 1.2, z + o, 24, 0.1, 0.1, '#7a5230')
    for (const u of [1230, 1238, 1246]) for (const o of [-2.2, 2.2]) b.box(u, -3, z + o, 0.3, 4.2, 0.3, '#7a5230')
    b.add(new THREE.ConeGeometry(4, 1.8, 4), '#8a4a2c', place(1231, 4.6, z, 0, Math.PI / 4))
    flock(k, 46, 1186, 1224, z - 24, z + 24, -1.34)
    k.sign(['फ्लेमिंगो पॉइंट', 'FLAMINGO POINT'], 1256, 2.6, z - 5, E, 4.4, 1.2, '#2f6b45', '#ffffff', t, 0.12)
  }
  for (const [u, z, w, d] of [[1200, -1180, 34, 28], [1204, -985, 30, 26], [1202, -760, 32, 28]]) b.on('sand').add(new THREE.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, HALF), '#6d5a48', place(u, -1.75, z, 0, 0, 0, w, 0.6, d))
  for (const [u, z] of [[1130, -1100], [1080, -940], [1150, -860], [1060, -1220], [1010, -1090], [1120, -700]]) k.put('boat', u, z, k.r() * 6, { y: -1.5, soft: true, tone: k.pick(['#2f6fb0', '#c43b2f', '#3f8a55', '#e0932f']) })
  for (let z = -1270; z < -600; z += 62) garden(k, { x1: 1266, x2: 1277.6, z1: z, z2: z + 26 }, { trees: 2, middle: 'none' })
  kerbside(k, block('promenade'), { trees: ['palm'], each: 9, carts: 16, park: ['car', 'bike'] })
  archway(k, new Here(1279, -615, E), 10, 5, ['पाम बीच मार्ग', 'PALM BEACH ROAD'], '#f1e4cc', '#2f7f7a')
}

/** Glass on the inland side of the metro: the offices half the city takes the train to. */
function offices(k: Site) {
  const { t } = k
  k.floor('paving', { x1: 1433, x2: 1479, z1: -1303, z2: -586 }, '#cfc8bd', 0.12)
  const towers: [number, number, number, number, Parameters<typeof glass>[7]?][] = [
    [-612, 24, 34, 58, { name: 'SEAWOODS ONE', round: 5 }], [-742, 26, 30, 84, { fins: '#e9ecef' }], [-786, 24, 26, 62, { slant: 5 }],
    [-866, 26, 32, 72, { name: 'VASHI TOWERS', round: 4 }], [-906, 22, 26, 50], [-1000, 26, 30, 90, { slant: 6, name: 'INFOTECH PARK' }], [-1044, 24, 28, 64, { fins: '#c9a26a' }],
    [-1112, 26, 34, 78, { name: 'AIROLI TECH PARK', round: 6 }], [-1156, 24, 28, 56, { fins: '#e9ecef' }], [-1200, 26, 30, 96, { slant: 7 }], [-1244, 24, 30, 68, { round: 4 }],
  ]
  towers.forEach(([z, w, d, h, o], i) => glass(k, 1458, z, w, d, h, ['#cfe0f0', '#d6ece4', '#e0dcf0', '#dfe8ff'][i % 4], o))
  highrise(k, 1458, -1284, 19, 19, 82, 3)
  hotel(k, new Here(1456, -826, W), 26, 44, 'CREEK VIEW HOTEL', '#f4ead8', '#1f6f6a')
  for (const [z1, z2] of [[-682, -640], [-980, -944]] as const) carPark(k, { x1: 1442, x2: 1476, z1, z2 }, E, 0.75, ['car', 'hatch', 'car'])
  for (const z of [-764, -888, -1022, -1088, -1134, -1178, -1222, -1264]) {
    for (const x of [1444, 1458, 1472]) k.put(k.pick(['tree', 'palm', 'rain'] as const), x, z, undefined, { s: k.between(0.8, 1.05) })
    k.put('bench', 1440, z, W)
  }
  for (const z of [-742, -1000, -1112, -1200]) k.mill({ x1: 1437, x2: 1442, z1: z - 12, z2: z + 12 }, 9, ['stand', 'call', 'text', 'sip'])
  for (let z = -1290; z < -590; z += 46) t.on('paint').finish(0.5, 0.4).box(1434, 0, z, 0.14, 7, 0.14, '#8d9096').box(1434, 5.4, z + 1, 0.05, 1.5, 1.9, ['#2b5fae', '#e8762a', '#2b8f6a'][Math.round(-z) % 3])
  k.wall([{ x: 1480.4, z: -583 }, { x: 1480.4, z: -1322 }], 2.2, '#d9ccb8', 'warli')
  kerbside(k, block('offices'), { trees: ['tree', 'palm'], each: 12, carts: 15, park: ['auto', 'car'] })
  // fields and trees behind, under the path the planes come down
  for (let z = -1310; z < -620; z += 74) {
    crops(k, { x1: 1492, x2: 1548, z1: z, z2: z + 44 }, z % 4 === 0)
    shed(k, new Here(1562, z + 30, W), 9, 12, 5, k.pick(['#c8a07a', '#b7c4cc', '#d6c7ae']))
  }
  wild(k, 110, () => 1484, 1626, -1395, -580, ['tree', 'rain', 'palm', 'bush'])
}

/** The working side of the new airport. */
function airfield(k: Site) {
  const { b, t } = k
  // the tower: a stem that opens like the lotus on the terminal
  const [x, z] = [1466, -236]
  b.on('plaster').add(cyl(2, 3.2, 44, 14), '#f4efe6', place(x, 22, z)).add(cyl(5.6, 2, 5, 14), '#f8e2e4', place(x, 46, z))
  b.on('paint').finish(0.1, 0.5, 0.8).add(cyl(5.6, 5, 2.8, 14), '#7fd0c8', place(x, 49.9, z))
  b.finish(0.4, 0.4).add(cyl(6.2, 6.2, 0.5, 14), '#f4efe6', place(x, 51.6, z)).box(x, 51.8, z, 0.2, 7, 0.2, '#777b83')
  b.finish(0.3, 0, 6).box(x, 58.8, z, 0.4, 0.4, 0.4, '#ff3322')
  L.solid({ x, z, w: 6.4, d: 6.4, h: 48 })
  shed(k, new Here(1512, -108, N), 40, 34, 15, '#c7d2d8', ['विमान दुरुस्ती', 'HANGAR 1'])
  shed(k, new Here(1556, -108, N), 40, 34, 15, '#b7c4cc', ['विमान दुरुस्ती', 'HANGAR 2'])
  shed(k, new Here(1466, -160, E), 34, 58, 11, '#d6c7ae', ['मालवाहू टर्मिनल', 'NAVI MUMBAI AIR CARGO'])
  k.floor('asphalt', { x1: 1484, x2: 1574, z1: -141, z2: -128 }, '#e4e2dc', 0.09)
  shed(k, new Here(1500, -446, E), 10, 20, 6, '#c23b2e', ['अग्निशमन', 'FIRE STATION'])
  for (const v of [-451, -443]) b.on('paint').finish(0.35, 0.2).box(1511, 0.5, v, 7.6, 2.6, 2.5, '#d6281e').box(1514, 0.6, v, 1.8, 2.2, 2.52, '#f2f2f2').box(1510, 3.1, v, 5.4, 0.2, 0.5, '#e9ebee')
  const parked = (u: number, v: number, yaw: number, hue: string, name: string) => {
    airliner(b, hue, place(u, 0.05, v, 0, yaw))
    const at = new Here(u, v, HALF - yaw)
    for (const s of [-1, 1]) {
      const p = at.at(6, s * 1.9)
      k.sign([name], p.x, 6.05, p.z, at.a + s * HALF, 8, 0.8, '#eef0f2', hue)
    }
  }
  parked(1510, -166, 2.5, '#c8102e', 'AIR INDIA')
  parked(1510, -218, 1.2, '#10295a', 'SINGAPORE AIRLINES')
  // fuel, tugs, buses, steps on wheels and a row of boxes
  for (let i = 0; i < 3; i++) b.on('paint').finish(0.4, 0.3).add(cyl(5, 5, 7, 18), '#eceff0', place(1494 + i * 13, 3.5, -70)).add(new THREE.TorusGeometry(5.05, 0.12, 4, 20).rotateX(HALF), '#c23b2e', place(1494 + i * 13, 5.6, -70))
  tank(k, 1548, -70, 12, '#e6e8ea')
  for (const v of [-282, -322, -362]) b.on('paint').finish(0.4, 0.2).box(1488, 0.4, v, 2.5, 2.6, 8, '#f1b21c').box(1488, 1.7, v, 2.56, 1, 7.4, '#22303a')
  for (const v of [-300, -340, -380]) t.on('paint').finish(0.5, 0.3).box(1524, 0.4, v + 7, 4.6, 0.9, 2, '#f1b21c').box(1523, 1.3, v + 7, 1.4, 1, 1.6, '#2a2c30')
  for (let i = 0; i < 14; i++) k.put('crate', 1492 + (i % 7) * 6.4, -176 - Math.floor(i / 7) * 4, E, { y: 0.14, soft: true, tone: k.pick(['#b5482f', '#2f6b8f', '#4f7a4a', '#c98a2b', '#8d9096']) })
  // the way in: parking under solar roofs, a police post, and signs you can read at speed
  for (const [z1, z2] of [[-446, -396], [-268, -248]] as const) {
    carPark(k, { x1: 1437, x2: 1479, z1, z2 }, E, 0.8, ['car', 'taxi', 'hatch'])
    for (let u = 1441; u < 1478; u += 16) for (let v = z1 + 5; v < z2; v += 10) b.on('paint').finish(0.2, 0.5).add(new THREE.BoxGeometry(12, 0.14, 9.6), '#22365a', place(u + 3, 4.4, v, 0, 0, 0.1)).box(u + 3, 0, v, 0.24, 4.4, 0.24, '#cfd3d8')
  }
  for (const [u, v, a] of [[1412, -452, S], [1298, -352, S]] as const) k.sign(['✈ विमानतळ', 'NAVI MUMBAI AIRPORT · T1'], u, 5.4, v, a + Math.PI, 7, 1.9, '#1c6b47', '#ffffff', b, 0.14), b.on('paint').finish(0.4, 0.5).box(u, 0, v, 0.24, 5, 0.24, '#8d9399')
  k.stay(1434, -400, W, 'direct', COP)
  for (let i = 0; i < 12; i++) k.stay(1434 + (i % 2), -374 + i * 7.6, i % 2 ? N : S, k.pick(['stand', 'call', 'text'] as const), k.pick([MAN, WOMAN, UNCLE, AUNTY]))
}

/* ---------- Airoli and the farmers' market ---------- */

export function airoli(k: Site) {
  const { b, t } = k
  k.floor('paving', { x1: X1, x2: X2, z1: -1289, z2: -1091 }, '#c9beb0', 0.12)
  // the biggest vegetable market in the country, under one long roof after another
  for (const [i, z] of [-1112, -1138, -1164].entries()) {
    market(k, { x1: 1306, x2: 1386, z1: z - 7, z2: z + 7 })
    b.on('paint').finish(0.6, 0.3)
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(84, 0.2, 8.4), ['#2f7f7a', '#b5482f', '#3a6fa8'][i], place(1346, 6.6, z + s * 3.9, s * 0.2))
    for (let u = 1306; u <= 1387; u += 13.4) for (const s of [-1, 1]) b.box(u, 0, z + s * 7.4, 0.35, 5.9, 0.35, '#8d9399'), L.post(u, z + s * 7.4, 0.35)
    k.sign([['भाजी मार्केट', 'VEGETABLE MARKET'], ['फळ मार्केट', 'FRUIT MARKET'], ['मसाला मार्केट', 'SPICE MARKET']][i], 1389.6, 6.4, z, E, 9, 1.8, '#1f5a3f', '#ffffff', b, 0.18)
  }
  carPark(k, { x1: 1392, x2: 1407, z1: -1172, z2: -1104 }, E, 0.8, ['truck'])
  k.mill({ x1: 1306, x2: 1386, z1: -1127, z2: -1123 }, 18, ['stand', 'talk', 'call'])
  k.mill({ x1: 1306, x2: 1386, z1: -1153, z2: -1149 }, 18, ['stand', 'talk', 'sip'])

  // homes to the north, tall in the middle and shops all along the bridge road
  k.floor('grass', { x1: X1 + 2, x2: X2 - 2, z1: -1274, z2: -1182 }, '#aac47a', 0.13)
  parade(k, -1283, X1 + 1, X2 - 1, 11.6, 12, 22)
  for (const [i, [x, z]] of [[1318, -1256], [1355, -1256], [1392, -1256], [1318, -1200], [1392, -1200]].entries()) highrise(k, x, z, 19, 18, [66, 90, 74, 84, 62][i], i + 2)
  garden(k, { x1: 1336, x2: 1374, z1: -1236, z2: -1188 }, { trees: 9, middle: 'fountain' })
  playground(k, new Here(1318, -1228))
  pool(k, 1392, -1228, 7, 5)
  for (const [x, z] of [[1336, -1246], [1374, -1246], [1304, -1184], [1406, -1184], [1406, -1228], [1304, -1228]]) k.put(k.pick(['rain', 'tree', 'palm'] as const), x, z)
  kerbside(k, block('airoli'), { trees: ['tree', 'rain'], each: 9, carts: 7, park: ['auto', 'scooter', 'truck'], wires: true })
  busStop(k, new Here(1300, -1130, W), 'APMC MARKET')
  // the north bank
  k.floor('grass', { x1: 1252, x2: 1479, z1: -1320, z2: -1311 }, '#a9c67c', 0.12)
  k.row('palm', 1262, -1315, 1476, -1315, 10)
  k.wall([{ x: 1251, z: -1321.4 }, { x: 1480, z: -1321.4 }], 1.2, '#d9ccb8')
  wild(k, 60, () => 1250, 1484, -1394, -1326, ['tree', 'rain', 'palm'])
  b.on('plaster').box(1510, -3, -1400, 520, 3.4, 1.4, '#a39b90')
  crossing(k)
}

/** The bridge over the creek, with the metro above it. */
function crossing(k: Site) {
  const { b, t } = k
  const [x1, x2, z, half] = [938, 1252, AIROLI.z, AIROLI.half]
  const [mid, long] = [(x1 + x2) / 2, x2 - x1]
  for (let x = x1; x < x2; x += 45) b.on('asphalt').quad([[x, 0.09, z + half + 0.6], [Math.min(x2, x + 45), 0.09, z + half + 0.6], [Math.min(x2, x + 45), 0.09, z - half - 0.6], [x, 0.09, z - half - 0.6]], '#ffffff')
  b.on('plaster').box(mid, -1, z, long, 1.05, half * 2 + 1.8, '#a9a39a')
  for (const s of [-1, 1]) {
    b.on('plaster').box(mid, 0, z + s * (half + 0.75), long, 0.95, 0.35, '#d8d2c6')
    b.on('paint').finish(0.45, 0.5).box(mid, 1.25, z + s * (half + 0.75), long, 0.09, 0.09, '#2f7f7a')
    for (let x = x1 + 2; x < x2; x += 4) t.on('paint').finish(0.45, 0.5).box(x, 0.9, z + s * (half + 0.75), 0.09, 0.4, 0.09, '#2f7f7a')
    L.solid({ x: mid, z: z + s * (half + 0.75), w: long, d: 0.4, h: 1.3 })
  }
  for (let x = x1 + 14; x < x2; x += 25) b.on('plaster').box(x, -3.4, z, 2.2, 2.6, half * 2 - 1, '#b5aea3')
  for (let x = 960; x < 1246; x += 7) for (const o of [-0.16, 0.16]) k.mark(x, z + o, 7, 0.11, '#e0ae2e', 0.11)
  for (const [x, a, lines] of [[934, W, ['ऐरोली पूल · नवी मुंबई', 'AIROLI BRIDGE · NAVI MUMBAI']], [1262, E, ['ठाणे', 'THANE · MULUND']]] as const) k.sign([...lines], x, 5.6, z + (a === W ? -9.6 : 9.6), a, 7, 1.9, '#1c6b47', '#ffffff', b, 0.14), b.on('paint').finish(0.4, 0.5).box(x, 0, z + (a === W ? -9.6 : 9.6), 0.24, 5, 0.24, '#8d9399')
  flock(k, 50, 1000, 1060, -1262, -1238, -1.34)
}

/* ---------- the harbour metro ---------- */

export function harbour(k: Site) {
  const { b } = k
  const tone = '#c8920f'
  link(k, 0, HARBOUR_LONG, null, tone, harbourAt)
  for (const f of FEET) {
    const at = new Here(f.x, f.z, f.a)
    const high = harbourAt(0).y - 2.3
    if (f.half) {
      for (const s of [-1, 1]) {
        const p = at.at(0, s * f.half)
        const low = f.x > 946 && f.x < 1244 ? -3 : 0
        b.on('plaster').add(cyl(0.6, 0.66, high - low, 12), '#c9bfb5', place(p.x, (high + low) / 2, p.z))
        L.solid({ x: p.x, z: p.z, w: 1.3, d: 1.3, h: 8 })
      }
      at.box(b.on('plaster'), 0, 0, high - 0.1, 1.5, 1.05, f.half * 2 + 1.4, '#c9bfb5')
      continue
    }
    const foot = f.wet ? -3 : 0
    b.on('plaster').add(cyl(0.95, 1.05, high - foot, 14), '#c9bfb5', place(f.x, (high + foot) / 2, f.z))
    at.box(b, 0, 0, high - 0.1, 2, 1, 5.6, '#c9bfb5')
    if (f.wet) b.add(cyl(2, 2.2, 1.6, 14), '#a89e93', place(f.x, -1.2, f.z))
    else L.solid({ x: f.x, z: f.z, w: 2.1, d: 2.1, h: 8 })
  }
  const names = ['CSMT · HARBOUR METRO', 'NAVI MUMBAI AIRPORT', 'SEAWOODS', 'VASHI', 'AIROLI', 'THANE']
  HARBOUR_STOPS.forEach(({ halt: h, s }, i) => {
    const p = harbourAt(s)
    halt(k, new Here(p.x, p.z, p.a), h.local, names[i])
  })
  // across from the ring's platforms at CSMT
  b.on('plaster').box(HUB.x, 8.86, (HUB.z + PIER.z) / 2, 9, 0.59, PIER.z - HUB.z - 13, '#d4cdc1')
  // down to the street: along the footpath, clear of the shop fronts
  for (const { s } of HARBOUR_STOPS.slice(2)) {
    const p = harbourAt(s)
    const road = Math.abs(Math.sin(p.a)) > 0.5
    // on the east side of Belapur Road, on the south side of the bridge road
    const at = new Here(p.x, p.z, road ? S : p.x < 900 ? W : E)
    const l = road ? -11.2 : p.x < 900 ? -8.6 : 8.6
    const q = at.from(31.6, 0)
    q.box(b.on('plaster'), 0, l * 0.62, 8.9, 3.2, 0.5, Math.abs(l) * 0.76, '#c9c2b6')
    steps(k, at.from(33.4, l), 2.4)
  }
  // over the forecourt and straight in at the doors
  const gate = harbourAt(HARBOUR_STOPS[1].s)
  b.on('plaster').box(1432, 8.9, gate.z + 4, 11, 0.5, 5, '#d4cdc1')
  b.on('paint').finish(0.15, 0.4, 0.3)
  for (const o of [-2.4, 2.4]) b.box(1432, 9.4, gate.z + 4 + o, 11, 2.6, 0.1, '#a9c6cf')
  b.finish(0.4, 0.3).box(1432, 12, gate.z + 4, 11.4, 0.25, 5.6, '#f4efe6')
  steps(k, new Here(1433.5, gate.z - 34, N), 3)
  b.on('plaster').box(1430.4, 8.9, gate.z - 31.6, 9.4, 0.5, 3.2, '#c9c2b6')
}
