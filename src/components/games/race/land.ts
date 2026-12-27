import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import type { Surface } from '../shared/look'
import { clamp } from '../shared/rand'
import { STEP, type Track } from './track'

export const ease = (from: number, to: number, v: number) => {
  const u = clamp((v - from) / (to - from), 0, 1)
  return u * u * (3 - 2 * u)
}

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}
/** Soft random hills between 0 and 1. */
export function noise(x: number, z: number) {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [u, v] = [ease(0, 1, x - i), ease(0, 1, z - j)]
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}

/** Shapes with their feet on hilly ground: everything is raised by `lift`. */
export class Raised extends Blocks {
  lift = 0

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, yaw = 0) {
    return super.box(x, y + this.lift, z, w, h, d, color, yaw)
  }
  quad(p: number[][], color: string, uv?: number[][]) {
    return super.quad(this.lift ? p.map(([x, y, z]) => [x, y + this.lift, z]) : p, color, uv)
  }
  floor(p: { x: number; z: number }[], y: number, color: string) {
    return super.floor(p, y + this.lift, color)
  }
  add(g: THREE.BufferGeometry, color: string, m?: THREE.Matrix4, bend?: (v: THREE.Vector3) => void) {
    if (!this.lift) return super.add(g, color, m, bend)
    const up = m ? m.clone() : new THREE.Matrix4()
    up.elements[13] += this.lift
    return super.add(g, color, up, bend)
  }
  /** Four corners of a ceiling. A flat `quad` always faces up, this always faces down. */
  under(p: number[][], color: string) {
    const [a, q, c] = p
    const up = (q[2] - a[2]) * (c[0] - a[0]) > (q[0] - a[0]) * (c[2] - a[2])
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(([x, , z]) => [x, z]), 2))
    g.setIndex(up ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])
    g.computeVertexNormals()
    return this.add(g, color)
  }
}

const CELL = 12
/** The pits reach this far from the middle of the road. */
export const YARD = 37
/** The land under and around a circuit: level with the road between the barriers, rolling away behind them. */
export class Terrain {
  readonly half: number
  /** Height far from everything. */
  readonly mean: number
  /** Water level, a little below the lowest road beside it. */
  readonly sea: number
  /** How far from the middle of the road the ground stays level with it: the barriers, or the back of the pits. */
  readonly rim: [Float32Array, Float32Array]
  /** A lake inside the lap: where, how wide, and how high the water stands. */
  readonly pond: { x: number; z: number; r: number; y: number } | null = null
  private cols: number
  private h: Float32Array

  /** `bank` is how much earth is piled up round the corners, `bowl` how far the country rises outside the lap. */
  constructor(readonly t: Track, hills: number, private coast: (x: number, z: number) => boolean, bank = 0, bowl = 0, pond?: [number, number, number]) {
    const { n, xs, ys, zs } = t
    this.mean = ys.reduce((a, b) => a + b, 0) / n
    const shore = t.land.sea
    this.sea = shore ? Math.min(...ys.subarray(Math.floor(shore[0] * n), Math.ceil(shore[1] * n))) - 1.7 : -99
    this.rim = [t.wall[0].slice(), t.wall[1].slice()]
    const { side, from, to } = t.pit
    if (side) for (let i = from - 5; i <= to + 5; i++) this.rim[side < 0 ? 0 : 1][t.wrap(i)] = Math.max(11, YARD - Math.max(0, from - i, i - to) * 4.6)
    this.half = Math.ceil((t.size + 230) / CELL) * CELL
    const cols = (this.cols = (this.half * 2) / CELL + 1)
    this.h = new Float32Array(cols * cols)
    if (pond) {
      const [x, z, r] = pond
      const beside = ys.filter((_, i) => Math.hypot(xs[i] - x, zs[i] - z) < r + 95)
      this.pond = { x, z, r, y: Math.min(...beside) - 1.1 }
    }
    for (let r = 0; r < cols; r++)
      for (let c = 0; c < cols; c++) {
        const [x, z] = [c * CELL - this.half, r * CELL - this.half]
        if (coast(x, z)) {
          this.h[r * cols + c] = this.sea - 5
          continue
        }
        // every stretch of road pulls the ground to its own height, the nearest one hardest
        let [sum, weight, near, at] = [0, 0, 1e9, 0]
        for (let i = 0; i < n; i += 4) {
          const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2 + 20
          const w = 1 / (d * d)
          sum += ys[i] * w
          weight += w
          if (d < near) [near, at] = [d, i]
        }
        const away = ease(26, 230, Math.sqrt(near))
        const roll = noise(x * 0.0065 + t.seed, z * 0.0065) * 1.4 + noise(x * 0.019, z * 0.019 + t.seed) * 0.4 - 0.7
        let y = sum / weight + roll * hills * 9 * away + (bank ? bank * this.berm(at, x, z) : 0)
        if (bowl && !this.within(x, z)) y += bowl * ease(42, 270, Math.sqrt(near))
        if (this.pond) y += (this.pond.y - 2.6 - y) * (1 - ease(-16, 24, this.shore(x, z)))
        this.h[r * cols + c] = y
      }
  }

  /** Metres from the water of the lake, below zero in it. Its edge wanders in and out. */
  private shore(x: number, z: number) {
    const p = this.pond!
    const a = Math.atan2(z - p.z, x - p.x)
    return Math.hypot(x - p.x, z - p.z) - p.r * (1 + 0.2 * Math.sin(a * 2 + 0.8) + 0.1 * Math.sin(a * 5))
  }

  wet(x: number, z: number) {
    return this.coast(x, z) || (!!this.pond && this.shore(x, z) < 5)
  }

  /** Is this spot inside the lap? */
  within(x: number, z: number) {
    const { n, xs, zs } = this.t
    let is = false
    for (let i = 0, j = n - 4; i < n; j = i, i += 4) if (zs[i] > z !== zs[j] > z && x < ((xs[j] - xs[i]) * (z - zs[i])) / (zs[j] - zs[i]) + xs[i]) is = !is
    return is
  }

  /** Earth piled up behind the barriers on the outside of the corners, for people to stand on. From 0 to 1. */
  private berm(i: number, x: number, z: number) {
    const { t } = this
    const side = (x - t.xs[i]) * -t.dz[i] + (z - t.zs[i]) * t.dx[i] < 0 ? 0 : 1
    let turn = 0
    for (let q = -12; q <= 12; q += 3) turn = Math.max(turn, (side ? -1 : 1) * t.bend[t.wrap(i + q)])
    const past = Math.hypot(x - t.xs[i], z - t.zs[i]) - this.rim[side][i]
    return ease(0.1, 0.26, turn) * ease(4, 17, past) * (1 - ease(25, 46, past)) * ease(30, 48, t.room[side][i])
  }

  private soft(x: number, z: number) {
    const u = clamp((x + this.half) / CELL, 0, this.cols - 1.001)
    const v = clamp((z + this.half) / CELL, 0, this.cols - 1.001)
    const [c, r] = [u | 0, v | 0]
    const [s, t] = [u - c, v - r]
    const i = r * this.cols + c
    const { h, cols } = this
    return (h[i] * (1 - s) + h[i + 1] * s) * (1 - t) + (h[i + cols] * (1 - s) + h[i + cols + 1] * s) * t
  }

  /** How far a spot is from the level ground of the circuit. Below zero is on it. */
  past(x: number, z: number) {
    const { t } = this
    const i = t.at(x, z)
    const [px, pz] = [x - t.xs[i], z - t.zs[i]]
    return Math.hypot(px, pz) - this.rim[px * -t.dz[i] + pz * t.dx[i] < 0 ? 0 : 1][i]
  }

  at(x: number, z: number) {
    const { t } = this
    const i = t.at(x, z)
    const [px, pz] = [x - t.xs[i], z - t.zs[i]]
    const past = Math.hypot(px, pz) - this.rim[px * -t.dz[i] + pz * t.dx[i] < 0 ? 0 : 1][i]
    if (past > 10) return this.soft(x, z)
    const along = clamp((px * t.dx[i] + pz * t.dz[i]) / STEP, -1, 1)
    const road = t.ys[i] + (t.ys[t.wrap(i + (along < 0 ? -1 : 1))] - t.ys[i]) * Math.abs(along)
    const u = ease(0.8, 10, past)
    return u ? road + (this.soft(x, z) - road) * u : road
  }

  /** The open country, a little lower beside the road, where finer pieces cover it. `tone` paints each spot. */
  mesh(tone: (x: number, z: number, c: THREE.Color) => void) {
    const { cols, half } = this
    const pos = new Float32Array(cols * cols * 3)
    const col = new Float32Array(cols * cols * 3)
    const uv = new Float32Array(cols * cols * 2)
    const c = new THREE.Color()
    for (let r = 0; r < cols; r++)
      for (let k = 0; k < cols; k++) {
        const i = r * cols + k
        const [x, z] = [k * CELL - half, r * CELL - half]
        const past = this.past(x, z)
        pos.set([x, this.at(x, z) - (past < 19 ? 1.6 : 0), z], i * 3)
        uv.set([x, z], i * 2)
        tone(x, z, c)
        col.set([c.r, c.g, c.b], i * 3)
      }
    const idx: number[] = []
    for (let r = 0; r + 1 < cols; r++)
      for (let k = 0; k + 1 < cols; k++) {
        const i = r * cols + k
        idx.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }

  /** Rings of far country, up to the hills on the horizon. */
  horizon(tone: string, tall: number) {
    const rings = [this.half * 0.92, this.half * 1.25, this.half * 1.7, this.half * 2.4]
    const parts = 96
    const pos: number[] = []
    const col: number[] = []
    const idx: number[] = []
    const c = new THREE.Color(tone)
    const sea = (a: number, d: number) => this.wet(Math.cos(a) * d, Math.sin(a) * d)
    rings.forEach((d, k) => {
      for (let i = 0; i <= parts; i++) {
        const a = ((i % parts) / parts) * Math.PI * 2
        const up = [-9, 0, 0.75, 0.2][k] * (k ? tall * (10 + 34 * noise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + this.t.seed) + 12 * noise(Math.cos(a) * 11, Math.sin(a) * 11)) : 1)
        pos.push(Math.cos(a) * d, this.mean + up, Math.sin(a) * d)
        const f = 0.82 + 0.3 * noise(Math.cos(a) * 14 + k * 5, Math.sin(a) * 14)
        col.push(c.r * f, c.g * f, c.b * f)
      }
      if (k)
        for (let i = 0; i < parts; i++) {
          const a = ((i + 0.5) / parts) * Math.PI * 2
          if (this.sea > -99 && (sea(a, d) || sea(a, rings[k - 1]))) continue
          const [p, q] = [(k - 1) * (parts + 1) + i, k * (parts + 1) + i]
          idx.push(p, p + 1, q, q, p + 1, q + 1)
        }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 1), 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
}

type Off = number | ((i: number) => number)
/** A strip along the whole lap, between two distances from the middle of the road. */
export interface Band {
  on: Surface
  from: Off
  to: Off
  /** Height over the road at each edge. */
  y?: number
  y2?: number
  /** One colour, or a colour for each piece. Null leaves a hole. */
  tone: string | ((i: number, piece: number) => string | null)
  /** Pieces each step of the road is cut into. */
  cut?: number
  /** Follow the hills instead of the road. */
  hills?: boolean
  /** Colours every corner by where it is, instead of `tone`. */
  wash?: (x: number, z: number, c: THREE.Color) => void
  /** Steps of the lap to leave out. */
  skip?: (i: number) => boolean
}

const tint = new THREE.Color()
/** Turns bands into one smooth skin for each surface. */
export function skins(t: Track, land: Terrain, bands: Band[]) {
  const piles = new Map<Surface, { pos: number[]; nor: number[]; uv: number[]; col: number[]; idx: number[] }>()
  const { n } = t
  const N = new THREE.Vector3()
  for (const b of bands) {
    let p = piles.get(b.on)
    if (!p) piles.set(b.on, (p = { pos: [], nor: [], uv: [], col: [], idx: [] }))
    const [y1, y2, cut] = [b.y ?? 0, b.y2 ?? b.y ?? 0, b.cut ?? 1]
    const off = (o: Off, i: number) => (typeof o === 'number' ? o : o(i))
    // tarmac is laid along the road, everything else by the compass
    const laid = b.on === 'asphalt'
    // both edges of every step, and the first one again to close the lap
    const rows = Array.from({ length: n + 1 }, (_, step) => {
      const i = step % n
      const [a, c] = [off(b.from, i), off(b.to, i)]
      const lean = (y2 - y1) / Math.max(0.05, c - a)
      return [a, c].map((o, k) => {
        const [x, z] = [t.xs[i] - t.dz[i] * o, t.zs[i] + t.dx[i] * o]
        if (b.hills) {
          const e = 2.5
          N.set(land.at(x - e, z) - land.at(x + e, z), e * 2, land.at(x, z - e) - land.at(x, z + e)).normalize()
          return [x, land.at(x, z) + (k ? y2 : y1), z, N.x, N.y, N.z, x, z]
        }
        // across the road, times along it
        const [ax, ay, az, bx, by, bz] = [-t.dz[i], lean, t.dx[i], t.dx[i], t.rise[i], t.dz[i]]
        N.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx).normalize()
        return [x, t.ys[i] + (k ? y2 : y1), z, N.x, N.y, N.z, laid ? o : x, laid ? step * STEP : z]
      })
    })
    const put = (v: number[]) => {
      b.wash?.(v[0], v[2], tint)
      p.pos.push(v[0], v[1], v[2])
      p.nor.push(v[3], v[4], v[5])
      p.uv.push(v[6], v[7])
      p.col.push(tint.r, tint.g, tint.b)
    }
    if (typeof b.tone === 'string') {
      tint.set(b.tone)
      const first = p.pos.length / 3
      for (const [a, c] of rows) {
        put(a)
        put(c)
      }
      for (let i = 0; i < n; i++) {
        if (b.skip?.(i)) continue
        const [a, d] = [first + i * 2, first + (i + 1) * 2]
        p.idx.push(a, a + 1, d + 1, a, d + 1, d)
      }
      continue
    }
    const mix = (a: number[], c: number[], u: number) => (u === 0 ? a : u === 1 ? c : a.map((v, k) => v + (c[k] - v) * u))
    for (let i = 0; i < n; i++) {
      const [r, s] = [rows[i], rows[i + 1]]
      for (let k = 0; k < cut; k++) {
        const tone = b.tone(i, k)
        if (!tone) continue
        tint.set(tone)
        const at = p.pos.length / 3
        const [u, v] = [k / cut, (k + 1) / cut]
        for (const q of [mix(r[0], s[0], u), mix(r[1], s[1], u), mix(r[1], s[1], v), mix(r[0], s[0], v)]) put(q)
        p.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
      }
    }
  }
  return [...piles].map(([on, p]) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3))
    g.setIndex(p.idx)
    return [on, g] as const
  })
}

/**
 * Cut a big shape into squares, so whole neighbourhoods out of sight are skipped. The pieces share one set of corners.
 * Every piece costs the processor something too, so the squares are only as small as makes them worth it.
 */
export function cut(g: THREE.BufferGeometry) {
  const idx = g.index!
  const pieces = idx.count / 3 / 6500
  if (pieces < 1.4) return [g]
  g.computeBoundingBox()
  const wide = g.boundingBox!.getSize(new THREE.Vector3())
  const block = Math.max(200, Math.sqrt((wide.x * wide.z) / pieces))
  const p = g.getAttribute('position')
  const areas = new Map<string, number[]>()
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i)
    const k = `${Math.floor(p.getX(a) / block)},${Math.floor(p.getZ(a) / block)}`
    let l = areas.get(k)
    if (!l) areas.set(k, (l = []))
    l.push(a, idx.getX(i + 1), idx.getX(i + 2))
  }
  const box = new THREE.Box3()
  const v = new THREE.Vector3()
  return [...areas.values()].map((l) => {
    const q = new THREE.BufferGeometry()
    for (const [name, a] of Object.entries(g.attributes)) q.setAttribute(name, a)
    q.setIndex(l)
    box.makeEmpty()
    for (const i of l) box.expandByPoint(v.fromBufferAttribute(p, i))
    q.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
    return q
  })
}
