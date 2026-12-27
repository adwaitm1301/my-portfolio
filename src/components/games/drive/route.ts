import * as THREE from 'three'
import type { P } from './city'
import * as L from './land'
import { LANES, type Lane } from './lanes'

/* The way to the next stop: along the streets, on the correct side of the road, painted on the ground as it goes. */

export interface Leg extends P {
  a: number
  /** Metres from where the way starts. */
  s: number
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const [EVERY, MOST, START] = [6.5, 40, 7]

/** Lanes side by side on one road. Anybody can move across from one to the other. */
const beside: Lane[][] = LANES.map(() => [])
for (const p of LANES)
  if (p.kind === 'road' && p.of > 1) {
    const m = p.x.length >> 1
    for (const q of LANES)
      if (q !== p && q.kind === 'road' && q.of === p.of && Math.abs(q.long - p.long) < 14 && Math.hypot(q.x[q.x.length >> 1] - p.x[m], q.z[q.z.length >> 1] - p.z[m]) < 14 && Math.abs(wrap(q.a[0] - p.a[0])) < 0.5) beside[p.id].push(q)
  }

interface On {
  lane: Lane
  i: number
  cost: number
}
/** The closest spot on every lane that comes near enough. */
function around(p: P, reach: number, a?: number): On[] {
  let near = 1e9
  const out: (On & { d: number })[] = []
  for (const lane of LANES) {
    const n = lane.x.length
    if (Math.hypot(lane.x[0] - p.x, lane.z[0] - p.z) > lane.long + 90) continue
    let [best, i] = [1e9, 0]
    for (let k = 0; k < n; k++) {
      const d = (lane.x[k] - p.x) ** 2 + (lane.z[k] - p.z) ** 2
      if (d < best) [best, i] = [d, k]
    }
    const d = Math.sqrt(best)
    near = Math.min(near, d)
    const off = a === undefined ? 0 : Math.abs(wrap(lane.a[i] - a))
    // turning round is allowed, but only when it saves a good deal
    if (d < 90) out.push({ lane, i, d, cost: d * 2 + (off > 1.9 ? 45 : off * 9) })
  }
  return out.filter((o) => o.d < near + reach)
}

/** The shortest way there, or nothing if no road goes near it. */
export function way(from: P, a: number, to: P): Leg[] | null {
  const ends = new Map(around(to, 11).map((e) => [e.lane, e]))
  const [cost, back] = [new Map<Lane, number>(), new Map<Lane, Lane | null>()]
  const begin = new Map<Lane, number>()
  let best: { cost: number; end: On; direct: boolean } | null = null
  const open: Lane[] = []
  const at = (e: On) => (e.i / (e.lane.x.length - 1)) * e.lane.long
  for (const s of around(from, 24, a)) {
    const end = ends.get(s.lane)
    if (end && end.i >= s.i) {
      const c = s.cost + at(end) - at(s) + end.cost
      if (!best || c < best.cost) (best = { cost: c, end, direct: true }), begin.set(s.lane, s.i)
    }
    cost.set(s.lane, s.cost + s.lane.long - at(s))
    back.set(s.lane, null)
    begin.set(s.lane, s.i)
    open.push(s.lane)
  }
  const done = new Set<Lane>()
  while (open.length) {
    let k = 0
    for (let i = 1; i < open.length; i++) if (cost.get(open[i])! < cost.get(open[k])!) k = i
    const l = open.splice(k, 1)[0]
    if (done.has(l)) continue
    done.add(l)
    const c = cost.get(l)!
    if (best && c > best.cost) break
    for (const [from, more] of [[l, 0], ...beside[l.id].map((q) => [q, 7] as const)] as [Lane, number][])
      for (const q of from.next) {
        const end = ends.get(q)
        if (end && (!best || c + more + at(end) + end.cost < best.cost)) {
          best = { cost: c + more + at(end) + end.cost, end: { ...end, cost: l.id }, direct: false }
        }
        const d = c + more + q.long
        if (done.has(q) || d >= (cost.get(q) ?? 1e9)) continue
        cost.set(q, d)
        back.set(q, l)
        begin.delete(q)
        open.push(q)
      }
  }
  if (!best) return null
  const chain: [Lane, number, number][] = [[best.end.lane, best.direct ? begin.get(best.end.lane)! : 0, best.end.i]]
  for (let l: Lane | null = best.direct ? null : LANES[best.end.cost]; l; l = back.get(l) ?? null) chain.unshift([l, back.get(l) ? 0 : (begin.get(l) ?? 0), l.x.length - 1])
  const raw: P[] = []
  for (const [l, i, j] of chain) for (let k = i; k <= j; k += 2) raw.push({ x: l.x[k], z: l.z[k] })
  const last = raw[raw.length - 1]
  const gap = Math.hypot(to.x - last.x, to.z - last.z)
  if (gap > 3 && gap < 34) raw.push(to)
  // ease the steps from one lane to another
  const soft = raw.map((p, i) => {
    const r = Math.min(3, i, raw.length - 1 - i)
    let [x, z] = [0, 0]
    for (let k = i - r; k <= i + r; k++) (x += raw[k].x), (z += raw[k].z)
    return { x: x / (2 * r + 1), z: z / (2 * r + 1) }
  })
  const out: Leg[] = []
  for (const p of soft) {
    const q = out[out.length - 1]
    const d = q ? Math.hypot(p.x - q.x, p.z - q.z) : 0
    if (q && d < 0.5) continue
    const a = q ? Math.atan2(p.z - q.z, p.x - q.x) : 0
    if (q && out.length === 1) q.a = a
    out.push({ ...p, a, s: q ? q.s + d : 0 })
  }
  return out.length > 1 ? out : null
}

/** On the road, `back` metres short of a place, and driving towards it. */
export function approach(p: P, back: number) {
  const [e] = around(p, 6).filter((o) => o.lane.kind === 'road').sort((a, b) => a.cost - b.cost)
  if (!e) return null
  const i = Math.max(2, e.i - back)
  return { x: e.lane.x[i], z: e.lane.z[i], a: e.lane.a[i] }
}

export class Guide {
  way: Leg[] | null = null
  /** Metres still to go, what to do next, and which way to point. */
  long = 0
  turn = ''
  ahead: P | null = null
  private to: P | null = null
  private wait = 0
  private s = 0
  private i = 0
  private marks: THREE.InstancedMesh
  private m = new THREE.Matrix4()
  private e = new THREE.Euler(0, 0, 0, 'YZX')
  private q = new THREE.Quaternion()

  constructor(scene: THREE.Scene) {
    const [w, l, t] = [1.5, 1.9, 1.9]
    const g = new THREE.BufferGeometry()
    // an arrowhead without a shaft
    g.setAttribute('position', new THREE.Float32BufferAttribute([l, 0, 0, l - t, 0, 0, -l, 0, w, l, 0, 0, -l, 0, w, 0, 0, w, l, 0, 0, -l, 0, -w, l - t, 0, 0, l, 0, 0, 0, 0, -w, -l, 0, -w], 3))
    this.marks = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffc21f', transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), MOST)
    this.marks.frustumCulled = false
    this.marks.renderOrder = 3
    this.marks.count = 0
    scene.add(this.marks)
  }

  /** Sixty times a second, though it only thinks now and then. */
  step(dt: number, me: P & { a: number }, to: P | null) {
    this.wait -= dt
    if (!to) {
      this.way = this.to = this.ahead = null
      this.turn = ''
      this.wait = 0
      return
    }
    const moved = !this.to || Math.hypot(to.x - this.to.x, to.z - this.to.z) > 22
    if (this.way && !moved) {
      const w = this.way
      let best = 1e9
      for (let k = Math.max(0, this.i - 4); k < Math.min(w.length, this.i + 26); k++) {
        const d = Math.hypot(w[k].x - me.x, w[k].z - me.z)
        if (d < best) [best, this.i] = [d, k]
      }
      this.s = w[this.i].s
      if (best > 17 && this.wait < 0) this.plan(me, to)
    } else if (moved || this.wait < 0) this.plan(me, to)
    this.read(me)
  }

  private plan(me: P & { a: number }, to: P) {
    this.to = { x: to.x, z: to.z }
    this.way = way(me, me.a, to)
    this.i = this.s = 0
    this.wait = 1.2
  }

  private read(me: P & { a: number }) {
    const w = this.way
    this.turn = ''
    this.ahead = null
    if (!w) return
    this.long = Math.round(w[w.length - 1].s - this.s)
    let k = this.i
    while (k < w.length - 1 && w[k].s < this.s + 16) k++
    this.ahead = w[k]
    if (this.long < 30) return
    if (Math.abs(wrap(w[Math.min(w.length - 1, this.i + 3)].a - me.a)) > 2.2) {
      this.turn = 'Turn around'
      return
    }
    for (let i = this.i + 1, j = i; i < w.length - 9; i++) {
      while (j < w.length - 8 && w[j].s < w[i].s + 22) j++
      const by = wrap(w[j].a - w[i].a)
      if (Math.abs(by) < 0.9) continue
      const far = Math.round((w[i].s + 10 - this.s) / 10) * 10
      if (far > 900) return
      const what = Math.abs(by) > 2.5 ? 'Turn around' : by > 0 ? 'Turn right' : 'Turn left'
      this.turn = far > 15 ? `${what} in ${far} m` : `${what} now`
      return
    }
    this.turn = 'Straight on'
  }

  draw(clock: number, shown: boolean) {
    const w = this.way
    let n = 0
    if (w && shown) {
      const end = w[w.length - 1].s
      let k = this.i
      const slide = (clock * 5) % EVERY
      const from = Math.ceil((this.s + START - slide) / EVERY) * EVERY + slide
      for (let s = from; s < end - 2 && n < MOST; s += EVERY) {
        while (k < w.length - 2 && w[k + 1].s < s) k++
        const [p, q] = [w[k], w[k + 1]]
        const t = Math.min(1, (s - p.s) / (q.s - p.s || 1))
        const [x, z] = [p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t]
        const y = L.lift(x, z)
        const rise = L.lift(x + Math.cos(q.a) * 1.5, z + Math.sin(q.a) * 1.5) - y
        const big = Math.min(1, (s - this.s - START + EVERY) / EVERY, (MOST * EVERY - (s - this.s)) / 60)
        this.q.setFromEuler(this.e.set(0, -q.a, Math.atan(rise / 1.5)))
        this.marks.setMatrixAt(n++, this.m.compose(new THREE.Vector3(x, y + 0.19, z), this.q, new THREE.Vector3().setScalar(Math.max(0.05, big))))
      }
      this.marks.instanceMatrix.needsUpdate = true
    }
    this.marks.count = n
  }
}
