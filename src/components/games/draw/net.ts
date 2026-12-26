/** A three-layer convolutional network, run by hand. 27,000 weights, one byte each. */

interface Layer {
  scale: number
  shape: number[]
  bias: number[]
  w: Float32Array
}
export interface Sight {
  /** Chance of each category, adding up to 1. */
  p: Float32Array
  /** What the first layer makes of the picture: 16 maps of 28 by 28. */
  maps: Float32Array
}
export const SIDE = 28

export class DoodleNet {
  names: string[] = []
  accuracy = 0
  private l: Layer[] = []

  static async load() {
    const [meta, bin] = await Promise.all([fetch('/models/doodle.json'), fetch('/models/doodle.bin')])
    if (!meta.ok || !bin.ok) throw new Error('model missing')
    return new DoodleNet(await meta.json(), await bin.arrayBuffer())
  }

  constructor(meta: { names: string[]; accuracy: number; layers: Omit<Layer, 'w'>[] }, bin: ArrayBuffer) {
    this.names = meta.names
    this.accuracy = meta.accuracy
    const raw = new Int8Array(bin)
    let at = 0
    for (const m of meta.layers) {
      const n = m.shape.reduce((a, b) => a * b, 1)
      this.l.push({ ...m, w: Float32Array.from(raw.subarray(at, at + n), (v) => v * m.scale) })
      at += n
    }
  }

  private conv(x: Float32Array, side: number, l: Layer) {
    const [out, inn] = l.shape
    const y = new Float32Array(out * side * side)
    for (let o = 0; o < out; o++) {
      const base = o * side * side
      y.fill(l.bias[o], base, base + side * side)
      for (let i = 0; i < inn; i++)
        for (let k = 0; k < 9; k++) {
          const w = l.w[(o * inn + i) * 9 + k]
          if (!w) continue
          const dr = ((k / 3) | 0) - 1
          const dc = (k % 3) - 1
          for (let r = Math.max(0, -dr); r < side - Math.max(0, dr); r++) {
            const from = (i * side + r + dr) * side + dc
            const to = base + r * side
            for (let c = Math.max(0, -dc); c < side - Math.max(0, dc); c++) y[to + c] += w * x[from + c]
          }
        }
    }
    for (let i = 0; i < y.length; i++) if (y[i] < 0) y[i] = 0
    return y
  }

  private pool(x: Float32Array, side: number, n: number) {
    const h = side >> 1
    const y = new Float32Array(n * h * h)
    for (let i = 0; i < n; i++)
      for (let r = 0; r < h; r++)
        for (let c = 0; c < h; c++) {
          const a = (i * side + r * 2) * side + c * 2
          y[(i * h + r) * h + c] = Math.max(x[a], x[a + 1], x[a + side], x[a + side + 1])
        }
    return y
  }

  see(x: Float32Array): Sight {
    const [a, b, c, d] = this.l
    const maps = this.conv(x, 28, a)
    const two = this.conv(this.pool(maps, 28, 16), 14, b)
    const three = this.pool(this.conv(this.pool(two, 14, 32), 7, c), 7, 48)
    const n = this.names.length
    const p = new Float32Array(n)
    let top = -1e9
    for (let o = 0; o < n; o++) {
      let s = d.bias[o]
      for (let i = 0; i < three.length; i++) s += d.w[o * three.length + i] * three[i]
      p[o] = s
      top = Math.max(top, s)
    }
    let sum = 0
    for (let o = 0; o < n; o++) sum += p[o] = Math.exp(p[o] - top)
    for (let o = 0; o < n; o++) p[o] /= sum
    return { p, maps }
  }

  /** Which parts of the drawing the answer leans on: hide each patch and see how much the score drops. */
  async leans(x: Float32Array, k: number) {
    const full = this.see(x).p[k]
    const heat = new Float32Array(49)
    for (let r = 0; r < 7; r++) {
      // a row at a time, so the page never freezes
      await new Promise((done) => setTimeout(done))
      for (let c = 0; c < 7; c++) {
        const y = x.slice()
        let ink = 0
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            const at = (r * 4 + i) * 28 + c * 4 + j
            ink += y[at]
            y[at] = 0
          }
        if (ink > 0.3) heat[r * 7 + c] = Math.max(0, full - this.see(y).p[k])
      }
    }
    return heat
  }
}

export type Stroke = [number, number][]
export interface Frame {
  x: number
  y: number
  s: number
}

/** The box around a drawing, scaled the way the training doodles were. */
export function frameOf(strokes: Stroke[]): Frame {
  let [x1, y1, x2, y2] = [1e9, 1e9, -1e9, -1e9]
  for (const s of strokes)
    for (const [x, y] of s) {
      x1 = Math.min(x1, x)
      y1 = Math.min(y1, y)
      x2 = Math.max(x2, x)
      y2 = Math.max(y2, y)
    }
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, s: 255 / Math.max(x2 - x1, y2 - y1, 60) }
}

let pad: CanvasRenderingContext2D | null = null
/** Shrinks the drawing to the 28 by 28 picture the network gets. */
export function shrink(strokes: Stroke[], f: Frame) {
  if (!pad) {
    const cv = document.createElement('canvas')
    cv.width = cv.height = SIDE
    pad = cv.getContext('2d', { willReadFrequently: true })!
  }
  const g = pad
  const k = SIDE / 304
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#000'
  g.fillRect(0, 0, SIDE, SIDE)
  g.setTransform(k, 0, 0, k, SIDE / 2, SIDE / 2)
  g.strokeStyle = '#fff'
  g.lineWidth = 16
  g.lineCap = g.lineJoin = 'round'
  for (const s of strokes) {
    g.beginPath()
    s.forEach(([x, y]) => g.lineTo((x - f.x) * f.s, (y - f.y) * f.s))
    if (s.length === 1) g.lineTo((s[0][0] - f.x) * f.s + 0.1, (s[0][1] - f.y) * f.s)
    g.stroke()
  }
  const d = g.getImageData(0, 0, SIDE, SIDE).data
  return Float32Array.from({ length: SIDE * SIDE }, (_, i) => d[i * 4] / 255)
}

export const inkOf = (strokes: Stroke[]) =>
  strokes.reduce((t, s) => t + 4 + s.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0), 0)
