import { clamp, rng } from '../shared/rand'

/* x runs east, z runs south, metres. The sun sets in the west, over the sea. */

export interface P {
  x: number
  z: number
}
export interface Box {
  x: number
  z: number
  w: number
  d: number
  h: number
  /** Which way its width points, if not due east. */
  a?: number
  /** Low enough to step over on foot, though not to drive over. */
  low?: boolean
}
export interface House extends Box {
  kind: 'deco' | 'block' | 'tower'
  tone: number
}

export const NORTH = -250
export const SOUTH = 224
export const EAST = 440
export const coast = (z: number) => -10 + 46 * Math.sin(Math.PI * clamp((z + 80) / 270, 0, 1)) ** 2
export const marine = (z: number) => coast(z) + 13

export const AVENUES = [95, 150, 205, 270, 335]
const LAST = AVENUES[AVENUES.length - 1]
/** CSMT, east of the last avenue: its front along the road, four lines behind, and the two ends of its platforms. */
export const STATION_YARD = { FENCE: LAST + 22, TRACKS: [LAST + 37, LAST + 44, LAST + 61, LAST + 68], HEAD: -34, FOOT: 106 }
const YARD_X = STATION_YARD.FENCE
export const STREETS = [-235, -180, -125, -70, -15, 40, 95, 150, 205]
export const HALF_A = 7
export const HALF_S = 6
export const RAIL = 122.5
/** The elevated metro: where its deck begins and ends, the middle of each station, and its legs north of the creek. */
export const METRO = { z1: -428, z2: 220, halts: [183, 13, -398], piers: [-270, -288, -311, -333, -355, -378, -401, -424] }

const range = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step)

export const DRIVE: P[] = range(-235, 205, 5).map((z) => ({ x: marine(z), z }))

/** The bridge leaves Marine Drive, loops out over the water and comes back further north. */
export const LINK: P[] = (() => {
  const ctrl: [number, number][] = [[40, -70], [3, -70], [-50, -74], [-92, -96], [-104, -152], [-92, -208], [-50, -231], [3, -235], [40, -235]]
  const out: P[] = []
  for (let i = 0; i + 3 < ctrl.length; i++)
    for (let s = 0; s < 14; s++) {
      const t = s / 14
      const f = (k: 0 | 1) => {
        const a = ctrl[i][k], b = ctrl[i + 1][k], c = ctrl[i + 2][k], d = ctrl[i + 3][k]
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
      }
      out.push({ x: f(0), z: f(1) })
    }
  out.push({ x: 3, z: -235 })
  return out
})()
export const LINK_HALF = 7

/** How packed each part of the old town is, from 0 to 1: a few knots of it, and quiet streets between. */
export function busy(x: number, z: number) {
  let most = 0.22
  // the station front, the bazaar, the Gateway and pandal end, and the market by the yard
  for (const [px, pz, wide, peak] of [[345, 40, 80, 1], [150, 40, 65, 0.95], [178, 185, 60, 0.85], [270, -70, 45, 0.8]])
    most = Math.max(most, peak * clamp(1.7 - Math.hypot(x - px, z - pz) / wide, 0, 1))
  return x < coast(z) + 40 ? Math.min(most, 0.35) : most
}

/** Closest point on a line of points, and how far away it is. */
export function nearest(line: P[], x: number, z: number) {
  let best = { x: 0, z: 0, d: 1e9 }
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]
    const vx = line[i + 1].x - a.x
    const vz = line[i + 1].z - a.z
    const t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1)
    const px = a.x + vx * t
    const pz = a.z + vz * t
    const d = Math.hypot(x - px, z - pz)
    if (d < best.d) best = { x: px, z: pz, d }
  }
  return best
}

export const onLand = (x: number, z: number) => z > NORTH && z < SOUTH && x < EAST && x > coast(z)

/** The closest bit of road, for putting a wet taxi back. */
export function nearestRoad(x: number, z: number) {
  const m = nearest(DRIVE, x, z)
  let best = { ...m }
  for (const a of AVENUES) {
    const pz = clamp(z, -235, 205)
    const d = Math.hypot(a - x, pz - z)
    if (d < best.d) best = { x: a, z: pz, d }
  }
  for (const s of STREETS) {
    const px = clamp(x, marine(s), LAST)
    const d = Math.hypot(px - x, s - z)
    if (d < best.d) best = { x: px, z: s, d }
  }
  return best
}

/* ---------- places ---------- */

export const GATE = { x: 178, z: 178 }
export const YARD = { x1: 160, x2: 195, z1: -115, z2: -80, gap: 186 }
export const TERMINUS = { x: 178, z: -207 }
export const MAIDAN = { x1: 60, x2: 85, z1: 50, z2: 86 }

/* ---------- the sights ---------- */

export const PALACE: Box = { x: 238, z: 178, w: 36, d: 34, h: 17 }
export const CLOCKTOWER = { x: 110.5, z: 67 }
export const STADIUM = { x: 238, z: -42 }
export const ISLET = { x: -72, z: 132 }
export const PANDAL = { x: 170, z: 192 }
/** Named as you come near them, and on the map: the name, where it is, and how close is close. */
const { PI } = Math
type Stop = [x: number, z: number, a: number]
/** What there is to see, how near counts as seen, and where to pull up if no road looks straight at it. */
const SIGHTS: [part: string, list: [name: string, x: number, z: number, near: number, stop?: Stop][]][] = [
  ['South Mumbai', [
    ['Gateway of India', 178, 178, 34],
    ['Taj Mahal Palace', 238, 178, 34],
    ['Chhatrapati Shivaji Terminus', YARD_X - 10, 40, 34],
    ['Rajabai Clock Tower', 110, 67, 30],
    ['Wankhede Stadium', 238, -42, 42, [203, -21, -0.45]],
    ['Haji Ali', -6, 132, 32, [9, 139, -2.75]],
    ['Ganpati pandal', 160, 192, 20],
    ['Municipal headquarters', 178, -200, 34],
    ['General Post Office', 366, 168, 38],
    ['Colaba seafront', 62, 214, 26],
    ['Bandra Worli Sea Link', -98, -152, 30],
  ]],
  ['Bandra and BKC', [
    ['Bandra Fort', -36, -284, 34, [-15.5, -267, -2.75]],
    ['Joggers Park', 16, -400, 30],
    ['Bandra Kurla Complex', 215, -370, 45],
    ['Mithi Mall', 225, -505, 45],
    ['Dharavi', 470, -450, 32],
  ]],
  ['Juhu, Andheri and Powai', [
    ['Juhu Beach', -76, -652, 42, [-47.6, -778, -1.66]],
    ['Mumbai airport', 188, -680, 45],
    ['Asalpha painted hill', 500, -652, 38, [481, -652, 0]],
    ['Powai Lake', 514, -852, 42, [497, -848, 0]],
  ]],
  ['Goregaon to Dahisar', [
    ['Versova fishing village', -50, -992, 34],
    ['Film City', 232, -955, 42, [217, -955, 0]],
    ['Madh Fort', -70, -1096, 46, [-43, -1096, PI]],
    ['Orlem Church', 18, -1131, 52, [24, -1118, -2.3]],
    ['Masti World', 45, -1270, 32],
    ['Global Vipassana Pagoda', -62, -1272, 46, [-33, -1272, PI]],
    ['Dahisar salt pans', -56, -1412, 42],
  ]],
  ['Sanjay Gandhi National Park', [
    ['Park gate', 222, -1180, 34, [214, -1182, 0]],
    ['Boating lake', 320, -1244, 42, [306, -1220, -0.75]],
    ['Vihar Lake', 440, -1066, 50, [434.5, -1040, -PI / 2]],
    ['Kanheri Caves', 572, -1212, 38, [552, -1212, 0]],
    ['City viewpoint', 549, -1354, 28, [546, -1354, PI]],
  ]],
  ['Mira Road and Bhayandar', [
    ['Naya Nagar', 5, -1551, 38],
    ['Bhayandar market', 46, -1671, 34],
    ['Jesal Park', 24, -1784, 34],
    ['Kashimira statue', 243, -1727, 44],
    ['Ghodbunder Fort', 212, -1784, 38],
  ]],
  ['Mulund and Thane', [
    ['Gaimukh Chowpatty', 694, -1784, 34],
    ['Hiranandani Estate', 790, -1733, 46],
    ['Brahmand', 770, -1597, 34],
    ['Upvan Lake', 712, -1492, 42],
    ['Thane Central Park', 868, -1479, 32],
    ['Talao Pali', 780, -1360, 46],
    ['Thane station', 721, -1300, 34],
    ['Panch Rasta', 775, -1120, 38],
    ['Eastern Express Highway', 745, -620, 60],
  ]],
  ['Across the harbour', [
    ['Atal Setu', 700, -330, 45],
    ['Navi Mumbai', 1285, -330, 50],
    ['Navi Mumbai airport', 1420, -330, 60],
    ['Seawoods Mall', 1410, -640, 46],
    ['Vashi Stadium', 1355, -905, 62, [1412, -930, PI]],
    ['Palm Beach Road', 1284, -1030, 50],
    ['Airoli Bridge', 1090, -1300, 70],
    ['Farmers market', 1355, -1140, 48],
    ['Nhava Sheva port', 1345, -218, 74],
  ]],
]
export const LANDMARKS = SIGHTS.flatMap(([part, list]) => list.map(([name, x, z, near, stop]) => ({ part, name, x, z, near, stop: stop && { x: stop[0], z: stop[1], a: stop[2] } })))
/** Ground the ordinary buildings leave free. */
const KEEP = [
  [104, 118, 56, 80],
  [212, 264, -70, -15],
  [212, 264, 150, 205],
]

/** Buildings stand on whatever is left between the roads. */
export const HOUSES: House[] = (() => {
  const r = rng(7)
  const out: House[] = []
  for (let k = 0; k + 1 < STREETS.length; k++) {
    const top = STREETS[k] + 9.5
    const deep = (STREETS[k + 1] - STREETS[k] - 19) / 3
    for (let row = 0; row < 3; row++) {
      const z1 = top + row * deep
      const z2 = z1 + deep
      const west = Math.max(marine(z1), marine(z2)) + 11.5
      const strips = [
        [west, 85, 0],
        [105, 115.5, 1],
        [129.5, 140, 1],
        [160, 195, 2],
        [215, 260, 3],
        [280, 325, 5],
        // the chawls behind the far platform
        [LAST + 88, LAST + 100, 4],
      ]
      for (const [a, b, which] of strips) {
        const n = Math.max(1, Math.round((b - a) / 13))
        const wide = (b - a) / n
        if (wide < 7) continue
        for (let i = 0; i < n; i++) {
          const x = a + (i + 0.5) * wide
          const z = (z1 + z2) / 2
          if (x > MAIDAN.x1 - 14 && x < 86 && z > 46 && z < 90) continue
          if (KEEP.some(([x1, x2, z1, z2]) => x > x1 && x < x2 && z > z1 && z < z2)) continue
          if (which === 2 && ((z > 150 && z < 205) || (z > -125 && z < -70) || z < -180)) continue
          const kind = which === 0 && i === 0 ? 'deco' : r() < (z < -60 ? 0.46 : z < 0 ? 0.38 : 0.16) ? 'tower' : 'block'
          const h = kind === 'deco' ? 13 + Math.floor(r() * 3) * 3.2 : kind === 'tower' ? (z < -60 ? 52 : 34) + r() * (z < -60 ? 46 : 34) : 11 + Math.floor(r() * 5) * 3.2
          const slim = kind === 'tower' ? 0.72 : 0.92
          out.push({ x, z, w: wide * slim, d: deep * slim, h, kind, tone: Math.floor(r() * 100) })
        }
      }
    }
  }
  return out
})()

export const PILLARS: P[] = range(-244, 220, 11)
  .filter((z) => STREETS.every((s) => Math.abs(s - z) > HALF_S + 2.5))
  .map((z) => ({ x: RAIL, z }))

const wall = (x1: number, z1: number, x2: number, z2: number): Box => ({
  x: (x1 + x2) / 2,
  z: (z1 + z2) / 2,
  w: Math.max(0.9, Math.abs(x2 - x1)),
  d: Math.max(0.9, Math.abs(z2 - z1)),
  h: 3.4,
})
/** Shut gate on the avenue. The rule never mentioned the back wall. */
export const WALLS: Box[] = [
  wall(YARD.x1, YARD.z1, YARD.x1, -103),
  wall(YARD.x1, -92, YARD.x1, YARD.z2),
  wall(YARD.x1, YARD.z2, YARD.x2, YARD.z2),
  wall(YARD.x2, YARD.z1, YARD.x2, YARD.z2),
  wall(YARD.x1, YARD.z1, YARD.gap - 5, YARD.z1),
  wall(YARD.gap + 5, YARD.z1, YARD.x2, YARD.z1),
]
export const BARRIER: Box = { x: YARD.x1, z: -97.5, w: 0.7, d: 11, h: 1.3 }
export const GATE_LEGS: Box[] = [-9, 9].flatMap((o) => [{ x: GATE.x, z: GATE.z + o, w: 9, d: 6.5, h: 17 }])
export const STATION: Box = { x: TERMINUS.x, z: TERMINUS.z, w: 30, d: 20, h: 14 }

export const SOLID: Box[] = [
  ...HOUSES,
  ...PILLARS.map((p) => ({ ...p, w: 2.2, d: 2.2, h: 8 })),
  ...WALLS,
  BARRIER,
  ...GATE_LEGS,
  STATION,
  PALACE,
  { x: PANDAL.x + 0.4, z: PANDAL.z, w: 5.4, d: 7.8, h: 6.4 },
  { x: CLOCKTOWER.x, z: CLOCKTOWER.z, w: 9.4, d: 9.4, h: 40 },
  { x: STADIUM.x, z: STADIUM.z, w: 39, d: 39, h: 9 },
  // the front of CSMT, with its arches left open for people on foot
  { x: YARD_X, z: (NORTH + 29) / 2, w: 0.5, d: 29 - NORTH, h: 1.2 },
  { x: YARD_X, z: (51 + SOUTH) / 2, w: 0.5, d: SOUTH - 51, h: 1.2 },
  ...[36.2, 43.8].map((z) => ({ x: YARD_X, z, w: 2.2, d: 1.2, h: 4 })),
  ...[12, 68].map((z) => ({ x: YARD_X - 0.25, z, w: 3.5, d: 32, h: 10 })),
]
/** The post office with the big dome, in the gardens behind the station. */
export const GPO: Box = { x: 389, z: 168, w: 28, d: 46, h: 13 }
SOLID.push(GPO, { x: YARD_X + 29.2, z: STATION_YARD.FOOT + 0.6, w: 58, d: 0.8, h: 4.6 })
/** In a car's way, though not in a walker's. */
export const CAB_ONLY: Box[] = [{ x: YARD_X, z: 40, w: 0.5, d: 22.5, h: 3 }]

/* ---------- pavements and kerbs ---------- */

export const KERB_A = HALF_A + 0.12
export const KERB_S = HALF_S + 0.12
const slant = (z: number) => Math.hypot(1, marine(z + 0.5) - marine(z - 0.5))
/** The two edges of Marine Drive. */
export const seaKerb = (z: number) => marine(z) - KERB_A * slant(z)
export const townKerb = (z: number) => marine(z) + KERB_A * slant(z)

/** The bridge comes ashore at the end of these streets, and nothing may stand in front of it. */
export const MOUTHS = [-235, -70]
const LIP = LINK_HALF + 0.12
export const atMouth = (z: number, room = 0) => MOUTHS.some((m) => Math.abs(z - m) < LINK_HALF + 0.65 + room)

/** The roads from the suburbs come in here, over the creek. */
export const GAPS = [[85.5, 104.5], [188, 222]]
export const inGap = (x: number, z: number) => z < -240 && GAPS.some(([a, b]) => x > a && x < b)

const along = (f: (z: number) => number, a: number, b: number): P[] => {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / 4))
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n).map((z) => ({ x: f(z), z }))
}

/** Rounds off the corners of a line, starting `r` metres before each one. */
export function soften(line: P[], r: number, closed: boolean): P[] {
  const n = line.length
  const out: P[] = []
  line.forEach((b, i) => {
    const a = line[(i + n - 1) % n]
    const c = line[(i + 1) % n]
    const la = Math.hypot(a.x - b.x, a.z - b.z)
    const lc = Math.hypot(c.x - b.x, c.z - b.z)
    const bend = Math.acos(clamp(-((a.x - b.x) * (c.x - b.x) + (a.z - b.z) * (c.z - b.z)) / (la * lc), -1, 1))
    if (bend < 0.35 || (!closed && (i === 0 || i === n - 1))) return void out.push(b)
    for (let s = 0; s <= 6; s++) {
      const t = s / 6
      const f = (k: 'x' | 'z') => (1 - t) ** 2 * (b[k] + ((a[k] - b[k]) / la) * r) + 2 * t * (1 - t) * b[k] + t * t * (b[k] + ((c[k] - b[k]) / lc) * r)
      out.push({ x: f('x'), z: f('z') })
    }
  })
  return out
}

const COLUMNS: [(z: number) => number, (z: number) => number][] = [
  [townKerb, () => 95 - KERB_A],
  [() => 95 + KERB_A, () => 150 - KERB_A],
  [() => 150 + KERB_A, () => 205 - KERB_A],
  [() => 205 + KERB_A, () => 270 - KERB_A],
  [() => 270 + KERB_A, () => LAST - KERB_A],
]
/** Every block between the roads. */
export const PLOTS: P[][] = STREETS.slice(0, -1).flatMap((s, k) => {
  const a = s + KERB_S, b = STREETS[k + 1] - KERB_S
  return COLUMNS.map(([west, east]) => soften([...along(west, a, b), { x: east(b), z: b }, { x: east(a), z: a }], 3, true))
})

const far = SOUTH - 0.4
const top = NORTH + 0.4
const south = 205 + KERB_S
/** Kerbs along the outside of town. The gaps are where the bridge comes in. */
export const RIMS: P[][] = [
  soften([{ x: coast(-235 + LIP) + 0.6, z: -235 + LIP }, ...along(seaKerb, -235 + LIP, -70 - LIP), { x: coast(-70 - LIP) + 0.6, z: -70 - LIP }], 3, false),
  soften([{ x: coast(-70 + LIP) + 0.6, z: -70 + LIP }, ...along(seaKerb, -70 + LIP, south), { x: 20, z: south }], 3, false),
  soften([{ x: 20, z: south }, { x: LAST + KERB_A, z: south }, { x: LAST + KERB_A, z: -235 - KERB_S }, { x: 14, z: -235 - KERB_S }, { x: 6, z: -235 - LIP }, { x: coast(-242) + 0.6, z: -235 - LIP }], 4, false),
]
/** The promenade on either side of the bridge, then the rest of the way round. */
export const PROMENADE: P[][] = [
  [...RIMS[0], ...along(coast, -70 - LIP, -235 + LIP)],
  [...RIMS[1], { x: 20, z: far }, ...along(coast, far, -70 + LIP)],
]
export const OUTSKIRTS: P[] = [...RIMS[2], ...along(coast, -235 - LIP, top), { x: EAST, z: top }, { x: EAST, z: far }, { x: 20, z: far }]

/* ---------- things on the pavement ---------- */

const seat = rng(31)
/** Lamp posts, lean over the road. */
export const LAMPS: P[] = [
  ...range(-225, 199, 15).filter((z) => !atMouth(z, 1.5)).map((z) => ({ x: seaKerb(z) - 0.6, z })),
  ...AVENUES.flatMap((x) => STREETS.slice(0, -1).flatMap((s) => [17.5, 37.5].map((d) => ({ x: x - 7.85, z: s + d })))),
]
/** The seafront runs at a slant in places, and what stands on it follows. */
export const lie = (z: number) => -Math.atan2(coast(z + 1) - coast(z - 1), 2)
export const BENCHES: (P & { a: number })[] = range(-221, 199, 15).filter((z) => !atMouth(z, 2)).map((z) => ({ x: seaKerb(z) - 1.25 * slant(z), z, a: lie(z) }))
export const PALMS = range(-218, 199, 15).filter((z) => !atMouth(z, 1.5)).map((z) => ({ x: seaKerb(z) - 0.95, z, yaw: Math.PI + (seat() - 0.5) * 2, s: 0.88 + seat() * 0.35 }))
/** Trees line the avenues, clear of the lamps and well back from every corner. */
export const TREES = [
  ...AVENUES.flatMap((x) =>
    STREETS.slice(0, -1).flatMap((s) =>
      [-1, 1].flatMap((side) => [12.5, 22.5, 32.5, 42.5].filter(() => seat() > 0.3).map((d) => ({ x: x + side * 8.1, z: s + d + (seat() - 0.5) * 2, s: 0.85 + seat() * 0.4, tall: 1.1 + seat() * 0.25 }))),
    ),
  ),
  ...[[166, -84], [190, -86], [165, -110], [61, 49], [84, 50], [61, 87.5], [84, 87], [193, 160], [193, 195]].map(([x, z]) => ({ x, z, s: 1.15, tall: 1 })),
]

/** Handcarts selling things, with room for customers on one side. `a` is the way the seller looks. */
export interface Stall extends P {
  a: number
  kind: 'chai' | 'vada' | 'fruit' | 'coconut'
}
export const STALLS: Stall[] = [
  // the station forecourt, where everybody eats on the way
  ...[-62, -40, -20, 2, 66, 92, 118, 142].map((z, i): Stall => ({ x: LAST + 9, z, a: Math.PI, kind: (['chai', 'vada', 'fruit', 'coconut'] as const)[i % 4] })),
  ...range(-214, 196, 15)
    .filter((z, i) => i % 2 === 0 && !atMouth(z, 5) && STREETS.every((s) => Math.abs(s - z) > 11))
    .map((z, i): Stall => ({ x: seaKerb(z) - 1.35 * slant(z), z, a: Math.PI + lie(z), kind: (['coconut', 'chai', 'vada', 'fruit'] as const)[i % 4] })),
  ...AVENUES.flatMap((x, i) =>
    STREETS.slice(0, -1).flatMap((s, k) =>
      ([-1, 1] as const)
        .filter((o) => (i * 3 + k * 2 + (o + 1) / 2) % 3 === 0 && !(k === 2 && x + o * 20 > 150 && x + o * 20 < 215))
        .map((o): Stall => ({ x: x + o * 7.85, z: s + 27.5, a: o > 0 ? 0 : Math.PI, kind: (['chai', 'fruit', 'vada', 'chai'] as const)[(i + k + (o > 0 ? 1 : 0)) % 4] })),
    ),
  ),
]
/** Stout posts where each side of the bridge meets the sea wall. */
export const ENDS: Box[] = MOUTHS.flatMap((m) => [-1, 1].map((o) => ({ x: coast(m + o * (LINK_HALF + 0.74)) + 0.3, z: m + o * (LINK_HALF + 0.74), w: 1.1, d: 0.9, h: 1.05 })))
/** Round things that stop a car: posts, trunks. */
export const POSTS: (P & { r: number })[] = [
  ...LAMPS.map((p) => ({ x: p.x, z: p.z, r: 0.12 })),
  ...PALMS.map((p) => ({ x: p.x, z: p.z, r: 0.22 })),
  ...TREES.map((p) => ({ x: p.x, z: p.z, r: 0.22 * p.s })),
]
/** The watchman's hut by the yard. */
export const HUT: Box = { x: YARD.x1 - 1.6, z: -90, w: 1.9, d: 1.9, h: 2.9 }
/** Snack stalls and benches along the back of platform 1, clear of the way in. */
export const PLATFORM: (Box & { kind: 'stall' | 'bench' })[] = [-12, -4, 4, 14, 22, 58, 68, 76, 86].map((z, i) => ({
  x: STATION_YARD.FENCE + 2.5,
  z,
  w: i % 3 === 1 ? 1.3 : 0.7,
  d: i % 3 === 1 ? 2.2 : 2.6,
  h: 2.4,
  kind: i % 3 === 1 ? 'stall' : 'bench',
}))
export const FURNITURE: Box[] = [
  HUT,
  ...PLATFORM,
  ...BENCHES.map((p) => ({ x: p.x + 0.02, z: p.z, w: 0.62, d: 1.85, h: 1, a: p.a })),
  ...STALLS.map((p) => ({ x: p.x, z: p.z, w: 0.95, d: 1.95, h: 2.2, a: p.a })),
]

/* ---------- fares: one per project ---------- */

export type Job =
  | { kind: 'collect'; what: 'petal' | 'page' | 'bulb'; at: P[]; then?: P }
  | { kind: 'rush'; to: P; seconds: number; name: string; late: string }
  | { kind: 'riddle'; to: P; name: string }
  | { kind: 'follow'; seconds: number }
  | { kind: 'inside'; to: P }

export interface Fare {
  /** Index into the shared list of stops. */
  id: number
  at: P
  color: string
  says: string
  task: string
  job: Job
}

const shore = (z: number): P => ({ x: marine(z) - 3.8, z })
/** In the order the game leads you round: each one waits a short drive from where the last one ended. */
export const FARES: Fare[] = [
  {
    id: 1,
    at: shore(70),
    color: '#c3b1e8',
    says: 'The wind took all five petals off my flower, down Marine Drive. It can’t grow them back yet. Can you help?',
    task: 'Pick up the petals',
    job: { kind: 'collect', what: 'petal', at: [110, 60, 5, -40, -95].map((z, i) => ({ x: marine(z) + (i % 2 ? 3 : -3), z })) },
  },
  {
    id: 5,
    at: { x: 91.2, z: 66 },
    color: '#8fd0a8',
    says: 'Four pull requests, scattered over town. Bring them all back here to merge.',
    task: 'Collect the pull requests',
    job: {
      kind: 'collect',
      what: 'page',
      at: [{ x: 150, z: 18 }, { x: 205, z: 70 }, { x: 178, z: 150 }, { x: 95, z: 118 }],
      then: { x: 91.2, z: 66 },
    },
  },
  {
    id: 8,
    at: { x: 146.2, z: 122 },
    color: '#e8a0c8',
    says: 'Saab, forty tiffins and one train! CSMT, jaldi!',
    task: 'Get the dabbawala to the station',
    job: { kind: 'rush', to: { x: YARD_X - 15, z: 40 }, seconds: 42, name: 'CSMT', late: 'That local has gone. Luckily there is one every four minutes.' },
  },
  {
    id: 2,
    at: { x: 146.2, z: -42 },
    color: '#ffb040',
    says: 'My exam is about to start and I’m on the wrong side of town!',
    task: 'Get the student to the exam hall',
    job: { kind: 'rush', to: { x: 178, z: -182.6 }, seconds: 26, name: 'Exam hall', late: 'Too late, but there’s a resit. Off you go again.' },
  },
  {
    id: 6,
    at: { x: 146.2, z: -98 },
    color: '#78c5cf',
    says: 'The rule says nobody goes through that gate. It says nothing else.',
    task: 'Get into the yard through the gap in the back wall',
    job: { kind: 'inside', to: { x: 178, z: -97 } },
  },
  {
    id: 9,
    at: { x: 201.2, z: -98 },
    color: '#ff9a7d',
    says: 'I learned every answer by heart and I still don’t get any of it. Keep driving, it will click.',
    task: 'Pick up the light bulbs',
    job: { kind: 'collect', what: 'bulb', at: [{ x: 208, z: -140 }, { x: 202, z: -200 }, { x: 208, z: -262 }, { x: 202, z: -330 }] },
  },
  {
    id: 4,
    at: { x: 286.6, z: -398 },
    color: '#c5d67c',
    says: 'See that cab ahead? Drive together and you both win. No ramming.',
    task: 'Stay close to the green cab',
    job: { kind: 'follow', seconds: 18 },
  },
  {
    id: 3,
    at: { x: 91.2, z: -392 },
    color: '#f3cd52',
    says:
      'Great question! There are many lovely places to visit, and everyone enjoys different things. It’s Juhu Beach, up the coast from here. Of course, it depends on your mood.',
    task: 'One sentence of that was useful. Go to Juhu Beach',
    job: { kind: 'riddle', to: { x: -47.6, z: -760 }, name: 'Juhu Beach' },
  },
]
