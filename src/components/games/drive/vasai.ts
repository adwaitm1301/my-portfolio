import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { trawler, wild } from './coast'
import { AUNTY, BATTER, COP, DOG, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN } from './crowd'
import { bikes } from './far'
import { stall } from './juhu'
import * as L from './land'
import { BURROW } from './network'
import { mound } from './navi'
import { arched, archway, busStop, carousel, carPark, church, cottage, cricket, crops, hoarding, lean, panes, playground, shed, temple, wheel } from './props'
import { kerbside } from './roads'
import { Here, type Site } from './site'
import { bed, deck, flock, footbridge, overhead } from './tracks'

/* The top of the map: the fishing villages of Uttan, the railway over Vasai Creek, and the shore from
   Bhayandar round to Gaimukh, with Ghodbunder Road running along it under the hills. */

const HALF = Math.PI / 2
const [N, S, E, W] = [-HALF, HALF, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!
const cyl = (r1: number, r2: number, h: number, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n)

/** The Western line's last station before the creek: its two tracks, and where they go into the far bank. */
export const CREEKLINE = { x1: -73.2, x2: -68.8, stop: -1747, far: -2030 }
/** The end of the land, the promenade along it, and the far bank. */
const [SHORE, FAR] = [L.END, -1984]

export function uttan(k: Site) {
  village(k)
  station(k)
  farBank(k)
}
export function ghodbunder(k: Site) {
  jesalPark(k)
  hamlets(k)
  gaimukh(k)
  verges(k)
  toll(k)
}

/** Stone walls with a round tower at each corner and one gate. `at` looks out through the gate: `w` is how deep it is and `d` how wide. */
export function walls(k: Site, at: Here, w: number, d: number, h: number, name: string[], stone = '#857562', light = '#a8977e') {
  const { b, t } = k
  const side = (f: number, l: number, turn: number, long: number) => {
    const s = at.from(f, l, turn)
    s.box(b.on('plaster'), 0, 0, 0, 1.6, h, long, stone).block(0, 0, 1.6, long, h)
    for (let u = -long / 2 + 1; u < long / 2; u += 2.1) s.box(t.on('plaster'), 0, u, h, 1.5, 0.9, 1.1, light)
  }
  side(-w / 2, 0, 0, d)
  for (const s of [-1, 1]) {
    side(0, (s * d) / 2, HALF, w)
    side(w / 2, s * (d / 4 + 1.25), 0, d / 2 - 2.5)
    for (const f of [-w / 2, w / 2]) {
      const p = at.at(f, (s * d) / 2)
      b.on('plaster').add(cyl(3.2, 3.9, h + 1.6, 12), stone, place(p.x, h / 2 + 0.8, p.z)).add(cyl(3.5, 3.5, 0.6, 12), light, place(p.x, h + 1.7, p.z))
      for (let i = 0; i < 9; i++) t.on('plaster').box(p.x + Math.cos(i * 0.698) * 3.1, h + 2, p.z + Math.sin(i * 0.698) * 3.1, 0.8, 0.8, 0.8, light, i * 0.698)
      L.post(p.x, p.z, 3.9)
    }
  }
  at.box(b.on('plaster'), w / 2, 0, h - 0.4, 2.2, 2, 6.4, light)
  arched(at, b.on('paint').finish(0.9), w / 2 + 1.16, 0, 0, 4.6, Math.min(5, h - 0.4), '#2a1c14', true)
  const p = at.at(w / 2 + 1.2, 0)
  k.sign(name, p.x, h + 0.7, p.z, at.a, 6, 1.3, '#5a3a25', '#ffe9c0', b)
}

/* ---------- Uttan ---------- */

/** Something tall and white that turns whenever the sea does. */
function windmill(k: Site, x: number, z: number, a: number) {
  const [h, at] = [34, new Here(x, z, a)]
  k.b.on('paint').finish(0.4, 0.2).add(cyl(0.7, 1.35, h, 12), '#f3f4f2', place(x, h / 2, z))
  at.box(k.b, -0.7, 0, h - 0.7, 4.6, 1.5, 1.5, '#e9ecea').box(k.b.on('plaster'), 0, 0, 0, 5, 0.5, 5, '#b9b2a8')
  const fan = new Blocks()
  for (let i = 0; i < 3; i++) {
    const q = (i * Math.PI * 2) / 3
    fan.finish(0.4, 0.1).add(new THREE.BoxGeometry(0.2, 14, 1.3, 1, 4, 1), '#f7f8f6', place(0, Math.cos(q) * 7.4, Math.sin(q) * 7.4, q, 0.18), (v) => void (v.z *= 1 - (v.y + 7) * 0.055))
  }
  fan.add(new THREE.SphereGeometry(1, 10, 8), '#e4e8e6', place(0.2, 0, 0, 0, 0, 0, 1.2, 0.9, 0.9))
  const hub = at.at(2, 0)
  k.stock.turning.push({ b: fan, x: hub.x, y: h, z: hub.z, a, rate: 11 })
  L.post(x, z, 1.6)
}

/** Red and white, with a light that ships from Gujarat look for. */
function lighthouse(k: Site, x: number, z: number) {
  const { b, t } = k
  b.on('plaster').add(cyl(5.4, 5.8, 1, 16), '#d5c8b4', place(x, 0.5, z))
  for (let i = 0; i < 7; i++) b.add(cyl(2.2 - (i + 1) * 0.12, 2.2 - i * 0.12, 3.6, 16), i % 2 ? '#c8322a' : '#f8f4ea', place(x, 2.8 + i * 3.6, z))
  b.add(cyl(2.3, 1.5, 0.7, 16), '#f8f4ea', place(x, 26.5, z))
  t.on('paint').finish(0.5, 0.4).add(new THREE.TorusGeometry(2.2, 0.06, 5, 20), '#2c3a44', place(x, 27.9, z, HALF))
  for (let i = 0; i < 10; i++) t.box(x + Math.cos(i * 0.628) * 2.2, 26.8, z + Math.sin(i * 0.628) * 2.2, 0.07, 1.1, 0.07, '#2c3a44')
  b.on('paint').finish(0.15, 0.2, 5).add(cyl(1.1, 1.1, 2.1, 10), '#fff0b8', place(x, 27.9, z))
  b.finish(0.4, 0.3).add(new THREE.SphereGeometry(1.4, 12, 6, 0, 6.3, 0, 1.57), '#c8322a', place(x, 28.9, z)).box(x, 30.2, z, 0.12, 1.6, 0.12, '#2c3a44')
  for (const y of [4, 11.2, 18.4]) t.on('paint').finish(0.3).box(x + 1.94 - y * 0.03, y, z, 0.2, 1.4, 0.7, '#2c3a44')
  L.post(x, z, 5.8)
}

/** Fish, coconuts, a blue church, and the wind. */
function village(k: Site) {
  const { b, t } = k
  const q = block('uttan')
  k.floor('grass', L.outline(q, -1.6, 4), '#b9c67e', 0.12)
  k.floor('sand', { x1: -78, x2: -40, z1: -1594, z2: -1493 }, '#d6c09a', 0.13)
  const tones = ['#5fb0c4', '#e9c46a', '#f4f1de', '#e07a5f', '#8fc48a', '#7f9fd8', '#f0a24a', '#d98ab0']
  for (const [i, x] of [-46.4, -61.4, -73].entries())
    for (let j = 0; j < 9; j++) {
      const z = -1587 + j * 11.4
      if (j === 4 || (i === 2 && j % 2)) continue
      cottage(k, new Here(x, z, i === 1 ? W : E), 6.4, 8, 1 + Math.floor(k.r() * 2.2), k.pick(tones))
    }
  archway(k, new Here(-41.2, -1541, E), 8, 5.6, ['उत्तन कोळीवाडा', 'UTTAN'], '#5fb0c4', '#c9573c')
  k.ways.push({ x: -36.5, z: -1541, r: 6.6 })
  k.mill({ x1: -57, x2: -44, z1: -1545, z2: -1537 }, 10)
  // the morning's catch, on ropes between bamboo poles
  for (let i = 0; i < 8; i++) {
    const at = new Here(-86, -1584 + i * 10.8)
    for (const f of [-4, 4]) at.box(t.on('paint').finish(0.85), f, 0, 0, 0.12, 2.6, 0.12, '#a5783f')
    for (const y of [1.4, 2.5]) at.box(t.finish(0.85), 0, 0, y, 8.2, 0.1, 0.1, '#a5783f').box(t.finish(0.5, 0.3), 0, 0, y - 0.6, 7.8, 0.6, 0.07, y > 2 ? '#cfcabd' : '#b8b3aa')
    if (i % 2) k.stay(-81, at.z + 2, W, 'push', k.pick([AUNTY, WOMAN]))
  }
  for (let z = -1690, i = 0; z < -1490; z += 12, i++) {
    if (Math.abs(z + 1646) < 9) continue
    k.put('boat', L.west(z) + 5.4 + (i % 3) * 1.2, z, W + k.between(-0.3, 0.3), { tone: k.pick(['#2b6c9e', '#d8432f', '#3f9a58', '#e0a12d', '#e9e4da']) })
    if (i % 3 === 0) for (let j = 0; j < 3; j++) k.stay(L.west(z) + 13 + Math.cos(j * 2.1), z + 5 + Math.sin(j * 2.1), j * 2.1 + Math.PI, 'crouch', k.pick([MAN, UNCLE, AUNTY]))
  }
  for (const [x, z, hue] of [[-124, -1530, '#2b6c9e'], [-131, -1586, '#c23a2c'], [-140, -1650, '#e0a12d']] as const) trawler(k, new Here(x, z, k.r() * 6, -1.75), hue)
  // the church, a cross in its yard, and Sunday's crowd
  church(k, new Here(-62, -1612, E), 0.95, '#f3f6f8', '#5f93b8', '#3f6f9a')
  k.floor('paving', { x1: -52, x2: -39, z1: -1621, z2: -1603 }, '#d8cbb4', 0.14)
  b.on('plaster').box(-42.4, 0, -1604.6, 1.8, 0.8, 1.8, '#d8cbb4').box(-42.4, 0.8, -1604.6, 0.4, 3.4, 0.4, '#f8f6f0').box(-42.4, 2.8, -1604.6, 0.4, 0.4, 1.8, '#f8f6f0')
  k.sign(['उत्तन चर्च', 'OUR LADY OF THE SEA'], -39.8, 2.8, -1619, E, 5, 1.4, '#2f5f8a', '#ffffff', b, 0.16)
  k.ways.push({ x: -36.5, z: -1612, r: 6 })
  k.mill({ x1: -50, x2: -41, z1: -1618, z2: -1607 }, 9, ['stand', 'talk', 'call'])
  lighthouse(k, -97, -1646)
  k.snap(-88, -1646, W)
  windmill(k, -46, -1662, W + 0.4)
  windmill(k, -86, -1612, W + 0.3)
  windmill(k, -88, -1684, W + 0.5)
  cricket(k, { x1: -79, x2: -53, z1: -1664, z2: -1630 })
  crops(k, { x1: -78, x2: -52, z1: -1690, z2: -1671 }, true)
  for (let i = 0; i < 3; i++) k.stay(-74 + i * 9, -1680.6, k.r() * 6, 'crouch', k.pick([UNCLE, AUNTY]))
  k.stay(-64, -1541, E, 'stand', DOG)
  wild(k, 64, L.west, -40, -1692, -1490, ['palm', 'palm', 'tree', 'palm'])
  busStop(k, new Here(-37.8, -1560, E), 'UTTAN · 1, 4')
  kerbside(k, q, { trees: ['palm', 'tree'], each: 10, carts: 15, park: ['auto', 'scooter', 'bike'], wires: true })
}

/* ---------- the railway ---------- */

/** Bhayandar, where the platform ends and the bridge begins. */
function station(k: Site) {
  const { b, t } = k
  const { x1, x2, stop } = CREEKLINE
  const [from, mid] = [-1697, (x1 + x2) / 2]
  k.floor('paving', { x1: -84, x2: -38.4, z1: SHORE + 1, z2: from }, '#c4b6a2', 0.125)
  bed(k, mid, 8, CREEKLINE.far, from, [x1, x2])
  overhead(k, [[x1, x2]], CREEKLINE.far, from - 6)
  deck(k, -82.4, x1 - 1.82, [x1 - 1.82], stop, 'भाईंदर', 'BHAYANDAR')
  deck(k, x2 + 1.82, -60, [x2 + 1.82], stop, 'भाईंदर', 'BHAYANDAR')
  footbridge(k, -83, -46, stop + 32, [-78.6, -63.6], 'भाईंदर', 'BHAYANDAR')
  // the stops at the end of the line
  {
    const mouth = new Here(x1, BURROW, N)
    mouth.box(b.on('plaster'), -3.2, 0, 0, 6.2, 6.6, 5.4, '#8d7f70').box(b, -3.2, 0, 6.6, 6.8, 0.5, 6, '#b5a690').block(-3.2, 0, 6.2, 5.4, 6)
    arched(mouth, b, 0.04, 0, 0, 4.9, 6.1, '#b5a690')
    arched(mouth, b.on('paint').finish(1), 0.12, 0, 0, 3.9, 5.6, '#08080a')
    k.sign(['सी एस एम टी कडे', 'TUNNEL TO CSMT'], x1, 6.2, BURROW - 0.2, N, 4.4, 0.8, '#4a4038', '#f1e6d0', b)
  }
  for (const x of [x2]) {
    for (const s of [-1, 1]) b.on('paint').finish(0.5, 0.4).box(x + s * 0.8, 0.2, from - 1, 0.3, 1.5, 0.5, '#5b5e66')
    b.box(x, 1.1, from - 1.3, 2.6, 0.6, 0.4, '#d8321f').finish(0.4, 0, 6).box(x, 1.9, from - 1.3, 0.24, 0.24, 0.24, '#ff2a1c')
  }
  k.wall([{ x: -84, z: SHORE + 1 }, { x: -84, z: from + 0.6 }, { x: -58.4, z: from + 0.6 }], 2.2, '#cbbca6', 'words')
  k.wall([{ x: -58.4, z: from + 0.6 }, { x: -58.4, z: SHORE + 1 }], 2.2, '#cbbca6')
  L.solid({ x: -71, z: SHORE + 1, w: 26, d: 0.6, h: 1 })
  // the building in front of it
  const hall = new Here(-50.4, stop, E)
  hall.box(b.on('plaster'), 0, 0, 0, 11, 7.6, 46, '#f0e4cc').box(b, 0, 0, 7.6, 12.6, 0.4, 47.6, '#1f4f8a').box(b, 0, 0, 3.8, 11.3, 0.3, 46.3, '#1f4f8a').block(0, 0, 11, 46, 7.6)
  hall.box(b, 0, 0, 8, 7, 3.4, 12, '#f0e4cc').box(b, 0, 0, 11.4, 8, 0.4, 13, '#1f4f8a')
  panes(k, hall, 5.53, 4.7, 1.5, 1.7, Array.from({ length: 11 }, (_, i) => (i - 5) * 4))
  for (const l of [-16, -8, 0, 8, 16]) arched(hall, b.on('paint').finish(0.4, 0, 0.8), 5.56, l, 0.1, 4, 3.5, l ? '#d9a45a' : '#ffd79a')
  k.sign(['भाईंदर', 'BHAYANDAR RAILWAY STATION'], hall.at(3.6, 0).x, 9.8, stop, E, 10.6, 1.9, '#f4c21b', '#17140f', b)
  hall.box(b.on('plaster'), 7.4, 0, 3.8, 3.8, 0.3, 40, '#1f4f8a')
  for (const l of [-18, -9, 9, 18]) hall.box(b, 8.9, l, 0, 0.4, 3.8, 0.4, '#f0e4cc').block(8.9, l, 0.5, 0.5)
  k.mill({ x1: -44, x2: -40.6, z1: stop - 22, z2: stop + 22 }, 20)
  for (let i = 0; i < 7; i++) k.put('auto', -39.6, stop - 18 + i * 3.6, S, { tone: undefined })
  k.ways.push({ x: -36.5, z: stop + 12, r: 7 })
  for (const z of [-1789, -1782, -1713, -1706]) k.put(k.pick(['tree', 'rain'] as const), -46 + k.between(-3, 3), z)
  carPark(k, { x1: -56, x2: -42, z1: -1719, z2: -1703 }, E, 0.85, ['scooter', 'bike'])

  // out over the water: the new bridge in concrete, and beside it the iron one the trains used for a hundred years
  for (let z = SHORE; z > FAR; z -= 23) {
    const d = Math.min(23, z - FAR)
    b.on('plaster').box(mid, -0.95, z - d / 2, 10.4, 1, d + 0.1, '#a9a198')
    for (const s of [-1, 1]) b.box(mid + s * 5.3, -0.2, z - d / 2, 0.4, 1.4, d + 0.1, '#bdb5aa')
    b.box(mid, -1.7, z - d, 8, 0.8, 2.6, '#978f85').add(cyl(1.7, 1.9, 4, 12), '#978f85', place(mid, -3, z - d))
  }
  const [old, rust, span] = [-92, '#7c3f2c', 23]
  for (let z = SHORE - 1; z - span > FAR - 6; z -= span) {
    const m = z - span / 2
    b.on('plaster').box(old, -4, z - span, 7, 5, 2.6, '#8a7a68').box(old, 1, z - span, 7.4, 0.4, 3, '#9d8d7a')
    b.on('paint').finish(0.8, 0.3).box(old, 1.4, m, 4.8, 0.24, span, '#5c463a')
    for (const s of [-2.3, 2.3]) {
      b.box(old + s, 1.2, m, 0.34, 0.6, span, rust).box(old + s, 5.6, m, 0.3, 0.4, span * 0.72, rust)
      for (const o of [-2, -1, 0, 1, 2]) b.box(old + s, 1.6, m + o * span * 0.17, 0.24, 4.2, 0.24, rust)
      for (const o of [-1, 1]) b.add(new THREE.BoxGeometry(0.3, 5.2, 0.3), rust, place(old + s, 3.6, m + o * span * 0.43, o * -0.62))
      for (const o of [-1.5, -0.5, 0.5, 1.5]) t.on('paint').finish(0.8, 0.3).add(new THREE.BoxGeometry(0.16, 5.6, 0.16), rust, place(old + s, 3.6, m + o * span * 0.17, o > 0 ? 0.75 : -0.75))
    }
  }
  b.on('plaster').box(old, -4, SHORE - 0.6, 8, 5.4, 2, '#8a7a68')
}

/** Naigaon and Vasai: mud, mangroves, a line of towers, and the hills nobody in the city ever climbs. */
function farBank(k: Site) {
  const { b } = k
  const { x1, far } = CREEKLINE
  const mid = x1 + 2.2
  const ridge = (x: number, z: number) => {
    const back = L.smooth(FAR, -2120, z)
    const flat = z > far - 1 ? L.smooth(20, 74, Math.abs(x - mid)) : 1
    return 0.35 + back * flat * (30 + 20 * Math.sin(x * 0.0113 + 0.8) + 13 * Math.sin(x * 0.0271 + 2) + 5 * Math.sin(x * 0.071))
  }
  b.on('grass')
  mound(b, -520, mid - 24, -2130, FAR, 26, 6, '#8fa873', ridge)
  mound(b, mid + 24, 1180, -2130, FAR, 66, 6, '#8fa873', ridge)
  mound(b, mid - 24, mid + 24, -2130, far, 4, 4, '#8fa873', (x, z) => Math.max(11, ridge(x, z)))
  k.floor('sand', { x1: mid - 24.2, x2: mid + 24.2, z1: far, z2: FAR }, '#8a7a62', 0.1)
  b.on('plaster').box((-520 + 1180) / 2, -2.6, FAR + 0.6, 1700, 3, 1.4, '#6f6452')
  // where the line goes into the hill
  b.box(mid, 0, far + 0.5, 48.4, 11.4, 1.4, '#8d7f70').box(mid, 11.4, far + 0.6, 49, 0.6, 1.9, '#b5a690')
  const at = new Here(mid, far + 1.24, S)
  arched(at, b.on('plaster'), 0, 0, 0, 12.6, 9, '#b5a690')
  arched(at, b.on('paint').finish(1), 0.08, 0, 0, 10.8, 8, '#08080a')
  for (let i = 0; i < 84; i++) {
    const x = -340 + i * 17.4 + k.between(-5, 5)
    if (Math.abs(x - mid) < 12) continue
    k.put('mangrove', x, FAR + 1 - k.r() * 6, undefined, { y: -0.6, s: k.between(1.1, 1.7), soft: true })
    const z = FAR - k.between(16, 44)
    if (Math.abs(x - mid) > 26) k.put(k.pick(['rain', 'tree', 'jungle'] as const), x + 7, z, undefined, { y: ridge(x + 7, z) - 0.3, s: k.between(1.2, 1.7), soft: true })
  }
  for (const [x, w, h] of [[-300, 16, 44], [-276, 15, 58], [-250, 16, 38], [-222, 14, 66], [-196, 17, 50], [-170, 14, 34], [40, 15, 40], [66, 16, 54], [94, 14, 36]]) {
    const z = FAR - 14 - (w % 3) * 5
    k.prism([{ x: x - w / 2, z: z + 7 }, { x: x + w / 2, z: z + 7 }, { x: x + w / 2, z: z - 7 }, { x: x - w / 2, z: z - 7 }], 0, h, 'faceA', k.pick(['#f1e6d6', '#e6ded2', '#f3dcc8', '#dfe4e6']))
  }
}

/* ---------- the shore ---------- */

/** Paving, a railing, and benches that look at the water. */
function promenade(k: Site, x1: number, x2: number, deep = 7) {
  const { t } = k
  k.floor('paving', { x1, x2, z1: SHORE + 0.3, z2: SHORE + deep }, '#d9c7aa', 0.135)
  t.on('paint').finish(0.5, 0.4)
  for (const y of [0.55, 1.05]) for (let x = x1; x < x2; x += 24) t.box((x + Math.min(x2, x + 24)) / 2, y, SHORE + 0.4, Math.min(24, x2 - x), 0.07, 0.07, '#2f6f8f')
  for (let x = x1; x <= x2; x += 3) t.box(x, 0, SHORE + 0.4, 0.09, 1.1, 0.09, '#2f6f8f')
  for (let x = x1 + 6; x < x2 - 3; x += 13) {
    k.put('bench', x, SHORE + 3.2, N)
    if (k.r() < 0.6) k.stay(x + 2.4, SHORE + 2, N + k.between(-0.5, 0.5), k.pick(['photo', 'stand', 'text', 'call', 'sip'] as const))
  }
}

/** A ferry with a flat deck that cars drive on to. */
function ferry(k: Site, at: Here) {
  const b = k.b.on('paint').finish(0.55, 0.2)
  at.box(b, 0, 0, -0.9, 34, 2, 10, '#f4f3ee').box(b, 0, 0, -1.9, 34.2, 1.1, 10.2, '#1f4f8a')
  b.quad([[at.at(17, 5).x, 1.1, at.at(17, 5).z], [at.at(17, -5).x, 1.1, at.at(17, -5).z], [at.at(23, -4).x, 0.3, at.at(23, -4).z], [at.at(23, 4).x, 0.3, at.at(23, 4).z]], '#8d9096')
  for (const s of [-1, 1]) at.box(b, 0, s * 4.8, 1.1, 34, 1.1, 0.24, '#f1b21c')
  for (const f of [-8, 0]) for (const s of [-1, 1]) at.box(b, f, s * 4.4, 1.1, 0.4, 4, 0.4, '#f4f3ee')
  at.box(b, -5, 0, 5.1, 15, 0.3, 10, '#f4f3ee').box(b, -7, 0, 5.4, 6, 2.4, 7, '#f4f3ee').box(b.finish(0.12, 0.3, 0.3), -7, 0, 6.3, 6.1, 1, 7.1, '#26343c').box(b.finish(0.5), -7, 0, 7.8, 7, 0.2, 8, '#d8432f')
  at.box(b, -9, 0, 8, 0.14, 4, 0.14, '#5b5e66')
  for (const [f, l] of [[2, -2.3], [2, 2.3], [8, 0]]) k.put('car', at.at(f, l).x, at.at(f, l).z, at.a, { y: 1.1, soft: true })
}

/** Jesal Park: pani puri, a big wheel, and the boat to Vasai. */
function jesalPark(k: Site) {
  const { b } = k
  const q = block('north-shore')
  k.floor('grass', L.outline(q, -1.6, 4), '#a9c274', 0.12)
  promenade(k, -34, 66)
  k.floor('paving', { x1: -34, x2: 66, z1: SHORE + 7, z2: -1775.4 }, '#cdb796', 0.13)
  for (let i = 0; i < 7; i++) stall(k, new Here(-27 + i * 7.6, -1784.6, N), i + 1)
  k.sign(['जेसल पार्क चौपाटी', 'JESAL PARK CHOWPATTY'], 24, 3.4, -1775.6, S, 10, 1.9, '#1f5a7a', '#ffffff', b, 0.24)
  for (const s of [-1, 1]) b.on('paint').finish(0.6).box(24 + s * 4.6, 0, -1775.8, 0.26, 4.4, 0.26, '#4a4d54')
  k.mill({ x1: -30, x2: 24, z1: -1792, z2: -1788 }, 24, ['sip', 'stand', 'photo', 'sip', 'text'])
  wheel(k, new Here(38, -1784, E), 8.4)
  carousel(k, 56, -1784.6, 4)
  for (const x of [-32, 28, 47, 64]) k.put('palm', x, -1779)
  bikes(k, -26, 20, -1777.4, N)

  // the ramp down to the ferry
  for (let z = SHORE + 6; z > SHORE - 26; z -= 8) b.on('plaster').box(82, -0.6 - Math.max(0, SHORE - z) * 0.012, z - 4, 11, 0.75, 8.1, '#a9a198')
  for (let z = SHORE - 6; z > SHORE - 28; z -= 9) for (const s of [-1, 1]) b.add(cyl(0.5, 0.5, 4, 8), '#8a8178', place(82 + s * 4.6, -2.4, z))
  L.solid({ x: 82, z: SHORE + 0.4, w: 11, d: 0.5, h: 1.2 })
  k.floor('asphalt', { x1: 76.5, x2: 87.5, z1: SHORE + 0.4, z2: -1775 }, '#ffffff', 0.13)
  ferry(k, new Here(82, SHORE - 45, HALF))
  for (const [i, kind] of (['car', 'hatch', 'auto', 'scooter'] as const).entries()) k.put(kind, 79.6 + (i % 2) * 4.4, -1790 + Math.floor(i / 2) * 6, N)
  const box = new Here(93, -1784, W)
  box.box(b.on('plaster'), 0, 0, 0, 5, 3.6, 9, '#eef2f4').box(b, 0, 0, 3.6, 6.4, 0.35, 10.4, '#1f4f8a').block(0, 0, 5, 9, 3.6)
  panes(k, box, 2.53, 1.1, 1.6, 1.3, [-2.6, 0.2])
  k.sign(['वसई - भाईंदर रो रो', 'VASAI BHAYANDAR FERRY'], 82, 6.4, -1777, S, 9.6, 1.7, '#1f4f8a', '#ffffff', b, 0.24)
  for (const s of [-1, 1]) b.on('paint').finish(0.6).box(82 + s * 5.4, 0, -1777.2, 0.3, 7.4, 0.3, '#4a4d54'), L.post(82 + s * 5.4, -1777.2, 0.4)
  k.ways.push({ x: 82, z: -1772.5, r: 7 })
  k.stay(77.6, -1793, S, 'direct', COP)
  k.mill({ x1: 88.6, x2: 90, z1: -1795, z2: -1779 }, 5)
}

/** Ghodbunder and the little places along the creek, from the fort to the sand boats. */
function hamlets(k: Site) {
  const { b, t } = k
  // boats and huts between the ferry and the fort
  k.floor('sand', { x1: 100, x2: 184, z1: SHORE + 0.6, z2: -1777 }, '#d2bd96', 0.13)
  for (const [i, x] of [106, 117, 128, 150, 161, 172].entries()) cottage(k, new Here(x, -1781.6, i % 2 ? N : S), 6, 8, 1 + (i % 2), k.pick(['#5fb0c4', '#e9c46a', '#e07a5f', '#8fc48a']))
  temple(k, new Here(139, -1782.4, S), 0.45, '#fff4e0', '#2b8fc0')
  for (let x = 104; x < 182; x += 9) {
    k.put('boat', x, SHORE + 5 + k.r() * 2, N + k.between(-0.4, 0.4), { tone: k.pick(['#2b6c9e', '#d8432f', '#3f9a58', '#e0a12d']) })
    k.put(k.pick(['palm', 'palm', 'tree'] as const), x + 4.5, -1788.6)
  }
  for (const [x, z] of [[124, SHORE - 16], [160, SHORE - 24]]) k.put('boat', x, z, k.r() * 6, { y: -1.5, soft: true })
  for (let i = 0; i < 9; i++) k.stay(k.between(104, 180), k.between(-1792, -1788), k.r() * 6, k.pick(['crouch', 'talk', 'stand', 'push'] as const), k.pick([MAN, UNCLE, AUNTY]))

  // the fort looks straight down the highway
  const [x, z] = [212, -1787.2]
  k.floor('paving', { x1: 186, x2: 240, z1: SHORE + 0.4, z2: -1774.2 }, '#c9b592', 0.13)
  walls(k, new Here(x, z, S), 17, 44, 5.4, ['घोडबंदर किल्ला', 'GHODBUNDER FORT'], '#7d6d5a', '#a08e74')
  b.on('plaster').add(cyl(4.6, 5.6, 11, 14), '#7d6d5a', place(x - 12, 5.5, z)).add(cyl(5.2, 5.2, 0.7, 14), '#a08e74', place(x - 12, 11.2, z))
  for (let i = 0; i < 12; i++) b.box(x - 12 + Math.cos(i * 0.5236) * 4.8, 11.5, z + Math.sin(i * 0.5236) * 4.8, 1, 1, 1, '#a08e74', i * 0.5236)
  L.post(x - 12, z, 5.6)
  b.on('paint').finish(0.7).box(x - 12, 11, z, 0.16, 10, 0.16, '#7a6a4a').add(new THREE.ConeGeometry(1.3, 3.8, 3), '#f07818', place(x - 10.2, 19.4, z, 0, 0, -HALF, 1, 1, 0.08))
  for (const l of [-8, 0, 8, 16]) {
    const gun = new Here(x + l, SHORE + 2.4, N)
    gun.add(t.on('paint').finish(0.45, 0.7), cyl(0.2, 0.32, 2.4, 9), '#2c2d31', 0.4, 0, 0.8, 0, 0, -HALF).box(t.finish(0.8), -0.3, 0, 0.1, 1.2, 0.5, 0.9, '#5a4030')
  }
  k.ways.push({ x, z: -1772.5, r: 9 })
  k.snap(x + 5, -1775.4, N)
  k.mill({ x1: 192, x2: 232, z1: -1776.4, z2: -1774.6 }, 6, ['photo', 'stand', 'call'])

  // Ghodbunder village
  k.floor('sand', { x1: 246, x2: 326, z1: SHORE + 0.6, z2: -1777 }, '#c8a97e', 0.13)
  for (const [i, u] of [252, 264, 276, 300, 312].entries()) cottage(k, new Here(u, -1782, i % 2 ? N : S), 6.4, 8, 1 + (i % 2), k.pick(['#d98a5a', '#e9c46a', '#b5cfa0', '#e0a870']))
  temple(k, new Here(288, -1783, S), 0.5, '#fff0dc', '#e8762a')
  crops(k, { x1: 248, x2: 324, z1: SHORE + 2, z2: -1789.6 }, true)
  for (let i = 0; i < 5; i++) k.stay(254 + i * 15, -1788, k.r() * 6, k.pick(['stand', 'talk', 'crouch'] as const), k.pick([AUNTY, UNCLE, MAN]))

  // a place to stop, with tea and the whole creek in front of it
  promenade(k, 330, 424)
  k.floor('paving', { x1: 330, x2: 424, z1: SHORE + 7, z2: -1775 }, '#cdb796', 0.13)
  for (const u of [344, 352, 360, 396, 404]) stall(k, new Here(u, -1785, N), Math.round(u))
  carPark(k, { x1: 368, x2: 390, z1: -1782, z2: -1776.4 }, N, 0.7, ['car', 'hatch'])
  bikes(k, 334, 350, -1777.6, N)
  k.mill({ x1: 336, x2: 420, z1: -1792, z2: -1788 }, 15, ['photo', 'sip', 'stand', 'call'])

  // plants for sale, then sand boats
  k.floor('sand', { x1: 430, x2: 522, z1: SHORE + 0.6, z2: -1776 }, '#a98a64', 0.13)
  for (const u of [432, 456, 498]) crops(k, { x1: u, x2: u + 21, z1: -1795, z2: -1779 }, u === 456)
  lean(k, new Here(488, -1784, S), 8, 13, 3.6, '#3f8f5a')
  k.sign(['घाट नर्सरी', 'GHAT NURSERY'], 488, 4.8, -1779.6, S, 7, 1.4, '#2f6b4f', '#ffffff', b, 0.16)
  for (let i = 0; i < 12; i++) k.put('pots', 481.5 + (i % 6) * 2.6, -1778 - Math.floor(i / 6) * 1.4)
  k.stay(488, -1785, S, 'serve', UNCLE)
  k.floor('sand', { x1: 528, x2: 634, z1: SHORE + 0.6, z2: -1776 }, '#c6a878', 0.13)
  for (let i = 0; i < 9; i++) {
    const u = 536 + i * 11
    b.on('sand').add(new THREE.ConeGeometry(4.2, 3.4, 11), '#c99d5a', place(u, 1.7, -1790))
    L.post(u, -1790, 3.4)
    if (i % 3 === 0) k.put('truck', u + 4, -1780.6, E, { tone: k.pick(['#e0932f', '#c23a2c', '#2f7d4f']) })
  }
  for (const [u, hue] of [[552, '#7a4632'], [588, '#2f5f6a'], [618, '#7a4632']] as const) {
    const boat = new Here(u, SHORE - 9, 0.08)
    boat.box(b.on('paint').finish(0.7, 0.2), 0, 0, -2.2, 21, 2.4, 6.4, hue).box(b, -8, 0, 0.2, 4, 2.6, 4, '#e6dcc4').add(b.on('sand'), new THREE.ConeGeometry(1, 1, 10), '#c99d5a', 2.4, 0, 0.9, 0, 0, 0, 6, 1.9, 2.7)
  }
  k.sign(['नागला बंदर', 'NAGLA BUNDER'], 582, 3, -1775.6, S, 6, 1.5, '#7a4a2c', '#ffe9c0', b, 0.16)
  for (let i = 0; i < 8; i++) k.stay(k.between(534, 630), k.between(-1784, -1782), k.r() * 6, k.pick(['push', 'stand', 'talk'] as const), k.pick([MAN, LAD, UNCLE]))
  for (let u = 104; u < 640; u += 7) if (u < 184 || (u > 246 && u < 326) || u > 430) k.put('mangrove', u, SHORE - 2.4 - k.r() * 3, undefined, { y: -1.6, s: k.between(0.8, 1.2), soft: true })
}

/** Gaimukh: steps down to the creek, and all of Thane on them at sunset. */
function gaimukh(k: Site) {
  const { b } = k
  promenade(k, 640, 756)
  k.floor('paving', { x1: 640, x2: 756, z1: SHORE + 7, z2: -1775 }, '#d2bfa2', 0.13)
  for (let i = 0; i < 4; i++) {
    b.on('plaster').box(694, 0.1, -1789 + i * 1.6, 40, 0.42 * (i + 1), 1.6, i % 2 ? '#cbb394' : '#dcc7a8')
    for (let j = 0; j < 7; j++) if (k.r() < 0.6) k.stay(677 + j * 5.4 + k.r() * 2, -1789 + i * 1.6, N, 'sit', undefined, 0.42, 0.1 + 0.42 * (i + 1))
  }
  L.solid({ x: 694, z: -1786.6, w: 40, d: 6.4, h: 1.6 })
  playground(k, new Here(656, -1784))
  for (const u of [722, 730, 738]) stall(k, new Here(u, -1786, N), u)
  k.sign(['गायमुख चौपाटी', 'GAIMUKH CHOWPATTY'], 694, 3.6, -1776, S, 10, 1.9, '#1f5a7a', '#ffffff', b, 0.24)
  for (const s of [-1, 1]) b.on('paint').finish(0.6).box(694 + s * 4.6, 0, -1776.2, 0.26, 4.6, 0.26, '#4a4d54')
  for (let u = 644; u < 756; u += 11) k.put(k.pick(['palm', 'palm', 'tree'] as const), u, -1778.4)
  k.mill({ x1: 716, x2: 750, z1: -1792, z2: -1789 }, 12, ['sip', 'stand', 'photo'])
  for (const [u, z] of [[668, -1812], [706, -1818], [740, -1809]]) k.put('boat', u, z, k.r() * 6, { y: -1.5, soft: true })
}

/** Footpaths under the hills: lamps, trees, and a warning about the neighbours. */
function verges(k: Site) {
  const { b } = k
  for (let x = 312; x < 696; x += 28) {
    k.put('lamp', x, -1746.6, HALF * -1)
    k.put(k.pick(['tree', 'rain'] as const), x + 13, -1744, undefined, { s: 0.85 })
    if (k.r() < 0.5) k.put('monkey', x + 6, -1742.4, S, { soft: true })
  }
  for (const x of [384, 610]) k.sign(['बिबट्यांचा वावर', 'LEOPARDS CROSS HERE'], x, 3, -1745, N, 5, 1.5, '#f1b21c', '#17181c', b, 0.16)
  for (let x = 500; x < 692; x += 28) {
    k.put('lamp', x, -929.6, HALF)
    k.put(k.pick(['tree', 'rain'] as const), x + 13, -932.4, undefined, { s: 0.85 })
  }
  for (let x = 596; x < 712; x += 28) {
    k.put('lamp', x, -902.4, -HALF)
    k.put(k.pick(['palm', 'tree'] as const), x + 13, -899, undefined, { s: 0.85 })
  }
}

/** The old toll gate. A roof over each half of the road, nothing standing in a lane, and cars go free. */
function toll(k: Site) {
  const { b } = k
  const [x, z] = [L.HIGHWAY, -1494]
  for (const s of [-1, 1]) {
    b.on('paint').finish(0.45, 0.3).box(x + s * 10.1, 6, z, 16.4, 0.9, 11, '#2b5f9e').box(x + s * 10.1, 6.9, z, 15.4, 0.25, 9.4, '#e9ebee')
    b.finish(0.4, 0, 1.4).box(x + s * 10.1, 5.95, z, 12, 0.05, 8, '#fff3d6').finish(0.5, 0.3)
    for (const e of [2, 18]) for (const o of [-4, 4]) b.box(x + s * e, 0, z + o, 0.4, 6, 0.4, '#8d9096')
    L.solid({ x: x + s * 18, z, w: 0.6, d: 9, h: 3 })
    k.sign(s < 0 ? ['पुन्हा या', 'THANK YOU, VISIT MUMBAI AGAIN'] : ['मुंबईत आपले स्वागत आहे', 'WELCOME · CARS GO FREE'], x + s * 10.1, 6.5, z - s * 5.7, -s * HALF, 13, 1.4, '#1c6b47', '#ffffff', b, 0.2)
  }
}
