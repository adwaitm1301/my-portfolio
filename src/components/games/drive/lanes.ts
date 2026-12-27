import * as C from './city'
import * as L from './land'
import { clamp } from '../shared/rand'

/** One line of travel, as points about a metre apart. Drivers wander to the left and right of it. */
export interface Lane {
  id: number
  x: Float32Array
  z: Float32Array
  /** The way it points at each spot. It never jumps by a full turn. */
  a: Float32Array
  long: number
  /** Metres from the line to the kerb on the left, to the middle of the road, and to the far kerb. */
  left: number
  mid: number
  far: number
  /** `road` between junctions, anything else is a way through one. */
  kind: 'road' | 'on' | 'left' | 'right' | 'round'
  /** The tightest bend, as a radius. */
  bend: number
  next: Lane[]
  from: number
  to: number
  /** How much quicker than an ordinary street, or slower. */
  fast: number
  /** Which one it is on its side of the road, counted from the middle, and how many there are. */
  rank: number
  of: number
  /** The road just stops at the end of it. */
  stub: boolean
}
export interface Spot {
  x: number
  z: number
  a: number
  /** How sharply the lane turns here, to the right if positive. */
  k: number
  lane: Lane
}

export const LANES: Lane[] = []
/** Where vehicles stop short of the middle of a junction. */
export const STOP = 11.3

const lane = (pts: C.P[], kind: Lane['kind'], half: number, mid: number, left: number, from: number, to: number): Lane => {
  // even spacing, then headings
  const run = [0]
  for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
  const long = run[run.length - 1]
  const n = Math.max(3, Math.round(long) + 1)
  const [x, z, a] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  let j = 0
  for (let i = 0; i < n; i++) {
    const d = (long * i) / (n - 1)
    while (j < run.length - 2 && run[j + 1] < d) j++
    const t = clamp((d - run[j]) / (run[j + 1] - run[j] || 1), 0, 1)
    x[i] = pts[j].x + (pts[j + 1].x - pts[j].x) * t
    z[i] = pts[j].z + (pts[j + 1].z - pts[j].z) * t
  }
  let bend = 999
  for (let i = 0; i < n; i++) {
    const [p, q] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)]
    const h = Math.atan2(z[q] - z[p], x[q] - x[p])
    a[i] = i ? a[i - 1] + Math.atan2(Math.sin(h - a[i - 1]), Math.cos(h - a[i - 1])) : h
    if (i > 1) bend = Math.min(bend, 1 / Math.max(0.001, Math.abs(a[i - 1] - a[i - 2])))
  }
  const l = { id: LANES.length, x, z, a, long, left, mid, far: mid + half, kind, bend, next: [], from, to, fast: 1, rank: 0, of: 1, stub: false }
  LANES.push(l)
  return l
}

/* The town as junctions and the roads between them. Column 0 is Marine Drive. */
const spot = (i: number, k: number): C.P => ({ x: i ? C.AVENUES[i - 1] : C.marine(C.STREETS[k]), z: C.STREETS[k] })
const name = (i: number, k: number) => i * 10 + k
const line = (f: (t: number) => C.P, metres: number) => Array.from({ length: Math.ceil(metres) + 1 }, (_, i) => f(i / Math.ceil(metres)))

const { beside } = L
const both = (p: C.P[], half: number, from: number, to: number) => {
  const mid = half === C.HALF_A ? 3.3 : 2.9
  lane(beside(p, mid), 'road', half, mid, half - mid, from, to)
  lane(beside([...p].reverse(), mid), 'road', half, mid, half - mid, to, from)
}

for (let k = 0; k < C.STREETS.length; k++) {
  const z = C.STREETS[k]
  if (k + 1 < C.STREETS.length) {
    const [a, b] = [z + STOP, C.STREETS[k + 1] - STOP]
    for (let i = 0; i <= C.AVENUES.length; i++) both(line((t) => ({ x: i ? C.AVENUES[i - 1] : C.marine(a + (b - a) * t), z: a + (b - a) * t }), b - a), C.HALF_A, name(i, k), name(i, k + 1))
  }
  for (let i = 0; i < C.AVENUES.length; i++) {
    const [a, b] = [spot(i, k).x + STOP + (i ? 0 : 1.2), spot(i + 1, k).x - STOP]
    both(line((t) => ({ x: a + (b - a) * t, z }), b - a), C.HALF_S, name(i, k), name(i + 1, k))
  }
}
// over the water and back
{
  const p = C.LINK.filter((q) => q.x < C.marine(q.z) - STOP - 1.6)
  both(p, C.LINK_HALF, name(0, C.STREETS.indexOf(-70)), name(0, 0))
}

/* ---------- everything north of the creek ---------- */

/** How many of the roads belong to the old town. */
export const TOWN = LANES.length
interface Way {
  name: string
  p: C.P[]
  half: number
  /** How far from the middle each line of traffic keeps. */
  lines: number[]
  /** Nobody crosses the middle. */
  split: number
  fast: number
}
const round = (p: C.P[]) => {
  // corners cut twice over make a bend
  for (let k = 0; k < 2 && p.length > 2; k++) p = [p[0], ...p.slice(1).flatMap((b, i) => [0.25, 0.75].map((t) => ({ x: p[i].x + (b.x - p[i].x) * t, z: p[i].z + (b.z - p[i].z) * t }))), p[p.length - 1]]
  return p
}
const way = (name: string, p: C.P[], half: number, fast = 1, lines = [half * 0.475], split = 0): Way => ({ name, p: round(p), half, lines, split, fast })
const WAYS: Way[] = [
  way('highway', [{ x: L.HIGHWAY, z: -235 }, { x: L.HIGHWAY, z: L.GHOD }], 17, 1.5, [4, 9.1, 14], 1.1),
  { name: 'ring', p: L.RINGLINE, half: L.WIDE, lines: [3.9, 9], split: 1.1, fast: 1.4 },
  way('bridge', [{ x: L.HIGHWAY, z: L.EASTWAY }, { x: 1280, z: L.EASTWAY }], 10, 1.6, [2.9, 7], 0.3),
  way('link', [{ x: 480, z: L.LINK }, { x: L.RING, z: L.LINK }], L.WIDE, 1.4, [3.9, 9], 1.1),
  way('SV Road', [{ x: 95, z: -235 }, { x: 95, z: -436 }], 7),
  way('LBS Road', [{ x: 480, z: -340 }, { x: 480, z: -916 }], 6.5),
  ...L.ROADS.filter((r) => !r.ring && !['Western Express Highway', 'Eastway', 'SV Road', 'LBS Road', 'Mulund Link Road'].includes(r.name)).map((r) => way(r.name, r.p, r.half)),
  way('gate', [{ x: L.HIGHWAY, z: -1180 }, { x: 240, z: -1180 }, L.FOREST_ROAD[0]], 5, 0.8),
  way('forest up', L.FOREST_ROAD.slice(0, 37), 5, 0.75),
  way('forest down', [...L.FOREST_ROAD.slice(36), L.FOREST_ROAD[0]], 5, 0.75),
  way('back', [{ x: 480, z: -916 }, ...L.BACK_ROAD], 5, 0.8),
]
{
  const runs = WAYS.map(({ p }) => p.reduce<number[]>((r, q, i) => (i ? [...r, r[i - 1] + Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z)] : [0]), []))
  /** The part of a road between two distances along it. */
  const part = (w: number, from: number, to: number) => {
    const [p, run] = [WAYS[w].p, runs[w]]
    const at = (d: number) => {
      let i = 0
      while (i < run.length - 2 && run[i + 1] < d) i++
      const t = (d - run[i]) / (run[i + 1] - run[i] || 1)
      return { x: p[i].x + (p[i + 1].x - p[i].x) * t, z: p[i].z + (p[i + 1].z - p[i].z) * t }
    }
    return [at(from), ...p.filter((_, i) => run[i] > from + 0.2 && run[i] < to - 0.2), at(to)]
  }

  /* every place where two roads meet, and how far along each one that is */
  const stops: { s: number; half: number; j: number }[][] = WAYS.map(() => [])
  const parent: number[] = []
  const root = (j: number): number => (parent[j] === j ? j : (parent[j] = root(parent[j])))
  const fresh = () => parent.push(parent.length) - 1
  for (const [w, i] of [[0, 3], [2, 1]]) {
    parent[name(i, 0)] = name(i, 0)
    stops[w].push({ s: 0, half: STOP - 4.5, j: name(i, 0) })
  }
  for (let k = 0; k < 1000; k++) parent[k] ??= k
  for (let a = 0; a < WAYS.length; a++)
    for (let b = a + 1; b < WAYS.length; b++) {
      const [A, B] = [WAYS[a], WAYS[b]]
      // one goes over the other
      if (A.name === 'bridge' && B.name === 'LBS Road') continue
      let last = { x: 1e9, z: 1e9 }
      for (let i = 0; i + 1 < A.p.length; i++)
        for (let k = 0; k + 1 < B.p.length; k++) {
          const [p, q, r, s] = [A.p[i], A.p[i + 1], B.p[k], B.p[k + 1]]
          const [ax, az, bx, bz] = [q.x - p.x, q.z - p.z, s.x - r.x, s.z - r.z]
          const [la, lb, det] = [Math.hypot(ax, az), Math.hypot(bx, bz), ax * bz - az * bx]
          if (Math.abs(det) < 0.05 * la * lb) continue
          const t = (((r.x - p.x) * bz - (r.z - p.z) * bx) / det) * la
          const u = (((r.x - p.x) * az - (r.z - p.z) * ax) / det) * lb
          // a road that only just stops short still meets the other one
          const slack = (n: number, last: number, d: number, l: number) => d > (n === 0 ? -4 : -0.01) && d < l + (n === last ? 4 : 0.01)
          if (!slack(i, A.p.length - 2, t, la) || !slack(k, B.p.length - 2, u, lb)) continue
          const at = { x: p.x + (ax * t) / la, z: p.z + (az * t) / la }
          if (Math.hypot(at.x - last.x, at.z - last.z) < 5) continue
          last = at
          const j = fresh()
          stops[a].push({ s: runs[a][i] + t, half: B.half, j })
          stops[b].push({ s: runs[b][k] + u, half: A.half, j })
        }
    }
  // too close together to be two junctions
  const GAP = 4.5
  stops.forEach((l) => {
    l.sort((p, q) => p.s - q.s)
    for (let i = 0; i + 1 < l.length; i++) if (l[i + 1].s - l[i + 1].half - (l[i].s + l[i].half) < GAP * 2 + 14) parent[Math.max(root(l[i].j), root(l[i + 1].j))] = Math.min(root(l[i].j), root(l[i + 1].j))
  })
  stops.forEach((l, w) => {
    const { half, lines, split, fast } = WAYS[w]
    const end = runs[w][runs[w].length - 1]
    const road = (from: number, to: number, a: number, b: number, dead: number) => {
      if (to - from < 5) return
      const p = part(w, from, to)
      for (const [way, u, v, stub] of [[p, a, b, dead > 0], [[...p].reverse(), b, a, dead < 0]] as const)
        lines.forEach((o, rank) => {
          const l = lane(beside(way, o), 'road', half, o, half - o, u, v)
          if (split) l.mid = l.far = o - split
          Object.assign(l, { fast, rank, of: lines.length, stub })
        })
    }
    if (!l.length) return
    if (l[0].s > 24) road(5, l[0].s - l[0].half - GAP, fresh(), root(l[0].j), -1)
    for (let i = 0; i + 1 < l.length; i++) if (root(l[i].j) !== root(l[i + 1].j)) road(l[i].s + l[i].half + GAP, l[i + 1].s - l[i + 1].half - GAP, root(l[i].j), root(l[i + 1].j), 0)
    const z = l[l.length - 1]
    // the bridge goes round in a circle on the far side
    if (end - z.s > 24) road(z.s + z.half + GAP, end - (WAYS[w].name === 'bridge' ? 0 : 5), root(z.j), fresh(), 1)
  })
}

/* Every way through every junction. */
const roads = [...LANES]
/** On the far side of the bay the bridge runs into a roundabout, and comes out of it again. */
const circle = roads.filter((l) => l.stub && Math.hypot(l.x[l.x.length - 1] - 1280, l.z[l.z.length - 1] - L.EASTWAY) < 10)
/** Which lanes turn into which: the outside one to the left, the inside one to the right, and straight on in line. */
const suits = (p: Lane, q: Lane, kind: Lane['kind']) =>
  (p.of < 2 && q.of < 2) || (kind === 'on' ? p.of !== q.of || p.rank === q.rank : kind === 'left' ? p.rank === p.of - 1 && q.rank === q.of - 1 : !p.rank && !q.rank)
/** How far round it is from the end of one lane to the start of another, to the right if positive. */
const veer = (p: Lane, q: Lane) => {
  const t = q.a[0] - p.a[p.a.length - 1]
  return Math.atan2(Math.sin(t), Math.cos(t))
}
/** The way through a junction from one lane into another. */
function through(p: Lane, q: Lane, kind: Lane['kind']) {
  const i = p.x.length - 1
  const [a, b, back] = [p.a[i], q.a[0], kind === 'round']
  const [x0, z0, x3, z3] = [p.x[i], p.z[i], q.x[0], q.z[0]]
  const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]
  const gap = Math.hypot(x3 - x0, z3 - z0)
  let [h0, h3] = [gap / 3, gap / 3]
  if (back) h0 = h3 = gap * 0.67
  else if (Math.abs(veer(p, q)) > 0.35) {
    // handles that make a cubic follow a circle, measured to where the two roads would meet
    const det = sb * ca - cb * sa
    h0 = 0.56 * Math.abs(((x3 - x0) * sb - (z3 - z0) * cb) / det)
    h3 = 0.56 * Math.abs(((x3 - x0) * sa - (z3 - z0) * ca) / det)
  }
  const pts = line((s) => {
    const [m0, m1, m2, m3] = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s * s * (1 - s), s ** 3]
    return { x: m0 * x0 + m1 * (x0 + ca * h0) + m2 * (x3 - cb * h3) + m3 * x3, z: m0 * z0 + m1 * (z0 + sa * h0) + m2 * (z3 - sb * h3) + m3 * z3 }
  }, gap * 1.2)
  const l = back ? lane(pts, kind, 0.7, 1.9, 2.4, p.to, p.to) : lane(pts, kind, C.HALF_S, Math.min(p.mid, q.mid), kind === 'left' ? 2.6 : Math.min(p.left, q.left), p.to, p.to)
  // meet both roads dead straight, so nobody twitches at the join
  const e = l.a.length - 1
  l.a[0] += Math.atan2(Math.sin(a - l.a[0]), Math.cos(a - l.a[0]))
  l.a[e] += Math.atan2(Math.sin(b - l.a[e]), Math.cos(b - l.a[e]))
  p.next.push(l)
  l.next.push(q)
}
for (const p of roads)
  for (const q of roads) {
    if (p.to !== q.from || circle.includes(p)) continue
    const t = veer(p, q)
    const back = p.from === q.to && Math.abs(t) > 2.6
    const kind = back ? 'round' : Math.abs(t) < 0.6 ? 'on' : t < 0 ? 'left' : 'right'
    // straight back the way it came, but down another road: nobody does that
    if (suits(p, q, kind) && (back || Math.abs(t) < 2.4)) through(p, q, kind)
  }
// a middle lane that comes to the end of its road turns off beside the others
for (const p of roads) {
  if (p.next.length || circle.includes(p)) continue
  const q = roads.filter((l) => l.from === p.to && l.to !== p.from && Math.abs(veer(p, l)) < 2.4).sort((a, b) => Math.abs(a.rank - p.rank) - Math.abs(b.rank - p.rank) || veer(p, b) - veer(p, a))[0]
  if (q) through(p, q, veer(p, q) < 0 ? 'left' : 'right')
}
for (const p of circle) {
  const q = roads.find((l) => l.from === p.to && l.rank === p.rank)!
  const { x, z, r } = L.ROUND
  const o = r + (p.rank ? 3.4 : -2.8)
  const [on, off] = [Math.PI + 0.74, Math.PI * 3 - 0.74]
  const at = (a: number) => ({ x: x + Math.cos(a) * o, z: z + Math.sin(a) * o })
  const curve = (a: C.P, ah: number, b: C.P, bh: number) => {
    const h = Math.hypot(b.x - a.x, b.z - a.z) * 0.42
    return line((s) => {
      const [m0, m1, m2, m3] = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s * s * (1 - s), s ** 3]
      return { x: m0 * a.x + m1 * (a.x + Math.cos(ah) * h) + m2 * (b.x - Math.cos(bh) * h) + m3 * b.x, z: m0 * a.z + m1 * (a.z + Math.sin(ah) * h) + m2 * (b.z - Math.sin(bh) * h) + m3 * b.z }
    }, 60)
  }
  const e = p.x.length - 1
  const l = lane([
    ...curve({ x: p.x[e], z: p.z[e] }, 0, at(on), on + Math.PI / 2),
    ...line((t) => at(on + (off - on) * t), 260).slice(1),
    ...curve(at(off), off + Math.PI / 2, { x: q.x[0], z: q.z[0] }, Math.PI * 3).slice(1),
  ], 'on', 3, 2.2, 2.4, p.to, p.to)
  p.next.push(l)
  l.next.push(q)
}
// nobody is left with nowhere to go
for (const p of roads) {
  if (p.next.length) continue
  const i = p.x.length - 1
  const out = roads.filter((q) => q.from === p.to).sort((a, b) => Math.abs(a.rank - p.rank) - Math.abs(b.rank - p.rank) || a.id - b.id)
  const q = out.find((r) => r.to === p.from) ?? out[0]
  const [ca, sa, cb, sb] = [Math.cos(p.a[i]), Math.sin(p.a[i]), Math.cos(q.a[0]), Math.sin(q.a[0])]
  const [x0, z0, x3, z3] = [p.x[i], p.z[i], q.x[0], q.z[0]]
  const h = Math.hypot(x3 - x0, z3 - z0) * 0.67
  const l = lane(line((s) => {
    const [m0, m1, m2, m3] = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s * s * (1 - s), s ** 3]
    return { x: m0 * x0 + m1 * (x0 + ca * h) + m2 * (x3 - cb * h) + m3 * x3, z: m0 * z0 + m1 * (z0 + sa * h) + m2 * (z3 - sb * h) + m3 * z3 }
  }, h * 3), 'right', 1, 2, 2, p.to, p.to)
  p.next.push(l)
  l.next.push(q)
}

/** Whether a building stands between two places. */
function hidden(x1: number, z1: number, x2: number, z2: number) {
  const d = Math.hypot(x2 - x1, z2 - z1)
  for (let t = 3; t < d - 10; t += 3) {
    const [x, z] = [x1 + ((x2 - x1) * t) / d, z1 + ((z2 - z1) * t) / d]
    for (const b of z < C.NORTH ? L.SOLID.at(x, z) : C.HOUSES) if (b.h > 5 && Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) return true
  }
  return false
}

/** Where to pull up for a good look at a place: on the road, a little short of it and driving towards it. */
export function facing(p: C.P, reach: number) {
  const spots: { score: number; x: number; z: number; a: number }[] = []
  for (const l of LANES) {
    const mid = l.x.length >> 1
    // the roundabout has no road that is not also a junction
    if (l.kind === 'road' || Math.hypot(l.x[mid] - L.ROUND.x, l.z[mid] - L.ROUND.z) < L.ROUND.r + 6)
      for (let i = 3; i < l.x.length - 3; i += 2) {
        const [dx, dz] = [p.x - l.x[i], p.z - l.z[i]]
        const d = Math.hypot(dx, dz)
        if (d > reach) continue
        spots.push({ score: (dx * Math.cos(l.a[i]) + dz * Math.sin(l.a[i])) / (d || 1) - Math.abs(d - 45) / 160, x: l.x[i], z: l.z[i], a: l.a[i] })
      }
  }
  spots.sort((a, b) => b.score - a.score)
  return spots.find((s) => !hidden(s.x, s.z, p.x, p.z)) ?? spots[0]
}

/** The place `s` metres along a chain of lanes and `u` metres to the left. */
export function find(way: Lane[], s: number, u: number, out: Spot) {
  let i = 0
  while (s > way[i].long && i + 1 < way.length) s -= way[i++].long
  const l = way[i]
  const n = l.x.length - 1
  const f = clamp((s / l.long) * n, 0, n)
  const j = Math.min(n - 1, f | 0)
  const t = f - j
  const a = l.a[j] + (l.a[j + 1] - l.a[j]) * t
  out.x = l.x[j] + (l.x[j + 1] - l.x[j]) * t + u * Math.sin(a)
  out.z = l.z[j] + (l.z[j + 1] - l.z[j]) * t - u * Math.cos(a)
  out.a = a
  out.k = ((l.a[j + 1] - l.a[j]) * n) / l.long
  out.lane = l
  return out
}
