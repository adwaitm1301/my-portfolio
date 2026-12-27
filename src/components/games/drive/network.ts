import * as C from './city'
import * as L from './land'

/* Every line in town and its timetable, and all of them meet at CSMT. The locals run on the ground to Thane and
   Bhayandar. Overhead the metro goes right round the city in a ring: west by Colaba, the highway and Ghodbunder
   Road, and home again down the Eastern Express Highway and across the harbour. */

export const COACH = 13.9
const HALF = Math.PI / 2
/** Metres from the middle of the deck to each of the metro's two tracks. */
export const TRACK = 2.1
/** How high the metro's rails are over the island, and north of Kalanagar. */
const [LOW, HIGH] = [8.45, 9.95]

export interface Halt {
  id: string
  name: string
  local: string
  /** Where you come out on the street. */
  out: C.P
}
export interface Pose extends C.P {
  y: number
  /** Which way the line is heading, as an angle on the map. */
  a: number
  /** Inside a hill, or under the ground. */
  dark: boolean
}
const halt = (name: string, local: string, x: number, z: number, id = name): Halt => ({ id, name, local, out: { x, z } })
const CSMT = halt('CSMT', 'सी एस एम टी', C.STATION_YARD.FENCE + 5, 40)
const KURLA = halt('Kurla', 'कुर्ला', 348, -652)
const VIKHROLI = halt('Vikhroli', 'विक्रोळी', 348, -838)
const MULUND = halt('Mulund', 'मुलुंड', 729, -1110)
const THANE = halt('Thane', 'ठाणे', 729, -1300)
const BHAYANDAR = halt('Bhayandar', 'भाईंदर', -41, -1747)

/* ---------- the metro's way through town ---------- */

/** The metro's own station, over the water south of the terminus. */
export const HUB = { x: 345, z: 248 }
/** The line over the harbour, and where it joins the Eastern Express Highway. */
const [BAY, JOIN] = [690, -525]
interface Dot extends C.P {
  s: number
  a: number
}
/** Straights and bends, going west. A turn to the right on the map is `side` 1. */
type Go = (long: number) => void
type Bend = (r: number, side: number, wide?: number) => void
function lay(from: C.P, a: number, draw: (go: Go, bend: Bend, at: () => C.P) => void) {
  const out: Dot[] = []
  let at = { x: from.x, z: from.z, s: 0, a }
  out.push({ ...at })
  const go: Go = (long) => {
    const n = Math.ceil(long / 40)
    const from = at
    for (let i = 1; i <= n; i++) {
      at = { ...from, x: from.x + (Math.cos(from.a) * long * i) / n, z: from.z + (Math.sin(from.a) * long * i) / n, s: from.s + (long * i) / n }
      out.push({ ...at })
    }
  }
  const bend: Bend = (r, side, wide = HALF) => {
    const n = Math.ceil(wide * 9)
    for (let i = 0; i < n; i++) {
      const step = wide / n
      const chord = 2 * r * Math.sin(step / 2)
      const a = at.a + (side * step) / 2
      at = { x: at.x + Math.cos(a) * chord, z: at.z + Math.sin(a) * chord, s: at.s + r * step, a: at.a + side * step }
      out.push({ ...at })
    }
  }
  draw(go, bend, () => at)
  return out
}
const DOTS = lay(HUB, Math.PI, (go, bend, at) => {
  go(HUB.x - C.RAIL - 28)
  bend(28, 1)
  go(HUB.z - 28 - C.METRO.z1)
  bend(27, 1)
  go(L.HIGHWAY - C.RAIL - 54)
  bend(27, -1)
  go(C.METRO.z1 - 54 - (L.GHOD + 22))
  bend(22, 1)
  go(L.RING - L.HIGHWAY - 22 - 34)
  bend(34, 1)
  go(JOIN - (L.GHOD + 34))
  // off the highway and out over the water
  const veer = Math.acos(1 - (L.RING - BAY) / 180)
  bend(90, 1, veer)
  bend(90, -1, veer)
  go(HUB.z - 60 - at().z)
  bend(60, 1)
  go(BAY - 60 - HUB.x)
})
export const LONG = DOTS[DOTS.length - 1].s
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const from = (x: number, z: number) => DOTS.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)).s
const [CLIMB, UP, OFF] = [from(C.RAIL, C.METRO.z1), from(L.HIGHWAY, C.METRO.z1 - 54), from(L.RING, JOIN)]
/** Over the lorries on Atal Setu, which is high up already. */
const OVER = L.lift(BAY, L.EASTWAY) + 8.2
const SETU = DOTS.filter((d) => d.s > OFF && Math.abs(d.x - BAY) < 0.5).reduce((a, b) => (a.s < b.s ? a : b))
const setu = SETU.s + L.EASTWAY - SETU.z
/** How high the rails are at certain points, with an even climb between. */
const CLIMBS = [[0, LOW], [CLIMB, LOW], [UP, HIGH], [OFF, HIGH], [setu - 16, OVER], [setu + 16, OVER], [setu + 290, LOW], [LONG, LOW]]

/** The middle of the metro's deck after `s` metres. `y` is the top of the rails. */
export function deckAt(far: number): Pose {
  const s = ((far % LONG) + LONG) % LONG
  let [i, j] = [0, DOTS.length - 1]
  while (j - i > 1) {
    const m = (i + j) >> 1
    if (DOTS[m].s <= s) i = m
    else j = m
  }
  const [p, q] = [DOTS[i], DOTS[j]]
  const t = (s - p.s) / (q.s - p.s)
  const k = CLIMBS.findIndex((c) => c[0] > s)
  const [u, v] = [CLIMBS[k - 1], CLIMBS[k]]
  const up = (s - u[0]) / (v[0] - u[0])
  return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, a: p.a + turn(q.a - p.a) * t, y: u[1] + (v[1] - u[1]) * up * up * (3 - 2 * up), dark: false }
}
/** The length of line between two points on it, for building it and for drawing the map. */
export const stretch = (from: number, to: number, step = 6) => Array.from({ length: Math.ceil((to - from) / step) + 1 }, (_, i) => deckAt(Math.min(to, from + i * step)))
/** How far along a place on the line is. */
const reach = (x: number, z: number) => {
  let best = { d: 1e9, s: 0 }
  for (let s = 0; s <= LONG; s += 1) {
    const p = deckAt(s)
    const d = Math.hypot(p.x - x, p.z - z)
    if (d < best.d) best = { d, s }
  }
  return best.s
}
/** The pieces that join the old lines up into a ring: round the harbour, over Bandra East, along Ghodbunder Road and across the bay. */
export const LINKS: [number, number][] = [
  [0, reach(C.RAIL, 219.9)],
  [CLIMB, UP],
  [reach(L.HIGHWAY, L.GHOD + 22), reach(L.RING, L.GHOD + 34)],
  [OFF, LONG],
]

/* The harbour line: from CSMT over the water beside Atal Setu to Navi Mumbai airport, up through Seawoods, Vashi
   and Airoli, and over the bridge to Thane. */
export const PIER = { x: HUB.x, z: HUB.z + 16 }
const [HB_BAY, HB_SETU, HB_END] = [BAY + 16, L.EASTWAY + 26, 768]
const HARBOUR = lay({ x: PIER.x - 32, z: PIER.z }, 0, (go, bend, at) => {
  go(HB_BAY - 74 - at().x)
  bend(74, -1)
  go(at().z - (HB_SETU + 60))
  bend(60, 1)
  go(L.BELAPUR - 44 - at().x)
  bend(44, -1)
  go(at().z - (L.AIROLI.z + 44))
  bend(44, -1)
  go(at().x - HB_END)
})
export const HARBOUR_LONG = HARBOUR[HARBOUR.length - 1].s
export function harbourAt(far: number): Pose {
  const s = Math.min(HARBOUR_LONG, Math.max(0, far))
  let [i, j] = [0, HARBOUR.length - 1]
  while (j - i > 1) {
    const m = (i + j) >> 1
    if (HARBOUR[m].s <= s) i = m
    else j = m
  }
  const [p, q] = [HARBOUR[i], HARBOUR[j]]
  const t = (s - p.s) / (q.s - p.s)
  return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, a: p.a + turn(q.a - p.a) * t, y: LOW, dark: false }
}
const berth = (x: number, z: number) => {
  let best = { d: 1e9, s: 0 }
  for (let s = 0; s <= HARBOUR_LONG; s += 1) {
    const p = harbourAt(s)
    const d = Math.hypot(p.x - x, p.z - z)
    if (d < best.d) best = { d, s }
  }
  return best.s
}
export const HARBOUR_STOPS: { halt: Halt; s: number }[] = [
  [CSMT, PIER.x, PIER.z],
  [halt('Navi Mumbai Airport', 'नवी मुंबई विमानतळ', 1435, -388), L.BELAPUR, -384],
  [halt('Seawoods', 'सीवूड्स', 1431, -676), L.BELAPUR, -715],
  [halt('Vashi', 'वाशी', 1431, -921), L.BELAPUR, -960],
  [halt('Airoli', 'ऐरोली', 1391, -1291), 1340, L.AIROLI.z],
  [{ ...THANE, out: { x: 754, z: -1290.6 } }, 800, L.AIROLI.z],
].map(([h, x, z]) => ({ halt: h as Halt, s: berth(x as number, z as number) }))

export interface Foot extends C.P {
  /** Across the road, and how far each leg is from the middle. */
  a: number
  half: number
  wet: boolean
}
/** What holds it up: one leg over water, and one on each side of the road over a road. */
export const FEET: Foot[] = (() => {
  const out: Foot[] = []
  for (let s = 9; s < HARBOUR_LONG; s += 25) {
    const p = harbourAt(s)
    const over = p.x > 1232 || (p.z < -1200 && p.x < 960)
    const half = p.z < -1200 ? L.AIROLI.half + 1.9 : p.x > L.BELAPUR - 1 && p.z < -380 ? 9.9 : 0
    if (Math.abs(p.z - L.AIROLI.z) < 1 && (Math.abs(p.x - 846) < 11 || Math.abs(p.x - L.PALM) < 12)) continue
    if (p.x > L.BELAPUR - 1 && [-590, -840, -1080].some((z) => Math.abs(p.z - z) < 11)) continue
    // in nobody's way on the roundabout, or on the bend where the two roads meet
    if (Math.abs(Math.hypot(p.x - L.ROUND.x, p.z - L.ROUND.z) - L.ROUND.r) < 11) continue
    if (Math.abs(Math.sin(p.a * 2)) > 0.05 && p.z < -1200) continue
    out.push({ x: p.x, z: p.z, a: p.a, half, wet: !over })
  }
  return out
})()
/** The legs that stand on a footpath, so nothing gets parked in one. */
const LEGS = FEET.filter((f) => f.half && !f.wet).flatMap((f) => [-1, 1].map((s) => ({ x: f.x - Math.sin(f.a) * f.half * s, z: f.z + Math.cos(f.a) * f.half * s })))
export const footing = (x: number, z: number, room = 1.9) => x > 760 && LEGS.some((p) => Math.abs(p.x - x) < room && Math.abs(p.z - z) < room)

/** Is this spot under one of them, or close beside it? */
const SHADE = [...LINKS.flatMap(([a, b]) => stretch(a, b, 5)), ...Array.from({ length: Math.ceil(HARBOUR_LONG / 5) }, (_, i) => harbourAt(i * 5))]
export const beneath = (x: number, z: number, room: number) => SHADE.some((p) => Math.abs(p.x - x) < room && Math.abs(p.z - z) < room && Math.hypot(p.x - x, p.z - z) < room)

/* ---------- timetables ---------- */

interface Leg {
  t: number
  long: number
  /** The stop it is standing at, or the one it is leaving. */
  from: number
  to: number
  dir: 1 | -1
  top: number
}
export interface Now {
  s: number
  /** 1 on the way out from CSMT, -1 on the way back. Always 1 on the ring. */
  dir: 1 | -1
  /** The stop it is standing at, or -1. */
  at: number
  /** Where it calls next. */
  next: number
  /** Seconds until it moves off, or until it gets there. */
  left: number
  speed: number
}

export class Service {
  readonly s: number[]
  /** A whole trip, there and back. */
  readonly round: number
  private legs: Leg[] = []

  constructor(
    readonly name: string,
    readonly tone: string,
    readonly kind: 'local' | 'metro',
    readonly halts: Halt[],
    s: number[],
    readonly place: (s: number) => Pose,
    readonly coaches: number,
    /** How many trains share the line. */
    readonly trains: number,
    private top: number,
    private push: number,
    private wait: number,
    home: number,
    /** Once round and back where it started, for the metro. */
    readonly loop = 0,
    /** So that trains do not all leave together. */
    private late = 0,
  ) {
    this.s = s
    let t = 0
    const stand = (i: number, dir: 1 | -1, long: number) => {
      this.legs.push({ t, long, from: i, to: i, dir, top: 0 })
      t += long
    }
    const run = (i: number, dir: 1 | -1) => {
      const d = Math.abs((s[i + dir] ?? loop) - s[i])
      const v = Math.min(top, Math.sqrt(d * push))
      const long = d / v + v / push
      this.legs.push({ t, long, from: i, to: (i + dir) % s.length, dir, top: v })
      t += long
    }
    const last = s.length - 1
    stand(0, 1, home)
    for (let i = 0; i < last + (loop ? 1 : 0); i++) {
      run(i, 1)
      if (loop && i === last) continue
      stand(i + 1, i + 1 === last && !loop ? -1 : 1, i + 1 === last && !loop ? home : wait)
    }
    for (let i = last; i > 0 && !loop; i--) {
      run(i, -1)
      if (i > 1) stand(i - 1, -1, wait)
    }
    this.round = t
  }

  private phase(clock: number, train: number) {
    return (((clock + this.late + (train * this.round) / this.trains) % this.round) + this.round) % this.round
  }

  now(clock: number, train = 0): Now {
    const t = this.phase(clock, train)
    let i = this.legs.length - 1
    while (this.legs[i].t > t) i--
    const { t: from, long, from: a, to: b, dir, top } = this.legs[i]
    const gone = t - from
    if (a === b) return { s: this.s[a], dir, at: a, next: (a + dir) % this.s.length, left: long - gone, speed: 0 }
    const { push } = this
    const [up, d] = [top / push, Math.abs((this.loop && !b ? this.loop : this.s[b]) - this.s[a])]
    const out = gone < up ? (push * gone * gone) / 2 : gone > long - up ? d - (push * (long - gone) ** 2) / 2 : top * (gone - up / 2)
    return { s: this.s[a] + dir * out, dir, at: -1, next: b, left: long - gone, speed: Math.min(top, push * gone, push * (long - gone)) }
  }

  /** Seconds until this train has just pulled in at a stop, heading `dir` if that matters. */
  until(clock: number, train: number, stop: number, dir = 0) {
    const t = this.phase(clock, train)
    let best = 1e9
    for (const l of this.legs) {
      if (l.top || l.from !== stop || (dir && l.dir !== dir)) continue
      const wait = l.t + 0.4 - t
      // one that is standing there now will do, so long as there is time to get on
      if (wait < 0 && t < l.t + l.long - 6) return 0
      best = Math.min(best, wait < 0 ? wait + this.round : wait)
    }
    return best
  }

  /** How far it is by this line from one stop to another, or nothing if it does not go that way. */
  far(a: number, b: number) {
    const d = this.s[b] - this.s[a]
    return this.loop ? (d + this.loop) % this.loop : Math.abs(d)
  }
  /** Which way to go from one stop to another. */
  way(a: number, b: number) {
    return this.loop || b > a ? 1 : -1
  }

  /** The next train to call at a stop. */
  coming(clock: number, stop: number, dir: number) {
    let best = { train: 0, wait: 1e9 }
    for (let i = 0; i < this.trains; i++) {
      const wait = this.until(clock, i, stop, dir)
      if (wait < best.wait) best = { train: i, wait }
    }
    return best
  }
}

/* The locals, one to a track. The way to Thane and the way to Bhayandar go on underground from the hill at Vikhroli. */

/** A tunnel is as long as it needs to be: this much in the dark at each end, and nobody can tell what is between. */
const DARK = 150
/** The middle of a train standing at CSMT. */
export const HOME = 38
const MOUTH = L.PORTAL + 5.6
/** Bhayandar's trains come up from under the town here. */
export const BURROW = -1694
interface Up {
  x: number
  mouth: number
}
const T = C.STATION_YARD.TRACKS
const rails = (first: number, up: Up) => (s: number): Pose => {
  const z = HOME - s
  if (z > MOUTH - DARK) return { x: first, z, y: 0.14, a: -HALF, dark: z < MOUTH }
  const on = up.mouth + DARK - (MOUTH - DARK - z)
  return { x: up.x, z: on, y: 0.14, a: -HALF, dark: on > up.mouth }
}
const beyond = (z: number, mouth: number) => HOME - (MOUTH - DARK) + (mouth + DARK - z)
const suburbs = (name: string, tone: string, track: number, up: Up, halts: [Halt, number][], late = 0) =>
  new Service(
    name,
    tone,
    'local',
    [CSMT, KURLA, VIKHROLI, ...halts.map(([h]) => h)],
    [0, HOME + 652, HOME + 838, ...halts.map(([, z]) => beyond(z, up.mouth))],
    rails(T[track], up),
    8,
    1,
    25,
    1.15,
    12,
    26,
    0,
    late,
  )

const CALLS: [Halt, number][] = [
  [{ ...CSMT, out: { x: 345, z: 217 } }, 0],
  [halt('Colaba', 'कुलाबा', 145, 214), reach(C.RAIL, C.METRO.halts[0])],
  [halt('Hutatma Chowk', 'हुतात्मा चौक', 131, 46.8), reach(C.RAIL, C.METRO.halts[1])],
  [halt('Kalanagar', 'कलानगर', 114, -374), reach(C.RAIL, C.METRO.halts[2])],
  ...([['Gundavali', 'गुंदवली', -690], ['Jogeshwari East', 'जोगेश्वरी पूर्व', -880], ['Rashtriya Udyan', 'राष्ट्रीय उद्यान', -1130], ['Dahisar East', 'दहिसर पूर्व', -1410], ['Miragaon', 'मिरागाव', -1566], ['Kashigaon', 'काशीगाव', -1698]] as const).map(
    ([name, local, z]): [Halt, number] => [halt(name, local, L.HIGHWAY - 21, z - 24), reach(L.HIGHWAY, z)],
  ),
  ...([['Gaimukh', 'गायमुख', -1693], ['Manpada', 'मानपाडा', -1600], ['Kapurbawdi', 'कापूरबावडी', -1480], ['Teen Haath Naka', 'तीन हात नाका', -1240], ['Mulund Naka', 'मुलुंड नाका', -1000], ['Ghatkopar', 'घाटकोपर', -810]] as const).map(
    ([name, local, z]): [Halt, number] => [halt(name, local, L.RING + L.WIDE + 5, z + 24), reach(L.RING, z)],
  ),
]
/** Trains keep left: the ones going west by Colaba have one track to themselves, and the ones going east have the other. */
const rides = (way: 1 | -1) => (s: number): Pose => {
  const p = deckAt(way > 0 ? s : LONG - s)
  return { ...p, a: way > 0 ? p.a : p.a + Math.PI, x: p.x + Math.sin(p.a) * TRACK * way, z: p.z - Math.cos(p.a) * TRACK * way }
}
const ring = (name: string, tone: string, way: 1 | -1) => {
  const calls = way > 0 ? CALLS : [CALLS[0], ...CALLS.slice(1).reverse().map(([h, s]): [Halt, number] => [h, LONG - s])]
  return new Service(name, tone, 'metro', calls.map(([h]) => h), calls.map(([, s]) => s), rides(way), 4, 6, 25, 1.5, 10, 18, LONG, way > 0 ? 0 : 50)
}

export const THANE_X = [702, 706.5]
export const LOCALS = [
  suburbs('Thane local', '#c9402f', 0, { x: THANE_X[1], mouth: L.TUNNELS.s }, [[MULUND, -1110], [THANE, -1300]]),
  suburbs('Thane local', '#c9402f', 1, { x: THANE_X[0], mouth: L.TUNNELS.s }, [[MULUND, -1110], [THANE, -1300]], 205),
  suburbs('Bhayandar local', '#7a4a9e', 3, { x: -73.2, mouth: BURROW }, [[BHAYANDAR, -1747]], 120),
]
export const METROS = [ring('Metro, westbound', '#12897f', 1), ring('Metro, eastbound', '#c2562e', -1)]
/** One train to each track, there and back all day. The second one sets out from Thane. */
const ferry = (way: 1 | -1) => (s: number): Pose => {
  const p = harbourAt(way > 0 ? s : HARBOUR_LONG - s)
  return { ...p, a: way > 0 ? p.a : p.a + Math.PI, x: p.x + Math.sin(p.a) * TRACK * way, z: p.z - Math.cos(p.a) * TRACK * way }
}
const across = (way: 1 | -1) => {
  const calls = way > 0 ? HARBOUR_STOPS : [...HARBOUR_STOPS].reverse()
  return new Service('Harbour metro', '#c8920f', 'metro', calls.map((c) => c.halt), calls.map((c) => (way > 0 ? c.s : HARBOUR_LONG - c.s)), ferry(way), 4, 1, 27, 1.5, 10, 16, 0, way > 0 ? 0 : 60)
}
export const HARBOURS = [across(1), across(-1)]
export const SERVICES = [...LOCALS, ...METROS, ...HARBOURS]

/* ---------- getting from one to another ---------- */

/** What the station list shows: one entry to a line. */
export const LINES = [LOCALS[0], LOCALS[2], ...METROS, HARBOURS[0]]
export const STOPS = [...new Map(LINES.flatMap((l) => l.halts).map((h) => [h.id, h])).values()]

/** Which trains to take: one if there is a direct one, and never more than two. CSMT has a direct train to everywhere. */
export function route(from: string, to: string): { line: Service; from: number; to: number }[] | null {
  const find = (l: Service, id: string) => l.halts.findIndex((h) => h.id === id)
  let best: { long: number; legs: { line: Service; from: number; to: number }[] } | null = null
  const offer = (legs: { line: Service; from: number; to: number }[]) => {
    const long = legs.reduce((n, l) => n + l.line.far(l.from, l.to), (legs.length - 1) * 5000)
    if (!best || long < best.long) best = { long, legs }
  }
  if (from === to) return null
  for (const line of LINES) {
    const [a, b] = [find(line, from), find(line, to)]
    if (a < 0) continue
    if (b >= 0) offer([{ line, from: a, to: b }])
    for (const other of LINES) {
      const end = find(other, to)
      if (other === line || end < 0) continue
      line.halts.forEach((h, i) => {
        const j = find(other, h.id)
        if (i !== a && j >= 0 && j !== end) offer([{ line, from: a, to: i }, { line: other, from: j, to: end }])
      })
    }
  }
  return (best as { legs: { line: Service; from: number; to: number }[] } | null)?.legs ?? null
}

/** The station whose door is close to here, if there is one. */
export function atStation(x: number, z: number, room = 48) {
  let best: { id: string; d: number } | null = null
  for (const l of LINES)
    l.halts.forEach((h, i) => {
      const p = l.place(l.s[i])
      const d = Math.min(Math.hypot(p.x - x, p.z - z), Math.hypot(h.out.x - x, h.out.z - z))
      if (d < room && (!best || d < best.d)) best = { id: h.id, d }
    })
  return (best as { id: string } | null)?.id ?? null
}

/** One clock for all of it. Waiting for a train only moves this one on. */
export const TIME = { now: 0, was: 0 }
/** The coach the player is in. It is drawn from the inside, so the others leave it out. */
export const ABOARD: { line: Service | null; train: number; coach: number } = { line: null, train: 0, coach: 0 }
