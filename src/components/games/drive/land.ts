import { Nearby } from '../shared/nearby'
import { clamp } from '../shared/rand'
import * as C from './city'

/* Mumbai north of the old town: the two coasts, the roads, the blocks between them, and the hills of the
   national park. Everything that has to know where the ground is asks here. North is -z. */

type P = C.P
export interface Area {
  x1: number
  x2: number
  z1: number
  z2: number
}
const area = (x1: number, x2: number, z1: number, z2: number): Area => ({ x1, x2, z1, z2 })
const holds = (a: Area, x: number, z: number) => x >= a.x1 && x <= a.x2 && z >= a.z1 && z <= a.z2
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** A smooth line through [z, x] pairs, given from south to north. */
const line = (p: [number, number][]) => {
  const n = p.length
  const slope = p.map((_, i) => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(n - 1, i + 1)]]
    return (b[1] - a[1]) / (b[0] - a[0])
  })
  return (z: number) => {
    if (z >= p[0][0]) return p[0][1]
    if (z <= p[n - 1][0]) return p[n - 1][1]
    let i = 0
    while (z < p[i + 1][0]) i++
    const h = p[i + 1][0] - p[i][0]
    const t = (z - p[i][0]) / h
    const [t2, t3] = [t * t, t * t * t]
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * slope[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * slope[i + 1]
  }
}

/* ---------- the shape of the land ---------- */

/** Mahim Creek, between the island city and the suburbs. */
export const CREEK = { z1: -262, z2: C.NORTH }
/** The north shore: Vasai Creek, and the end of the land. */
export const END = -1800
/** Ghodbunder Road goes along that shore, down the far side of the hills through Thane, and back to JVLR. */
export const [GHOD, RING, LINK] = [-1760, 745, -916]
export const WIDE = 12.5
/** From the middle of that road to the first of the grass, where the hills come down to it. */
const HEM = 19
/** South of the link road there is water, all the way across from Powai to Mulund. */
export const TURN = -896
export const west = line([[-250, -10], [-262, -14], [-285, -58], [-320, -66], [-360, -60], [-400, -48], [-440, -46], [-470, -64], [-520, -100], [-600, -116], [-700, -120], [-800, -112], [-870, -100], [-920, -96], [-980, -112], [-1050, -114], [-1150, -106], [-1250, -114], [-1350, -104], [-1450, -98], [-1560, -100], [-1700, -112], [-1800, -106]])
/** The harbour side, as far as Powai. */
export const bay = line([[-250, 440], [-262, 452], [-290, 500], [-330, 520], [-400, 528], [-560, 542], [-740, 558], [-850, 572], [-935, 588]])
/** Thane's side of Thane Creek. */
export const creekside = line([[-896, 806], [-940, 848], [-1000, 892], [-1100, 922], [-1200, 932], [-1300, 946], [-1420, 938], [-1540, 950], [-1660, 938], [-1800, 904]])
export const east = (z: number) => (z > TURN ? bay(z) : creekside(z))

export const HIGHWAY = 205
export const EASTWAY = -330
const SETU = area(518, 1252, EASTWAY - 10, EASTWAY + 10)
export const NAVI = area(1250, 1470, -451, -212)
/** Seawoods, Vashi and Airoli, along the far bank of the creek, and the bridge that joins them to Thane. */
export const VASHI = area(1249, 1480, -1322, -450)
export const AIROLI = { z: -1300, half: 6.5, x1: 926, x2: 1252 }
export const [PALM, BELAPUR] = [1290, 1420]
/** The two roads that carry on from there to the roundabout and the airport. */
export const SOUTHWARD = [
  { x: PALM, half: 8, z1: -590, z2: EASTWAY },
  { x: BELAPUR, half: 8, z1: -590, z2: -380 },
]
/** The mainland's edge, with the port cut into it. */
export const QUAY = -200
export const shore = (z: number) => (z > QUAY ? 1434 : 1247 - 9 * Math.sin((z - EASTWAY) * 0.013) ** 2)
/** The Eastern Express Highway below Mulund: a bank of earth across the salt marsh, and the slope up to Atal Setu. */
export const EASTERN = { x: RING, wide: 21, z1: TURN, z2: -352, foot: -486, top: -347, apron: 18 }
/** Ghatkopar's road carries on over the water to it. */
export const SPUR = { z: -741, half: 5.5, x: 556 }
/** Elephanta, out in the middle of the harbour. */
export const ISLAND = { x: 930, z: 52, rx: 118, rz: 62 }
/** Where the bridge comes down, everybody goes round this. */
export const ROUND = { x: 1356, z: EASTWAY, r: 50, half: 8 }
export const [RAILS1, RAILS2] = [C.STATION_YARD.FENCE - 1, C.STATION_YARD.FENCE + 62]
/** Where the lines go into the hill. */
export const PORTAL = -960
export const AIRFIELD = area(11, 170, -900, -450)
/** The road along the sea, from Bandra to Versova. */
export const shoreRoad = line([[-300, -42], [-325, -46], [-360, -40], [-400, -27], [-436, -25], [-470, -36], [-520, -46], [-600, -48], [-700, -48], [-800, -46], [-870, -42], [-916, -40]])

/* ---------- roads ---------- */

export interface Road {
  name: string
  p: P[]
  half: number
  /** Part of the wide road round the hills, which has bends where others would have corners. */
  ring?: boolean
}
const straight = (name: string, x1: number, z1: number, x2: number, z2: number, half: number): Road => ({ name, half, p: [{ x: x1, z: z1 }, { x: x2, z: z2 }] })
const sampled = (f: (z: number) => number, z1: number, z2: number, step = 8): P[] => {
  const n = Math.ceil(Math.abs(z2 - z1) / step)
  return Array.from({ length: n + 1 }, (_, i) => z1 + ((z2 - z1) * i) / n).map((z) => ({ x: f(z), z }))
}
export const ROADS: Road[] = [
  straight('Western Express Highway', HIGHWAY, C.NORTH + 9, HIGHWAY, GHOD, 17),
  straight('Eastway', HIGHWAY, EASTWAY, 520, EASTWAY, 10),
  { name: 'Carter Road', half: 6.5, p: sampled(shoreRoad, -300, -916) },
  straight('SV Road', 95, C.NORTH + 9, 95, -436, 7),
  straight('Hill Road', -42, -300, HIGHWAY, -300, 6),
  straight('Waterfield Road', 30, -300, 30, -436, 5.5),
  straight('Linking Road', -40, -366, HIGHWAY, -366, 5.5),
  straight('Milan Road', -25, -436, HIGHWAY, -436, 7),
  straight('BKC Avenue', 290, EASTWAY, 290, -455, 6.5),
  straight('Kurla Road', HIGHWAY, -455, 350, -455, 7),
  straight('SCLR', HIGHWAY, -565, 480, -565, 8),
  straight('Marol Road', 290, -565, 290, -916, 6.5),
  straight('Andheri Kurla Road', HIGHWAY, -650, 350, -650, 6.5),
  straight('Sahar Road', HIGHWAY, -735, 350, -735, 6.5),
  straight('MIDC Road', HIGHWAY, -820, 350, -820, 6.5),
  straight('LBS Road', 480, -340, 480, -930, 6.5),
  straight('Ghatkopar Road', 419, SPUR.z, RING, SPUR.z, SPUR.half),
  straight('JVLR', -40, -916, 480, -916, 8),
  straight('Versova Road', -30, -916, -30, GHOD, 6.5),
  straight('New Link Road', 60, -916, 60, GHOD, 7),
  straight('Gokuldham Road', 127, -916, 127, -1480, 6.5),
  straight('Film City Road', -30, -1060, HIGHWAY, -1060, 6.5),
  straight('MG Road', -30, -1200, HIGHWAY, -1200, 7),
  straight('Eksar Road', -30, -1340, HIGHWAY, -1340, 6.5),
  straight('Dahisar Road', -30, -1480, HIGHWAY, -1480, 6.5),
  straight('Mira Bhayandar Road', -30, -1620, HIGHWAY, -1620, 7),
  { ...straight('Ghodbunder Road', -30, GHOD, RING, GHOD, WIDE), ring: true },
  { ...straight('Eastern Express Highway', RING, GHOD, RING, EASTWAY, WIDE), ring: true },
  straight('Mulund Link Road', 480, LINK, RING, LINK, WIDE),
  straight('Agra Road', 846, -1060, 846, -1660, 6.5),
  straight('Panch Rasta', RING, -1060, 846, -1060, 6.5),
  straight('Check Naka Road', RING, -1180, 846, -1180, 6.5),
  // over the creek, and on to the far side of Airoli
  straight('Gokhale Road', RING, AIROLI.z, BELAPUR, AIROLI.z, AIROLI.half),
  straight('Palm Beach Road', PALM, AIROLI.z, PALM, -590, 8),
  straight('Belapur Road', BELAPUR, AIROLI.z, BELAPUR, -590, 8),
  straight('Ghansoli Road', PALM, -1080, BELAPUR, -1080, 7),
  straight('Vashi Road', PALM, -840, BELAPUR, -840, 7),
  straight('Seawoods Road', PALM, -590, BELAPUR, -590, 7),
  straight('Majiwada Road', RING, -1420, 846, -1420, 6.5),
  straight('Manpada Road', RING, -1540, 846, -1540, 6.5),
  straight('Estate Road', RING, -1660, 846, -1660, 6.5),
]
/** The middle of the wide road, with its bend in the corner of the map. */
export const RINGLINE = (() => {
  let p: P[] = [{ x: -30, z: GHOD }, { x: RING - 60, z: GHOD }, { x: RING, z: GHOD }, { x: RING, z: GHOD + 60 }, { x: RING, z: EASTWAY }]
  for (let k = 0; k < 4; k++) p = [p[0], ...p.slice(1).flatMap((b, i) => [0.25, 0.75].map((t) => ({ x: p[i].x + (b.x - p[i].x) * t, z: p[i].z + (b.z - p[i].z) * t }))), p[p.length - 1]]
  return p
})()

/** The same line with a point every `step` metres. */
export function even(p: P[], step: number, closed = false): P[] {
  const out: P[] = []
  let left = 0
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++) {
    const [a, b] = [p[i], p[(i + 1) % p.length]]
    const long = Math.hypot(b.x - a.x, b.z - a.z)
    for (; left < long; left += step) out.push({ x: a.x + ((b.x - a.x) * left) / long, z: a.z + ((b.z - a.z) * left) / long })
    left -= long
  }
  if (!closed) out.push(p[p.length - 1])
  return out
}

/** Where two roads meet. */
export const CROSSINGS = (() => {
  const out: { x: number; z: number; ns: Road; ew: Road; again: boolean }[] = []
  const along = (r: Road) => Math.abs(r.p[0].z - r.p[r.p.length - 1].z) < 1
  for (const ns of ROADS.filter((r) => !along(r)))
    for (const ew of ROADS.filter(along)) {
      if (ns.ring && ew.ring) continue
      const z = ew.p[0].z
      const x = ns.p.length > 2 ? shoreRoad(z) : ns.p[0].x
      const [z1, z2] = [Math.min(ns.p[0].z, ns.p[ns.p.length - 1].z), Math.max(ns.p[0].z, ns.p[ns.p.length - 1].z)]
      const [x1, x2] = [Math.min(ew.p[0].x, ew.p[1].x), Math.max(ew.p[0].x, ew.p[1].x)]
      if (z > z1 - 9 && z < z2 + 9 && x > x1 - 9 && x < x2 + 18) out.push({ x, z, ns, ew, again: out.some((c) => c.ns === ns && c.z === z) })
    }
  return out
})()

/** Where it is packed: the place, how far that spreads, and how full it gets. */
const PACKED: [number, number, number, number][] = [
  [60, -366, 80, 1], [145, -335, 60, 0.95], [-30, -400, 60, 0.7], [255, -400, 70, 0.75], [285, -500, 70, 0.95], [450, -430, 110, 0.95], [450, -650, 80, 1], [300, -690, 70, 0.95], [290, -790, 60, 0.75],
  [-46, -620, 130, 0.8], [30, -690, 60, 0.7], [95, -990, 75, 1], [15, -985, 60, 0.75], [20, -1130, 75, 0.95], [95, -1125, 60, 0.75], [205, -1180, 55, 0.85], [15, -1270, 80, 0.95], [95, -1270, 70, 0.9],
  [30, -1410, 75, 1], [95, -1410, 70, 0.85], [160, -1270, 60, 0.7], [530, -840, 80, 0.7], [205, -640, 110, 0.85],
  [15, -1550, 75, 1], [125, -1550, 75, 0.85], [15, -1690, 70, 0.95], [125, -1690, 70, 0.8], [215, -1740, 70, 0.9],
  [730, -1110, 60, 0.85], [800, -1110, 65, 0.95], [725, -1300, 65, 1], [800, -1240, 60, 0.95], [800, -1350, 65, 0.9], [800, -1480, 60, 0.75], [800, -1600, 65, 0.75], [820, -1700, 70, 0.6],
]
/** From 0 to 1: how many people and cars there are about. */
export function busy(x: number, z: number) {
  if (z >= C.NORTH) return C.busy(x, z)
  if (x > 520 && x < 1200 && z > LINK - WIDE) return 0.3
  if (x > 960) return x < 1250 ? 0.3 : z > -590 ? 0.45 : z < -1080 ? 0.9 : 0.7
  if (inPark(x, z)) return z < -986 || x > 352 ? 0.16 : 0.3
  let most = x < -36 || (z < GHOD + 20 && x > 230) ? 0.3 : 0.5
  for (const [px, pz, wide, peak] of PACKED) most = Math.max(most, peak * clamp(1.6 - Math.hypot(x - px, z - pz) / wide, 0, 1))
  return most
}

/* ---------- blocks: whatever is left between the roads ---------- */

export interface Block {
  id: string
  z1: number
  z2: number
  /** The kerbs on the west and east sides. */
  w: (z: number) => number
  e: (z: number) => number
  /** How wide its corners are, if they are wider than usual. */
  turn?: number
  /** Where it has no kerb, because nothing drives along that side. */
  bare?: (p: P) => boolean
}
type Side = number | ((z: number) => number)
const side = (s: Side) => (typeof s === 'number' ? () => s : s)
const block = (id: string, w: Side, e: Side, z1: number, z2: number): Block => ({ id, z1, z2, w: side(w), e: side(e) })
export const landward = (z: number) => shoreRoad(z) + 6.5
export const seaward = (z: number) => shoreRoad(z) - 6.5
/** Where the sand of Juhu stops and the hotels start. */
export const dune = (z: number) => Math.min(west(z) + 40, seaward(z) - 9)
const [COL2, COL3, COL4] = [[-23.5, 53], [67, 120.5], [133.5, 188]] as [Side, Side][]
const [ROW1, ROW2, ROW3, ROW4] = [[-1053.5, -924], [-1193, -1066.5], [-1333.5, -1207], [-1473.5, -1346.5]] as [number, number][]

export const BLOCKS: Block[] = [
  // Bandra
  block('lands-end', west, 88, -294, CREEK.z1),
  block('nature-park', 102, 188, -294, CREEK.z1),
  block('ranwar', landward, 24.5, -360.5, -306),
  block('hill-road', 35.5, 88, -360.5, -306),
  block('bandra-station', 102, 188, -360.5, -306),
  block('joggers-park', landward, 24.5, -429, -371.5),
  block('khar', 35.5, 88, -429, -371.5),
  block('kalanagar', 102, 188, -429, -371.5),
  { ...block('carter-road', west, seaward, -436, -294), turn: 0.5 },
  // Bandra Kurla Complex and the mall
  block('bkc-south', 222, 356, -320, CREEK.z1),
  block('bkc-west', 222, 283.5, -448, -340),
  block('bkc-east', 296.5, 356, -448, -340),
  block('mall', 222, 356, -557, -462),
  // Andheri
  block('marol-1', 222, 283.5, -643.5, -573),
  block('marol-2', 296.5, 356, -643.5, -573),
  block('sahar-1', 222, 283.5, -728.5, -656.5),
  block('sahar-2', 296.5, 356, -728.5, -656.5),
  block('midc-1', 222, 283.5, -813.5, -741.5),
  block('midc-2', 296.5, 356, -813.5, -741.5),
  block('seepz-1', 222, 283.5, -908, -826.5),
  block('seepz-2', 296.5, 356, -908, -826.5),
  // the airport, shut off, and what lies along its wall
  block('airport', 11, 188, -908, -443),
  // Juhu
  block('juhu-inland', landward, 11, -908, -443),
  block('juhu-beach', west, seaward, -924, -436),
  // over the tracks
  block('sewri', 419, east, -320, CREEK.z1),
  block('dharavi-west', 419, 473.5, -557, -340),
  block('dharavi-east', 486.5, east, -735.5, -340),
  block('kurla', 419, 473.5, -735.5, -573),
  block('vikhroli', 419, 473.5, -908, -746.5),
  { ...block('powai', 486.5, bay, LINK + WIDE, -746.5), bare: (p) => p.x > 578 },
  // the far suburbs, up to the hills
  // everything west of Versova Road runs down to the water in one piece
  block('versova', west, -36.5, -1060, -924),
  block('lokhandwala', ...COL2, ...ROW1),
  block('goregaon', ...COL3, ...ROW1),
  block('gokuldham', ...COL4, ...ROW1),
  block('madh', west, -36.5, -1200, -1060),
  block('malad', ...COL2, ...ROW2),
  block('gymkhana', ...COL3, ...ROW2),
  block('nesco', ...COL4, ...ROW2),
  block('gorai', west, -36.5, -1340, -1200),
  block('essel', ...COL2, ...ROW3),
  block('kandivali', ...COL3, ...ROW3),
  block('hospital', ...COL4, ...ROW3),
  block('salt-pans', west, -36.5, -1486.5, -1340),
  block('borivali', ...COL2, ...ROW4),
  block('dahisar', ...COL3, ...ROW4),
  block('thakur', ...COL4, ...ROW4),
  // Mira Road and Bhayandar
  { ...block('uttan', west, -36.5, END, -1486.5), bare: (p) => p.x > -40 && p.z < GHOD - WIDE },
  block('mira-road', ...COL2, -1613, -1486.5),
  block('shanti-nagar', 67, 188, -1613, -1486.5),
  block('bhayandar', ...COL2, GHOD + WIDE, -1627),
  block('golden-nest', 67, 188, GHOD + WIDE, -1627),
  block('kashimira', 222, 298, GHOD + WIDE, -1606),
  // the shore from Bhayandar to Gaimukh, all in one piece
  { ...block('north-shore', -36.4, RING + WIDE - 0.1, END, GHOD - WIDE), bare: (p) => p.x < -34 || p.x > RING + 10 },
  // footpaths where the hills come down to the road
  { ...block('ghat', 298.1, 706, GHOD + WIDE, GHOD + HEM), bare: (p) => p.z > GHOD + WIDE + 1 || p.x < 302 || p.x > 702 },
  { ...block('park-edge', 488, 706, LINK - HEM, LINK - WIDE), bare: (p) => p.z < LINK - WIDE - 1 || p.x > 702 },
  { ...block('causeway', 583, RING - WIDE, LINK + WIDE, TURN - 0.5), bare: (p) => (p.z > LINK + WIDE + 1 && p.x < RING - WIDE - 1) || p.x < 587 },
  // Thane, from the railway to the creek
  { ...block('foothills', 690, RING - WIDE, GHOD + WIDE, LINK - WIDE), turn: 13, bare: (p) => p.x < 703.5 },
  { ...block('mulund', RING + WIDE, creekside, -1053.5, TURN - 0.5), bare: (p) => (p.z > TURN - 2 && p.x > RING + WIDE + 1) || (p.x > 856 && p.z < -1050) },
  block('panch-rasta', RING + WIDE, 839.5, -1173.5, -1066.5),
  block('naupada', RING + WIDE, 839.5, -1293.5, -1186.5),
  block('talao', RING + WIDE, 839.5, -1413.5, -1306.5),
  block('majiwada', RING + WIDE, 839.5, -1533.5, -1426.5),
  block('brahmand', RING + WIDE, 839.5, -1653.5, -1546.5),
  { ...block('fort', 852.5, creekside, -1293.5, -1053.5), bare: (p) => p.x > 856 && p.z > -1291 },
  { ...block('creek', 852.5, creekside, -1666.5, -1306.5), bare: (p) => p.x > 856 && p.z < -1309 },
  // Navi Mumbai
  { ...block('promenade', 1250, 1282, -1293.5, -583), bare: (p) => p.x < 1254 },
  block('airoli', 1298, 1412, -1293.5, -1087),
  block('vashi', 1298, 1412, -1073, -847),
  block('seawoods', 1298, 1412, -833, -597),
  { ...block('offices', 1428, 1480, -1306.5, -583), bare: (p) => p.x > 1476 },
  { ...block('north-bank', 1250, 1480, -1321, -1306.5), bare: (p) => p.x > 1476 || p.x < 1254 || p.z < -1318 },  { ...block('estate', RING + WIDE, creekside, END, -1666.5), bare: (p) => p.z < GHOD - 10 || (p.x > 856 && p.z > -1670) },
  // green all the way to the hills on the other side of the highway
  block('film-city', 222, 352, -986, -924),
]

/** The part of a block that can be built on, inside its pavement. */
export function plot(id: string, by = 4): Area {
  const b = BLOCKS.find((q) => q.id === id)!
  const zs = [0, 0.25, 0.5, 0.75, 1].map((t) => b.z1 + (b.z2 - b.z1) * t)
  return area(Math.max(...zs.map(b.w)) + by, Math.min(...zs.map(b.e)) - by, b.z1 + by, b.z2 - by)
}

/** The edge of a block, moved out by `o` metres, the way its cars go: along the south side heading east first. */
export function outline(b: Block, o: number, round: number): P[] {
  const [z1, z2] = [b.z1 - o, b.z2 + o]
  const at = (f: (z: number) => number, z: number) => f(clamp(z, b.z1, b.z2))
  const bend = Math.abs(b.w((b.z1 * 3 + b.z2) / 4) - b.w(b.z2)) + Math.abs(b.w(b.z1) - b.w(b.z2)) > 0.01 ? 5 : 999
  const bendE = Math.abs(b.e((b.z1 * 3 + b.z2) / 4) - b.e(b.z2)) + Math.abs(b.e(b.z1) - b.e(b.z2)) > 0.01 ? 5 : 999
  return C.soften([...sampled((z) => at(b.e, z) + o, z2, z1, bendE), ...sampled((z) => at(b.w, z) - o, z1, z2, bend)], round, true)
}

/* ---------- the national park ---------- */

/** The same line, `d` metres to its left. */
export const beside = (p: P[], d: number) =>
  p.map((q, i) => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1
    return { x: q.x + ((b.z - a.z) / l) * d, z: q.z - ((b.x - a.x) / l) * d }
  })

export interface P3 extends P {
  y: number
}
/** A smooth line through points that also have a height. */
function spline(ctrl: [number, number, number][], closed: boolean, each = 9): P3[] {
  const n = ctrl.length
  const get = (i: number) => (closed ? ctrl[((i % n) + n) % n] : ctrl[clamp(i, 0, n - 1)])
  const out: P3[] = []
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let s = 0; s < each; s++) {
      const t = s / each
      const f = (k: number) => {
        const [a, b, c, d] = [get(i - 1)[k], get(i)[k], get(i + 1)[k], get(i + 2)[k]]
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
      }
      out.push({ x: f(0), z: f(1), y: f(2) })
    }
  if (!closed) out.push({ x: ctrl[n - 1][0], z: ctrl[n - 1][1], y: ctrl[n - 1][2] })
  return out
}
export const PARK_HALF = 5
/** Up past the lakes to the caves, over the top and back down to the gate. */
export const FOREST_ROAD = spline(
  [[284, -1180, 1.5], [297, -1122, 4], [334, -1070, 7.5], [392, -1036, 9.5], [452, -1022, 9], [508, -1042, 13], [540, -1094, 18], [547, -1150, 22.5], [541, -1212, 25], [549, -1276, 29], [531, -1344, 33], [486, -1396, 30], [430, -1424, 23], [372, -1416, 15.5], [326, -1376, 9.5], [300, -1316, 5], [286, -1248, 2]],
  true,
)
export const GATE_ROAD = spline([[214, -1180, 0], [240, -1180, 0], [262, -1180, 0.4], [284, -1180, 1.5]], false)
/** The back way in, up from LBS Road and Powai. */
export const BACK_ROAD = spline([[480, -926, 0], [480, -946, 0], [477, -984, 4.4], [462, -1010, 8], [452, -1022, 9]], false)
export const PARK_ROADS = [FOREST_ROAD, GATE_ROAD, BACK_ROAD]

export const LAKES = [
  { name: 'Vihar Lake', x: 442, z: -1096, rx: 44, rz: 32, y: 5.4 },
  { name: 'the boating lake', x: 340, z: -1258, rx: 27, rz: 36, y: 1.1 },
]
/** Level ground: where to stop, stand and look. */
export const CLEARINGS = [
  { x: 562, z: -1212, r: 15, y: 25, cab: true },
  { x: 549, z: -1354, r: 11, y: 33.6, cab: true },
  { x: 440, z: -1042, r: 9, y: 9, cab: true },
  { x: 418, z: -1328, r: 40, y: 15, cab: false },
  { x: 300, z: -1215, r: 10, y: 1.6, cab: true },
  { x: 262, z: -1118, r: 5, y: 9.5, cab: false },
  // either side of the caves
  { x: 567, z: -1197, r: 14, y: 25, cab: false },
  { x: 567, z: -1227, r: 14, y: 25, cab: false },
]
/** Peaks: where, how high, how wide. */
const PEAKS: [number, number, number, number][] = [
  [598, -1212, 58, 34], [600, -1290, 50, 36], [604, -1130, 44, 34], [596, -1040, 34, 34], [500, -1486, 60, 46], [590, -1440, 52, 40], [410, -1500, 52, 44], [330, -1496, 44, 40], [262, -1450, 26, 26],
  // the range over Ghodbunder Road, and the spurs the Thane line tunnels through
  [452, -1590, 60, 44], [566, -1570, 56, 42], [356, -1612, 46, 38], [650, -1530, 34, 28], [520, -1668, 50, 38], [414, -1684, 42, 32], [624, -1656, 44, 32], [286, -1540, 24, 26], [652, -1330, 26, 24], [648, -1090, 24, 26],
  [703, -968, 22, 17], [702, -1424, 24, 19],
  [418, -1205, 33, 40], [470, -1270, 24, 30], [386, -988, 27, 26], [330, -1010, 15, 22], [540, -985, 20, 26], [262, -1118, 9, 12], [366, -1130, 17, 26], [500, -1130, 14, 24],
]
/** Where the Thane line comes out of the hills, and where it goes back in. */
export const TUNNELS = { s: -1000, n: -1396 }
const spur = (z: number) => z > TUNNELS.s || (z < TUNNELS.n && z > -1452)
/** Where the hills start, on the highway's side and on Thane's. */
const foot = (z: number) => 226 + 76 * smooth(-1566, -1606, z)
const toe = (z: number) => 692 + (spur(z) ? 34 : 0)

const STEP = 5
export const GRID = { x: 215, z: -1745, nx: 104, nz: 165, step: STEP }
/** The nearest point on a line that has heights. */
function along(p: P3[], x: number, z: number, closed: boolean, reach: number) {
  let best = { d: reach, x: 0, z: 0, y: 0 }
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++) {
    const [a, b] = [p[i], p[(i + 1) % p.length]]
    if (Math.abs(a.x - x) > best.d + 14 || Math.abs(a.z - z) > best.d + 14) continue
    const [vx, vz] = [b.x - a.x, b.z - a.z]
    const t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1)
    const [px, pz] = [a.x + vx * t, a.z + vz * t]
    const d = Math.hypot(x - px, z - pz)
    if (d < best.d) best = { d, x: px, z: pz, y: a.y + (b.y - a.y) * t }
  }
  return best
}
/** The closest forest road, if there is one within `reach`. */
export function trail(x: number, z: number, reach = 1e9) {
  let best = along(FOREST_ROAD, x, z, true, reach)
  for (const p of [GATE_ROAD, BACK_ROAD]) best = [best, along(p, x, z, false, best.d)].reduce((a, b) => (b.d < a.d ? b : a))
  return best
}
/** 1 at the edge of a lake, less inside it, more outside. */
export const shoreOf = (l: (typeof LAKES)[0], x: number, z: number) => Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz)

function shape(x: number, z: number) {
  // the cuttings for the railway, on both sides of the hills
  if ((x > 352 && x < 424 && z > PORTAL) || (x > 690 && !spur(z))) return 0
  let h = 0
  for (const [px, pz, up, wide] of PEAKS) {
    const d = ((x - px) ** 2 + (z - pz) ** 2) / (2 * wide * wide)
    if (d < 9) h += up * Math.exp(-d)
  }
  h += Math.sin(x * 0.083 + 1.3) * Math.sin(z * 0.071 + x * 0.02) * 1.3 + Math.sin(x * 0.19 - z * 0.16) * 0.45 + 1.5
  // Film City is level ground
  h *= smooth(0, 26, Math.hypot(Math.max(0, x - 350, 222 - x), Math.max(0, z + 924, -986 - z)))
  // flat where it meets the city, all the way round
  h *= smooth(0, 36, x - foot(z)) * smooth(0, 36, toe(z) - x) * (1 - smooth(-972, -936, z)) * smooth(GHOD + HEM, GHOD + 58, z)
  for (const l of LAKES) {
    const k = shoreOf(l, x, z)
    const floor = l.y + 0.5 - 2.6 * smooth(1.02, 0.8, k)
    h += (floor - h) * (1 - smooth(1.06, 1.75, k))
  }
  const t = trail(x, z, 27)
  if (t.d < 27) h += (t.y - h) * (1 - smooth(8, 27, t.d))
  for (const c of CLEARINGS) h += (c.y - h) * (1 - smooth(c.r, c.r + 15, Math.hypot(x - c.x, z - c.z)))
  return h
}
let HEIGHT: Float32Array | null = null
function survey() {
  const h = new Float32Array(GRID.nx * GRID.nz)
  for (let j = 0; j < GRID.nz; j++)
    for (let i = 0; i < GRID.nx; i++) {
      const [x, z] = [GRID.x + i * STEP, GRID.z + j * STEP]
      h[j * GRID.nx + i] = Math.max(0, shape(x, z))
    }
  return h
}

/** How high the hills are here. The picture of them is cut along the same lines, so wheels and feet stay on it. */
export function hill(x: number, z: number) {
  const [u, v] = [(x - GRID.x) / STEP, (z - GRID.z) / STEP]
  const [i, j] = [Math.floor(u), Math.floor(v)]
  if (i < 0 || j < 0 || i >= GRID.nx - 1 || j >= GRID.nz - 1) return 0
  const [fx, fz] = [u - i, v - j]
  const k = j * GRID.nx + i
  HEIGHT ??= survey()
  const [a, d] = [HEIGHT[k], HEIGHT[k + GRID.nx + 1]]
  return fx > fz ? a + fx * (HEIGHT[k + 1] - a) + fz * (d - HEIGHT[k + 1]) : a + fz * (HEIGHT[k + GRID.nx] - a) + fx * (d - HEIGHT[k + GRID.nx])
}
/** The hills and the forest, where the ground is whatever `hill` says it is. */
export const inPark = (x: number, z: number) => x > 222 && x < (spur(z) ? 725 : 690) && z < (x < 488 ? -924 : LINK - HEM) && z > (x < 298 ? -1606 : GHOD + HEM)

/* ---------- how high the road stands ---------- */

/** The one place where the road crosses the railway on the level. */
export const LEVEL = { z1: -746.4, z2: -729.2 }
const ramp = (x: number, a: number, b: number, from: number, to: number) => from + (to - from) * clamp((x - a) / (b - a), 0, 1)
/** Three roads go over the railway. The first carries on across the bay. */
export const FLYOVERS = [
  { z: EASTWAY, half: 10, up: [300, 362], down: [420, 500] },
  { z: -565, half: 8, up: [298, 360], down: [408, 462] },
  { z: -916, half: 8, up: [298, 360], down: [408, 462] },
]
/** Juhu: level sand, then a slope down into the water. */
export const sands = (x: number, z: number) => -clamp((west(z) + 9 - x) / 19, 0, 1) * 1.9
/** Metres above the ground floor of the city at this spot. */
export function lift(x: number, z: number): number {
  if (z >= C.NORTH) return 0
  for (const [i, f] of FLYOVERS.entries()) {
    if (Math.abs(z - f.z) > f.half + 1 || x < f.up[0]) continue
    if (x < f.down[0]) return ramp(x, f.up[0], f.up[1], 0, 7.5)
    if (i) return ramp(x, f.down[0], f.down[1], 7.5, 0)
    return x < 1190 ? ramp(x, f.down[0], f.down[1], 7.5, 4) : ramp(x, 1190, 1250, 4, 0)
  }
  if (beach(x, z)) return sands(x, z)
  if (z > EASTERN.foot && Math.abs(x - RING) < (z > EASTERN.top ? EASTERN.apron : WIDE) + 0.6) return ramp(z, EASTERN.foot, EASTERN.top, 0, lift(x, EASTWAY))
  if (z > LEVEL.z1 && z < LEVEL.z2 && x > RAILS1 - 3 && x < RAILS2 + 3) return 0.14 * clamp(Math.min(x - RAILS1 + 3, RAILS2 + 3 - x) / 3, 0, 1)
  return inPark(x, z) ? hill(x, z) : 0
}

/* ---------- what is in the way ---------- */

const box = (x1: number, x2: number, z1: number, z2: number, h = 1.2): C.Box => ({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, w: Math.max(0.6, x2 - x1), d: Math.max(0.6, z2 - z1), h })
/** Walls and fences that shut off the railway, the airport and the edges of the flyovers. */
export const FENCES: C.Box[] = [
  box(RAILS1, RAILS2, EASTWAY + 11, C.NORTH + 1),
  box(RAILS1, RAILS2, -556, EASTWAY - 11),
  box(RAILS1, RAILS2, -907, LEVEL.z1),
  box(RAILS1, RAILS2, LEVEL.z2, -574),
  box(RAILS1, RAILS2, PORTAL, -925),
  ...FLYOVERS.flatMap((f, i) => [-1, 1].map((s) => box(f.up[0], i ? f.down[1] - 4 : 520, f.z + s * (f.half + 0.3) - 0.3, f.z + s * (f.half + 0.3) + 0.3))),
  box(169, 170, -899, -755),
  box(169, 170, -605, -450),
  box(11, 170, -450.6, -450),
  box(11, 170, -900.6, -900),
  box(10.4, 11, -900, -450),
]

/** Everything solid north of the creek. The builders add to it as they go. */
export const SOLID = new Nearby<C.Box>()
export const POSTS = new Nearby<P & { r: number }>()
/** The same things in plain lists, for checking and for the map. */
export const solids: C.Box[] = []
export function solid(b: C.Box) {
  const [c, s] = [Math.abs(Math.cos(b.a ?? 0)), Math.abs(Math.sin(b.a ?? 0))]
  const [rx, rz] = [(b.w * c + b.d * s) / 2, (b.w * s + b.d * c) / 2]
  SOLID.add(b, b.x - rx, b.x + rx, b.z - rz, b.z + rz)
  solids.push(b)
}
export const post = (x: number, z: number, r: number) => POSTS.add({ x, z, r }, x, x, z, z)
/** Start again with nothing but the fences. */
export function clearGround() {
  SOLID.clear()
  POSTS.clear()
  solids.length = 0
  FENCES.forEach(solid)
}

/** Is there anything here, for a body this fat? */
export function blocked(x: number, z: number, fat = 0.3, feet = false) {
  for (const b of SOLID.at(x, z)) {
    if (feet && b.low) continue
    const [dx, dz] = [x - b.x, z - b.z]
    const [c, s] = b.a ? [Math.cos(b.a), Math.sin(b.a)] : [1, 0]
    if (Math.abs(dx * c + dz * s) < b.w / 2 + fat && Math.abs(dz * c - dx * s) < b.d / 2 + fat) return true
  }
  for (const p of POSTS.at(x, z)) if ((x - p.x) ** 2 + (z - p.z) ** 2 < (p.r + fat) ** 2) return true
  return false
}

/** The bridges over the creek, and how far either side of the middle they go. */
export const BRIDGES = [
  { x: HIGHWAY, half: 17 },
  { x: 95, half: 9.5 },
]

/** Out on the bank, or on the bridge to it. */
const onBank = (x: number, z: number) =>
  (z >= TURN - 2 && z < EASTWAY - 9 && Math.abs(x - RING) < (z > EASTERN.top ? EASTERN.apron : z > EASTERN.foot - 1 ? WIDE : EASTERN.wide) - 0.7) || (x > SPUR.x - 6 && x < RING && Math.abs(z - SPUR.z) < SPUR.half - 0.3)

/** Whether a cab may be here at all. */
export function inside(x: number, z: number) {
  if (holds(SETU, x, z) || holds(NAVI, x, z) || holds(VASHI, x, z) || onBank(x, z) || (x > AIROLI.x1 && x < AIROLI.x2 && Math.abs(z - AIROLI.z) < 6.9)) return true
  if (z > C.NORTH + 0.8 || z < END || x < west(z) + 1 || x > east(z) - 1) return false
  if (z > CREEK.z1) return BRIDGES.some((b) => Math.abs(x - b.x) < b.half - 0.4)
  if (!inPark(x, z)) return true
  if (x < 262 && Math.abs(z + 1180) < 17) return true
  return trail(x, z).d < PARK_HALF || CLEARINGS.some((c) => c.cab && Math.hypot(x - c.x, z - c.z) < c.r)
}

/** The closest spot a cab may be, and how far off it is. */
export function ashore(x: number, z: number) {
  let best = { x, z, d: 1e9 }
  const offer = (px: number, pz: number) => {
    const d = Math.hypot(x - px, z - pz)
    if (d < best.d) best = { x: px, z: pz, d }
  }
  for (const a of [SETU, NAVI, VASHI, area(AIROLI.x1, AIROLI.x2, AIROLI.z - 6.8, AIROLI.z + 6.8)]) offer(clamp(x, a.x1, a.x2), clamp(z, a.z1, a.z2))
  if (inPark(x, z)) {
    const t = trail(x, z)
    const k = Math.min(1, PARK_HALF / (t.d || 1)) * 0.999
    offer(t.x + (x - t.x) * k, t.z + (z - t.z) * k)
    offer(clamp(x, 222, 262), clamp(z, -1197, -1163))
    offer(222, clamp(z, GHOD, CREEK.z1))
    offer(clamp(x, 299, 690), GHOD + HEM - 1)
    offer(clamp(x, 489, 690), LINK - HEM + 1)
    offer(clamp(x, 223, 298), -1607)
    offer(spur(z) ? 726 : 691, clamp(z, GHOD + 20, LINK - 14))
    for (const c of CLEARINGS) {
      const d = Math.hypot(x - c.x, z - c.z)
      if (c.cab) offer(c.x + ((x - c.x) * c.r * 0.999) / d, c.z + ((z - c.z) * c.r * 0.999) / d)
    }
    return best
  }
  if (z > CREEK.z1) for (const b of BRIDGES) offer(clamp(x, b.x - b.half + 0.5, b.x + b.half - 0.5), Math.min(z, C.NORTH + 0.8))
  const pz = clamp(z, END, CREEK.z1)
  offer(clamp(x, west(pz) + 1, east(pz) - 1), pz)
  if (x > 560) {
    offer(clamp(x, 584, creekside(TURN) - 2), TURN - 1)
    const bz = clamp(z, TURN, EASTERN.top - 1)
    const room = (bz > EASTERN.foot - 1 ? WIDE : EASTERN.wide) - 0.71
    offer(clamp(x, RING - room, RING + room), bz)
    offer(clamp(x, SPUR.x, RING - 1), clamp(z, SPUR.z - SPUR.half + 0.31, SPUR.z + SPUR.half - 0.31))
  }
  return best
}

/** Whether this is where the suburbs stop and the water starts, give or take `room` metres. */
export const seaside = (p: P, room: number) => p.x < west(p.z) + room || (p.x < 1200 && p.x > east(p.z) - room)

/** Is this the open beach, where a cab can roll into the sea? */
export const beach = (x: number, z: number) => z < -445 && z > -915 && x < west(z) + 30 && x > west(z) - 14

/** Somewhere on a road, pointing along it, for a cab that is stuck. */
export function road(x: number, z: number, a: number) {
  let best = { d: 1e9, x: HIGHWAY - 6, z: -300, a: -Math.PI / 2 }
  const look = (p: P[], half: number, closed = false) => {
    for (let i = 0; i < (closed ? p.length : p.length - 1); i++) {
      const [u, v] = [p[i], p[(i + 1) % p.length]]
      const [vx, vz] = [v.x - u.x, v.z - u.z]
      const long = Math.hypot(vx, vz)
      const room = Math.min(0.45, 9 / long)
      const t = clamp(((x - u.x) * vx + (z - u.z) * vz) / (long * long), room, 1 - room)
      const [px, pz] = [u.x + vx * t, u.z + vz * t]
      const d = Math.hypot(x - px, z - pz)
      if (d >= best.d) continue
      const way = Math.cos(Math.atan2(vz, vx) - a) < 0 ? -1 : 1
      const [dx, dz] = [(vx / long) * way, (vz / long) * way]
      // keep left
      const off = Math.min(half - 2.4, half > 12 ? 9 : 3)
      best = { d, x: px + dz * off, z: pz - dx * off, a: Math.atan2(dz, dx) }
    }
  }
  for (const r of ROADS) if (!r.ring) look(r.p, r.half)
  look(RINGLINE, WIDE)
  look([{ x: 520, z: EASTWAY }, { x: ROUND.x - ROUND.r, z: EASTWAY }], 10)
  look(Array.from({ length: 24 }, (_, i) => ({ x: ROUND.x + Math.cos(i * 0.2618) * ROUND.r, z: ROUND.z + Math.sin(i * 0.2618) * ROUND.r })), ROUND.half, true)
  for (const r of SOUTHWARD) look([{ x: r.x, z: r.z1 }, { x: r.x, z: r.z2 }], r.half)
  look(FOREST_ROAD, PARK_HALF, true)
  look(GATE_ROAD, PARK_HALF)
  look(BACK_ROAD, PARK_HALF)
  return best
}

const deep = (x: number, z: number) => LAKES.some((l) => shoreOf(l, x, z) < 1)
/** Whether somebody on foot may stand here. */
export function walkable(x: number, z: number) {
  if (blocked(x, z, 0.3, true)) return false
  if (inPark(x, z)) {
    if (deep(x, z)) return false
    // nobody walks up a cliff
    return Math.abs(hill(x + 0.8, z) - hill(x - 0.8, z)) < 1.5 && Math.abs(hill(x, z + 0.8) - hill(x, z - 0.8)) < 1.5
  }
  return inside(x, z)
}
