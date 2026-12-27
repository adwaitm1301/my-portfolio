import * as C from './city'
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
  const l = { id: LANES.length, x, z, a, long, left, mid, far: mid + half, kind, bend, next: [], from, to }
  LANES.push(l)
  return l
}

/* The town as junctions and the roads between them. Column 0 is Marine Drive. */
const spot = (i: number, k: number): C.P => ({ x: i ? C.AVENUES[i - 1] : C.marine(C.STREETS[k]), z: C.STREETS[k] })
const name = (i: number, k: number) => i * 10 + k
const line = (f: (t: number) => C.P, metres: number) => Array.from({ length: Math.ceil(metres) + 1 }, (_, i) => f(i / Math.ceil(metres)))

/** The same line, `d` metres to its left. */
const beside = (p: C.P[], d: number) =>
  p.map((q, i) => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1
    return { x: q.x + ((b.z - a.z) / l) * d, z: q.z - ((b.x - a.x) / l) * d }
  })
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

/* Every way through every junction. */
const roads = [...LANES]
for (const p of roads)
  for (const q of roads) {
    if (p.to !== q.from) continue
    const [i, j] = [p.x.length - 1, 0]
    const [a, b] = [p.a[i], q.a[j]]
    const t = Math.atan2(Math.sin(b - a), Math.cos(b - a))
    const back = p.from === q.to && Math.abs(t) > 2.6
    const [x0, z0, x3, z3] = [p.x[i], p.z[i], q.x[j], q.z[j]]
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]
    const gap = Math.hypot(x3 - x0, z3 - z0)
    let [h0, h3] = [gap / 3, gap / 3]
    if (back) h0 = h3 = gap * 0.67
    else if (Math.abs(t) > 0.35) {
      // handles that make a cubic follow a circle, measured to where the two roads would meet
      const det = sb * ca - cb * sa
      h0 = 0.56 * Math.abs(((x3 - x0) * sb - (z3 - z0) * cb) / det)
      h3 = 0.56 * Math.abs(((x3 - x0) * sa - (z3 - z0) * ca) / det)
    }
    const pts = line((s) => {
      const [m0, m1, m2, m3] = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s * s * (1 - s), s ** 3]
      return { x: m0 * x0 + m1 * (x0 + ca * h0) + m2 * (x3 - cb * h3) + m3 * x3, z: m0 * z0 + m1 * (z0 + sa * h0) + m2 * (z3 - sb * h3) + m3 * z3 }
    }, gap * 1.2)
    const kind = back ? 'round' : Math.abs(t) < 0.6 ? 'on' : t < 0 ? 'left' : 'right'
    const l = back ? lane(pts, kind, 0.7, 1.9, 2.4, p.to, p.to) : lane(pts, kind, C.HALF_S, Math.min(p.mid, q.mid), kind === 'left' ? 2.6 : Math.min(p.left, q.left), p.to, p.to)
    // meet both roads dead straight, so nobody twitches at the join
    const e = l.a.length - 1
    l.a[0] += Math.atan2(Math.sin(a - l.a[0]), Math.cos(a - l.a[0]))
    l.a[e] += Math.atan2(Math.sin(b - l.a[e]), Math.cos(b - l.a[e]))
    p.next.push(l)
    l.next.push(q)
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
