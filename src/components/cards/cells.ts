/* The trained Self-Healing NCA model, run in the browser. The same sums as `src/model.py` in the repo:
   each living cell looks at itself and its neighbours, and one small network decides how it changes. */

export const SIZE = 72
const CH = 16
const SEES = CH * 3
const HIDDEN = 128
const CELLS = SIZE * SIZE
const ALIVE = 0.1
/** public/models/flower-heal.bin: 32-bit weights, in the order hidden, hidden bias, out, out bias. */
export const WEIGHTS = SEES * HIDDEN + HIDDEN + HIDDEN * CH + CH

export class Cells {
  /** Sixteen numbers per cell: red, green, blue, how solid it is, and twelve the model uses as it likes. */
  x = new Float32Array(CELLS * CH)
  private next = new Float32Array(CELLS * CH)
  private before = new Uint8Array(CELLS)
  private sees = new Float32Array(SEES)
  private w: Float32Array
  private wb: Float32Array
  private o: Float32Array
  private ob: Float32Array

  constructor(weights: Float32Array) {
    if (weights.length !== WEIGHTS) throw new Error('Not the flower model')
    let at = 0
    const take = (n: number) => weights.subarray(at, (at += n))
    this.w = take(SEES * HIDDEN)
    this.wb = take(HIDDEN)
    this.o = take(HIDDEN * CH)
    this.ob = take(CH)
    this.seed()
  }

  /** Back to a single living cell in the middle. */
  seed() {
    this.x.fill(0)
    const i = ((SIZE / 2) * SIZE + SIZE / 2) * CH
    this.x.fill(1, i + 3, i + CH)
  }
  /** Wipe out everything within `r` cells of a point. */
  erase(cx: number, cy: number, r: number) {
    for (let j = 0; j < SIZE; j++)
      for (let i = 0; i < SIZE; i++) if (Math.hypot(i + 0.5 - cx, j + 0.5 - cy) < r) this.x.fill(0, (j * SIZE + i) * CH, (j * SIZE + i + 1) * CH)
  }

  private living(x: Float32Array, i: number, j: number) {
    for (let v = Math.max(0, j - 1); v <= Math.min(SIZE - 1, j + 1); v++)
      for (let u = Math.max(0, i - 1); u <= Math.min(SIZE - 1, i + 1); u++) if (x[(v * SIZE + u) * CH + 3] > ALIVE) return true
    return false
  }

  /** One step. Each cell has an even chance of taking its turn, so nothing keeps time for them. */
  step(chance = 0.5) {
    const { x, next, before, sees, w, wb, o, ob } = this
    next.set(x)
    for (let j = 0; j < SIZE; j++)
      for (let i = 0; i < SIZE; i++) {
        const c = j * SIZE + i
        before[c] = this.living(x, i, j) ? 1 : 0
        if (!before[c] || Math.random() > chance) continue
        const get = (u: number, v: number, k: number) => (u < 0 || v < 0 || u >= SIZE || v >= SIZE ? 0 : x[(v * SIZE + u) * CH + k])
        const inside = i > 0 && j > 0 && i < SIZE - 1 && j < SIZE - 1
        for (let k = 0; k < CH; k++) {
          const p = c * CH + k
          const [n, s] = [p - SIZE * CH, p + SIZE * CH]
          const a = inside ? x[n - CH] : get(i - 1, j - 1, k), b = inside ? x[n] : get(i, j - 1, k), d = inside ? x[n + CH] : get(i + 1, j - 1, k)
          const l = inside ? x[p - CH] : get(i - 1, j, k), r = inside ? x[p + CH] : get(i + 1, j, k)
          const e = inside ? x[s - CH] : get(i - 1, j + 1, k), f = inside ? x[s] : get(i, j + 1, k), g = inside ? x[s + CH] : get(i + 1, j + 1, k)
          sees[k * 3] = x[p]
          sees[k * 3 + 1] = (d + 2 * r + g - a - 2 * l - e) / 8
          sees[k * 3 + 2] = (e + 2 * f + g - a - 2 * b - d) / 8
        }
        for (let k = 0; k < CH; k++) next[c * CH + k] += ob[k]
        for (let h = 0; h < HIDDEN; h++) {
          let sum = wb[h]
          for (let k = 0, q = h * SEES; k < SEES; k++) sum += w[q + k] * sees[k]
          if (sum <= 0) continue
          for (let k = 0; k < CH; k++) next[c * CH + k] += o[k * HIDDEN + h] * sum
        }
      }
    // only what was alive before and still is afterwards carries on
    for (let j = 0; j < SIZE; j++)
      for (let i = 0; i < SIZE; i++) {
        const c = j * SIZE + i
        if (before[c] && this.living(next, i, j)) x.set(next.subarray(c * CH, c * CH + CH), c * CH)
        else x.fill(0, c * CH, c * CH + CH)
      }
  }

  /** The picture as it stands, see-through where nothing lives. */
  paint(to: Uint8ClampedArray) {
    const { x } = this
    for (let c = 0; c < CELLS; c++) {
      const a = Math.min(1, Math.max(0, x[c * CH + 3]))
      for (let k = 0; k < 3; k++) to[c * 4 + k] = a > 0.004 ? (x[c * CH + k] / a) * 255 : 0
      to[c * 4 + 3] = a * 255
    }
  }
}
