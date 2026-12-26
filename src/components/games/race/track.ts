import { clamp, rng } from '../shared/rand'

export const HALF = 7
/** Metres between two points of the centre line. */
export const STEP = 3.5
/** Red and white kerbs are this wide, and still count as road. */
export const KERB = 1.15
/** The maps are kept small. This brings Monaco back to its real size, and the longer ones to about half of theirs. */
const SCALE = 1.75
/** Squares of the grid that knows the nearest point, and of the one that knows the distance. */
const CELL = 4
const FINE = 2

export type Ground = 'road' | 'kerb' | 'tarmac' | 'grass' | 'gravel'

/** What a circuit knows about the ground it stands on. */
export interface Land {
  /** Metres of road in real life. */
  real: number
  /** Height in metres at points along the lap, from 0 to 1. Close to the real thing, not surveyed. */
  hills: [number, number][]
  /** What waits beside the road: city walls, painted tarmac, or grass with gravel in the corners. */
  verge: 'walls' | 'tarmac' | 'gravel'
  /** Part of the lap with water beside it, on the left unless `quay` says otherwise. */
  sea?: [number, number]
  quay?: -1 | 1
  /** The far side of a bay, in metres from the middle of the map, from the end of the quay back round to its start. Without it the water is open sea. */
  bay?: [number, number][]
}
const MADE: Land = { real: 0, hills: [], verge: 'gravel' }

/** Side 0 is left of the road, side 1 is right of it. */
export const SIDES = [-1, 1] as const

/** A closed circuit: a smooth centre line with heights, what lies beside it, and grids that answer "where am I?" quickly. */
export class Track {
  readonly xs: Float32Array
  readonly zs: Float32Array
  readonly dx: Float32Array
  readonly dz: Float32Array
  readonly n: number
  readonly length: number
  readonly size: number
  /** Height of the road, its slope, and how sharply that slope changes. */
  readonly ys: Float32Array
  readonly rise: Float32Array
  readonly dip: Float32Array
  /** How hard the road bends, smoothed. Right is positive. */
  readonly bend: Float32Array
  /** Free ground beside each point, measured from the middle of the road, before something else is closer. */
  readonly room: [Float32Array, Float32Array]
  /** How far from the middle of the road the barriers stand. */
  readonly wall: [Float32Array, Float32Array]
  /** Where gravel starts, or a huge number where there is none. */
  readonly trap: [Float32Array, Float32Array]
  /** The side the pits are on, 0 for none, and the points they run between. */
  readonly pit: { side: -1 | 0 | 1; from: number; to: number }
  private near: Int16Array
  private cols: number
  private field: Float32Array
  private wide: number

  /** A made-up circuit from `seed`, or a real one when its line is given. */
  constructor(readonly seed: number, line?: number[], readonly land: Land = MADE) {
    let pts: [number, number][] = []
    if (line) pts = Track.round(Array.from({ length: line.length / 2 }, (_, i) => [(line[i * 2] / 10) * SCALE, (line[i * 2 + 1] / 10) * SCALE]), 14)
    else
      for (let tries = 0; tries < 200; tries++) {
        pts = Track.shape(seed * 211 + tries)
        if (Track.sound(pts)) break
      }
    const n = (this.n = pts.length)
    this.xs = Float32Array.from(pts, (p) => p[0])
    this.zs = Float32Array.from(pts, (p) => p[1])
    this.dx = new Float32Array(n)
    this.dz = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n]
      const b = pts[(i + 1) % n]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      this.dx[i] = (b[0] - a[0]) / l
      this.dz[i] = (b[1] - a[1]) / l
    }
    this.length = n * STEP
    this.bend = this.bends()
    this.ys = this.climb()
    this.rise = this.ys.map((_, i) => (this.ys[(i + 1) % n] - this.ys[(i + n - 1) % n]) / (2 * STEP))
    this.dip = this.ys.map((_, i) => (this.rise[(i + 2) % n] - this.rise[(i + n - 2) % n]) / (4 * STEP))
    this.size = Math.ceil(Math.max(...pts.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1]))))) + 60
    this.cols = Math.ceil((this.size * 2) / CELL)
    this.near = this.nearest()
    this.wide = Math.ceil((this.size * 2) / FINE) + 1
    this.field = new Float32Array(this.wide * this.wide)
    for (let r = 0; r < this.wide; r++) for (let c = 0; c < this.wide; c++) this.field[r * this.wide + c] = this.off(c * FINE - this.size, r * FINE - this.size)
    this.room = [this.space(-1), this.space(1)]
    this.pit = this.boxes()
    this.trap = [new Float32Array(n), new Float32Array(n)]
    this.wall = [this.barrier(-1), this.barrier(1)]
  }

  wrap(i: number) {
    return ((i % this.n) + this.n) % this.n
  }

  private smooth(a: Float32Array, reach: number, times = 1) {
    const { n } = this
    for (let go = 0; go < times; go++) {
      const from = a
      a = new Float32Array(n)
      let s = 0
      for (let k = -reach; k <= reach; k++) s += from[this.wrap(k)]
      for (let i = 0; i < n; i++) {
        a[i] = s / (reach * 2 + 1)
        s += from[(i + reach + 1) % n] - from[this.wrap(i - reach)]
      }
    }
    return a
  }

  private bends() {
    const { n, dx, dz } = this
    return this.smooth(
      dx.map((_, i) => {
        const [a, b] = [(i + n - 4) % n, (i + 4) % n]
        return dx[a] * dz[b] - dz[a] * dx[b]
      }),
      8,
    )
  }

  /** Height at every point: the real hills, shrunk as much as the map is. */
  private climb() {
    const { n, seed, land } = this
    const h = new Float32Array(n)
    if (!land.hills.length) return h.map((_, i) => 3.6 + 2.4 * Math.sin((i / n) * Math.PI * 4 + seed) + 1.3 * Math.sin((i / n) * Math.PI * 10 + seed * 2))
    const small = (n * STEP) / land.real
    const p = land.hills
    for (let i = 0; i < n; i++) {
      const f = i / n
      let k = p.length - 1
      while (k > 0 && p[k][0] > f) k--
      const [a, b] = [p[k], p[k + 1] ?? [1, p[0][1]]]
      const u = clamp((f - a[0]) / (b[0] - a[0]), 0, 1)
      h[i] = (a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u)) * small
    }
    // roads never change slope suddenly
    return this.smooth(h, 6, 3)
  }

  /** For every square, the nearest point of the line: exact close by, handed from neighbour to neighbour further out. */
  private nearest() {
    const { cols, size, n, xs, zs } = this
    const at = new Int16Array(cols * cols).fill(-1)
    const far = new Float32Array(cols * cols).fill(1e12)
    const mid = (c: number) => (c + 0.5) * CELL - size
    const offer = (k: number, x: number, z: number, i: number) => {
      const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2
      if (d < far[k]) {
        far[k] = d
        at[k] = i
      }
    }
    const R = 10
    for (let i = 0; i < n; i++) {
      const [cx, cz] = [Math.floor((xs[i] + size) / CELL), Math.floor((zs[i] + size) / CELL)]
      for (let r = Math.max(0, cz - R); r <= Math.min(cols - 1, cz + R); r++) for (let c = Math.max(0, cx - R); c <= Math.min(cols - 1, cx + R); c++) offer(r * cols + c, mid(c), mid(r), i)
    }
    const ask = (r: number, c: number, r2: number, c2: number) => {
      if (r2 < 0 || c2 < 0 || r2 >= cols || c2 >= cols) return
      const i = at[r2 * cols + c2]
      if (i >= 0) offer(r * cols + c, mid(c), mid(r), i)
    }
    for (const s of [1, -1])
      for (let q = 0; q < cols; q++) {
        const r = s > 0 ? q : cols - 1 - q
        for (let w = 0; w < cols; w++) {
          const c = s > 0 ? w : cols - 1 - w
          for (const o of [-1, 0, 1]) ask(r, c, r - s, c + o)
          ask(r, c, r, c - s)
        }
        for (let c = s > 0 ? cols - 2 : 1; s > 0 ? c >= 0 : c < cols; c -= s) ask(r, c, r, c + s)
      }
    return at
  }

  /** How far you can walk away from each point before another part of the lap is nearer. */
  private space(s: number) {
    const { n } = this
    const out = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      let d = HALF
      for (; d < 64; d += 1.5) {
        const j = this.at(this.xs[i] - this.dz[i] * s * d, this.zs[i] + this.dx[i] * s * d)
        const gap = Math.abs(j - i)
        if (Math.min(gap, n - gap) > 5) break
      }
      out[i] = d
    }
    return out
  }

  /** The pits go beside the start, on whichever side has the ground for them, moved along a little if they have to be. */
  private boxes() {
    const sea = this.land.sea
    let best = { side: 0 as -1 | 0 | 1, from: -18, to: 15 }
    let most = 38
    for (const from of [-18, -22, -14, -26, -30, -34])
      SIDES.forEach((side, k) => {
        const to = from + 33
        let least = 99
        for (let i = from - 3; i <= to + 3; i++) {
          const j = this.wrap(i)
          const f = j / this.n
          if (side === (this.land.quay ?? -1) && sea && f > sea[0] - 0.02 && f < sea[1] + 0.02) least = 0
          // a straight long enough to line the garages up along
          if (Math.abs(this.bend[j]) > 0.12) least = Math.min(least, 60 - Math.abs(this.bend[j]) * 120)
          least = Math.min(least, this.room[k][j])
        }
        if (least > most + (from === -18 ? 0 : 8) || (best.side === 0 && least > most)) {
          most = least
          best = { side, from, to }
        }
      })
    return best
  }

  /** Barriers: close on the straights, far back where people miss their braking. */
  private barrier(s: -1 | 1) {
    const { n, bend, land, pit } = this
    const k = s < 0 ? 0 : 1
    const base = land.verge === 'walls' ? 9.8 : land.verge === 'tarmac' ? 14 : 14.5
    const more = land.verge === 'walls' ? 11 : land.verge === 'tarmac' ? 46 : 44
    const want = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      let hard = 0
      for (let q = -12; q <= 5; q++) hard = Math.max(hard, -s * bend[this.wrap(i + q)] - 0.12)
      want[i] = base + Math.min(hard * more, land.verge === 'walls' ? 4.5 : 16)
    }
    let w = this.smooth(want, 7, 2)
    for (let i = 0; i < n; i++) {
      // on the inside of a tight corner the ground runs out at the middle of the circle
      const inside = s * bend[i] > 0.12 ? 0.62 : 1
      w[i] = Math.min(w[i], Math.max(HALF + 2.2, this.room[k][i] * inside - 2.4))
      const f = i / n
      if (s === (land.quay ?? -1) && land.sea && f > land.sea[0] - 0.03 && f < land.sea[1] + 0.03) w[i] = Math.min(w[i], base)
    }
    // the pit wall takes the place of the barrier along the garages
    if (pit.side === s) for (let i = pit.from - 6; i <= pit.to + 6; i++) w[this.wrap(i)] = Math.min(w[this.wrap(i)], 10.4)
    // a barrier turns gently, both ways round
    for (let go = 0; go < 2; go++) {
      for (let i = 0; i < n * 2; i++) w[(i + 1) % n] = Math.min(w[(i + 1) % n], w[i % n] + 0.9)
      for (let i = n * 2; i > 0; i--) w[(i - 1) % n] = Math.min(w[(i - 1) % n], w[i % n] + 0.9)
    }
    w = this.smooth(w, 1)
    const trap = this.trap[k]
    for (let i = 0; i < n; i++) trap[i] = land.verge === 'gravel' && w[i] > base + 2.6 ? HALF + 4.2 : 1e3
    return w
  }

  /** What lies `o` metres right of point `i`. */
  under(i: number, o: number): Ground {
    const off = Math.abs(o)
    if (off < HALF) return 'road'
    if (off < HALF + KERB) return 'kerb'
    if (this.land.verge !== 'gravel') return 'tarmac'
    return off > this.trap[o < 0 ? 0 : 1][i] ? 'gravel' : 'grass'
  }

  /** A spot `o` metres right of the line, at any fraction of a point along it. */
  spot(at: number, o: number) {
    const f = Math.floor(at)
    const u = at - f
    const [i, j] = [this.wrap(f), this.wrap(f + 1)]
    const { xs, zs, ys, dx, dz } = this
    const [hx, hz] = [dx[i] + (dx[j] - dx[i]) * u, dz[i] + (dz[j] - dz[i]) * u]
    const l = Math.hypot(hx, hz)
    return {
      x: xs[i] + (xs[j] - xs[i]) * u - (hz / l) * o,
      y: ys[i] + (ys[j] - ys[i]) * u,
      z: zs[i] + (zs[j] - zs[i]) * u + (hx / l) * o,
      a: Math.atan2(hz, hx),
    }
  }

  /** Points around a wobbly ring. */
  private static shape(seed: number) {
    const r = rng(seed)
    const k = 9 + Math.floor(r() * 4)
    const ctrl = Array.from({ length: k }, (_, i) => {
      const a = ((i + (r() - 0.5) * 0.5) / k) * Math.PI * 2
      const d = 88 + r() * 122
      return [Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.95]
    })
    return Track.round(ctrl, 90)
  }

  /** A smooth curve through the points, cut into even steps. */
  private static round(ctrl: number[][], steps: number) {
    const k = ctrl.length
    const fine: [number, number][] = []
    for (let i = 0; i < k; i++) {
      const [a, b, c, d] = [0, 1, 2, 3].map((o) => ctrl[(i + o + k - 1) % k])
      for (let s = 0; s < steps; s++) {
        const t = s / steps
        const f = (p: number) =>
          0.5 *
          (2 * b[p] + (c[p] - a[p]) * t + (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * t * t + (3 * b[p] - a[p] - 3 * c[p] + d[p]) * t * t * t)
        fine.push([f(0), f(1)])
      }
    }
    let total = 0
    const at = [0]
    for (let i = 1; i <= fine.length; i++) {
      const p = fine[i % fine.length]
      const q = fine[i - 1]
      total += Math.hypot(p[0] - q[0], p[1] - q[1])
      at.push(total)
    }
    const n = Math.round(total / STEP)
    const out: [number, number][] = []
    for (let i = 0, j = 0; i < n; i++) {
      const want = (i / n) * total
      while (at[j + 1] < want) j++
      const t = (want - at[j]) / (at[j + 1] - at[j])
      const p = fine[j]
      const q = fine[(j + 1) % fine.length]
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
    }
    return out
  }

  /** No hairpin tighter than a car can take, and no stretch running into another. */
  private static sound(p: [number, number][]) {
    const n = p.length
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 4) % n]
      const b = p[i]
      const c = p[(i + 4) % n]
      let turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])
      turn = Math.atan2(Math.sin(turn), Math.cos(turn))
      if (Math.abs(turn) > 0.68) return false
      for (let j = i + 24; j < n; j += 2) if (Math.min(j - i, n - j + i) >= 24 && (p[i][0] - p[j][0]) ** 2 + (p[i][1] - p[j][1]) ** 2 < 44 * 44) return false
    }
    return true
  }

  /** Nearest centre-line point. */
  at(x: number, z: number) {
    const c = Math.max(0, Math.min(this.cols - 1, Math.floor((x + this.size) / CELL)))
    const r = Math.max(0, Math.min(this.cols - 1, Math.floor((z + this.size) / CELL)))
    let i = this.near[r * this.cols + c]
    let d = (this.xs[i] - x) ** 2 + (this.zs[i] - z) ** 2
    for (let step = 1; step >= -1; step -= 2)
      for (;;) {
        const j = (i + step + this.n) % this.n
        const e = (this.xs[j] - x) ** 2 + (this.zs[j] - z) ** 2
        if (e >= d) break
        d = e
        i = j
      }
    return i
  }

  /** Quick version of `off`, read from the grid. */
  reach(x: number, z: number) {
    const u = Math.max(0, Math.min(this.wide - 1.001, (x + this.size) / FINE))
    const v = Math.max(0, Math.min(this.wide - 1.001, (z + this.size) / FINE))
    const c = u | 0
    const r = v | 0
    const f = this.field
    const i = r * this.wide + c
    const s = u - c
    const t = v - r
    return (f[i] * (1 - s) + f[i + 1] * s) * (1 - t) + (f[i + this.wide] * (1 - s) + f[i + this.wide + 1] * s) * t
  }

  /** Metres from the middle of the road. */
  off(x: number, z: number) {
    const i = this.at(x, z)
    return Math.abs((x - this.xs[i]) * -this.dz[i] + (z - this.zs[i]) * this.dx[i])
  }
}
