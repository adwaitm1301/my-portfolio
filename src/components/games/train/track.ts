import { rng } from '../shared/rand'

export const HALF = 7
const CELL = 4

/** A closed circuit: a smooth centre line, plus a grid that answers "how far off it am I?" quickly. */
export class Track {
  readonly xs: Float32Array
  readonly zs: Float32Array
  readonly dx: Float32Array
  readonly dz: Float32Array
  readonly n: number
  readonly length: number
  readonly size: number
  private near: Int16Array
  private cols: number
  /** Distance to the centre line, metre by metre, for the cars' eyes. */
  private field: Float32Array
  private wide: number

  /** A made-up circuit from `seed`, or a real one when its line is given. */
  constructor(readonly seed: number, line?: number[]) {
    let pts: [number, number][] = []
    if (line) pts = Track.round(Array.from({ length: line.length / 2 }, (_, i) => [line[i * 2] / 10, line[i * 2 + 1] / 10]), 14)
    else for (let tries = 0; tries < 200; tries++) {
      pts = Track.shape(seed * 211 + tries)
      if (Track.sound(pts)) break
    }
    this.n = pts.length
    this.xs = Float32Array.from(pts, (p) => p[0])
    this.zs = Float32Array.from(pts, (p) => p[1])
    this.dx = new Float32Array(this.n)
    this.dz = new Float32Array(this.n)
    for (let i = 0; i < this.n; i++) {
      const a = pts[(i + this.n - 1) % this.n]
      const b = pts[(i + 1) % this.n]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      this.dx[i] = (b[0] - a[0]) / l
      this.dz[i] = (b[1] - a[1]) / l
    }
    this.length = this.n * 2
    this.size = Math.ceil(Math.max(...pts.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1]))))) + 36
    this.cols = Math.ceil((this.size * 2) / CELL)
    this.near = new Int16Array(this.cols * this.cols)
    for (let r = 0; r < this.cols; r++)
      for (let c = 0; c < this.cols; c++) {
        const x = (c + 0.5) * CELL - this.size
        const z = (r + 0.5) * CELL - this.size
        let best = 1e9
        let at = 0
        for (let i = 0; i < this.n; i++) {
          const d = (this.xs[i] - x) ** 2 + (this.zs[i] - z) ** 2
          if (d < best) {
            best = d
            at = i
          }
        }
        this.near[r * this.cols + c] = at
      }
    this.wide = this.size * 2 + 1
    this.field = new Float32Array(this.wide * this.wide)
    for (let r = 0; r < this.wide; r++)
      for (let c = 0; c < this.wide; c++) this.field[r * this.wide + c] = this.off(c - this.size, r - this.size)
  }

  /** Points around a wobbly ring. */
  private static shape(seed: number) {
    const r = rng(seed)
    const k = 9 + Math.floor(r() * 4)
    const ctrl = Array.from({ length: k }, (_, i) => {
      const a = ((i + (r() - 0.5) * 0.5) / k) * Math.PI * 2
      const d = 52 + r() * 72
      return [Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.95]
    })
    return Track.round(ctrl, 60)
  }

  /** A smooth curve through the points, cut into steps of two metres. */
  private static round(ctrl: number[][], steps: number) {
    const k = ctrl.length
    const fine: [number, number][] = []
    for (let i = 0; i < k; i++) {
      const [a, b, c, d] = [0, 1, 2, 3].map((o) => ctrl[(i + o) % k])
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
    const n = Math.round(total / 2)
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
      for (let j = i + 24; j < n; j += 2)
        if (Math.min(j - i, n - j + i) >= 24 && (p[i][0] - p[j][0]) ** 2 + (p[i][1] - p[j][1]) ** 2 < 24 * 24) return false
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
    const u = Math.max(0, Math.min(this.wide - 1.001, x + this.size))
    const v = Math.max(0, Math.min(this.wide - 1.001, z + this.size))
    const c = u | 0
    const r = v | 0
    const f = this.field
    const i = r * this.wide + c
    const s = u - c
    const t = v - r
    return (f[i] * (1 - s) + f[i + 1] * s) * (1 - t) + (f[i + this.wide] * (1 - s) + f[i + this.wide + 1] * s) * t
  }

  off(x: number, z: number) {
    const i = this.at(x, z)
    return Math.abs((x - this.xs[i]) * -this.dz[i] + (z - this.zs[i]) * this.dx[i])
  }
}
